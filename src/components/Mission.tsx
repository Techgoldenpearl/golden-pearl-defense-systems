"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { prefersReducedMotion } from "@/lib/ready";
import { Reveal, SectionLabel } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const STATEMENT =
  "The threat got cheaper. Defence has to get smarter. We build interceptors that cost less than what they stop, and we build every flight-critical part of them ourselves.";

const FACTS = [
  { value: "06", label: "Product lines", note: "From power stage to effector" },
  { value: "02", label: "Effectors, one picture", note: "Drone and missile on shared fire control" },
  { value: "01", label: "Roof", note: "Design, electronics and production together" },
];

export default function Mission({ index = "01" }: { /** Section number shown in the label. */ index?: string } = {}) {
  const root = useRef<HTMLElement>(null);
  const words = STATEMENT.split(" ");

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;

      // Words light up one by one as the block is read.
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.08,
          scrollTrigger: { trigger: "[data-statement]", start: "top 78%", end: "bottom 45%", scrub: 0.6 },
        },
      );

      gsap.fromTo(
        "[data-parallax]",
        { yPercent: -12 },
        { yPercent: 12, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} className="dark-zone relative overflow-hidden bg-ink pb-16 pt-28 md:pb-20 md:pt-44">
      {/* Photo plate */}
      <div className="absolute inset-0">
        <div data-parallax className="absolute -inset-y-[14%] inset-x-0 bg-[url('/images/himalaya.webp')] bg-cover bg-center opacity-[0.32]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--color-ink)_0%,rgba(7,7,8,0.55)_40%,rgba(7,7,8,0.8)_75%,var(--color-ink)_100%)]" />
        <div className="absolute inset-0 bg-gold/[0.07] mix-blend-overlay" />
      </div>

      <div className="shell relative">
        <SectionLabel index={index}>Mission</SectionLabel>

        <p data-statement className="display mt-10 max-w-6xl text-[clamp(1.6rem,4.1vw,3.9rem)] !leading-[1.08] !normal-case !tracking-[-0.02em]">
          {words.map((w, i) => (
            <span key={i} data-word className={i < 8 ? "text-bone" : i > words.length - 12 ? "gold-text" : "text-bone"}>
              {w}{" "}
            </span>
          ))}
        </p>

        <div className="mt-20 grid grid-cols-1 gap-px overflow-hidden border border-white/16 bg-white/14 md:mt-28 md:grid-cols-3">
          {FACTS.map((f, i) => (
            <Reveal key={f.label} delay={i * 110} className="bg-ink/85 p-8 backdrop-blur-sm md:p-10">
              <div className="flex items-start justify-between">
                <span className="display text-6xl text-bone md:text-7xl">{f.value}</span>
                <span className="label text-gold">/ 0{i + 1}</span>
              </div>
              <p className="display mt-6 text-base !tracking-[0.02em] text-bone">{f.label}</p>
              <p className="mt-2 text-sm text-ash">{f.note}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
