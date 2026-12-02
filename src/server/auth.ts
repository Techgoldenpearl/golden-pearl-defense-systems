/**
 * Admin sign-in. One password, set in the ADMIN_PASSWORD environment variable.
 * A signed, http-only cookie keeps the session for eight hours.
 */

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE = "gp_admin";
const HOURS = 8;

const secret = () => process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "";
const mac = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** True when a password has been configured at all. Without one the panel stays locked. */
export const adminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

export function passwordMatches(candidate: string) {
  const real = process.env.ADMIN_PASSWORD;
  return Boolean(real) && same(candidate, real as string);
}

export async function startSession() {
  const expires = Date.now() + HOURS * 3600_000;
  const payload = String(expires);
  (await cookies()).set(COOKIE, `${payload}.${mac(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  if (!adminConfigured()) return false;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return false;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig || !same(sig, mac(payload))) return false;
  return Number(payload) > Date.now();
}

/** Call at the top of every admin action: rendering a form only for admins is not a security boundary. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not signed in");
}
