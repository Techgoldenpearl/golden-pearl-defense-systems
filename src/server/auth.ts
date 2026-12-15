/**
 * Admin sign-in. One username and one password, set in the ADMIN_USERNAME and ADMIN_PASSWORD environment
 * variables. A signed, http-only cookie keeps the session for eight hours.
 */

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "gp_admin";
const HOURS = 8;

const secret = () => process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD || "";
const mac = (payload: string) => createHmac("sha256", secret()).update(payload).digest("hex");

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** True when both a username and a password have been configured. Without them the panel stays locked. */
export const adminConfigured = () => Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);

/** Both must match. Each is compared in constant time, and both are always compared, so a wrong username costs the same as a wrong password. */
export function credentialsMatch(username: string, password: string) {
  const user = process.env.ADMIN_USERNAME;
  const pass = process.env.ADMIN_PASSWORD;
  if (!user || !pass) return false;
  const userOk = same(username.trim(), user);
  const passOk = same(password, pass);
  return userOk && passOk;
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

/**
 * Call first in every admin page, before it reads anything. The check in the panel's layout is not enough: a page
 * renders alongside its layout, so its data can end up in the response that sends a signed-out visitor to the login.
 */
export async function adminPage() {
  if (!(await isAdmin())) redirect("/defense/login");
}

/** A fixed key for one purpose, made from the admin secret. */
export const derivedKey = (purpose: string) => mac(`key:${purpose}`).slice(0, 40);

/** Call at the top of every admin action: rendering a form only for admins is not a security boundary. */
export async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not signed in");
}
