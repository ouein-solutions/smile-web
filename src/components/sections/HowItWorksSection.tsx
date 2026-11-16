"use client";

import { useEffect, useRef, useState } from "react";
import { PROTOTYPE_COPY } from "@/lib/content/prototype-copy";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const LOOP_START_SECONDS = 1;
const LOOP_DURATION_SECONDS = 26;
const MUSIC_URL = "/ouein-loop.m4a";
const CAPTION_CLASS_NAMES = ["ou-c1", "ou-c2", "ou-c3", "ou-c4", "ou-c5"] as const;
const STAGE_CLASS_NAMES = [
  { labelClass: "ou-s1", dotClass: "ou-d1" },
  { labelClass: "ou-s2", dotClass: "ou-d2" },
  { labelClass: "ou-s3", dotClass: "ou-d3" },
] as const;

type AudioContextWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

export function HowItWorksSection() {
  const howCopy = PROTOTYPE_COPY.how;

  const [isPaused, setIsPaused] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioGainRef = useRef<GainNode | null>(null);
  const isSoundOnRef = useRef(false);

  const stopActiveLoop = (fadeOutSeconds = 0) => {
    const context = audioContextRef.current;
    const source = audioSourceRef.current;
    const gainNode = audioGainRef.current;

    if (!context || !source || !gainNode) {
      audioSourceRef.current = null;
      audioGainRef.current = null;
      return;
    }

    const now = context.currentTime;
    gainNode.gain.cancelScheduledValues(now);

    if (fadeOutSeconds > 0) {
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(0, now + fadeOutSeconds);
      try {
        source.stop(now + fadeOutSeconds + 0.1);
      } catch {
        // no-op: stopping an already stopped source can throw
      }
    } else {
      try {
        source.stop();
      } catch {
        // no-op: stopping an already stopped source can throw
      }
    }

    source.disconnect();
    gainNode.disconnect();
    audioSourceRef.current = null;
    audioGainRef.current = null;
  };

  const animationOffset = () => {
    try {
      const animationList = document.getAnimations ? document.getAnimations() : [];

      for (const animation of animationList) {
        if (
          animation instanceof CSSAnimation &&
          animation.animationName === "ou-prog" &&
          animation.currentTime != null
        ) {
          const currentTimeMs = typeof animation.currentTime === "number" ? animation.currentTime : Number(animation.currentTime);
          if (Number.isFinite(currentTimeMs)) {
            return (currentTimeMs / 1000) % LOOP_DURATION_SECONDS;
          }
        }
      }

      for (const animation of animationList) {
        if (
          animation instanceof CSSAnimation &&
          animation.animationName === "ou-progress" &&
          animation.currentTime != null
        ) {
          const currentTimeMs = typeof animation.currentTime === "number" ? animation.currentTime : Number(animation.currentTime);
          if (Number.isFinite(currentTimeMs)) {
            return (currentTimeMs / 1000) % LOOP_DURATION_SECONDS;
          }
        }
      }
    } catch {
      return 0;
    }

    return 0;
  };

  const playLoop = (context: AudioContext) => {
    const buffer = audioBufferRef.current;
    if (!buffer) {
      return;
    }

    stopActiveLoop();

    const gainNode = context.createGain();
    const now = context.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.5, now + 1.2);
    gainNode.connect(context.destination);

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_START_SECONDS;
    source.loopEnd = LOOP_START_SECONDS + LOOP_DURATION_SECONDS;
    source.connect(gainNode);
    source.start(0, LOOP_START_SECONDS + animationOffset());

    audioSourceRef.current = source;
    audioGainRef.current = gainNode;
  };

  const setSoundUi = (on: boolean) => {
    isSoundOnRef.current = on;
    setIsSoundOn(on);
  };

  const setPaused = (paused: boolean) => {
    setIsPaused(paused);

    if (audioContextRef.current && isSoundOnRef.current) {
      if (paused) {
        void audioContextRef.current.suspend();
      } else {
        void audioContextRef.current.resume();
      }
    }
  };

  const startSound = async () => {
    if (typeof window === "undefined") {
      return;
    }

    const audioWindow = window as AudioContextWindow;
    const AudioContextConstructor = window.AudioContext ?? audioWindow.webkitAudioContext;
    if (!AudioContextConstructor) {
      return;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextConstructor();
    }

    const context = audioContextRef.current;

    try {
      await context.resume();

      if (audioBufferRef.current) {
        setSoundUi(true);
        setPaused(false);
        playLoop(context);
        return;
      }

      const response = await fetch(MUSIC_URL);
      if (!response.ok) {
        throw new Error(`music ${response.status}`);
      }

      const rawAudio = await response.arrayBuffer();
      const decodedAudio = await new Promise<AudioBuffer>((resolve, reject) => {
        context.decodeAudioData(rawAudio, resolve, reject);
      });
      audioBufferRef.current = decodedAudio;
      setSoundUi(true);
      setPaused(false);
      playLoop(context);
    } catch {
      setSoundUi(false);
    }
  };

  const stopSound = () => {
    setSoundUi(false);

    const context = audioContextRef.current;
    const gainNode = audioGainRef.current;
    const source = audioSourceRef.current;
    if (context && gainNode && source) {
      const now = context.currentTime;
      gainNode.gain.cancelScheduledValues(now);
      gainNode.gain.setValueAtTime(gainNode.gain.value, now);
      gainNode.gain.linearRampToValueAtTime(0, now + 0.5);

      try {
        source.stop(now + 0.6);
      } catch {
        // no-op: stopping an already stopped source can throw
      }
    }

    audioSourceRef.current = null;
    audioGainRef.current = null;
  };

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);

    const applyMotionPreference = (matches: boolean) => {
      setPrefersReducedMotion(matches);
      if (matches) {
        setIsPaused(true);
        if (audioContextRef.current) {
          void audioContextRef.current.suspend();
        }
      }
    };

    applyMotionPreference(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      applyMotionPreference(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopActiveLoop();
      audioBufferRef.current = null;
      if (audioContextRef.current) {
        void audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  /** Prototype source: ouein-landing-page-prototype/index.html lines 186-271 */
  return (
    <section id="how" aria-labelledby="how-title" className="ou-how-section">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-11 px-6 py-[104px]">
        <div className="flex max-w-[780px] flex-col gap-[18px]">
          <p className="m-0 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.14em] text-[#3f6455]">
            {howCopy.eyebrow}
          </p>
          <h2
            id="how-title"
            className="m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(32px,3.8vw,48px)] font-semibold leading-[1.08] tracking-[-0.02em]"
          >
            {howCopy.title}
          </h2>
        </div>

        <div
          id="ou-mg"
          className={`ou-mg relative min-h-[380px] w-full overflow-hidden rounded-[4px] border border-[#dedbd2] bg-white ${
            isPaused || prefersReducedMotion ? "ou-paused" : ""
          }`}
          style={{ aspectRatio: "2 / 1" }}
        >
          <p className="sr-only">{howCopy.animationDescription}</p>

          <div aria-hidden="true" className="absolute inset-0">
            <div className="ou-flash absolute inset-0 bg-[#cfe0d9] opacity-0" />

            <div
              className="absolute left-6 right-6 h-[100px]"
              style={{ top: "max(9%, 72px)" }}
            >
              {CAPTION_CLASS_NAMES.map((captionClass, index) => {
                const caption = howCopy.timelineCaptions[index];
                if (!caption) {
                  return null;
                }

                return (
                  <p
                    key={caption}
                    className={`${captionClass} ou-how-caption absolute left-0 right-0 top-0 m-0 text-center font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(20px,2.6vw,36px)] font-semibold leading-[1.15] tracking-[-0.02em] text-[#16232b] opacity-0`}
                  >
                    {caption}
                  </p>
                );
              })}
            </div>

            <div
              className="ou-stage absolute left-1/2 top-[57%] w-[min(520px,78%)] -translate-x-1/2 -translate-y-1/2 opacity-0"
            >
              <div className="absolute left-0 right-0 top-0 flex justify-center">
                <div className="relative h-[72px] w-[72px]">
                  <div className="ou-cam absolute inset-0 flex items-center justify-center rounded-full bg-[#cfe0d9] opacity-0">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                  </div>
                  <div className="ou-clock absolute inset-0 flex items-center justify-center rounded-full bg-[#cfe0d9] opacity-0">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="8.5" />
                      <path className="ou-hand" d="M12 12V7" />
                      <path d="M12 12h3" />
                    </svg>
                  </div>
                  <div className="ou-check absolute inset-0 flex items-center justify-center rounded-full bg-[#3f6455] opacity-0">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path className="ou-checkpath" d="M6 12.5l4 4L18 8.5" strokeDasharray="20" strokeDashoffset="20" />
                    </svg>
                  </div>
                </div>
              </div>
              <svg viewBox="0 0 400 230" style={{ width: "100%", height: "auto", display: "block" }} aria-hidden="true">
                <path className="ou-dashed" d="M30 70 Q200 330 370 70" fill="none" stroke="#5E8B76" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 13" />
                <path className="ou-solid" d="M30 70 Q200 330 370 70" fill="none" stroke="#3F6455" strokeWidth="6" strokeLinecap="round" strokeDasharray="460" strokeDashoffset="460" />
                <circle className="ou-enddot" cx="370" cy="70" r="7" fill="#3F6455" opacity="0" />
              </svg>
            </div>

            <div className="ou-lock absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center opacity-0">
              <svg width="80" height="80" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                <circle cx="32" cy="32" r="27" stroke="#5E8B76" strokeWidth="2" />
                <path d="M14 34C19 42 26 46 32 46" stroke="#CFE0D9" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 6" />
                <path d="M32 46C38 46 45 42 50 34" stroke="#16232B" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <span className="font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(44px,5vw,64px)] font-medium leading-none tracking-[-0.02em] text-[#16232b]">
                ou<span className="font-semibold text-[#3f6455]">ein</span>
              </span>
              <span className="font-['Space_Grotesk',system-ui,sans-serif] text-[clamp(18px,2vw,24px)] font-medium text-[#16232b]">
                Bring their smile into the light.
              </span>
              <span className="font-['IBM_Plex_Mono',ui-monospace,monospace] text-[13px] uppercase tracking-[0.08em] text-[#4b5b62]">
                {howCopy.foundingPilotLabel}
              </span>
            </div>

            <div className="absolute bottom-[22px] left-6 right-6 flex flex-col gap-3">
              <div className="flex justify-between gap-2 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.06em]">
                {STAGE_CLASS_NAMES.map((stageClassNames, index) => {
                  const label = howCopy.stageLabels[index];
                  if (!label) {
                    return null;
                  }

                  return (
                    <span key={label} className={`${stageClassNames.labelClass} inline-flex items-center gap-[7px] text-[#63727a]`}>
                      <span className={`${stageClassNames.dotClass} h-[7px] w-[7px] rounded-full bg-[#3f6455] opacity-0`} />
                      {label}
                    </span>
                  );
                })}
              </div>
              <div className="h-[3px] overflow-hidden rounded-full bg-[#e6e5de]">
                <div className="ou-prog ou-progress h-full bg-[#3f6455]" />
              </div>
            </div>
          </div>

          {!prefersReducedMotion ? (
            <button
              id="mg-toggle"
              type="button"
              aria-pressed={!isPaused}
              aria-label={isPaused ? "Play animation" : "Pause animation"}
              onClick={() => setPaused(!isPaused)}
              className="ou-mgbtn absolute right-[14px] top-[14px] inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dedbd2] bg-white p-0 text-[#16232b]"
            >
              <span data-when="playing" hidden={isPaused}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M9 6v12" />
                  <path d="M15 6v12" />
                </svg>
              </span>
              <span data-when="paused" hidden={!isPaused}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.5v13a.5.5 0 0 0 .77.42l10-6.5a.5.5 0 0 0 0-.84l-10-6.5A.5.5 0 0 0 8 5.5z" />
                </svg>
              </span>
            </button>
          ) : null}

          <button
            id="sound-toggle"
            type="button"
            aria-pressed={isSoundOn}
            aria-label="Sound"
            onClick={() => {
              if (isSoundOn) {
                stopSound();
                return;
              }

              void startSound();
            }}
            className="absolute right-[66px] top-[14px] inline-flex min-h-11 items-center gap-2 rounded-full border border-[#dedbd2] bg-white px-4 font-['IBM_Plex_Mono',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.1em] text-[#16232b]"
          >
            <span data-sound="off" hidden={isSoundOn}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
                <path d="M16 9.5l5 5" />
                <path d="M21 9.5l-5 5" />
              </svg>
            </span>
            <span data-sound="on" hidden={!isSoundOn}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
                <path d="M15.5 9a4 4 0 0 1 0 6" />
                <path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" />
              </svg>
            </span>
            <span>{howCopy.soundToggleLabel}</span>
          </button>
        </div>

        <div className="ou-how-steps flex flex-wrap gap-8 sm:gap-10">
          {howCopy.steps.map((step) => (
            <div key={step.number} className="ou-how-step flex min-w-0 flex-[1_1_280px] flex-col gap-3">
              <span className="font-['IBM_Plex_Mono',ui-monospace,monospace] text-sm font-medium text-[#3f6455]">
                {step.number}
              </span>
              <h3 className="ou-how-step-title m-0 font-['Space_Grotesk',system-ui,sans-serif] text-[28px] font-semibold leading-[1.15]">
                {step.title}
              </h3>
              <p className="ou-how-step-body m-0 text-[17px] text-[#4b5b62]">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[#dedbd2] pt-7">
          <span className="mr-2 font-['IBM_Plex_Mono',ui-monospace,monospace] text-xs uppercase tracking-[0.06em] text-[#4b5b62]">
            {howCopy.chipsLabel}
          </span>
          {howCopy.chips.map((chip) => (
            <span key={chip} className="rounded-full border border-[#dedbd2] px-[14px] py-1.5 text-sm text-[#16232b]">
              {chip}
            </span>
          ))}
        </div>
      </div>

      <style jsx>{`
        .ou-progress {
          transform-origin: left center;
          animation: ou-progress ${LOOP_DURATION_SECONDS}s linear infinite both;
        }

        @keyframes ou-progress {
          0% {
            transform: scaleX(0);
            opacity: 1;
          }
          85.7% {
            transform: scaleX(1);
            opacity: 1;
          }
          89%,
          100% {
            transform: scaleX(1);
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ou-progress {
            transform: scaleX(1) !important;
          }
        }
      `}</style>
    </section>
  );
}
