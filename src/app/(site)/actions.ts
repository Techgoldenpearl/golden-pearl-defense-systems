"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { buyableProducts, getOrders, getSettings, getSubmissions, list, newId, saveList, saveOrders, saveSubmissions } from "@/server/store";
import { createRazorpayOrder, modeOf, razorpayKeys, signatureValid } from "@/server/payments";
import { notifyWhatsApp } from "@/server/notify";
import { saveApplicationToDrive, uploadResume } from "@/server/hiring";
import { waLink, waMessage } from "@/lib/whatsapp";
import { rupees, type Customer, type Order, type Spec, type Submission } from "@/lib/schemas";

const text = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);

/* ------------------------------------------------------------------ */
/* Enquiries and job applications                                      */
/* ------------------------------------------------------------------ */

/** The column the resume has in the hiring sheet; the form sends a field with this label. */
const RESUME = "Resume / portfolio link";

export type FormInput = { kind: "enquiry" | "application"; name: string; phone: string; email: string; fields: Spec[]; /** Honeypot: real visitors leave this empty. */ website?: string };

/**
 * Stores a form submission in the admin inbox. An enquiry gets back a WhatsApp
 * link that delivers the same message to the company number. A job application
 * goes to the hiring sheet in Google Drive instead, and a resume file (`resume`
 * in `upload`) is saved to the same folder first, so an application is never
 * accepted without the file the applicant chose.
 */
