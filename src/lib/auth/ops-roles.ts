export const OPS_ROLES = ["ops_reader", "ops_admin"] as const;

export type OpsRole = (typeof OPS_ROLES)[number];

export const DEFAULT_OPS_ALLOWED_ROLES: readonly OpsRole[] = OPS_ROLES;

export const isOpsRole = (value: unknown): value is OpsRole =>
  typeof value === "string" && OPS_ROLES.includes(value as OpsRole);
