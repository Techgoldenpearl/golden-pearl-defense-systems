import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { showIncubation } from "@/data/site";
import { list } from "@/server/store";
import PageHero from "@/components/PageHero";
import { OrgCard } from "@/components/People";
import { Reveal, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Incubation",
  description: "The institutions where Golden Pearl Defense Systems is incubated.",
};

export default async function IncubationPage() {
  // Off the site for now; see showIncubation. next.config.ts already sends /incubation to About; this is the fallback.
  if (!showIncubation) redirect("/about");
  const orgs = await list("incubators");
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Incubation" }]}
        label="Incubated at"
        lines={["Grown in", <span key="g" className="gold-text">Indore.</span>]}
        intro="Where we started."
      />

      <section className="bg-ink pb-24 pt-12 md:pb-32 md:pt-16">
        <div className="shell">
          <SectionLabel index="01">Our incubators</SectionLabel>
          {orgs.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {orgs.map((o, i) => (
                <OrgCard key={o.id} o={o} i={i} detailed />
              ))}
            </div>
          ) : (
            <Reveal className="mt-8 max-w-2xl text-lg text-bone/95">Details of our incubators will be added here.</Reveal>
          )}
        </div>
      </section>
    </>
  );
}
