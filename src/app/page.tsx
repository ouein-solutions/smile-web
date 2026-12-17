import {
  ApplySection,
  EvidenceSection,
  ExampleSection,
  FaqSection,
  HeaderSection,
  HeroSection,
  HowItWorksSection,
  PilotSection,
  PrivacySection,
  ValueGapSection,
  WhySection,
} from "@/components/sections";

export default function HomePage() {
  return (
    <main id="top" className="min-h-screen bg-[#fafbf9] text-[#16232b]">
      <HeaderSection />
      <HeroSection />
      <ValueGapSection />
      <EvidenceSection />
      <HowItWorksSection />
      <ExampleSection />
      <WhySection />
      <PilotSection />
      <PrivacySection />
      <FaqSection />
      <ApplySection />
    </main>
  );
}
