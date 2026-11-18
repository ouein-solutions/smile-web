import {
  PROTOTYPE_CONTACT_EMAIL,
  PROTOTYPE_CONTACT_EMAIL_MAILTO,
  PROTOTYPE_COPY,
} from "@/lib/content/prototype-copy";

/** Prototype source: ouein-landing-page-prototype/index.html lines 384-418 */
export function FaqSection() {
  const faqCopy = PROTOTYPE_COPY.faq;

  return (
    <section id="faq" aria-labelledby="faq-title">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-16 gap-y-12 px-6 py-[104px]">
        <div className="min-w-0 flex-[1_1_320px]">
          <p className="m-0 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.14em] text-[#3f6455]">
            {faqCopy.eyebrow}
          </p>
          <h2
            id="faq-title"
            className="mb-0 mt-[18px] font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(32px,3.8vw,48px)] font-semibold leading-[1.08] tracking-[-0.02em]"
          >
            {faqCopy.title}
          </h2>
          <p className="mb-0 mt-[18px] text-lg text-[#4b5b62]">
            {faqCopy.leadBeforeEmail}{" "}
            <a className="font-medium text-[#3f6455] underline underline-offset-2" href={PROTOTYPE_CONTACT_EMAIL_MAILTO}>
              {PROTOTYPE_CONTACT_EMAIL}
            </a>
            .
          </p>
        </div>

        <div className="min-w-0 flex-[1_1_600px] border-t border-[#dedbd2]">
          {faqCopy.items.map((item) => (
            <details key={item.question} className="border-b border-[#dedbd2]">
              <summary className="flex min-h-16 items-center justify-between gap-4 py-[18px] font-['Space_Grotesk',system-ui,sans-serif] text-[19px] font-semibold leading-[1.35]">
                <span>{item.question}</span>
                <svg
                  className="ou-plus shrink-0 text-[#3f6455]"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
              </summary>
              <div className="ou-faq-panel">
                <p className="ou-faq-answer mb-[22px] mt-0 max-w-[640px] text-[#4b5b62]">{item.answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
