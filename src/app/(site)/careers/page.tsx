import type { Metadata } from "next";
import { list } from "@/server/store";
import PageHero from "@/components/PageHero";
import { ApplicationForm } from "@/components/forms";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Careers",
  description: "Open positions at Golden Pearl Defense Systems.",
};

const REASONS = [
  { title: "See it fly", text: "The board you design this month is in the air next month. The loop from idea to flight test is short." },
  { title: "Own the whole problem", text: "Electronics, airframes, software and production sit in one room. You work on systems, not tickets." },
  { title: "Work that matters", text: "What we build protects people. That is the reason the company exists." },
];

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export default async function CareersPage() {
  const jobs = (await list("jobs")).filter((j) => j.open);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Careers" }]}
        label="Careers"
        lines={["Build what", <span key="g" className="gold-text">protects.</span>]}
        intro="We are a small engineering team in Indore building aircraft, interceptors and the electronics inside them. If you want your work to fly, read on."
      >
        <a href="#apply" className="btn btn-gold">
          {jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "position" : "positions"}` : "Apply now"} <Arrow />
        </a>
      </PageHero>

      <section className="bg-ink py-24 md:py-32">
        <div className="shell">
          <SectionLabel index="01">Why join</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Three reasons", <span key="g" className="gold-text">engineers stay.</span>]} />
          <div className="mt-14 grid grid-cols-1 gap-px bg-white/14 md:grid-cols-3">
            {REASONS.map((r, i) => (
              <Reveal key={r.title} delay={i * 110} className="bracket group relative overflow-hidden bg-ink p-8 md:p-10">
                <div className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-gold/[0.1] to-transparent transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                <div className="relative">
                  <span className="label text-gold">0{i + 1}</span>
                  <h3 className="display mt-10 text-2xl">{r.title}</h3>
                  <p className="mt-4 leading-relaxed text-bone/95">{r.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="openings" className="grid-bg relative scroll-mt-20 border-t border-white/15 bg-coal py-24 md:py-32">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-coal)_80%)]" />
        <div className="shell relative">
          <SectionLabel index="02">Open positions</SectionLabel>
          <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <MaskedHeading className="display text-[clamp(2rem,4.6vw,4rem)]" lines={jobs.length ? ["Now", <span key="g" className="gold-text">hiring.</span>] : ["Nothing listed", <span key="g" className="gold-text">right now.</span>]} />
            <Reveal className="label flex items-center gap-2 text-gold">
              <span className="dot" /> {jobs.length ? `${jobs.length} open` : "Open applications welcome"}
            </Reveal>
          </div>

          {jobs.length > 0 ? (
            <ul className="mt-14 border-t border-white/15">
              {jobs.map((j, i) => (
                <Reveal as="li" key={j.id} delay={i * 80} className="group border-b border-white/15 transition-colors duration-500 hover:bg-gold/[0.05]">
                  <a href="#apply" className="grid grid-cols-1 gap-4 py-8 md:grid-cols-[1.2fr_1.5fr_auto] md:items-center md:gap-8 md:px-4">
                    <div>
                      <p className="label text-gold">{[j.team, j.type].filter(Boolean).join(" · ")}</p>
                      <h3 className="display mt-3 text-2xl md:text-3xl">{j.title}</h3>
                    </div>
                    <div>
                      <p className="leading-relaxed text-bone/95">{j.summary}</p>
                      <p className="label mt-3 text-ash">{[j.location, j.posted && `Posted ${formatDate(j.posted)}`].filter(Boolean).join(" · ")}</p>
                    </div>
                    <span className="btn btn-ghost">
                      Apply <Arrow />
                    </span>
                  </a>
                </Reveal>
              ))}
            </ul>
          ) : (
            <Reveal className="mt-10 max-w-2xl text-lg leading-relaxed text-bone/95">
              We have no open positions listed today, and new roles are posted here first. If you work in embedded electronics, flight software, airframe design or manufacturing, apply below anyway: we keep every application on file.
            </Reveal>
          )}
        </div>
      </section>

      <section id="apply" className="scroll-mt-20 border-t border-white/15 bg-ink py-24 md:py-32">
        <div className="shell grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <SectionLabel index="03">Apply</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Tell us", <span key="g" className="gold-text">about you.</span>]} />
            <Reveal className="mt-7 max-w-md text-bone/95">Your application goes straight to our team and to our WhatsApp, so a person reads it, not a filter.</Reveal>
          </div>
          <Reveal delay={120} className="min-w-0">
            <div className="bracket border border-white/15 bg-panel/80 p-7 md:p-10">
              <ApplicationForm roles={jobs.map((j) => j.title)} />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
