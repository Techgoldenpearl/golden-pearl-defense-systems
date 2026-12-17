/**
 * The technical catalogue (product lines, products, software) as the pages use it. The admin panel stores
 * flat rows (see ProductRow and CategoryRow in schemas.ts); buildCatalogue turns them into the shapes the
 * components were written for. No server code here, so client components can use it too.
 */

import type { Category, Product } from "@/data/site";
import { MODEL_KEYS, slugify, type CategoryRow, type ProductRow, type SoftwareRow } from "./schemas";
import { countWord } from "./texts";

export type SoftwareItem = { code: string; name: string; status: string; summary: string; link: string };
export type Catalogue = { categories: Category[]; products: Product[]; software: SoftwareItem[] };

const lines = (s: string) =>
  String(s ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
const paragraphs = (s: string) =>
  String(s ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);

const variantsOf = (s: string) =>
  lines(s).map((l) => {
    const [code = "", name = "", ...note] = l.split("|").map((x) => x.trim());
    return { code, name, note: note.join(" | ") };
  });

export const productSlug = (p: Pick<ProductRow, "slug" | "name">) => slugify(p.slug || p.name);
export const categorySlug = (c: Pick<CategoryRow, "slug" | "name">) => slugify(c.slug || c.name);

export function buildCatalogue(categoryRows: CategoryRow[], productRows: ProductRow[], softwareRows: SoftwareRow[]): Catalogue {
  const software = softwareRows
    .filter((s) => s.published !== false && s.name)
    .map((s, i) => ({ code: String(i + 1).padStart(2, "0"), name: s.name, status: s.status || "Coming soon", summary: s.summary || "", link: s.link || "" }));

  const names = software.map((s) => s.name);
  const nameList = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "");

  const cats = categoryRows.filter((c) => c.published !== false && c.name);
  const slugs = new Set(cats.map(categorySlug));
  const prods = productRows.filter((p) => p.published !== false && p.name && slugs.has(p.category));

  const products: Product[] = prods.map((p) => ({
    slug: productSlug(p),
    code: p.code,
    name: p.name,
    category: cats.find((c) => categorySlug(c) === p.category)?.name ?? "",
    tagline: p.tagline,
    summary: p.summary,
    overview: paragraphs(p.overview),
    highlights: (p.highlights ?? []).slice(0, 6),
    specs: p.specs ?? [],
    features: (p.features ?? []).map((f) => ({ title: f.label, text: f.value })),
    telemetry: lines(p.telemetry),
    variants: variantsOf(p.variants),
    model: p.model,
    image: p.image,
  }));

  const categories: Category[] = cats.map((c, i) => {
    const slug = categorySlug(c);
    const teaser = c.kind === "teaser";
    const n = names.length;
    return {
      slug,
      index: String(i + 1).padStart(2, "0"),
      name: c.name,
      tagline: c.tagline || (teaser ? (n ? `${countWord(n)} products. Coming soon.` : "Coming soon.") : ""),
      summary: c.summary || (teaser ? (n ? `${nameList}: ${countWord(n).toLowerCase()} software products in the build. Details will be shared at launch.` : "Software products are in the build. Details will be shared at launch.") : ""),
      model: c.model,
      kind: c.kind === "single" || c.kind === "teaser" ? c.kind : "range",
      products: prods.filter((p) => p.category === slug).map(productSlug),
      telemetry: lines(c.telemetry).length ? lines(c.telemetry) : teaser ? software.map((s) => `${s.name.toUpperCase().replace(/[^A-Z0-9]+/g, "_")} = ${s.status.toUpperCase()}`) : [],
      image: c.image,
    };
  });

  return { categories, products, software };
}

/** The lookups every page and menu needs, bound to one catalogue. */
export function catalogueApi(c: Catalogue) {
  const getProduct = (slug: string) => c.products.find((p) => p.slug === slug);
  const getCategory = (slug: string) => c.categories.find((x) => x.slug === slug);
  const categoryOf = (productSlug: string) => c.categories.find((x) => x.products.includes(productSlug));
  const productsOf = (cat: Category) => cat.products.map(getProduct).filter((p): p is Product => Boolean(p));
  /** Canonical URL for a product. A single-product line is its own product page. */
  const productHref = (productSlug: string) => {
    const cat = categoryOf(productSlug);
    if (!cat) return "/products";
    return cat.kind === "single" ? `/products/${cat.slug}` : `/products/${cat.slug}/${productSlug}`;
  };
  /** Every product in catalogue order, so "next product" walks through the whole range. */
  const order = c.categories.flatMap((x) => x.products);
  return { getProduct, getCategory, categoryOf, productsOf, productHref, order };
}
export type CatalogueApi = ReturnType<typeof catalogueApi>;

/** The live 3D model for a product, or "" when it has none and its picture is shown instead. */
export const modelOf = (p: Pick<Product, "slug" | "model">) => {
  const key = p.model || p.slug;
  return MODEL_KEYS.includes(key) ? key : "";
};
