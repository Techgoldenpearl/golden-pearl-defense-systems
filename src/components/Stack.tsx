"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { prefersReducedMotion } from "@/lib/ready";
import { headingLines } from "@/lib/rich";
import { useContent, useText } from "./SiteContext";
import { MaskedHeading, Reveal, SectionLabel } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const StackScene = dynamic(() => import("@/three/StackScene"), { ssr: false });

/** The product stack as an exploded 3D view: each deck carries the real model for that layer. */
export default function Stack({ index = "03" }: { /** Section number shown in the label. */ index?: string } = {}) {
  const root = useRef<HTMLElement>(null);
  const { stack } = useContent();
  const title = useText("stack.title");
  const text = useText("stack.text");
  const n = stack.length;
  // Layers are numbered from the bottom: the last row is L1.
  const stackLayers = stack.map((l, i) => ({ ...l, id: `L${n - i}` }));
  // Layers are indexed bottom-up in the 3D scene (0 = L1) and top-down in the list.
  const [hover, setHover] = useState<number | null>(null);
  const [auto, setAuto] = useState<number | null>(null);
  const active = hover ?? auto;
  const progress = useRef(0);
  const onAuto = useCallback((i: number | null) => setAuto(i), []);
  const onHover = useCallback((i: number | null) => setHover(i), []);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        progress.current = 1;
        return;
      }
      // Decks separate as the section scrolls through the viewport.
      ScrollTrigger.create({
        trigger: root.current,
        start: "top 80%",
        end: "center 55%",
        onUpdate: (self) => {
          progress.current = self.progress;
        },
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="stack" className="dark-zone relative overflow-hidden bg-coal py-28 md:py-40">
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[url('/images/traces.webp')] bg-cover bg-center opacity-[0.07]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,transparent_0%,var(--color-coal)_70%)]" />
      </div>

      <div className="shell relative">
        <SectionLabel index={index}>The Stack</SectionLabel>
        <div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <MaskedHeading className="display text-[clamp(2.1rem,5vw,4.5rem)] lg:whitespace-nowrap" lines={headingLines(title)} />
          <Reveal className="max-w-md text-bone/95">
            {text}
          </Reveal>
        </div>

        <div className="mt-16 grid grid-cols-1 items-center gap-10 lg:mt-24 lg:grid-cols-[1.05fr_1fr]">
          {/* 3D stack */}
          <div className="relative mx-auto h-[520px] w-full max-w-[640px] md:h-[780px]">
            <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_100%)]">
              <StackScene progress={progress} hover={hover} onHover={onHover} onAuto={onAuto} />
            </div>
            <div className="label pointer-events-none absolute inset-x-0 bottom-2 flex items-center justify-between px-3 text-ash">
              <span className="flex items-center gap-2 text-gold">
                <span className="dot" /> {active === null || !stackLayers[n - 1 - active] ? "Full stack" : stackLayers[n - 1 - active].id + " / " + stackLayers[n - 1 - active].title}
              </span>
              <span className="hidden sm:inline">Hover a layer</span>
            </div>
          </div>

          {/* Layer list */}
          <ol className="border-t border-white/16">
            {stackLayers.map((layer, i) => (
              <Reveal as="li" key={layer.id} delay={i * 70}>
                <button
                  type="button"
                  className={`group grid w-full grid-cols-[3.5rem_1fr] items-baseline gap-2 border-b border-white/16 py-6 text-left transition-colors duration-500 md:grid-cols-[4.5rem_1fr] ${
                    active === n - 1 - i ? "bg-gold/[0.06]" : ""
                  }`}
                  onMouseEnter={() => setHover(n - 1 - i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(n - 1 - i)}
                  onBlur={() => setHover(null)}
                >
                  <span className={`label pl-2 transition-colors ${active === n - 1 - i ? "text-gold" : "text-ash"}`}>{layer.id}</span>
                  <span>
                    <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className={`display text-2xl transition-colors md:text-3xl ${active === n - 1 - i ? "text-gold-hi" : "text-bone"}`}>{layer.title}</span>
                      <span className="label text-gold/80">{layer.items}</span>
                    </span>
                    <span className="mt-2 block max-w-md text-sm text-ash">{layer.text}</span>
                  </span>
                </button>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
