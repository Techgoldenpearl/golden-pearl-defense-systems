import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoriesOf, publishedProducts, storeBanners } from "@/server/store";
import { slugify } from "@/lib/schemas";
import { ProductCard } from "@/components/store/StoreUI";
import { MaskedHeading, Reveal, Scramble } from "@/components/ui";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = categoriesOf(await publishedProducts()).find((c) => c.slug === slug);
  return category ? { title: `${category.name} | Store`, description: `Buy Golden Pearl ${category.name.toLowerCase()} online.` } : {};
}

/** Every product of one store category. The store banners and category tiles open this page. */
export default async function StoreCategoryPage({ params }: Props) {
  const { slug } = await params;
  const products = await publishedProducts();
  const categories = categoriesOf(products);
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();
  const items = products.filter((p) => slugify(p.category) === slug);
  // Reuse this category's banner, if it has one, as the page header.
  const banner = (await storeBanners(products)).find((b) => b.slug === slug);
  const chip = "label border px-4 py-2.5 transition-colors";

  return (
    <>
      <section className="dark-zone relative overflow-hidden bg-ink pt-[72px]">
        {banner ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* On wide screens the picture slides right, so the product stands clear of the heading. */}
            <img src={banner.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40 lg:translate-x-[24%] lg:opacity-100 lg:[mask-image:linear-gradient(90deg,transparent_4%,black_34%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,7,8,0.5),rgba(7,7,8,0.75))] lg:bg-[linear-gradient(90deg,rgba(7,7,8,0.9)_0%,rgba(7,7,8,0.6)_36%,transparent_60%)]" />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink to-transparent" />
          </>
        ) : (
          <div className="grid-bg absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_10%,transparent_70%)]" />
        )}
        <div className="shell relative flex min-h-[46svh] flex-col justify-end pb-14 pt-12 md:min-h-[52svh] md:pb-20">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2 text-ash">
            <Link href="/" className="transition-colors hover:text-gold">
              Home
            </Link>
            <span className="text-gold/60">/</span>
            <Link href="/store" className="transition-colors hover:text-gold">
              Store
            </Link>
            <span className="text-gold/60">/</span>
            <span className="text-bone">{category.name}</span>
          </nav>
          <div className="label mt-10 flex items-center gap-3 text-gold">
            <span className="dot" />
            <Scramble text="// Store category" />
          </div>
          <MaskedHeading as="h1" className="display mt-5 max-w-3xl text-[clamp(min(2.2rem,8.4vw),5.6vw,5rem)]" lines={[category.name]} />
          {banner?.subtitle && (
            <Reveal delay={200} className="mt-5 max-w-xl text-lg font-semibold text-bone md:text-xl">
              {banner.subtitle}
            </Reveal>
          )}
          <Reveal delay={280} className="label mt-7 flex items-center gap-2 text-gold">
            {items.length} {items.length === 1 ? "product" : "products"} · secure online payment
          </Reveal>
        </div>
      </section>

      <section className="border-t border-white/15 bg-ink py-14 md:py-20">
        <div className="shell">
          <nav aria-label="Store categories" className="flex flex-wrap gap-2">
            <Link href="/store/all" className={`${chip} border-white/25 text-bone hover:border-gold hover:text-gold`}>
              All products
            </Link>
            {categories.map((c) => (
              <Link key={c.slug} href={c.href} aria-current={c.slug === slug ? "page" : undefined} className={`${chip} ${c.slug === slug ? "border-gold bg-gold !text-black" : "border-white/25 text-bone hover:border-gold hover:text-gold"}`}>
                {c.name}
              </Link>
            ))}
          </nav>
          <div className="mt-10 grid grid-cols-1 gap-px sm:grid-cols-2 xl:grid-cols-3">
            {items.map((p, i) => (
              <ProductCard key={p.id} p={p} delay={(i % 3) * 90} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
