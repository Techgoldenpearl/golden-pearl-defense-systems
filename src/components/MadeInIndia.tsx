"use client";

/**
 * The Made in India card beside the What-we-build heading. The Make in India
 * lion is set in Admin → Settings; it is drawn for a white background, so it
 * sits on a light plate. Inside a Reveal, so the bar draws on when it scrolls
 * into view.
 */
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
          <span className="flex h-16 shrink-0 items-center rounded-sm bg-[#fff] px-3 md:h-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="Make in India" className="h-11 w-auto md:h-14" />
          </span>
        )}
      </div>
      <span className="tricolour tricolour-draw relative mt-6 block h-1 w-full" aria-hidden="true" />
      <p className="relative mt-5 max-w-md leading-relaxed text-bone/90">Designed, built and tested in India: every board, airframe and line of code on this site is our own, so nothing we field depends on someone else&apos;s export licence.</p>
    </div>
  );
}
