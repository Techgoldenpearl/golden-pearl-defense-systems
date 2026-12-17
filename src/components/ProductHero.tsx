"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { Product } from "@/data/site";
import { modelOf } from "@/lib/catalogue";
import SceneSlot from "./SceneSlot";
import { useCatalogue } from "./SiteContext";
import { Arrow, MaskedHeading, Reveal, Scramble, Telemetry } from "./ui";

const ProductViewer = dynamic(() => import("@/three/ProductViewer"), { ssr: false });

export default function ProductHero({ product }: { product: Product }) {
  const { products, categoryOf } = useCatalogue();
  const index = products.findIndex((p) => p.slug === product.slug);
  const category = categoryOf(product.slug);
  // A product without a live 3D model shows its picture instead.
  const model = modelOf(product);
  // A single-product category has no list page of its own to go back to.
  const back = category && category.kind === "range" ? { href: "/products/" + category.slug, label: category.name } : { href: "/products", label: "All products" };

  return (
    <section className="dark-zone relative overflow-hidden bg-ink pt-[72px]">
      <div className="grid-bg absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_10%,transparent_70%)]" />

      <div className="relative lg:grid lg:min-h-[calc(100svh-72px)] lg:grid-cols-2">
        {/* Copy */}
        <div className="shell flex flex-col justify-center py-12 lg:!pr-8 lg:py-20">
          <Reveal>
            <Link href={back.href} className="label group inline-flex items-center gap-3 text-ash transition-colors hover:text-gold">
              <Arrow className="rotate-180 !transform" /> {back.label}
            </Link>
          </Reveal>

          <div className="label mt-10 flex items-center gap-3 text-gold">
            <Scramble text={product.code} />
            <span className="h-px w-8 bg-gold/50" />
            <span className="text-ash">{product.category}</span>
          </div>

          <MaskedHeading
            as="h1"
            className="display mt-5 text-[clamp(1.9rem,4.4vw,4rem)]"
            lines={product.name.split(" ").map((w, i, a) => (i === a.length - 1 && a.length > 1 ? <span key={i} className="gold-text">{w}</span> : w))}
          />

          <Reveal delay={200} className="mt-6 text-xl text-gold-hi/90 md:text-2xl">
            {product.tagline}
          </Reveal>
          <Reveal delay={280} className="mt-5 max-w-lg leading-relaxed text-bone/95">
            {product.summary}
          </Reveal>

          <Reveal delay={360} className="mt-10 flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-gold">
              Request Briefing <Arrow />
            </Link>
            <a href="#specs" className="btn btn-ghost">
              Specifications <Arrow />
            </a>
          </Reveal>
        </div>

        {/* Viewer */}
        <div className="relative h-[58svh] min-h-[380px] border-t border-white/15 lg:h-auto lg:border-l lg:border-t-0">
          <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)]">
            {model ? (
              <SceneSlot name="viewer" lead warm={() => import("@/three/ProductViewer")}>
                <ProductViewer slug={model} />
              </SceneSlot>
            ) : product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.image} alt={product.name} className="absolute inset-0 h-full w-full object-contain p-10" />
            ) : null}
          </div>
          <div className="pointer-events-none absolute inset-0 p-5 md:p-8">
            <div className="flex items-start justify-between">
              <span className="label flex items-center gap-2 text-gold">
                <span className="dot" /> {model ? "Live model" : "Product"}
              </span>
              <span className="display text-5xl tabular-nums text-white/10 md:text-7xl">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between md:inset-x-8 md:bottom-8">
              <Telemetry lines={product.telemetry} className="text-bone/95" />
              {model && <span className="label hidden text-ash sm:block">Drag to rotate</span>}
            </div>
            <span className="absolute left-3 top-3 h-4 w-4 border-l border-t border-gold/60" />
            <span className="absolute right-3 top-3 h-4 w-4 border-r border-t border-gold/60" />
            <span className="absolute bottom-3 left-3 h-4 w-4 border-b border-l border-gold/60" />
            <span className="absolute bottom-3 right-3 h-4 w-4 border-b border-r border-gold/60" />
          </div>
        </div>
      </div>

      {/* Headline figures */}
      <div className="relative border-y border-white/15 bg-coal">
        <dl className="shell grid divide-y divide-white/8 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {product.highlights.map((h, i) => (
            <Reveal key={h.label} delay={i * 100} className="py-7 sm:px-8 sm:first:pl-0">
              <dt className="label text-ash">{h.label}</dt>
              <dd className="display mt-3 text-xl text-bone md:text-2xl">{h.value}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
