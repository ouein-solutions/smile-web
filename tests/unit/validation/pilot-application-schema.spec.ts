import { describe, expect, it } from "vitest";
import { PATIENT_DATA_EXCLUSION_MESSAGE } from "@/lib/domain/pilot-application";
import { applicationCallingCode } from "@/lib/domain/application-phone";
import { validatePilotApplicationPayload } from "@/lib/validation/pilot-application-schema";

const buildValidPayload = (overrides: Record<string, unknown> = {}) => ({
  name: "Dr. Sara Ahmed",
  practice: "Bright Smile Clinic",
  email: "owner@brightsmile.example",
  country: "US",
  city: "Austin",
  state: "TX",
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
      city: "  San   Antonio  ",
      state: " tx ",
      phone: " +1 (202) 555-0123 ",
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
      country: "US",
      city: "San Antonio",
      state: "TX",
      phone: "+12025550123",
      role: "owner",
      volume: "6-15",
      notes: "Interested in pilot launch timing.\nPlease follow up next week.",
      marketingConsent: false,
      website: undefined
    });
  });

  it("rejects payloads missing required canonical fields", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        name: undefined,
        practice: undefined,
        country: undefined,
        city: undefined,
        role: undefined
      })
    );

    expect(result.ok).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "name", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "practice", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "country", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "city", code: "MISSING_REQUIRED_FIELD" }),
        expect.objectContaining({ field: "role", code: "MISSING_REQUIRED_FIELD" })
      ])
    );
  });

  it("rejects the legacy location key and unsupported consent/ack variants", () => {
    const result = validatePilotApplicationPayload(
      buildValidPayload({
        location: "Austin, TX",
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
        expect.objectContaining({ field: "location", code: "UNSUPPORTED_FIELD" }),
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

  it("requires a city with the existing place-name boundaries", () => {
    expect(validatePilotApplicationPayload(buildValidPayload({ city: "Ab" })).ok).toBe(true);
    expect(validatePilotApplicationPayload(buildValidPayload({ city: "C".repeat(120) })).ok).toBe(true);
    for (const city of ["   ", "C", "C".repeat(121), "New\u000bYork", "<Austin>"]) {
      expect(validatePilotApplicationPayload(buildValidPayload({ city })).issues).toContainEqual(
        expect.objectContaining({ field: "city", code: "INVALID_FIELD_VALUE" })
      );
    }
  });

  it("accepts international country codes and optional state or region names", () => {
    for (const state of ["tx", " DC ", "GU", "PR", "VI", "AS", "MP"]) {
      expect(validatePilotApplicationPayload(buildValidPayload({ state })).data?.state).toBe(state.trim().toUpperCase());
    }
    expect(validatePilotApplicationPayload(buildValidPayload({ country: " ca ", state: " British   Columbia " })).data)
      .toMatchObject({ country: "CA", state: "British Columbia" });
    expect(validatePilotApplicationPayload(buildValidPayload({ country: "DE", state: " " })).data?.state).toBeUndefined();
    expect(validatePilotApplicationPayload(buildValidPayload({ country: " ZZ " })).issues).toContainEqual(
      expect.objectContaining({ field: "country", code: "INVALID_FIELD_VALUE" })
    );
    expect(validatePilotApplicationPayload(buildValidPayload({ state: "<Bavaria>" })).issues).toContainEqual(
      expect.objectContaining({ field: "state", code: "INVALID_FIELD_VALUE" })
    );
  });

  it("omits blank phone and normalizes domestic and +1 phone formats", () => {
    for (const phone of [undefined, null, "", "  ", "+20", "+\u0669\u0666\u0666", " +1 "]) {
      const result = validatePilotApplicationPayload(buildValidPayload({ phone }));
      expect(result.ok).toBe(true);
      expect(result.data?.phone).toBeUndefined();
    }
    for (const phone of ["2025550123", "(202) 555-0123", "1.202.555.0123", "+1 202 555 0123"]) {
      expect(validatePilotApplicationPayload(buildValidPayload({ phone })).data?.phone).toBe("+12025550123");
    }
  });

  it("normalizes international numbers and uses the selected country for national numbers", () => {
    expect(validatePilotApplicationPayload(buildValidPayload({ phone: "+1 (416) 555-0123" })).data?.phone).toBe("+14165550123");
    expect(validatePilotApplicationPayload(buildValidPayload({ phone: "+44 7400 123456" })).data?.phone).toBe("+447400123456");
    expect(validatePilotApplicationPayload(buildValidPayload({ country: "GB", phone: "07400 123456" })).data?.phone).toBe("+447400123456");
    expect(validatePilotApplicationPayload(buildValidPayload({ country: "EG", phone: "\u0660\u0661\u0660\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667" })).data?.phone)
      .toBe("+201001234567");
  });

  it("keeps the dialing region independent of residence and handles shared codes and trunk prefixes", () => {
    const result = validatePilotApplicationPayload(buildValidPayload({ phone: "(020) 7946-0018", country: "DE" }), "GB");
    expect(result.data).toMatchObject({ country: "DE", phone: "+442079460018" });
    expect(validatePilotApplicationPayload(buildValidPayload({ phone: "416-555-0123", country: "EG" }), "CA").data?.phone)
      .toBe("+14165550123");
    expect(validatePilotApplicationPayload(buildValidPayload({ phone: "02 1234 5678", country: "IT" })).data?.phone)
      .toBe("+390212345678");
    for (const [region, code] of Object.entries({ EG: "20", SA: "966", AE: "971", DE: "49", ES: "34", GB: "44", US: "1", CA: "1", PN: "64" })) {
      expect(applicationCallingCode(region)).toBe(code);
    }
    expect(applicationCallingCode("AQ")).toBeUndefined();
  });

  it("rejects malformed or extended numbers", () => {
    for (const phone of ["123", "202-555-0123 x1", "<2025550123>", "0".repeat(33)]) {
      expect(validatePilotApplicationPayload(buildValidPayload({ phone })).issues).toContainEqual(
        expect.objectContaining({ field: "phone", code: "INVALID_FIELD_VALUE", message: expect.stringMatching(/valid phone number/) })
      );
    }
  });

  it("defaults marketing consent to false and only accepts a boolean when supplied", () => {
    expect(validatePilotApplicationPayload(buildValidPayload()).data?.marketingConsent).toBe(false);
    expect(validatePilotApplicationPayload(buildValidPayload({ marketingConsent: true })).data?.marketingConsent).toBe(true);
    expect(validatePilotApplicationPayload(buildValidPayload({ marketingConsent: "true" })).issues).toContainEqual(
      expect.objectContaining({ field: "marketingConsent", code: "INVALID_FIELD_TYPE" })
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
