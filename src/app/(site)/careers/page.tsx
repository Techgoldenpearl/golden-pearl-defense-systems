import type { Metadata } from "next";
import { getSettings, list } from "@/server/store";
import PageHero from "@/components/PageHero";
import { ApplicationForm } from "@/components/forms";
import JobText from "@/components/JobText";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Careers",
  description: "Open positions at Golden Pearl Defense Systems.",
};

// Leaves room for an application to reach Google Drive after the applicant has their answer.
export const maxDuration = 60;

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

export default async function CareersPage() {
  const [jobs, { email }] = await Promise.all([list("jobs").then((all) => all.filter((j) => j.open)), getSettings()]);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Careers" }]}
        label="Careers"
        lines={["Build what", <span key="g" className="gold-text">protects</span>]}
      >
        <a href="#apply" className="btn btn-gold">
          {jobs.length ? `${jobs.length} open ${jobs.length === 1 ? "position" : "positions"}` : "Apply now"} <Arrow />
        </a>
      </PageHero>

      <section id="openings" className="grid-bg relative scroll-mt-20 border-t border-white/15 bg-coal py-24 md:py-32">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-coal)_80%)]" />
        <div className="shell relative">
          <SectionLabel index="02">Open positions</SectionLabel>
          <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <MaskedHeading className="display text-[clamp(2rem,4.6vw,4rem)]" lines={jobs.length ? ["Now", <span key="g" className="gold-text">hiring</span>] : ["Nothing listed", <span key="g" className="gold-text">right now</span>]} />
            <Reveal className="label flex items-center gap-2 text-gold">
              <span className="dot" /> {jobs.length ? `${jobs.length} open` : "Open applications welcome"}
            </Reveal>
          </div>

          {jobs.length > 0 ? (
            <ul className="mt-14 border-t border-white/15">
              {jobs.map((j, i) => (
                <Reveal as="li" key={j.id} delay={i * 80} className="group border-b border-white/15 transition-colors duration-500 hover:bg-gold/[0.05]">
                  <a href="#apply" className={`grid grid-cols-1 gap-4 py-8 md:grid-cols-[1.2fr_1.5fr_auto] md:gap-8 md:px-4 ${j.summary.includes("\n") ? "md:items-start" : "md:items-center"}`}>
                    <div>
                      <p className="label text-gold">{[j.team, j.type].filter(Boolean).join(" · ")}</p>
                      <h3 className="display mt-3 text-2xl md:text-3xl">{j.title}</h3>
                    </div>
                    <div>
                      <JobText text={j.summary} />
                      <p className="label mt-5 text-ash">{[j.location, j.posted && `Posted ${formatDate(j.posted)}`].filter(Boolean).join(" · ")}</p>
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
              Don&apos;t see an opening that fits you right now? Fill in the form below anyway and our team will review your application.
            </Reveal>
          )}
        </div>
      </section>

      <section id="apply" className="scroll-mt-20 border-t border-white/15 bg-ink py-24 md:py-32">
        <div className="shell grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div>
            <SectionLabel index="03">Apply</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Tell us", <span key="g" className="gold-text">about you</span>]} />
            <Reveal className="mt-7 max-w-md text-bone/95">
              Your application goes straight to our team through this form, so a person reads it, not a filter.
              {email && (
                <>
                  {" "}
                  You can also email us at{" "}
                  <a href={`mailto:${email}`} className="text-gold transition-colors hover:text-gold-hi [overflow-wrap:anywhere]">
                    {email}
                  </a>
                  .
                </>
              )}
            </Reveal>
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
