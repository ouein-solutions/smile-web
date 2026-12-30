import { useCallback, useRef, useState } from "react";
import type { ValidationCode, ValidationIssue } from "@/lib/domain/pilot-application";
import { PROTOTYPE_COPY } from "@/lib/content/prototype-copy";
import type { PilotApplicationContractInput } from "@/lib/validation/pilot-application-contract";

export type PilotSubmitState = "idle" | "submitting" | "success" | "error";

export interface PilotSubmitResult {
  accepted: boolean;
  state: PilotSubmitState;
  message?: string;
  issues?: ValidationIssue[];
  code?: string;
  unsubscribeToken?: string;
}

interface IntakeSuccessResponse {
  ok: true;
  state: "submitted";
  unsubscribeToken?: string;
}

interface IntakeFailureResponse {
  ok: false;
  code?: string;
  message?: string;
  issues?: ValidationIssue[];
}

type IntakeResponse = IntakeSuccessResponse | IntakeFailureResponse;

type SubmitPayload = PilotApplicationContractInput & {
  startedAt?: number;
  submittedAt?: number;
};

const DEFAULT_RETRY_MESSAGE = PROTOTYPE_COPY.apply.errorMessage;
const VALIDATION_CODES: readonly ValidationCode[] = [
  "INVALID_PAYLOAD",
  "MISSING_REQUIRED_FIELD",
  "INVALID_FIELD_TYPE",
  "INVALID_FIELD_VALUE",
  "UNSUPPORTED_FIELD",
  "PATIENT_DATA_FORBIDDEN"
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidationCode(value: unknown): value is ValidationCode {
  return typeof value === "string" && VALIDATION_CODES.includes(value as ValidationCode);
}

function parseIssue(value: unknown): ValidationIssue | null {
  if (!isRecord(value)) {
    return null;
  }

  const field = typeof value.field === "string" ? value.field : null;
  const code = isValidationCode(value.code) ? value.code : null;
  const message = typeof value.message === "string" ? value.message : null;

  if (!field || !code || !message) {
    return null;
  }

  return {
    field,
    code,
    message
  };
}

function parseIssues(value: unknown): ValidationIssue[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((issue) => parseIssue(issue))
    .filter((issue): issue is ValidationIssue => issue !== null);
}

function toIntakeResponse(value: unknown): IntakeResponse | null {
  if (!isRecord(value) || typeof value.ok !== "boolean") {
    return null;
  }

  if (value.ok === true && value.state === "submitted") {
    return {
      ok: true,
      state: "submitted",
      unsubscribeToken: typeof value.unsubscribeToken === "string" ? value.unsubscribeToken : undefined
    };
  }

  if (value.ok === false) {
    return {
      ok: false,
      code: typeof value.code === "string" ? value.code : undefined,
      message: typeof value.message === "string" ? value.message : undefined,
      issues: parseIssues(value.issues)
    };
  }

  return null;
}

function resolveErrorMessage(response: IntakeResponse | null): string {
  return response?.ok === false && response.message && response.message.trim().length > 0
    ? response.message.trim()
    : DEFAULT_RETRY_MESSAGE;
}

async function parseResponseBody(response: Response): Promise<IntakeResponse | null> {
  try {
    const json = await response.json();
    return toIntakeResponse(json);
  } catch {
    return null;
  }
}

export function usePilotSubmit() {
  const [submitState, setSubmitState] = useState<PilotSubmitState>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitIssues, setSubmitIssues] = useState<ValidationIssue[]>([]);
  const inFlightRef = useRef(false);

  const submitApplication = useCallback(async (payload: SubmitPayload): Promise<PilotSubmitResult> => {
    if (inFlightRef.current) {
      return {
        accepted: false,
        state: "submitting"
      };
    }

    inFlightRef.current = true;
    setSubmitState("submitting");
    setSubmitError(null);
    setSubmitIssues([]);

    try {
      const response = await fetch("/api/pilot-applications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      const responseBody = await parseResponseBody(response);

      if (response.ok && responseBody?.ok === true && responseBody.state === "submitted") {
        setSubmitState("success");
        setSubmitError(null);
        setSubmitIssues([]);
        return {
          accepted: true,
          state: "success",
          issues: [],
          unsubscribeToken: responseBody.unsubscribeToken
        };
      }

      const issues = responseBody?.ok === false ? responseBody.issues ?? [] : [];
      const message = issues.length > 0 ? resolveErrorMessage(responseBody) : DEFAULT_RETRY_MESSAGE;
      setSubmitState("error");
      setSubmitError(message);
      setSubmitIssues(issues);
      return {
        accepted: true,
        state: "error",
        message,
        issues,
        code: responseBody?.ok === false ? responseBody.code : undefined
      };
    } catch {
      setSubmitState("error");
      setSubmitError(DEFAULT_RETRY_MESSAGE);
      setSubmitIssues([]);
      return {
        accepted: true,
        state: "error",
        message: DEFAULT_RETRY_MESSAGE,
        issues: []
      };
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const resetSubmitState = useCallback(() => {
    setSubmitState("idle");
    setSubmitError(null);
    setSubmitIssues([]);
  }, []);

  return {
    submitState,
    submitError,
    submitIssues,
    submitApplication,
    resetSubmitState
  } as const;
}
