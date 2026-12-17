"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type HTMLInputTypeAttribute
} from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PATIENT_DATA_EXCLUSION_MESSAGE, type ValidationIssue } from "@/lib/domain/pilot-application";
import { PROTOTYPE_COPY } from "@/lib/content/prototype-copy";
import {
  PILOT_APPLICATION_PHONE_MAX_LENGTH,
  PILOT_APPLICATION_ROLE_OPTIONS,
  PILOT_APPLICATION_VOLUME_OPTIONS,
  type PilotApplicationContractInput,
  type PilotApplicationRole,
  type PilotApplicationVolume
} from "@/lib/validation/pilot-application-contract";
import { mapIssueToFeedback, summarizeIssueFeedback } from "@/lib/validation/issue-taxonomy";
import { validatePilotApplicationPayload } from "@/lib/validation/pilot-application-schema";
import { US_STATE_LABELS } from "@/lib/validation/us-state-options";
import { usePilotSubmit } from "./usePilotSubmit";

type PilotFormValues = {
  name: string;
  practice: string;
  email: string;
  city: string;
  state: string;
  phone: string;
  role: PilotApplicationRole | "";
  volume: PilotApplicationVolume | "";
  notes: string;
  website: string;
};

type FieldName = keyof PilotFormValues;
type FieldElement = HTMLElement;
type FieldErrors = Partial<Record<FieldName, string>>;

type TextFieldName = "name" | "practice" | "email" | "city" | "phone";
type TextFieldConfig = Readonly<{
  id: string;
  name: TextFieldName;
  label: string;
  required?: boolean;
  type?: HTMLInputTypeAttribute;
  autoComplete?: string;
  maxLength?: number;
  placeholder?: string;
  legacyLabel?: string;
}>;

const APPLY_COPY = PROTOTYPE_COPY.apply;
const DEFAULT_SUMMARY_MESSAGE = "Please review the highlighted fields and retry.";

const EMPTY_FORM_VALUES: PilotFormValues = {
  name: "",
  practice: "",
  email: "",
  city: "",
  state: "",
  phone: "",
  role: "",
  volume: "",
  notes: "",
  website: ""
};

const TEXT_FIELDS: readonly TextFieldConfig[] = [
  {
    id: "f-name",
    name: "name",
    label: "Your name",
    required: true,
    autoComplete: "name",
    maxLength: 120,
    legacyLabel: "Contact person name"
  },
  {
    id: "f-practice",
    name: "practice",
    label: "Practice name",
    required: true,
    autoComplete: "organization",
    maxLength: 160,
    legacyLabel: "Clinic/practice name"
  },
  {
    id: "f-email",
    name: "email",
    label: "Work email",
    required: true,
    type: "email",
    autoComplete: "email",
    maxLength: 254
  },
  {
    id: "f-city",
    name: "city",
    label: "City",
    required: true,
    autoComplete: "address-level2",
    maxLength: 120,
    placeholder: "e.g. Austin"
  },
  {
    id: "f-phone",
    name: "phone",
    label: "Phone number",
    type: "tel",
    autoComplete: "tel",
    maxLength: PILOT_APPLICATION_PHONE_MAX_LENGTH
  }
];

const ROLE_LABELS: Readonly<Record<PilotApplicationRole, string>> = {
  owner: "Dentist / practice owner",
  associate: "Associate dentist",
  manager: "Office or practice manager",
  other: "Other"
};

const VOLUME_LABELS: Readonly<Record<PilotApplicationVolume, string>> = {
  "1-5": "1–5",
  "6-15": "6–15",
  "16-30": "16–30",
  "30+": "More than 30"
};

const isPilotFieldName = (name: string): name is FieldName =>
  Object.prototype.hasOwnProperty.call(EMPTY_FORM_VALUES, name);

