"use client";

import { type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSettings } from "./SiteContext";
import { Arrow, MaskedHeading, Reveal, Scramble } from "./ui";

const BackdropScene = dynamic(() => import("@/three/BackdropScene"), { ssr: false });

/** Header for inner pages: breadcrumb, masked headline and intro over a live radar backdrop. */
export default function PageHero({
  crumbs,
  label,
  lines,
  intro,
  children,
}: {
  crumbs: { label: string; href?: string }[];
  label: string;
  lines: ReactNode[];
  intro: string;
  /** Optional extra content under the intro, e.g. buttons or key figures. */
  children?: ReactNode;
}) {
  return (
    <section className="dark-zone relative overflow-hidden bg-ink pt-[72px]">
      <div className="absolute inset-0">
        <BackdropScene />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(7,7,8,0.9)_0%,rgba(7,7,8,0.55)_50%,rgba(7,7,8,0.15)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

      <div className="shell relative flex min-h-[62svh] flex-col justify-end pb-16 pt-16 md:min-h-[68svh] md:pb-24">
        <Reveal>
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2 text-ash">
            <Link href="/" className="transition-colors hover:text-gold">
              Home
            </Link>
            {crumbs.map((c) => (
              <span key={c.label} className="flex items-center gap-2">
                <span className="text-gold/60">/</span>
                {c.href ? (
                  <Link href={c.href} className="transition-colors hover:text-gold">
                    {c.label}
                  </Link>
                ) : (
                  <span className="text-bone/95">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        </Reveal>

        <div className="label mt-10 flex items-center gap-3 text-gold">
          <span className="dot" />
          <Scramble text={`// ${label}`} />
        </div>

        <MaskedHeading as="h1" className="display mt-6 text-[clamp(2.3rem,6.4vw,5.75rem)]" lines={lines} />
        <Reveal delay={220} className="mt-7 max-w-2xl text-lg leading-relaxed text-bone/95">
          {intro}
        </Reveal>
        {children && (
          <Reveal delay={320} className="mt-9">
            {children}
          </Reveal>
        )}
      </div>
    </section>
  );
}

/** Closing call-to-action band shared by inner pages. */
export function CtaBand({ kicker, title, text, href = "/contact", cta = "Request Briefing" }: { kicker: string; title: ReactNode; text: string; href?: string; cta?: string }) {
  const s = useSettings();
  const reach = [
    { k: "Call", v: s.phoneDisplay, href: `tel:+91${s.phone}` },
    { k: "Write", v: s.email, href: `mailto:${s.email}` },
    { k: "Visit", v: s.address, href: "/contact" },
  ].filter((r) => r.v);

  return (
    // Dark in both themes, so the page closes on one continuous band into the footer.
    <section className="dark-zone relative overflow-hidden border-t border-white/15 bg-ink py-16 md:py-24">
      <div className="shell">
        <div className="bracket relative overflow-hidden border border-gold/30 bg-coal">
          <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(90deg,transparent_20%,black_100%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_45%,rgba(212,164,55,0.16),transparent_60%)]" />

          {/* Radar: rings, a turning sweep and a few contacts */}
          <div className="pointer-events-none absolute -right-24 top-1/2 h-[30rem] w-[30rem] -translate-y-1/2 opacity-45 md:-right-10 md:h-[36rem] md:w-[36rem] lg:right-[4%] lg:opacity-100" aria-hidden="true">
            {[100, 72, 44, 16].map((d) => (
              <span key={d} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/25" style={{ width: `${d}%`, height: `${d}%` }} />
            ))}
            <span className="absolute inset-x-0 top-1/2 h-px bg-gold/20" />
            <span className="absolute inset-y-0 left-1/2 w-px bg-gold/20" />
            <span className="absolute inset-0 rounded-full [animation:spin_7s_linear_infinite] [background:conic-gradient(from_0deg,transparent_0deg,transparent_285deg,rgba(212,164,55,0.42)_360deg)]" />
            <span className="dot absolute left-[63%] top-[30%]" />
            <span className="dot absolute left-[31%] top-[58%] [animation-delay:0.6s]" />
            <span className="dot absolute left-[70%] top-[68%] [animation-delay:1.1s]" />
            <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-hi" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-coal)_0%,var(--color-coal)_38%,transparent_78%)] max-lg:bg-[linear-gradient(90deg,var(--color-coal)_0%,rgba(15,16,20,0.82)_100%)]" />

          <div className="relative px-6 py-14 md:px-12 md:py-20 lg:px-16">
            <p className="label flex items-center gap-3 text-gold">
              <span className="dot" /> {`// ${kicker}`}
            </p>
            <MaskedHeading className="display mt-7 max-w-4xl text-[clamp(2.2rem,5.4vw,4.75rem)]" lines={[title]} />
            <Reveal className="mt-7 max-w-xl text-lg leading-relaxed text-bone">{text}</Reveal>
            <Reveal delay={150} className="mt-10 flex flex-wrap gap-3">
              <Link href={href} className="btn btn-gold">
                {cta} <Arrow />
              </Link>
              {s.phone && (
                <a href={`tel:+91${s.phone}`} className="btn btn-ghost">
                  Call {s.phoneDisplay} <Arrow />
                </a>
              )}
            </Reveal>
          </div>

          {/* Three ways to reach the team */}
          <div className="relative grid grid-cols-1 border-t border-gold/25 bg-ink/70 backdrop-blur-sm sm:grid-cols-[1fr_1.45fr_1fr]">
            {reach.map((r, i) => (
              <Link key={r.k} href={r.href} className={`group flex min-w-0 items-center justify-between gap-4 px-6 py-5 transition-colors duration-500 hover:bg-gold/[0.08] md:px-12 lg:px-10 ${i > 0 ? "border-t border-white/12 sm:border-l sm:border-t-0" : ""}`}>
                <span className="min-w-0">
                  <span className="label block text-gold">{r.k}</span>
                  <span className="mt-1.5 block font-semibold leading-snug text-bone [overflow-wrap:anywhere]">{r.v}</span>
                </span>
                <Arrow className="h-3 w-5 shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-1.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
