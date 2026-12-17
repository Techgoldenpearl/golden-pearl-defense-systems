import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/ProductDetail";
import { getPage } from "@/server/page";

type Props = { params: Promise<{ category: string; product: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, product } = await params;
  const { api } = await getPage();
  const p = api.getProduct(product);
  if (!p) return {};
  return { title: p.name, description: p.summary, alternates: { canonical: `/products/${category}/${p.slug}` } };
}

export default async function ProductPage({ params }: Props) {
  const { category, product } = await params;
  const { api } = await getPage();
  const c = api.getCategory(category);
  const p = api.getProduct(product);
  // The product must belong to the category in the URL.
  if (!c || !p || c.kind !== "range" || !c.products.includes(p.slug)) notFound();
  return <ProductDetail product={p} />;
}
