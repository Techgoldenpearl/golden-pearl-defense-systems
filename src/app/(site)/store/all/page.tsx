import type { Metadata } from "next";
import Link from "next/link";
import { publishedProducts } from "@/server/store";
import { StoreGrid } from "@/components/store/StoreUI";
import { MaskedHeading, Reveal, Scramble } from "@/components/ui";

export const metadata: Metadata = {
  title: "All products | Store",
  description: "Every Golden Pearl product you can order online: flight controllers, ESCs, receivers, GNSS modules, motors and power boards.",
};

/** The whole catalogue, with a filter by category. "View more" on the store page opens this. */
export default async function StoreAllPage() {
  const products = await publishedProducts();
  return (
    <>
      <section className="relative overflow-hidden bg-ink pt-[72px]">
        <div className="grid-bg absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_10%,transparent_70%)]" />
        <div className="shell relative pb-12 pt-12 md:pb-16 md:pt-16">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2 text-ash">
            <Link href="/" className="transition-colors hover:text-gold">
              Home
            </Link>
            <span className="text-gold/60">/</span>
            <Link href="/store" className="transition-colors hover:text-gold">
              Store
            </Link>
            <span className="text-gold/60">/</span>
            <span className="text-bone">All products</span>
          </nav>
          <div className="label mt-10 flex items-center gap-3 text-gold">
            <span className="dot" />
            <Scramble text="// Golden Pearl Store" />
          </div>
          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <MaskedHeading as="h1" className="display text-[clamp(2.2rem,5.6vw,5rem)]" lines={["All", <span key="g" className="gold-text">products.</span>]} />
            <Reveal className="label flex items-center gap-2 text-gold">
              <span className="dot" /> {products.length} {products.length === 1 ? "product" : "products"} · secure online payment
            </Reveal>
          </div>
        </div>
      </section>

      <section className="border-t border-white/15 bg-ink py-14 md:py-20">
        <div className="shell">
          <StoreGrid products={products} />
        </div>
      </section>
    </>
  );
}
