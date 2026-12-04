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
    // A quad-plane seen from above: slim fuselage, a swept main wing, two booms with a lift rotor at each end, a tail.
    name: "VTOL aircraft",
    w: 160,
    svg: (
      <g {...stroke}>
        <path d="M152 38c-10-5-22-8-38-8H30c-7 0-11 3-13 8 2 5 6 8 13 8h84c16 0 28-3 38-8z" />
        <path d="M60 30L52 4h28l-5 26M60 46l-8 26h28l-5-26" />
        <path d="M24 30l-6-14h16l-2 14M24 46l-6 14h16l-2-14" />
        <path d="M36 11h74M36 65h74" />
        <circle cx="36" cy="11" r="7" />
        <circle cx="110" cy="11" r="7" />
        <circle cx="36" cy="65" r="7" />
        <circle cx="110" cy="65" r="7" />
        <path d="M31 6l10 10M105 16l10-10M31 70l10-10M105 60l10 10" />
        <circle cx="122" cy="38" r="2" />
        <path d="M152 38h5" />
      </g>
    ),
  },
  {
    // An interceptor in profile: ogive nose with a seeker, canards, swept tail fins on the body, a nozzle and its exhaust.
    name: "Interceptor missile",
    w: 160,
    svg: (
      <g {...stroke}>
        <path d="M18 31h96c14 0 26 3 36 7-10 4-22 7-36 7H18z" />
        <path d="M18 32l-6 2v8l6 2" />
        <path d="M22 31l7-16h14l-3 16M22 45l7 16h14l-3-16" />
        <path d="M24 38h20" />
        <path d="M100 31l4-7h8l-2 7M100 45l4 7h8l-2-7" />
        <path d="M46 31v14M112 31v14" strokeOpacity="0.6" />
        <circle cx="147" cy="38" r="1.3" />
        <path d="M10 35H6M9 38H2M10 41H6" />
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
  {
    // Flight software: a code window with a few lines and the </> mark.
    name: "Flight software",
    w: 96,
    svg: (
      <g {...stroke}>
        <rect x="8" y="10" width="80" height="56" rx="3" />
        <path d="M8 21h80" />
        <circle cx="15" cy="15.5" r="1.3" />
        <circle cx="21" cy="15.5" r="1.3" />
        <circle cx="27" cy="15.5" r="1.3" />
        <path d="M16 30h10M30 30h22M20 37h18M42 37h12M20 44h8M16 58h14M34 58h22" />
        <path d="M58 46l-6 5 6 5M74 46l6 5-6 5M70 44l-6 14" />
      </g>
    ),
  },
  {
    // Ground control: a screen with a map grid, a planned route through waypoints and the aircraft on it.
    name: "Ground control",
    w: 124,
    svg: (
      <g {...stroke}>
        <rect x="6" y="6" width="112" height="64" rx="3" />
        <path d="M6 27h112M6 48h112M43 6v64M80 6v64" strokeOpacity="0.45" />
        <path d="M18 60l20-16 16 6 14-22 18 10 16-14" strokeDasharray="3 3" />
        <circle cx="18" cy="60" r="2.2" />
        <circle cx="38" cy="44" r="2.2" />
        <circle cx="54" cy="50" r="2.2" />
        <circle cx="68" cy="28" r="2.2" />
        <path d="M86 32l3 7-4-1-4 1z" />
        <circle cx="102" cy="24" r="2.2" />
        <path d="M98 12h12M98 16h8" />
      </g>
    ),
  },
];

export default function Footer({ settings }: { settings: Settings }) {
  const company2: { label: string; href: string; disabled?: boolean }[] = [...companyLinks, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }];
  const social = [
    { label: "LinkedIn", href: settings.linkedinUrl },
    { label: "Instagram", href: settings.instagramUrl },
  ].filter((s) => s.href);

  return (
    <footer className="dark-zone relative overflow-hidden border-t border-white/15 bg-coal">
      {/* What we build, drawn large and faint behind the columns */}
      <div className="pointer-events-none absolute inset-0 text-gold/[0.13]" aria-hidden="true">
        <svg viewBox="0 0 160 76" className="absolute bottom-[26%] left-[1%] w-[28rem] max-w-[70vw] -rotate-6 2xl:w-[33rem]">{LINE_ART[2].svg}</svg>
        <svg viewBox="0 0 120 76" className="absolute right-[4%] top-[5%] hidden w-[22rem] rotate-3 lg:block">{LINE_ART[0].svg}</svg>
        <svg viewBox="0 0 160 76" className="absolute bottom-[18%] right-[1%] w-[22rem] max-w-[62vw] -rotate-6 2xl:w-[28rem]">{LINE_ART[1].svg}</svg>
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
                {n.disabled ? (
                  <span className="text-bone/95">{n.label}</span>
                ) : (
                  <Link href={n.href} className="text-bone/95 transition-colors hover:text-gold">
                    {n.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
          {/* The code window, in the room under this column */}
          <svg viewBox="0 0 96 76" className="mt-8 hidden w-[8.5rem] -rotate-6 text-gold/[0.13] lg:block" aria-hidden="true">
            {LINE_ART[4].svg}
          </svg>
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
          {/* The ground-control screen, in the room under this column */}
          <svg viewBox="0 0 124 76" className="mt-8 hidden w-[11rem] rotate-3 text-gold/[0.13] lg:block" aria-hidden="true">
            {LINE_ART[5].svg}
          </svg>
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
