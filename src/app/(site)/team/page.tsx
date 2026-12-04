import type { Metadata } from "next";
import { list } from "@/server/store";
import PageHero from "@/components/PageHero";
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
      />

      {team.length > 0 && (
        <section className="grid-bg relative bg-ink py-20 md:py-28">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_15%,var(--color-ink)_78%)]" />
          <div className="shell relative">
            <TeamHierarchy team={team} level={2} />
          </div>
        </section>
      )}
    </>
  );
}
