"use client";

import { Camera, Check, LoaderCircle, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useRef, useState } from "react";
import { Wordmark } from "@/components/navigation/MarketingHeader";
import type { Locale } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";

export function HowItWorksSection({ locale = "en" }: { locale?: Locale }) {
  const { how, nav } = marketingCopy(locale);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(false);
  const soundtrack = useRef<HTMLAudioElement>(null);
  const number = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2 });

  async function toggleSound() {
    const audio = soundtrack.current;
    if (!audio) return;
    if (sound) {
      audio.pause();
      setSound(false);
      return;
    }
    audio.volume = 0.45;
    try { await audio.play(); setSound(true); setPaused(false); } catch { setSound(false); }
  }

  function toggleMotion() {
    const next = !paused;
    setPaused(next);
    if (next) soundtrack.current?.pause();
    else if (sound) void soundtrack.current?.play().catch(() => setSound(false));
  }

  return <section id="how" className="ou-band" aria-labelledby="how-title">
    <div className="ou-wrap ou-section">
      <div className="ou-heading"><p className="ou-kicker">{nav.how}</p><h2 id="how-title">{how.title}</h2></div>
      <div id="ou-mg" className={`ou-mg ou-film ${paused ? "ou-paused" : ""}`}>
        <p className="sr-only">{how.description}</p>
        <div className="ou-film-visual" aria-hidden="true">
          <div className="ou-flash" />
          <div className="ou-film-captions">{how.captions.map((caption, index) => <p key={caption} className={`ou-c${index + 1}`}>{caption}</p>)}</div>
          <div className="ou-stage">
            <div className="ou-film-emblems">
              <span className="ou-cam"><Camera size={28} /></span>
              <span className="ou-clock"><LoaderCircle className="ou-film-loader" size={30} /></span>
              <span className="ou-check"><Check size={30} /></span>
            </div>
            <svg viewBox="0 0 400 150" fill="none">
              <path className="ou-dashed" d="M30 20Q200 230 370 20" stroke="#5e8b76" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 13" />
              <path className="ou-solid" d="M30 20Q200 230 370 20" stroke="#3f6455" strokeWidth="6" strokeLinecap="round" strokeDasharray="460" strokeDashoffset="460" />
              <circle className="ou-enddot" cx="370" cy="20" r="7" fill="#3f6455" />
            </svg>
          </div>
          <div className="ou-lock"><Wordmark /><p className="ou-kicker">{how.pilotOpen}</p></div>
          <div className="ou-film-progress">
            <ol>{how.steps.map((step, index) => <li key={step.title} className={`ou-s${index + 1}`}><i className={`ou-d${index + 1}`} /><span>{number.format(index + 1)} {step.title}</span></li>)}</ol>
            <div className="ou-film-track"><div className="ou-prog" /></div>
          </div>
        </div>
        <div className="ou-film-controls">
          <button id="sound-toggle" type="button" className="ou-icon-button" aria-label={how.sound} aria-pressed={sound} title={how.sound} onClick={() => void toggleSound()}>
            {sound ? <Volume2 size={20} aria-hidden="true" /> : <VolumeX size={20} aria-hidden="true" />}
          </button>
          <button id="mg-toggle" type="button" className="ou-icon-button ou-mgbtn" aria-label={paused ? how.play : how.pause} title={paused ? how.play : how.pause} onClick={toggleMotion}>
            {paused ? <Play size={19} aria-hidden="true" /> : <Pause size={19} aria-hidden="true" />}
          </button>
        </div>
        <audio ref={soundtrack} src="/ouein-loop.m4a" preload="none" loop />
      </div>
      <ol className="ou-workflow">{how.steps.map((step, index) => <li key={step.title}>
        <span className="ou-kicker" aria-hidden="true">{number.format(index + 1)}</span><h3>{step.title}</h3><p>{step.body}</p>
      </li>)}</ol>
      <div className="ou-treatments"><p className="ou-kicker">{how.uses}</p><ul>{how.treatments.map((treatment) => <li key={treatment}>{treatment}</li>)}</ul></div>
    </div>
  </section>;
}