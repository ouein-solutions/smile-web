"use client";

import { ChevronsLeftRight } from "lucide-react";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { Locale } from "@/lib/content/locale";
import type { MarketingCopy } from "@/lib/content/marketing/en";
import { COMPARISON_ASPECTS, comparisonImage } from "@/lib/content/marketing/preview";

type ComparisonProps = { locale: Locale; copy: MarketingCopy["examples"]; photos: boolean };

export function SmileComparison({ locale, copy, photos, index, hero = false }: ComparisonProps & { index: number; hero?: boolean }) {
  const [divider, setDivider] = useState(50);
  const labels = copy.images[index];
  const style = { "--divider": `${divider}%`, "--cut": `${100 - divider}%`, aspectRatio: photos ? COMPARISON_ASPECTS[index] : "2 / 1" } as CSSProperties;
  const size = hero ? "(max-width: 760px) 94vw, (max-width: 1240px) 48vw, 550px" : "(max-width: 980px) 94vw, 960px";
  const amount = new Intl.NumberFormat(locale, { style: "percent" }).format((100 - divider) / 100);

  function layer(side: "before" | "after") {
    return photos ? <Image src={comparisonImage(index, side)} alt={labels[side]} fill sizes={size} priority={hero}
      className="ou-comparison-photo" draggable={false} /> : <div className={`ou-illustration ou-illustration-${side}`} aria-hidden="true">
      <div className="ou-tooth-row">{Array.from({ length: 8 }, (_, position) => <i key={position} />)}</div>
    </div>;
  }

  return <figure className="ou-comparison">
    <div className="ou-comparison-stage" style={style}>
      <div className="ou-comparison-layer">{layer("after")}</div>
      <div className="ou-comparison-layer ou-comparison-before">{layer("before")}</div>
      <span className="ou-comparison-divider" aria-hidden="true" />
      <input id={hero ? "hero-compare" : "case-compare"} type="range" min={0} max={100} value={divider}
        onChange={(event) => setDivider(event.currentTarget.valueAsNumber)}
        aria-label={photos ? copy.slider : `${copy.slider}. ${copy.illustration}`} aria-valuetext={`${copy.revealed}: ${amount}`} />
      <span className="ou-comparison-knob" aria-hidden="true"><ChevronsLeftRight size={20} /></span>
    </div>
    <figcaption className="ou-comparison-caption">
      <span><i />{copy.before}</span><span>{copy.after}<i /></span>
    </figcaption>
  </figure>;
}

export function ComparisonGallery({ locale, copy, photos }: ComparisonProps) {
  const [active, setActive] = useState(0);
  const numbers = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });
  return <div className="ou-gallery">
    {photos && <div className="ou-case-tabs" role="group" aria-label={copy.choose}>
      <span className="ou-kicker">{copy.caseLabel}</span>
      {copy.images.map((image, index) => <button key={image.before} type="button" aria-pressed={active === index}
        aria-label={`${copy.caseLabel} ${numbers.format(index + 1)}`} onClick={() => setActive(index)}>{numbers.format(index + 1)}</button>)}
    </div>}
    <SmileComparison key={active} locale={locale} copy={copy} photos={photos} index={active} />
    <p className="ou-small">{copy.note}{!photos && ` ${copy.previewOnly}`}</p>
  </div>;
}