export async function submitForm(input: FormInput, upload?: FormData) {
  if (text(input.website)) return { ok: true as const, wa: "" }; // a bot filled the hidden field
  const name = text(input.name, 120);
  const phone = text(input.phone, 30);
  const email = text(input.email, 160);
  if (!name) return { error: "Please enter your name." };
  if (!phone && !email) return { error: "Please give a phone number or an email so we can reply." };

  const fields = (Array.isArray(input.fields) ? input.fields : []).slice(0, 12).map((f) => ({ label: text(f?.label, 60), value: text(f?.value, 2000) }));
  const kind = input.kind === "application" ? "application" : "enquiry";
  if (kind === "application") {
    const resume = fields.find((f) => f.label === RESUME);
    if (!resume) return { error: "Please add your resume." };
    const file = upload?.get("resume");
    if (file instanceof File) {
      const saved = await uploadResume(file, [name, fields.find((f) => f.label === "Applying for")?.value].filter(Boolean).join(" - "));
      if (!saved.ok) return { error: saved.error };
      resume.value = saved.url;
    } else if (!/^https?:\/\//i.test(resume.value)) return { error: "Please add your resume: upload a file or share its link." };
  }
  const record: Submission = { id: newId(), kind, at: new Date().toISOString(), name, phone, email, fields, read: false };
  await saveSubmissions([record, ...(await getSubmissions())].slice(0, 2000));
  revalidatePath("/defense", "layout");
  // Google takes a few seconds, so the applicant does not wait for it. If it fails, the inbox still has the application and offers to save it again.
  if (kind === "application") {
    after(() => saveApplicationToDrive(record));
    return { ok: true as const, wa: "" };
  }

  const settings = await getSettings();
  const message = waMessage("New website enquiry", [{ label: "Name", value: name }, { label: "Phone", value: phone }, { label: "Email", value: email }, ...fields], "Sent from goldenpearldefensesystems.com");
  await notifyWhatsApp(settings.whatsapp, message);
  return { ok: true as const, wa: waLink(settings.whatsapp, message) };
}

/* ------------------------------------------------------------------ */
/* Store checkout                                                      */
/* ------------------------------------------------------------------ */

const orderNumber = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `GP${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
};

function orderMessage(o: Order) {
  return waMessage(
    `Paid order ${o.number}`,
    [
      ...o.items.map((i) => ({ label: `${i.qty} × ${i.name}`, value: rupees(i.price * i.qty) })),
      { label: "Shipping", value: o.shipping ? rupees(o.shipping) : "Free" },
      { label: "Total", value: rupees(o.total) },
      { label: "Name", value: o.customer.name },
      { label: "Phone", value: o.customer.phone },
      { label: "Email", value: o.customer.email },
      { label: "Address", value: [o.customer.address, o.customer.city, o.customer.state, o.customer.pincode].filter(Boolean).join(", ") },
      { label: "Note", value: o.customer.note },
    ],
    "Payment received through Razorpay.",
  );
}

/**
 * Creates an order from a cart and opens it with Razorpay. Prices, names and
 * stock are always read from the server's own catalogue: nothing about money
 * is taken from the browser. Payment is online only.
 */
export async function placeOrder(cart: { slug: string; qty: number }[], customerIn: Partial<Customer>) {
  const customer: Customer = {
    name: text(customerIn.name, 120),
    phone: text(customerIn.phone, 30),
    email: text(customerIn.email, 160),
    address: text(customerIn.address, 400),
    city: text(customerIn.city, 80),
    state: text(customerIn.state, 80),
    pincode: text(customerIn.pincode, 12),
    note: text(customerIn.note, 600),
  };
  const keys = await razorpayKeys();
  if (!keys) return { error: "Online payment is not available at the moment. Please try again later." };
  if (!customer.name || !customer.phone || !customer.address || !customer.city || !customer.pincode) return { error: "Please fill in your name, phone and full delivery address." };
  if (!/^\d{6}$/.test(customer.pincode)) return { error: "Please enter a six-digit PIN code." };

  const catalogue = await buyableProducts();
  const items = [];
  for (const line of Array.isArray(cart) ? cart.slice(0, 40) : []) {
    const product = catalogue.find((p) => p.slug === line?.slug);
    const qty = Math.floor(Number(line?.qty));
    if (!product || !(qty > 0)) continue;
    if (qty > product.stock) return { error: `Only ${product.stock} of ${product.name} ${product.stock === 1 ? "is" : "are"} in stock.` };
    items.push({ slug: product.slug, name: product.name, price: product.price, qty });
  }
  if (!items.length) return { error: "Your cart is empty." };

  const settings = await getSettings();
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = settings.freeShippingOver > 0 && subtotal >= settings.freeShippingOver ? 0 : settings.shippingFlat;
  const order: Order = { id: newId(), number: orderNumber(), at: new Date().toISOString(), status: "awaiting-payment", items, subtotal, shipping, total: subtotal + shipping, customer, razorpayOrderId: "", razorpayPaymentId: "" };

  try {
    order.razorpayOrderId = await createRazorpayOrder(keys, order.total, order.number);
  } catch {
    return { error: "The payment gateway could not be reached. Please try again in a moment." };
  }
  await saveOrders([order, ...(await getOrders())]);
  revalidatePath("/defense", "layout");
  return {
    ok: true as const,
    orderId: order.id,
    number: order.number,
    amount: order.total,
    razorpayOrderId: order.razorpayOrderId,
    keyId: keys.keyId,
    mode: modeOf(keys.keyId),
    customer: { name: customer.name, email: customer.email, phone: customer.phone },
  };
}

/** Called after Razorpay Checkout succeeds. The order is only marked paid if the signature proves it. */
export async function confirmPayment(input: { orderId: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) {
  const orders = await getOrders();
  const order = orders.find((o) => o.id === input?.orderId);
  if (!order || order.razorpayOrderId !== input.razorpayOrderId) return { error: "We could not find that order." };
  if (order.status === "paid") return { ok: true as const, orderId: order.id };
  const keys = await razorpayKeys();
  if (!keys || !signatureValid(order.razorpayOrderId, text(input.razorpayPaymentId, 80), text(input.razorpaySignature, 200), keys.keySecret)) return { error: "The payment could not be verified. If money was deducted, contact us with your order number." };

  order.status = "paid";
  order.razorpayPaymentId = text(input.razorpayPaymentId, 80);
  await saveOrders(orders);

  // Take the sold units out of stock.
  const products = await list("store");
  for (const item of order.items) {
    const p = products.find((x) => x.slug === item.slug);
    if (p) p.stock = Math.max(0, p.stock - item.qty);
  }
  await saveList("store", products);
  revalidatePath("/", "layout");

  const settings = await getSettings();
  await notifyWhatsApp(settings.whatsapp, orderMessage(order));
  return { ok: true as const, orderId: order.id };
}
