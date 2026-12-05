"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { confirmPayment, placeOrder } from "@/app/(site)/actions";
import { rupees, type StoreProduct } from "@/lib/schemas";
import { trackAddToCart, trackBeginCheckout, trackPurchase, trackViewItem } from "@/lib/analytics";
import SceneSlot from "../SceneSlot";
import { useCart } from "../SiteContext";
import { Arrow, Reveal } from "../ui";
import { Qty, type CartProduct } from "./CartDrawer";

const ProductViewer = dynamic(() => import("@/three/ProductViewer"), { ssr: false });

declare global {
  interface Window {
    // Razorpay's hosted checkout script.
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, cb: (r: unknown) => void) => void };
  }
}

const stockLabel = (n: number) => (n <= 0 ? "Out of stock" : n <= 5 ? `Only ${n} left` : "In stock");

/** What analytics needs to know about a product. */
const tracked = (p: { slug: string; name: string; price: number }, qty: number) => ({ slug: p.slug, name: p.name, price: p.price, qty });

/* ------------------------------------------------------------------ */
/* Listing                                                             */
/* ------------------------------------------------------------------ */

export function ProductCard({ p, delay = 0 }: { p: StoreProduct; delay?: number }) {
  const cart = useCart();
  const out = p.stock <= 0;
  return (
    <Reveal delay={delay} className="bracket group relative flex flex-col overflow-hidden bg-coal ring-1 ring-white/14">
      <Link href={`/store/${p.slug}`} className="dark-zone relative block aspect-square overflow-hidden bg-black">
        {p.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-110" />
        ) : (
          <span className="flex h-full items-center justify-center text-ash">No image</span>
        )}
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-coal via-transparent to-transparent" />
        <span className="absolute left-4 top-4 flex flex-col items-start gap-2">
          {p.bestSeller && <span className="label border border-gold/70 bg-black/75 px-2 py-1 text-gold">Best seller</span>}
          {!p.comingSoon && p.compareAt > p.price && <span className="label bg-gold px-2 py-1 !text-black">Save {Math.round((1 - p.price / p.compareAt) * 100)}%</span>}
        </span>
        {!p.comingSoon && out && <span className="label absolute right-4 top-4 border border-white/40 bg-black/70 px-2 py-1 text-bone">Sold out</span>}
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <p className="label text-gold">{p.category}</p>
        <h3 className="display mt-3 text-xl leading-tight">
          <Link href={`/store/${p.slug}`} className="transition-colors hover:text-gold-hi">
            {p.name}
          </Link>
        </h3>
        <p className="mt-3 flex-1 text-bone/95">{p.short}</p>
        {p.comingSoon ? (
          <p className="label mt-6 flex items-center gap-2 text-gold">
            <span className="dot" /> Coming soon
          </p>
        ) : (
          <div className="mt-6 flex items-end justify-between gap-4">
            <p>
              <span className="display text-2xl text-bone">{rupees(p.price)}</span>
              {p.compareAt > p.price && <span className="ml-2 text-ash line-through">{rupees(p.compareAt)}</span>}
            </p>
            <button
              type="button"
              disabled={out}
              onClick={() => {
                cart.add(p.slug);
                trackAddToCart(tracked(p, 1));
              }}
              className="btn btn-gold !px-4 !py-3 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label={`Add ${p.name} to cart`}
            >
              {out ? "Sold out" : "Add"}
            </button>
          </div>
        )}
      </div>
    </Reveal>
  );
}

export function StoreGrid({ products }: { products: StoreProduct[] }) {
  const categories = useMemo(() => ["All", ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))], [products]);
  const [active, setActive] = useState("All");
  const shown = active === "All" ? products : products.filter((p) => p.category === active);

  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by category">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={active === c}
            onClick={() => setActive(c)}
            className={`label border px-4 py-2.5 transition-colors ${active === c ? "border-gold bg-gold !text-black" : "border-white/25 text-bone hover:border-gold hover:text-gold"}`}
          >
            {c}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="mt-12 border border-dashed border-white/20 p-12 text-center text-bone/95">No products in this category yet.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-px sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p, i) => (
            <ProductCard key={p.id} p={p} delay={(i % 3) * 90} />
          ))}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Product page                                                        */
/* ------------------------------------------------------------------ */

