import type { Metadata } from "next";
import { headers } from "next/headers";
import { isLocale, localePath, LOCALES, MARKETING_LOCALE_HEADER, type Locale } from "../locale";
import { marketingCopy } from ".";

export async function requestLocale(): Promise<Locale> {
  const locale = (await headers()).get(MARKETING_LOCALE_HEADER);
  return isLocale(locale) ? locale : "en";
}

export function publicPageMetadata(locale: Locale, page: "/" | "/privacy"): Metadata {
  const copy = marketingCopy(locale);
  const title = page === "/" ? copy.seo.title : `${copy.policy.title} | Ouein`;
  const description = page === "/" ? copy.seo.description : copy.policy.sections[0].body;
  return {
    title, description,
    alternates: {
      canonical: localePath(locale, page),
      languages: { ...Object.fromEntries(LOCALES.map((code) => [code, localePath(code, page)])), "x-default": localePath("en", page) }
    },
    openGraph: { type: "website", title, description, url: localePath(locale, page), siteName: "Ouein" }
  };
}