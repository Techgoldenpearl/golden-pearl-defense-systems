/** The marks the company carries, in a moving strip under the hero. White versions, so the strip stays dark in both themes. */
const BADGES = [
  { src: "/images/badges/msme.png", alt: "MSME", size: "h-10 md:h-12" },
  { src: "/images/badges/make-in-india.png", alt: "Make in India", size: "h-10 md:h-12" },
  { src: "/images/badges/startup-india.png", alt: "Startup India", size: "h-6 md:h-7" },
];
const REPEAT = 4; // enough copies that the row is wider than any screen, so the loop never shows a gap

const Mark = () => (
  <svg width="16" height="16" viewBox="0 0 18 18" className="shrink-0 text-gold" aria-hidden="true">
    <circle cx="9" cy="9" r="3" fill="currentColor" />
    <path d="M9 0v4M9 14v4M0 9h4M14 9h4" stroke="currentColor" />
  </svg>
);

export default function Marquee() {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {Array.from({ length: REPEAT }).flatMap((_, r) =>
        BADGES.map((b, i) => (
          <span key={`${r}-${i}`} className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.src} alt={r === 0 && !hidden ? b.alt : ""} className={`mx-9 w-auto opacity-90 md:mx-12 ${b.size}`} />
            <Mark />
          </span>
        )),
      )}
    </div>
  );
  return (
    <div className="dark-zone relative overflow-hidden border-y border-white/15 bg-coal py-4 md:py-5" aria-label="Recognised under MSME, Make in India and Startup India">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-coal to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-coal to-transparent" />
    </div>
  );
}
