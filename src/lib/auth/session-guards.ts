import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { DEFAULT_OPS_ALLOWED_ROLES, OpsRole, isOpsRole } from "@/lib/auth/ops-roles";

const AUTH_SECRET_ENV_KEYS = ["AUTH_SECRET", "NEXTAUTH_SECRET"] as const;

export type OpsSession = {
  userId: string;
  roles: string[];
};

type GuardContext = "page" | "api";

type GuardResult =
  | {
      allowed: true;
      session: OpsSession;
    }
  | {
      allowed: false;
      response: NextResponse;
    };
type TokenClaims = {
  sub?: unknown;
  role?: unknown;
  roles?: unknown;
};

const getAuthSecret = (): string | undefined => {
  for (const key of AUTH_SECRET_ENV_KEYS) {
    const value = process.env[key];
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  }

  return undefined;
};

const parseTokenRoles = (token: TokenClaims): string[] => {
  if (Array.isArray(token.roles)) {
    return token.roles.filter((role): role is string => typeof role === "string");
  }

  if (typeof token.role === "string") {
    return [token.role];
  }

  return [];
};

export const getOpsSessionFromRequest = async (
  request: NextRequest
): Promise<OpsSession | null> => {
  const secret = getAuthSecret();
  if (!secret) {
    return null;
  }

  const token = (await getToken({
    req: request,
    secret
  })) as TokenClaims | null;

  if (!token || typeof token.sub !== "string" || token.sub.trim().length === 0) {
    return null;
  }

  const roles = parseTokenRoles(token);
  if (roles.length === 0) {
    return null;
  }

  return {
    userId: token.sub,
    roles
  };
};

const denyUnauthenticated = (context: GuardContext): NextResponse => {
  if (context === "api") {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  return new NextResponse("Unauthorized", { status: 401 });
};

const denyUnauthorized = (context: GuardContext): NextResponse => {
  if (context === "api") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  return new NextResponse("Forbidden", { status: 403 });
};

const hasAnyAllowedRole = (session: OpsSession, allowedRoles: readonly OpsRole[]): boolean =>
  session.roles.some((role) => isOpsRole(role) && allowedRoles.includes(role));

const requireOpsAccess = async (
  request: NextRequest,
  context: GuardContext,
  allowedRoles: readonly OpsRole[] = DEFAULT_OPS_ALLOWED_ROLES
): Promise<GuardResult> => {
  const session = await getOpsSessionFromRequest(request);
  if (!session) {
    return {
      allowed: false,
      response: denyUnauthenticated(context)
    };
  }

  if (!hasAnyAllowedRole(session, allowedRoles)) {
    return {
      allowed: false,
      response: denyUnauthorized(context)
    };
  }

  return {
    allowed: true,
    session
  };
};

export const requireOpsPageAccess = (
  request: NextRequest,
  allowedRoles: readonly OpsRole[] = DEFAULT_OPS_ALLOWED_ROLES
): Promise<GuardResult> => requireOpsAccess(request, "page", allowedRoles);

export const requireOpsApiAccess = (
  request: NextRequest,
  allowedRoles: readonly OpsRole[] = DEFAULT_OPS_ALLOWED_ROLES
): Promise<GuardResult> => requireOpsAccess(request, "api", allowedRoles);
