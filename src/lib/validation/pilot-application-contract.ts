import { z } from "zod";
import { parseApplicationPhone } from "@/lib/domain/application-phone";
import { isApplicationCountry } from "@/lib/domain/countries";
import { US_STATE_LABELS } from "@/lib/validation/us-state-options";

export const PILOT_APPLICATION_CANONICAL_V2_KEYS = [
  "name",
  "practice",
  "email",
  "country",
  "city",
  "state",
  "phone",
  "role",
  "volume",
  "notes",
  "marketingConsent",
  "website"
] as const;

export const PILOT_APPLICATION_ROLE_OPTIONS = ["owner", "associate", "manager", "other"] as const;
export const PILOT_APPLICATION_VOLUME_OPTIONS = ["1-5", "6-15", "16-30", "30+"] as const;

export type PilotApplicationRole = (typeof PILOT_APPLICATION_ROLE_OPTIONS)[number];
export type PilotApplicationVolume = (typeof PILOT_APPLICATION_VOLUME_OPTIONS)[number];

export interface PilotApplicationContractInput {
  name: string;
  practice: string;
  email: string;
  country: string;
  city: string;
  state?: string;
  phone?: string;
  role: PilotApplicationRole;
  volume?: PilotApplicationVolume;
  notes?: string;
  marketingConsent: boolean;
  website?: string;
}

export const isPilotApplicationPayloadShape = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const MARKUP_DELIMITER_PATTERN = /[<>]/;
const NAME_PATTERN = /^[\p{L}\p{M} .'-]+$/u;
const PRACTICE_PATTERN = /^[\p{L}\p{M}\p{N} &.'/()\-]+$/u;
const LOCATION_PATTERN = /^[\p{L}\p{M}\p{N} ,.'\u2019/#()\u00b7\-]+$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const collapseInternalSpaces = (value: string): string => value.replace(/[^\S\r\n]+/g, " ").trim();

const normalizeOptionalString = (value: string | undefined): string | undefined => {
  if (value === undefined) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const normalizeEmailDomain = (value: string): string => {
  const trimmed = value.trim();
  const atIndex = trimmed.lastIndexOf("@");

  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return trimmed;
  }

  const localPart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1).toLowerCase();
  return `${localPart}@${domainPart}`;
};

const requiredStringField = (field: keyof PilotApplicationContractInput) =>
  z
    .string({
      error: (issue) =>
        (issue as { input?: unknown }).input === undefined
          ? `Field "${field}" is required.`
          : `Field "${field}" must be a string.`
    })
    .trim()
    .min(1, { message: `Field "${field}" cannot be empty.` });

const optionalStringField = (field: keyof PilotApplicationContractInput) =>
  z
    .string({
      error: `Field "${field}" must be a string.`
    })
    .optional()
    .transform((value) => normalizeOptionalString(value));

const nameFieldSchema = requiredStringField("name")
  .transform((value) => collapseInternalSpaces(value))
  .superRefine((value, ctx) => {
    if (value.length < 2 || value.length > 120) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "name" must be between 2 and 120 characters.'
      });
    }

    if (CONTROL_CHARACTER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "name" contains unsupported control characters.'
      });
    }

    if (MARKUP_DELIMITER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "name" contains unsupported markup delimiters.'
      });
    }

    if (!NAME_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "name" contains unsupported characters.'
      });
    }
  });

const practiceFieldSchema = requiredStringField("practice")
  .transform((value) => collapseInternalSpaces(value))
  .superRefine((value, ctx) => {
    if (value.length < 2 || value.length > 160) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "practice" must be between 2 and 160 characters.'
      });
    }

    if (CONTROL_CHARACTER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "practice" contains unsupported control characters.'
      });
    }

    if (MARKUP_DELIMITER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "practice" contains unsupported markup delimiters.'
      });
    }

    if (!PRACTICE_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "practice" contains unsupported characters.'
      });
    }
  });

