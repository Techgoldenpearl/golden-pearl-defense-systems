import type { Metadata } from "next";
import Link from "next/link";
import { getSettings, publishedProducts, storeBanners } from "@/server/store";
import BannerCarousel from "@/components/store/BannerCarousel";
import { ProductCard } from "@/components/store/StoreUI";
import { Arrow, MaskedHeading, Reveal, Scramble, SectionLabel } from "@/components/ui";

export const metadata: Metadata = {
  title: "Store",
  description: "Buy Golden Pearl flight controllers, ESCs, receivers, GNSS modules, motors and power boards online.",
};

const PROMISES = [
  { title: "Designed in-house", text: "Every board and motor here is our own design." },
  { title: "Bench tested", text: "Each unit is powered and checked before it ships." },
  { title: "Secure payment", text: "UPI, cards and net banking through Razorpay." },
  { title: "Ships across India", text: "Tracked delivery from Indore." },
];

export default async function StorePage() {
  const [products, settings] = await Promise.all([publishedProducts(), getSettings()]);
  const banners = await storeBanners(products);
  const best = products.filter((p) => p.bestSeller);
  // With nothing ticked as a best seller, the row simply shows the first products.
  const row = best.length > 0 ? best : products.slice(0, 4);
  // The heading is set in the admin panel; its last word is picked out in gold.
  const words = (settings.bestSellersTitle || "Best selling products").trim().split(/\s+/);
  const last = words.pop() as string;
  const heading = words.length > 0 ? [words.join(" "), <span key="g" className="gold-text">{last}</span>] : [<span key="g" className="gold-text">{last}</span>];

  return (
    <>
      {banners.length > 0 ? (
        <BannerCarousel slides={banners.map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, cta: b.cta || "View all products", image: b.image, href: b.href, tag: b.category }))} />
      ) : (
        <section className="relative overflow-hidden bg-ink pt-[72px]">
          <div className="grid-bg absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_10%,transparent_70%)]" />
          <div className="shell relative py-16 lg:py-24">
            <div className="label flex items-center gap-3 text-gold">
              <span className="dot" />
              <Scramble text="// Golden Pearl Store" />
            </div>
            <MaskedHeading as="h1" className="display mt-6 text-[clamp(2.3rem,5.6vw,5rem)]" lines={["Flight-grade", <span key="g" className="gold-text">hardware.</span>]} />
            <Reveal delay={200} className="mt-7 max-w-2xl text-lg leading-relaxed text-bone/95">
              The same flight controllers, ESCs, radio links, GNSS modules, motors and power boards that fly on our own aircraft. Order online and build with them.
            </Reveal>
          </div>
        </section>
      )}

      {/* What you can count on */}
      <section className="border-y border-white/15 bg-coal">
        <div className="shell grid grid-cols-1 divide-y divide-white/12 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {PROMISES.map((p, i) => (
            <Reveal key={p.title} delay={i * 80} className="py-7 lg:px-8 lg:first:pl-0">
              <p className="display text-base text-bone">{p.title}</p>
              <p className="mt-2 text-bone/95">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Best sellers: the products ticked "Best seller" in the admin panel. Heading, line and button come from Settings. */}
      {row.length > 0 && (
        <section className="bg-ink py-20 md:py-28">
          <div className="shell">
            <SectionLabel index="01">Best sellers</SectionLabel>
            <div className="mt-8 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
              <MaskedHeading className="display text-[clamp(2rem,4.6vw,4rem)]" lines={heading} />
              <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7 lg:justify-end">
                {settings.bestSellersText && <p className="max-w-xs text-lg text-bone">{settings.bestSellersText}</p>}
                <Link href="/store/all" className="btn btn-gold shrink-0 self-start sm:self-auto">
                  {settings.bestSellersCta || "View more"} <Arrow />
                </Link>
              </Reveal>
            </div>
            <div className="mt-12 grid grid-cols-1 gap-px sm:grid-cols-2 xl:grid-cols-4">
              {row.map((p, i) => (
                <ProductCard key={p.id} p={p} delay={(i % 4) * 90} />
              ))}
            </div>
            <Reveal className="mt-10 flex justify-center sm:hidden">
              <Link href="/store/all" className="btn btn-ghost">
                {settings.bestSellersCta || "View more"} <Arrow />
              </Link>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
