import { list } from "@/server/store";
import PageHero from "@/components/PageHero";
import { TeamHierarchy } from "@/components/People";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";

export const generateMetadata = () => seoFor("team", "/team");

export default async function TeamPage() {
  const [team, { t }] = await Promise.all([list("team"), getPage()]);

  return (
    <>
      <PageHero crumbs={[{ label: "Company" }, { label: "Our Team" }]} label="Our team" lines={headingLines(t("team.title"))} intro={t("team.intro") || undefined} />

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
