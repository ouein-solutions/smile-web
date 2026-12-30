export const LOCALES = ["en", "ar", "es", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const MARKETING_LOCALE_HEADER = "x-ouein-locale";
export const MARKETING_SECTIONS = ["example", "how", "evidence", "pilot", "team", "privacy", "faq"] as const;

export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  es: "Español",
  de: "Deutsch"
};

export function isLocale(value: string | null | undefined): value is Locale {
  return LOCALES.some((locale) => locale === value);
}

export function localeFromPath(pathname: string): Locale {
  const firstSegment = pathname.split("/")[1];
  return isLocale(firstSegment) ? firstSegment : "en";
}

export function localeDirection(locale: Locale) {
  return locale === "ar" ? "rtl" : "ltr";
}

export function localePath(locale: Locale, page: "/" | "/privacy" | "/unsubscribe" = "/") {
  if (locale === "en") return page;
  return `/${locale}${page === "/" ? "" : page}`;
}