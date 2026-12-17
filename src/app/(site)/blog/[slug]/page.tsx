import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Article from "@/components/Article";
import { CtaBand } from "@/components/PageHero";
import { Arrow, Reveal } from "@/components/ui";
import { longDate, postDescription, postTitle, readingMinutes, tagsOf } from "@/lib/blog";
import { publishedPosts } from "@/server/store";

const ORIGIN = "https://www.goldenpearldefensesystems.com";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = (await publishedPosts()).find((p) => p.slug === slug);
  if (!post) return {};
  const title = postTitle(post);
  const description = postDescription(post);
  return {
    title,
    description,
    keywords: tagsOf(post),
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title, description, url: `/blog/${post.slug}`, publishedTime: post.date || undefined, authors: post.author ? [post.author] : undefined, tags: tagsOf(post), images: post.cover ? [{ url: post.cover, alt: post.coverAlt || post.title }] : ["/logo.jpg"] },
    twitter: { card: "summary_large_image", title, description, images: post.cover ? [post.cover] : ["/logo.jpg"] },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const posts = await publishedPosts();
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = posts.filter((p) => p.slug !== post.slug && (post.category ? p.category === post.category : true)).slice(0, 3);
  const tags = tagsOf(post);
  const url = `${ORIGIN}/blog/${post.slug}`;
  const abs = (u: string) => (u.startsWith("/") ? `${ORIGIN}${u}` : u);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: postDescription(post),
      image: post.cover ? [abs(post.cover)] : undefined,
      datePublished: post.date || undefined,
      dateModified: post.date || undefined,
      author: { "@type": post.author ? "Person" : "Organization", name: post.author || "Golden Pearl Defense Systems" },
      publisher: { "@type": "Organization", name: "Golden Pearl Defense Systems", logo: { "@type": "ImageObject", url: `${ORIGIN}/logo.jpg` } },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      keywords: tags.join(", ") || undefined,
      articleSection: post.category || undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: ORIGIN },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${ORIGIN}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />

      <header className="relative overflow-hidden bg-ink pt-[72px]">
        <div className="grid-bg absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_70%_30%,black_10%,transparent_70%)]" />
        <div className="shell relative max-w-4xl py-16 md:py-24">
          <nav aria-label="Breadcrumb" className="label flex flex-wrap items-center gap-2 text-ash">
            <Link href="/" className="transition-colors hover:text-gold">Home</Link>
            <span className="text-gold/60">/</span>
            <Link href="/blog" className="transition-colors hover:text-gold">Blog</Link>
          </nav>
          <p className="label mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-gold">
            {post.category && <span>{post.category}</span>}
            {post.date && <time dateTime={post.date} className="text-ash">{longDate(post.date)}</time>}
            <span className="text-ash">{readingMinutes(post.content)} min read</span>
          </p>
          <h1 className="display mt-6 text-[clamp(2rem,5vw,4rem)] leading-[1.08]">{post.title}</h1>
          {post.excerpt && <p className="mt-6 max-w-3xl text-xl leading-relaxed text-bone/90">{post.excerpt}</p>}
          {post.author && <p className="label mt-8 text-ash">By {post.author}</p>}
        </div>
      </header>

      <div className="bg-ink pb-20 md:pb-28">
        <article className="shell max-w-4xl">
          {post.cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.cover} alt={post.coverAlt || post.title} className="mb-12 w-full border border-white/15" />
          )}
          <div className="max-w-3xl">
            <Article content={post.content} images={post.images ?? []} title={post.title} />
            {tags.length > 0 && (
              <ul className="mt-14 flex flex-wrap gap-2 border-t border-white/15 pt-8" aria-label="Tags">
                {tags.map((tag) => (
                  <li key={tag} className="label border border-white/20 px-3 py-1.5 text-ash">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>
      </div>

      {related.length > 0 && (
        <section className="border-t border-white/15 bg-coal py-20 md:py-28">
          <div className="shell">
            <h2 className="display text-3xl md:text-4xl">Keep <span className="gold-text">reading</span></h2>
            <ul className="mt-12 grid grid-cols-1 gap-px bg-white/14 md:grid-cols-3">
              {related.map((p, i) => (
                <Reveal as="li" key={p.id} delay={i * 90} className="group relative bg-coal p-7 md:p-8">
                  <p className="label text-gold">{p.category || "Article"}{p.date ? <span className="text-ash"> · {longDate(p.date)}</span> : null}</p>
                  <h3 className="display mt-5 text-xl leading-tight">
                    <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0">
                      {p.title}
                    </Link>
                  </h3>
                  <span className="label mt-8 flex items-center gap-2 text-gold">
                    Read <Arrow />
                  </span>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      <CtaBand kicker="Next step" title={<>Talk to the <span className="gold-text">team that builds it.</span></>} text="Questions about anything you read here? Our engineers are happy to answer." />
    </>
  );
}
