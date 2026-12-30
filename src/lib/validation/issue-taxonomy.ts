import type { ValidationCode, ValidationIssue } from "@/lib/domain/pilot-application";

export const PILOT_APPLICATION_FIELD_NAMES = [
  "name",
  "practice",
  "email",
  "city",
  "state",
  "phone",
  "role",
  "volume",
  "notes",
  "website"
] as const;

export type PilotApplicationFieldName = (typeof PILOT_APPLICATION_FIELD_NAMES)[number];

export interface IssueFeedback {
  field: PilotApplicationFieldName | null;
  code: ValidationCode;
  inlineMessage: string | null;
  summaryMessage: string;
}

const FIELD_LABELS: Record<PilotApplicationFieldName, string> = {
  name: "Contact person name",
  practice: "Clinic/practice name",
  email: "Work email",
  city: "City",
  state: "State",
  phone: "Phone number",
  role: "Role",
  volume: "Monthly consult volume",
  notes: "Notes",
  website: "Practice website"
};

const FIELD_NAME_SET = new Set<string>(PILOT_APPLICATION_FIELD_NAMES);

const DEFAULT_SUMMARY_MESSAGE = "Please review the highlighted fields and retry.";

const FALLBACK_CODE_MESSAGE: Record<ValidationCode, string> = {
  INVALID_PAYLOAD: "Submitted data is invalid.",
  MISSING_REQUIRED_FIELD: "This field is required.",
  INVALID_FIELD_TYPE: "This field has an invalid type.",
  INVALID_FIELD_VALUE: "This field has an invalid value.",
  UNSUPPORTED_FIELD: "This field is not supported.",
  PATIENT_DATA_FORBIDDEN: "Patient data is not allowed in this submission."
};

const trimToNull = (value: string | undefined): string | null => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const toPilotApplicationFieldName = (
  field: string | null | undefined
): PilotApplicationFieldName | null => {
  if (!field || !FIELD_NAME_SET.has(field)) {
    return null;
  }

  return field as PilotApplicationFieldName;
};

const buildInlineMessage = (
  issue: Pick<ValidationIssue, "code" | "message">,
  fieldLabel: string
): string => {
  const normalizedMessage = trimToNull(issue.message);

  if (issue.code === "MISSING_REQUIRED_FIELD") {
    return `${fieldLabel} is required.`;
  }

  if (normalizedMessage) {
    return normalizedMessage;
  }

  return FALLBACK_CODE_MESSAGE[issue.code];
};

export const mapIssueToFeedback = (
  issue: Pick<ValidationIssue, "field" | "code" | "message">
): IssueFeedback => {
  const field = toPilotApplicationFieldName(issue.field);
  const normalizedMessage = trimToNull(issue.message) ?? FALLBACK_CODE_MESSAGE[issue.code];

  if (!field || issue.code === "INVALID_PAYLOAD") {
    return {
      field: null,
      code: issue.code,
      inlineMessage: null,
      summaryMessage: normalizedMessage || DEFAULT_SUMMARY_MESSAGE
    };
  }

  const fieldLabel = FIELD_LABELS[field];
  const inlineMessage = buildInlineMessage(issue, fieldLabel);

  return {
    field,
    code: issue.code,
    inlineMessage,
    summaryMessage: `${fieldLabel}: ${inlineMessage}`
  };
};

export const summarizeIssueFeedback = (feedback: readonly IssueFeedback[]): string[] => {
  const seen = new Set<string>();
  const summary: string[] = [];

  for (const item of feedback) {
    const message = trimToNull(item.summaryMessage);
    if (!message || seen.has(message)) {
      continue;
    }

    seen.add(message);
    summary.push(message);
  }

  if (summary.length === 0) {
    summary.push(DEFAULT_SUMMARY_MESSAGE);
  }

  return summary;
};