const toOptionalValue = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const buildSummaryMessages = (issues: readonly ValidationIssue[], fallbackMessage?: string): string[] => {
  const summaries = summarizeIssueFeedback(issues.map((issue) => mapIssueToFeedback(issue)));

  if (fallbackMessage) {
    const trimmedFallback = fallbackMessage.trim();
    if (trimmedFallback.length > 0 && !summaries.includes(trimmedFallback)) {
      summaries.push(trimmedFallback);
    }
  }

  if (summaries.length === 0) {
    summaries.push(DEFAULT_SUMMARY_MESSAGE);
  }

  return summaries;
};

const mapFieldErrors = (issues: readonly ValidationIssue[]): FieldErrors => {
  const nextErrors: FieldErrors = {};

  for (const issue of issues) {
    const feedback = mapIssueToFeedback(issue);
    if (!feedback.field || !feedback.inlineMessage || nextErrors[feedback.field]) {
      continue;
    }

    nextErrors[feedback.field] = feedback.inlineMessage;
  }

  return nextErrors;
};

function FieldIndicator({ required }: Readonly<{ required?: boolean }>) {
  return (
    <>
      {" "}
      {required ? (
        <span aria-hidden="true" className="text-[#7c2430] before:content-['*']" />
      ) : (
        <span className="font-normal text-[#4b5b62]">(optional)</span>
      )}
    </>
  );
}

