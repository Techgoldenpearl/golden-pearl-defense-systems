"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Settings } from "@/lib/schemas";

/* ------------------------------------------------------------------ */
/* Site settings (contact details, social links) from the admin panel  */
/* ------------------------------------------------------------------ */

const SettingsContext = createContext<Settings | null>(null);

export function useSettings() {
  const s = useContext(SettingsContext);
  if (!s) throw new Error("useSettings must be used inside <SiteProvider>");
  return s;
}

/* ------------------------------------------------------------------ */
/* Shopping cart: kept in the visitor's browser                        */
/* ------------------------------------------------------------------ */

export type CartLine = { slug: string; qty: number };
type Cart = {
  lines: CartLine[];
  count: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (slug: string, qty?: number) => void;
  setQty: (slug: string, qty: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
const KEY = "gp-cart-v1";

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart must be used inside <SiteProvider>");
  return c;
}

export function SiteProvider({ settings, children }: { settings: Settings; children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Storage can be unavailable (private windows, blocked site data): the cart then lasts for the visit only.
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) setLines(raw.filter((l) => typeof l?.slug === "string" && l.qty > 0).map((l) => ({ slug: l.slug, qty: Math.min(99, Math.floor(l.qty)) })));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, loaded]);

  const add = useCallback((slug: string, qty = 1) => {
    setLines((prev) => (prev.some((l) => l.slug === slug) ? prev.map((l) => (l.slug === slug ? { ...l, qty: Math.min(99, l.qty + qty) } : l)) : [...prev, { slug, qty }]));
    setOpen(true);
  }, []);
  const setQty = useCallback((slug: string, qty: number) => setLines((prev) => (qty <= 0 ? prev.filter((l) => l.slug !== slug) : prev.map((l) => (l.slug === slug ? { ...l, qty: Math.min(99, qty) } : l)))), []);
  const remove = useCallback((slug: string) => setLines((prev) => prev.filter((l) => l.slug !== slug)), []);
  const clear = useCallback(() => setLines([]), []);

  const cart = useMemo<Cart>(() => ({ lines, count: lines.reduce((n, l) => n + l.qty, 0), open, setOpen, add, setQty, remove, clear }), [lines, open, add, setQty, remove, clear]);

  return (
    <SettingsContext.Provider value={settings}>
      <CartContext.Provider value={cart}>{children}</CartContext.Provider>
    </SettingsContext.Provider>
  );
}
