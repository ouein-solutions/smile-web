import { StickyApply } from "@/components/navigation/MarketingHeader";
import {
  ApplySection, EvidenceSection, ExampleSection, FaqSection, FooterSection, HeaderSection,
  HeroSection, HowItWorksSection, PilotSection, PrivacySection, TeamSection
} from "@/components/sections";
import { marketingCopy } from "@/lib/content/marketing";
import { publicPageMetadata, requestLocale } from "@/lib/content/marketing/request-locale";

export async function generateMetadata() {
  return publicPageMetadata(await requestLocale(), "/");
}

export default async function HomePage() {
  const locale = await requestLocale();
  return (
    <div id="top" className="ou-site">
      <HeaderSection locale={locale} />
      <main id="content">
        <HeroSection locale={locale} />
        <ExampleSection locale={locale} />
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
