import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrders } from "@/server/store";
import { rupees } from "@/lib/schemas";
import { Arrow } from "@/components/ui";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export const dynamic = "force-dynamic";

const HEADLINE = {
  paid: ["Payment received.", "Your order is confirmed. We will message you when it ships."],
  shipped: ["On its way.", "Your order has shipped."],
  delivered: ["Delivered.", "Your order has been delivered."],
  whatsapp: ["Order request received.", "We will confirm availability and share payment details on WhatsApp."],
  "awaiting-payment": ["Payment pending.", "We have not received payment for this order yet."],
  cancelled: ["Order cancelled.", "This order has been cancelled."],
} as const;

/** Order confirmation. The address is an unguessable id, so only the buyer has the link. */
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = (await getOrders()).find((o) => o.id === id);
  if (!order) notFound();
  const [title, text] = HEADLINE[order.status];

  return (
    <section className="grid-bg min-h-screen bg-ink pb-24 pt-[72px]">
      <div className="shell max-w-3xl py-14 lg:py-20">
        <p className="label flex items-center gap-2 text-gold">
          <span className="dot" /> Order {order.number}
        </p>
        <h1 className="display mt-6 text-[clamp(2.2rem,5vw,4rem)]">{title}</h1>
        <p className="mt-5 text-lg text-bone/95">{text}</p>

        <div className="bracket mt-12 border border-white/15 bg-panel/80 p-7 md:p-10">
          <ul className="divide-y divide-white/12">
            {order.items.map((i) => (
              <li key={i.slug} className="flex justify-between gap-6 py-4 text-bone">
                <span>
                  {i.qty} × {i.name}
                </span>
                <span className="tabular-nums">{rupees(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-3 border-t border-white/15 pt-5 text-bone/95">
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>{order.shipping ? rupees(order.shipping) : "Free"}</dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="label text-gold">Total</dt>
              <dd className="display text-3xl text-bone">{rupees(order.total)}</dd>
            </div>
          </dl>
          <div className="mt-8 border-t border-white/15 pt-6 text-bone/95">
            <p className="label text-ash">Delivering to</p>
            <p className="mt-3 font-semibold text-bone">{order.customer.name}</p>
            <p>{[order.customer.address, order.customer.city, order.customer.state, order.customer.pincode].filter(Boolean).join(", ")}</p>
            <p>{order.customer.phone}</p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/store" className="btn btn-gold">
            Back to the store <Arrow />
          </Link>
          <Link href="/contact" className="btn btn-ghost">
            Help with this order <Arrow />
          </Link>
        </div>
      </div>
    </section>
  );
}
