import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { modelOf } from "@/lib/catalogue";
import { headingLines } from "@/lib/rich";
import { getPage } from "@/server/page";
import PageHero, { CtaBand } from "@/components/PageHero";
import Showcase, { type ShowItem } from "@/components/Showcase";
import ProductDetail from "@/components/ProductDetail";
import SoftwareTeaser from "@/components/SoftwareTeaser";
import Doctrine from "@/components/Doctrine";

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const { api } = await getPage();
  const c = api.getCategory(category);
  if (!c) return {};
  return { title: c.name, description: c.summary, alternates: { canonical: `/products/${c.slug}` } };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const { t, api } = await getPage();
  const { getCategory, productsOf, productHref } = api;
  const c = getCategory(category);
  if (!c) notFound();

  if (c.kind === "teaser") return <SoftwareTeaser category={c} />;

  const items = productsOf(c);
  // A line with one product is simply that product's page.
  if (c.kind === "single") {
    if (!items[0]) notFound();
    return <ProductDetail product={items[0]} />;
  }

  const show: ShowItem[] = items.map((p) => ({
    model: modelOf(p) || p.slug,
    code: p.code,
    kicker: p.category,
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    highlights: p.highlights,
    href: productHref(p.slug),
    cta: "View product",
    telemetry: p.telemetry,
  }));

  const words = c.name.split(" ");
  return (
    <>
      <PageHero
        crumbs={[{ label: "Products", href: "/products" }, { label: c.name }]}
        label={`Line ${c.index}`}
        lines={words.length > 1 ? [words.slice(0, -1).join(" "), <span key="g" className="gold-text">{words[words.length - 1]}</span>] : [<span key="g" className="gold-text">{c.name}</span>]}
        intro={c.summary}
      />
      <Showcase id="range" index="01" label="The range" lines={[`${String(items.length).padStart(2, "0")} products.`, <span key="g" className="gold-text">One line.</span>]} intro={`${c.tagline} Scroll to step through the range; each model is live, and you can drag it on its own page.`} items={show} />
      {c.slug === "counter-drone" && <Doctrine index="02" />}
      <CtaBand kicker={c.name} title={<>Talk to the <span className="gold-text">team that builds it.</span></>} text={t("line.cta.text")} />
    </>
  );
}
