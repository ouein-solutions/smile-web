import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
import { GET } from "@/app/api/ops/applications/route";
import { prisma } from "@/lib/persistence/prisma-client";

const AUTH_SECRET = "ops-retrieval-route-secret";

interface OpsRetrievalSuccessResponse {
  ok: true;
  applications: Array<{
    id: string;
    submittedAt: string;
    status: string;
    clinicName: string;
    contactName: string;
    contactRole: string;
    email: string;
    volume?: string;
    location?: string;
    city?: string;
    state?: string;
    contactPhone?: string;
  }>;
}

interface OpsRetrievalValidationFailureResponse {
  ok: false;
  code: "VALIDATION_FAILED";
  message: string;
  issues: ValidationIssue[];
}

const seedPilotApplications = async (): Promise<void> => {
  await prisma.pilotApplication.createMany({
    data: [
      {
        clinicName: "Alpha Dental",
        contactName: "Mina Fares",
        contactRole: "Practice Manager",
        email: "mina@alpha.example",
        phone: "1-5",
        city: "Cairo",
        status: "submitted",
        submittedAt: new Date("2026-01-10T08:00:00.000Z")
      },
      {
        clinicName: "Beta Dental",
        contactName: "Laila Omar",
        contactRole: "Owner",
        email: "laila@beta.example",
        phone: "6-15",
        city: "Austin, TX",
        practiceCity: "Austin",
        state: "TX",
        contactPhone: "+12025550123",
        status: "accepted",
        submittedAt: new Date("2026-01-15T08:00:00.000Z")
      },
      {
        clinicName: "Gamma Clinic",
        contactName: "Youssef Adel",
        contactRole: "Director",
        email: "youssef@gamma.example",
        phone: "30+",
        city: "Dubai",
        status: "submitted",
        submittedAt: new Date("2026-02-01T08:00:00.000Z")
      }
    ]
  });
};

const createRequest = (search = "", authorization?: string): NextRequest => {
  const headers = new Headers();
  if (authorization) {
    headers.set("authorization", authorization);
  }

  return new NextRequest(`https://example.test/api/ops/applications${search}`, {
    method: "GET",
    headers
  });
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

  return `Bearer ${token}`;
};

const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

describe("GET /api/ops/applications", () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.pilotApplication.deleteMany();
    await seedPilotApplications();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    delete process.env.AUTH_SECRET;
  });

  it("denies unauthenticated requests", async () => {
    const response = await GET(createRequest());

    expect(response.status).toBe(401);
    await expect(readJson<{ error: string }>(response)).resolves.toEqual({
      error: "unauthenticated"
    });
  });

  it("denies users without ops role", async () => {
    const authorization = await createAuthHeader({
      sub: "marketing-viewer",
      roles: ["marketing_viewer"]
    });

    const response = await GET(createRequest("", authorization));

    expect(response.status).toBe(403);
    await expect(readJson<{ error: string }>(response)).resolves.toEqual({
      error: "forbidden"
    });
  });

  it("rejects invalid and unsupported filters", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-reader",
      roles: ["ops_reader"]
    });

    const response = await GET(createRequest("?from=2026-13-01&page=2", authorization));
    const json = await readJson<OpsRetrievalValidationFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json).toMatchObject({
      ok: false,
      code: "VALIDATION_FAILED"
    });
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "from", code: "INVALID_FIELD_VALUE" }),
        expect.objectContaining({ field: "page", code: "UNSUPPORTED_FIELD" })
      ])
    );
  });

  it("returns only validated filtered rows for authorized ops users", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-admin",
      roles: ["ops_admin"]
    });

    const response = await GET(
      createRequest("?from=2026-01-01&to=2026-01-31&status=submitted&q=alpha", authorization)
    );
    const json = await readJson<OpsRetrievalSuccessResponse>(response);

    expect(response.status).toBe(200);
    expect(json.ok).toBe(true);
    expect(json.applications).toHaveLength(1);
    expect(json.applications[0]).toMatchObject({
      clinicName: "Alpha Dental",
      status: "submitted",
      contactName: "Mina Fares",
      contactRole: "Practice Manager",
      email: "mina@alpha.example",
      volume: "1-5",
      location: "Cairo",
      submittedAt: "2026-01-10T08:00:00.000Z"
    });
    expect(json.applications[0]).not.toHaveProperty("contactPhone");
    expect(json.applications[0]).not.toHaveProperty("city");
    expect(json.applications[0]).not.toHaveProperty("state");
  });

  it("returns the stored contact phone and structured location to authorized ops users", async () => {
    const authorization = await createAuthHeader({ sub: "ops-reader", roles: ["ops_reader"] });
    const response = await GET(createRequest("?q=beta", authorization));
    const json = await readJson<OpsRetrievalSuccessResponse>(response);
    expect(response.status).toBe(200);
    expect(json.applications).toMatchObject([{
      clinicName: "Beta Dental", city: "Austin", state: "TX", location: "Austin, TX",
      contactPhone: "+12025550123", volume: "6-15"
    }]);
  });
});
