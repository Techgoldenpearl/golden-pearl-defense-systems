"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import Link from "next/link";
import { useInView } from "@/lib/useInView";
import { Arrow } from "../ui";

export type Slide = { id: string; title: string; subtitle: string; cta: string; image: string; href: string; tag: string };

/** How long each banner stays up before the next one slides in. */
const DWELL_MS = 6500;

const Chevron = ({ flip = false }: { flip?: boolean }) => (
  <svg viewBox="0 0 12 22" className={`h-5 w-3 ${flip ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M10.5 1 1.5 11l9 10" />
  </svg>
);

/**
 * The banners at the top of the store, one per category. The whole banner,
 * product included, is a link to that category's products, and the button
 * under the product says so in words. They advance on their own (the gold line
 * along the bottom shows the time left) and pause while the pointer or the
 * keyboard focus is on them; arrows, the list, swipes and arrow keys move by hand.
 */
export default function BannerCarousel({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.3 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const n = slides.length;
  const at = Math.min(active, n - 1);
  const go = (i: number) => setActive(((i % n) + n) % n);
  const many = n > 1;
  const pad = (i: number) => String(i).padStart(2, "0");

  const stage = {
    onPointerEnter: () => setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
    onKeyDown: (e: KeyboardEvent) => {
      if (!many) return;
      if (e.key === "ArrowRight") go(at + 1);
      if (e.key === "ArrowLeft") go(at - 1);
    },
    onPointerDown: (e: PointerEvent) => {
      drag.current = { x: e.clientX, y: e.clientY };
      swiped.current = false;
    },
    onPointerUp: (e: PointerEvent) => {
      const from = drag.current;
      drag.current = null;
      if (!from || !many) return;
      const dx = e.clientX - from.x;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - from.y) * 1.5) {
        swiped.current = true;
        go(at + (dx < 0 ? 1 : -1));
      }
    },
    // A swipe must not also count as a click on the banner underneath.
    onClickCapture: (e: MouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  if (n === 0) return null;
  const arrow = "absolute z-[4] flex h-11 w-11 items-center justify-center border border-white/25 bg-black/45 text-bone backdrop-blur-sm transition-colors duration-300 hover:border-gold hover:bg-gold hover:text-black max-md:bottom-5 md:top-1/2 md:h-14 md:w-14 md:-translate-y-1/2";

  return (
    <section ref={ref} className="dark-zone relative bg-ink pt-[72px]" aria-roledescription="carousel" aria-label="Shop by category">
      <h1 className="sr-only">Golden Pearl Store</h1>
      <div className="relative h-[620px] touch-pan-y md:h-[clamp(540px,41.7vw,860px)] select-none overflow-hidden bg-black" {...stage}>
        {slides.map((s, i) => {
          const on = i === at;
          return (
            <Link
              key={s.id}
              href={s.href}
              draggable={false}
              tabIndex={on ? 0 : -1}
              aria-hidden={!on}
              aria-label={[s.title, s.subtitle].filter(Boolean).join(". ")}
              className={`group absolute inset-0 block transition-opacity duration-[1100ms] ease-[var(--ease-out-expo)] ${on ? "z-[1] opacity-100" : "pointer-events-none opacity-0"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {/* Phones keep the picture in the lower part of the frame, so the headline has clear room above the product. */}
              <img
                src={s.image}
                alt=""
                draggable={false}
                fetchPriority={i === 0 ? "high" : "auto"}
                className={`absolute inset-x-0 bottom-14 h-[78%] w-full object-cover max-md:[mask-image:linear-gradient(180deg,transparent_0%,black_22%,black_86%,transparent_100%)] md:inset-0 md:h-full ${on ? "banner-zoom" : ""}`}
              />
              {/* Darkens the top for the headline and the bottom for the controls */}
              <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.8)_0%,rgba(0,0,0,0.3)_30%,transparent_46%,transparent_76%,rgba(7,7,8,0.88)_100%)]" />

              <span className={`absolute inset-x-0 top-0 flex flex-col items-center px-5 pt-9 text-center md:pt-[clamp(2rem,3vw,3.75rem)] ${on ? "rise-in" : "opacity-0"}`}>
                <span className="display block max-w-5xl text-[clamp(1.75rem,3.9vw,4.25rem)] leading-[1.02] text-bone [text-shadow:0_2px_30px_rgba(0,0,0,0.85)]">{s.title}</span>
                {s.subtitle && <span className="mt-3 block max-w-2xl text-[clamp(1rem,1.5vw,1.6rem)] font-semibold text-bone [text-shadow:0_1px_18px_rgba(0,0,0,0.9)]">{s.subtitle}</span>}
              </span>
            </Link>
          );
        })}

        {/* A scan passes over the frame each time the banner changes */}
        <span key={`scan-${at}`} className="scan-pass pointer-events-none absolute inset-0 z-[2]" />

        {/* Under the product: the way into the category, in words */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[4.75rem] z-[4] flex justify-center px-5 md:bottom-4 lg:bottom-5">
          <Link key={`cta-${at}`} href={slides[at].href} draggable={false} className="btn btn-gold rise-in pointer-events-auto">
            {slides[at].cta} <Arrow />
          </Link>
        </div>

        {many && (
          <>
            <button type="button" className={`${arrow} left-4 md:left-6`} onClick={() => go(at - 1)} aria-label="Previous banner">
              <Chevron />
            </button>
            <button type="button" className={`${arrow} right-4 md:right-6`} onClick={() => go(at + 1)} aria-label="Next banner">
              <Chevron flip />
            </button>

            <div className="shell pointer-events-none absolute inset-x-0 bottom-6 z-[4] flex items-end justify-center lg:bottom-8 lg:justify-between">
              {/* Every banner by name; the lit one is on screen */}
              <ol className="pointer-events-auto hidden lg:block">
                {slides.map((s, i) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={i === at ? "true" : undefined}
                      className={`label flex items-center gap-3 py-[0.3rem] transition-colors duration-300 ${i === at ? "text-bone" : "text-white/45 hover:text-gold"}`}
                    >
                      <span className={`h-4 w-[2px] bg-gold transition-transform duration-500 ease-[var(--ease-out-expo)] ${i === at ? "scale-y-100" : "scale-y-0"}`} />
                      {s.tag || s.title}
                    </button>
                  </li>
                ))}
              </ol>

              {/* Phones: one short bar per banner */}
              <div className="pointer-events-auto flex h-11 items-center gap-1 lg:hidden">
                {slides.map((s, i) => (
                  <button key={s.id} type="button" onClick={() => go(i)} aria-label={`Banner ${i + 1}: ${s.tag || s.title}`} aria-current={i === at ? "true" : undefined} className="flex h-8 items-center px-1">
                    <span className={`block h-[3px] transition-[width,background-color] duration-500 ${i === at ? "w-8 bg-gold" : "w-4 bg-white/40"}`} />
                  </button>
                ))}
              </div>

              <p className="display hidden text-4xl tabular-nums text-bone lg:block" aria-hidden="true">
                {pad(at + 1)}
                <span className="text-lg text-white/50"> / {pad(n)}</span>
              </p>
            </div>

            <span
              key={`dwell-${at}`}
              className="dwell-bar absolute inset-x-0 bottom-0 z-[4] h-[3px] origin-left bg-gold"
              style={{ animationDuration: `${DWELL_MS}ms`, animationPlayState: held || !inView ? "paused" : "running" }}
              onAnimationEnd={() => go(at + 1)}
            />
          </>
        )}
      </div>
    </section>
  );
}
