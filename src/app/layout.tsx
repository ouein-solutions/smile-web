/* eslint-disable @next/next/no-page-custom-font -- Fonts are loaded for the entire public site. */
import type { Metadata, Viewport } from "next";
import { HomepageAnalytics } from "@/components/analytics/HomepageAnalytics";
import { localeDirection } from "@/lib/content/locale";
import { requestLocale } from "@/lib/content/marketing/request-locale";
import "./globals.css";
import "./marketing.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://ouein.com"),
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

export default async function RootLayout({ children }: RootLayoutProps) {
  const locale = await requestLocale();
  return (
    <html lang={locale} dir={localeDirection(locale)}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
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
