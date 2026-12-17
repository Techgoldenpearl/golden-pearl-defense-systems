import type { BlogPost } from "./schemas";

export const readingMinutes = (content: string) => Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / 200));

export const tagsOf = (p: Pick<BlogPost, "tags">) =>
  String(p.tags ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

export const longDate = (iso: string) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "");

/** What the blog post's address and search snippet look like to Google. */
export const postTitle = (p: Pick<BlogPost, "seoTitle" | "title">) => p.seoTitle || p.title;
export const postDescription = (p: Pick<BlogPost, "seoDescription" | "excerpt" | "content">) => p.seoDescription || p.excerpt || p.content.replace(/[#*>\[\]\-]/g, "").replace(/\s+/g, " ").trim().slice(0, 155);
