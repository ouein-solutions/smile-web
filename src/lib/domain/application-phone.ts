import parsePhoneNumber, { getCountries, getCountryCallingCode, isSupportedCountry, parseDigits, type CountryCode, type PhoneNumber } from "libphonenumber-js/max";

export const PILOT_APPLICATION_PHONE_MAX_LENGTH = 32;

const SHARED_DIALING_REGIONS: Readonly<Record<string, CountryCode | undefined>> = {
  GS: "FK",
  PN: "NZ",
  TF: "RE",
  UM: "US"
};
const callingCodes = new Set<string>(getCountries().map((country) => getCountryCallingCode(country)));
const PHONE_PATTERN = /^\+?[0-9().\p{Zs}\u2010\u2011-]+$/u;

function dialingRegion(country?: string): CountryCode | undefined {
  if (!country) return undefined;
  return isSupportedCountry(country) ? country : SHARED_DIALING_REGIONS[country];
}

export function applicationCallingCode(country?: string) {
  const region = dialingRegion(country);
  return region ? getCountryCallingCode(region) : undefined;
}

export function normalizePhoneDigits(value: string) {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, parseDigits);
}

type PhoneResult = { ok: true; number?: PhoneNumber } | { ok: false };

export function parseApplicationPhone(value: string | null | undefined, country?: string): PhoneResult {
  const text = normalizePhoneDigits(value?.trim() ?? "");
  if (!text || text === "+") return { ok: true };
  if (text.length > PILOT_APPLICATION_PHONE_MAX_LENGTH || !PHONE_PATTERN.test(text)) return { ok: false };

  const compact = text.replace(/[^+\d]/g, "");
  if (compact.startsWith("+") && callingCodes.has(compact.slice(1))) return { ok: true };

  const number = parsePhoneNumber(text.replace(/[\u2010\u2011]/g, "-"), { defaultCountry: dialingRegion(country), extract: false });
  return number?.isValid() ? { ok: true, number } : { ok: false };
}