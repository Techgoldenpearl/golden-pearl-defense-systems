"use client";

import { type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import SceneSlot from "./SceneSlot";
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
  intro?: string;
  /** Optional extra content under the intro, e.g. buttons or key figures. */
  children?: ReactNode;
}) {
  return (
    <section className="dark-zone relative overflow-hidden bg-ink pt-[72px]">
      <div className="absolute inset-0">
        <SceneSlot name="backdrop" lead warm={() => import("@/three/BackdropScene")}>
          <BackdropScene />
        </SceneSlot>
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

        <MaskedHeading as="h1" className="display mt-6 text-[clamp(min(2.3rem,9vw),6.4vw,5.75rem)]" lines={lines} />
        {intro && (
          <Reveal delay={220} className="mt-7 max-w-2xl text-lg leading-relaxed text-bone/95">
            {intro}
          </Reveal>
        )}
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
/** The closing band. Without a `title`, the kicker itself becomes the headline, in gold. */
export function CtaBand({ kicker, title, text, href = "/contact", cta = "Request Briefing" }: { kicker: string; title?: ReactNode; text: string; href?: string; cta?: string }) {
  const s = useSettings();
  const icon = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
  const reach = [
    {
      k: "Call",
      v: s.phoneDisplay,
      note: "Direct to the team",
      href: `tel:+91${s.phone}`,
      icon: (
        <svg {...icon}>
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
        </svg>
      ),
    },
    {
      k: "Write",
      v: s.email,
      note: "Briefings, partnerships, procurement",
      href: `mailto:${s.email}`,
      icon: (
        <svg {...icon}>
          <rect x="3" y="5" width="18" height="14" rx="1" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      ),
    },
    {
      k: "Visit",
      v: s.address,
      note: "Head office and works",
      href: "/contact",
      icon: (
        <svg {...icon}>
          <path d="M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
      ),
    },
  ].filter((r) => r.v);

  return (
    // Dark in both themes, so the page closes on one continuous band into the footer.
    <section className="relative overflow-hidden border-t border-white/15 bg-ink py-16 md:py-24">
      <div className="shell">
        <div className="bracket relative overflow-hidden border border-gold/30 bg-coal">
          <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(90deg,transparent_20%,black_100%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_45%,rgba(var(--gold-rgb),0.16),transparent_60%)]" />

          {/* Radar: rings, a turning sweep and a few contacts */}
          <div className="pointer-events-none absolute -right-24 top-1/2 h-[30rem] w-[30rem] -translate-y-1/2 opacity-45 md:-right-10 md:h-[36rem] md:w-[36rem] lg:right-[4%] lg:opacity-100" aria-hidden="true">
            {[100, 72, 44, 16].map((d) => (
              <span key={d} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/25" style={{ width: `${d}%`, height: `${d}%` }} />
            ))}
            <span className="absolute inset-x-0 top-1/2 h-px bg-gold/20" />
            <span className="absolute inset-y-0 left-1/2 w-px bg-gold/20" />
            <span className="absolute inset-0 rounded-full [animation:spin_7s_linear_infinite] [background:conic-gradient(from_0deg,transparent_0deg,transparent_285deg,rgba(var(--gold-rgb),0.42)_360deg)]" />
            {/* Contacts, each with a ring that widens as the sweep finds it */}
            {[
              ["63%", "30%", "0s"],
              ["31%", "58%", "0.6s"],
              ["70%", "68%", "1.1s"],
            ].map(([x, y, d]) => (
              <span key={x + y} className="absolute" style={{ left: x, top: y }}>
                <span className="dot absolute -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: d }} />
                <span className="absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/50 [animation:ping-ring_2.4s_ease-out_infinite]" style={{ animationDelay: d }} />
              </span>
            ))}
            <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-hi" />
            <span className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/60 [animation:ping-ring_3s_ease-out_infinite]" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-coal)_0%,var(--color-coal)_38%,transparent_78%)] max-lg:bg-[linear-gradient(90deg,var(--color-coal)_0%,rgba(var(--coal-rgb),0.82)_100%)]" />

          <div className="relative px-6 py-14 md:px-12 md:py-20 lg:px-16">
            {title ? (
              <>
                <p className="label flex items-center gap-3 text-gold">
                  <span className="dot" /> {`// ${kicker}`}
                </p>
                <MaskedHeading className="display mt-7 max-w-4xl text-[clamp(2.2rem,5.4vw,4.75rem)]" lines={[title]} />
              </>
            ) : (
              <MaskedHeading className="display max-w-4xl text-[clamp(2.4rem,6vw,5.5rem)]" lines={[<span key="k" className="gold-text">{kicker}</span>]} />
            )}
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
              <Link key={r.k} href={r.href} className={`group relative flex min-w-0 items-center gap-5 px-6 py-6 transition-colors duration-500 hover:bg-gold/[0.08] md:px-10 lg:px-9 ${i > 0 ? "border-t border-white/12 sm:border-l sm:border-t-0" : ""}`}>
                <span className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
                <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-gold/40 text-gold transition-colors duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink">{r.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="label block text-gold">{r.k}</span>
                  <span className="mt-1.5 block font-semibold leading-snug text-bone [overflow-wrap:anywhere]">{r.v}</span>
                  <span className="mt-1 block text-sm text-ash">{r.note}</span>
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
