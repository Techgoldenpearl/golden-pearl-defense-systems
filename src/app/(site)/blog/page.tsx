import Link from "next/link";
import PageHero, { CtaBand } from "@/components/PageHero";
import { Arrow, Reveal } from "@/components/ui";
import { headingLines } from "@/lib/rich";
import { longDate, postDescription, readingMinutes } from "@/lib/blog";
import { getPage, seoFor } from "@/server/page";
import { publishedPosts } from "@/server/store";

export const generateMetadata = () => seoFor("blog", "/blog");

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ t }, all, { category }] = await Promise.all([getPage(), publishedPosts(), searchParams]);
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))];
  const posts = category ? all.filter((p) => p.category === category) : all;

  const ld = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${t("blog.seoTitle")} | Golden Pearl Defense Systems`,
    description: t("blog.seoDescription"),
    url: "https://www.goldenpearldefensesystems.com/blog",
    blogPost: all.slice(0, 20).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `https://www.goldenpearldefensesystems.com/blog/${p.slug}`, datePublished: p.date })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHero crumbs={[{ label: "Blog" }]} label="Blog" lines={headingLines(t("blog.title"))} intro={t("blog.intro")} />

      <section className="bg-ink py-20 md:py-28">
        <div className="shell">
          {categories.length > 1 && (
            <nav aria-label="Categories" className="mb-12 flex flex-wrap gap-2">
              <Link href="/blog" className={`label border px-3 py-2 transition-colors ${!category ? "border-gold bg-gold/10 text-gold" : "border-white/20 text-ash hover:border-gold hover:text-gold"}`}>
                All
              </Link>
              {categories.map((c) => (
                <Link key={c} href={`/blog?category=${encodeURIComponent(c)}`} className={`label border px-3 py-2 transition-colors ${category === c ? "border-gold bg-gold/10 text-gold" : "border-white/20 text-ash hover:border-gold hover:text-gold"}`}>
                  {c}
                </Link>
              ))}
            </nav>
          )}

          {posts.length === 0 ? (
            <Reveal className="max-w-2xl text-lg leading-relaxed text-bone/95">{t("blog.empty")}</Reveal>
          ) : (
            <div className="grid grid-cols-1 gap-px bg-white/14 md:grid-cols-2 xl:grid-cols-3">
              {posts.map((p, i) => (
                <Reveal key={p.id} delay={(i % 3) * 90} className="group relative flex flex-col bg-ink">
                  <article className="flex h-full flex-col">
                    <div className="relative aspect-[16/9] overflow-hidden border-b border-white/15 bg-coal">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover} alt={p.coverAlt || p.title} loading={i < 3 ? "eager" : "lazy"} className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105" />
                      ) : (
                        <div className="grid-bg flex h-full items-center justify-center">
                          <span className="display text-5xl text-white/10">GP</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-7 md:p-8">
                      <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-gold">
                        {p.category && <span>{p.category}</span>}
                        {p.date && <time dateTime={p.date} className="text-ash">{longDate(p.date)}</time>}
                        <span className="text-ash">{readingMinutes(p.content)} min read</span>
                      </p>
                      <h2 className="display mt-5 text-xl leading-tight md:text-2xl">
                        <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0">
                          {p.title}
                        </Link>
                      </h2>
                      <p className="mt-4 leading-relaxed text-ash">{postDescription(p)}</p>
                      <span className="label mt-auto flex items-center gap-2 pt-8 text-gold">
                        Read the article <Arrow />
                      </span>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaBand kicker="Questions" title={<>{headingLines(t("blog.cta.title"))}</>} text={t("blog.cta.text")} />
    </>
  );
}
