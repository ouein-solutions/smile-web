import { EVIDENCE_STUDIES } from "@/lib/content/evidence";

const sourceUrl = (doi: string) => `https://doi.org/${doi}`;

function StudyCard({ study, number }: { study: (typeof EVIDENCE_STUDIES)[number]; number: number }) {
  const chartId = `evidence-chart-${study.id}`;

  return (
    <article className="flex min-w-0 flex-col gap-[18px] rounded-[4px] border border-[#dedbd2] bg-white p-5 sm:p-8">
      <h3 className="m-0 font-['IBM_Plex_Mono',monospace] text-[11px] font-medium uppercase text-[#4b5b62]">
        {study.title}
      </h3>
      <p className="m-0 font-['Space_Grotesk',sans-serif] text-[42px] font-semibold leading-none text-[#3f6455]">
        {study.metric}
      </p>
      <p className="m-0 text-[15px] leading-relaxed text-[#4b5b62]">{study.description}</p>
      <figure aria-labelledby={chartId} className="m-0 border-t border-[#e6e5de] pt-4">
        <figcaption className="mb-3 text-sm font-medium" id={chartId}>
          {study.chartTitle}
          <span className="block text-xs font-normal text-[#4b5b62]">{study.scale}</span>
        </figcaption>
        <ul role="list" className="m-0 list-none space-y-3 p-0 text-[13px] text-[#4b5b62]">
          {study.values.map(({ label, value }, index) => (
            <li key={label} className="grid grid-cols-[minmax(0,42%)_minmax(0,1fr)_auto] items-center gap-2">
              <span>{label}</span>
              <span aria-hidden="true" className="h-2 overflow-hidden rounded-sm bg-[#e6e5de]">
                <span
                  className={`block h-full ${index === study.values.length - 1 ? "bg-[#3f6455]" : "bg-[#789689]"}`}
                  style={{ width: `${(Number.parseFloat(value) / study.max) * 100}%` }}
                />
              </span>
              <span className="text-right font-medium tabular-nums text-[#16232b]">{value}</span>
            </li>
          ))}
        </ul>
      </figure>
      <p className="m-0 text-[13px] leading-relaxed text-[#4b5b62]">{study.context}</p>
      <p className="m-0 mt-auto border-t border-[#e6e5de] pt-4 font-['IBM_Plex_Mono',monospace] text-xs leading-relaxed text-[#4b5b62]">
        <a href={sourceUrl(study.doi)} className="font-medium text-[#3f6455] underline underline-offset-2">
          [{number}] {study.attribution}
        </a>
        <span className="block">{study.design}</span>
      </p>
    </article>
  );
}

export function EvidenceSection() {
  return (
    <section id="evidence" aria-labelledby="evidence-title">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-[104px]">
        <div className="flex max-w-[780px] flex-col gap-[18px]">
          <p className="m-0 font-['IBM_Plex_Mono',monospace] text-[11px] font-medium uppercase text-[#3f6455]">
            The evidence
          </p>
          <h2 id="evidence-title" className="m-0 font-['Space_Grotesk',sans-serif] text-[32px] font-semibold leading-[1.08] sm:text-[40px] lg:text-[48px]">
            What studies show about seeing a preview.
          </h2>
          <p className="m-0 text-lg text-[#4b5b62]">
            Three studies on preview preference, confidence before treatment, and decisions about a proposed treatment.
          </p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
          {EVIDENCE_STUDIES.map((study, index) => <StudyCard key={study.id} study={study} number={index + 1} />)}
        </div>
        <p className="m-0 font-['Space_Grotesk',sans-serif] text-[22px] font-medium leading-snug">
          Ouein is built for the consultation, with you leading it.
        </p>
        <details id="sources" className="border-y border-[#dedbd2]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-['IBM_Plex_Mono',monospace] text-xs font-medium uppercase focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3f6455]">
            <span>See all sources ({EVIDENCE_STUDIES.length})</span>
            <span aria-hidden="true" className="ou-plus text-xl text-[#3f6455]">+</span>
          </summary>
          <ol className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,460px),1fr))] gap-x-10 gap-y-4 pb-6 pl-5 text-[13px] leading-relaxed text-[#4b5b62]">
            {EVIDENCE_STUDIES.map((study) => (
              <li key={study.id}>
                {study.citation}{" "}
                <a href={sourceUrl(study.doi)} className="break-words font-medium text-[#3f6455] underline underline-offset-2">
                  DOI: {study.doi}
                </a>
              </li>
            ))}
          </ol>
        </details>
        <p className="m-0 text-sm text-[#4b5b62]">
          These are results from the cited studies, not studies of Ouein or guarantees for any practice.
        </p>
      </div>
    </section>
  );
}