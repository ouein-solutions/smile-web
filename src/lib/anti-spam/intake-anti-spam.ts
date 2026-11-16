import type { PilotApplicationRepository } from "@/lib/persistence/pilot-application-repository";
import type { PilotApplicationContractInput } from "@/lib/validation/pilot-application-contract";
import { evaluateRollingRateLimit, resetRollingRateLimitStore } from "./rate-limit-store";

export interface IntakeAntiSpamSignals {
  ipAddress: string;
  honeypotValue?: unknown;
  startedAt?: string | number;
  submittedAt?: string | number;
  completionMs?: number;
}

export type IntakeAntiSpamFailureCode =
  | "HONEYPOT_FILLED"
  | "TIMING_SIGNAL_MISSING"
  | "TIMING_SIGNAL_INVALID"
  | "TIMING_TOO_FAST"
  | "RATE_LIMIT_IP"
  | "RATE_LIMIT_EMAIL"
  | "DUPLICATE_SUBMISSION";

export type IntakeAntiSpamFailureState = "spam_rejected" | "rate_limited" | "duplicate_submission";

interface IntakeAntiSpamSuccess {
  allowed: true;
}

interface IntakeAntiSpamFailure {
  allowed: false;
  state: IntakeAntiSpamFailureState;
  code: IntakeAntiSpamFailureCode;
  message: string;
  retryable: boolean;
  status: number;
  retryAfterSeconds?: number;
}

export type IntakeAntiSpamEvaluation = IntakeAntiSpamSuccess | IntakeAntiSpamFailure;

export const MIN_FORM_COMPLETION_MS = 4_000;
export const DUPLICATE_SUPPRESSION_WINDOW_MS = 15 * 60 * 1000;
export const IP_RATE_LIMIT_RULE = {
  windowMs: 10 * 60 * 1000,
  maxAttempts: 30
} as const;
export const EMAIL_RATE_LIMIT_RULE = {
  windowMs: 10 * 60 * 1000,
  maxAttempts: 6
} as const;

const normalizeIdentity = (value: string): string => value.trim().toLowerCase();

const parseEpochMs = (value: string | number | undefined): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  const asNumber = Number(trimmed);
  if (Number.isFinite(asNumber)) {
    return asNumber;
  }

  const asDate = Date.parse(trimmed);
  return Number.isNaN(asDate) ? undefined : asDate;
};

const resolveCompletionMs = (signals: IntakeAntiSpamSignals, nowMs: number): number | null => {
  if (typeof signals.completionMs === "number" && Number.isFinite(signals.completionMs)) {
    return signals.completionMs;
  }

  const startedAtMs = parseEpochMs(signals.startedAt);
  if (startedAtMs === undefined) {
    return null;
  }

  const submittedAtMs = parseEpochMs(signals.submittedAt) ?? nowMs;
  return submittedAtMs - startedAtMs;
};

const buildFailure = (
  state: IntakeAntiSpamFailureState,
  code: IntakeAntiSpamFailureCode,
  message: string,
  status: number,
  retryable: boolean,
  retryAfterSeconds?: number
): IntakeAntiSpamFailure => ({
  allowed: false,
  state,
  code,
  message,
  status,
  retryable,
  retryAfterSeconds
});

const evaluateTimingSignal = (
  signals: IntakeAntiSpamSignals,
  nowMs: number
): IntakeAntiSpamFailure | null => {
  const completionMs = resolveCompletionMs(signals, nowMs);
  if (completionMs === null) {
    return buildFailure(
      "spam_rejected",
      "TIMING_SIGNAL_MISSING",
      "Timing signal is required for anti-spam validation.",
      400,
      true
    );
  }

  if (!Number.isFinite(completionMs) || completionMs < 0) {
    return buildFailure(
      "spam_rejected",
      "TIMING_SIGNAL_INVALID",
      "Timing signal is invalid.",
      400,
      true
    );
  }

  if (completionMs < MIN_FORM_COMPLETION_MS) {
    return buildFailure(
      "spam_rejected",
      "TIMING_TOO_FAST",
      "Submission completed too quickly to pass anti-spam timing checks.",
      422,
      true
    );
  }

  return null;
};

