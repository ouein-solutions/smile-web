import {
  buildPatientDataExclusionValidationMessage,
  type NormalizedOpsFilter,
  type OpsFilterInput,
  type ValidationIssue,
  type ValidationResult,
  PROHIBITED_PATIENT_FIELDS
} from "@/lib/domain/pilot-application";
import { APPLICATION_STATUS_VALUES, isApplicationStatus } from "@/lib/domain/application-status";
import { z, type ZodIssue } from "zod";

export const OPS_FILTER_ALLOWED_STATUS_VALUES = [...APPLICATION_STATUS_VALUES];

const PROHIBITED_PATIENT_FIELD_SET = new Set<string>(PROHIBITED_PATIENT_FIELDS);

function normalizeStatuses(rawStatus: string | string[] | undefined): NormalizedOpsFilter["statuses"] {
  if (rawStatus === undefined) {
    return undefined;
  }

  const values = Array.isArray(rawStatus) ? rawStatus : [rawStatus];
  const statuses: string[] = [];

  for (const entry of values) {
    const splitEntries = entry
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    for (const status of splitEntries) {
      if (!statuses.includes(status)) {
        statuses.push(status);
      }
    }
  }

  return statuses.length > 0 ? (statuses as NormalizedOpsFilter["statuses"]) : undefined;
}

const dateFieldSchema = (field: "from" | "to") =>
  z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, {
      message: `Field "${field}" must use YYYY-MM-DD format.`
    })
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }, {
      message: `Field "${field}" must be a valid calendar date.`
    });

const statusFilterSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((value) => normalizeStatuses(value))
  .superRefine((statuses, ctx) => {
    if (!statuses) {
      return;
    }

    for (const status of statuses) {
      if (!isApplicationStatus(status)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Unsupported status "${status}". Allowed values: ${OPS_FILTER_ALLOWED_STATUS_VALUES.join(", ")}.`
        });
      }
    }
  })
  .optional();

const opsFilterPayloadSchema = z
  .object({
    from: dateFieldSchema("from").optional(),
    to: dateFieldSchema("to").optional(),
    status: statusFilterSchema,
    q: z
      .string()
      .optional()
      .transform((value) => {
        if (value === undefined) {
          return undefined;
        }

        const normalized = value.trim();
        return normalized.length > 0 ? normalized : undefined;
      })
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.from && value.to && value.from > value.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["from"],
        message: 'Field "from" must be earlier than or equal to "to".'
      });
    }
  });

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
        message: `Field "${key}" is not supported for operations filters.`
      };
    });
  }

  const field = typeof issue.path[0] === "string" ? issue.path[0] : "root";

  if (issue.code === "invalid_type" && field === "root") {
    return [
      {
        field: "root",
        code: "INVALID_PAYLOAD",
        message: "Filter payload must be a plain object."
      }
    ];
  }

  if (issue.code === "invalid_type" || issue.code === "invalid_union") {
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

export function validateOpsFilterPayload(payload: unknown): ValidationResult<NormalizedOpsFilter> {
  const result = opsFilterPayloadSchema.safeParse(payload);
  if (!result.success) {
    return {
      ok: false,
      issues: result.error.issues.flatMap((issue) => mapZodIssue(issue))
    };
  }

  const { from, to, status, q } = result.data;

  return {
    ok: true,
    data: {
      from,
      to,
      statuses: status,
      q
    },
    issues: []
  };
}

export function validateOpsFilterInput(input: OpsFilterInput): ValidationResult<NormalizedOpsFilter> {
  return validateOpsFilterPayload(input);
}
