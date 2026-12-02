import Link from "next/link";
import { getOrders, getSubmissions, list } from "@/server/store";
import { rupees } from "@/lib/schemas";

export default async function AdminHome() {
  const [orders, inbox, store, banners, team, jobs, social] = await Promise.all([getOrders(), getSubmissions(), list("store"), list("banners"), list("team"), list("jobs"), list("social")]);
  const paid = orders.filter((o) => ["paid", "shipped", "delivered"].includes(o.status));
  const cards = [
    { href: "/admin/inbox", label: "Unread messages", value: inbox.filter((s) => !s.read).length, sub: `${inbox.length} in total` },
    { href: "/admin/orders", label: "Orders to handle", value: orders.filter((o) => o.status === "paid" || o.status === "whatsapp").length, sub: `${orders.length} in total` },
    { href: "/admin/orders", label: "Paid sales", value: rupees(paid.reduce((n, o) => n + o.total, 0)), sub: `${paid.length} paid orders` },
    { href: "/admin/store", label: "Store products", value: store.filter((p) => p.published).length, sub: `${store.filter((p) => p.stock <= 0).length} out of stock` },
    { href: "/admin/banners", label: "Store banners", value: banners.filter((b) => b.published).length, sub: `${store.filter((p) => p.bestSeller).length} best sellers marked` },
    { href: "/admin/team", label: "Team members", value: team.length, sub: `${team.filter((m) => !m.photo).length} without a photo` },
    { href: "/admin/jobs", label: "Open positions", value: jobs.filter((j) => j.open).length, sub: `${jobs.length} postings` },
    { href: "/admin/social", label: "Social posts shown", value: social.length, sub: "Instagram and LinkedIn" },
  ];
  return (
    <>
      <h1 className="text-3xl font-bold">Overview</h1>
      <p className="mt-2 text-white/65">Everything on the website that you can change, in one place.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="border border-white/15 bg-white/[0.03] p-6 transition-colors hover:border-gold">
            <p className="text-sm text-white/65">{c.label}</p>
            <p className="mt-2 text-4xl font-bold text-gold-hi">{c.value}</p>
            <p className="mt-2 text-sm text-white/55">{c.sub}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
