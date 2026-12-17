/** What a public page needs to read its wording and the catalogue, and to describe itself to search engines. */

import type { Metadata } from "next";
import { fillTokens, textOf } from "@/lib/texts";
import { catalogueApi } from "@/lib/catalogue";
import { getContent } from "./store";

export async function getPage() {
  const content = await getContent();
  const t = (key: string) => fillTokens(textOf(content.texts, key), { lines: content.catalogue.categories.length, sectors: content.sectors.length });
  return { t, content, api: catalogueApi(content.catalogue) };
}

/** Search title, description and canonical address of a fixed page, from Admin → Page text. */
export async function seoFor(key: string, path: string): Promise<Metadata> {
  const { t } = await getPage();
  return { title: t(`${key}.seoTitle`), description: t(`${key}.seoDescription`), alternates: { canonical: path } };
}
