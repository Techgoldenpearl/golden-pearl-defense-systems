"use client";

import { useEffect } from "react";
import Script from "next/script";
import type { SocialPost } from "@/lib/schemas";
import { useSettings } from "./SiteContext";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "./ui";

declare global {
  interface Window {
    instgrm?: { Embeds: { process: () => void } };
  }
}

/** Turns any LinkedIn post link into the address of its official embed, or "" if it is not a post link. */
export function linkedinEmbed(url: string) {
  const urn = url.match(/urn:li:(?:activity|share|ugcPost):\d+/)?.[0];
  if (urn) return `https://www.linkedin.com/embed/feed/update/${urn}`;
  const m = url.match(/(activity|ugcPost|share)[-:](\d{8,})/);
  return m ? `https://www.linkedin.com/embed/feed/update/urn:li:${m[1]}:${m[2]}` : "";
}

const isInstagramPost = (url: string) => /instagram\.com\/(p|reel|tv)\//.test(url);

type Network = "instagram" | "linkedin" | "youtube" | "facebook";

/** The filled marks. Instagram's is drawn in lines instead, see Glyph. */
const MARK: Record<Exclude<Network, "instagram">, string> = {
  linkedin: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.83-1.85 3.76-1.85 4.02 0 4.76 2.4 4.76 5.53V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84s-2 1.35-2 2.75V21h-4V9.75Z",
  youtube: "M22.5 7.2a2.8 2.8 0 0 0-2-2C18.8 4.75 12 4.75 12 4.75s-6.8 0-8.5.45a2.8 2.8 0 0 0-2 2A29 29 0 0 0 1.05 12c0 1.62.15 3.24.45 4.8a2.8 2.8 0 0 0 2 2c1.7.45 8.5.45 8.5.45s6.8 0 8.5-.45a2.8 2.8 0 0 0 2-2c.3-1.56.45-3.18.45-4.8s-.15-3.24-.45-4.8ZM9.75 15.3V8.7l5.75 3.3-5.75 3.3Z",
  facebook: "M13.6 21.5v-8.35h2.8l.42-3.25H13.6V7.83c0-.94.26-1.58 1.61-1.58h1.72V3.34a23 23 0 0 0-2.5-.13c-2.48 0-4.18 1.51-4.18 4.3V9.9H7.45v3.25h2.8v8.35h3.35Z",
};

function Glyph({ network, className = "" }: { network: Network; className?: string }) {
  return network === "instagram" ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d={MARK[network]} />
    </svg>
  );
}

const CHANNEL = {
  instagram: { name: "Instagram", line: "Flight tests, bench runs and new hardware as it leaves the workshop.", cta: "Follow on Instagram" },
  linkedin: { name: "LinkedIn", line: "Company news, hiring and partnerships.", cta: "Follow on LinkedIn" },
  youtube: { name: "YouTube", line: "All our videos, in one place.", cta: "Watch on YouTube" },
  facebook: { name: "Facebook", line: "News and updates from the company.", cta: "Follow on Facebook" },
};

/** Shown for a network that has no posts added yet: a link to the page itself. */
function ProfileCard({ network, href, handle }: { network: Network; href: string; handle: string }) {
  const c = CHANNEL[network];
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="bracket group relative flex items-center gap-5 border border-white/15 bg-panel p-5 transition-colors duration-500 hover:border-gold/70 md:gap-6 md:p-6">
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-ink md:h-[4.5rem] md:w-[4.5rem]">
        <span className="absolute -inset-1.5 rounded-full border border-dashed border-gold/50 [animation:spin_18s_linear_infinite]" />
        <Glyph network={network} className="h-7 w-7 text-gold" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold leading-tight text-bone [overflow-wrap:anywhere] md:text-xl">{handle}</span>
        <span className="mt-1.5 block text-sm text-bone/90">{c.line}</span>
        <span className="label mt-3 inline-flex items-center gap-2 text-gold transition-colors group-hover:text-gold-hi">
          {c.cta} <Arrow className="transition-transform duration-500 group-hover:translate-x-1.5" />
        </span>
      </span>
    </a>
  );
}

