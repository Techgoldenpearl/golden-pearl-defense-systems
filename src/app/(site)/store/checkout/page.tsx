import type { Metadata } from "next";
import Link from "next/link";
import { getSettings, publishedProducts } from "@/server/store";
import { paymentStatus } from "@/server/payments";
import { Checkout } from "@/components/store/StoreUI";
import { MaskedHeading } from "@/components/ui";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
// Prices, stock and payment availability must be current when someone pays.
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [settings, products, payment] = await Promise.all([getSettings(), publishedProducts(), paymentStatus()]);
  const catalogue = products.map((p) => ({ slug: p.slug, name: p.name, price: p.price, stock: p.stock, image: p.images[0] ?? "" }));
  return (
    <section className="min-h-screen bg-ink pb-24 pt-[72px]">
      <div className="shell py-10 lg:py-16">
        <nav aria-label="Breadcrumb" className="label flex items-center gap-2 text-ash">
          <Link href="/store" className="hover:text-gold">
            Store
          </Link>
          <span className="text-gold/60">/</span>
          <span className="text-bone">Checkout</span>
        </nav>
        <MaskedHeading as="h1" className="display mt-8 text-[clamp(2.2rem,5vw,4.25rem)]" lines={[<span key="g" className="gold-text">Checkout</span>]} />
        <div className="mt-12">
          <Checkout catalogue={catalogue} shippingFlat={settings.shippingFlat} freeShippingOver={settings.freeShippingOver} payment={payment.ready ? payment.mode : "off"} />
        </div>
      </div>
    </section>
  );
}
