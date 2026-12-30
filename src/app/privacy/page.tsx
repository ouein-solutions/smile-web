import { MarketingHeader } from "@/components/navigation/MarketingHeader";
import { LAUNCH_CONTACT_EMAIL, LAUNCH_CONTACT_EMAIL_MAILTO } from "@/lib/content/launch-content";
import { marketingCopy } from "@/lib/content/marketing";
import { publicPageMetadata, requestLocale } from "@/lib/content/marketing/request-locale";

const UPDATED = "2026-12-29";

export async function generateMetadata() {
  return publicPageMetadata(await requestLocale(), "/privacy");
}

export default async function PrivacyPolicyPage() {
  const locale = await requestLocale();
  const { policy, nav } = marketingCopy(locale);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED));

  return <div className="ou-site">
    <MarketingHeader locale={locale} copy={nav} page="/privacy" />
    <main id="content" className="ou-sheet">
      <header className="ou-heading"><p className="ou-kicker">{policy.label}</p><h1>{policy.title}</h1><p className="ou-small">{policy.updated}: <time dateTime={UPDATED}>{date}</time></p></header>
      {policy.sections.map((section, index) => <section key={section.title}>
        <h2>{section.title}</h2><p>{section.body}{index === policy.sections.length - 1 && <> <a className="ou-text-link" href={LAUNCH_CONTACT_EMAIL_MAILTO} dir="ltr">{LAUNCH_CONTACT_EMAIL}</a>.</>}</p>
      </section>)}
    </main>
  </div>;
}