"use client";

import { ArrowRight, Check, ChevronDown, Globe2, LockKeyhole } from "lucide-react";
import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type ReactNode } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, type SelectOption } from "@/components/ui/select";
import { localeDirection, localePath, type Locale } from "@/lib/content/locale";
import type { MarketingCopy } from "@/lib/content/marketing/en";
import { applicationCallingCode, normalizePhoneDigits, parseApplicationPhone, PILOT_APPLICATION_PHONE_MAX_LENGTH } from "@/lib/domain/application-phone";
import type { ValidationIssue } from "@/lib/domain/pilot-application";
import { validatePilotApplicationPayload } from "@/lib/validation/pilot-application-schema";
import { usePilotSubmit } from "./usePilotSubmit";

const EMPTY_FIELDS = {
  name: "", role: "", practice: "", email: "", country: "", city: "", state: "", phone: "", volume: "", notes: "", website: ""
};
type TextField = keyof typeof EMPTY_FIELDS;
type FieldName = TextField | "marketingConsent";
type FieldErrors = Partial<Record<FieldName, string>>;
const REQUIRED = new Set<TextField>(["name", "role", "practice", "email", "country", "city"]);
const ADDITIONAL = new Set<FieldName>(["volume", "notes"]);
const AUTOCOMPLETE = { name: "name", practice: "organization", email: "email", city: "address-level2", state: "address-level1" } as const;
const MAX_LENGTH = { name: 120, practice: 160, email: 254, city: 120, state: 120 } as const;
const RESIDENCE_CODE = "residence";
const EMPTY_CHOICE = "not-specified";

type FormProps = {
  locale: Locale;
  copy: MarketingCopy["form"];
  nav: Pick<MarketingCopy["nav"], "apply" | "policy">;
  countries: readonly SelectOption[];
  callingCodes: readonly SelectOption[];
  volumes: readonly SelectOption[];
};

