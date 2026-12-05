"use client";

import { useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Spec } from "@/data/site";
import SceneSlot from "./SceneSlot";
import { Arrow, MaskedHeading, Reveal, Scramble, SectionLabel, Telemetry } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ProductStage = dynamic(() => import("@/three/ProductStage"), { ssr: false });

export type ShowItem = {
  /** Key of the 3D model (see src/three/models). */
  model: string;
  code: string;
  kicker: string;
  name: string;
  tagline: string;
  summary: string;
  highlights?: Spec[];
  /** Short list shown instead of highlights, e.g. the products in a category. */
  bullets?: string[];
  href: string;
  cta: string;
  telemetry: string[];
};

/**
 * Scroll-driven showcase: copy panels on one side, a sticky 3D stage on the
 * other that swaps to the model for whichever panel is being read.
 */
export default function Showcase({
  id,
  index,
  label,
  lines,
  intro,
  items,
}: {
  id?: string;
  index: string;
  label: string;
  lines: ReactNode[];
  intro: string;
  items: ShowItem[];
}) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const current = items[Math.min(active, items.length - 1)];
  const models = items.map((i) => i.model);

  useGSAP(
    () => {
      gsap.utils.toArray<HTMLElement>("[data-panel]").forEach((el, i) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 62%",
          end: "bottom 62%",
          onToggle: (self) => self.isActive && setActive(i),
        });
      });
    },
    { scope: root, dependencies: [items.length] },
  );

  return (
    // Dark in both themes: the copy and the 3D stage read as one continuous band.
    <section ref={root} id={id} className="dark-zone relative bg-ink">
      <div className="shell pb-10 pt-28 md:pt-40">
        <SectionLabel index={index}>{label}</SectionLabel>
        <div className="mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <MaskedHeading className="display text-[clamp(2.1rem,5vw,4.5rem)] lg:whitespace-nowrap" lines={lines} />
          <Reveal className="max-w-md text-bone/95">{intro}</Reveal>
        </div>
      </div>

      <div className="relative lg:grid lg:grid-cols-2">
        {/* Sticky 3D stage */}
        <div className="dark-zone sticky top-0 z-10 h-[46svh] overflow-hidden border-b border-white/15 bg-ink lg:order-2 lg:h-screen lg:border-b-0 lg:border-l">
          <div className="grid-bg absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_72%)]" />
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)]">
            <SceneSlot name="stage">
              <ProductStage slugs={models} active={active} />
            </SceneSlot>
          </div>

          <div className="pointer-events-none absolute inset-0 p-4 md:p-8">
            <div className="flex items-start justify-between">
              <div className="label text-ash">
                <p className="text-gold">
                  <Scramble text={current.code} trigger={active} />
                </p>
                <p className="mt-1 hidden sm:block">
                  <Scramble text={current.kicker} trigger={active} />
                </p>
              </div>
              <p className="display text-4xl tabular-nums text-white/10 md:text-7xl">
                {String(active + 1).padStart(2, "0")}
                <span className="text-xl text-white/10 md:text-3xl"> / {String(items.length).padStart(2, "0")}</span>
              </p>
            </div>
            <div className="absolute inset-x-4 bottom-4 flex items-end justify-between md:inset-x-8 md:bottom-8">
              <Telemetry key={current.model} lines={current.telemetry} className="text-bone/95" />
              <div className="hidden gap-1.5 sm:flex">
                {items.map((p, i) => (
                  <span key={p.model} className={`h-1 transition-all duration-500 ${i === active ? "w-8 bg-gold" : "w-3 bg-white/20"}`} />
                ))}
              </div>
            </div>
            <span className="absolute left-3 top-3 h-4 w-4 border-l border-t border-gold/60 md:left-5 md:top-5" />
            <span className="absolute right-3 top-3 h-4 w-4 border-r border-t border-gold/60 md:right-5 md:top-5" />
            <span className="absolute bottom-3 left-3 h-4 w-4 border-b border-l border-gold/60 md:bottom-5 md:left-5" />
            <span className="absolute bottom-3 right-3 h-4 w-4 border-b border-r border-gold/60 md:bottom-5 md:right-5" />
          </div>
        </div>

        {/* Scrolling panels */}
        <div className="lg:order-1">
          {items.map((p, i) => (
            <article key={p.model} data-panel className="flex min-h-[78svh] items-center border-b border-white/15 py-16 lg:min-h-screen lg:py-24">
              <div className={`shell transition-opacity duration-700 lg:!pr-[clamp(1.5rem,4vw,4rem)] ${i === active ? "opacity-100" : "opacity-35"}`}>
                <div className="label flex items-center gap-3 text-gold">
                  <span>{p.code}</span>
                  <span className="h-px w-8 bg-gold/50" />
                  <span className="text-ash">{p.kicker}</span>
                </div>

                <h3 className="display mt-5 text-[clamp(1.9rem,4.2vw,3.6rem)]">{p.name}</h3>
                <p className="mt-4 text-lg text-gold-hi/90 md:text-xl">{p.tagline}</p>
                <p className="mt-5 max-w-lg leading-relaxed text-bone/95">{p.summary}</p>

                {p.highlights && (
                  <dl className="mt-9 grid max-w-lg grid-cols-1 border-t border-white/16 sm:grid-cols-[repeat(3,minmax(min-content,1fr))] sm:border-l sm:border-t-0">
                    {p.highlights.map((h) => (
                      <div key={h.label} className="border-b border-white/16 py-4 sm:border-b-0 sm:border-r sm:px-4">
                        <dt className="label text-ash">{h.label}</dt>
                        <dd className="mt-2 text-[0.95rem] font-semibold leading-snug text-bone [font-stretch:112%]">{h.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {p.bullets && p.bullets.length > 0 && (
                  <ul className="mt-9 max-w-lg border-t border-white/16">
                    {p.bullets.map((b, k) => (
                      <li key={b} className="flex items-baseline gap-4 border-b border-white/16 py-3">
                        <span className="label text-gold/70">{String(k + 1).padStart(2, "0")}</span>
                        <span className="text-bone/95">{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <Link href={p.href} className="btn btn-ghost mt-10">
                  {p.cta} <Arrow />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
