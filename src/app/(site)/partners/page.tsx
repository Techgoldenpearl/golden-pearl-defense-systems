import type { Metadata } from "next";
import { list } from "@/server/store";
import PageHero, { CtaBand } from "@/components/PageHero";
import { OrgCard } from "@/components/People";
import { MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Partners & Associates",
  description: "The organisations Golden Pearl Defense Systems works with.",
};

export default async function PartnersPage() {
  const partners = await list("partners");
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Partners & Associates" }]}
        label="Partners & associates"
        lines={["Stronger", <span key="g" className="gold-text">together.</span>]}
        intro="Defence technology is built by networks, not by single companies. We work with suppliers, integrators and institutions who share that view."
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
                We are building our network of technology, manufacturing and integration partners, and will list them here as each relationship is announced. If your organisation wants to build Indian defence technology with us, we would like to hear from you.
              </Reveal>
            </>
          )}
        </div>
      </section>

      <CtaBand kicker="Partner with us" title={<>Bring your <span className="gold-text">capability.</span></>} text="Suppliers, integrators and research groups: tell us what you do and where it fits." />
    </>
  );
}