const emailFieldSchema = requiredStringField("email")
  .transform((value) => normalizeEmailDomain(value))
  .superRefine((value, ctx) => {
    if (value.length < 6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "email" must be at least 6 characters.'
      });
    }

    if (value.length > 254) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "email" must be 254 characters or fewer.'
      });
    }

    if (CONTROL_CHARACTER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "email" contains unsupported control characters.'
      });
    }

    if (!EMAIL_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "email" must be a valid email address.'
      });
    }
  });

const cityFieldSchema = requiredStringField("city")
  .superRefine((value, ctx) => {
    const city = collapseInternalSpaces(value);
    if (city.length < 2 || city.length > 120) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "city" must be between 2 and 120 characters.'
      });
    }

    if (CONTROL_CHARACTER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "city" contains unsupported control characters.'
      });
    }

    if (MARKUP_DELIMITER_PATTERN.test(value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "city" contains unsupported markup delimiters.'
      });
    }

    if (!LOCATION_PATTERN.test(city)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "city" contains unsupported characters.'
      });
    }
  })
  .transform(collapseInternalSpaces);

const countryFieldSchema = requiredStringField("country")
  .transform((value) => value.toUpperCase())
  .refine(isApplicationCountry, "Select a valid country or territory.");

const stateFieldSchema = optionalStringField("state")
  .refine((value) => value === undefined || (value.length <= 120 && LOCATION_PATTERN.test(value)),
    'Field "state" must be a region name of 120 characters or fewer.')
  .transform((value) => value === undefined ? undefined : collapseInternalSpaces(value));

const notesFieldSchema = optionalStringField("notes").superRefine((value, ctx) => {
  if (value === undefined) {
    return;
  }

  if (value.length > 2000) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Field "notes" must be 2000 characters or fewer.'
    });
  }

  if (CONTROL_CHARACTER_PATTERN.test(value)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Field "notes" contains unsupported control characters.'
    });
  }

  if (MARKUP_DELIMITER_PATTERN.test(value)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Field "notes" contains unsupported markup delimiters.'
    });
  }
});

const websiteFieldSchema = optionalStringField("website").superRefine((value, ctx) => {
  if (value === undefined) {
    return;
  }

  if (value.length > 2048) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Field "website" must be 2048 characters or fewer.'
    });
  }
});

const roleFieldSchema = requiredStringField("role").pipe(
  z.enum(PILOT_APPLICATION_ROLE_OPTIONS, {
    error: 'Field "role" must be one of owner, associate, manager, or other.'
  })
);

const volumeFieldSchema = optionalStringField("volume")
  .superRefine((value, ctx) => {
    if (value === undefined) {
      return;
    }

    if (!PILOT_APPLICATION_VOLUME_OPTIONS.includes(value as PilotApplicationVolume)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Field "volume" must be one of 1-5, 6-15, 16-30, or 30+.'
      });
    }
  })
  .transform((value) => value as PilotApplicationVolume | undefined);

const applicationFields = z
  .object({
    name: nameFieldSchema,
    practice: practiceFieldSchema,
    email: emailFieldSchema,
    country: countryFieldSchema,
    city: cityFieldSchema,
    state: stateFieldSchema,
    phone: z.string().nullish(),
    role: roleFieldSchema,
    volume: volumeFieldSchema,
    notes: notesFieldSchema,
    marketingConsent: z.boolean().default(false),
    website: websiteFieldSchema
  })
  .strict();

export const createPilotApplicationContract = (phoneCountry?: string): z.ZodType<PilotApplicationContractInput> =>
  applicationFields.transform((application, ctx) => {
    const { country, state, phone } = application;
    const regionCode = state?.toUpperCase();
    const normalizedState = country === "US" && regionCode && Object.hasOwn(US_STATE_LABELS, regionCode)
      ? regionCode : state;
    const parsedPhone = parseApplicationPhone(phone, phoneCountry ?? country);
    if (!parsedPhone.ok) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Enter a valid phone number, including its country code if international." });
      return z.NEVER;
    }

    return { ...application, state: normalizedState, phone: parsedPhone.number?.number };
  });

export const pilotApplicationContractSchema = createPilotApplicationContract();
