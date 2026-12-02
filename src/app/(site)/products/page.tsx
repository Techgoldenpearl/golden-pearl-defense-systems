import type { Metadata } from "next";
import Link from "next/link";
import { categories, productHref, productsOf, softwareProjects } from "@/data/site";
import PageHero, { CtaBand } from "@/components/PageHero";
import { Arrow, Reveal } from "@/components/ui";

export const metadata: Metadata = {
  title: "Products",
  description: "Drones, core electronics, counter-drone interceptors, software, production and test equipment from Golden Pearl Defense Systems.",
};

export default function ProductsPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Products" }]}
        label="Product lines"
        lines={["Six lines.", <span key="g" className="gold-text">One stack.</span>]}
        intro="From the ESC on the bench to the interceptor in the air, each product is designed to work with the others. Choose a line to see what is in it."
      />

      <section className="bg-ink py-20 md:py-28">
        <div className="shell">
        <div className="grid grid-cols-1 gap-px bg-white/14 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((c, i) => {
            const items = productsOf(c);
            return (
              <Reveal key={c.slug} delay={(i % 3) * 90} className="bracket group relative flex flex-col overflow-hidden bg-ink p-8 md:p-10">
                <div className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-gold/[0.08] to-transparent transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                <div className="relative flex h-full flex-col">
                  <div className="flex items-start justify-between">
                    <span className="display text-6xl text-white/10 transition-colors duration-500 group-hover:text-gold/70">{c.index}</span>
                    <span className="label text-ash">{c.kind === "teaser" ? "Coming soon" : c.kind === "single" ? "Production line" : `${items.length} products`}</span>
                  </div>
                  <h2 className="display mt-10 text-2xl md:text-[1.7rem]">
                    <Link href={`/products/${c.slug}`} className="after:absolute after:inset-0">
                      {c.name}
                    </Link>
                  </h2>
                  <p className="mt-3 text-gold-hi/90">{c.tagline}</p>
                  <p className="mt-4 leading-relaxed text-ash">{c.summary}</p>

                  {c.kind === "range" && (
                    <ul className="relative z-10 mt-8 border-t border-white/16">
                      {items.map((p) => (
                        <li key={p.slug} className="border-b border-white/16">
                          <Link href={productHref(p.slug)} className="flex items-center justify-between gap-4 py-3 text-bone/95 transition-colors hover:text-gold">
                            <span>{p.name}</span>
                            <span className="label text-ash">{p.code}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}

                  {c.kind === "teaser" && (
                    <ul className="mt-8 border-t border-white/16">
                      {softwareProjects.map((p) => (
                        <li key={p.code} className="flex items-center justify-between gap-4 border-b border-white/16 py-3 text-bone/95">
                          <span>{p.name}</span>
                          <span className="label text-ash">Coming soon</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <span className="label mt-auto flex items-center gap-2 pt-8 text-gold">
                    Explore <Arrow />
                  </span>
                </div>
              </Reveal>
            );
          })}
        </div>
        </div>
      </section>

      <CtaBand kicker="Not sure where to start" title={<>Tell us the <span className="gold-text">problem.</span></>} text="Describe what you need to protect, fly or test, and we will point you to the right system." />
    </>
  );
}
