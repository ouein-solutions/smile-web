"use client";

import { Analytics } from "@vercel/analytics/next";

const enabled =
  process.env.NEXT_PUBLIC_OUEIN_HOMEPAGE_ANALYTICS_TARGET === "vercel";

export function HomepageAnalytics() {
  if (!enabled) {
    return null;
  }

  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url);
        return url.pathname === "/" ? event : null;
      }}
    />
  );
}