/**
 * Reads the site's Google Analytics 4 reports for the admin panel, through the GA Data API.
 *
 * Needs a Google Cloud service account that has Viewer access to the GA property, set in three environment
 * variables: GA_PROPERTY_ID (the property's number), GA_CLIENT_EMAIL and GA_PRIVATE_KEY (from the service
 * account's JSON key). The admin page shows the steps when they are missing. Nothing here is needed for
 * tracking itself; that only takes the measurement ID in Settings.
 */

import { createSign } from "crypto";

const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://analyticsdata.googleapis.com/v1beta/properties";

const config = () => {
  const property = (process.env.GA_PROPERTY_ID || "").trim();
  const email = (process.env.GA_CLIENT_EMAIL || "").trim();
  // Vercel keeps the line breaks; a .env file may have them escaped as \n.
  const key = (process.env.GA_PRIVATE_KEY || "").replace(/\\n/g, "\n").trim();
  return property && email && key ? { property, email, key } : null;
};

/** True when the admin panel can read reports. */
export const analyticsConfigured = () => Boolean(config());

/* ------------------------------------------------------------------ */
/* Auth: a signed JWT exchanged for a short-lived access token          */
/* ------------------------------------------------------------------ */

let cached: { token: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  const c = config();
  if (!c) throw new Error("Google Analytics reporting is not set up.");
  if (cached && cached.until > Date.now()) return cached.token;

  const b64 = (s: string) => Buffer.from(s).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${b64(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${b64(JSON.stringify({ iss: c.email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }))}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(c.key, "base64url");

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string; error?: string };
  if (!res.ok || !body.access_token) throw new Error(`Google sign-in failed: ${body.error_description || body.error || res.statusText}`);
  cached = { token: body.access_token, until: Date.now() + ((body.expires_in ?? 3600) - 60) * 1000 };
  return cached.token;
}

/* ------------------------------------------------------------------ */
/* Reports                                                              */
/* ------------------------------------------------------------------ */

type Row = { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] };
type Report = { rows?: Row[] };

async function call(method: "runReport" | "runRealtimeReport", body: Record<string, unknown>): Promise<Row[]> {
  const c = config();
  if (!c) throw new Error("Google Analytics reporting is not set up.");
  const res = await fetch(`${API}/${c.property}:${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as Report & { error?: { message?: string } };
  if (!res.ok) throw new Error(`Google Analytics: ${data.error?.message || res.statusText}`);
  return data.rows ?? [];
}

const num = (s: string | undefined) => Number(s ?? 0) || 0;

/** One report over the last `days` days: `dims` columns, then `metrics` columns, most of the first metric first. */
async function report(days: number, dims: string[], metrics: string[], limit = 10) {
  const rows = await call("runReport", {
    dateRanges: [{ startDate: `${days}daysAgo`, endDate: "today" }],
    dimensions: dims.map((name) => ({ name })),
    metrics: metrics.map((name) => ({ name })),
    ...(dims.length ? { orderBys: [{ metric: { metricName: metrics[0] }, desc: true }], limit } : {}),
  });
  return rows.map((r) => ({ dims: (r.dimensionValues ?? []).map((d) => d.value), nums: (r.metricValues ?? []).map((m) => num(m.value)) }));
}

export type Line = { label: string; values: number[] };

export type Analytics = {
  days: number;
  now: number;
  totals: { users: number; newUsers: number; sessions: number; pageViews: number; purchases: number; revenue: number; addToCarts: number; checkouts: number };
  /** One entry per day, oldest first: users and sessions. */
  daily: Line[];
  pages: Line[];
  sources: Line[];
  landing: Line[];
  cities: Line[];
  products: Line[];
};

const fmtDay = (yyyymmdd: string) => `${yyyymmdd.slice(6, 8)}/${yyyymmdd.slice(4, 6)}`;

export type Glance = { days: number; now: number; users: number; pageViews: number; purchases: number; topSource: string };

/** The few numbers the admin Overview shows: two API calls rather than the full report. */
export async function readGlance(days: number): Promise<Glance> {
  const [now, totals, sources] = await Promise.all([
    call("runRealtimeReport", { metrics: [{ name: "activeUsers" }] }),
    report(days, [], ["activeUsers", "screenPageViews", "ecommercePurchases"]),
    report(days, ["sessionSource"], ["sessions"], 1),
  ]);
  const t = totals[0]?.nums ?? [];
  return { days, now: num(now[0]?.metricValues?.[0]?.value), users: t[0] ?? 0, pageViews: t[1] ?? 0, purchases: t[2] ?? 0, topSource: sources[0]?.dims[0] ?? "" };
}

/** Everything the admin Analytics page shows, for the last `days` days. Throws with a readable message when Google refuses. */
export async function readAnalytics(days: number): Promise<Analytics> {
  const [now, totals, daily, pages, sources, landing, cities, products] = await Promise.all([
    call("runRealtimeReport", { metrics: [{ name: "activeUsers" }] }),
    report(days, [], ["activeUsers", "newUsers", "sessions", "screenPageViews", "ecommercePurchases", "purchaseRevenue", "addToCarts", "checkouts"]),
    report(days, ["date"], ["activeUsers", "sessions"], 100),
    report(days, ["pagePath"], ["screenPageViews", "activeUsers"], 15),
    report(days, ["sessionSource", "sessionMedium"], ["sessions", "activeUsers"], 12),
    report(days, ["landingPage"], ["sessions"], 10),
    report(days, ["city", "country"], ["activeUsers"], 10),
    report(days, ["itemName"], ["itemsPurchased", "itemRevenue"], 15),
  ]);
  const t = totals[0]?.nums ?? [];
  return {
    days,
    now: num(now[0]?.metricValues?.[0]?.value),
    totals: { users: t[0] ?? 0, newUsers: t[1] ?? 0, sessions: t[2] ?? 0, pageViews: t[3] ?? 0, purchases: t[4] ?? 0, revenue: t[5] ?? 0, addToCarts: t[6] ?? 0, checkouts: t[7] ?? 0 },
    daily: daily
      .sort((a, b) => a.dims[0].localeCompare(b.dims[0]))
      .map((r) => ({ label: fmtDay(r.dims[0]), values: r.nums })),
    pages: pages.map((r) => ({ label: r.dims[0], values: r.nums })),
    sources: sources.map((r) => ({ label: r.dims.join(" / "), values: r.nums })),
    landing: landing.map((r) => ({ label: r.dims[0], values: r.nums })),
    cities: cities.map((r) => ({ label: r.dims.filter((d) => d && d !== "(not set)").join(", ") || "(unknown)", values: r.nums })),
    products: products.filter((r) => r.dims[0] && r.dims[0] !== "(not set)").map((r) => ({ label: r.dims[0], values: r.nums })),
  };
}
