"use client";

import { useEffect } from "react";
import Link from "next/link";
import { rupees } from "@/lib/schemas";
import { useCart } from "../SiteContext";
import { Arrow } from "../ui";

export type CartProduct = { slug: string; name: string; price: number; stock: number; image: string };

/** Quantity stepper shared by the cart and the product page. */
export function Qty({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  const b = "flex h-10 w-10 items-center justify-center text-lg text-bone transition-colors hover:bg-gold hover:text-black disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-bone";
  return (
    <div className="inline-flex items-center border border-white/25" role="group" aria-label={label}>
      <button type="button" className={b} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        −
      </button>
      <span className="w-10 text-center font-semibold tabular-nums text-bone" aria-live="polite">
        {value}
      </span>
      <button type="button" className={b} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        +
      </button>
    </div>
  );
}

/** Slide-over cart, available on every page from the navigation. */
export default function CartDrawer({ catalogue }: { catalogue: CartProduct[] }) {
  const cart = useCart();
  const rows = cart.lines.map((l) => ({ line: l, product: catalogue.find((p) => p.slug === l.slug) })).filter((r): r is { line: (typeof cart.lines)[number]; product: CartProduct } => Boolean(r.product));
  const subtotal = rows.reduce((n, r) => n + r.product.price * r.line.qty, 0);

  useEffect(() => {
    if (!cart.open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cart]);

  return (
    <div className={`fixed inset-0 z-[70] ${cart.open ? "" : "pointer-events-none"}`} aria-hidden={!cart.open}>
      <div className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-500 ${cart.open ? "opacity-100" : "opacity-0"}`} onClick={() => cart.setOpen(false)} />
      <aside
        role="dialog"
        aria-label="Shopping cart"
        data-lenis-prevent
        className={`absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-coal transition-transform duration-500 ease-[var(--ease-out-expo)] ${cart.open ? "translate-x-0" : "translate-x-full"}`}
      >
        <header className="flex items-center justify-between border-b border-white/15 p-6">
          <h2 className="display text-xl">
            Cart <span className="text-gold">({cart.count})</span>
          </h2>
          <button type="button" onClick={() => cart.setOpen(false)} className="flex h-10 w-10 items-center justify-center border border-white/20 text-xl hover:border-gold hover:text-gold" aria-label="Close cart" tabIndex={cart.open ? 0 : -1}>
            ×
          </button>
        </header>

        {rows.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
            <p className="text-lg text-bone/95">Your cart is empty.</p>
            <Link href="/store" onClick={() => cart.setOpen(false)} className="btn btn-gold" tabIndex={cart.open ? 0 : -1}>
              Browse the store <Arrow />
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-white/12 overflow-y-auto">
              {rows.map(({ line, product }) => (
                <li key={line.slug} className="flex gap-4 p-6">
                  <Link href={`/store/${product.slug}`} onClick={() => cart.setOpen(false)} className="h-20 w-20 shrink-0 overflow-hidden border border-white/15 bg-black" tabIndex={cart.open ? 0 : -1}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {product.image && <img src={product.image} alt="" className="h-full w-full object-cover" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug text-bone">{product.name}</p>
                    <p className="mt-1 text-gold-hi">{rupees(product.price)}</p>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <Qty value={line.qty} max={Math.max(1, product.stock)} onChange={(n) => cart.setQty(line.slug, n)} label={`Quantity of ${product.name}`} />
                      <button type="button" onClick={() => cart.remove(line.slug)} className="label text-ash hover:text-threat" tabIndex={cart.open ? 0 : -1}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-white/15 p-6">
              <div className="flex items-baseline justify-between">
                <span className="label text-ash">Subtotal</span>
                <span className="display text-2xl text-bone">{rupees(subtotal)}</span>
              </div>
              <p className="mt-2 text-sm text-ash">Shipping is calculated at checkout. Prices include tax.</p>
              <Link href="/store/checkout" onClick={() => cart.setOpen(false)} className="btn btn-gold mt-6 w-full justify-center" tabIndex={cart.open ? 0 : -1}>
                Checkout <Arrow />
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
