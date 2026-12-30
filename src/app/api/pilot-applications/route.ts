import { NextRequest, NextResponse } from "next/server";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
import { createPilotApplication, type PilotApplicationRepository } from "@/lib/persistence/pilot-application-repository";
import { prisma } from "@/lib/persistence/prisma-client";
import {
  isPilotApplicationPayloadShape,
  type PilotApplicationContractInput
} from "@/lib/validation/pilot-application-contract";
import { validatePilotApplicationPayload } from "@/lib/validation/pilot-application-schema";
import { enforceIntakeAntiSpam, type IntakeAntiSpamSignals } from "@/lib/anti-spam";

const HONEYPOT_BODY_KEYS = ["honeypot", "_honeypot"] as const;
const TIMING_START_BODY_KEYS = ["startedAt", "_startedAt", "formStartedAt"] as const;
const TIMING_SUBMITTED_BODY_KEYS = ["submittedAt", "_submittedAt", "formSubmittedAt"] as const;
const TIMING_DURATION_BODY_KEYS = ["completionMs", "_completionMs", "formCompletionMs"] as const;
const REMOVABLE_METADATA_KEYS = [
  ...HONEYPOT_BODY_KEYS,
  ...TIMING_START_BODY_KEYS,
  ...TIMING_SUBMITTED_BODY_KEYS,
  ...TIMING_DURATION_BODY_KEYS
] as const;

type IntakeFailureState =
  | "invalid_payload"
  | "spam_rejected"
  | "rate_limited"
  | "duplicate_submission"
  | "retryable_failure";

interface IntakeSuccessResponse {
  ok: true;
  state: "submitted";
  submissionId: string;
  submittedAt: string;
  unsubscribeToken?: string;
}

interface IntakeAcceptedResponse {
  ok: true;
  state: "submitted";
}

interface IntakeFailureResponse {
  ok: false;
  state: IntakeFailureState;
  code: string;
  retryable: boolean;
  message: string;
  issues?: ValidationIssue[];
  retryAfterSeconds?: number;
}

const readFirstBodyValue = (
  payload: Record<string, unknown>,
  keys: readonly string[]
): string | number | undefined => {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === "string" || typeof value === "number") {
      return value;
    }
  }

  return undefined;
};

const readFirstPresentBodyValue = (
  payload: Record<string, unknown>,
  keys: readonly string[]
): unknown => {
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      return payload[key];
    }
  }

  return undefined;
};

const parseDuration = (value: string | number | undefined): number | undefined => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : undefined;
};

const stripAntiSpamMetadata = (payload: Record<string, unknown>): Record<string, unknown> => {
  const sanitized = { ...payload };
  for (const key of REMOVABLE_METADATA_KEYS) {
    delete sanitized[key];
  }

  return sanitized;
};

const readHeaderValue = (request: NextRequest, keys: readonly string[]): string | undefined => {
  for (const key of keys) {
    const value = request.headers.get(key);
    if (value && value.trim().length > 0) {
      return value.trim();
    }
  }

  return undefined;
};

const resolveClientIpAddress = (request: NextRequest): string => {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
};

const buildAntiSpamSignals = (
  request: NextRequest,
  rawPayload: Record<string, unknown>
): IntakeAntiSpamSignals => {
  const honeypotValue =
    readHeaderValue(request, ["x-pilot-honeypot"]) ??
    readFirstPresentBodyValue(rawPayload, HONEYPOT_BODY_KEYS);
  const startedAt =
    readHeaderValue(request, ["x-pilot-started-at"]) ??
    readFirstBodyValue(rawPayload, TIMING_START_BODY_KEYS);
  const submittedAt =
    readHeaderValue(request, ["x-pilot-submitted-at"]) ??
    readFirstBodyValue(rawPayload, TIMING_SUBMITTED_BODY_KEYS);
  const completionRaw =
    readHeaderValue(request, ["x-pilot-completion-ms"]) ??
    readFirstBodyValue(rawPayload, TIMING_DURATION_BODY_KEYS);

  return {
    ipAddress: resolveClientIpAddress(request),
    honeypotValue,
    startedAt,
    submittedAt,
    completionMs: parseDuration(completionRaw)
  };
};

