import Link from "next/link";
import type { Settings } from "@/lib/schemas";
import VisionVisual from "./VisionVisual";
import { Arrow, MaskedHeading, Reveal, SectionLabel } from "./ui";

/**
 * The vision statement, edited from the admin panel. The words sit on the
 * plain page colour, at full contrast, with the picture beside them rather
 * than behind them.
 */
export function Vision({ settings, index = "01", cta1 = "About the company", cta2 = "Talk to us" }: { settings: Settings; index?: string; cta1?: string; cta2?: string }) {
  const devanagari = /[ऀ-ॿ]/.test(settings.visionTitle);
  return (
    <section className="relative overflow-hidden bg-ink py-24 md:py-32">
      <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_78%_38%,black_0%,transparent_62%)]" />

      <div className="shell relative">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div className="min-w-0">
            <SectionLabel index={index}>Our vision</SectionLabel>
            {/* The headline is the motto, राष्ट्ररक्षायै समर्पितम् ("dedicated to the defence of the nation"), set in the Sanskrit face; a Latin headline from the admin panel gets the display face. */}
            {devanagari ? (
              <MaskedHeading tall className="gold-text mt-8 font-[family-name:var(--font-tiro)] text-[clamp(2.6rem,5.4vw,5.2rem)] leading-[1.25] tracking-[0.01em]" lines={[<span key="m" lang="sa">{settings.visionTitle}</span>]} />
            ) : (
              <MaskedHeading className="display mt-8 text-[clamp(2rem,3.9vw,3.75rem)] text-bone" lines={[settings.visionTitle]} />
            )}
            {/* A short statement (the motto's English line) is set as a spaced caption; a longer one as a paragraph */}
            <Reveal delay={160} className="mt-8 flex items-start gap-5 md:mt-9">
              <span aria-hidden="true" className="mt-[0.55em] h-px w-10 shrink-0 bg-gradient-to-r from-gold to-gold/0 md:w-14" />
              {settings.vision.length <= 72 ? (
                <p className="display max-w-xl text-[clamp(1.05rem,1.9vw,1.55rem)] leading-snug tracking-[0.08em] text-bone">{settings.vision}</p>
              ) : (
                <p className="max-w-xl text-xl font-medium leading-relaxed text-bone md:text-[1.4rem]">{settings.vision}</p>
              )}
            </Reveal>
            <Reveal delay={260} className="mt-10 flex flex-wrap gap-3">
              <Link href="/about" className="btn btn-gold">
                {cta1} <Arrow />
              </Link>
              <Link href="/contact" className="btn btn-ghost">
                {cta2} <Arrow />
              </Link>
            </Reveal>
          </div>

          <Reveal delay={120} className="min-w-0">
            <VisionVisual />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
