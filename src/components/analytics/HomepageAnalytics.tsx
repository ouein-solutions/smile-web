"use client";

import { Analytics } from "@vercel/analytics/next";
import { LOCALES, localePath } from "@/lib/content/locale";

const enabled =
  process.env.NEXT_PUBLIC_OUEIN_HOMEPAGE_ANALYTICS_TARGET === "vercel";
const homePaths = new Set(LOCALES.map((locale) => localePath(locale)));

export function HomepageAnalytics() {
  if (!enabled) {
    return null;
  }

  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        return homePaths.has(url.pathname) ? event : null;
      }}
    />
  );
}