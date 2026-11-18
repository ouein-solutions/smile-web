import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { middleware } from "@/middleware";

const AUTH_SECRET = "ops-auth-test-secret";
const BEARER_PREFIX = "Bearer ";

const createRequest = (
  path: string,
  options?: {
    authorization?: string;
    forgedOpsSessionCookie?: {
      userId: string;
      roles: string[];
    };
  }
): NextRequest => {
  const headers = new Headers();
  if (options?.authorization) {
    headers.set("authorization", options.authorization);
  }

  if (options?.forgedOpsSessionCookie) {
    const forgedCookie = encodeURIComponent(JSON.stringify(options.forgedOpsSessionCookie));
    headers.set("cookie", `ops_session=${forgedCookie}`);
  }

  return new NextRequest(`https://example.test${path}`, { headers });
};

const createAuthHeader = async (payload: {
  sub: string;
  roles?: string[];
  role?: string;
}): Promise<string> => {
  const token = await encode({
    secret: AUTH_SECRET,
    salt: "authjs.session-token",
    token: payload
  });

  return `${BEARER_PREFIX}${token}`;
};

describe("ops auth middleware boundary", () => {
  it("denies unauthenticated /ops access", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const response = await middleware(createRequest("/ops"));
    expect(response.status).toBe(401);
  });

  it("denies unauthorized /ops access", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const authorization = await createAuthHeader({
      sub: "user-1",
      roles: ["viewer"]
    });
    const response = await middleware(createRequest("/ops", { authorization }));
    expect(response.status).toBe(403);
  });

  it("allows ops_reader on /ops", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const authorization = await createAuthHeader({
      sub: "reader-1",
      roles: ["ops_reader"]
    });
    const response = await middleware(createRequest("/ops/applications", { authorization }));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("denies unauthenticated /api/ops access", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const response = await middleware(createRequest("/api/ops/applications"));
    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "unauthenticated" });
  });

  it("denies unauthorized /api/ops access", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const authorization = await createAuthHeader({
      sub: "user-2",
      roles: ["marketing_viewer"]
    });
    const response = await middleware(
      createRequest("/api/ops/applications", {
        authorization
      })
    );
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ error: "forbidden" });
  });

  it("allows ops_admin on /api/ops", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const authorization = await createAuthHeader({
      sub: "admin-1",
      roles: ["ops_admin"]
    });
    const response = await middleware(
      createRequest("/api/ops/applications/export", {
        authorization
      })
    );
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("denies forged ops_session cookie without trusted auth token", async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    const response = await middleware(
      createRequest("/ops/applications", {
        forgedOpsSessionCookie: {
          userId: "forged-admin",
          roles: ["ops_admin"]
        }
      })
    );

    expect(response.status).toBe(401);
  });
});
