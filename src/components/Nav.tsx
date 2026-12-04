"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { categories, company, companyLinks, productHref, productsOf, softwareProjects } from "@/data/site";
import { useReady } from "@/lib/ready";
import { useCart, useSettings } from "./SiteContext";
import ThemeToggle from "./ThemeToggle";
import { Arrow } from "./ui";

type Menu = "products" | "company" | null;

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="9" height="6" viewBox="0 0 9 6" fill="none" aria-hidden="true" className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}>
      <path d="M1 1l3.5 3.5L8 1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function Nav() {
  const ready = useReady();
  const cart = useCart();
  const settings = useSettings();
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const [mobile, setMobile] = useState(false);
  const [section, setSection] = useState<string | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      setHidden(y > 400 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Any navigation closes whatever is open.
  useEffect(() => {
    setMenu(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMenu(null), setMobile(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [mobile]);

  const open = (m: Menu) => {
    window.clearTimeout(closeTimer.current);
    setMenu(m);
  };
  // A short grace period lets the pointer travel from the trigger to the panel.
  const closeSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenu(null), 140);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const linkCls = "label group relative flex items-center gap-2 py-2 transition-colors hover:text-bone";
  const underline = "absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-500 ease-[var(--ease-out-expo)]";
  const expanded = menu !== null || mobile;

  return (
    <>
      <header
        className={`site-header dark-zone fixed inset-x-0 top-0 z-50 transition-[transform,opacity,background-color,border-color] duration-700 ease-[var(--ease-out-expo)] ${
          ready ? "opacity-100" : "-translate-y-4 opacity-0"
        } ${hidden && !expanded ? "-translate-y-full" : ""} ${
          (solid || menu) && !mobile ? "border-b border-white/15 bg-ink/80 backdrop-blur-xl" : "border-b border-transparent"
        }`}
        onMouseLeave={closeSoon}
      >
        <div className="shell flex h-[72px] items-center justify-between">
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-3" aria-label={`${company.name} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" width={38} height={40} className="h-10 w-auto transition-transform duration-500 group-hover:scale-105" />
            <span className="leading-none min-[380px]:whitespace-nowrap">
              <span className="display block text-[0.68rem] tracking-[0.04em] text-bone min-[420px]:text-[0.82rem]">Golden Pearl</span>
              <span className="label mt-1 block text-[0.48rem] text-gold min-[420px]:text-[0.56rem]">Defense Systems</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex xl:gap-7 min-[1400px]:gap-9" aria-label="Primary">
            <Link href="/" className={`${linkCls} ${isActive("/") ? "text-bone" : "text-bone/95"}`} onMouseEnter={() => open(null)} aria-current={isActive("/") ? "page" : undefined}>
              Home
              <span className={`${underline} ${isActive("/") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
            </Link>
            <button
              type="button"
              className={`${linkCls} ${menu === "products" || isActive("/products") ? "text-bone" : "text-bone/95"}`}
              aria-expanded={menu === "products"}
              aria-controls="menu-products"
              onMouseEnter={() => open("products")}
              onFocus={() => open("products")}
              onClick={() => setMenu(menu === "products" ? null : "products")}
            >
              Products <Chevron open={menu === "products"} />
              <span className={`${underline} ${menu === "products" || isActive("/products") ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
            </button>
            <button
              type="button"
              className={`${linkCls} ${menu === "company" ? "text-bone" : "text-bone/95"}`}
              aria-expanded={menu === "company"}
              aria-controls="menu-company"
              onMouseEnter={() => open("company")}
              onFocus={() => open("company")}
              onClick={() => setMenu(menu === "company" ? null : "company")}
            >
              Company <Chevron open={menu === "company"} />
              <span className={`${underline} ${menu === "company" || companyLinks.some((l) => isActive(l.href)) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
            </button>
            {[
              { label: "Store", href: "/store" },
              { label: "Careers", href: "/careers" },
              { label: "Contact", href: "/contact" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className={`${linkCls} ${isActive(l.href) ? "text-bone" : "text-bone/95"}`} onMouseEnter={() => open(null)}>
                {l.label}
                <span className={`${underline} ${isActive(l.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <ThemeToggle />
            <button type="button" onClick={() => cart.setOpen(true)} className="relative flex h-11 w-11 items-center justify-center text-bone transition-colors hover:text-gold" aria-label={`Open cart, ${cart.count} ${cart.count === 1 ? "item" : "items"}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M3 4h2.5l2.2 11h10.6L20.5 7H7" />
                <circle cx="9.5" cy="19" r="1.4" />
                <circle cx="17" cy="19" r="1.4" />
              </svg>
              {cart.count > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[0.7rem] font-bold text-black">{cart.count}</span>}
            </button>
            {/* Left out between 1024 and 1280 px, where the full menu needs the room */}
            <Link href="/contact" className="btn btn-gold hidden !py-3 sm:inline-flex lg:hidden xl:inline-flex">
              Request Briefing <Arrow />
            </Link>
            <button
              type="button"
              className="relative flex h-11 w-11 items-center justify-center lg:hidden"
              aria-label={mobile ? "Close menu" : "Open menu"}
              aria-expanded={mobile}
              onClick={() => setMobile((v) => !v)}
            >
              <span className={`absolute h-px w-5 bg-bone transition-transform duration-300 ${mobile ? "rotate-45" : "-translate-y-1.5"}`} />
              <span className={`absolute h-px w-5 bg-bone transition-transform duration-300 ${mobile ? "-rotate-45" : "translate-y-1.5"}`} />
            </button>
          </div>
        </div>

        {/* Products mega menu */}
        <div
          id="menu-products"
          className={`absolute inset-x-0 top-full hidden origin-top border-b border-white/15 bg-ink transition-[opacity,transform,visibility] duration-300 ease-[var(--ease-out-expo)] lg:block ${
            menu === "products" ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
          }`}
          onMouseEnter={() => open("products")}
        >
          <div className="shell grid grid-cols-3 gap-x-10 gap-y-9 py-10 xl:grid-cols-6">
            {categories.map((c) => (
              <div key={c.slug}>
                <Link href={`/products/${c.slug}`} className="group block" tabIndex={menu === "products" ? 0 : -1}>
                  <span className="label text-gold">{c.index}</span>
                  <span className="display mt-2 block text-[0.95rem] leading-tight text-bone transition-colors group-hover:text-gold-hi">{c.name}</span>
                </Link>
                <ul className="mt-4 space-y-2 border-t border-white/16 pt-4">
                  {c.kind === "range" ? (
                    productsOf(c).map((p) => (
                      <li key={p.slug}>
                        <Link href={productHref(p.slug)} className="text-sm text-bone/95 transition-colors hover:text-gold" tabIndex={menu === "products" ? 0 : -1}>
                          {p.name}
                        </Link>
                      </li>
                    ))
                  ) : c.kind === "teaser" ? (
                    <>
                      {softwareProjects.map((p) => (
                        <li key={p.code} className="text-sm text-bone/95">
                          {p.name}
                        </li>
                      ))}
                      <li className="label pt-1 text-gold">Coming soon</li>
                    </>
                  ) : (
                    <li className="text-sm text-ash">Production line</li>
                  )}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/15">
            <div className="shell flex items-center justify-between py-4">
              <span className="label text-ash">Six product lines, one integrated stack</span>
              <Link href="/products" className="label flex items-center gap-2 text-gold hover:text-gold-hi" tabIndex={menu === "products" ? 0 : -1}>
                All products <Arrow />
              </Link>
            </div>
          </div>
        </div>

        {/* Company menu */}
        <div
          id="menu-company"
          className={`absolute inset-x-0 top-full hidden border-b border-white/15 bg-ink transition-[opacity,transform,visibility] duration-300 ease-[var(--ease-out-expo)] lg:block ${
            menu === "company" ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0"
          }`}
          onMouseEnter={() => open("company")}
        >
          <div className="shell grid grid-cols-4 gap-px py-10">
            {companyLinks.map((l, i) => {
              const body = (
                <>
                  <span className="label text-gold">0{i + 1}</span>
                  <span className="display mt-6 block text-lg text-bone transition-colors group-hover:text-gold-hi">{l.label}</span>
                  <span className="mt-2 block text-sm text-ash">{l.note}</span>
                </>
              );
              return l.disabled ? (
                <div key={l.href} className="bracket block cursor-default p-6">
                  {body}
                </div>
              ) : (
                <Link key={l.href} href={l.href} className="bracket group block p-6 transition-colors hover:bg-gold/[0.05]" tabIndex={menu === "company" ? 0 : -1}>
                  {body}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={`dark-zone grid-bg fixed inset-0 z-40 overflow-y-auto bg-ink px-6 pb-10 pt-24 transition-[clip-path] duration-700 ease-[var(--ease-out-expo)] lg:hidden ${
          mobile ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"
        }`}
        aria-hidden={!mobile}
        data-lenis-prevent
      >
        <nav aria-label="Mobile">
          <Link href="/" tabIndex={mobile ? 0 : -1} className="flex items-baseline gap-4 border-b border-white/16 py-5" aria-current={isActive("/") ? "page" : undefined}>
            <span className="label text-gold">01</span>
            <span className="display text-2xl">Home</span>
          </Link>

          {/* Products */}
          <button type="button" className="flex w-full items-baseline justify-between border-b border-white/16 py-5 text-left" onClick={() => setSection(section === "products" ? null : "products")} tabIndex={mobile ? 0 : -1} aria-expanded={section === "products"}>
            <span className="flex items-baseline gap-4">
              <span className="label text-gold">02</span>
              <span className="display text-2xl">Products</span>
            </span>
            <Chevron open={section === "products"} />
          </button>
          <div className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-expo)] ${section === "products" ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="overflow-hidden">
              <div className="space-y-6 border-b border-white/16 py-6 pl-10">
                {categories.map((c) => (
                  <div key={c.slug}>
                    <Link href={`/products/${c.slug}`} className="display text-base text-bone" tabIndex={mobile && section === "products" ? 0 : -1}>
                      {c.name}
                    </Link>
                    {c.kind === "range" && (
                      <ul className="mt-2 space-y-1.5">
                        {productsOf(c).map((p) => (
                          <li key={p.slug}>
                            <Link href={productHref(p.slug)} className="text-sm text-bone/95" tabIndex={mobile && section === "products" ? 0 : -1}>
                              {p.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
                <Link href="/products" className="label flex items-center gap-2 text-gold" tabIndex={mobile && section === "products" ? 0 : -1}>
                  All products <Arrow />
                </Link>
              </div>
            </div>
          </div>

          {/* Company */}
          <button type="button" className="flex w-full items-baseline justify-between border-b border-white/16 py-5 text-left" onClick={() => setSection(section === "company" ? null : "company")} tabIndex={mobile ? 0 : -1} aria-expanded={section === "company"}>
            <span className="flex items-baseline gap-4">
              <span className="label text-gold">03</span>
              <span className="display text-2xl">Company</span>
            </span>
            <Chevron open={section === "company"} />
          </button>
          <div className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-expo)] ${section === "company" ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
            <div className="overflow-hidden">
              <ul className="space-y-3 border-b border-white/16 py-6 pl-10">
                {companyLinks.map((l) => (
                  <li key={l.href}>
                    {l.disabled ? (
                      <span className="display text-base text-bone">{l.label}</span>
                    ) : (
                      <Link href={l.href} className="display text-base text-bone" tabIndex={mobile && section === "company" ? 0 : -1}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {[
            { label: "Store", href: "/store" },
            { label: "Careers", href: "/careers" },
            { label: "Contact", href: "/contact" },
          ].map((l, i) => (
            <Link key={l.href} href={l.href} tabIndex={mobile ? 0 : -1} className="flex items-baseline gap-4 border-b border-white/16 py-5">
              <span className="label text-gold">0{i + 4}</span>
              <span className="display text-2xl">{l.label}</span>
            </Link>
          ))}
        </nav>
        <div className="label mt-10 space-y-2 text-ash">
          <p>{settings.address}</p>
          <p className="text-gold">{company.tagline}</p>
        </div>
      </div>
    </>
  );
}
