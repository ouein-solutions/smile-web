export const APPLICATION_STATUS_VALUES = [
  "submitted",
  "in_review",
  "contacted",
  "accepted",
  "rejected"
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUS_VALUES)[number];

export const DEFAULT_APPLICATION_STATUS: ApplicationStatus = "submitted";

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === "string" && APPLICATION_STATUS_VALUES.includes(value as ApplicationStatus);
}
