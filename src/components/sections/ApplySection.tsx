import { PilotApplicationForm } from "@/components/form/PilotApplicationForm";
import {
  PROTOTYPE_CONTACT_EMAIL,
  PROTOTYPE_CONTACT_EMAIL_MAILTO,
  PROTOTYPE_COPY,
} from "@/lib/content/prototype-copy";

export function ApplySection() {
  const applyCopy = PROTOTYPE_COPY.apply;
  const footerCopy = PROTOTYPE_COPY.footer;

  /** Prototype source: ouein-landing-page-prototype/index.html lines 420-517 */
  return (
    <>
      <section id="apply" aria-labelledby="apply-title" className="border-t border-[#dedbd2] bg-[#f1f3ef]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-start gap-x-16 gap-y-12 px-6 py-[104px] pb-[120px]">
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-[18px]">
            <p className="m-0 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.14em] text-[#3f6455]">
              {applyCopy.eyebrow}
            </p>
            <h2
              id="apply-title"
              className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(32px,3.8vw,48px)] font-semibold leading-[1.08] tracking-[-0.02em]"
            >
              {applyCopy.title}
            </h2>
            <p className="m-0 text-lg text-[#4b5b62]">{applyCopy.intro}</p>
            <ol className="m-[12px_0_0] flex list-none flex-col gap-4 p-0">
              {applyCopy.steps.map((step, index) => (
                <li key={step} className="flex items-baseline gap-[14px]">
                  <span className="font-['IBM_Plex_Mono',ui-monospace,monospace] text-[13px] font-medium text-[#3f6455]">
                    {`0${index + 1}`}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="min-w-0 flex-[1_1_560px] rounded-[4px] border border-[#dedbd2] bg-white p-8">
            <PilotApplicationForm />
          </div>
        </div>
      </section>

      <footer className="border-t border-[#dedbd2] bg-[#fafbf9]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-2 text-xl">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#16232b]"
                >
                  <circle cx="32" cy="32" r="27" stroke="#5E8B76" strokeWidth="2" />
                  <path
                    d="M14 34C19 42 26 46 32 46"
                    stroke="#CFE0D9"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="1 6"
                  />
                  <path d="M32 46C38 46 45 42 50 34" stroke="#16232B" strokeWidth="3" strokeLinecap="round" />
                </svg>
                <span className="font-medium text-[#16232b]">
                  ou<span className="font-semibold text-[#3f6455]">ein</span>
                </span>
              </span>
              <span className="text-sm text-[#16232b]">{footerCopy.tagline}</span>
              <span className="text-xs text-[#4b5b62]">{footerCopy.pronunciation}</span>
            </div>

            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <a href="#how" className="inline-flex min-h-11 items-center text-[#16232b] hover:text-[#3f6455]">
                {footerCopy.nav.how}
              </a>
              <a href="#pilot" className="inline-flex min-h-11 items-center text-[#16232b] hover:text-[#3f6455]">
                {footerCopy.nav.pilot}
              </a>
              <a href="#privacy" className="inline-flex min-h-11 items-center text-[#16232b] hover:text-[#3f6455]">
                {footerCopy.nav.privacy}
              </a>
              <a href="#faq" className="inline-flex min-h-11 items-center text-[#16232b] hover:text-[#3f6455]">
                {footerCopy.nav.faq}
              </a>
              <a href="/privacy" className="inline-flex min-h-11 items-center text-[#16232b] hover:text-[#3f6455]">
                {footerCopy.nav.privacyPolicy}
              </a>
              <a
                href={PROTOTYPE_CONTACT_EMAIL_MAILTO}
                className="inline-flex min-h-11 items-center text-[#4b5b62] hover:text-[#3f6455]"
              >
                {PROTOTYPE_CONTACT_EMAIL}
              </a>
            </nav>
          </div>

          <p className="text-xs text-[#4b5b62]">
            {footerCopy.copyright}
          </p>
        </div>
      </footer>
    </>
  );
}

export default ApplySection;
