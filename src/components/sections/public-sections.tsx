import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Cloud, EyeOff, LockKeyhole, Mail, ShieldCheck, UsersRound } from "lucide-react";
import { BrandMark, MarketingHeader, Wordmark } from "@/components/navigation/MarketingHeader";
import { LAUNCH_CONTACT_EMAIL, LAUNCH_CONTACT_EMAIL_MAILTO } from "@/lib/content/launch-content";
import { MARKETING_SECTIONS, localePath, type Locale } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";
import { ComparisonGallery, SmileComparison } from "./SmileComparison";

type Localized = { locale?: Locale };
type Comparisons = Localized & { photos?: boolean };

export function ApplyLink({ label }: { label: string }) {
  return <a className="ou-button ou-button-primary" href="#apply">{label}<ArrowRight className="ou-directional" size={17} aria-hidden="true" /></a>;
}

export function HeaderSection({ locale = "en" }: Localized) {
  return <MarketingHeader locale={locale} copy={marketingCopy(locale).nav} />;
}

export function HeroSection({ locale = "en", photos = false }: Comparisons) {
  const { hero, nav, examples } = marketingCopy(locale);
  return <section id="hero" className="ou-hero ou-band" aria-labelledby="hero-title">
    <BrandMark large />
    <div className="ou-wrap ou-hero-layout">
      <div className="ou-hero-copy">
        <p className="ou-tagline">{hero.tagline}</p>
        <h1 id="hero-title">{hero.title}</h1>
        <p className="ou-lead">{hero.body}</p>
        <div className="ou-actions"><ApplyLink label={nav.apply} /><a className="ou-button ou-button-outline" href="#how">{hero.how}<ArrowDown size={16} aria-hidden="true" /></a></div>
        <p className="ou-pilot-status"><i />{hero.pilot}</p>
      </div>
      <div className="ou-hero-showcase">
        <div className="ou-showcase-heading"><span className="ou-kicker">{hero.consultation}</span><span className="ou-ready"><i />{hero.ready}</span></div>
        <SmileComparison locale={locale} copy={examples} photos={photos} index={5} hero />
        <p className="ou-small">{examples.note}</p>
        <p className="ou-showcase-foot"><UsersRound size={17} aria-hidden="true" />{hero.reviewed}</p>
      </div>
    </div>
  </section>;
}

export function ExampleSection({ locale = "en", photos = false }: Comparisons) {
  const { examples, nav } = marketingCopy(locale);
  return <section id="example" className="ou-band ou-band-light" aria-labelledby="example-title">
    <div className="ou-wrap ou-section">
      <div className="ou-heading"><p className="ou-kicker">{nav.example}</p><h2 id="example-title">{examples.title}</h2><p className="ou-lead">{examples.body}</p></div>
      <ComparisonGallery locale={locale} copy={examples} photos={photos} />
    </div>
  </section>;
}

export function PilotSection({ locale = "en" }: Localized) {
  const { pilot, nav } = marketingCopy(locale);
  return <section id="pilot" className="ou-band ou-band-sage" aria-labelledby="pilot-title">
    <div className="ou-wrap ou-section">
      <div className="ou-heading"><p className="ou-kicker">{pilot.eyebrow}</p><h2 id="pilot-title">{pilot.title}</h2><p className="ou-lead">{pilot.body}</p></div>
      <div className="ou-pilot-grid">
        <div><h3>{pilot.offer}</h3><ul>{pilot.offers.map((item) => <li key={item}><Check size={19} aria-hidden="true" />{item}</li>)}</ul></div>
        <div><h3>{pilot.fit}</h3><ul>{pilot.fits.map((item) => <li key={item}><i aria-hidden="true" />{item}</li>)}</ul></div>
      </div>
      <p className="ou-pilot-terms">{pilot.terms}</p>
      <div className="ou-actions"><ApplyLink label={nav.apply} /><a className="ou-text-link" href="#privacy">{pilot.gate}</a></div>
    </div>
  </section>;
}

const TEAM = [
  { name: "Dr. Abanoub Aioub", initials: "AA", linkedin: "https://www.linkedin.com/in/abanoub-aioub-bds" },
  { name: "Fadi Michel", initials: "FM", linkedin: "https://www.linkedin.com/in/fadi-michel-08526619b/" }
] as const;

export function TeamSection({ locale = "en" }: Localized) {
  const { team, nav } = marketingCopy(locale);
  return <section id="team" className="ou-band ou-band-light" aria-labelledby="team-title">
    <div className="ou-wrap ou-section ou-team-layout">
      <div className="ou-heading"><p className="ou-kicker">{nav.team}</p><h2 id="team-title">{team.title}</h2><p className="ou-lead">{team.body}</p></div>
      <div className="ou-team-grid">{TEAM.map((person, index) => <article key={person.name} className="ou-profile">
        <div><span className="ou-initials" aria-hidden="true" dir="ltr">{person.initials}</span><div><h3><bdi>{person.name}</bdi></h3><p className="ou-small">{team.profiles[index].role}</p></div></div>
        <p>{team.profiles[index].body}</p>
        {person.linkedin && <a className="ou-text-link" href={person.linkedin} rel="noopener noreferrer" target="_blank" aria-label={`${person.name} · LinkedIn`}>LinkedIn<ArrowUpRight size={16} aria-hidden="true" /></a>}
      </article>)}</div>
    </div>
  </section>;
}

const PRIVACY_ICONS = [ShieldCheck, EyeOff, LockKeyhole, Cloud];

export function PrivacySection({ locale = "en" }: Localized) {
  const { privacy, nav } = marketingCopy(locale);
  return <section id="privacy" className="ou-band ou-band-sage" aria-labelledby="privacy-title">
    <div className="ou-wrap ou-section ou-split">
      <div className="ou-heading"><p className="ou-kicker">{nav.privacy}</p><h2 id="privacy-title">{privacy.title}</h2><a className="ou-text-link" href={localePath(locale, "/privacy")}>{nav.policy}</a></div>
      <div className="ou-accordion ou-privacy-rows">
        {privacy.items.map((item, index) => {
          const Icon = PRIVACY_ICONS[index];
          return <details key={item.title}><summary><span className="ou-privacy-icon"><Icon size={20} aria-hidden="true" /></span><span>{item.title}</span><ChevronDown size={18} aria-hidden="true" /></summary><p>{item.body}</p></details>;
        })}
      </div>
    </div>
  </section>;
}

export function FooterSection({ locale = "en" }: Localized) {
  const { nav, hero, footer } = marketingCopy(locale);
  return <footer className="ou-footer"><div className="ou-wrap">
    <div className="ou-footer-main">
      <div><a href="#top" aria-label={nav.home}><Wordmark /></a><p>{hero.tagline}</p><p className="ou-small">{footer.pronunciation}</p></div>
      <nav aria-label={nav.footer}>{MARKETING_SECTIONS.map((section) => <a key={section} href={`#${section}`}>{nav[section]}</a>)}
        <a href={LAUNCH_CONTACT_EMAIL_MAILTO} dir="ltr"><Mail size={16} aria-hidden="true" />{LAUNCH_CONTACT_EMAIL}</a>
      </nav>
    </div>
    <div className="ou-footer-end"><span><bdi>© 2026 Ouein</bdi>. {footer.disclaimer}</span><a className="ou-text-link" href={localePath(locale, "/privacy")}>{nav.policy}</a></div>
  </div></footer>;
}