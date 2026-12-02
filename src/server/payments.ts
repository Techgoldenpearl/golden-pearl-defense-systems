/**
 * Razorpay, called directly over its REST API (no SDK needed).
 *
 * The keys are entered in the admin panel (Settings → Online payment) and kept
 * in /data/payments.json on the server. RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
 * in the environment are used when nothing has been saved there. The secret
 * never leaves the server: the browser only ever receives the Key ID.
 */

import { createHmac, timingSafeEqual } from "crypto";
import { getPaymentKeys } from "./store";

export type RazorpayKeys = { keyId: string; keySecret: string };
export type PaymentMode = "test" | "live";

const KEY_ID = /^rzp_(test|live)_[A-Za-z0-9]{6,40}$/;
export const validKeyId = (id: string) => KEY_ID.test(id);
export const modeOf = (keyId: string): PaymentMode => (keyId.startsWith("rzp_live_") ? "live" : "test");

/** The keys in use, or null when online payment has not been set up. */
export async function razorpayKeys(): Promise<(RazorpayKeys & { source: "admin" | "env" }) | null> {
  const saved = await getPaymentKeys();
  if (saved.keyId && saved.keySecret) return { ...saved, source: "admin" };
  const keyId = process.env.RAZORPAY_KEY_ID || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
  return keyId && keySecret ? { keyId, keySecret, source: "env" } : null;
}

/** What the rest of the app may know about the gateway. Never includes the secret. */
export async function paymentStatus(): Promise<{ ready: false } | { ready: true; keyId: string; mode: PaymentMode; source: "admin" | "env" }> {
  const keys = await razorpayKeys();
  return keys ? { ready: true, keyId: keys.keyId, mode: modeOf(keys.keyId), source: keys.source } : { ready: false };
}

const basic = (k: RazorpayKeys) => `Basic ${Buffer.from(`${k.keyId}:${k.keySecret}`).toString("base64")}`;

/** Asks Razorpay whether a Key ID and Secret belong together. */
export async function checkRazorpayKeys(keys: RazorpayKeys): Promise<"ok" | "rejected" | "unreachable"> {
  try {
    const res = await fetch("https://api.razorpay.com/v1/orders?count=1", { headers: { Authorization: basic(keys) }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (res.ok) return "ok";
    return res.status === 401 ? "rejected" : "unreachable";
  } catch {
    return "unreachable";
  }
}

/** Creates a Razorpay order for an amount in rupees and returns its id. */
export async function createRazorpayOrder(keys: RazorpayKeys, amountRupees: number, receipt: string) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: basic(keys), "Content-Type": "application/json" },
    // Razorpay works in the smallest currency unit: paise.
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: "INR", receipt: receipt.slice(0, 40) }),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Razorpay refused the order (${res.status})`);
  const data = (await res.json()) as { id?: string };
  if (!data.id) throw new Error("Razorpay returned no order id");
  return data.id;
}

/**
 * Confirms a payment really came from Razorpay: the signature must equal
 * HMAC-SHA256("<order id>|<payment id>") keyed with the account secret.
 */
export function signatureValid(orderId: string, paymentId: string, signature: string, secret: string) {
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
