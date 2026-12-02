import Link from "next/link";
import { categories, company, companyLinks, imageCredits } from "@/data/site";
import type { Settings } from "@/lib/schemas";

export default function Footer({ settings }: { settings: Settings }) {
  const company2 = [...companyLinks, { label: "Careers", href: "/careers" }, { label: "Contact", href: "/contact" }];
  const social = [
    { label: "LinkedIn", href: settings.linkedinUrl },
    { label: "Instagram", href: settings.instagramUrl },
  ].filter((s) => s.href);

  return (
    <footer className="dark-zone relative overflow-hidden border-t border-white/15 bg-coal">
      <div className="shell grid grid-cols-1 gap-12 py-20 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr_1.1fr]">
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
      <div className="pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <p className="display -mb-[0.16em] whitespace-nowrap text-center text-[8.6vw] leading-none text-white/[0.04]">Golden Pearl</p>
      </div>

      <div className="border-t border-white/15">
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
