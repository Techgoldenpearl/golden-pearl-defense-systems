import Link from "next/link";
import { getOrders, getSettings } from "@/server/store";
import { adminPage } from "@/server/auth";
import { analyticsConfigured, readAnalytics, type Analytics, type Line } from "@/server/analytics";
import { rupees, type Order } from "@/lib/schemas";

const RANGES = [7, 28, 90];
const n = (v: number) => Math.round(v).toLocaleString("en-IN");

/** The Analytics page: sales from the site's own orders, and visitors, pages, sources and purchases from Google Analytics. */
export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await adminPage();
  const { days: raw } = await searchParams;
  const days = RANGES.includes(Number(raw)) ? Number(raw) : 28;
  const [orders, settings] = await Promise.all([getOrders(), getSettings()]);

  let ga: Analytics | null = null;
  let gaError = "";
  if (analyticsConfigured()) {
    try {
      ga = await readAnalytics(days);
    } catch (e) {
      gaError = e instanceof Error ? e.message : "Google Analytics could not be read.";
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="mt-2 text-white/65">Who visits, where they come from, what they look at, and what sells.</p>
        </div>
        <nav aria-label="Period" className="flex gap-1 rounded-sm border border-white/20 p-1">
          {RANGES.map((d) => (
            <Link key={d} href={`/defense/analytics?days=${d}`} className={`rounded-sm px-3 py-1.5 text-sm ${d === days ? "bg-gold font-semibold text-black" : "text-bone/80 hover:text-gold"}`}>
              Last {d} days
            </Link>
          ))}
        </nav>
      </div>

      <Sales orders={orders} days={days} />

      {!settings.gaId && (
        <Notice tone="amber">
          Tracking is off: no Google Analytics measurement ID is saved.{" "}
          <Link href="/defense/settings" className="font-semibold underline hover:text-white">
            Add it in Settings
          </Link>{" "}
          and visits start being counted from then on.
        </Notice>
      )}

      {ga ? <GoogleReports ga={ga} /> : <Setup error={gaError} />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Sales from the store's own orders                                    */
/* ------------------------------------------------------------------ */

function Sales({ orders, days }: { orders: Order[]; days: number }) {
  const since = Date.now() - days * 86_400_000;
  const paid = orders.filter((o) => ["paid", "shipped", "delivered"].includes(o.status) && new Date(o.at).getTime() >= since);
  const revenue = paid.reduce((s, o) => s + o.total, 0);
  const byProduct = new Map<string, { qty: number; revenue: number }>();
  for (const o of paid)
    for (const i of o.items) {
      const p = byProduct.get(i.name) ?? { qty: 0, revenue: 0 };
      p.qty += i.qty;
      p.revenue += i.price * i.qty;
      byProduct.set(i.name, p);
    }
  const top = [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 10);
  const pending = orders.filter((o) => o.status === "whatsapp" && new Date(o.at).getTime() >= since).length;

  return (
    <Section title="Sales" sub={`From the store's orders, last ${days} days. This is the money that actually came in.`}>
      <Tiles
        tiles={[
          { label: "Revenue", value: rupees(revenue), sub: "paid, shipped and delivered" },
          { label: "Paid orders", value: n(paid.length), sub: pending ? `${pending} more waiting on WhatsApp` : "all confirmed online" },
          { label: "Average order", value: paid.length ? rupees(revenue / paid.length) : "–", sub: "per paid order" },
          { label: "Items sold", value: n(paid.reduce((s, o) => s + o.items.reduce((q, i) => q + i.qty, 0), 0)), sub: `${byProduct.size} different products` },
        ]}
      />
      {top.length > 0 && (
        <Table
          head={["Product", "Sold", "Revenue"]}
          rows={top.map(([name, p]) => [name, n(p.qty), rupees(p.revenue)])}
          bars={top.map(([, p]) => p.revenue)}
        />
      )}
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Google Analytics                                                     */
/* ------------------------------------------------------------------ */

function GoogleReports({ ga }: { ga: Analytics }) {
  const t = ga.totals;
  return (
    <>
      <Section title="Visitors" sub={`From Google Analytics, last ${ga.days} days.`}>
        <Tiles
          tiles={[
            { label: "On the site right now", value: n(ga.now), sub: "last 30 minutes", live: true },
            { label: "Visitors", value: n(t.users), sub: `${n(t.newUsers)} new` },
            { label: "Visits", value: n(t.sessions), sub: "sessions" },
            { label: "Page views", value: n(t.pageViews), sub: t.sessions ? `${(t.pageViews / t.sessions).toFixed(1)} per visit` : "" },
          ]}
        />
        <Daily daily={ga.daily} />
      </Section>

      <Section title="Store funnel" sub="As Google Analytics counted it. Revenue here can differ from Sales above: GA only sees buyers whose browser allowed tracking.">
        <Tiles
          tiles={[
            { label: "Added to cart", value: n(t.addToCarts), sub: "times" },
            { label: "Started checkout", value: n(t.checkouts), sub: "pressed pay" },
            { label: "Purchases", value: n(t.purchases), sub: t.checkouts ? `${Math.round((t.purchases / t.checkouts) * 100)}% of checkouts` : "" },
            { label: "Revenue (GA)", value: rupees(t.revenue), sub: "tracked purchases" },
          ]}
        />
        {ga.products.length > 0 && <Table head={["Product", "Bought", "Revenue"]} rows={ga.products.map((p) => [p.label, n(p.values[0]), rupees(p.values[1])])} bars={ga.products.map((p) => p.values[1])} />}
      </Section>

      <div className="grid gap-8 xl:grid-cols-2">
        <Section title="Where visitors came from" sub="Source / medium of each visit. (direct) / (none) is a typed address or a bookmark.">
          <Table head={["Source", "Visits", "Visitors"]} rows={ga.sources.map((s) => [s.label, n(s.values[0]), n(s.values[1])])} bars={ga.sources.map((s) => s.values[0])} empty="No visits yet." />
        </Section>
        <Section title="First page of the visit" sub="Where people landed.">
          <Table head={["Page", "Visits"]} rows={ga.landing.map((p) => [p.label, n(p.values[0])])} bars={ga.landing.map((p) => p.values[0])} empty="No visits yet." />
        </Section>
        <Section title="Most viewed pages">
          <Table head={["Page", "Views", "Visitors"]} rows={ga.pages.map((p) => [p.label, n(p.values[0]), n(p.values[1])])} bars={ga.pages.map((p) => p.values[0])} empty="No page views yet." />
        </Section>
        <Section title="Cities">
          <Table head={["City", "Visitors"]} rows={ga.cities.map((c) => [c.label, n(c.values[0])])} bars={ga.cities.map((c) => c.values[0])} empty="No visitors yet." />
        </Section>
      </div>
    </>
  );
}

function Daily({ daily }: { daily: Line[] }) {
  if (!daily.length) return null;
  const max = Math.max(1, ...daily.map((d) => d.values[0]));
  const every = daily.length > 40 ? 7 : daily.length > 14 ? 3 : 1;
  return (
    <div className="mt-6">
      <p className="text-sm text-white/65">Visitors per day</p>
      <ul className="mt-3 flex h-36 items-end gap-[2px]" aria-label="Visitors per day">
        {daily.map((d) => (
          <li key={d.label} className="group relative flex flex-1 flex-col justify-end" style={{ height: "100%" }}>
            <span className="block w-full bg-gold/80 transition-colors group-hover:bg-gold-hi" style={{ height: `${Math.max(2, (d.values[0] / max) * 100)}%` }} />
            <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-sm bg-black px-2 py-0.5 text-xs text-bone ring-1 ring-white/20 group-hover:block">
              {d.label}: {n(d.values[0])}
            </span>
          </li>
        ))}
      </ul>
      <ul className="mt-2 flex gap-[2px] text-[0.65rem] text-white/45">
        {daily.map((d, i) => (
          <li key={d.label} className="flex-1 overflow-hidden text-center">
            {i % every === 0 ? d.label : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Setup({ error }: { error: string }) {
  return (
    <Section title="Google Analytics reports" sub="Visitors, pages and sources appear here once the panel can read your Google Analytics property.">
      {error && <Notice tone="red">{error}</Notice>}
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-[0.95rem] text-bone/90">
        <li>
          In <b>Google Cloud Console</b> create a project (any name), then under <b>APIs &amp; Services</b> enable the <b>Google Analytics Data API</b>.
        </li>
        <li>
          Under <b>IAM &amp; Admin → Service accounts</b> create a service account, open it, <b>Keys → Add key → JSON</b>. A file downloads.
        </li>
        <li>
          In <b>Google Analytics → Admin → Property access management</b> add the service account's email (it ends in <b>.iam.gserviceaccount.com</b>) with the <b>Viewer</b> role.
        </li>
        <li>
          In <b>Google Analytics → Admin → Property settings</b> copy the <b>Property ID</b> (a number).
        </li>
        <li>
          On Vercel, under the project's <b>Environment Variables</b>, add <code className="text-gold">GA_PROPERTY_ID</code> (that number), <code className="text-gold">GA_CLIENT_EMAIL</code> (the <i>client_email</i> from the JSON file) and{" "}
          <code className="text-gold">GA_PRIVATE_KEY</code> (the whole <i>private_key</i> value, including the BEGIN and END lines). Then redeploy.
        </li>
      </ol>
      <p className="mt-5 text-sm text-white/55">Reports from Google Analytics lag by a few hours; the number of people on the site right now is live.</p>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                      */
/* ------------------------------------------------------------------ */

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      {sub && <p className="mt-1 text-sm text-white/55">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Tiles({ tiles }: { tiles: { label: string; value: string; sub: string; live?: boolean }[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="border border-white/15 bg-white/[0.03] p-5">
          <p className="flex items-center gap-2 text-sm text-white/65">
            {t.live && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />}
            {t.label}
          </p>
          <p className="mt-2 text-3xl font-bold text-gold-hi">{t.value}</p>
          {t.sub && <p className="mt-1 text-sm text-white/55">{t.sub}</p>}
        </div>
      ))}
    </div>
  );
}

/** A small table whose first column carries a bar proportional to `bars`, so the ranking reads at a glance. */
function Table({ head, rows, bars, empty = "Nothing yet." }: { head: string[]; rows: string[][]; bars: number[]; empty?: string }) {
  if (!rows.length) return <p className="border border-dashed border-white/20 p-6 text-sm text-white/55">{empty}</p>;
  const max = Math.max(1, ...bars);
  return (
    <table className="w-full border-collapse text-sm">
      <thead>
        <tr className="text-left text-xs uppercase tracking-wider text-white/50">
          {head.map((h, i) => (
            <th key={h} className={`border-b border-white/15 pb-2 font-semibold ${i ? "pl-4 text-right" : ""}`}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r[0] + i} className="border-b border-white/[0.07]">
            <td className="relative py-2.5 pr-2">
              <span className="absolute inset-y-1 left-0 bg-gold/[0.12]" style={{ width: `${(bars[i] / max) * 100}%` }} aria-hidden="true" />
              <span className="relative break-all text-bone/95">{r[0]}</span>
            </td>
            {r.slice(1).map((c, j) => (
              <td key={j} className="whitespace-nowrap py-2.5 pl-4 text-right tabular-nums text-bone/90">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Notice({ tone, children }: { tone: "amber" | "red"; children: React.ReactNode }) {
  const cls = tone === "red" ? "border-red-500/50 bg-red-500/10 text-red-100" : "border-amber-400/50 bg-amber-400/10 text-amber-100";
  return <p className={`mt-8 rounded-sm border px-4 py-3 text-sm ${cls}`}>{children}</p>;
}
