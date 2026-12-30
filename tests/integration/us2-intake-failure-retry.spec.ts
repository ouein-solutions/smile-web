import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
import { POST } from "@/app/api/pilot-applications/route";
import { resetIntakeAntiSpamState } from "@/lib/anti-spam";
import { prisma } from "@/lib/persistence/prisma-client";
import type { PilotApplicationContractInput } from "@/lib/validation/pilot-application-contract";

interface IntakeSuccessResponse {
  ok: true;
  state: "submitted";
  submissionId: string;
  submittedAt: string;
}

interface IntakeFailureResponse {
  ok: false;
  state: "invalid_payload" | "retryable_failure";
  code: string;
  retryable: boolean;
  message: string;
  issues?: ValidationIssue[];
}

const buildValidPayload = (
  overrides: Partial<PilotApplicationContractInput> = {}
): PilotApplicationContractInput => ({
  name: "Dr. Sara Ahmed",
  practice: "Bright Smile Clinic",
  role: "owner",
  email: "owner@brightsmile.example",
  country: "US",
  city: "Austin",
  marketingConsent: false,
  state: "TX",
  ...overrides
});

const withTimingMetadata = (
  payload: PilotApplicationContractInput,
  metadata: Record<string, unknown> = {}
): Record<string, unknown> => ({
  ...payload,
  completionMs: 6_000,
  ...metadata
});

const createRequest = (body: unknown): NextRequest =>
  new NextRequest("https://example.test/api/pilot-applications", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "198.51.100.20"
    },
    body: JSON.stringify(body)
  });

const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

describe("US2 intake failure/retry integration", () => {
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

  it("returns invalid guidance for missing required fields", async () => {
    const response = await POST(
      createRequest({
        practice: "Bright Smile Clinic",
        email: "owner@brightsmile.example"
      })
    );
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json).toMatchObject({
      ok: false,
      state: "invalid_payload",
      code: "VALIDATION_FAILED",
      retryable: true
    });
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "name", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "role", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "city", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "country", code: "MISSING_REQUIRED_FIELD" })
      ])
    );
  });

  it.each([undefined, "   "])("persists a valid submit with optional phone %j before reporting success", async (phone) => {
    const response = await POST(
      createRequest(
        withTimingMetadata(
          buildValidPayload({
            practice: "Durable Submit Clinic",
            email: "durable-submit@clinic.example",
            phone
          })
        )
      )
    );
    const json = await readJson<IntakeSuccessResponse>(response);

    expect(response.status).toBe(201);
    expect(json).toMatchObject({
      ok: true,
      state: "submitted"
    });

    const persisted = await prisma.pilotApplication.findUnique({
      where: { id: json.submissionId }
    });
    expect(persisted).not.toBeNull();
    expect(persisted).toMatchObject({
      id: json.submissionId,
      clinicName: "Durable Submit Clinic",
      contactName: "Dr. Sara Ahmed",
      contactRole: "owner",
      email: "durable-submit@clinic.example",
      contactPhone: null
    });
  });

  it("returns retryable failure on transient dependency error", async () => {
    const payload = withTimingMetadata(
      buildValidPayload({
        practice: "Retry Submit Clinic",
        email: "retry-submit@clinic.example"
      })
    );

    const findFirstSpy = vi
      .spyOn(prisma.pilotApplication, "findFirst")
      .mockRejectedValueOnce(new Error("simulated transient dependency failure"));
    const failedResponse = await POST(createRequest(payload));
    findFirstSpy.mockRestore();

    const failedJson = await readJson<IntakeFailureResponse>(failedResponse);
    expect(failedResponse.status).toBe(503);
    expect(failedJson).toMatchObject({
      ok: false,
      state: "retryable_failure",
      code: "PERSISTENCE_UNAVAILABLE",
      retryable: true
    });

    const persistedCount = await prisma.pilotApplication.count({
      where: {
        clinicName: "Retry Submit Clinic",
        email: "retry-submit@clinic.example"
      }
    });
    expect(persistedCount).toBe(0);
  });
});
