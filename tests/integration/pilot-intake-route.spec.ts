import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
import { POST } from "@/app/api/pilot-applications/route";
import { EMAIL_RATE_LIMIT_RULE, IP_RATE_LIMIT_RULE, resetIntakeAntiSpamState } from "@/lib/anti-spam";
import { prisma } from "@/lib/persistence/prisma-client";
import type { PilotApplicationContractInput } from "@/lib/validation/pilot-application-contract";

interface IntakeSuccessResponse {
  ok: true;
  state: "submitted";
  submissionId: string;
  submittedAt: string;
}

interface IntakeAcceptedResponse {
  ok: true;
  state: "submitted";
}

interface IntakeFailureResponse {
  ok: false;
  state: "invalid_payload" | "spam_rejected" | "rate_limited" | "duplicate_submission" | "retryable_failure";
  code: string;
  retryable: boolean;
  message: string;
  issues?: ValidationIssue[];
  retryAfterSeconds?: number;
}

const buildValidPayload = (
  overrides: Partial<PilotApplicationContractInput> = {}
): PilotApplicationContractInput => ({
  name: "Dr. Sara Ahmed",
  practice: "Bright Smile Clinic",
  email: "owner@brightsmile.example",
  country: "US",
  city: "Austin",
  marketingConsent: false,
  state: "TX",
  role: "owner",
  ...overrides
});

const withTransportMetadata = <TPayload extends object>(
  payload: TPayload,
  metadata: Record<string, unknown> = {}
): TPayload & Record<string, unknown> => ({
  ...payload,
  completionMs: 6_000,
  ...metadata
});

const createRequest = (body: unknown, headers: HeadersInit = {}): NextRequest => {
  const mergedHeaders = new Headers({
    "content-type": "application/json",
    "x-forwarded-for": "198.51.100.20"
  });

  for (const [key, value] of Object.entries(headers)) {
    mergedHeaders.set(key, value);
  }

  return new NextRequest("https://example.test/api/pilot-applications", {
    method: "POST",
    headers: mergedHeaders,
    body: typeof body === "string" ? body : JSON.stringify(body)
  });
};

const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

