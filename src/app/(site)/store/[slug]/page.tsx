import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publishedProducts } from "@/server/store";
import { getProduct, productHref } from "@/data/site";
import { BuyBox, Gallery, ProductCard } from "@/components/store/StoreUI";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await publishedProducts()).find((x) => x.slug === slug);
  return p ? { title: p.name, description: p.short } : {};
}

export default async function StoreProductPage({ params }: Props) {
  const { slug } = await params;
  const all = await publishedProducts();
  const p = all.find((x) => x.slug === slug);
  if (!p) notFound();
  const others = all.filter((x) => x.id !== p.id).slice(0, 3);
  // Link to the engineering page for this product when the catalogue has one.
  // All three Niyantrak boards share the flight controller's engineering page.
  const page = p.model.startsWith("flight-controller") ? "flight-controller" : p.model;
  const technical = page && getProduct(page) ? productHref(page) : "";

  return (
    <>
      <section className="relative overflow-hidden bg-ink pt-[72px]">
        <div className="grid-bg absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_30%_40%,black_10%,transparent_70%)]" />
        <div className="shell relative py-10 lg:py-16">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2 text-ash">
            <Link href="/" className="hover:text-gold">
              Home
            </Link>
            <span className="text-gold/60">/</span>
            <Link href="/store" className="hover:text-gold">
              Store
            </Link>
            <span className="text-gold/60">/</span>
            <span className="text-bone">{p.name}</span>
          </nav>

          <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
            <Reveal className="min-w-0">
              <Gallery p={p} />
            </Reveal>
            <div className="min-w-0">
              <Reveal>
                <p className="label text-gold">
                  {p.category}
                  {p.sku && <span className="text-ash"> · SKU {p.sku}</span>}
                </p>
              </Reveal>
              <MaskedHeading as="h1" className="display mt-4 text-[clamp(1.9rem,3.8vw,3.4rem)]" lines={[p.name]} />
              <Reveal delay={150} className="mt-5 text-lg text-bone/95">
                {p.short}
              </Reveal>
              <Reveal delay={240} className="mt-9">
                <BuyBox p={p} />
              </Reveal>
              {p.description && (
                <Reveal delay={320} className="mt-10 border-t border-white/15 pt-8 leading-relaxed text-bone/95">
                  {p.description}
                </Reveal>
              )}
              {technical && (
                <Reveal delay={380}>
                  <Link href={technical} className="label mt-6 inline-flex items-center gap-2 text-gold hover:text-gold-hi">
                    Full technical page <Arrow />
                  </Link>
                </Reveal>
              )}
            </div>
          </div>
        </div>
      </section>

      {p.specs.length > 0 && (
        <section className="border-t border-white/15 bg-coal py-20 md:py-28">
          <div className="shell grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <SectionLabel index="01">Specifications</SectionLabel>
              <MaskedHeading className="display mt-8 text-[clamp(2rem,3.6vw,3.25rem)]" lines={["In the", <span key="g" className="gold-text">box.</span>]} />
            </div>
            <dl className="border-t border-white/15">
              {p.specs.map((s, i) => (
                <Reveal key={i} delay={i * 45} className="grid grid-cols-1 gap-1 border-b border-white/15 py-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-6 sm:px-3">
                  <dt className="label text-ash">{s.label}</dt>
                  <dd className="text-lg text-bone">{s.value}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="border-t border-white/15 bg-ink py-20 md:py-28">
          <div className="shell">
            <SectionLabel index="02">Goes well with</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Complete", <span key="g" className="gold-text">the stack.</span>]} />
            <div className="mt-12 grid grid-cols-1 gap-px sm:grid-cols-2 xl:grid-cols-3">
              {others.map((o, i) => (
                <ProductCard key={o.id} p={o} delay={i * 90} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
