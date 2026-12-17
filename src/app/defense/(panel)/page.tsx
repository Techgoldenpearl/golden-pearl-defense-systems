import Link from "next/link";
import { getOrders, getSettings, getSubmissions, list } from "@/server/store";
import { adminPage } from "@/server/auth";
import { analyticsConfigured, readGlance, type Glance } from "@/server/analytics";
import { rupees } from "@/lib/schemas";

const n = (v: number) => Math.round(v).toLocaleString("en-IN");

export default async function AdminHome() {
  await adminPage();
  const [orders, inbox, store, banners, team, jobs, social, settings, blog, catalogue, software] = await Promise.all([getOrders(), getSubmissions(), list("store"), list("banners"), list("team"), list("jobs"), list("social"), getSettings(), list("blog"), list("catalogue"), list("software")]);
  const paid = orders.filter((o) => ["paid", "shipped", "delivered"].includes(o.status));
  const cards = [
    { href: "/defense/inbox", label: "Unread messages", value: inbox.filter((s) => !s.read).length, sub: `${inbox.length} in total` },
    { href: "/defense/orders", label: "Orders to handle", value: orders.filter((o) => o.status === "paid" || o.status === "whatsapp").length, sub: `${orders.length} in total` },
    { href: "/defense/orders", label: "Paid sales", value: rupees(paid.reduce((n, o) => n + o.total, 0)), sub: `${paid.length} paid orders` },
    { href: "/defense/store", label: "Store products", value: store.filter((p) => p.published).length, sub: `${store.filter((p) => p.stock <= 0).length} out of stock` },
    { href: "/defense/banners", label: "Store banners", value: banners.filter((b) => b.published).length, sub: `${store.filter((p) => p.bestSeller).length} best sellers marked` },
    { href: "/defense/team", label: "Team members", value: team.length, sub: `${team.filter((m) => !m.photo).length} without a photo` },
    { href: "/defense/jobs", label: "Open positions", value: jobs.filter((j) => j.open).length, sub: `${jobs.length} postings` },
    { href: "/defense/social", label: "Social posts shown", value: social.length, sub: "Instagram and LinkedIn" },
    { href: "/defense/blog", label: "Blog posts live", value: blog.filter((b) => b.published).length, sub: `${blog.filter((b) => !b.published).length} drafts` },
    { href: "/defense/catalogue", label: "Catalogue products", value: catalogue.filter((p) => p.published).length, sub: "Products pages" },
    { href: "/defense/software", label: "Software products", value: software.filter((s) => s.published).length, sub: "Software page and menu" },
    { href: "/defense/texts", label: "Page text", value: "Edit", sub: "Headlines, buttons and SEO of every page" },
  ];

  // Google Analytics, when the panel can read it. A failure here must never take the Overview down.
  let glance: Glance | null = null;
  let glanceError = "";
  if (analyticsConfigured()) {
    try {
      glance = await readGlance(7);
    } catch (e) {
      glanceError = e instanceof Error ? e.message : "Google Analytics could not be read.";
    }
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Overview</h1>
      <p className="mt-2 text-white/65">Everything on the website that you can change, in one place.</p>

      <Visitors glance={glance} error={glanceError} tracking={Boolean(settings.gaId)} />

      <h2 className="mt-10 text-xl font-bold">Content and orders</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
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

/** The website's visitors at a glance, from Google Analytics; or what is missing for that to show. */
function Visitors({ glance, error, tracking }: { glance: Glance | null; error: string; tracking: boolean }) {
  const head = (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <h2 className="text-xl font-bold">Visitors</h2>
      <Link href="/defense/analytics" className="text-sm font-semibold text-gold hover:underline">
        Full analytics →
      </Link>
    </div>
  );

  if (!glance) {
    return (
      <section className="mt-10">
        {head}
        <Link href="/defense/analytics" className="mt-4 block border border-dashed border-white/25 p-6 transition-colors hover:border-gold">
          {error ? (
            <p className="text-sm text-red-200">{error}</p>
          ) : (
            <p className="text-sm text-white/70">
              {tracking ? "Visits are being counted. " : "Tracking is off: add the Google Analytics measurement ID in Settings. "}
              To see visitors, pages and sources here, connect the Google Analytics reports. Open Analytics for the steps.
            </p>
          )}
        </Link>
      </section>
    );
  }

  const tiles = [
    { label: "On the site right now", value: n(glance.now), sub: "last 30 minutes", live: true },
    { label: `Visitors, last ${glance.days} days`, value: n(glance.users), sub: glance.topSource ? `most from ${glance.topSource}` : "" },
    { label: `Page views, last ${glance.days} days`, value: n(glance.pageViews), sub: glance.users ? `${(glance.pageViews / glance.users).toFixed(1)} per visitor` : "" },
    { label: `Purchases, last ${glance.days} days`, value: n(glance.purchases), sub: "tracked by Google Analytics" },
  ];
  return (
    <section className="mt-10">
      {head}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href="/defense/analytics" className="border border-white/15 bg-white/[0.03] p-6 transition-colors hover:border-gold">
            <p className="flex items-center gap-2 text-sm text-white/65">
              {t.live && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />}
              {t.label}
            </p>
            <p className="mt-2 text-4xl font-bold text-gold-hi">{t.value}</p>
            {t.sub && <p className="mt-2 text-sm text-white/55">{t.sub}</p>}
          </Link>
        ))}
      </div>
    </section>
  );
}