/** Photos, with the live 3D model first when the product has one. */
export function Gallery({ p }: { p: StoreProduct }) {
  const [view, setView] = useState<number>(p.model ? -1 : 0); // -1 is the 3D model
  return (
    <div>
      <div className="dark-zone bracket relative aspect-square overflow-hidden border border-white/15 bg-black">
        {view === -1 && p.model ? (
          <>
            <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_60%,transparent_100%)]">
              <SceneSlot name="viewer" lead warm={() => import("@/three/ProductViewer")}>
                <ProductViewer slug={p.model} />
              </SceneSlot>
            </div>
            <span className="label pointer-events-none absolute left-5 top-5 flex items-center gap-2 text-gold">
              <span className="dot" /> Live 3D · drag to rotate
            </span>
          </>
        ) : p.images[view] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.images[view]} alt={p.name} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full items-center justify-center text-ash">No image</span>
        )}
      </div>
      {(p.model || p.images.length > 1) && (
        <div className="mt-3 flex flex-wrap gap-3">
          {p.model && (
            <button type="button" onClick={() => setView(-1)} className={`label flex h-20 w-20 items-center justify-center border ${view === -1 ? "border-gold text-gold" : "border-white/20 text-ash hover:border-gold"}`}>
              3D
            </button>
          )}
          {p.images.map((src, i) => (
            <button key={src} type="button" onClick={() => setView(i)} className={`h-20 w-20 overflow-hidden border ${view === i ? "border-gold" : "border-white/20 hover:border-gold"}`} aria-label={`Photo ${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BuyBox({ p }: { p: StoreProduct }) {
  const cart = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const out = p.stock <= 0;
  // The buy box only appears on the product's own page, so mounting it is the product being viewed.
  // A product that is coming soon has no price to report yet.
  useEffect(() => trackViewItem(tracked(p.comingSoon ? { ...p, price: 0 } : p, 1)), [p]);
  const add = () => {
    cart.add(p.slug, qty);
    trackAddToCart(tracked(p, qty));
  };
  if (p.comingSoon) {
    return (
      <div>
        <p className="display gold-text text-4xl md:text-5xl">Coming soon</p>
        <p className="mt-3 text-sm text-ash">Price and availability will be announced here.</p>
      </div>
    );
  }
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-3">
        <span className="display text-4xl text-bone md:text-5xl">{rupees(p.price)}</span>
        {p.compareAt > p.price && <span className="text-xl text-ash line-through">{rupees(p.compareAt)}</span>}
      </p>
      <p className="mt-2 text-sm text-ash">Inclusive of all taxes</p>
      <p className={`label mt-6 flex items-center gap-2 ${out ? "text-threat" : "text-gold"}`}>
        {!out && <span className="dot" />} {stockLabel(p.stock)}
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Qty value={qty} max={Math.max(1, p.stock)} onChange={setQty} label="Quantity" />
        <button type="button" disabled={out} onClick={add} className="btn btn-gold disabled:cursor-not-allowed disabled:opacity-40">
          Add to cart <Arrow />
        </button>
        <button
          type="button"
          disabled={out}
          onClick={() => {
            add();
            cart.setOpen(false);
            router.push("/store/checkout");
          }}
          className="btn btn-ghost disabled:cursor-not-allowed disabled:opacity-40"
        >
          Buy now <Arrow />
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Checkout                                                            */
/* ------------------------------------------------------------------ */

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });

export function Checkout({ catalogue, shippingFlat, freeShippingOver, payment }: { catalogue: CartProduct[]; shippingFlat: number; freeShippingOver: number; /** "off" until Razorpay keys are saved in the admin panel. */ payment: "live" | "test" | "off" }) {
  const online = payment !== "off";
  const cart = useCart();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const rows = cart.lines.map((l) => ({ line: l, product: catalogue.find((p) => p.slug === l.slug) })).filter((r): r is { line: (typeof cart.lines)[number]; product: CartProduct } => Boolean(r.product));
  const subtotal = rows.reduce((n, r) => n + r.product.price * r.line.qty, 0);
  const shipping = freeShippingOver > 0 && subtotal >= freeShippingOver ? 0 : shippingFlat;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    if (!online) return;
    setBusy(true);
    setError("");
    const bought = rows.map((r) => tracked(r.product, r.line.qty));
    trackBeginCheckout(bought);
    const fail = (msg: string) => {
      setError(msg);
      setBusy(false);
    };

    let res: Awaited<ReturnType<typeof placeOrder>>;
    try {
      res = await placeOrder(
        rows.map((r) => ({ slug: r.line.slug, qty: r.line.qty })),
        { name: get("name"), phone: get("phone"), email: get("email"), address: get("address"), city: get("city"), state: get("state"), pincode: get("pincode"), note: get("note") },
      );
    } catch {
      return fail("We could not place the order. Please try again.");
    }
    if (!res.ok) return fail(res.error || "We could not place the order. Please try again.");

    const order = res;
    if (!(await loadRazorpay()) || !window.Razorpay) return fail("The payment window could not be loaded. Check your connection and try again.");
    const rzp = new window.Razorpay({
      key: order.keyId,
      order_id: order.razorpayOrderId,
      amount: Math.round(order.amount * 100),
      currency: "INR",
      name: "Golden Pearl Defense Systems",
      description: `Order ${order.number}`,
      prefill: { name: order.customer.name, email: order.customer.email, contact: order.customer.phone },
      theme: { color: "#d4a437" },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
        try {
          const v = await confirmPayment({ orderId: order.orderId, razorpayOrderId: r.razorpay_order_id, razorpayPaymentId: r.razorpay_payment_id, razorpaySignature: r.razorpay_signature });
          if ("error" in v && v.error) return fail(v.error);
          trackPurchase(order.number, bought, shipping, order.amount);
          cart.clear();
          router.push(`/store/order/${order.orderId}`);
        } catch {
          fail(`Payment was made but could not be confirmed. Please contact us with order number ${order.number}.`);
        }
      },
    });
    rzp.on("payment.failed", () => fail("The payment did not go through. You have not been charged; please try again."));
    rzp.open();
  };

  if (rows.length === 0) {
    return (
      <div className="border border-dashed border-white/20 p-12 text-center">
        <p className="text-lg text-bone/95">Your cart is empty.</p>
        <Link href="/store" className="btn btn-gold mt-8">
          Browse the store <Arrow />
        </Link>
      </div>
    );
  }

  const input = "field";
  return (
    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div className="min-w-0">
        <h2 className="display text-2xl">Delivery details</h2>
        <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
          <label className="block">
            <span className="label text-ash">Full name *</span>
            <input name="name" required autoComplete="name" className={input} />
          </label>
          <label className="block">
            <span className="label text-ash">Phone *</span>
            <input name="phone" type="tel" required autoComplete="tel" className={input} placeholder="+91" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-ash">Email</span>
            <input name="email" type="email" autoComplete="email" className={input} placeholder="For your order confirmation" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-ash">Address *</span>
            <input name="address" required autoComplete="street-address" className={input} placeholder="House, street, area" />
          </label>
          <label className="block">
            <span className="label text-ash">City *</span>
            <input name="city" required autoComplete="address-level2" className={input} />
          </label>
          <label className="block">
            <span className="label text-ash">State</span>
            <input name="state" autoComplete="address-level1" className={input} />
          </label>
          <label className="block">
            <span className="label text-ash">PIN code *</span>
            <input name="pincode" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="postal-code" className={input} placeholder="6 digits" />
          </label>
          <label className="block sm:col-span-2">
            <span className="label text-ash">Order note</span>
            <textarea name="note" rows={3} className={`${input} resize-none`} placeholder="Anything we should know" />
          </label>
        </div>
      </div>

      <aside className="bracket h-fit border border-white/15 bg-panel/80 p-7 md:p-9 lg:sticky lg:top-28">
        <h2 className="display text-2xl">Order summary</h2>
        <ul className="mt-6 divide-y divide-white/12 border-y border-white/12">
          {rows.map(({ line, product }) => (
            <li key={line.slug} className="flex items-center gap-4 py-4">
              <span className="h-14 w-14 shrink-0 overflow-hidden border border-white/15 bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {product.image && <img src={product.image} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block leading-snug text-bone">{product.name}</span>
                <span className="text-sm text-ash">Qty {line.qty}</span>
              </span>
              <span className="tabular-nums text-bone">{rupees(product.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-3 text-bone/95">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{rupees(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd className="tabular-nums">{shipping ? rupees(shipping) : "Free"}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-white/15 pt-4">
            <dt className="label text-gold">Total</dt>
            <dd className="display text-3xl text-bone">{rupees(subtotal + shipping)}</dd>
          </div>
        </dl>
        {error && (
          <p className="mt-6 border border-threat/60 bg-threat/10 p-4 text-sm text-bone" role="alert">
            {error}
          </p>
        )}
        {!online && (
          <p className="mt-6 border border-gold/50 bg-gold/10 p-4 text-sm text-bone" role="status">
            Online payment is being set up, so orders cannot be placed just yet. Please check back shortly.
          </p>
        )}
        {payment === "test" && (
          <p className="label mt-6 flex items-center gap-2 text-gold">
            <span className="dot" /> Test mode · no real money is taken
          </p>
        )}
        <button type="submit" disabled={busy || !online} className="btn btn-gold mt-8 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? "Opening Razorpay…" : `Pay ${rupees(subtotal + shipping)} securely`} <Arrow />
        </button>
        <p className="mt-4 text-center text-sm text-ash">Payments are processed by Razorpay: UPI, cards, net banking and wallets.</p>
      </aside>
    </form>
  );
}
