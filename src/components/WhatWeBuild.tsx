"use client";

import { useState } from "react";
import Link from "next/link";
import { useInView } from "@/lib/useInView";
import { headingLines } from "@/lib/rich";
import { useCatalogue, useText } from "./SiteContext";
import type { Category } from "@/data/site";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "./ui";

/** How long each product line stays on screen before the next one takes over. */
const DWELL_MS = 4800;

/**
 * A short, animated pointer to the six product lines. The preview cycles on
 * its own, a bar on the active row shows the time left, and pointing at (or
 * tabbing to) a row brings that line up. The detail lives on the product pages.
 */
export default function WhatWeBuild({ index = "02" }: { index?: string }) {
  const { categories, productsOf } = useCatalogue();
  const heading = useText("home.build.title");
  const intro = useText("home.build.text");
  const cta = useText("home.build.cta");
  const storeLink = useText("home.build.store");
  const models = categories.reduce((n, c) => n + productsOf(c).length, 0);
  const FACTS = [
    { value: String(categories.length).padStart(2, "0"), label: "Product lines", note: "Air, ground and the boards between" },
    { value: String(models).padStart(2, "0"), label: "Models", note: "Each one live on this site" },
    { value: "01", label: "Stack", note: "Designed together, built in Indore" },
  ];
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.25 });
  const current = categories[Math.min(active, categories.length - 1)];
  /** What a row says on the right: how many models the line has, or where it stands. */
  const note = (c: Category) => (c.kind === "range" ? `${productsOf(c).length} models` : c.kind === "teaser" ? "Coming soon" : "Production line");
  const hold = { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false), onFocus: () => setHeld(true), onBlur: () => setHeld(false) };

  if (!current) return null;

  return (
    <section className="border-t border-white/15 bg-coal py-24 md:py-32">
      <div className="shell">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div className="min-w-0">
            <SectionLabel index={index}>What we build</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={headingLines(heading)} />
            <Reveal delay={100} className="mt-8 max-w-xl border-l border-gold/50 pl-5 text-lg leading-relaxed text-bone">{intro}</Reveal>
            <Reveal delay={180} className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4 pl-5">
              <Link href="/products" className="btn btn-gold">
                {cta} <Arrow />
              </Link>
              <Link href="/store" className="label flex items-center gap-2 text-gold transition-colors hover:text-gold-hi">
                {storeLink} <Arrow />
              </Link>
            </Reveal>
          </div>
          {/* The stack in numbers, from the catalogue itself */}
          <Reveal delay={160} className="grid grid-cols-3 gap-px bg-white/14 ring-1 ring-white/14">
            {FACTS.map((f) => (
              <div key={f.label} className="bg-coal px-4 py-6 md:px-6 md:py-8">
                <span className="display block text-[clamp(2rem,3.6vw,3.2rem)] leading-none text-gold">{f.value}</span>
                <span className="label mt-3 block text-bone">{f.label}</span>
                <span className="mt-1 block text-sm text-ash">{f.note}</span>
              </div>
            ))}
          </Reveal>
        </div>

        <div ref={ref} className="mt-14 grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          {/* Preview: one rendered still per line, cross-faded */}
          <Reveal className="min-w-0">
            <Link href={`/products/${current.slug}`} className="dark-zone bracket group relative block aspect-[5/4] overflow-hidden border border-white/15 bg-black" aria-label={`${current.name}: ${current.tagline}`} {...hold}>
              {categories.map((c, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c.slug}
                  src={c.image || `/images/lines/${c.slug}.webp`}
                  alt=""
                  loading={i === 0 ? "eager" : "lazy"}
                  className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1100ms] ease-[var(--ease-out-expo)] ${i === active ? "scale-100 opacity-100" : "scale-110 opacity-0"}`}
                />
              ))}
              <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.6)_0%,transparent_24%,transparent_40%,rgba(0,0,0,0.88)_74%,rgba(0,0,0,0.95)_100%)]" />
              {/* A scan passes over the frame each time the line changes */}
              <span key={active} className="scan-pass pointer-events-none absolute inset-0" />

              <span className="absolute inset-x-5 top-5 flex items-start justify-between md:inset-x-7 md:top-7">
                <span className="label flex items-center gap-2 text-gold">
                  <span className="dot" /> Product line
                </span>
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  {categories.map((c, i) => (
                    <span key={c.slug} className={`h-[3px] rounded-full transition-[width,background-color] duration-500 ${i === active ? "w-7 bg-gold" : "w-3 bg-white/30"}`} />
                  ))}
                </span>
              </span>

              <span key={`t-${active}`} className="rise-in absolute inset-x-5 bottom-5 block md:inset-x-7 md:bottom-7">
                <span className="display block text-2xl text-bone md:text-4xl">{current.name}</span>
                <span className="mt-3 hidden max-w-lg text-[0.95rem] leading-relaxed text-bone sm:block md:text-base">{current.summary}</span>
                <span className="label mt-5 inline-flex items-center gap-2 text-gold transition-colors group-hover:text-gold-hi">
                  {current.kind === "teaser" ? "See the teaser" : "Explore this line"} <Arrow className="h-3 w-5 transition-transform duration-500 group-hover:translate-x-1.5" />
                </span>
              </span>
            </Link>
          </Reveal>

          {/* The six lines */}
          <ol className="min-w-0 border-t border-white/15" {...hold}>
            {categories.map((c, i) => {
              const on = i === active;
              return (
                <Reveal as="li" key={c.slug} delay={i * 60}>
                  <Link
                    href={`/products/${c.slug}`}
                    aria-current={on ? "true" : undefined}
                    onPointerEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    className={`group relative flex items-center gap-5 border-b border-white/15 py-5 pl-5 pr-4 transition-colors duration-500 ${on ? "bg-gold/[0.09]" : "hover:bg-white/[0.03]"}`}
                  >
                    <span className={`absolute left-0 top-0 h-full w-[3px] origin-top bg-gold transition-transform duration-500 ease-[var(--ease-out-expo)] ${on ? "scale-y-100" : "scale-y-0"}`} />
                    <span className={`ml-1 h-2.5 w-2.5 shrink-0 rotate-45 border transition-colors duration-500 ${on ? "border-gold bg-gold" : "border-white/35 bg-transparent group-hover:border-gold"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className={`display block text-xl transition-colors duration-500 md:text-2xl ${on ? "text-bone" : "text-bone/90 group-hover:text-bone"}`}>{c.name}</span>
                      <span className="mt-1 block text-bone/90">{c.tagline}</span>
                    </span>
                    <span className={`label hidden shrink-0 whitespace-nowrap transition-colors duration-500 sm:block ${on ? "text-gold" : "text-ash"}`}>{note(c)}</span>
                    <Arrow className={`h-3 w-5 shrink-0 text-gold transition-[transform,opacity] duration-500 ${on ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-40"}`} />
                    {on && (
                      <span
                        key={active}
                        className="dwell-bar absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-gold"
                        style={{ animationDuration: `${DWELL_MS}ms`, animationPlayState: held || !inView ? "paused" : "running" }}
                        onAnimationEnd={() => setActive((a) => (a + 1) % categories.length)}
                      />
                    )}
                  </Link>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
