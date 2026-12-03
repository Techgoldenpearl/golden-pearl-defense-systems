import type { MetadataRoute } from "next";

/** Crawlers may read the whole public site; the admin panel, checkout and order receipts are private. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/store/checkout", "/store/order/"],
    },
    sitemap: "https://goldenpearldefensesystems.com/sitemap.xml",
  };
}
