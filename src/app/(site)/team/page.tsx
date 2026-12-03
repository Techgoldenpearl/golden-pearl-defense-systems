import type { Metadata } from "next";
import { list } from "@/server/store";
import PageHero, { CtaBand } from "@/components/PageHero";
import { TeamHierarchy } from "@/components/People";

export const metadata: Metadata = {
  title: "Our Team",
  description: "The engineers and leadership of Golden Pearl Defense Systems.",
};

export default async function TeamPage() {
  const team = await list("team");

  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Our Team" }]}
        label="Our team"
        lines={["The people", <span key="g" className="gold-text">behind the system</span>]}
        intro="Every board, airframe and line of code on this site was designed by the people on this page. Click a person to open their LinkedIn profile."
      />

      {team.length > 0 && (
        <section className="grid-bg relative bg-ink py-20 md:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_15%,var(--color-ink)_78%)]" />
          <div className="shell relative">
            <TeamHierarchy team={team} level={2} />
          </div>
        </section>
      )}

      <CtaBand kicker="Careers" title={<>Build it <span className="gold-text">with us.</span></>} text="We hire engineers who want to see their work fly. See what is open, or write to us anyway." href="/careers" cta="Careers" />
    </>
  );
}
