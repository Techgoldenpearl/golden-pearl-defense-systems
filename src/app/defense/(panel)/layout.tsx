import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/server/auth";
import { getOrders, getSubmissions } from "@/server/store";
import { paymentStatus } from "@/server/payments";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
// The panel always shows live data and is never cached.
export const dynamic = "force-dynamic";

const LINKS = [
  { href: "/defense", label: "Overview" },
  { href: "/defense/inbox", label: "Inbox" },
  { href: "/defense/orders", label: "Orders" },
  { href: "/defense/analytics", label: "Analytics" },
  { href: "/defense/texts", label: "Page text" },
  { href: "/defense/blog", label: "Blog" },
  { href: "/defense/categories", label: "Product lines" },
  { href: "/defense/catalogue", label: "Catalogue products" },
  { href: "/defense/software", label: "Software" },
  { href: "/defense/stack", label: "Stack layers" },
  { href: "/defense/doctrine", label: "Doctrine steps" },
  { href: "/defense/pillars", label: "Company pillars" },
  { href: "/defense/sectors", label: "Customer sectors" },
  { href: "/defense/store", label: "Store products" },
  { href: "/defense/banners", label: "Store banners" },
  { href: "/defense/team", label: "Team" },
  { href: "/defense/jobs", label: "Careers" },
  { href: "/defense/partners", label: "Partners" },
  { href: "/defense/social", label: "Social posts" },
  { href: "/defense/settings", label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/defense/login");
  const [orders, inbox, payment] = await Promise.all([getOrders(), getSubmissions(), paymentStatus()]);
  const badge: Record<string, number> = {
    "/defense/inbox": inbox.filter((s) => !s.read).length,
    "/defense/orders": orders.filter((o) => o.status === "paid" || o.status === "whatsapp").length,
  };

  return (
    <div className="dark-zone min-h-screen bg-ink text-bone lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="border-b border-white/15 bg-coal p-5 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
        <Link href="/defense" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.png" alt="" className="h-10 w-auto" />
          <span className="leading-tight">
            <span className="block text-sm font-bold">Golden Pearl</span>
            <span className="block text-xs text-gold">Admin panel</span>
          </span>
        </Link>
        <nav className="mt-6 flex flex-wrap gap-1 lg:flex-col" aria-label="Admin">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center justify-between gap-3 rounded-sm px-3 py-2 text-[0.95rem] text-bone/85 hover:bg-white/14 hover:text-gold">
              {l.label}
              {badge[l.href] > 0 && <span className="rounded-full bg-gold px-2 text-xs font-bold text-black">{badge[l.href]}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-white/15 pt-5 lg:flex-col">
          <Link href="/" target="_blank" className="rounded-sm border border-white/25 px-3 py-2 text-center text-sm hover:border-gold hover:text-gold">
            View website ↗
          </Link>
          <form action={logout}>
            <button type="submit" className="w-full rounded-sm border border-white/25 px-3 py-2 text-sm hover:border-red-400 hover:text-red-300">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 p-6 md:p-10">
        {!payment.ready && (
          <p className="mb-8 rounded-sm border border-amber-400/50 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
            Online payment is not connected, so the store cannot take orders yet.{" "}
            <Link href="/defense/settings#payment" className="font-semibold underline hover:text-white">
              Add your Razorpay keys in Settings
            </Link>
            .
          </p>
        )}
        {payment.ready && payment.mode === "test" && (
          <p className="mb-8 rounded-sm border border-white/20 bg-white/[0.04] px-4 py-3 text-sm text-white/75">
            Razorpay is in <span className="font-semibold text-amber-300">test mode</span>: checkout works but no real money moves.{" "}
            <Link href="/defense/settings#payment" className="underline hover:text-white">
              Switch to live keys
            </Link>{" "}
            before selling.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
