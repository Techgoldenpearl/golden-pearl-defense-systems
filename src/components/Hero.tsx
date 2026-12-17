"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { onReady, prefersReducedMotion } from "@/lib/ready";
import SceneSlot from "./SceneSlot";
import { useText } from "./SiteContext";
import { emphasis } from "@/lib/rich";
import { Arrow } from "./ui";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HeroScene = dynamic(() => import("@/three/HeroScene"), { ssr: false });

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const title = useText("home.hero.title");
  const intro = useText("home.hero.intro");
  const cta1 = useText("home.hero.cta1");
  const cta2 = useText("home.hero.cta2");
  const coords = useText("home.hero.coords");
  const place = useText("home.hero.place");
  const headline = title.split("\n").map((l) => l.trim()).filter(Boolean);

  useGSAP(
    () => {
      if (prefersReducedMotion()) {
        gsap.set("[data-hero-line] > span, [data-hero-fade], [data-hero-scene]", { clearProps: "all", opacity: 1, y: 0 });
        return;
      }

      gsap.set("[data-hero-line] > span", { yPercent: 115 });
      gsap.set("[data-hero-fade]", { opacity: 0, y: 24 });
      gsap.set("[data-hero-scene]", { opacity: 0, scale: 1.08 });
      gsap.set("[data-hero-rule]", { scaleX: 0 });

      const intro = gsap
        .timeline({ paused: true, defaults: { ease: "expo.out" } })
        .to("[data-hero-scene]", { opacity: 1, scale: 1, duration: 2.4, ease: "power2.out" }, 0)
        .to("[data-hero-line] > span", { yPercent: 0, duration: 1.5, stagger: 0.12 }, 0.25)
        .to("[data-hero-rule]", { scaleX: 1, duration: 1.4 }, 0.5)
        .to("[data-hero-fade]", { opacity: 1, y: 0, duration: 1.2, stagger: 0.09 }, 0.7);

      const off = onReady(() => intro.play());

      // Scroll: copy drifts up and fades, scene dims behind the next section.
      gsap.to("[data-hero-copy]", {
        yPercent: -18,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: "70% top", scrub: true },
      });
      gsap.to("[data-hero-dim]", {
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "25% top", end: "bottom top", scrub: true },
      });

      return () => off();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="dark-zone relative h-[100svh] min-h-[680px] overflow-hidden bg-ink">
      {/* 3D scene */}
      <div data-hero-scene className="absolute inset-0">
        <SceneSlot name="hero" lead warm={() => import("@/three/HeroScene")}>
          <HeroScene />
        </SceneSlot>
      </div>

      {/* Legibility gradients */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(7,7,8,0.82)_0%,rgba(7,7,8,0.35)_45%,transparent_70%)] max-lg:bg-[linear-gradient(0deg,rgba(7,7,8,0.95)_0%,rgba(7,7,8,0.55)_45%,transparent_70%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
      <div data-hero-dim className="pointer-events-none absolute inset-0 bg-ink opacity-0" />

      {/* Copy */}
      <div data-hero-copy className="shell relative z-10 flex h-full flex-col justify-end pb-24 lg:justify-center lg:pb-0 lg:pt-16">
        <h1 className="display text-[min(9.2vw,3.5rem)] lg:text-[clamp(2.9rem,5.2vw,5.25rem)]">
          {headline.map((line, i) => (
            <span key={i} data-hero-line className="block overflow-hidden pb-[0.06em]">
              {line.startsWith("*") ? <span className="gold-text block">{line.replace(/^\*+\s*/, "")}</span> : <span className="block">{line}</span>}
            </span>
          ))}
        </h1>

        <div data-hero-rule className="mt-8 h-px w-full max-w-xl origin-left bg-gradient-to-r from-gold to-transparent" />

        <p data-hero-fade className="mt-7 max-w-xl text-base leading-relaxed text-bone/95 md:text-lg">
          {emphasis(intro)}
        </p>

        <div data-hero-fade className="mt-9 flex flex-wrap gap-3">
          <Link href="/products" className="btn btn-gold">
            {cta1} <Arrow />
          </Link>
          <Link href="/contact" className="btn btn-ghost">
            {cta2} <Arrow />
          </Link>
        </div>

      </div>

      <div data-hero-fade className="pointer-events-none absolute inset-x-0 bottom-7 z-10">
        <div className="shell flex items-end justify-between">
          <div className="label flex items-center gap-3 text-ash">
            <span className="relative block h-9 w-px overflow-hidden bg-white/15">
              <span className="absolute inset-x-0 top-0 h-3 bg-gold [animation:scan-y_2.2s_ease-in-out_infinite]" />
            </span>
            Scroll
          </div>
          <div className="label hidden text-right text-ash sm:block">
            <p>{coords}</p>
            <p className="mt-1 text-gold/80">{place}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
