import Link from "next/link";
import type { Product } from "@/data/site";
import { catalogueApi } from "@/lib/catalogue";
import { getCatalogue, getTexts } from "@/server/store";
import { textOf } from "@/lib/texts";
import ProductHero from "@/components/ProductHero";
import { CtaBand } from "@/components/PageHero";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "@/components/ui";

/** Full product page: 3D hero, overview, capabilities, specifications, onward link. */
export default async function ProductDetail({ product }: { product: Product }) {
  const [catalogue, texts] = await Promise.all([getCatalogue(), getTexts()]);
  const { order, getProduct, productHref } = catalogueApi(catalogue);
  const at = order.indexOf(product.slug);
  const next = getProduct(order[(at + 1) % order.length]) ?? product;

  return (
    <>
      <ProductHero product={product} />

      {/* Overview */}
      <section className="bg-ink py-24 md:py-36">
        <div className="shell grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionLabel index="01">Overview</SectionLabel>
          </div>
          <div className="space-y-8">
            {product.overview.map((para, i) => (
              <Reveal key={i} delay={i * 120} as="p" className={i === 0 ? "text-2xl leading-snug text-bone md:text-[2rem] md:leading-[1.25]" : "max-w-2xl text-lg leading-relaxed text-bone/95"}>
                {para}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="grid-bg relative bg-coal py-24 md:py-36">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-coal)_80%)]" />
        <div className="shell relative">
          <SectionLabel index="02">Capabilities</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,5vw,4.25rem)]" lines={["What it", <span key="g" className="gold-text">brings.</span>]} />
          <div className="mt-14 grid grid-cols-1 gap-px bg-white/14 sm:grid-cols-2">
            {product.features.map((f, i) => (
              <Reveal key={f.title} delay={(i % 2) * 110} className="bracket group relative overflow-hidden bg-coal p-8 md:p-10">
                <div className="absolute inset-0 origin-bottom scale-y-0 bg-gradient-to-t from-gold/[0.09] to-transparent transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100" />
                <div className="relative">
                  <span className="label text-gold">0{i + 1}</span>
                  <h3 className="display mt-8 text-xl md:text-2xl">{f.title}</h3>
                  <p className="mt-3 leading-relaxed text-ash">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Variants */}
      {product.variants && product.variants.length > 0 && (
        <section className="border-t border-white/15 bg-ink py-24 md:py-32">
          <div className="shell">
            <SectionLabel index="+">Variants</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={[`${product.variants.length} types.`, <span key="g" className="gold-text">One family.</span>]} />
            <div className={`mt-14 grid grid-cols-1 gap-px bg-white/14 ${product.variants.length % 3 === 0 ? "md:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
              {product.variants.map((v, i) => (
                <Reveal key={v.code} delay={i * 90} className="bracket bg-ink p-8">
                  <span className="label text-gold">{v.code}</span>
                  <h3 className="display mt-10 text-2xl">{v.name || <span className="text-white/35">To be named</span>}</h3>
                  <p className="mt-3 text-bone/95">{v.note}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Specifications */}
      <section id="specs" className="scroll-mt-20 bg-ink py-24 md:py-36">
        <div className="shell grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionLabel index="03">Specifications</SectionLabel>
            <MaskedHeading className="display mt-8 text-[clamp(2rem,3.6vw,3.25rem)]" lines={["Technical", <span key="g" className="gold-text">data.</span>]} />
            <Reveal className="label mt-8 max-w-xs leading-relaxed text-ash">{textOf(texts, "product.specNote")}</Reveal>
          </div>
          <dl className="border-t border-white/16">
            {product.specs.map((s, i) => (
              <Reveal key={s.label} delay={i * 45} className="group grid grid-cols-1 gap-1 border-b border-white/16 py-5 transition-colors duration-300 hover:bg-gold/[0.04] sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:gap-6 sm:px-3">
                <dt className="label flex items-center gap-3 text-ash">
                  <span className="text-gold/60">{String(i + 1).padStart(2, "0")}</span>
                  {s.label}
                </dt>
                <dd className="text-lg text-bone">{s.value}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* Next system */}
      <Link href={productHref(next.slug)} className="group relative block overflow-hidden border-y border-white/15 bg-coal py-20 md:py-28">
        <div className="absolute inset-0 origin-left scale-x-0 bg-gold transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100" />
        <div className="shell relative flex items-center justify-between gap-8">
          <div>
            <p className="label text-gold transition-colors duration-500 group-hover:text-black/70">Next product / {next.code}</p>
            <p className="display mt-4 text-[clamp(2rem,6vw,5.5rem)] transition-colors duration-500 group-hover:text-black">{next.name}</p>
          </div>
          <Arrow className="h-8 w-14 shrink-0 text-gold transition-all duration-500 group-hover:translate-x-3 group-hover:text-black" />
        </div>
      </Link>

      <CtaBand kicker="Next step" title={<>Ask for the <span className="gold-text">full briefing.</span></>} text={`Detailed specifications, integration notes and availability for the ${product.name} are shared with qualified enquiries.`} />
    </>
  );
}
