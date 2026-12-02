import Link from "next/link";
import { categories, company, companyLinks, imageCredits } from "@/data/site";
import type { Settings } from "@/lib/schemas";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round", vectorEffect: "non-scaling-stroke" } as const;

/** What we build, in single lines, drawn large and faint into the footer's background. */
const LINE_ART = [
  {
    name: "Drone",
    w: 120,
    svg: (
      <g {...stroke}>
        <rect x="48" y="26" width="24" height="12" rx="3" />
        <path d="M48 32H22M72 32h26" />
        <path d="M22 32v-6M98 32v-6" />
        <ellipse cx="22" cy="24" rx="16" ry="3" />
        <ellipse cx="98" cy="24" rx="16" ry="3" />
        <path d="M54 38l-4 8M66 38l4 8M48 46h8M64 46h8" />
      </g>
    ),
  },
  {
    name: "VTOL aircraft",
    w: 150,
    svg: (
      <g {...stroke}>
        <path d="M8 36h92c14 0 24-3 36-10" />
        <path d="M8 36c0-4 6-6 14-6h78" />
        <path d="M36 30l-6-14h22l-2 14M110 30l-4-12h14" />
        <path d="M70 30V16M70 16h26" />
        <circle cx="30" cy="16" r="3" />
        <circle cx="120" cy="18" r="3" />
      </g>
    ),
  },
  {
    name: "Interceptor missile",
    w: 150,
    svg: (
      <g {...stroke}>
        <path d="M10 32h98c10 0 18-2 24-6-6-4-14-6-24-6H10z" />
        <path d="M30 20l-10-8h22l6 8M30 44l-10 8h22l6-8M104 20l10-6M104 44l10 6" />
        <path d="M10 26v12" />
        <circle cx="130" cy="26" r="1.5" />
      </g>
    ),
  },
  {
    name: "Flight controller",
    w: 92,
    svg: (
      <g {...stroke}>
        <rect x="16" y="8" width="60" height="60" rx="4" />
        <rect x="36" y="28" width="20" height="20" rx="2" />
        <circle cx="22" cy="14" r="2" />
        <circle cx="70" cy="14" r="2" />
        <circle cx="22" cy="62" r="2" />
        <circle cx="70" cy="62" r="2" />
        <path d="M36 32h-8M36 44h-8M56 32h8M56 44h8M40 28v-8M52 28v-8M40 48v8M52 48v8" />
      </g>
    ),
  },
];

export default function Footer({ settings }: { settings: Settings }) {
  const company2 = [...companyLinks, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }];
  const social = [
    { label: "LinkedIn", href: settings.linkedinUrl },
    { label: "Instagram", href: settings.instagramUrl },
  ].filter((s) => s.href);

  return (
    <footer className="dark-zone relative overflow-hidden border-t border-white/15 bg-coal">
      {/* What we build, drawn large and faint behind the columns */}
      <div className="pointer-events-none absolute inset-0 text-gold/[0.13]" aria-hidden="true">
        <svg viewBox="0 0 150 76" className="absolute bottom-[26%] left-[-2%] w-[32rem] max-w-[70vw] -rotate-6">{LINE_ART[2].svg}</svg>
        <svg viewBox="0 0 120 76" className="absolute right-[4%] top-[5%] hidden w-[22rem] rotate-3 lg:block">{LINE_ART[0].svg}</svg>
        <svg viewBox="0 0 150 76" className="absolute bottom-[24%] right-[-3%] w-[30rem] max-w-[62vw] -rotate-3 md:bottom-[28%]">{LINE_ART[1].svg}</svg>
      </div>

      <div className="shell relative grid grid-cols-1 gap-12 py-20 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_1.1fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-full.png" alt={`${company.name} logo`} width={190} height={190} className="-ml-4 h-44 w-auto" />
        </div>

        <div>
          <h3 className="label text-gold">Products</h3>
          <ul className="mt-6 space-y-3">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/products/${c.slug}`} className="text-bone/95 transition-colors hover:text-gold">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="label text-gold">Store</h3>
          <ul className="mt-6 space-y-3">
            <li>
              <Link href="/store" className="text-bone/95 transition-colors hover:text-gold">
                Shop core electronics
              </Link>
            </li>
            <li>
              <Link href="/store/checkout" className="text-bone/95 transition-colors hover:text-gold">
                Cart &amp; checkout
              </Link>
            </li>
          </ul>
          <h3 className="label mt-10 text-gold">Follow</h3>
          <ul className="mt-6 space-y-3">
            {social.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-bone/95 transition-colors hover:text-gold">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          {/* The flight controller drawing, in the room under this column */}
          <svg viewBox="0 0 92 76" className="mt-8 hidden w-[9rem] rotate-12 text-gold/[0.13] lg:block" aria-hidden="true">
            {LINE_ART[3].svg}
          </svg>
        </div>

        <div>
          <h3 className="label text-gold">Company</h3>
          <ul className="mt-6 space-y-3">
            {company2.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-bone/95 transition-colors hover:text-gold">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="label text-gold">Contact</h3>
          <ul className="mt-6 space-y-3 text-bone/95">
            <li>{settings.address}</li>
            <li>
              <a href={`tel:+91${settings.phone}`} className="transition-colors hover:text-gold">
                {settings.phoneDisplay}
              </a>
            </li>
            <li>
              <a href={`mailto:${settings.email}`} className="break-all transition-colors hover:text-gold">
                {settings.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Oversized wordmark */}
      <div className="pointer-events-none relative select-none overflow-hidden" aria-hidden="true">
        <p className="display -mb-[0.16em] whitespace-nowrap text-center text-[8.6vw] leading-none text-white/[0.04]">Golden Pearl</p>
      </div>

      <div className="relative border-t border-white/15 bg-coal">
        <div className="shell flex flex-col gap-3 py-6 md:flex-row md:items-center md:justify-between">
          <p className="label text-ash">
            © {company.year} {company.name}. All rights reserved.
          </p>
          <p className="label text-ash">Specifications are indicative and subject to change.</p>
        </div>
        <div className="shell pb-6">
          <p className="text-xs leading-relaxed text-ash/80">Photography: {imageCredits.join(" · ")}. Institution logos and photographs belong to their respective institutions.</p>
        </div>
      </div>
    </footer>
  );
}
