import type { Metadata } from "next";
import { list } from "@/server/store";
import PageHero, { CtaBand } from "@/components/PageHero";
import { OrgCard } from "@/components/People";
import { MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Incubation",
  description: "The institutions where Golden Pearl Defense Systems is incubated.",
};

export default async function IncubationPage() {
  const orgs = await list("incubators");
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Incubation" }]}
        label="Incubated at"
        lines={["Grown in", <span key="g" className="gold-text">Indore.</span>]}
        intro="A hardware company needs more than an idea: it needs labs, mentors and room to build. These are the institutions that gave us that."
      />

      <section className="bg-ink py-24 md:py-32">
        <div className="shell">
          <SectionLabel index="01">Our incubators</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Where we", <span key="g" className="gold-text">started.</span>]} />
          {orgs.length > 0 ? (
            <div className="mt-14 grid grid-cols-1 gap-px bg-white/14 lg:grid-cols-2">
              {orgs.map((o, i) => (
                <OrgCard key={o.id} o={o} i={i} detailed />
              ))}
            </div>
          ) : (
            <Reveal className="mt-8 max-w-2xl text-lg text-bone/95">Details of our incubators will be added here.</Reveal>
          )}
        </div>
      </section>

      <CtaBand kicker="Work with us" title={<>See what we <span className="gold-text">built there.</span></>} text="From flight controllers to interceptors, everything on this site began in those labs." href="/products" cta="Our products" />
    </>
  );
}
