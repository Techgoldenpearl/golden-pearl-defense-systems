/**
 * The rows the admin panel starts from: the catalogue, the lists and the pillars as the site was first written
 * (src/data/site.ts). Once something is saved in the panel, its own copy is the one that counts.
 */

import { categories, customerSectors, doctrine, pillars, products, softwareProjects, stackLayers } from "@/data/site";
import type { CategoryRow, ProductRow, SoftwareRow, StackRow, TitleText } from "@/lib/schemas";

export const SEED_CATEGORIES: CategoryRow[] = categories.map((c) => ({
  id: `cat-${c.slug}`,
  slug: c.slug,
  name: c.name,
  // The software line writes its own wording from the software list until someone types over it.
  tagline: c.kind === "teaser" ? "" : c.tagline,
  summary: c.kind === "teaser" ? "" : c.summary,
  model: c.model === "software" ? "" : c.model,
  kind: c.kind,
  image: "",
  telemetry: c.kind === "teaser" ? "" : c.telemetry.join("\n"),
  published: true,
}));

export const SEED_PRODUCTS: ProductRow[] = products.map((p) => ({
  id: `prod-${p.slug}`,
  slug: p.slug,
  code: p.code,
  name: p.name,
  category: categories.find((c) => c.products.includes(p.slug))?.slug ?? "",
  tagline: p.tagline,
  summary: p.summary,
  overview: p.overview.join("\n\n"),
  highlights: p.highlights,
  specs: p.specs,
  features: p.features.map((f) => ({ label: f.title, value: f.text })),
  telemetry: p.telemetry.join("\n"),
  variants: (p.variants ?? []).map((v) => `${v.code} | ${v.name} | ${v.note}`).join("\n"),
  model: "",
  image: "",
  published: true,
}));

export const SEED_SOFTWARE: SoftwareRow[] = softwareProjects.map((s) => ({ id: `sw-${s.code}`, name: s.name, status: "Coming soon", summary: "", link: "", published: true }));

export const SEED_DOCTRINE: TitleText[] = doctrine.map((d) => ({ id: `doc-${d.step}`, title: d.title, text: d.text }));
export const SEED_PILLARS: TitleText[] = pillars.map((p, i) => ({ id: `pil-${i + 1}`, title: p.title, text: p.text }));
export const SEED_SECTORS: TitleText[] = customerSectors.map((s, i) => ({ id: `sec-${i + 1}`, title: s.title, text: s.text }));
export const SEED_STACK: StackRow[] = stackLayers.map((l) => ({ id: `stk-${l.id}`, title: l.title, items: l.items, text: l.text }));
