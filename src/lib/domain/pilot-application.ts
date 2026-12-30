import type { ApplicationStatus } from "@/lib/domain/application-status";

export const PILOT_APPLICATION_SCHEMA_VERSION = "2.0.0";

export const PATIENT_DATA_EXCLUSION_MESSAGE =
  "Do not submit patient data, patient media, or patient health information in this form.";

export function buildPatientDataExclusionValidationMessage(field: string): string {
  return `Field "${field}" is prohibited. ${PATIENT_DATA_EXCLUSION_MESSAGE}`;
}

export const PROHIBITED_PATIENT_FIELDS = [
  "patientName",
  "patientNames",
  "patientEmail",
  "patientPhone",
  "patientDob",
  "patientDateOfBirth",
  "patientCondition",
  "patientDiagnosis",
  "patientRecord",
  "patientRecords",
  "patientPhoto",
  "patientPhotos",
  "patientImage",
  "patientImages",
  "patientMedicalHistory",
  "healthInfo",
  "medicalInfo",
  "phi"
] as const;

export interface PilotApplicationInput {
  clinicName: string;
  contactName: string;
  contactRole: string;
  email: string;
  volume?: string;
  website?: string;
  location?: string;
  city?: string;
  state?: string;
  contactPhone?: string;
  country?: string;
  notes?: string;
}

export interface PilotApplicationRecord extends PilotApplicationInput {
  id: string;
  submittedAt: string;
  status: ApplicationStatus;
  marketingConsent: boolean;
  marketingConsentRecordedAt?: string;
  marketingUnsubscribedAt?: string;
}

export function getMarketingConsentStatus(record: PilotApplicationRecord) {
  if (record.marketingUnsubscribedAt) return "withdrawn";
  if (record.marketingConsent) return "opted_in";
  return record.marketingConsentRecordedAt ? "not_opted_in" : "not_recorded";
}

export interface OpsFilterInput {
  from?: string;
  to?: string;
  status?: ApplicationStatus | ApplicationStatus[];
  q?: string;
}

export interface NormalizedOpsFilter {
  from?: string;
  to?: string;
  statuses?: ApplicationStatus[];
  q?: string;
}

export type ValidationCode =
  | "INVALID_PAYLOAD"
  | "MISSING_REQUIRED_FIELD"
  | "INVALID_FIELD_TYPE"
  | "INVALID_FIELD_VALUE"
  | "UNSUPPORTED_FIELD"
  | "PATIENT_DATA_FORBIDDEN";

export interface ValidationIssue {
  field: string;
  code: ValidationCode;
  message: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  issues: ValidationIssue[];
}
