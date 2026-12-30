import { existsSync } from "node:fs";
import path from "node:path";
import { StickyApply } from "@/components/navigation/MarketingHeader";
import {
  ApplySection, EvidenceSection, ExampleSection, FaqSection, FooterSection, HeaderSection,
  HeroSection, HowItWorksSection, PilotSection, PrivacySection, TeamSection
} from "@/components/sections";
import { marketingCopy } from "@/lib/content/marketing";
import { COMPARISON_ASPECTS, comparisonFilename } from "@/lib/content/marketing/preview";
import { publicPageMetadata, requestLocale } from "@/lib/content/marketing/request-locale";

export async function generateMetadata() {
  return publicPageMetadata(await requestLocale(), "/");
}

export default async function HomePage() {
  const locale = await requestLocale();
  const previewDir = path.join(process.cwd(), ".tmp", "marketing-preview");
  const photos = process.env.NODE_ENV === "development" && COMPARISON_ASPECTS.every((_, index) =>
    existsSync(path.join(previewDir, comparisonFilename(index, "before"))) &&
    existsSync(path.join(previewDir, comparisonFilename(index, "after")))
  );
  return (
    <div id="top" className="ou-site">
      <HeaderSection locale={locale} />
      <main id="content">
        <HeroSection locale={locale} photos={photos} />
        <ExampleSection locale={locale} photos={photos} />
        <HowItWorksSection locale={locale} />
        <EvidenceSection locale={locale} />
        <PilotSection locale={locale} />
        <TeamSection locale={locale} />
        <PrivacySection locale={locale} />
        <FaqSection locale={locale} />
        <ApplySection locale={locale} />
      </main>
      <FooterSection locale={locale} />
      <StickyApply label={marketingCopy(locale).nav.apply} />
    </div>
  );
}