export function PilotApplicationForm({ locale, copy, nav, countries, callingCodes, volumes }: FormProps) {
  const [values, setValues] = useState(EMPTY_FIELDS);
  const [manualPhoneCountry, setManualPhoneCountry] = useState<string>();
  const [enteredPhoneCountry, setEnteredPhoneCountry] = useState<string>();
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [summary, setSummary] = useState<string[]>([]);
  const [failure, setFailure] = useState<string>();
  const [unsubscribeToken, setUnsubscribeToken] = useState<string>();
  const startedAt = useRef(Date.now());
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const refs = useRef<Partial<Record<FieldName, HTMLElement | null>>>({});
  const submitButton = useRef<HTMLButtonElement>(null);
  const { submitState, submitApplication, resetSubmitState } = usePilotSubmit();
  const pending = submitState === "submitting";
  const dir = localeDirection(locale);
  const defaultPhoneCountry = applicationCallingCode(values.country) ? values.country : undefined;
  const phoneCountry = manualPhoneCountry ?? enteredPhoneCountry ?? defaultPhoneCountry;
  const callingCode = applicationCallingCode(phoneCountry);
  const hasInternationalNumber = normalizePhoneDigits(values.phone).trimStart().startsWith("+");
  const usesRetainedCode = !manualPhoneCountry && !hasInternationalNumber && enteredPhoneCountry && enteredPhoneCountry !== defaultPhoneCountry;

  function getFeedback(issues: readonly ValidationIssue[]) {
    const errors: FieldErrors = {};
    const messages = new Set<string>();
    for (const issue of issues) {
      if (issue.code === "PATIENT_DATA_FORBIDDEN") {
        messages.add(copy.patientForbidden);
      } else if (Object.hasOwn(copy.labels, issue.field) && issue.field !== "website") {
        const field = issue.field as FieldName;
        const blank = field !== "marketingConsent" && REQUIRED.has(field) && !values[field].trim();
        const message = blank || issue.code === "MISSING_REQUIRED_FIELD" ? copy.required : copy.invalid[field];
        errors[field] ??= message;
        messages.add(`${copy.labels[field]}: ${message}`);
      } else {
        messages.add(copy.invalidPayload);
      }
    }
    return { errors, messages: [...messages] };
  }

  function showValidation(issues: readonly ValidationIssue[]) {
    const { errors, messages } = getFeedback(issues);
    setFieldErrors(errors);
    setSummary(messages);
    const first = Object.keys(errors)[0] as FieldName | undefined;
    requestAnimationFrame(() => {
      if (first && refs.current[first]) {
        if (ADDITIONAL.has(first) && detailsRef.current) detailsRef.current.open = true;
        refs.current[first]?.focus();
      } else {
        summaryRef.current?.focus();
      }
    });
  }

  function changeField(name: TextField, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  function changeCountry(country: string) {
    if (!phoneCountry && values.phone.trim() && !hasInternationalNumber && applicationCallingCode(country)) {
      setEnteredPhoneCountry(country);
    }
    changeField("country", country);
    setFieldErrors((current) => ({ ...current, phone: undefined }));
  }

  function changePhone(value: string) {
    if (!value.trim() || normalizePhoneDigits(value).trimStart().startsWith("+")) {
      setEnteredPhoneCountry(undefined);
    } else if (!manualPhoneCountry && !enteredPhoneCountry && defaultPhoneCountry) {
      setEnteredPhoneCountry(defaultPhoneCountry);
    }
    changeField("phone", value);
  }

  function changeCallingCode(country: string) {
    if (hasInternationalNumber) {
      const current = parseApplicationPhone(values.phone);
      if (current.ok) changeField("phone", current.number?.nationalNumber ?? "");
    }
    setManualPhoneCountry(country === RESIDENCE_CODE ? undefined : country);
    setEnteredPhoneCountry(undefined);
    setFieldErrors((current) => ({ ...current, phone: undefined }));
  }

  function blurField(name: TextField, event: FocusEvent<HTMLElement>) {
    if (event.relatedTarget === submitButton.current || pending || event.currentTarget.getAttribute("aria-expanded") === "true") return;
    const result = validatePilotApplicationPayload({ ...values, marketingConsent: consent }, phoneCountry);
    const error = getFeedback(result.issues.filter((issue) => issue.field === name)).errors[name];
    setFieldErrors((current) => ({ ...current, [name]: error }));
  }

  function blurPhone(event: FocusEvent<HTMLInputElement>) {
    if (event.relatedTarget === submitButton.current || event.relatedTarget?.id === "f-phone-code" || pending) return;
    const result = parseApplicationPhone(values.phone, phoneCountry);
    if (hasInternationalNumber && result.ok && result.number) {
      const region = manualPhoneCountry ?? result.number.country ?? phoneCountry;
      const national = result.number.formatNational();
      const check = region ? parseApplicationPhone(national, region) : undefined;
      if (check?.ok && check.number?.number === result.number.number) {
        setEnteredPhoneCountry(region);
        changeField("phone", national);
      }
    }
    setFieldErrors((current) => ({ ...current, phone: result.ok ? undefined : copy.invalid.phone }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const result = validatePilotApplicationPayload({ ...values, marketingConsent: consent }, phoneCountry);
    setFailure(undefined);
    if (!result.ok || !result.data) {
      showValidation(result.issues);
      return;
    }

    setFieldErrors({});
    setSummary([]);
    const response = await submitApplication({ ...result.data, startedAt: startedAt.current, submittedAt: Date.now() });
    if (response.state === "success") {
      setUnsubscribeToken(response.unsubscribeToken);
    } else if (response.state === "error") {
      if (response.issues?.length) showValidation(response.issues);
      else setFailure(response.code === "DUPLICATE_SUBMISSION" ? copy.duplicate : response.code?.startsWith("RATE_LIMIT_") ? copy.rateLimited : copy.retry);
    }
  }

  function reset() {
    setValues(EMPTY_FIELDS);
    setManualPhoneCountry(undefined);
    setEnteredPhoneCountry(undefined);
    setConsent(false);
    setUnsubscribeToken(undefined);
    startedAt.current = Date.now();
    resetSubmitState();
    requestAnimationFrame(() => refs.current.name?.focus());
  }

  useEffect(() => {
    if (submitState === "success") successRef.current?.focus();
  }, [submitState]);

  function fieldProps(name: TextField) {
    return {
      id: `f-${name}`, name, value: values[name], required: REQUIRED.has(name), disabled: pending,
      "aria-invalid": Boolean(fieldErrors[name]) || undefined,
      "aria-describedby": [fieldErrors[name] && `f-${name}-error`, name === "phone" && "f-phone-hint", name === "phone" && usesRetainedCode && "f-phone-retained"].filter(Boolean).join(" ") || undefined,
      onBlur: (event: FocusEvent<HTMLElement>) => blurField(name, event),
      onChange: (event: { currentTarget: { value: string } }) => changeField(name, event.currentTarget.value),
      ref: (element: HTMLElement | null) => { refs.current[name] = element; }
    };
  }

  function field(name: TextField, control: ReactNode) {
    return (
      <div className="ou-field" key={name}>
        <label htmlFor={`f-${name}`}>
          {copy.labels[name]} {REQUIRED.has(name) ? <span className="ou-required" aria-hidden="true">*</span> : <span className="ou-muted">{copy.optional}</span>}
        </label>
        {control}
        {name === "phone" && <p className="ou-field-hint" id="f-phone-hint">{copy.phoneHint}</p>}
        {name === "phone" && usesRetainedCode && <p className="ou-field-hint" id="f-phone-retained">{copy.picker.retainedCode}</p>}
        {fieldErrors[name] && <p className="ou-field-error" id={`f-${name}-error`}>{fieldErrors[name]}</p>}
      </div>
    );
  }

  function textField(name: keyof typeof MAX_LENGTH) {
    return field(name, <input {...fieldProps(name)} type={name === "email" ? "email" : "text"}
      dir={name === "email" ? "ltr" : undefined} autoComplete={AUTOCOMPLETE[name]} maxLength={MAX_LENGTH[name]} />);
  }

  function selectField(name: "role" | "volume", options: readonly SelectOption[]) {
    const props = fieldProps(name);
    return field(name, <Select name={name} dir={dir} required={props.required} disabled={pending} value={values[name]}
      onValueChange={(value) => changeField(name, value === EMPTY_CHOICE ? "" : value)}>
      <SelectTrigger id={props.id} aria-label={copy.labels[name]} aria-invalid={props["aria-invalid"]}
        aria-describedby={props["aria-describedby"]} onBlur={props.onBlur} ref={props.ref}>
        <SelectValue placeholder={copy.selectOne} />
      </SelectTrigger>
      <SelectContent>
        {!props.required && <SelectItem value={EMPTY_CHOICE}>{copy.picker.notSpecified}</SelectItem>}
        {options.map((option) => <SelectItem key={option.value} value={option.value} disabled={option.disabled}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>);
  }

  function countryField() {
    const props = fieldProps("country");
    return field("country", <SearchableSelect id={props.id} label={copy.labels.country} value={props.value} options={countries} onValueChange={changeCountry}
      placeholder={copy.selectCountry} searchLabel={copy.picker.searchCountry} emptyLabel={copy.picker.empty} dir={dir}
      required disabled={pending} invalid={props["aria-invalid"]} describedBy={props["aria-describedby"]} triggerRef={props.ref} onBlur={props.onBlur} />);
  }

  function phoneField() {
    const props = fieldProps("phone");
    const displayCode = callingCode && !hasInternationalNumber ? `+${callingCode}` : undefined;
    return field("phone", <div className="ou-phone-control" dir="ltr" data-invalid={props["aria-invalid"]}>
      <SearchableSelect id="f-phone-code" label={displayCode ? `${copy.picker.callingCode}: ${displayCode}` : copy.picker.callingCode} dir={dir}
        value={phoneCountry ?? RESIDENCE_CODE} onValueChange={changeCallingCode} disabled={pending}
        options={[{ value: RESIDENCE_CODE, label: copy.picker.residenceCode }, ...callingCodes]}
        searchLabel={copy.picker.searchCallingCode} emptyLabel={copy.picker.empty} placeholder={copy.picker.callingCode} className="ou-phone-code"
        triggerContent={displayCode ?? <Globe2 size={18} aria-hidden="true" />} />
      <input {...props} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" maxLength={PILOT_APPLICATION_PHONE_MAX_LENGTH}
        onChange={(event) => changePhone(event.currentTarget.value)} onBlur={blurPhone} />
    </div>);
  }

  if (submitState === "success") {
    return <div id="apply-success" className="ou-form-success" role="status">
      <span className="ou-success-icon"><Check size={26} aria-hidden="true" /></span>
      <h3 ref={successRef} tabIndex={-1}>{copy.sent}</h3>
      <p>{copy.reply}</p>
      {unsubscribeToken && <a className="ou-text-link" href={`${localePath(locale, "/unsubscribe")}#token=${encodeURIComponent(unsubscribeToken)}`}>{copy.unsubscribe}</a>}
      <button type="button" className="ou-button ou-button-outline" onClick={reset}>{copy.reset}</button>
    </div>;
  }

  return (
    <form id="pilot-form" className="ou-form" action="/api/pilot-applications" method="post" onSubmit={submit} noValidate>
      {summary.length > 0 && <div ref={summaryRef} role="alert" tabIndex={-1} className="ou-form-error">
        <strong>{copy.summary}</strong><ul>{summary.map((message) => <li key={message}>{message}</li>)}</ul>
      </div>}
      <div className="ou-form-grid">
        {textField("name")}
        {selectField("role", Object.entries(copy.roles).map(([value, label]) => ({ value, label })))}
        {textField("practice")}
        {textField("email")}
        {countryField()}
        {textField("city")}
        {textField("state")}
        {phoneField()}
      </div>
      <details className="ou-more" ref={detailsRef}>
        <summary>{copy.more} <span className="ou-muted">{copy.optional}</span><ChevronDown size={18} aria-hidden="true" /></summary>
        <div className="ou-form-grid">
          {selectField("volume", volumes)}
          {field("notes", <textarea {...fieldProps("notes")} rows={4} maxLength={2000} />)}
        </div>
      </details>
      <p className="ou-patient-note"><LockKeyhole size={18} aria-hidden="true" />{copy.patientNotice}</p>
      <div className="ou-honeypot" aria-hidden="true">
        <label htmlFor="f-website">{copy.labels.website}</label>
        <input {...fieldProps("website")} type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <label className="ou-consent">
          <input type="checkbox" name="marketingConsent" checked={consent}
            ref={(element) => { refs.current.marketingConsent = element; }}
            aria-invalid={Boolean(fieldErrors.marketingConsent) || undefined}
            aria-describedby={fieldErrors.marketingConsent ? "f-consent-error" : undefined}
            onChange={(event) => { setConsent(event.currentTarget.checked); setFieldErrors((current) => ({ ...current, marketingConsent: undefined })); }} />
          <span>{copy.labels.marketingConsent} <span className="ou-muted">{copy.optional}</span></span>
        </label>
        {fieldErrors.marketingConsent && <p id="f-consent-error" className="ou-field-error">{fieldErrors.marketingConsent}</p>}
      </div>
      {failure && <p id="apply-error" className="ou-form-error" role="alert">{failure}</p>}
      <button id="apply-submit" className="ou-button ou-button-primary" type="submit" ref={submitButton} disabled={pending} aria-busy={pending}>
        {pending ? copy.submitting : nav.apply}{pending ? <span className="ou-spinner" aria-hidden="true" /> : <ArrowRight className="ou-directional" size={17} aria-hidden="true" />}
      </button>
      <p className="ou-field-hint">{copy.policyLead} <a className="ou-text-link" href={localePath(locale, "/privacy")}>{nav.policy}</a>. {copy.contact}</p>
    </form>
  );
}