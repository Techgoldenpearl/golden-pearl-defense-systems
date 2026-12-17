import type { ReactNode } from "react";
import { slugify } from "@/lib/schemas";

/**
 * Turns the plain text written in the admin panel into an article, without ever putting raw HTML on the page:
 * ## and ### headings, - bullets, 1. numbered points, > quotes, blank-line paragraphs, **bold**, *italic*,
 * [links](https://…) and [image 1] placeholders for the pictures added to the post.
 */

const safeHref = (url: string) => (/^(https?:\/\/|\/(?!\/)|mailto:|tel:)/i.test(url) ? url : "");

function inline(text: string, key: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\))/g).map((part, i) => {
    const k = `${key}-${i}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={k} className="font-semibold text-bone">{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={k}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return link[1];
      const external = /^https?:\/\//i.test(href);
      return (
        <a key={k} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="text-gold underline decoration-gold/40 underline-offset-4 transition-colors hover:text-gold-hi">
          {link[1]}
        </a>
      );
    }
    return part;
  });
}

export default function Article({ content, images, title }: { content: string; images: string[]; title: string }) {
  const blocks = content.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const out = blocks.map((block, i) => {
    const key = `b${i}`;
    const lines = block.split("\n").map((l) => l.trim());

    const img = /^\[image (\d+)\]$/i.exec(block);
    if (img) {
      const src = images[Number(img[1]) - 1];
      if (!src) return null;
      return (
        <figure key={key} className="my-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={`${title}, picture ${img[1]}`} loading="lazy" className="w-full border border-white/15" />
        </figure>
      );
    }
    const h = /^(#{1,3})\s+(.+)$/.exec(lines[0]);
    if (h && lines.length === 1) {
      const text = h[2];
      return h[1].length >= 3 ? (
        <h3 key={key} id={slugify(text)} className="display mt-10 text-xl text-bone md:text-2xl">
          {text}
        </h3>
      ) : (
        <h2 key={key} id={slugify(text)} className="display mt-14 text-2xl text-bone md:text-[2rem]">
          {text}
        </h2>
      );
    }
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      return (
        <ul key={key} className="my-6 list-disc space-y-2 pl-6 marker:text-gold">
          {lines.map((l, j) => (
            <li key={j}>{inline(l.replace(/^[-*•]\s+/, ""), `${key}-${j}`)}</li>
          ))}
        </ul>
      );
    }
    if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
      return (
        <ol key={key} className="my-6 list-decimal space-y-2 pl-6 marker:text-gold">
          {lines.map((l, j) => (
            <li key={j}>{inline(l.replace(/^\d+[.)]\s+/, ""), `${key}-${j}`)}</li>
          ))}
        </ol>
      );
    }
    if (lines.every((l) => l.startsWith(">"))) {
      return (
        <blockquote key={key} className="my-8 border-l-2 border-gold pl-6 text-xl italic leading-relaxed text-bone">
          {inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "), key)}
        </blockquote>
      );
    }
    // A heading line followed by text in the same block: heading first, then the paragraph.
    if (h) {
      return (
        <div key={key}>
          <h2 id={slugify(h[2])} className="display mt-14 text-2xl text-bone md:text-[2rem]">
            {h[2]}
          </h2>
          <p className="mt-5">{inline(lines.slice(1).join(" "), key)}</p>
        </div>
      );
    }
    return (
      <p key={key} className="my-5">
        {inline(lines.join(" "), key)}
      </p>
    );
  });
  return <div className="text-lg leading-[1.8] text-bone/90">{out}</div>;
}
