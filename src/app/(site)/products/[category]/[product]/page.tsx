import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, getCategory, getProduct } from "@/data/site";
import ProductDetail from "@/components/ProductDetail";

type Props = { params: Promise<{ category: string; product: string }> };

/** Only categories that list several products have nested product pages. */
export function generateStaticParams() {
  return categories.filter((c) => c.kind === "range").flatMap((c) => c.products.map((product) => ({ category: c.slug, product })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await params;
  const p = getProduct(product);
  if (!p) return {};
  return { title: p.name, description: p.summary };
}

export default async function ProductPage({ params }: Props) {
  const { category, product } = await params;
  const c = getCategory(category);
  const p = getProduct(product);
  // The product must belong to the category in the URL.
  if (!c || !p || c.kind !== "range" || !c.products.includes(p.slug)) notFound();
  return <ProductDetail product={p} />;
}
