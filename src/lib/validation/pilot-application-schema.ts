import {
  buildPatientDataExclusionValidationMessage,
  type ValidationIssue,
  type ValidationResult,
  PROHIBITED_PATIENT_FIELDS
} from "@/lib/domain/pilot-application";
import {
  PILOT_APPLICATION_CANONICAL_V1_KEYS,
  pilotApplicationContractSchema,
  type PilotApplicationContractInput
} from "@/lib/validation/pilot-application-contract";
import { type ZodIssue } from "zod";

const ALLOWED_FIELDS = new Set<string>(PILOT_APPLICATION_CANONICAL_V1_KEYS);
const PROHIBITED_PATIENT_FIELD_SET = new Set<string>(PROHIBITED_PATIENT_FIELDS);

function mapZodIssue(issue: ZodIssue): ValidationIssue[] {
  if (issue.code === "unrecognized_keys") {
    return issue.keys.map((key) => {
      if (PROHIBITED_PATIENT_FIELD_SET.has(key)) {
        return {
          field: key,
          code: "PATIENT_DATA_FORBIDDEN" as const,
          message: buildPatientDataExclusionValidationMessage(key)
        };
      }

      return {
        field: key,
        code: "UNSUPPORTED_FIELD" as const,
        message: `Field "${key}" is not supported.`
      };
    });
  }

  const field = typeof issue.path[0] === "string" ? issue.path[0] : "root";

  if (issue.code === "invalid_type" && field === "root") {
    return [
      {
        field: "root",
        code: "INVALID_PAYLOAD",
        message: "Payload must be a plain object."
      }
    ];
  }

  const issueWithReceived = issue as ZodIssue & { received?: string };
  const isMissingRequiredValue =
    issueWithReceived.received === "undefined" ||
    /received undefined/i.test(issue.message) ||
    /is required\.$/i.test(issue.message);

  if (isMissingRequiredValue && ALLOWED_FIELDS.has(field)) {
    return [
      {
        field,
        code: "MISSING_REQUIRED_FIELD",
        message: issue.message
      }
    ];
  }

  if (issue.code === "invalid_type") {
    return [
      {
        field,
        code: "INVALID_FIELD_TYPE",
        message: issue.message
      }
    ];
  }

  return [
    {
      field,
      code: "INVALID_FIELD_VALUE",
      message: issue.message
    }
  ];
}

export function validatePilotApplicationPayload(payload: unknown): ValidationResult<PilotApplicationContractInput> {
  const result = pilotApplicationContractSchema.safeParse(payload);
  if (!result.success) {
    const issues = result.error.issues.flatMap((issue) => mapZodIssue(issue));
    return {
      ok: false,
      issues
    };
  }

  return {
    ok: true,
    data: result.data,
    issues: []
  };
}