describe("POST /api/pilot-applications", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    resetIntakeAntiSpamState();
    await prisma.pilotApplication.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("rejects malformed JSON payload with INVALID_JSON and no durable write", async () => {
    const response = await POST(createRequest("{", { "content-type": "application/json" }));
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(400);
    expect(json).toMatchObject({
      ok: false,
      state: "invalid_payload",
      code: "INVALID_JSON",
      retryable: true
    });
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects non-object payload shapes with INVALID_PAYLOAD and no durable write", async () => {
    const response = await POST(createRequest([]));
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(400);
    expect(json).toMatchObject({
      ok: false,
      state: "invalid_payload",
      code: "INVALID_PAYLOAD",
      retryable: true
    });
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects unsupported payload keys deterministically with UNSUPPORTED_FIELD and no durable write", async () => {
    const response = await POST(
      createRequest(
        withTransportMetadata({
          ...buildValidPayload(),
          location: "Austin, TX",
          roleTitle: "Founder",
          consent: true,
          consentGiven: true,
          ack: true,
          acknowledged: true
        })
      )
    );
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json.code).toBe("UNSUPPORTED_FIELD");
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "location", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "roleTitle", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "consent", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "consentGiven", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "ack", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "acknowledged", code: "UNSUPPORTED_FIELD" })
      ])
    );
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects payloads missing required canonical fields with deterministic validation issues", async () => {
    const response = await POST(
      createRequest(
        withTransportMetadata({
          email: "owner@brightsmile.example"
        })
      )
    );
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json.state).toBe("invalid_payload");
    expect(json.code).toBe("VALIDATION_FAILED");
    expect(json.retryable).toBe(true);
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "name", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "practice", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "city", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "country", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "role", code: "MISSING_REQUIRED_FIELD" })
      ])
    );
  });

  it("rejects honeypot-filled submissions without creating durable records", async () => {
    const payload = withTransportMetadata(
      buildValidPayload({
        website: "https://bot.example"
      })
    );

    const response = await POST(createRequest(payload));
    const json = await readJson<IntakeAcceptedResponse>(response);

    expect(response.status).toBe(202);
    expect(json).toEqual({
      ok: true,
      state: "submitted"
    });
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("treats non-string honeypot payload values as accepted anti-spam dispositions", async () => {
    const nonStringValues: unknown[] = [true, { bot: true }, ["bot"]];

    for (const value of nonStringValues) {
      const payload = withTransportMetadata({
        ...buildValidPayload(),
        honeypot: value
      });
      const response = await POST(createRequest(payload));
      const json = await readJson<IntakeAcceptedResponse>(response);

      expect(response.status).toBe(202);
      expect(json).toEqual({
        ok: true,
        state: "submitted"
      });
    }

    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects submissions missing timing metadata", async () => {
    const response = await POST(createRequest(buildValidPayload()));
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(400);
    expect(json).toMatchObject({
      ok: false,
      state: "spam_rejected",
      code: "TIMING_SIGNAL_MISSING",
      retryable: true
    });
  });

  it("rejects submissions completed faster than the timing threshold", async () => {
    const response = await POST(
      createRequest(withTransportMetadata(buildValidPayload(), { completionMs: 500 }))
    );
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json).toMatchObject({
      ok: false,
      state: "spam_rejected",
      code: "TIMING_TOO_FAST",
      retryable: true
    });
  });

  it("enforces per-ip rolling rate limits", async () => {
    const attemptsAllowed = IP_RATE_LIMIT_RULE.maxAttempts;

    for (let attempt = 1; attempt <= attemptsAllowed; attempt += 1) {
      const response = await POST(
        createRequest(
          withTransportMetadata(
            buildValidPayload({
              practice: `IP Rate Clinic ${attempt}`,
              email: `ip-rate-${attempt}@clinic.example`
            })
          )
        )
      );

      expect(response.status).toBe(201);
    }

    const blockedResponse = await POST(
      createRequest(
        withTransportMetadata(
          buildValidPayload({
            practice: "IP Rate Clinic Blocked",
            email: "ip-rate-blocked@clinic.example"
          })
        )
      )
    );
    const blockedJson = await readJson<IntakeFailureResponse>(blockedResponse);

    expect(blockedResponse.status).toBe(429);
    expect(blockedResponse.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(blockedJson).toMatchObject({
      ok: false,
      state: "rate_limited",
      code: "RATE_LIMIT_IP",
      retryable: true
    });
    expect(blockedJson.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("enforces per-email rolling rate limits", async () => {
    const attemptsAllowed = EMAIL_RATE_LIMIT_RULE.maxAttempts;
    const email = "rate-limited@clinic.example";

    for (let attempt = 1; attempt <= attemptsAllowed; attempt += 1) {
      const response = await POST(
        createRequest(
          withTransportMetadata(
            buildValidPayload({
              practice: `Rate Clinic ${attempt}`,
              email
            })
          )
        )
      );

      expect(response.status).toBe(201);
    }

    const blockedResponse = await POST(
      createRequest(
        withTransportMetadata(
          buildValidPayload({
            practice: "Rate Clinic Blocked",
            email
          })
        )
      )
    );
    const blockedJson = await readJson<IntakeFailureResponse>(blockedResponse);

    expect(blockedResponse.status).toBe(429);
    expect(blockedResponse.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(blockedJson).toMatchObject({
      ok: false,
      state: "rate_limited",
      code: "RATE_LIMIT_EMAIL",
      retryable: true
    });
    expect(blockedJson.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("blocks duplicate submissions within the suppression window", async () => {
    const payload = withTransportMetadata(
      buildValidPayload({
        practice: "Duplicate Guard Clinic",
        email: "duplicate@clinic.example"
      })
    );

    const firstResponse = await POST(createRequest(payload));
    expect(firstResponse.status).toBe(201);

    const duplicateResponse = await POST(createRequest(payload));
    const duplicateJson = await readJson<IntakeFailureResponse>(duplicateResponse);

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.headers.get("retry-after")).toMatch(/^\d+$/);
    expect(duplicateJson).toMatchObject({
      ok: false,
      state: "duplicate_submission",
      code: "DUPLICATE_SUBMISSION",
      retryable: true
    });
    expect(duplicateJson.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("persists normalized accepted values only for accepted non-spam submissions", async () => {
    const unnormalizedPayload = {
      ...buildValidPayload(),
      name: "  Dr.   Sara   Ahmed  ",
      practice: "  Durable   Clinic  ",
      email: "  Owner@Durable.EXAMPLE  ",
      city: "  San   Antonio  ",
      state: " tx ",
      phone: " (202) 555-0123 ",
      role: " owner ",
      volume: "6-15",
      notes: "  Interested in pilot launch timing.\nPlease follow up next week.  ",
      website: "   "
    };

    const response = await POST(
      createRequest(
        withTransportMetadata(
          unnormalizedPayload
        )
      )
    );
    const json = await readJson<IntakeSuccessResponse>(response);

    expect(response.status).toBe(201);
    expect(json.ok).toBe(true);
    expect(json.state).toBe("submitted");
    expect(Object.keys(json).sort()).toEqual(["ok", "state", "submissionId", "submittedAt"]);

    const persisted = await prisma.pilotApplication.findUnique({
      where: { id: json.submissionId }
    });

    expect(persisted).not.toBeNull();
    expect(persisted).toMatchObject({
      id: json.submissionId,
      clinicName: "Durable Clinic",
      contactName: "Dr. Sara Ahmed",
      contactRole: "owner",
      email: "Owner@durable.example",
      phone: "6-15",
      city: "San Antonio, TX",
      practiceCity: "San Antonio",
      state: "TX",
      contactPhone: "+12025550123",
      notes: "Interested in pilot launch timing.\nPlease follow up next week."
    });
  });

  it("returns deterministic retryable failures for anti-spam dependency and write failures", async () => {
    const antiSpamPayload = withTransportMetadata(
      buildValidPayload({
        practice: "Retryable AntiSpam",
        email: "retry-anti-spam@clinic.example"
      })
    );

    const findFirstSpy = vi
      .spyOn(prisma.pilotApplication, "findFirst")
      .mockRejectedValueOnce(new Error("simulated anti-spam dependency failure"));
    const antiSpamFailureResponse = await POST(createRequest(antiSpamPayload));
    findFirstSpy.mockRestore();

    const antiSpamFailureJson = await readJson<IntakeFailureResponse>(antiSpamFailureResponse);
    expect(antiSpamFailureResponse.status).toBe(503);

    const persistencePayload = withTransportMetadata(
      buildValidPayload({
        practice: "Retryable Persistence",
        email: "retry-persistence@clinic.example"
      })
    );

    const createSpy = vi
      .spyOn(prisma.pilotApplication, "create")
      .mockRejectedValueOnce(new Error("simulated persistence failure"));
    const persistenceFailureResponse = await POST(createRequest(persistencePayload));
    createSpy.mockRestore();

    const persistenceFailureJson = await readJson<IntakeFailureResponse>(persistenceFailureResponse);
    expect(persistenceFailureResponse.status).toBe(503);
    expect(antiSpamFailureJson).toEqual(persistenceFailureJson);
    expect(persistenceFailureJson).toMatchObject({
      ok: false,
      state: "retryable_failure",
      code: "PERSISTENCE_UNAVAILABLE",
      retryable: true
    });
  });
});
