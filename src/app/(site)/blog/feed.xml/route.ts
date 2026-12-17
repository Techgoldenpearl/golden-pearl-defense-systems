import { publishedPosts } from "@/server/store";
import { postDescription } from "@/lib/blog";

const ORIGIN = "https://www.goldenpearldefensesystems.com";
export const dynamic = "force-dynamic";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The blog as an RSS feed, so readers and search engines can follow new posts. */
export async function GET() {
  const posts = (await publishedPosts()).slice(0, 50);
  const items = posts
    .map(
      (p) => `<item><title>${esc(p.title)}</title><link>${ORIGIN}/blog/${p.slug}</link><guid>${ORIGIN}/blog/${p.slug}</guid>${p.date ? `<pubDate>${new Date(p.date).toUTCString()}</pubDate>` : ""}${p.category ? `<category>${esc(p.category)}</category>` : ""}<description>${esc(postDescription(p))}</description></item>`,
    )
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Golden Pearl Defense Systems Blog</title><link>${ORIGIN}/blog</link><description>News, insights and engineering notes from Golden Pearl Defense Systems.</description><language>en-in</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, s-maxage=600" } });
}
