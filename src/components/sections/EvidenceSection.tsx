"use client";

import { ArrowUpRight, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/navigation/MarketingHeader";
import { EVIDENCE_STUDIES } from "@/lib/content/evidence";
import type { Locale } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";
import type { MarketingCopy } from "@/lib/content/marketing/en";
import { ApplyLink } from "./public-sections";

function StudyCard({ study, copy, locale, read }: {
  study: (typeof EVIDENCE_STUDIES)[number]; copy: MarketingCopy["research"]["cards"][number]; locale: Locale; read: string;
}) {
  const card = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const element = card.current;
    if (!element || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      element.getBoundingClientRect().top < window.innerHeight) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      setAnimate(true);
      function tick(now: number) {
        const elapsed = Math.min(1, (now - start) / 1400);
        setProgress(1 - (1 - elapsed) ** 3);
        if (elapsed < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.18 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  function format(value: string, fraction: number) {
    const percentage = value.endsWith("%");
    const decimal = value.includes(".") ? 1 : 0;
    const number = Number.parseFloat(value) * fraction / (percentage ? 100 : 1);
    return new Intl.NumberFormat(locale, { style: percentage ? "percent" : "decimal", minimumFractionDigits: decimal, maximumFractionDigits: decimal }).format(number);
  }

  return <article className="ou-study" ref={card} data-animate={animate}>
    <h3>{copy.title}</h3>
    <p className="ou-metric"><span aria-hidden="true">{format(study.metric, progress)}</span><span className="sr-only">{format(study.metric, 1)}</span></p>
    <p>{copy.body}</p>
    <div className="ou-study-chart">
      <p className="ou-small">{copy.scale}</p>
      {study.values.length > 0 && <ul>{study.values.map(({ value }, index) => <li key={copy.bars[index]}>
        <span>{copy.bars[index]}</span>
        <span className="ou-bar" aria-hidden="true"><i style={{ inlineSize: `${100 * Number.parseFloat(value) / study.max}%` }} /></span>
        <span className="ou-bar-value"><span aria-hidden="true">{format(value, progress)}</span><span className="sr-only">{format(value, 1)}</span></span>
      </li>)}</ul>}
    </div>
    <p className="ou-study-source"><a className="ou-text-link" href={`https://doi.org/${study.doi}`} target="_blank" rel="noopener noreferrer" aria-label={`${read}: ${copy.title}`}><span dir="ltr">{study.attribution}</span><ArrowUpRight size={15} aria-hidden="true" /></a><span>{copy.design}</span></p>
  </article>;
}

export function EvidenceSection({ locale = "en" }: { locale?: Locale }) {
  const { research, nav } = marketingCopy(locale);
  const count = new Intl.NumberFormat(locale).format(EVIDENCE_STUDIES.length);
  return <section id="evidence" className="ou-band ou-band-sage" aria-labelledby="evidence-title">
    <BrandMark large />
    <div className="ou-wrap ou-section">
      <div className="ou-heading"><p className="ou-kicker">{nav.evidence}</p><h2 id="evidence-title">{research.title}</h2><p className="ou-lead">{research.body}</p></div>
      <div className="ou-studies">{EVIDENCE_STUDIES.map((study, index) => <StudyCard key={study.id} study={study} copy={research.cards[index]} locale={locale} read={research.read} />)}</div>
      <div className="ou-evidence-cta"><p>{research.followup}</p><ApplyLink label={nav.apply} /></div>
      <details className="ou-sources" id="sources"><summary>{research.sources} ({count})<Plus className="ou-plus" size={18} aria-hidden="true" /></summary>
        <ol>{EVIDENCE_STUDIES.map((study) => <li key={study.id}><span dir="ltr" lang="en">{study.citation}</span> <a className="ou-text-link" dir="ltr" href={`https://doi.org/${study.doi}`} target="_blank" rel="noopener noreferrer">doi:{study.doi}</a></li>)}</ol>
      </details>
      <p className="ou-small">{research.disclosure}</p>
    </div>
  </section>;
}