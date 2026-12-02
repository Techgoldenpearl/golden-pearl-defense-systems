import Link from "next/link";
import type { Org, Settings, TeamMember } from "@/lib/schemas";
import { TeamHierarchy } from "./People";
import VisionVisual from "./VisionVisual";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "./ui";

/**
 * The vision statement, edited from the admin panel. The words sit on the
 * plain page colour, at full contrast, with the picture beside them rather
 * than behind them.
 */
export function Vision({ settings, index = "01" }: { settings: Settings; index?: string }) {
  const devanagari = /[ऀ-ॿ]/.test(settings.visionTitle);
  return (
    <section className="relative overflow-hidden bg-ink py-24 md:py-32">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_78%_38%,black_0%,transparent_62%)]" />

      <div className="shell relative">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div className="min-w-0">
            <SectionLabel index={index}>Our vision</SectionLabel>
            {/* The headline is the motto, राष्ट्ररक्षायै समर्पितम् ("dedicated to the defence of the nation"), set in the Sanskrit face; a Latin headline from the admin panel gets the display face. */}
            {devanagari ? (
              <MaskedHeading tall className="gold-text mt-8 font-[family-name:var(--font-tiro)] text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[1.25] tracking-[0.01em]" lines={[<span key="m" lang="sa">{settings.visionTitle}</span>]} />
            ) : (
              <MaskedHeading className="display mt-8 text-[clamp(2rem,3.9vw,3.75rem)] text-bone" lines={[settings.visionTitle]} />
            )}
            {/* A short statement (the motto's English line) is set as a spaced caption; a longer one as a paragraph */}
            <Reveal delay={160} className="mt-8 flex items-start gap-5 md:mt-9">
              <span aria-hidden="true" className="mt-[0.55em] h-px w-10 shrink-0 bg-gradient-to-r from-gold to-gold/0 md:w-14" />
              {settings.vision.length <= 72 ? (
                <p className="display max-w-xl text-[clamp(1.05rem,1.9vw,1.55rem)] leading-snug tracking-[0.08em] text-bone">{settings.vision}</p>
              ) : (
                <p className="max-w-xl text-xl font-medium leading-relaxed text-bone md:text-[1.4rem]">{settings.vision}</p>
              )}
            </Reveal>
            <Reveal delay={260} className="mt-10 flex flex-wrap gap-3">
              <Link href="/about" className="btn btn-gold">
                About the company <Arrow />
              </Link>
              <Link href="/contact" className="btn btn-ghost">
                Talk to us <Arrow />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={120} className="min-w-0">
            <VisionVisual />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export function TeamPreview({ team, index = "03" }: { team: TeamMember[]; index?: string }) {
  if (!team.length) return null;
  return (
    <section className="border-t border-white/15 bg-ink py-24 md:py-32">
      <div className="shell">
        {/* Centred, because the chart below it is built around a centre line. */}
        <div className="flex flex-col items-center text-center">
          <SectionLabel index={index}>Our team</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(1.9rem,4.2vw,3.6rem)]" lines={["The people", <span key="g" className="gold-text">behind the systems.</span>]} />
        </div>
        <div className="mt-12 md:mt-14">
          <TeamHierarchy team={team} level={3} />
        </div>
        <Reveal className="mt-12 flex justify-center md:mt-14">
          <Link href="/team" className="btn btn-ghost">
            Meet the team <Arrow />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/** Where the company was incubated: each institution's mark and name; the detail lives on /incubation. */
export function IncubatedStrip({ orgs, index = "04" }: { orgs: Org[]; index?: string }) {
  if (!orgs.length) return null;
  return (
    <section className="relative overflow-hidden border-t border-white/15 bg-coal py-20 md:py-28">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_0%,black_5%,transparent_65%)]" />
      <div className="shell relative">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <SectionLabel index={index}>Incubated at</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Grown in", <span key="g" className="gold-text">Indore.</span>]} />
          </div>
          <Reveal delay={120} className="lg:pb-2">
            <Link href="/incubation" className="label inline-flex items-center gap-2 text-gold hover:text-gold-hi">
              About our incubators <Arrow />
            </Link>
          </Reveal>
        </div>

        <div className={`mt-12 grid grid-cols-1 gap-4 md:gap-6 ${orgs.length > 1 ? "sm:grid-cols-2" : "max-w-xl"}`}>
          {orgs.map((o, i) => (
            <Reveal key={o.id} delay={i * 120} className="flex min-w-0">
              <Link href="/incubation" className="bracket group flex w-full items-center gap-5 bg-ink p-5 ring-1 ring-white/14 transition-[box-shadow,transform] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:ring-gold/60 md:gap-7 md:p-6">
                {/* Logos are drawn for white, so they sit on a light plate */}
                <span className="flex h-24 w-[11rem] shrink-0 items-center justify-center rounded-sm bg-[#fff] px-5 py-3 sm:w-[12rem] md:h-28 md:w-[14rem]">
                  {o.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.logo} alt={`${o.name} logo`} className="max-h-full max-w-full object-contain" />
                  ) : (
                    <span className="display text-center text-xl leading-tight text-black">{o.short || o.name}</span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="label block text-gold">{[o.kind || "Incubator", o.city].filter(Boolean).join(" · ")}</span>
                  <span className="display mt-2 block text-xl leading-tight text-bone transition-colors duration-300 group-hover:text-gold md:text-2xl">{o.name}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