const jsonFailureResponse = (status: number, payload: IntakeFailureResponse): NextResponse<IntakeFailureResponse> =>
  NextResponse.json(payload, { status });

const buildValidationFailure = (issues: ValidationIssue[]): NextResponse<IntakeFailureResponse> =>
  jsonFailureResponse(422, {
    ok: false,
    state: "invalid_payload",
    code: issues.some((issue) => issue.code === "UNSUPPORTED_FIELD")
      ? "UNSUPPORTED_FIELD"
      : "VALIDATION_FAILED",
    retryable: true,
    message: issues.some((issue) => issue.code === "UNSUPPORTED_FIELD")
      ? "Submission payload includes unsupported fields."
      : "Submission payload failed validation.",
    issues
  });

const buildRetryableFailure = (): NextResponse<IntakeFailureResponse> =>
  jsonFailureResponse(503, {
    ok: false,
    state: "retryable_failure",
    code: "PERSISTENCE_UNAVAILABLE",
    retryable: true,
    message: "Submission could not be completed. Please retry."
  });

const buildHoneypotAcceptedResponse = (): NextResponse<IntakeAcceptedResponse> =>
  NextResponse.json(
    {
      ok: true,
      state: "submitted"
    },
    { status: 202 }
  );

const handleAntiSpamFailure = (
  failure: Exclude<Awaited<ReturnType<typeof enforceIntakeAntiSpam>>, { allowed: true }>
): NextResponse<IntakeAcceptedResponse | IntakeFailureResponse> => {
  if (failure.code === "HONEYPOT_FILLED") {
    return buildHoneypotAcceptedResponse();
  }

  const response = jsonFailureResponse(failure.status, {
    ok: false,
    state: failure.state,
    code: failure.code,
    retryable: failure.retryable,
    message: failure.message,
    retryAfterSeconds: failure.retryAfterSeconds
  });

  if (failure.retryAfterSeconds !== undefined) {
    response.headers.set("Retry-After", String(failure.retryAfterSeconds));
  }

  return response;
};

const createSuccessResponse = (
  submission: Awaited<ReturnType<typeof createPilotApplication>>
): NextResponse<IntakeSuccessResponse> =>
  NextResponse.json(
    {
      ok: true,
      state: "submitted",
      submissionId: submission.id,
      submittedAt: submission.submittedAt,
      unsubscribeToken: submission.unsubscribeToken
    },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );

type JsonBodyParseResult =
  | { ok: true; value: unknown }
  | { ok: false };

const parseJsonBody = async (request: NextRequest): Promise<JsonBodyParseResult> => {
  try {
    return {
      ok: true,
      value: await request.json()
    };
  } catch {
    return {
      ok: false
    };
  }
};

export async function POST(
  request: NextRequest
): Promise<NextResponse<IntakeSuccessResponse | IntakeAcceptedResponse | IntakeFailureResponse>> {
  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) {
    return jsonFailureResponse(400, {
      ok: false,
      state: "invalid_payload",
      code: "INVALID_JSON",
      retryable: true,
      message: "Request body must be valid JSON."
    });
  }

  const rawBody = parsedBody.value;
  if (!isPilotApplicationPayloadShape(rawBody)) {
    return jsonFailureResponse(400, {
      ok: false,
      state: "invalid_payload",
      code: "INVALID_PAYLOAD",
      retryable: true,
      message: "Request body must be a JSON object."
    });
  }

  const payloadValidation = validatePilotApplicationPayload(stripAntiSpamMetadata(rawBody));
  if (!payloadValidation.ok || !payloadValidation.data) {
    return buildValidationFailure(payloadValidation.issues);
  }
  const payload: PilotApplicationContractInput = payloadValidation.data;

  const repository: PilotApplicationRepository = prisma;
  const antiSpamSignals = buildAntiSpamSignals(request, rawBody);

  try {
    const antiSpamResult = await enforceIntakeAntiSpam(payload, antiSpamSignals, repository);
    if (!antiSpamResult.allowed) {
      return handleAntiSpamFailure(antiSpamResult);
    }
  } catch {
    return buildRetryableFailure();
  }

  try {
    const created = await createPilotApplication(payload, repository);
    return createSuccessResponse(created);
  } catch {
    return buildRetryableFailure();
  }
}