const buildRateLimitFailure = (
  code: "RATE_LIMIT_IP" | "RATE_LIMIT_EMAIL",
  retryAfterSeconds: number
): IntakeAntiSpamFailure =>
  buildFailure(
    "rate_limited",
    code,
    "Too many submission attempts. Please retry after the cooldown window.",
    429,
    true,
    retryAfterSeconds
  );

const evaluateRateLimits = (
  payload: PilotApplicationContractInput,
  signals: IntakeAntiSpamSignals,
  nowMs: number
): IntakeAntiSpamFailure | null => {
  const ipKey = `pilot-intake:ip:${normalizeIdentity(signals.ipAddress || "unknown")}`;
  const ipRate = evaluateRollingRateLimit(ipKey, IP_RATE_LIMIT_RULE, nowMs);
  if (!ipRate.allowed) {
    return buildRateLimitFailure("RATE_LIMIT_IP", ipRate.retryAfterSeconds ?? 1);
  }

  const emailKey = `pilot-intake:email:${normalizeIdentity(payload.email)}`;
  const emailRate = evaluateRollingRateLimit(emailKey, EMAIL_RATE_LIMIT_RULE, nowMs);
  if (!emailRate.allowed) {
    return buildRateLimitFailure("RATE_LIMIT_EMAIL", emailRate.retryAfterSeconds ?? 1);
  }

  return null;
};

const evaluateDuplicateSubmission = async (
  payload: PilotApplicationContractInput,
  repository: PilotApplicationRepository,
  nowMs: number
): Promise<IntakeAntiSpamFailure | null> => {
  const duplicateWindowStart = new Date(nowMs - DUPLICATE_SUPPRESSION_WINDOW_MS);
  const duplicate = await repository.pilotApplication.findFirst({
    where: {
      clinicName: {
        equals: payload.practice.trim(),
        mode: "insensitive"
      },
      contactName: {
        equals: payload.name.trim(),
        mode: "insensitive"
      },
      email: {
        equals: payload.email.trim(),
        mode: "insensitive"
      },
      submittedAt: {
        gte: duplicateWindowStart
      }
    },
    select: {
      submittedAt: true
    }
  });

  if (!duplicate) {
    return null;
  }

  const retryAtMs = duplicate.submittedAt.getTime() + DUPLICATE_SUPPRESSION_WINDOW_MS;
  const retryAfterSeconds = Math.max(1, Math.ceil((retryAtMs - nowMs) / 1000));

  return buildFailure(
    "duplicate_submission",
    "DUPLICATE_SUBMISSION",
    "A matching submission already exists in the duplicate suppression window.",
    409,
    true,
    retryAfterSeconds
  );
};

export async function enforceIntakeAntiSpam(
  payload: PilotApplicationContractInput,
  signals: IntakeAntiSpamSignals,
  repository: PilotApplicationRepository,
  nowMs: number = Date.now()
): Promise<IntakeAntiSpamEvaluation> {
  const honeypotValue = signals.honeypotValue ?? payload.website;
  const honeypotIsEmpty =
    honeypotValue === undefined ||
    (typeof honeypotValue === "string" && honeypotValue.trim().length === 0);
  if (!honeypotIsEmpty) {
    return buildFailure(
      "spam_rejected",
      "HONEYPOT_FILLED",
      "Submission failed anti-spam validation.",
      422,
      false
    );
  }

  const timingFailure = evaluateTimingSignal(signals, nowMs);
  if (timingFailure) {
    return timingFailure;
  }

  const rateLimitFailure = evaluateRateLimits(payload, signals, nowMs);
  if (rateLimitFailure) {
    return rateLimitFailure;
  }

  const duplicateFailure = await evaluateDuplicateSubmission(payload, repository, nowMs);
  if (duplicateFailure) {
    return duplicateFailure;
  }

  return {
    allowed: true
  };
}

export function resetIntakeAntiSpamState(): void {
  resetRollingRateLimitStore();
}
