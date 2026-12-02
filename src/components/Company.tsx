"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { company, pillars } from "@/data/site";
import { prefersReducedMotion } from "@/lib/ready";
import { MaskedHeading, Reveal, SectionLabel } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export default function Company({ index = "05" }: { /** Section number shown in the label. */ index?: string } = {}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      // The photo opens like a shutter and drifts inside its frame.
      gsap.fromTo(
        "[data-shutter]",
        { clipPath: "inset(18% 12% 18% 12%)" },
        { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: "[data-shutter]", start: "top 90%", end: "top 25%", scrub: 0.6 } },
      );
      gsap.fromTo(
        "[data-shutter-img]",
        { yPercent: -10, scale: 1.15 },
        { yPercent: 10, scale: 1.05, ease: "none", scrollTrigger: { trigger: "[data-shutter]", start: "top bottom", end: "bottom top", scrub: true } },
      );
    },
    { scope: root },
  );

  return (
    <section ref={root} id="company" className="relative bg-coal py-28 md:py-40">
      <div className="shell">
        <SectionLabel index={index}>Company</SectionLabel>
        <div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <MaskedHeading className="display text-[clamp(2.1rem,5vw,4.5rem)] lg:whitespace-nowrap" lines={["Built here.", <span key="g" className="gold-text">Built to last.</span>]} />
          <Reveal className="max-w-md text-bone/95">
            {company.name} is an Indian defence technology company based in {company.address.replace(", India", "")}. We exist to give those who protect others the tools to do it, at a cost a nation can sustain.
          </Reveal>
        </div>
      </div>

      {/* Photo band */}
      <div className="shell mt-16 md:mt-24">
        <div data-shutter className="dark-zone relative h-[52vh] min-h-[320px] overflow-hidden md:h-[72vh]">
          <div data-shutter-img className="absolute -inset-y-[12%] inset-x-0 bg-[url('/images/ladakh.webp')] bg-cover bg-center" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,7,8,0.55),rgba(7,7,8,0.35)_40%,rgba(7,7,8,0.88))]" />
          <div className="absolute inset-0 bg-gold/20 mix-blend-color" />
          <div className="absolute inset-0 flex flex-col justify-between p-6 md:p-10">
            <div className="label flex items-center justify-between text-bone/95">
              <span className="flex items-center gap-2">
                <span className="dot" /> Area of responsibility
              </span>
              <span className="hidden sm:inline">34.1526° N / 77.5771° E</span>
            </div>
            <p className="display max-w-4xl text-[clamp(1.5rem,3.6vw,3.25rem)] !leading-[1.05]">
              The hardest terrain on earth is where these systems have to work.
            </p>
          </div>
          <span className="absolute left-3 top-3 h-5 w-5 border-l border-t border-gold" />
          <span className="absolute bottom-3 right-3 h-5 w-5 border-b border-r border-gold" />
        </div>
      </div>

      {/* Pillars */}
      <div className="shell mt-16 md:mt-24">
      <div className="grid grid-cols-1 gap-px bg-white/14 md:grid-cols-3">
        {pillars.map((p, i) => (
          <Reveal key={p.title} delay={i * 110} className="bracket group relative overflow-hidden bg-coal p-8 md:p-10">
            <div className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-gold/[0.09] to-transparent transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
            <div className="relative">
              <span className="label text-gold">0{i + 1}</span>
              <h3 className="display mt-10 text-2xl md:text-[1.7rem]">{p.title}</h3>
              <p className="mt-4 leading-relaxed text-ash">{p.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      </div>
    </section>
  );
}
