/* eslint-disable @next/next/no-page-custom-font -- Round 6 requires verbatim head font wiring from prototype lines 9-12. */
import type { Metadata, Viewport } from "next";
import { HomepageAnalytics } from "@/components/analytics/HomepageAnalytics";
import "./globals.css";

// Mechanical port source: ouein-landing-page-prototype/index.html lines 1-12
export const metadata: Metadata = {
  title: "Ouein — Chairside smile visualization for dental practices",
  description:
    "Ouein shows patients a realistic preview of their cosmetic or restorative treatment in seconds, during the consult. Founding pilot open to US dental practices.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FAFBF9",
};

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
        <HomepageAnalytics />
      </body>
    </html>
  );
}
