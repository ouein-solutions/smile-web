import { describe, expect, it } from "vitest";
import { PATIENT_DATA_EXCLUSION_MESSAGE } from "@/lib/domain/pilot-application";
import { validatePilotApplicationPayload } from "@/lib/validation/pilot-application-schema";

const buildValidPayload = (overrides: Record<string, unknown> = {}) => ({
  name: "Dr. Sara Ahmed",
  practice: "Bright Smile Clinic",
  email: "owner@brightsmile.example",
  role: "owner",
  ...overrides
});

const buildEmailWithLength = (length: number): string => {
  const domain = "@clinic.example";
  const localLength = length - domain.length;
  return `${"a".repeat(localLength)}${domain}`;
};

describe("validatePilotApplicationPayload", () => {
  it("accepts canonical payload keys and applies normalization across editable fields", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
      name: "  Dr.   Sara   Ahmed  ",
      practice: "  Bright   Smile Clinic  ",
      email: "  Owner@BrightSmile.EXAMPLE  ",
      location: "  Cairo   Egypt  ",
      role: " owner ",
      volume: "6-15",
      notes: "  Interested in pilot launch timing.\nPlease follow up next week.  ",
      website: "   "
      })
    );

    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.data).toEqual({
      name: "Dr. Sara Ahmed",
      practice: "Bright Smile Clinic",
      email: "Owner@brightsmile.example",
      location: "Cairo Egypt",
      role: "owner",
      volume: "6-15",
      notes: "Interested in pilot launch timing.\nPlease follow up next week.",
      website: undefined
    });
  });

  it("rejects payloads missing required canonical fields", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        name: undefined,
        practice: undefined,
        role: undefined
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "name", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "practice", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "role", code: "MISSING_REQUIRED_FIELD" })
      ])
    );
  });

  it("rejects unsupported v1 payload keys, including consent/ack variants", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        phone: "+201001112223",
        roleTitle: "Founder",
        consent: true,
        consentGiven: true,
        ack: true,
        acknowledged: true
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "phone", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "roleTitle", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "consent", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "consentGiven", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "ack", code: "UNSUPPORTED_FIELD" }),
        expect.objectContaining({ field: "acknowledged", code: "UNSUPPORTED_FIELD" })
      ])
    );
  });

  it("enforces name boundaries (2..120) and allowed normalization", () => {
    const minValid = validatePilotApplicationPayload(buildValidPayload({ name: "Al" }));
    const maxValid = validatePilotApplicationPayload(buildValidPayload({ name: "A".repeat(120) }));
    const tooShort = validatePilotApplicationPayload(buildValidPayload({ name: "A" }));
    const tooLong = validatePilotApplicationPayload(buildValidPayload({ name: "A".repeat(121) }));

    expect(minValid.ok).toBe(true);
    expect(maxValid.ok).toBe(true);
    expect(tooShort.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "name", code: "INVALID_FIELD_VALUE" })])
    );
    expect(tooLong.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "name", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces practice boundaries (2..160)", () => {
    const minValid = validatePilotApplicationPayload(buildValidPayload({ practice: "AB" }));
    const maxValid = validatePilotApplicationPayload(buildValidPayload({ practice: "B".repeat(160) }));
    const tooShort = validatePilotApplicationPayload(buildValidPayload({ practice: "B" }));
    const tooLong = validatePilotApplicationPayload(buildValidPayload({ practice: "B".repeat(161) }));

    expect(minValid.ok).toBe(true);
    expect(maxValid.ok).toBe(true);
    expect(tooShort.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "practice", code: "INVALID_FIELD_VALUE" })])
    );
    expect(tooLong.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "practice", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces email boundaries (6..254) and domain normalization", () => {
    const minValid = validatePilotApplicationPayload(buildValidPayload({ email: "a@b.cd" }));
    const maxValid = validatePilotApplicationPayload(buildValidPayload({ email: buildEmailWithLength(254) }));
    const tooShort = validatePilotApplicationPayload(buildValidPayload({ email: "a@b.c" }));
    const tooLong = validatePilotApplicationPayload(buildValidPayload({ email: buildEmailWithLength(255) }));
    const normalized = validatePilotApplicationPayload(buildValidPayload({ email: "Owner@Clinic.EXAMPLE" }));

    expect(minValid.ok).toBe(true);
    expect(maxValid.ok).toBe(true);
    expect(normalized.ok).toBe(true);
    expect(normalized.data?.email).toBe("Owner@clinic.example");
    expect(tooShort.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "email", code: "INVALID_FIELD_VALUE" })])
    );
    expect(tooLong.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "email", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces location optional boundaries (2..120 when provided)", () => {
    const emptyOptional = validatePilotApplicationPayload(buildValidPayload({ location: "   " }));
    const minValid = validatePilotApplicationPayload(buildValidPayload({ location: "CA" }));
    const maxValid = validatePilotApplicationPayload(buildValidPayload({ location: "C".repeat(120) }));
    const tooShort = validatePilotApplicationPayload(buildValidPayload({ location: "C" }));
    const tooLong = validatePilotApplicationPayload(buildValidPayload({ location: "C".repeat(121) }));

    expect(emptyOptional.ok).toBe(true);
    expect(emptyOptional.data?.location).toBeUndefined();
    expect(minValid.ok).toBe(true);
    expect(maxValid.ok).toBe(true);
    expect(tooShort.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "location", code: "INVALID_FIELD_VALUE" })])
    );
    expect(tooLong.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "location", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces role enum values with trim normalization", () => {
    const trimmedValid = validatePilotApplicationPayload(buildValidPayload({ role: " manager " }));
    const invalid = validatePilotApplicationPayload(buildValidPayload({ role: "lead-owner" }));

    expect(trimmedValid.ok).toBe(true);
    expect(trimmedValid.data?.role).toBe("manager");
    expect(invalid.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "role", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces volume enum values and optional-empty normalization", () => {
    const emptyOptional = validatePilotApplicationPayload(buildValidPayload({ volume: "   " }));
    const valid = validatePilotApplicationPayload(buildValidPayload({ volume: "30+" }));
    const invalid = validatePilotApplicationPayload(buildValidPayload({ volume: "100+" }));

    expect(emptyOptional.ok).toBe(true);
    expect(emptyOptional.data?.volume).toBeUndefined();
    expect(valid.ok).toBe(true);
    expect(valid.data?.volume).toBe("30+");
    expect(invalid.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "volume", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("enforces notes max boundary and preserves intentional line breaks", () => {
    const maxValid = validatePilotApplicationPayload(buildValidPayload({ notes: "N".repeat(2000) }));
    const tooLong = validatePilotApplicationPayload(buildValidPayload({ notes: "N".repeat(2001) }));
    const normalized = validatePilotApplicationPayload(
      buildValidPayload({
        notes: "  First line\nSecond line with spaces   "
      })
    );

    expect(maxValid.ok).toBe(true);
    expect(tooLong.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "notes", code: "INVALID_FIELD_VALUE" })])
    );
    expect(normalized.ok).toBe(true);
    expect(normalized.data?.notes).toBe("First line\nSecond line with spaces");
  });

  it("rejects invalid field types", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        notes: 123
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "notes", code: "INVALID_FIELD_TYPE" })])
    );
  });

  it("rejects unsupported markup delimiters in validated fields", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        name: "Dr. <Sara>"
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "name", code: "INVALID_FIELD_VALUE" })])
    );
  });

  it("rejects prohibited patient-data fields", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        patientName: "John Doe"
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "patientName", code: "PATIENT_DATA_FORBIDDEN" })])
    );

    const patientIssue = result.issues.find((issue) => issue.field === "patientName");
    expect(patientIssue?.message).toContain(PATIENT_DATA_EXCLUSION_MESSAGE);
  });

  it("rejects non-object payload shape as invalid payload", () => {
    const result = validatePilotApplicationPayload(["not-an-object"]);

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: "root", code: "INVALID_PAYLOAD" })])
    );
  });
});
