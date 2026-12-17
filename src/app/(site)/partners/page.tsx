import { list } from "@/server/store";
import PageHero, { CtaBand } from "@/components/PageHero";
import { OrgCard } from "@/components/People";
import { MaskedHeading, Reveal, SectionLabel } from "@/components/ui";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";

export const generateMetadata = () => seoFor("partners", "/partners");

export default async function PartnersPage() {
  const [partners, { t }] = await Promise.all([list("partners"), getPage()]);
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Partners & Associates" }]}
        label="Partners & associates"
        lines={headingLines(t("partners.title"))}
        intro={t("partners.intro")}
      />

      <section className="bg-ink py-24 md:py-32">
        <div className="shell">
          <SectionLabel index="01">Our partners</SectionLabel>
          {partners.length > 0 ? (
            <>
              <MaskedHeading className="display mt-8 text-[clamp(min(2rem,8.4vw),4.6vw,4rem)]" lines={["Who we", <span key="g" className="gold-text">work with.</span>]} />
              <div className="mt-14 grid grid-cols-1 gap-px bg-white/14 lg:grid-cols-2">
                {partners.map((p, i) => (
                  <OrgCard key={p.id} o={p} i={i} detailed />
                ))}
              </div>
            </>
          ) : (
            <>
              <MaskedHeading className="display mt-8 text-[clamp(min(2rem,8.4vw),4.6vw,4rem)]" lines={["Partnerships", <span key="g" className="gold-text">in the making.</span>]} />
              <Reveal className="mt-8 max-w-2xl text-lg leading-relaxed text-bone/95">
                {t("partners.empty")}
              </Reveal>
            </>
          )}
        </div>
      </section>

      <CtaBand kicker="Partner with us" title={<>{headingLines(t("partners.cta.title"))}</>} text={t("partners.cta.text")} />
    </>
  );
}
