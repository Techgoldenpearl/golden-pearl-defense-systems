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

function Glyph({ network, className = "" }: { network: "instagram" | "linkedin"; className?: string }) {
  return network === "instagram" ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.83-1.85 3.76-1.85 4.02 0 4.76 2.4 4.76 5.53V21h-4v-5.2c0-1.24-.02-2.84-1.73-2.84s-2 1.35-2 2.75V21h-4V9.75Z" />
    </svg>
  );
}

const STILLS = ["drones", "core-electronics", "counter-drone", "drone-factory", "test-equipment", "software"];
const CHANNEL = {
  instagram: { name: "Instagram", topics: ["Flight tests", "Workshop", "New hardware"], cta: "Follow on Instagram" },
  linkedin: { name: "LinkedIn", topics: ["Company news", "Hiring", "Partnerships"], cta: "Follow on LinkedIn" },
};

/**
 * Shown for a network that has no posts added yet: a link to the page itself.
 * The moving strip is our own product renders, there as decoration, not as posts.
 */
function ProfileCard({ network, href, handle }: { network: "instagram" | "linkedin"; href: string; handle: string }) {
  const c = CHANNEL[network];
  const stills = network === "instagram" ? STILLS : [...STILLS].reverse();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="dark-zone bracket group relative block overflow-hidden border border-white/15 bg-panel transition-colors duration-500 hover:border-gold/70">
      <div className="relative h-44 overflow-hidden border-b border-white/15 bg-black md:h-52" aria-hidden="true">
        <div className={`marquee-track h-full [animation-duration:46s] ${network === "linkedin" ? "[animation-direction:reverse]" : ""}`}>
          {[...stills, ...stills].map((slug, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`/images/lines/${slug}.webp`} alt="" loading="lazy" className="h-full w-auto shrink-0 border-r border-white/15 object-cover opacity-80 transition-opacity duration-700 group-hover:opacity-100" />
          ))}
        </div>
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--color-panel)_0%,transparent_18%,transparent_82%,var(--color-panel)_100%)]" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-panel to-transparent" />
      </div>

      <div className="relative px-7 pb-9 md:px-10">
        <span className="relative -mt-10 flex h-20 w-20 items-center justify-center rounded-full border border-gold/60 bg-ink">
          <span className="absolute -inset-1.5 rounded-full border border-dashed border-gold/50 [animation:spin_18s_linear_infinite]" />
          <Glyph network={network} className="h-8 w-8 text-gold" />
        </span>
        <p className="mt-6 text-xl font-bold text-bone [overflow-wrap:anywhere] md:text-2xl">{handle}</p>
        <p className="mt-3 text-bone">Our newest posts are on {c.name}.</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {c.topics.map((t) => (
            <li key={t} className="label border border-white/20 px-3 py-1.5 text-bone">
              {t}
            </li>
          ))}
        </ul>
        <span className="btn btn-gold mt-8">
          {c.cta} <Arrow />
        </span>
      </div>
    </a>
  );
}

/** Instagram and LinkedIn posts, side by side. Posts are chosen in the admin panel. */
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

  const column = "min-w-0 space-y-6";
  const head = (network: "instagram" | "linkedin", href: string) => (
    <div className="flex items-center justify-between border-b border-white/15 pb-4">
      <span className="flex items-center gap-3 text-bone">
        <Glyph network={network} className="h-6 w-6 text-gold" />
        <span className="display text-lg">{network === "instagram" ? "Instagram" : "LinkedIn"}</span>
      </span>
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" className="label flex items-center gap-2 text-gold hover:text-gold-hi">
          Follow <Arrow />
        </a>
      )}
    </div>
  );

  return (
    <section className="grid-bg relative overflow-hidden border-t border-white/15 bg-ink py-24 md:py-32">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,var(--color-ink)_85%)]" />
      <div className="shell relative">
        <SectionLabel index={index}>Latest from us</SectionLabel>
        <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Follow", <span key="g" className="gold-text">the build.</span>]} />
        <Reveal className="mt-6 max-w-xl text-bone/95">Flight tests, bench runs and new hardware as it leaves the workshop.</Reveal>

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal className={column}>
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

          <Reveal delay={140} className={column}>
            {head("linkedin", s.linkedinUrl)}
            {linked.map((p) => (
              <div key={p.id} className="overflow-hidden rounded-sm bg-[#fff]">
                <iframe src={p.embed} title="LinkedIn post" loading="lazy" className="block h-[560px] w-full border-0" allowFullScreen />
              </div>
            ))}
            {linked.length === 0 && <ProfileCard network="linkedin" href={s.linkedinUrl} handle="Golden Pearl Defense Systems" />}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
