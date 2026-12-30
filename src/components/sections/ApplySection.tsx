import { BrandMark } from "@/components/navigation/MarketingHeader";
import { PilotApplicationForm } from "@/components/form/PilotApplicationForm";
import type { Locale } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";
import { applicationCallingCode } from "@/lib/domain/application-phone";
import { applicationCountryOptions } from "@/lib/domain/countries";

export function ApplySection({ locale = "en" }: { locale?: Locale }) {
  const { apply, pilot, form, nav } = marketingCopy(locale);
  const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
  const range = new Intl.NumberFormat(locale);
  const volumes = [[1, 5], [6, 15], [16, 30]].map(([start, end]) => ({ value: `${start}-${end}`, label: range.formatRange(start, end) }));
  volumes.push({ value: "30+", label: form.over30 });
  const countries = applicationCountryOptions(locale).map(({ code, name }) => ({ value: code, label: name }));
  const callingCodes = countries.flatMap((country) => {
    const code = applicationCallingCode(country.value);
    return code ? [{ ...country, detail: `+${code}` }] : [];
  });
  return <section id="apply" className="ou-band ou-band-sage ou-apply" aria-labelledby="apply-title">
    <BrandMark large />
    <div className="ou-wrap ou-section ou-split ou-apply-layout">
      <div className="ou-heading"><p className="ou-kicker">{pilot.eyebrow}</p><h2 id="apply-title">{apply.title}</h2><p className="ou-lead">{apply.body}</p>
        <ol className="ou-apply-steps">{apply.steps.map((step, index) => <li key={step}><span aria-hidden="true">{number.format(index + 1)}</span>{step}</li>)}</ol>
      </div>
      <div className="ou-application"><PilotApplicationForm locale={locale} copy={form} nav={nav} countries={countries} callingCodes={callingCodes} volumes={volumes} /></div>
    </div>
  </section>;
}