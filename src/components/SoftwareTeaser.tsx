"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import type { Category } from "@/data/site";
import { countWord } from "@/lib/texts";
import { useCatalogue } from "./SiteContext";
import { CtaBand } from "./PageHero";
import SceneSlot from "./SceneSlot";
import { Arrow, MaskedHeading, Reveal, Scramble, SectionLabel, Telemetry } from "./ui";

const ProductViewer = dynamic(() => import("@/three/ProductViewer"), { ssr: false });

/** Redacted line of text: a bar that hints at content without revealing it. */
function Redacted({ w }: { w: string }) {
  return <span className="block h-3 animate-pulse rounded-[1px] bg-white/14" style={{ width: w }} />;
}

/** The software line is named but not launched: show the names, mark them coming soon and give nothing else away. */
export default function SoftwareTeaser({ category }: { category: Category }) {
  const { software: softwareProjects } = useCatalogue();
  const COUNT = countWord(softwareProjects.length);
  const NAMES = softwareProjects.map((p) => p.name);
  const NAME_LIST = NAMES.length > 1 ? `${NAMES.slice(0, -1).join(", ")} and ${NAMES[NAMES.length - 1]}` : (NAMES[0] ?? "");
  return (
    <>
      <section className="dark-zone relative overflow-hidden bg-ink pt-[72px]">
        <div className="grid-bg absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_70%_45%,black_10%,transparent_70%)]" />
        <div className="relative lg:grid lg:min-h-[calc(100svh-72px)] lg:grid-cols-2">
          <div className="shell flex flex-col justify-center py-12 lg:!pr-8 lg:py-20">
            <Reveal>
              <Link href="/products" className="label group inline-flex items-center gap-3 text-ash transition-colors hover:text-gold">
                <Arrow className="rotate-180 !transform" /> All products
              </Link>
            </Reveal>
            <div className="label mt-10 flex items-center gap-3 text-gold">
              <span className="dot" />
              <Scramble text={`// Line ${category.index} / Coming soon`} />
            </div>
            <MaskedHeading as="h1" className="display mt-5 text-[clamp(2.1rem,5vw,4.5rem)]" lines={[`${COUNT} products.`, <span key="g" className="gold-text">Coming soon.</span>]} />
            <Reveal delay={200} className="mt-7 max-w-lg text-lg leading-relaxed text-bone/95">
              We are building {COUNT.toLowerCase()} software products: {NAME_LIST}. What each one does stays under wraps until launch, and we will share it here when they are ready.
            </Reveal>
            <Reveal delay={280}>
              <ul className="mt-8 flex max-w-lg flex-wrap gap-2">
                {softwareProjects.map((p) => (
                  <li key={p.code} className="label flex items-center gap-2 border border-gold/45 bg-gold/[0.07] px-3 py-2 text-bone">
                    <span className="text-gold">{p.code}</span> {p.name}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={360} className="mt-10 flex flex-wrap gap-3">
              <Link href="/contact" className="btn btn-gold">
                Ask to be notified <Arrow />
              </Link>
              <Link href="/products" className="btn btn-ghost">
                See what is available now <Arrow />
              </Link>
            </Reveal>
          </div>

          <div className="relative h-[58svh] min-h-[380px] border-t border-white/15 lg:h-auto lg:border-l lg:border-t-0">
            <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_55%,transparent_100%)]">
              <SceneSlot name="viewer" lead warm={() => import("@/three/ProductViewer")}>
                <ProductViewer slug="software" />
              </SceneSlot>
            </div>
            <div className="pointer-events-none absolute inset-0 p-5 md:p-8">
              <span className="label flex items-center gap-2 text-gold">
                <span className="dot" /> Coming soon
              </span>
              <div className="absolute inset-x-5 bottom-5 md:inset-x-8 md:bottom-8">
                <Telemetry lines={category.telemetry} className="text-bone/95" />
              </div>
              <span className="absolute left-3 top-3 h-4 w-4 border-l border-t border-gold/60" />
              <span className="absolute right-3 top-3 h-4 w-4 border-r border-t border-gold/60" />
              <span className="absolute bottom-3 left-3 h-4 w-4 border-b border-l border-gold/60" />
              <span className="absolute bottom-3 right-3 h-4 w-4 border-b border-r border-gold/60" />
            </div>
          </div>
        </div>
      </section>

      <section className="grid-bg relative bg-coal py-24 md:py-36">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-coal)_80%)]" />
        <div className="shell relative">
          <SectionLabel index="01">The line-up</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.6vw,4rem)]" lines={["Named.", <span key="g" className="gold-text">Not yet revealed.</span>]} />
          <div className="mt-14 grid grid-cols-1 gap-px bg-white/14 sm:grid-cols-2 xl:grid-cols-4">
            {softwareProjects.map((p, i) => (
              <Reveal key={p.code} delay={i * 110} className="bracket group relative flex flex-col bg-coal p-8 md:p-9">
                <div className="flex items-start justify-between gap-4">
                  <span className="display text-6xl text-white/10 transition-colors duration-500 group-hover:text-gold/70">{p.code}</span>
                  <span className="label flex items-center gap-2 border border-gold/50 px-2.5 py-1.5 text-gold">
                    <span className="dot" /> {p.status}
                  </span>
                </div>
                <h2 className="display mt-10 text-2xl leading-tight [overflow-wrap:anywhere] sm:text-[clamp(1.15rem,1.55vw,1.6rem)]">{p.name}</h2>
                <dl className="mt-7">
                  <dt className="label text-ash">Details</dt>
                  <dd className="mt-3 space-y-2">
                    {p.summary ? (
                      <p className="leading-relaxed text-bone/95">{p.summary}</p>
                    ) : (
                      <>
                        <Redacted w="92%" />
                        <Redacted w="74%" />
                        <Redacted w="48%" />
                      </>
                    )}
                  </dd>
                </dl>
                {p.link ? (
                  <a href={p.link} target="_blank" rel="noopener noreferrer" className="label mt-auto flex items-center gap-2 pt-9 text-gold hover:text-gold-hi">
                    Open <Arrow />
                  </a>
                ) : (
                  <p className="label mt-auto pt-9 text-ash">{p.summary ? p.status : "Shared at launch"}</p>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand kicker="Software" title={<>Be first to <span className="gold-text">see it.</span></>} text={NAME_LIST ? `Leave your details and we will tell you the day ${NAME_LIST} launch.` : "Leave your details and we will tell you the day our software launches."} cta="Ask to be notified" />
    </>
  );
}
