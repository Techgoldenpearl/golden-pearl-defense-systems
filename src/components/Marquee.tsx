/**
 * The marks the company carries, in a moving strip under the hero. The strip follows the theme; a logo whose
 * monochrome parts only read on one ground (white or black lettering) has a second file for the other theme.
 */
type Badge = { alt: string; size: string; src?: string; dark?: string; light?: string };
const BADGES: Badge[] = [
  { dark: "/images/badges/gem-dark.png", light: "/images/badges/gem-light.png", alt: "GeM portal support", size: "h-12 md:h-14" },
  { src: "/images/badges/make-in-india.png", alt: "Make in India", size: "h-12 md:h-14" },
  { src: "/images/badges/startup-india.png", alt: "Startup India", size: "h-8 md:h-9" },
  { dark: "/images/badges/msme-dark.png", light: "/images/badges/msme-light.png", alt: "MSME", size: "h-11 md:h-[3.25rem]" },
];
const REPEAT = 4; // enough copies that the row is wider than any screen, so the loop never shows a gap

const Mark = () => (
  <svg width="16" height="16" viewBox="0 0 18 18" className="shrink-0 text-gold" aria-hidden="true">
    <circle cx="9" cy="9" r="3" fill="currentColor" />
    <path d="M9 0v4M9 14v4M0 9h4M14 9h4" stroke="currentColor" />
  </svg>
);

/* eslint-disable @next/next/no-img-element */
function Logo({ b, alt }: { b: Badge; alt: string }) {
  const cls = `mx-9 w-auto md:mx-12 ${b.size}`;
  if (b.src) return <img src={b.src} alt={alt} className={cls} />;
  return (
    <>
      <img src={b.dark} alt={alt} className={`${cls} theme-dark-only`} />
      <img src={b.light} alt={alt} className={`${cls} theme-light-only`} />
    </>
  );
}

export default function Marquee() {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {Array.from({ length: REPEAT }).flatMap((_, r) =>
        BADGES.map((b, i) => (
          <span key={`${r}-${i}`} className="flex items-center">
            <Logo b={b} alt={r === 0 && !hidden ? b.alt : ""} />
            <Mark />
          </span>
        )),
      )}
    </div>
  );
  return (
    <div className="relative overflow-hidden border-y border-white/15 bg-coal py-4 md:py-5" aria-label="GeM portal support; recognised under Make in India, Startup India and MSME">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-coal to-transparent md:w-32" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-coal to-transparent md:w-32" />
    </div>
  );
}
