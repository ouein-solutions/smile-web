import Image from "next/image";
import type { ReactNode } from "react";
import MainNav from "@/components/navigation/MainNav";
import { PROTOTYPE_COPY } from "@/lib/content/prototype-copy";

type IntroProps = Readonly<{
  eyebrow: string;
  titleId: string;
  title: string;
  body?: string;
  inverse?: boolean;
}>;

const GAP_CARD_ICONS: readonly ReactNode[] = [
  (
    <svg key="gap-eye" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  (
    <svg key="gap-clock" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  (
    <svg key="gap-calendar" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18" />
      <path d="M8 3v4" />
      <path d="M16 3v4" />
    </svg>
  ),
];

const PRIVACY_ROW_ICONS: readonly ReactNode[] = [
  (
    <svg key="privacy-shield" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5c0 5.2-3.2 8.8-7 10-3.8-1.2-7-4.8-7-10V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  ),
  (
    <svg key="privacy-lock" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  (
    <svg key="privacy-servers" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01" />
      <path d="M7 16.5h.01" />
    </svg>
  ),
];

function Intro({ eyebrow, titleId, title, body, inverse = false }: IntroProps) {
  return (
    <div className="flex max-w-[780px] flex-col gap-[18px]">
      <p className={`m-0 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.14em] ${inverse ? "text-[#cfe0d9]" : "text-[#3f6455]"}`}>
        {eyebrow}
      </p>
      <h2 id={titleId} className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(32px,3.8vw,48px)] font-semibold leading-[1.08] tracking-[-0.02em]">
        {title}
      </h2>
      {body ? <p className={`m-0 text-lg ${inverse ? "text-[#dfe8e2]" : "text-[#4b5b62]"}`}>{body}</p> : null}
    </div>
  );
}

function BrandMark({ size = 36 }: Readonly<{ size?: number }>) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="27" stroke="#5E8B76" strokeWidth="2" />
      <path d="M14 34C19 42 26 46 32 46" stroke="#CFE0D9" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 6" />
      <path d="M32 46C38 46 45 42 50 34" stroke="#16232B" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 92-106 */
export function HeaderSection() {
  const headerCopy = PROTOTYPE_COPY.header;

  return (
    <header className="border-b border-[#dedbd2]">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4">
        <a href="#top" aria-label={headerCopy.homeAriaLabel} className="inline-flex min-h-11 items-center gap-[10px] text-[#16232b] no-underline">
          <BrandMark />
          <span className="font-['Space_Grotesk',system-ui,sans-serif] text-[22px] font-medium tracking-[-0.01em]">
            {headerCopy.brandPrefix}
            <span className="font-semibold text-[#3f6455]">{headerCopy.brandSuffix}</span>
          </span>
        </a>
        <MainNav ariaLabel="Primary" />
      </div>
    </header>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 108-157 */
export function HeroSection() {
  const heroCopy = PROTOTYPE_COPY.hero;

  return (
    <section aria-labelledby="hero-title">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-14 px-6 pb-[104px] pt-[88px]">
        <div className="flex min-w-0 flex-[1_1_500px] flex-col gap-7">
          <p className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[22px] font-medium tracking-[-0.01em] text-[#3f6455]">{heroCopy.eyebrow}</p>
          <h1 id="hero-title" className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(42px,5.4vw,72px)] font-semibold leading-[1.02] tracking-[-0.025em]">
            {heroCopy.title}
          </h1>
          <p className="m-0 max-w-[540px] text-[19px] leading-[1.6] text-[#4b5b62]">{heroCopy.body}</p>
          <div className="flex flex-wrap gap-3">
            <a href="#apply" className="inline-flex min-h-[52px] items-center gap-[10px] rounded-full bg-[#3f6455] px-[26px] text-base font-semibold text-white no-underline transition-colors duration-200 hover:text-[#e3eee8]">
              {heroCopy.applyCta}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="M13 6l6 6-6 6" />
              </svg>
            </a>
            <a href="#how" className="inline-flex min-h-[52px] items-center rounded-full border border-[#16232b] px-[26px] text-base font-semibold text-[#16232b] no-underline">
              {heroCopy.howCta}
            </a>
          </div>
          <div className="flex items-center gap-[10px] font-['IBM_Plex_Mono',ui-monospace,monospace] text-[13px] text-[#4b5b62]">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#3f6455]" />
            <span>{heroCopy.pilotNotice}</span>
          </div>
        </div>

        <div className="flex min-w-0 max-w-[580px] flex-[1_1_440px] flex-col gap-[22px] rounded-[4px] border border-[#dedbd2] bg-white p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-['IBM_Plex_Mono',ui-monospace,monospace] text-xs uppercase tracking-[0.06em] text-[#4b5b62]">{heroCopy.consultationLabel}</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#cfe0d9] px-3 py-1.5 text-[13px] font-semibold text-[#2a4233]">
              <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#3f6455]" />
              {heroCopy.simulationReady}
            </span>
          </div>
          <div className="flex flex-col gap-[14px] rounded-[4px] bg-[#f1f3ef] px-[22px] pb-[18px] pt-7">
            <svg viewBox="0 0 400 230" style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="A dashed smile curve on the left becomes a solid curve on the right: current smile to proposed result">
              <path d="M10 70 H390" stroke="#E0DFD7" strokeWidth="1" strokeDasharray="3 6" />
              <path d="M10 135 H390" stroke="#E0DFD7" strokeWidth="1" strokeDasharray="3 6" />
              <path d="M10 200 H390" stroke="#E0DFD7" strokeWidth="1" strokeDasharray="3 6" />
              <path d="M30 70 Q115 200 200 200" fill="none" stroke="#5E8B76" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 13" />
              <path className="ou-draw" d="M200 200 Q285 200 370 70" fill="none" stroke="#3F6455" strokeWidth="6" strokeLinecap="round" />
              <circle className="ou-dot" cx="370" cy="70" r="6" fill="#3F6455" />
              <circle cx="200" cy="200" r="8" fill="#F1F3EF" stroke="#16232B" strokeWidth="2.5" />
            </svg>
            <div className="flex justify-between gap-3 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] uppercase tracking-[0.08em] text-[#4b5b62]">
              <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="w-[22px] border-t-2 border-dashed border-[#5e8b76]" />{heroCopy.legendCurrent}</span>
              <span className="inline-flex items-center gap-2">{heroCopy.legendProposed}<span aria-hidden="true" className="w-[22px] border-t-2 border-[#3f6455]" /></span>
            </div>
          </div>
          <div className="flex flex-col gap-[10px]">
            <span className="font-['IBM_Plex_Mono',ui-monospace,monospace] text-xs uppercase tracking-[0.06em] text-[#4b5b62]">{heroCopy.proposedTreatmentLabel}</span>
            <div className="flex flex-wrap gap-2">
              {heroCopy.proposedTreatments.map((treatment) => (
                <span key={treatment} className="rounded-full border border-[#dedbd2] bg-white px-3.5 py-[7px] text-sm font-medium">
                  {treatment}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-[10px] border-t border-[#e6e5de] pt-[18px] text-[15px] font-medium">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M8 12.5l2.5 2.5L16 9.5" />
            </svg>
            <span>{heroCopy.reviewedTogetherLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 159-184 */
export function ValueGapSection() {
  const gapCopy = PROTOTYPE_COPY.gap;

  return (
    <section aria-labelledby="gap-title" className="border-y border-[#dedbd2] bg-[#f1f3ef]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-11 px-6 py-[104px]">
        <Intro eyebrow={gapCopy.eyebrow} titleId="gap-title" title={gapCopy.title} body={gapCopy.body} />
        <div className="flex flex-wrap gap-5">
          {gapCopy.cards.map((card, index) => (
            <article key={card.title} className="flex min-w-0 flex-[1_1_280px] flex-col gap-[14px] rounded-[4px] border border-[#dedbd2] bg-[#fafbf9] p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-[4px] bg-[#f1f3ef]">{GAP_CARD_ICONS[index]}</div>
              <h3 className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[21px] font-semibold leading-[1.25]">{card.title}</h3>
              <p className="m-0 text-[#4b5b62]">{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 273-300 */
export function ExampleSection() {
  const exampleCopy = PROTOTYPE_COPY.example;
  const beforePlaceholderEvidence = "Illustration placeholder only — dashed prototype frame until consented photos are supplied.";
  const afterPlaceholderEvidence = "Illustration placeholder only — Ouein simulation in dashed prototype frame until consented photos are supplied.";
  const consentFootnote = "Illustrative placeholders are shown here; replace with consented photos only after explicit approval.";

  return (
    <section id="example" aria-labelledby="example-title" className="border-y border-[#dedbd2] bg-[#f1f3ef]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-11 px-6 py-[104px]">
        <Intro eyebrow={exampleCopy.eyebrow} titleId="example-title" title={exampleCopy.title} body={exampleCopy.body} />
        <div className="grid gap-6 md:grid-cols-2">
          <figure className="m-0 flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#4b5b62]"><span>{exampleCopy.before.label}</span><span>{exampleCopy.after.label}</span></div>
            <Image src={exampleCopy.before.src} alt="Before consultation smile reference visual placeholder illustration in a dashed prototype frame (no patient photo)." width={960} height={720} className="h-auto w-full rounded-[4px] border border-dashed border-[#5e8b76] bg-[#fafbf9]" />
            <figcaption className="text-sm text-[#4b5b62]">{exampleCopy.before.caption} — {beforePlaceholderEvidence}</figcaption>
          </figure>
          <figure className="m-0 flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs uppercase tracking-[0.08em] text-[#4b5b62]"><span>{exampleCopy.before.label}</span><span>{exampleCopy.after.label}</span></div>
            <Image src={exampleCopy.after.src} alt="After simulation smile visual placeholder illustration in a dashed prototype frame (no patient photo)." width={960} height={720} className="h-auto w-full rounded-[4px] border border-dashed border-[#3f6455] bg-white" />
            <figcaption className="text-sm text-[#4b5b62]">{exampleCopy.after.caption} — {afterPlaceholderEvidence}</figcaption>
          </figure>
        </div>
        <p className="m-0 max-w-3xl text-base text-[#4b5b62]">{consentFootnote}</p>
      </div>
    </section>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 302-316 */
export function WhySection() {
  const whyCopy = PROTOTYPE_COPY.why;

  return (
    <section aria-labelledby="why-title" className="bg-[#16232b] text-[#fafbf9]">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-12 px-6 py-[104px]">
        <div className="min-w-0 flex-[1_1_520px]">
          <Intro eyebrow={whyCopy.eyebrow} titleId="why-title" title={whyCopy.title} body={whyCopy.body} inverse />
        </div>
        <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-4 rounded-[4px] border border-[#5e8b76] bg-[#1d3039] p-6">
          <div className="inline-flex items-center gap-[10px]">
            <BrandMark size={28} />
            <span className="font-['Space_Grotesk',system-ui,sans-serif] text-xl font-medium">
              ou<span className="font-semibold text-[#3f6455]">ein</span>
            </span>
          </div>
          <p className="m-0 text-sm text-[#dfe8e2]">{whyCopy.tagline}</p>
          <p className="m-0 font-['IBM_Plex_Mono',ui-monospace,monospace] text-xs text-[#cfd8d2]">{whyCopy.pronunciation}</p>
        </aside>
      </div>
    </section>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 318-349 */
export function PilotSection() {
  const pilotCopy = PROTOTYPE_COPY.pilot;

  return (
    <section id="pilot" aria-labelledby="pilot-title">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-11 px-6 py-[104px]">
        <Intro eyebrow={pilotCopy.eyebrow} titleId="pilot-title" title={pilotCopy.title} body={pilotCopy.body} />
        <div className="grid gap-6 md:grid-cols-2">
          <article className="rounded-[4px] border border-[#dedbd2] bg-white p-7">
            <h3 className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[28px] font-semibold leading-[1.15]">{pilotCopy.firstCardTitle}</h3>
            <ul className="mb-0 mt-4 list-disc space-y-3 pl-5 text-[#4b5b62]">
              {pilotCopy.firstCardItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
          <article className="rounded-[4px] border border-[#dedbd2] bg-white p-7">
            <h3 className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[28px] font-semibold leading-[1.15]">{pilotCopy.secondCardTitle}</h3>
            <ul className="mb-0 mt-4 list-disc space-y-3 pl-5 text-[#4b5b62]">
              {pilotCopy.secondCardItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        </div>
        <div className="flex flex-wrap items-center gap-4 border-t border-[#dedbd2] pt-7">
          <a href="#apply" className="inline-flex min-h-[52px] items-center gap-[10px] rounded-full bg-[#3f6455] px-[26px] text-base font-semibold text-white no-underline transition-colors duration-200 hover:text-[#e3eee8]">
            {pilotCopy.applyCta}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M13 6l6 6-6 6" />
            </svg>
          </a>
          <p className="m-0 text-sm text-[#4b5b62]">{pilotCopy.privacyLeadIn} <a className="font-medium text-[#3f6455] underline underline-offset-2" href="#privacy">{pilotCopy.privacyLinkText}</a></p>
        </div>
      </div>
    </section>
  );
}

/** Prototype source: ouein-landing-page-prototype/index.html lines 351-382 */
export function PrivacySection() {
  const privacyCopy = PROTOTYPE_COPY.privacy;

  return (
    <section id="privacy" aria-labelledby="privacy-title">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-12 px-6 py-[104px]">
        <div className="min-w-0 flex-[1_1_320px]">
          <Intro eyebrow={privacyCopy.eyebrow} titleId="privacy-title" title={privacyCopy.title} body={privacyCopy.body} />
        </div>
        <div className="min-w-0 flex-[1_1_560px]">
          {privacyCopy.rows.map((row, index) => (
            <article
              key={row.title}
              className={`flex gap-[18px] py-[26px] ${index === 0 ? "border-t border-[#dedbd2]" : ""} ${index === privacyCopy.rows.length - 1 ? "border-b border-[#dedbd2]" : "border-t border-[#dedbd2]"}`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#dedbd2] bg-[#fafbf9]">
                {PRIVACY_ROW_ICONS[index]}
              </div>
              <div className="flex min-w-0 flex-col gap-[6px]">
                <h3 className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-xl font-semibold">{row.title}</h3>
                <p className="m-0 text-[#4b5b62]">{row.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
