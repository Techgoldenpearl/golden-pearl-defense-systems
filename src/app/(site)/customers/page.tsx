import PageHero, { CtaBand } from "@/components/PageHero";
import { MaskedHeading, Reveal, SectionLabel } from "@/components/ui";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";

export const generateMetadata = () => seoFor("customers", "/customers");

export default async function CustomersPage() {
  const { t, content } = await getPage();
  const sectors = content.sectors;
  return (
    <>
      <PageHero crumbs={[{ label: "Company" }, { label: "Our Customers" }]} label="Our customers" lines={headingLines(t("customers.title"))} intro={t("customers.intro")} />

      <section className="bg-ink py-24 md:py-32">
        <div className="shell">
          <SectionLabel index="01">Who we build for</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={headingLines(t("customers.heading"))} />

          <ol className="mt-14 border-t border-white/16">
            {sectors.map((s, i) => (
              <Reveal as="li" key={s.id} delay={i * 80} className="group grid grid-cols-1 gap-3 border-b border-white/16 py-8 transition-colors duration-500 hover:bg-gold/[0.04] md:grid-cols-[6rem_1fr_1.3fr] md:items-baseline md:gap-8 md:px-4">
                <span className="display text-4xl text-white/15 transition-colors duration-500 group-hover:text-gold">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="display text-2xl md:text-3xl">{s.title}</h2>
                <p className="leading-relaxed text-ash">{s.text}</p>
              </Reveal>
            ))}
          </ol>

          <Reveal className="label mt-10 max-w-2xl leading-relaxed text-ash">{t("customers.note")}</Reveal>
        </div>
      </section>

      <CtaBand kicker="Become a customer" title={<>{headingLines(t("customers.cta.title"))}</>} text={t("customers.cta.text")} />
    </>
  );
}
