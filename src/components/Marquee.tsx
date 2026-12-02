import { categories } from "@/data/site";

/** Make in India in the moving strip: the lion on a light plate (the mark is drawn for white), the words and the three colours. */
function MadeInIndia({ logo }: { logo: string }) {
  return (
    <span className="flex items-center gap-4 px-8">
      {logo && (
        <span className="flex h-11 items-center rounded-sm bg-[#fff] px-3 md:h-14">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} alt="Make in India" className="h-8 w-auto md:h-10" />
        </span>
      )}
      <span className="flex flex-col gap-2">
        <span className="display text-2xl leading-none text-bone/95 md:text-4xl">
          Made in <span className="gold-text">India</span>
        </span>
        <span className="tricolour h-[3px] w-full" aria-hidden="true" />
      </span>
    </span>
  );
}

const Mark = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" className="shrink-0 text-gold" aria-hidden="true">
    <circle cx="9" cy="9" r="3" fill="currentColor" />
    <path d="M9 0v4M9 14v4M0 9h4M14 9h4" stroke="currentColor" />
  </svg>
);

/** The strip under the hero: the six product lines, and Made in India between each run of them. */
export default function Marquee({ logo = "" }: { logo?: string }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {categories.map((c, i) => (
        <span key={c.slug} className="flex items-center">
          <span className={`display px-8 text-2xl md:text-4xl ${i % 2 ? "text-transparent [-webkit-text-stroke:1px_rgba(212,164,55,0.55)]" : "text-bone/95"}`}>{c.name}</span>
          <Mark />
        </span>
      ))}
      <MadeInIndia logo={logo} />
      <Mark />
    </div>
  );
  return (
    <div className="relative overflow-hidden border-y border-white/15 bg-coal py-6">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-coal to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-coal to-transparent" />
    </div>
  );
}
