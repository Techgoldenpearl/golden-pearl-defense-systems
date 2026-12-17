import type { MetadataRoute } from "next";
import { categoriesOf, getCatalogue, publishedPosts, publishedProducts } from "@/server/store";

/** The public origin of the site, matching metadataBase in the root layout. */
const ORIGIN = "https://www.goldenpearldefensesystems.com";

// Everything here changes from the admin panel, so the sitemap is built on each request rather than at deploy time.
export const dynamic = "force-dynamic";

/**
 * Every public page: the fixed company pages, the technical catalogue, the blog and the store (whatever is
 * published right now). Admin, checkout and order pages are left out: they are for one person.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "monthly", lastModified: Date = now) => ({
    url: `${ORIGIN}${path}`,
    lastModified,
    changeFrequency,
    priority,
  });

  const fixed = [
    page("/", 1, "weekly"),
    page("/products", 0.9, "weekly"),
    page("/store", 0.9, "weekly"),
    page("/store/all", 0.8, "weekly"),
    page("/blog", 0.8, "weekly"),
    page("/about", 0.7),
    page("/team", 0.6),
    page("/careers", 0.6, "weekly"),
    page("/customers", 0.5),
    page("/partners", 0.5),
    page("/contact", 0.6),
  ];

  const [{ categories }, products, posts] = await Promise.all([getCatalogue(), publishedProducts(), publishedPosts()]);

  const catalogue = categories.flatMap((c) => [
    page(`/products/${c.slug}`, 0.8),
    // Only ranges have a page per product; a single-product category is the product.
    ...(c.kind === "range" ? c.products.map((p) => page(`/products/${c.slug}/${p}`, 0.7)) : []),
  ]);

  const store = [...categoriesOf(products).map((c) => page(c.href, 0.7, "weekly")), ...products.map((p) => page(`/store/${p.slug}`, 0.6, "weekly"))];

  const blog = posts.map((p) => page(`/blog/${p.slug}`, 0.7, "monthly", p.date ? new Date(p.date) : now));

  return [...fixed, ...catalogue, ...blog, ...store];
}
