import type { Locale } from "../locale";
import { ar } from "./ar";
import { de } from "./de";
import { en, type MarketingCopy } from "./en";
import { es } from "./es";

const catalogs: Record<Locale, MarketingCopy> = { en, ar, es, de };

export const marketingCopy = (locale: Locale) => catalogs[locale];