function InputField({
  field,
  value,
  error,
  onChange,
  onBlur,
  inputRef
}: Readonly<{
  field: TextFieldConfig;
  value: string;
  error?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onBlur: (event: FocusEvent<HTMLInputElement>) => void;
  inputRef: (element: HTMLInputElement | null) => void;
}>) {
  const errorId = `${field.id}-error`;
  const hasError = Boolean(error);

  return (
    <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[6px]">
      <label htmlFor={field.id} className="text-sm font-medium text-[#16232b]">
        {field.label}
        <FieldIndicator required={field.required} />
        {field.legacyLabel ? <span className="sr-only">{` (${field.legacyLabel})`}</span> : null}
      </label>
      <Input
        id={field.id}
        name={field.name}
        type={field.type ?? "text"}
        autoComplete={field.autoComplete}
        required={field.required}
        maxLength={field.maxLength}
        placeholder={field.placeholder}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        ref={inputRef}
      />
      {hasError ? (
        <p id={errorId} className="text-sm font-medium text-[#7c2430]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function PilotApplicationForm() {
  const [formValues, setFormValues] = useState<PilotFormValues>(EMPTY_FORM_VALUES);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [summaryMessages, setSummaryMessages] = useState<string[]>([]);
  const startedAtRef = useRef<number>(Date.now());
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const sentTitleRef = useRef<HTMLHeadingElement | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const fieldRefs = useRef<Partial<Record<FieldName, FieldElement | null>>>({});
  const { submitState, submitError, submitApplication, resetSubmitState } = usePilotSubmit();

  const isSent = submitState === "success";
  const showServerError = submitState === "error" && summaryMessages.length === 0;

  const buildPayload = (): PilotApplicationContractInput => ({
    name: formValues.name,
    practice: formValues.practice,
    email: formValues.email,
    role: formValues.role as PilotApplicationRole,
    city: formValues.city,
    state: formValues.state,
    phone: toOptionalValue(formValues.phone),
    volume: formValues.volume === "" ? undefined : (formValues.volume as PilotApplicationVolume),
    notes: toOptionalValue(formValues.notes),
    website: formValues.website
  });

  const clearFieldError = (fieldName: FieldName) => {
    setFieldErrors((current) => {
      if (!current[fieldName]) {
        return current;
      }

      const next = { ...current };
      delete next[fieldName];
      return next;
    });
  };

  const focusFeedbackTarget = (fieldName: FieldName | null) => {
    if (fieldName) {
      fieldRefs.current[fieldName]?.focus();
      return;
    }

    setTimeout(() => {
      summaryRef.current?.focus();
    }, 0);
  };

  const applyValidationIssues = (issues: ValidationIssue[], fallbackMessage?: string) => {
    const mappedFieldErrors = mapFieldErrors(issues);
    const firstInvalidField = Object.keys(mappedFieldErrors)[0] as FieldName | undefined;

    setFieldErrors(mappedFieldErrors);
    setSummaryMessages(buildSummaryMessages(issues, fallbackMessage));
    focusFeedbackTarget(firstInvalidField ?? null);
  };

  const validateBlurredField = (fieldName: FieldName, event: FocusEvent<HTMLElement>) => {
    if (submitButtonRef.current && event.relatedTarget === submitButtonRef.current) {
      return;
    }

    const validationResult = validatePilotApplicationPayload(buildPayload());
    if (validationResult.ok) {
      clearFieldError(fieldName);
      return;
    }

    const nextFieldError = mapFieldErrors(validationResult.issues)[fieldName];
    setFieldErrors((current) => {
      if (!nextFieldError && !current[fieldName]) {
        return current;
      }

      const next = { ...current };
      if (!nextFieldError) {
        delete next[fieldName];
      } else {
        next[fieldName] = nextFieldError;
      }

      return next;
    });
  };

  const registerFieldRef = (fieldName: FieldName) => (element: FieldElement | null) => {
    fieldRefs.current[fieldName] = element;
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.currentTarget;
    if (!isPilotFieldName(name)) {
      return;
    }

    setFormValues((current) => ({
      ...current,
      [name]: value
    }));
    clearFieldError(name);
  };

  const handleReset = () => {
    resetSubmitState();
    setFormValues(EMPTY_FORM_VALUES);
    setFieldErrors({});
    setSummaryMessages([]);
    startedAtRef.current = Date.now();
    setTimeout(() => {
      fieldRefs.current.name?.focus();
    }, 0);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = buildPayload();
    const validationResult = validatePilotApplicationPayload(payload);

    if (!validationResult.ok) {
      applyValidationIssues(validationResult.issues);
      return;
    }

    setFieldErrors({});
    setSummaryMessages([]);

    const result = await submitApplication({
      ...payload,
      startedAt: startedAtRef.current,
      submittedAt: Date.now()
    });

    if (result.state === "success") {
      startedAtRef.current = Date.now();
      setFormValues(EMPTY_FORM_VALUES);
      return;
    }

    if (result.state === "error") {
      const issues = result.issues ?? [];
      if (issues.length > 0) {
        applyValidationIssues(issues, result.message ?? submitError ?? DEFAULT_SUMMARY_MESSAGE);
      }
    }
  };

  useEffect(() => {
    if (isSent) {
      sentTitleRef.current?.focus();
    }
  }, [isSent]);

  return (
    <form
      id="pilot-form"
      action="/api/pilot-applications"
      method="post"
      onSubmit={handleSubmit}
      noValidate
    >
      <div id="apply-form-wrap" hidden={isSent} className={isSent ? undefined : "flex flex-col gap-5"}>
        <div className="sr-only" aria-hidden="true">
          <p>Required fields are marked with *.</p>
          <p>Optional fields can be left blank.</p>
        </div>

        {summaryMessages.length > 0 ? (
          <div
            ref={summaryRef}
            role="alert"
            aria-live="assertive"
            aria-atomic="true"
            tabIndex={-1}
            className="rounded-[4px] border border-[#b79a78] bg-white px-[14px] py-3 text-sm text-[#16232b]"
          >
            <p className="font-semibold">Please correct the following:</p>
            <ul className="mt-2 list-disc pl-5">
              {summaryMessages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-x-4 gap-y-5">
          <InputField
            field={TEXT_FIELDS[0]}
            value={formValues.name}
            error={fieldErrors.name}
            onChange={(event) => handleInputChange(event)}
            onBlur={(event) => validateBlurredField("name", event)}
            inputRef={registerFieldRef("name")}
          />

          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[6px]">
            <label htmlFor="f-role" className="text-sm font-medium text-[#16232b]">
              <span className="sr-only">Role</span>
              Your role
              <FieldIndicator required />
            </label>
            <Select
              name="role"
              required
              value={formValues.role}
              onValueChange={(value) => {
                setFormValues((current) => ({
                  ...current,
                  role: value as PilotApplicationRole
                }));
                clearFieldError("role");
              }}
            >
              <SelectTrigger
                id="f-role"
                aria-invalid={Boolean(fieldErrors.role) || undefined}
                aria-describedby={fieldErrors.role ? "f-role-error" : undefined}
                onBlur={(event) => validateBlurredField("role", event)}
                ref={registerFieldRef("role") as (element: HTMLButtonElement | null) => void}
              >
                <SelectValue placeholder="Select one" />
              </SelectTrigger>
              <SelectContent>
                {PILOT_APPLICATION_ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.role ? (
              <p id="f-role-error" className="text-sm font-medium text-[#7c2430]">
                {fieldErrors.role}
              </p>
            ) : null}
          </div>

          <InputField
            field={TEXT_FIELDS[1]}
            value={formValues.practice}
            error={fieldErrors.practice}
            onChange={(event) => handleInputChange(event)}
            onBlur={(event) => validateBlurredField("practice", event)}
            inputRef={registerFieldRef("practice")}
          />

          <InputField
            field={TEXT_FIELDS[2]}
            value={formValues.email}
            error={fieldErrors.email}
            onChange={(event) => handleInputChange(event)}
            onBlur={(event) => validateBlurredField("email", event)}
            inputRef={registerFieldRef("email")}
          />

          <InputField
            field={TEXT_FIELDS[3]}
            value={formValues.city}
            error={fieldErrors.city}
            onChange={(event) => handleInputChange(event)}
            onBlur={(event) => validateBlurredField("city", event)}
            inputRef={registerFieldRef("city")}
          />

          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[6px]">
            <label htmlFor="f-state" className="text-sm font-medium text-[#16232b]">
              State
              <FieldIndicator required />
            </label>
            <Select
              name="state"
              autoComplete="address-level1"
              required
              value={formValues.state}
              onValueChange={(state) => {
                setFormValues((current) => ({ ...current, state }));
                clearFieldError("state");
              }}
            >
              <SelectTrigger
                id="f-state"
                aria-invalid={Boolean(fieldErrors.state) || undefined}
                aria-describedby={fieldErrors.state ? "f-state-error" : undefined}
                onBlur={(event) => validateBlurredField("state", event)}
                ref={registerFieldRef("state") as (element: HTMLButtonElement | null) => void}
              >
                <SelectValue placeholder="Select a state" />
              </SelectTrigger>
              <SelectContent className="flex max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] flex-col">
                {Object.entries(US_STATE_LABELS).map(([code, label]) => (
                  <SelectItem key={code} value={code}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.state ? (
              <p id="f-state-error" className="text-sm font-medium text-[#7c2430]">{fieldErrors.state}</p>
            ) : null}
          </div>

          <InputField
            field={TEXT_FIELDS[4]}
            value={formValues.phone}
            error={fieldErrors.phone}
            onChange={(event) => handleInputChange(event)}
            onBlur={(event) => validateBlurredField("phone", event)}
            inputRef={registerFieldRef("phone")}
          />

          <div className="flex min-w-0 flex-[1_1_220px] flex-col gap-[6px]">
            <label htmlFor="f-volume" className="text-sm font-medium text-[#16232b]">
              Cosmetic consults per month
              <FieldIndicator />
              <span className="sr-only"> (Monthly consult volume)</span>
            </label>
            <Select
              name="volume"
              value={formValues.volume}
              onValueChange={(value) => {
                setFormValues((current) => ({
                  ...current,
                  volume: value as PilotApplicationVolume
                }));
                clearFieldError("volume");
              }}
            >
              <SelectTrigger
                id="f-volume"
                aria-invalid={Boolean(fieldErrors.volume) || undefined}
                aria-describedby={fieldErrors.volume ? "f-volume-error" : undefined}
                onBlur={(event) => validateBlurredField("volume", event)}
                ref={registerFieldRef("volume") as (element: HTMLButtonElement | null) => void}
              >
                <SelectValue placeholder="Select a range" />
              </SelectTrigger>
              <SelectContent>
                {PILOT_APPLICATION_VOLUME_OPTIONS.map((volume) => (
                  <SelectItem key={volume} value={volume}>
                    {VOLUME_LABELS[volume]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldErrors.volume ? (
              <p id="f-volume-error" className="text-sm font-medium text-[#7c2430]">
                {fieldErrors.volume}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label htmlFor="f-notes" className="text-sm font-medium text-[#16232b]">
            What would make chairside simulation useful for you?
            <FieldIndicator />
            <span className="sr-only"> (Notes)</span>
          </label>
          <Textarea
            id="f-notes"
            name="notes"
            rows={4}
            maxLength={2000}
            aria-invalid={Boolean(fieldErrors.notes) || undefined}
            aria-describedby={fieldErrors.notes ? "f-notes-error" : undefined}
            value={formValues.notes}
            onChange={handleInputChange}
            onBlur={(event) => validateBlurredField("notes", event)}
            ref={registerFieldRef("notes")}
          />
          {fieldErrors.notes ? (
            <p id="f-notes-error" className="text-sm font-medium text-[#7c2430]">
              {fieldErrors.notes}
            </p>
          ) : null}
        </div>

        <div className="flex items-start gap-[10px] rounded-[4px] bg-[#f1f3ef] px-[14px] py-3 text-sm text-[#4b5b62]">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#4B5B62"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="mt-[2px] flex-none"
          >
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          </svg>
          <span>
            Patient-data exclusion: {PATIENT_DATA_EXCLUSION_MESSAGE}
            <span className="sr-only">{` ${APPLY_COPY.patientDataNotice}`}</span>
          </span>
        </div>

        <div aria-hidden="true" className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden">
          <label htmlFor="website">Leave this field empty</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={formValues.website}
            onChange={handleInputChange}
            onBlur={(event) => validateBlurredField("website", event)}
            ref={registerFieldRef("website")}
          />
        </div>

        <p
          id="apply-error"
          role="alert"
          hidden={!showServerError}
          className="m-0 rounded-[4px] border border-[#b79a78] bg-white px-[14px] py-3 text-sm text-[#16232b]"
        >
          {submitError ?? APPLY_COPY.errorMessage}
          <span className="sr-only"> Please retry.</span>
        </p>

        <button
          id="apply-submit"
          type="submit"
          ref={submitButtonRef}
          disabled={submitState === "submitting"}
          aria-busy={submitState === "submitting"}
          className="inline-flex min-h-[52px] items-center gap-[10px] self-start rounded-full border-0 bg-[#3f6455] px-7 text-base font-semibold text-white transition-colors duration-200 hover:text-[#e3eee8] disabled:opacity-70"
        >
          {submitState === "submitting" ? "Submitting..." : "Apply for the pilot"}
          <span className="sr-only"> Submit pilot application</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      <div id="apply-sent" hidden={!isSent}>
        <div role="status" className="flex flex-col items-start gap-4 py-6">
          <div className="flex h-14 w-14 items-center justify-center rounded-[4px] bg-[#cfe0d9]">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#3F6455"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </div>
          <h3
            id="apply-sent-title"
            tabIndex={-1}
            ref={sentTitleRef}
            className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[28px] font-semibold leading-[1.15]"
          >
            {APPLY_COPY.successTitle}
            <span className="sr-only"> Submitted successfully.</span>
          </h3>
          <p className="m-0 max-w-[460px] text-[17px] text-[#4b5b62]">{APPLY_COPY.successBody}</p>
          <button
            id="apply-reset"
            type="button"
            onClick={handleReset}
            className="min-h-12 rounded-full border border-[#16232b] bg-transparent px-[22px] text-[15px] font-semibold text-[#16232b]"
          >
            {APPLY_COPY.successResetButton}
          </button>
        </div>
      </div>
    </form>
  );
}

export default PilotApplicationForm;
