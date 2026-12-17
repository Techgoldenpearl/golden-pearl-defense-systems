"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { prefersReducedMotion } from "@/lib/ready";
import { headingLines } from "@/lib/rich";
import { useContent, useText } from "./SiteContext";
import { MaskedHeading, Reveal, SectionLabel } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Small animated diagram for each step of the engagement sequence. */
function Glyph({ step }: { step: number }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1 } as const;
  return (
    <svg viewBox="0 0 120 120" className="h-28 w-28 text-gold" aria-hidden="true">
      <circle cx="60" cy="60" r="54" {...common} opacity="0.25" />
      <circle cx="60" cy="60" r="36" {...common} opacity="0.18" strokeDasharray="2 5" />
      {step === 0 && (
        <>
          <g className="origin-center [animation:spin_4s_linear_infinite]" style={{ transformBox: "fill-box" }}>
            <path d="M60 60 L60 6 A54 54 0 0 1 106.8 33 Z" fill="currentColor" opacity="0.14" />
            <line x1="60" y1="60" x2="60" y2="6" {...common} />
          </g>
          <circle cx="84" cy="38" r="3" fill="#ff5a3c" className="[animation:pulse-dot_1.8s_ease-in-out_infinite]" />
        </>
      )}
      {step === 1 && (
        <>
          <rect x="44" y="44" width="32" height="32" {...common} className="origin-center [animation:spin_9s_linear_infinite]" style={{ transformBox: "fill-box" }} />
          <path d="M60 18v20M60 82v20M18 60h20M82 60h20" {...common} />
          <circle cx="60" cy="60" r="4" fill="#ff5a3c" />
        </>
      )}
      {step === 2 && (
        <>
          <path d="M22 98 Q52 92 78 34" {...common} strokeDasharray="120" className="[animation:draw_2.6s_ease-out_infinite]" />
          <path d="M78 34l-9 3 7 5z" fill="currentColor" />
          <path d="M14 102h32" {...common} />
        </>
      )}
      {step === 3 && (
        <>
          <path d="M20 96 Q50 80 60 60" {...common} />
          <path d="M100 22 L60 60" stroke="#ff5a3c" strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="60" cy="60" r="6" {...common} className="origin-center [animation:burst_1.8s_ease-out_infinite]" style={{ transformBox: "fill-box" }} />
          <circle cx="60" cy="60" r="3" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

export default function Doctrine({ index = "04" }: { /** Section number shown in the label. */ index?: string } = {}) {
  const root = useRef<HTMLElement>(null);
  const { doctrine } = useContent();
  const title = useText("doctrine.title");
  const text = useText("doctrine.text");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo(
        "[data-progress]",
        { scaleX: 0 },
        { scaleX: 1, ease: "none", scrollTrigger: { trigger: "[data-steps]", start: "top 80%", end: "bottom 60%", scrub: 0.6 } },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} id="doctrine" className="grid-bg relative bg-ink py-28 md:py-40">
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes draw { from { stroke-dashoffset: 120; } 60%, to { stroke-dashoffset: 0; } }
        @keyframes burst { from { transform: scale(1); opacity: 1; } to { transform: scale(5); opacity: 0; } }
      `}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--color-ink)_85%)]" />

      <div className="shell relative">
        <SectionLabel index={index}>Doctrine</SectionLabel>
        <div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <MaskedHeading className="display text-[clamp(2.1rem,5vw,4.5rem)] lg:whitespace-nowrap" lines={headingLines(title)} />
          <Reveal className="max-w-md text-bone/95">
            {text}
          </Reveal>
        </div>

        <div data-steps className="relative mt-16 lg:mt-24">
          {/* Progress rail */}
          <div className="absolute inset-x-0 top-0 hidden h-px bg-white/14 lg:block">
            <div data-progress className="h-px origin-left bg-gradient-to-r from-gold-lo via-gold to-gold-hi" />
          </div>

          <ol className="grid grid-cols-1 gap-px bg-white/14 sm:grid-cols-2 lg:grid-cols-4 lg:bg-transparent">
            {doctrine.map((d, i) => (
              <Reveal as="li" key={d.id} delay={i * 120} className="bracket group relative bg-ink p-8 lg:border-r lg:border-white/16 lg:bg-transparent lg:pt-12 lg:last:border-r-0">
                <span className="absolute -top-[5px] left-8 hidden h-[9px] w-[9px] rotate-45 border border-gold bg-ink lg:block" />
                <div className="flex items-start justify-between">
                  <span className="display text-5xl text-white/15 transition-colors duration-500 group-hover:text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <Glyph step={i} />
                </div>
                <h3 className="display mt-8 text-2xl">{d.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ash">{d.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
