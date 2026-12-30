import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/pilot-applications/route";
import { resetIntakeAntiSpamState } from "@/lib/anti-spam";
import { prisma } from "@/lib/persistence/prisma-client";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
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
  state: "invalid_payload" | "spam_rejected";
  code: string;
  retryable: boolean;
  message: string;
  issues?: ValidationIssue[];
}

const buildValidPayload = (
  overrides: Record<string, unknown> = {}
): PilotApplicationContractInput & Record<string, unknown> => ({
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

const withTimingMetadata = (
  payload: Record<string, unknown>
): Record<string, unknown> => ({
  ...payload,
  completionMs: 6_000
});

const createRequest = (body: unknown, headers: HeadersInit = {}): NextRequest => {
  const requestHeaders = new Headers({
    "content-type": "application/json",
    "x-forwarded-for": "198.51.100.20"
  });

  for (const [key, value] of Object.entries(headers)) {
    requestHeaders.set(key, value);
  }

  return new NextRequest("https://example.test/api/pilot-applications", {
    method: "POST",
    headers: requestHeaders,
    body: typeof body === "string" ? body : JSON.stringify(body)
  });
};

const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

const buildEmailWithLength = (length: number): string => {
  const domain = "@clinic.example";
  const localLength = length - domain.length;
  return `${"a".repeat(localLength)}${domain}`;
};

describe("US2 canonical boundary and normalization integration", () => {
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

  it("persists normalized canonical values for all editable fields", async () => {
    const response = await POST(
      createRequest(
        withTimingMetadata(
          buildValidPayload({
            name: "  Dr.   Sara   Ahmed  ",
            practice: "  Bright   Smile Clinic  ",
            email: "  Owner@BrightSmile.EXAMPLE  ",
            city: "  San   Antonio  ",
            state: " tx ",
            phone: " +1 (202) 555-0123 ",
            role: " manager ",
            volume: "16-30",
            notes: "  Interested in pilot launch timing.\nPlease follow up next week.  ",
            website: "   "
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
      clinicName: "Bright Smile Clinic",
      contactName: "Dr. Sara Ahmed",
      contactRole: "manager",
      email: "Owner@brightsmile.example",
      city: "San Antonio, TX",
      practiceCity: "San Antonio",
      state: "TX",
      contactPhone: "+12025550123",
      phone: "16-30",
      notes: "Interested in pilot launch timing.\nPlease follow up next week."
    });
  });

  it("accepts canonical maximum boundary lengths for editable fields", async () => {
    const response = await POST(
      createRequest(
        withTimingMetadata(
          buildValidPayload({
            name: "N".repeat(120),
            practice: "P".repeat(160),
            email: buildEmailWithLength(254),
            city: "L".repeat(120),
            role: "associate",
            volume: "30+",
            notes: "X".repeat(2000)
          })
        )
      )
    );
    const json = await readJson<IntakeSuccessResponse>(response);

    expect(response.status).toBe(201);

    const persisted = await prisma.pilotApplication.findUnique({
      where: { id: json.submissionId }
    });

    expect(persisted?.contactName.length).toBe(120);
    expect(persisted?.clinicName.length).toBe(160);
    expect(persisted?.email.length).toBe(254);
    expect(persisted?.practiceCity?.length).toBe(120);
    expect(persisted?.notes?.length).toBe(2000);
    expect(persisted?.contactRole).toBe("associate");
    expect(persisted?.phone).toBe("30+");
  });

  it.each([
    { field: "name", payload: { name: "A" } },
    { field: "name", payload: { name: "A".repeat(121) } },
    { field: "practice", payload: { practice: "B" } },
    { field: "practice", payload: { practice: "B".repeat(161) } },
    { field: "email", payload: { email: "a@b.c" } },
    { field: "email", payload: { email: buildEmailWithLength(255) } },
    { field: "city", payload: { city: " " } },
    { field: "city", payload: { city: "C" } },
    { field: "city", payload: { city: "C".repeat(121) } },
    { field: "country", payload: { country: "ZZ" } },
    { field: "state", payload: { state: "A".repeat(121) } },
    { field: "phone", payload: { phone: "+1 416 555" } },
    { field: "role", payload: { role: "lead-owner" } },
    { field: "volume", payload: { volume: "100+" } },
    { field: "notes", payload: { notes: "N".repeat(2001) } }
  ])("rejects invalid canonical boundary or enum input for $field", async ({ field, payload }) => {
    const response = await POST(createRequest(withTimingMetadata(buildValidPayload(payload))));
    const json = await readJson<IntakeFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json.code).toBe("VALIDATION_FAILED");
    expect(json.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field, code: "INVALID_FIELD_VALUE" })])
    );
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects the legacy location key, roleTitle, and consent/ack variants", async () => {
    const response = await POST(
      createRequest(
        withTimingMetadata(
          buildValidPayload({
            location: "Austin, TX",
            roleTitle: "Founder",
            consent: true,
            consentGiven: true,
            ack: true,
            acknowledged: true
          })
        )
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

  it("applies honeypot website anti-spam disposition with no durable write", async () => {
    const response = await POST(
      createRequest(
        withTimingMetadata(
          buildValidPayload({
            website: "https://bot.example"
          })
        )
      )
    );
    const json = await readJson<IntakeAcceptedResponse>(response);

    expect(response.status).toBe(202);
    expect(json).toEqual({
      ok: true,
      state: "submitted"
    });
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("rejects malformed payloads deterministically", async () => {
    const invalidJsonResponse = await POST(createRequest("{"));
    const invalidJson = await readJson<IntakeFailureResponse>(invalidJsonResponse);
    expect(invalidJsonResponse.status).toBe(400);
    expect(invalidJson.code).toBe("INVALID_JSON");

    const invalidShapeResponse = await POST(createRequest(["not-an-object"]));
    const invalidShape = await readJson<IntakeFailureResponse>(invalidShapeResponse);
    expect(invalidShapeResponse.status).toBe(400);
    expect(invalidShape.code).toBe("INVALID_PAYLOAD");

    expect(await prisma.pilotApplication.count()).toBe(0);
  });
});
