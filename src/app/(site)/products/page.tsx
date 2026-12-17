import Link from "next/link";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";
import PageHero, { CtaBand } from "@/components/PageHero";
import { Arrow, Reveal } from "@/components/ui";

export const generateMetadata = () => seoFor("products", "/products");

export default async function ProductsPage() {
  const { t, content, api } = await getPage();
  const { categories, software: softwareProjects } = content.catalogue;
  const { productsOf, productHref } = api;
  return (
    <>
      <PageHero
        crumbs={[{ label: "Products" }]}
        label="Product lines"
        lines={headingLines(t("products.title"))}
        intro={t("products.intro")}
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
                          <span className="label text-ash">{p.status}</span>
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

      <CtaBand kicker="Not sure where to start" title={<>{headingLines(t("products.cta.title"))}</>} text={t("products.cta.text")} />
    </>
  );
}
