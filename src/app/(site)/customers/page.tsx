import type { Metadata } from "next";
import PageHero, { CtaBand } from "@/components/PageHero";
import { MaskedHeading, Reveal, SectionLabel } from "@/components/ui";
import { customerSectors } from "@/data/site";

export const metadata: Metadata = {
  title: "Our Customers",
  description: "The organisations Golden Pearl Defense Systems builds for.",
};

export default function CustomersPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "Our Customers" }]}
        label="Our customers"
        lines={["Built for those", <span key="g" className="gold-text">who protect.</span>]}
        intro="Our systems are designed for the people responsible for keeping others safe, and for the engineers who build and test unmanned aircraft."
      />

      <section className="bg-ink py-24 md:py-32">
        <div className="shell">
          <SectionLabel index="01">Who we build for</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Five kinds", <span key="g" className="gold-text">of customer.</span>]} />

          <ol className="mt-14 border-t border-white/16">
            {customerSectors.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 80} className="group grid grid-cols-1 gap-3 border-b border-white/16 py-8 transition-colors duration-500 hover:bg-gold/[0.04] md:grid-cols-[6rem_1fr_1.3fr] md:items-baseline md:gap-8 md:px-4">
                <span className="display text-4xl text-white/15 transition-colors duration-500 group-hover:text-gold">0{i + 1}</span>
                <h2 className="display text-2xl md:text-3xl">{s.title}</h2>
                <p className="leading-relaxed text-ash">{s.text}</p>
              </Reveal>
            ))}
          </ol>

          <Reveal className="label mt-10 max-w-2xl leading-relaxed text-ash">Customer names are shared in briefings where the customer has agreed to act as a reference.</Reveal>
        </div>
      </section>

      <CtaBand kicker="Become a customer" title={<>Start with a <span className="gold-text">briefing.</span></>} text="Tell us what you need to protect, fly or test. We will show you the system and how it fits your operation." />
    </>
  );
}
