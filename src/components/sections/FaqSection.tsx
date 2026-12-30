import { Plus } from "lucide-react";
import { LAUNCH_CONTACT_EMAIL, LAUNCH_CONTACT_EMAIL_MAILTO } from "@/lib/content/launch-content";
import type { Locale } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";

export function FaqSection({ locale = "en" }: { locale?: Locale }) {
  const { faq, nav } = marketingCopy(locale);
  return <section id="faq" className="ou-band ou-band-light" aria-labelledby="faq-title">
    <div className="ou-wrap ou-section ou-split">
      <div className="ou-heading"><p className="ou-kicker">{nav.faq}</p><h2 id="faq-title">{faq.title}</h2>
        <p className="ou-lead">{faq.contact} <a dir="ltr" className="ou-text-link" href={LAUNCH_CONTACT_EMAIL_MAILTO}>{LAUNCH_CONTACT_EMAIL}</a>.</p>
      </div>
      <div className="ou-accordion">
        {faq.items.map((item) => <details key={item.title}>
          <summary><span>{item.title}</span><Plus className="ou-plus" size={20} aria-hidden="true" /></summary><p>{item.body}</p>
        </details>)}
      </div>
    </div>
  </section>;
}