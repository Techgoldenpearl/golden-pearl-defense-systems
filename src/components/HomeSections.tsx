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
              <MaskedHeading className="gold-text mt-8 font-[family-name:var(--font-tiro)] text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[1.25] tracking-[0.01em]" lines={[<span key="m" lang="sa">{settings.visionTitle}</span>]} />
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

/** Where the company was incubated: one card per institution (photo, logo plate, short description), full detail on /incubation. */
export function IncubatedStrip({ orgs, index = "04" }: { orgs: Org[]; index?: string }) {
  if (!orgs.length) return null;
  const cities = [...new Set(orgs.map((o) => o.city).filter(Boolean))];
  return (
    <section className="relative overflow-hidden border-t border-white/15 bg-coal py-24 md:py-32">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_0%,black_5%,transparent_65%)]" />
      <div className="shell relative">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div>
            <SectionLabel index={index}>Incubated at</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Grown in", <span key="g" className="gold-text">Indore.</span>]} />
          </div>
          <div className="max-w-md lg:pb-1.5">
            <Reveal className="border-l border-gold/50 pl-5 text-lg leading-relaxed text-bone">
              Golden Pearl Defense Systems is incubated at {orgs.length === 2 ? "two" : orgs.length} of the city&apos;s institutions.
            </Reveal>
            <Reveal delay={140} className="pl-5">
              <Link href="/incubation" className="label mt-5 inline-flex items-center gap-2 text-gold hover:text-gold-hi">
                About our incubators <Arrow />
              </Link>
            </Reveal>
          </div>
        </div>

        <div className={`mt-14 grid grid-cols-1 gap-6 lg:gap-8 ${orgs.length > 1 ? "md:grid-cols-2" : "max-w-3xl"}`}>
          {orgs.map((o, i) => (
            <Reveal key={o.id} delay={i * 130} className="flex min-w-0">
              <Link
                href="/incubation"
                className="bracket group relative flex w-full flex-col bg-ink ring-1 ring-white/14 transition-[box-shadow,transform] duration-500 ease-[var(--ease-out-expo)] hover:-translate-y-1 hover:ring-gold/60"
              >
                {/* Photo: shown clean, only its lower edge fades into the panel */}
                <span className="dark-zone relative block aspect-[16/10] overflow-hidden bg-black sm:aspect-[16/9]">
                  {o.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={o.image} alt={`${o.name} campus`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />
                  ) : (
                    <span className="grid-bg absolute inset-0 bg-panel" />
                  )}
                  <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.42)_0%,rgba(0,0,0,0)_26%,rgba(0,0,0,0)_62%,rgba(0,0,0,0.55)_100%)]" />
                  <span className="absolute inset-x-5 top-5 flex items-start justify-between md:inset-x-7 md:top-7">
                    <span className="label flex items-center gap-2 border border-white/20 bg-black/55 px-3 py-2 !text-[0.7rem] text-bone backdrop-blur-sm">
                      <span className="dot" /> {[o.kind || "Incubator", o.city].filter(Boolean).join(" · ")}
                    </span>
                    <span className="display text-3xl text-white/85 [text-shadow:0_2px_18px_rgba(0,0,0,0.7)] md:text-4xl">{String(i + 1).padStart(2, "0")}</span>
                  </span>
                  <span className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
                </span>

                {/* Panel: the logo plate sits on the seam between photo and text */}
                <span className="relative flex flex-1 flex-col px-5 pb-6 pt-11 md:px-8 md:pb-8 md:pt-14">
                  <span className="absolute -top-7 left-5 flex h-14 max-w-[min(13rem,calc(100%-2.5rem))] md:-top-9 md:h-[4.5rem] md:max-w-[17rem] items-center rounded-sm bg-[#fff] px-4 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.35)] ring-1 ring-black/10 md:left-8">
                    {o.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={o.logo} alt={`${o.name} logo`} className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="display text-xl text-black">{o.short || o.name}</span>
                    )}
                  </span>
                  <span className="display block text-xl leading-[1.08] transition-colors duration-300 group-hover:text-gold md:text-[1.6rem]">{o.name}</span>
                  {o.about && <span className="mt-4 line-clamp-3 leading-relaxed text-bone/90">{o.about}</span>}
                  <span className="mt-auto flex items-center justify-between gap-4 pt-7">
                    <span className="label flex-1 border-t border-white/14 pt-5 text-ash">{[o.short, o.city].filter(Boolean).join(" · ")}</span>
                    <span className="label inline-flex items-center gap-2 border-t border-gold/60 pt-5 text-gold transition-colors group-hover:text-gold-hi">
                      Read more <Arrow className="transition-transform duration-500 group-hover:translate-x-1.5" />
                    </span>
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        {cities.length > 0 && (
          <Reveal className="label mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-ash">
            <span className="h-px w-10 bg-gold/60" />
            {orgs.length} {orgs.length === 1 ? "incubator" : "incubators"}
            <span className="text-gold/70">/</span>
            {cities.join(", ")}, India
          </Reveal>
        )}
      </div>
    </section>
  );
}