/** Instagram and LinkedIn posts, side by side, then the YouTube and Facebook pages. Posts are chosen in the admin panel. */
export default function Social({ posts, index = "05" }: { posts: SocialPost[]; index?: string }) {
  const s = useSettings();
  const insta = posts.filter((p) => p.network === "instagram" && isInstagramPost(p.url)).slice(0, 3);
  const linked = posts
    .filter((p) => p.network === "linkedin")
    .map((p) => ({ ...p, embed: linkedinEmbed(p.url) }))
    .filter((p) => p.embed)
    .slice(0, 3);
  const instaEmbeds = insta.length > 0 || s.instagramProfileEmbed;

  // Instagram's script scans the page once when it loads; scan again when this section mounts later.
  useEffect(() => {
    if (instaEmbeds) window.instgrm?.Embeds.process();
  }, [instaEmbeds, insta.length]);

  const column = "min-w-0 space-y-5";
  const head = (network: Network, href: string) => (
    <div className="flex items-center justify-between border-b border-white/15 pb-4">
      <span className="flex items-center gap-3 text-bone">
        <Glyph network={network} className="h-6 w-6 text-gold" />
        <span className="display text-lg">{CHANNEL[network].name}</span>
      </span>
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 text-gold hover:text-gold-hi">
          Follow <Arrow />
        </a>
      )}
    </div>
  );

  return (
    <section className="grid-bg relative overflow-hidden border-t border-white/15 bg-ink py-20 md:py-24">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,var(--color-ink)_85%)]" />
      <div className="shell relative">
        <SectionLabel index={index}>Latest from us</SectionLabel>
        <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Follow", <span key="g" className="gold-text">the build</span>]} />

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-12">
          <Reveal className={column}>
            {head("linkedin", s.linkedinUrl)}
            {linked.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-sm bg-[#fff]">
                <iframe src={p.embed} title="LinkedIn post" loading="lazy" className="block h-[560px] w-full border-0" allowFullScreen />
              </div>
            ))}
            {linked.length === 0 && <ProfileCard network="linkedin" href={s.linkedinUrl} handle="Golden Pearl Defense Systems" />}
          </Reveal>

          <Reveal delay={140} className={column}>
            {head("instagram", s.instagramUrl)}
            {insta.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-sm bg-[#fff]">
                <blockquote className="instagram-media" data-instgrm-permalink={p.url.split("?")[0]} data-instgrm-version="14" style={{ margin: 0, width: "100%", minWidth: 280, border: 0 }}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="block p-6 text-center text-sm text-black">
                    View this post on Instagram
                  </a>
                </blockquote>
              </div>
            ))}
            {insta.length === 0 && s.instagramProfileEmbed && (
              <div className="overflow-hidden rounded-sm bg-[#fff]">
                <blockquote className="instagram-media" data-instgrm-permalink={`${s.instagramUrl}?utm_source=ig_embed`} data-instgrm-version="14" style={{ margin: 0, width: "100%", minWidth: 280, border: 0 }}>
                  <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" className="block p-6 text-center text-sm text-black">
                    View @{s.instagramHandle} on Instagram
                  </a>
                </blockquote>
              </div>
            )}
            {!instaEmbeds && <ProfileCard network="instagram" href={s.instagramUrl} handle={`@${s.instagramHandle}`} />}
            {instaEmbeds && <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" onReady={() => window.instgrm?.Embeds.process()} />}
          </Reveal>

          {s.youtubeUrl && (
            <Reveal className={column}>
              {head("youtube", s.youtubeUrl)}
              <ProfileCard network="youtube" href={s.youtubeUrl} handle="Golden Pearl Defense Systems" />
            </Reveal>
          )}
          {s.facebookUrl && (
            <Reveal delay={140} className={column}>
              {head("facebook", s.facebookUrl)}
              <ProfileCard network="facebook" href={s.facebookUrl} handle="Golden Pearl Defense Systems" />
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
