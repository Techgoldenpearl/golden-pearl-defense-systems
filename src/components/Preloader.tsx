"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { markHold, markReady, prefersReducedMotion, scenesDrawn } from "@/lib/ready";

const LINES = ["Sensors online", "Fire control linked", "Effectors standing by", "System ready"];

const RING = 104; // radius of the progress ring, in SVG units
const TURN = 2 * Math.PI * RING;
const ORBIT = 116;
/** The two orbiting points: the tilt and flattening of each track, seconds per turn, and which way round. */
const ORBITS = [
  { id: "pre-tail-a", tilt: -24, flat: 0.36, turn: 2.6, dir: 1 },
  { id: "pre-tail-b", tilt: 34, flat: 0.42, turn: 3.4, dir: -1 },
] as const;
/** The tail of an orbiting point: seventy degrees of arc behind it. */
const tail = (dir: 1 | -1) => `M ${ORBIT} 0 A ${ORBIT} ${ORBIT} 0 0 ${dir === 1 ? 0 : 1} ${(ORBIT * Math.cos((70 * Math.PI) / 180)).toFixed(1)} ${(-dir * ORBIT * Math.sin((70 * Math.PI) / 180)).toFixed(1)}`;

/**
 * The intro: the mark in the middle of a dark screen, two tracks circling it, a ring that closes as the page
 * loads and a counter under it. When it reaches 100 the screen opens from the centre like an iris.
 * The counter runs on a clock up to 86 and waits there for the page to finish loading, so it never lies for long.
 *
 * That wait is also when the first screen's 3D scene is built (see lib/ready). Building it stops the page for a
 * moment, so everything that moves during the wait, the bezel and the two orbiting points, is a plain element turned
 * by a CSS animation: the browser keeps those going on its own while the page is busy. Animated inside the SVG they
 * froze with it.
 */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const emblem = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      markReady();
      setDone(true);
      return;
    }

    const loaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
      window.setTimeout(resolve, 3500); // never wait on a slow image for ever
    });

    const state = { v: 0 };
    const show = () => {
      setPct(Math.round(state.v));
      if (ring.current) ring.current.style.strokeDashoffset = String(TURN * (1 - state.v / 100));
    };
    const tl = gsap.timeline({
      onComplete: () => {
        markReady();
        setDone(true);
      },
    });

    // The mark fades in with CSS (see .preloader-mark), so it is already moving before this script has loaded.
    tl.to(state, { v: 86, duration: 1.5, ease: "power2.inOut", onUpdate: show }, 0.1)
      .addPause(">", () => {
        markHold();
        Promise.all([loaded, scenesDrawn(3500)]).then(() => tl.play());
      })
      .to(state, { v: 100, duration: 0.5, ease: "power2.out", onUpdate: show })
      // Locked: the mark kicks once, the words leave, and the screen opens from the centre.
      .to(emblem.current, { scale: 1.07, duration: 0.18, ease: "power2.out" })
      .to(emblem.current, { scale: 1, duration: 0.3, ease: "power2.inOut" })
      .to("[data-pre-fade]", { opacity: 0, y: -12, duration: 0.35, ease: "power2.in", stagger: 0.04 }, "<")
      .addLabel("open", "+=0.05")
      .to(emblem.current, { scale: 1.5, opacity: 0, duration: 0.7, ease: "power2.in" }, "open")
      .to(root.current, { "--iris": 78, duration: 1.15, ease: "expo.inOut" }, "open")
      // Let the page start its entrance while the iris is still opening.
      .call(markReady, [], "open+=0.35");

    return () => {
      tl.kill();
    };
  }, []);

  if (done) return null;

  const line = LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))];
  // The hole in the screen: nothing until the iris starts, then a circle growing from the centre.
  const hole = "calc(var(--iris) * 1vmax)";

  return (
    <div
      ref={root}
      className="preloader dark-zone"
      aria-hidden="true"
      style={
        {
          "--iris": -1,
          maskImage: `radial-gradient(circle at 50% 50%, transparent ${hole}, #000 calc(${hole} + 1px))`,
          WebkitMaskImage: `radial-gradient(circle at 50% 50%, transparent ${hole}, #000 calc(${hole} + 1px))`,
        } as CSSProperties
      }
    >
      <div className="grid-bg absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />
      {/* The bright edge of the iris */}
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 50%, transparent ${hole}, var(--color-gold) calc(${hole} + 1px), var(--color-gold) calc(${hole} + 3px), transparent calc(${hole} + 4px))` }}
      />

      {/* The mark, dead centre, so the iris opens out of it */}
      <div className="absolute inset-0 grid place-items-center">
        <div ref={emblem} className="relative aspect-square w-[min(64vw,17rem)]">
          <div className="preloader-mark absolute inset-0">
          {/* Bezel: a slow ring of ticks */}
          <svg viewBox="0 0 240 240" className="absolute inset-0 h-full w-full overflow-visible will-change-transform" fill="none" style={{ animation: "spin 48s linear infinite" }}>
            {Array.from({ length: 60 }, (_, i) => (
              <line key={i} x1="120" y1={i % 5 ? 9.5 : 6} x2="120" y2="13" stroke="var(--color-gold)" strokeOpacity={i % 5 ? 0.4 : 0.85} strokeWidth="1" transform={`rotate(${i * 6} 120 120)`} />
            ))}
          </svg>

          <svg viewBox="0 0 240 240" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
            {/* The ring that closes as the page loads */}
            <circle cx="120" cy="120" r={RING} stroke="var(--color-white)" strokeOpacity="0.14" strokeWidth="1" />
            <circle ref={ring} cx="120" cy="120" r={RING} stroke="var(--color-gold)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray={TURN} strokeDashoffset={TURN} transform="rotate(-90 120 120)" />

            {/* The two tracks the points run on */}
            <circle r={ORBIT} transform="translate(120 120) rotate(-24) scale(1 0.36)" stroke="var(--color-gold)" strokeOpacity="0.22" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <circle r={ORBIT} transform="translate(120 120) rotate(34) scale(1 0.42)" stroke="var(--color-gold)" strokeOpacity="0.22" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>

          {/* A point and its tail on each track, one each way. Each is its own element so that the browser can keep
              it turning without the page: the outer one tilts and flattens the circle, the inner one spins. */}
          {ORBITS.map((o) => (
            <div key={o.id} className="absolute inset-0" style={{ transform: `rotate(${o.tilt}deg) scaleY(${o.flat})` }}>
              <svg viewBox="-120 -120 240 240" className="absolute inset-0 h-full w-full overflow-visible will-change-transform" fill="none" style={{ animation: `spin ${o.turn}s linear infinite ${o.dir === 1 ? "" : "reverse"}` }}>
                <defs>
                  <linearGradient id={o.id} gradientUnits="userSpaceOnUse" x1={ORBIT} y1="0" x2="40" y2={-o.dir * 109}>
                    <stop offset="0" stopColor="var(--color-gold-hi)" />
                    <stop offset="1" stopColor="var(--color-gold)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {/* Drawn a little heavier than it reads: the flattening thins the stroke where the track runs level */}
                <path d={tail(o.dir)} stroke={`url(#${o.id})`} strokeWidth="2.1" strokeLinecap="round" />
                <circle cx={ORBIT} r="4" fill="var(--color-gold-hi)" />
              </svg>
            </div>
          ))}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="" width={108} height={125} className="absolute left-1/2 top-1/2 h-[42%] w-auto -translate-x-1/2 -translate-y-1/2" />
          </div>
        </div>
      </div>

      {/* The counter, under the mark */}
      <div className="absolute inset-x-0 top-[calc(50%+min(38vw,10.25rem))] flex flex-col items-center gap-3" data-pre-fade>
        <span className="display text-4xl tabular-nums text-bone md:text-5xl">
          {String(pct).padStart(3, "0")}
          <span className="text-gold">%</span>
        </span>
        <span className="label text-ash">{line}</span>
      </div>
    </div>
  );
}
