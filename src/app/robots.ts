import type { MetadataRoute } from "next";

/**
 * Crawlers may read the whole public site; checkout and order receipts are private. The admin panel is not
 * listed here on purpose (robots.txt is public and would give its address away): its pages carry noindex.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/store/checkout", "/store/order/"],
    },
    sitemap: "https://www.goldenpearldefensesystems.com/sitemap.xml",
  };
}
