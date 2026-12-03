/**
 * Where the admin panel's content lives.
 *
 * - On a normal machine (local development, a VPS): JSON files in /data and
 *   uploaded images in /data/uploads, served by /media/[name].
 * - On Vercel (serverless, read-only disk): the JSON in Upstash Redis and the
 *   images in Vercel Blob. Both come from the Vercel marketplace and set their
 *   own environment variables: KV_REST_API_URL + KV_REST_API_TOKEN (Redis) and,
 *   for Blob, either BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID (newer stores
 *   connect with Vercel's OIDC token, which the SDK picks up by itself).
 *   With those set, nothing else changes.
 *
 * Images that ship with the site (seed product renders, banners, the team's
 * photos) live in /public/media, so they deploy with the code everywhere.
 */

import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

const DIR = path.join(process.cwd(), "data");
export const UPLOADS = path.join(DIR, "uploads");

const redis = () => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
};
/** A host whose disk does not keep what we write: never fall back to files there. */
const serverless = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
/** A Vercel Blob store is connected: by read-write token, or by store id with the OIDC token Vercel provides. */
const blob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** One command against the Upstash REST API. Left uncached, so a static page reads fresh data when it is revalidated. */
async function command<T>(args: string[]): Promise<T> {
  const r = redis();
  if (!r) throw new Error("Content database is not configured.");
  const res = await fetch(r.url, { method: "POST", headers: { Authorization: `Bearer ${r.token}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  const body = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
  if (!res.ok || body.error) throw new Error(`Content database: ${body.error || res.statusText}`);
  return body.result as T;
}

const key = (name: string) => `gp:${name}`;

/** One collection or document, or `fallback` when nothing has been saved yet. */
export async function readDoc<T>(name: string, fallback: T): Promise<T> {
  if (redis()) {
    const raw = await command<string | null>(["GET", key(name)]);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  }
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, `${name}.json`), "utf8")) as T;
  } catch {
    return fallback;
  }
}

// File writes are queued per document so two saves can never interleave.
const queues = new Map<string, Promise<unknown>>();

export async function writeDoc<T>(name: string, value: T): Promise<void> {
  if (redis()) {
    await command(["SET", key(name), JSON.stringify(value)]);
    return;
  }
  if (serverless()) throw new Error("Content storage is not set up on this host: add the Upstash Redis integration (KV_REST_API_URL and KV_REST_API_TOKEN).");
  const run = async () => {
    await fs.mkdir(DIR, { recursive: true });
    const file = path.join(DIR, `${name}.json`);
    const tmp = `${file}.${randomUUID()}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
    await fs.rename(tmp, file);
  };
  const next = (queues.get(name) ?? Promise.resolve()).then(run, run);
  queues.set(name, next);
  await next;
}

/** Saves an uploaded image and returns the URL to show it from. */
export async function storeImage(name: string, data: Buffer, contentType: string): Promise<string> {
  if (blob()) {
    const { put } = await import("@vercel/blob");
    const stored = await put(`uploads/${name}`, data, { access: "public", contentType, addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    return stored.url;
  }
  if (serverless()) throw new Error("Image storage is not set up on this host: connect a Vercel Blob store (BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID).");
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.writeFile(path.join(UPLOADS, name), data);
  return `/media/${name}`;
}
