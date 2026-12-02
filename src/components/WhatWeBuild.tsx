"use client";

import { useState } from "react";
import Link from "next/link";
import { categories } from "@/data/site";
import { useInView } from "@/lib/useInView";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "./ui";

/** How long each product line stays on screen before the next one takes over. */
const DWELL_MS = 4800;

/**
 * A short, animated pointer to the six product lines. The preview cycles on
 * its own, a bar on the active row shows the time left, and pointing at (or
 * tabbing to) a row brings that line up. The detail lives on the product pages.
 */
export default function WhatWeBuild({ index = "02" }: { index?: string }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.25 });
  const current = categories[active];
  const total = String(categories.length).padStart(2, "0");
  const hold = { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false), onFocus: () => setHeld(true), onBlur: () => setHeld(false) };

  return (
    <section className="border-t border-white/15 bg-coal py-24 md:py-32">
      <div className="shell">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <SectionLabel index={index}>What we build</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Six lines.", <span key="g" className="gold-text">One stack.</span>]} />
          </div>
          <div className="max-w-md lg:pb-1.5">
            <Reveal className="border-l border-gold/50 pl-5 text-lg leading-relaxed text-bone">Aircraft, the electronics that fly them, the interceptors that defend against them, and the factory and test equipment behind it all.</Reveal>
            <Reveal delay={140} className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4 pl-5">
              <Link href="/products" className="btn btn-gold">
                See all products <Arrow />
              </Link>
              <Link href="/store" className="label flex items-center gap-2 text-gold transition-colors hover:text-gold-hi">
                Visit the store <Arrow />
              </Link>
            </Reveal>
          </div>
        </div>

        <div ref={ref} className="mt-14 grid grid-cols-1 items-start gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          {/* Preview: one rendered still per line, cross-faded */}
          <Reveal className="min-w-0">
            <Link href={`/products/${current.slug}`} className="dark-zone bracket group relative block aspect-[5/4] overflow-hidden border border-white/15 bg-black" aria-label={`${current.name}: ${current.tagline}`} {...hold}>
              {categories.map((c, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c.slug}
                  src={`/images/lines/${c.slug}.webp`}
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
                <span className="display text-3xl tabular-nums text-bone md:text-5xl">
                  {current.index}
                  <span className="text-base text-white/50 md:text-xl"> / {total}</span>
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
                    className={`group relative flex items-center gap-5 border-b border-white/15 py-5 pl-5 pr-3 transition-colors duration-500 ${on ? "bg-gold/[0.09]" : ""}`}
                  >
                    <span className={`absolute left-0 top-0 h-full w-[3px] origin-top bg-gold transition-transform duration-500 ease-[var(--ease-out-expo)] ${on ? "scale-y-100" : "scale-y-0"}`} />
                    <span className={`display w-11 shrink-0 text-2xl transition-colors duration-500 ${on ? "text-gold" : "text-white/35"}`}>{c.index}</span>
                    <span className="min-w-0 flex-1">
                      <span className="display block text-xl text-bone md:text-2xl">{c.name}</span>
                      <span className="mt-1 block text-bone/90">{c.tagline}</span>
                    </span>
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
