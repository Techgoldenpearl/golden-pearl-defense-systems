"use client";

/**
 * "Made in India" in two sizes. The official Make in India logo is uploaded
 * from Admin → Settings (its use needs the programme's permission), so until
 * then the badge stands on the words and the three colours alone.
 */

const CLAIM = "Designed, built and tested in India";

/** A line under the hero copy. */
export function MadeInIndiaBadge({ logo }: { logo?: string }) {
  return (
    <div className="inline-flex max-w-full items-center gap-4 border border-white/15 bg-ink/55 py-3 pl-4 pr-5 backdrop-blur-sm">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt="Make in India" className="h-10 w-auto max-w-[6.5rem] object-contain" />
      ) : (
        <span className="display text-base leading-none text-bone">
          Made in <span className="gold-text">India</span>
        </span>
      )}
      <span className="h-8 w-px bg-white/15" />
      <span className="flex min-w-0 flex-col gap-2">
        <span className="label truncate text-bone">{logo ? "Made in India" : "Make in India"}</span>
        <span className="tricolour h-[3px] w-28" aria-hidden="true" />
      </span>
      <span className="hidden text-sm text-bone/85 md:block">{CLAIM}</span>
    </div>
  );
}

/** A card beside the What-we-build heading. Inside a Reveal, so the bar draws on when it scrolls into view. */
export function MadeInIndiaCard({ logo }: { logo?: string }) {
  return (
    <div className="bracket relative overflow-hidden border border-gold/30 bg-ink p-7 md:p-9">
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_100%_0%,black_0%,transparent_65%)]" />
      <div className="relative flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="label flex items-center gap-3 text-gold">
            <span className="dot" /> Make in India
          </p>
          <p className="display mt-5 text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.02] text-bone">
            Made in <span className="gold-text">India.</span>
            <br />
            Built in Indore.
          </p>
        </div>
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="Make in India" className="h-16 w-auto max-w-[9rem] shrink-0 object-contain md:h-20" />
        )}
      </div>
      <span className="tricolour tricolour-draw relative mt-6 block h-1 w-full" aria-hidden="true" />
      <p className="relative mt-5 max-w-md leading-relaxed text-bone/90">{CLAIM}: every board, airframe and line of code on this site is our own, so nothing we field depends on someone else&apos;s export licence.</p>
    </div>
  );
}
