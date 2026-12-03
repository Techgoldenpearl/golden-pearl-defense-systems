/**
 * Events sent to Google Analytics from the browser. Each is a no-op when tracking is off (no measurement ID
 * in Settings) or the tag has not loaded, so callers never need to check.
 *
 * The store events follow GA4's e-commerce schema, so purchases, revenue and products appear in GA's own
 * Monetisation reports and in the admin panel's Analytics page.
 */

declare global {
  interface Window {
    gtag?: (command: "event", name: string, params?: Record<string, unknown>) => void;
  }
}

export type TrackedItem = { slug: string; name: string; price: number; qty: number };

const items = (list: TrackedItem[]) => list.map((i) => ({ item_id: i.slug, item_name: i.name, price: i.price, quantity: i.qty }));
const value = (list: TrackedItem[]) => Math.round(list.reduce((n, i) => n + i.price * i.qty, 0) * 100) / 100;

export function track(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined" || !window.gtag) return;
  window.gtag("event", name, params);
}

/** A product page was opened. */
export const trackViewItem = (item: TrackedItem) => track("view_item", { currency: "INR", value: item.price, items: items([item]) });

/** Something was put in the cart. */
export const trackAddToCart = (item: TrackedItem) => track("add_to_cart", { currency: "INR", value: value([item]), items: items([item]) });

/** The buyer pressed pay. */
export const trackBeginCheckout = (list: TrackedItem[]) => track("begin_checkout", { currency: "INR", value: value(list), items: items(list) });

/** Payment confirmed. `number` is the order number shown to the buyer, so GA and the orders page agree. */
export const trackPurchase = (number: string, list: TrackedItem[], shipping: number, total: number) =>
  track("purchase", { transaction_id: number, currency: "INR", value: total, shipping, items: items(list) });
