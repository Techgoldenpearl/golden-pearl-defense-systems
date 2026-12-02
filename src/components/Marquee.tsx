import { categories, company } from "@/data/site";

export default function Marquee() {
  const items = [...categories.map((c) => c.name), company.tagline];
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden}>
      {items.map((name, i) => (
        <span key={name} className="flex items-center">
          <span className={`display px-8 text-2xl md:text-4xl ${i % 2 ? "text-transparent [-webkit-text-stroke:1px_rgba(212,164,55,0.55)]" : "text-bone/95"}`}>{name}</span>
          <svg width="18" height="18" viewBox="0 0 18 18" className="text-gold" aria-hidden="true">
            <circle cx="9" cy="9" r="3" fill="currentColor" />
            <path d="M9 0v4M9 14v4M0 9h4M14 9h4" stroke="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative overflow-hidden border-y border-white/15 bg-coal py-7">
      <div className="marquee-track">
        {row(false)}
        {row(true)}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-coal to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-coal to-transparent" />
    </div>
  );
}
