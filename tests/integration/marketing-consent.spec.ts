import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as intake } from "@/app/api/pilot-applications/route";
import { POST as unsubscribe } from "@/app/api/unsubscribe/route";
import { resetIntakeAntiSpamState } from "@/lib/anti-spam";
import { getMarketingConsentStatus } from "@/lib/domain/pilot-application";
import { getPilotApplicationById } from "@/lib/persistence/pilot-application-repository";
import { prisma } from "@/lib/persistence/prisma-client";

const signKey = "test-only-marketing-unsubscribe-key-not-used-in-production";

function submitApplication(overrides: Record<string, unknown> = {}) {
  return intake(new NextRequest("https://example.test/api/pilot-applications", {
    method: "POST",
    body: JSON.stringify({
      name: "Amina Ahmed", practice: "Test Dental", email: "test@clinic.example", role: "owner",
      country: "EG", city: "Cairo", phone: "01001234567", completionMs: 6000, ...overrides
    })
  }));
}

function withdraw(token: unknown) {
  return unsubscribe(new Request("https://example.test/api/unsubscribe", { method: "POST", body: JSON.stringify({ token }) }));
}

describe("optional marketing consent and withdrawal", () => {
  beforeEach(async () => {
    vi.stubEnv("MARKETING_UNSUBSCRIBE_SECRET", signKey);
    resetIntakeAntiSpamState();
    await prisma.pilotApplication.deleteMany();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("persists an international application without region or marketing opt-in", async () => {
    const response = await submitApplication();
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).not.toHaveProperty("unsubscribeToken");
    const row = await prisma.pilotApplication.findUniqueOrThrow({ where: { id: body.submissionId } });
    expect(row).toMatchObject({ country: "EG", practiceCity: "Cairo", city: "Cairo", state: null, contactPhone: "+201001234567",
      marketingConsent: false, marketingConsentRecordedAt: expect.any(Date), marketingUnsubscribeId: null, marketingUnsubscribedAt: null });
  });

  it.each([undefined, null, "", "+\u0662\u0660"])("stores an absent contact phone as null (%s)", async (phone) => {
    const response = await submitApplication({ phone });
    expect(response.status).toBe(201);
    const { submissionId } = await response.json();
    const record = await prisma.pilotApplication.findUniqueOrThrow({ where: { id: submissionId } });
    expect(record.contactPhone).toBeNull();
  });

  it.each([
    ["EG", "+\u0664\u0669 30-123456", "+4930123456"],
    ["CA", "+1 (202) 555-0123", "+12025550123"],
    ["IT", "02 12345678", "+390212345678"]
  ])("normalizes the phone for a %s application without changing its residence country", async (country, phone, expected) => {
    const response = await submitApplication({ country, phone });
    expect(response.status).toBe(201);
    const { submissionId } = await response.json();
    const record = await getPilotApplicationById(submissionId);
    expect(record).toMatchObject({ country, contactPhone: expected });
  });

  it("rejects an invalid supplied phone without writing an application", async () => {
    const response = await submitApplication({ phone: "+20 +20 1001234567" });
    expect(response.status).toBe(422);
    expect(await response.json()).toMatchObject({ issues: expect.arrayContaining([expect.objectContaining({ field: "phone", code: "INVALID_FIELD_VALUE" })]) });
    expect(await prisma.pilotApplication.count()).toBe(0);
  });

  it("issues a signed opt-in link and makes withdrawal repeatable without touching application communications", async () => {
    const response = await submitApplication({ state: "Cairo Governorate", marketingConsent: true });
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const { unsubscribeToken, submissionId } = await response.json();
    expect(unsubscribeToken).toMatch(/^[\w-]{43}\.[\w-]{43}$/);
    const copy = await submitApplication({ email: "TEST@clinic.example", practice: "Another Dental", marketingConsent: true });
    expect(copy.status).toBe(201);
    const second = await copy.json();

    const record = await getPilotApplicationById(submissionId);
    expect(record).toMatchObject({ city: "Cairo", state: "Cairo Governorate", marketingConsentRecordedAt: expect.any(String) });
    expect(record).not.toHaveProperty("marketingUnsubscribeId");
    if (!record) throw new Error("Expected application record");
    expect(getMarketingConsentStatus(record)).toBe("opted_in");

    const malformed = await withdraw("not-a-token");
    expect(malformed.status).toBe(400);
    expect((await getPilotApplicationById(submissionId))?.marketingUnsubscribedAt).toBeUndefined();
    expect((await withdraw(unsubscribeToken)).status).toBe(204);
    const updated = await getPilotApplicationById(submissionId);
    expect(updated).toMatchObject({ status: "submitted", email: "test@clinic.example", marketingConsent: true,
      marketingConsentRecordedAt: record.marketingConsentRecordedAt, marketingUnsubscribedAt: expect.any(String) });
    expect((await getPilotApplicationById(second.submissionId))?.marketingUnsubscribedAt).toBe(updated?.marketingUnsubscribedAt);
    expect((await withdraw(unsubscribeToken)).status).toBe(204);
    expect((await getPilotApplicationById(submissionId))?.marketingUnsubscribedAt).toBe(updated?.marketingUnsubscribedAt);
  });
});