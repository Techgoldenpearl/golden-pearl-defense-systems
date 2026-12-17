"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Settings } from "@/lib/schemas";
import type { Content } from "@/server/store";
import { catalogueApi } from "@/lib/catalogue";
import { fillTokens, textOf } from "@/lib/texts";
import { setSoftwareNames } from "@/lib/softwareNames";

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
/* Catalogue and page wording from the admin panel                      */
/* ------------------------------------------------------------------ */

const ContentContext = createContext<Content | null>(null);

export function useContent() {
  const c = useContext(ContentContext);
  if (!c) throw new Error("useContent must be used inside <SiteProvider>");
  return c;
}

/** The catalogue (lines, products, software) with its lookups: getProduct, productsOf, productHref... */
export function useCatalogue() {
  const { catalogue } = useContent();
  return useMemo(() => ({ ...catalogue, ...catalogueApi(catalogue) }), [catalogue]);
}

/** The wording for a key: what was saved in Admin → Page text, or the original. Tokens like {lines} are filled in. */
export function useText(key: string) {
  const c = useContent();
  return fillTokens(textOf(c.texts, key), { lines: c.catalogue.categories.length, sectors: c.sectors.length });
}

/** Several wordings at once, in the order of the keys. */
export function useTexts(keys: string[]) {
  const c = useContent();
  return keys.map((key) => fillTokens(textOf(c.texts, key), { lines: c.catalogue.categories.length, sectors: c.sectors.length }));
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

export function SiteProvider({ settings, content, children }: { settings: Settings; content: Content; children: ReactNode }) {
  // The 3D software slabs are built outside React's tree; they read the names from here.
  setSoftwareNames(content.catalogue.software.map((s) => s.name));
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
      <ContentContext.Provider value={content}>
        <CartContext.Provider value={cart}>{children}</CartContext.Provider>
      </ContentContext.Provider>
    </SettingsContext.Provider>
  );
}
