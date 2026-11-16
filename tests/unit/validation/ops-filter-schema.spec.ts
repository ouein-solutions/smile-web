import { describe, expect, it } from "vitest";
import { PATIENT_DATA_EXCLUSION_MESSAGE } from "@/lib/domain/pilot-application";
import { validateOpsFilterPayload } from "@/lib/validation/ops-filter-schema";

describe("validateOpsFilterPayload", () => {
  it("accepts a valid filter payload and normalizes statuses", () => {
    const result = validateOpsFilterPayload({
      from: "2026-01-01",
      to: "2026-12-31",
      status: ["submitted, in_review", "accepted", "submitted"],
      q: "  cairo  "
    });

    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.data).toEqual({
      from: "2026-01-01",
      to: "2026-12-31",
      statuses: ["submitted", "in_review", "accepted"],
      q: "cairo"
    });
  });

  it("accepts payloads with missing optional fields", () => {
    const result = validateOpsFilterPayload({});

    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.data).toEqual({
      from: undefined,
      to: undefined,
      statuses: undefined,
      q: undefined
    });
  });

  it("rejects invalid field types", () => {
    const result = validateOpsFilterPayload({
      from: 20260101,
      status: [true]
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "from", code: "INVALID_FIELD_TYPE" }),
        expect.objectContaining({ field: "status", code: "INVALID_FIELD_TYPE" })
      ])
    );
  });

  it("rejects unsupported status values", () => {
    const result = validateOpsFilterPayload({
      status: "submitted, archived"
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "status", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it('rejects filters where "from" is later than "to"', () => {
    const result = validateOpsFilterPayload({
      from: "2026-12-31",
      to: "2026-01-01"
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "from", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("rejects unsupported and prohibited patient-data fields", () => {
    const result = validateOpsFilterPayload({
      q: "test",
      page: 1,
      patientEmail: "patient@example.com"
    });

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "page", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "patientEmail", code: "PATIENT_DATA_FORBIDDEN" })
      ])
    );

    const patientIssue = result.issues.find((issue) => issue.field === "patientEmail");
    expect(patientIssue?.message).toContain(PATIENT_DATA_EXCLUSION_MESSAGE);
  });
});
