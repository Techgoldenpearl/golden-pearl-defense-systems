"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { credentialsMatch, endSession, requireAdmin, startSession } from "@/server/auth";
import { collectionDef, getOrders, getTexts, saveTexts, getPaymentKeys, getSettings, getSubmissions, list, newId, saveHiring, saveList, saveOrders, savePaymentKeys, saveSettings, saveSubmissions, type CollectionKey } from "@/server/store";
import { checkRazorpayKeys, modeOf, validKeyId } from "@/server/payments";
import { checkDrive, currentKey, folderIdOf, saveApplicationToDrive, validConnector } from "@/server/hiring";
import { storeImage } from "@/server/storage";
import { COLLECTIONS, SETTINGS_FIELDS, clean, gaMeasurementId, slugify, type CategoryRow, type Order, type ProductRow, type Settings, type StoreProduct } from "@/lib/schemas";
import { TEXT_BY_KEY } from "@/lib/texts";

/** Every page reads this content, so any change refreshes the whole site. */
const refresh = () => revalidatePath("/", "layout");

const isCollection = (name: string): name is CollectionKey => Object.prototype.hasOwnProperty.call(COLLECTIONS, name);

/* ------------------------------------------------------------------ */
/* Session                                                             */
/* ------------------------------------------------------------------ */

export async function login(_prev: { error: string } | null, form: FormData) {
  // Slow every attempt a little so the credentials cannot be guessed quickly.
  await new Promise((r) => setTimeout(r, 400));
  if (!credentialsMatch(String(form.get("username") ?? ""), String(form.get("password") ?? ""))) return { error: "That username or password is not correct." };
  await startSession();
  redirect("/defense");
}

export async function logout() {
  await endSession();
  redirect("/defense/login");
}

/* ------------------------------------------------------------------ */
/* Collections                                                         */
/* ------------------------------------------------------------------ */

type Row = { id: string } & Record<string, unknown>;

export async function saveItem(collection: string, input: Record<string, unknown>) {
  await requireAdmin();
  if (!isCollection(collection)) throw new Error("Unknown collection");
  const def = await collectionDef(collection);
  const values = clean(def.fields, input);
  const missing = def.fields.find((f) => f.required && !values[f.key]);
  if (missing) return { error: `${missing.label} is required.` };

  const rows = (await list(collection)) as unknown as Row[];
  const id = typeof input.id === "string" && rows.some((r) => r.id === input.id) ? input.id : newId();

  if (collection === "store") {
    // The URL name must be unique, or two products would share one page.
    const base = slugify(String(values.slug || values.name)) || id.slice(0, 8);
    let slug = base;
    for (let n = 2; rows.some((r) => r.id !== id && (r as unknown as StoreProduct).slug === slug); n++) slug = `${base}-${n}`;
    values.slug = slug;
  }

  // Blog posts, catalogue products and product lines each get an address of their own, unique within their kind.
  if (collection === "blog" || collection === "catalogue" || collection === "categories") {
    const base = slugify(String(values.slug || (collection === "blog" ? values.title : values.name))) || id.slice(0, 8);
    let slug = base;
    for (let n = 2; rows.some((r) => r.id !== id && (r as unknown as { slug: string }).slug === slug); n++) slug = `${base}-${n}`;
    values.slug = slug;
  }
  // Renaming a product line's address must carry its products with it.
  if (collection === "categories") {
    const before = rows.find((r) => r.id === id) as unknown as CategoryRow | undefined;
    if (before && before.slug !== values.slug) {
      const products = (await list("catalogue")) as ProductRow[];
      await saveList("catalogue", products.map((p) => (p.category === before.slug ? { ...p, category: String(values.slug) } : p)));
    }
  }

  const row: Row = { id, ...values };
  const at = rows.findIndex((r) => r.id === id);
  if (at >= 0) rows[at] = row;
  else rows.push(row);
  await saveList(collection, rows as never);
  refresh();
  return { ok: true as const, id };
}

export async function deleteItem(collection: string, id: string) {
  await requireAdmin();
  if (!isCollection(collection)) throw new Error("Unknown collection");
  const rows = (await list(collection)) as unknown as Row[];
  await saveList(collection, rows.filter((r) => r.id !== id) as never);
  refresh();
}

export async function moveItem(collection: string, id: string, by: -1 | 1) {
  await requireAdmin();
  if (!isCollection(collection)) throw new Error("Unknown collection");
  const rows = (await list(collection)) as unknown as Row[];
  const from = rows.findIndex((r) => r.id === id);
  const to = from + by;
  if (from < 0 || to < 0 || to >= rows.length) return;
  [rows[from], rows[to]] = [rows[to], rows[from]];
  await saveList(collection, rows as never);
  refresh();
}

export async function updateSettings(input: Record<string, unknown>) {
  await requireAdmin();
  const next = { ...(await getSettings()), ...clean(SETTINGS_FIELDS, input) } as Settings;
  next.whatsapp = next.whatsapp.replace(/\D/g, "");
  next.phone = next.phone.replace(/\D/g, "");
  // The ID is written into a script tag on every page, so only the exact G- form is accepted.
  next.gaId = gaMeasurementId(next.gaId);
  await saveSettings(next);
  refresh();
  return { ok: true as const };
}

/** Saves the wording edited under Page text. Only known keys are kept, and a value equal to the original is dropped. */
export async function savePageText(input: Record<string, unknown>) {
  await requireAdmin();
  const next = { ...(await getTexts()) };
  for (const [key, def] of Object.entries(TEXT_BY_KEY)) {
    if (!(key in input)) continue;
    const v = String(input[key] ?? "").replace(/\r/g, "").trim().slice(0, 3000);
    if (v === "" || v === def.def) delete next[key];
    else next[key] = v;
  }
  await saveTexts(next);
  refresh();
  return { ok: true as const };
}

/* ------------------------------------------------------------------ */
/* Online payment                                                      */
/* ------------------------------------------------------------------ */

/** Saves Razorpay keys, but only after Razorpay itself has accepted them. */
export async function savePaymentKeysAction(input: { keyId: string; keySecret: string }) {
  await requireAdmin();
  const keyId = String(input?.keyId ?? "").trim();
  let keySecret = String(input?.keySecret ?? "").trim();
  if (!validKeyId(keyId)) return { error: "A Razorpay Key ID starts with rzp_test_ (test mode) or rzp_live_ (live mode). Copy it again from the Razorpay dashboard." };
  // Leaving the secret blank keeps the one already saved for the same Key ID.
  if (!keySecret) {
    const saved = await getPaymentKeys();
    if (saved.keyId === keyId) keySecret = saved.keySecret;
  }
  if (!keySecret) return { error: "Enter the Key Secret that Razorpay showed together with this Key ID." };

  const verdict = await checkRazorpayKeys({ keyId, keySecret });
  if (verdict === "rejected") return { error: "Razorpay did not accept this Key ID and Key Secret. Copy both again from the Razorpay dashboard; they must come from the same pair." };
  if (verdict === "unreachable") return { error: "Razorpay could not be reached to check the keys. Check the internet connection and try again." };

  await savePaymentKeys({ keyId, keySecret });
  refresh();
  return { ok: true as const, mode: modeOf(keyId) };
}

export async function removePaymentKeysAction() {
  await requireAdmin();
  await savePaymentKeys({ keyId: "", keySecret: "" });
  refresh();
  return { ok: true as const };
}

/* ------------------------------------------------------------------ */
/* Job applications in Google Drive                                    */
/* ------------------------------------------------------------------ */

/** Saves the Drive folder and its script, but only after the script has opened the folder. */
export async function saveHiringAction(input: { folderUrl: string; scriptUrl: string }) {
  await requireAdmin();
  const folderUrl = String(input?.folderUrl ?? "").trim();
  const scriptUrl = String(input?.scriptUrl ?? "").trim();
  if (!folderIdOf(folderUrl)) return { error: "That is not the link of a Google Drive folder. Open the folder in Drive and copy the address; it looks like https://drive.google.com/drive/folders/…" };
  if (!validConnector(scriptUrl)) return { error: "Paste the web app link that Google showed after Deploy. It starts with https://script.google.com/ and ends with /exec." };
  const key = await currentKey();
  const res = await checkDrive(folderUrl, scriptUrl, key);
  if (!res.ok) return { error: res.error };
  await saveHiring({ folderUrl, scriptUrl, key, folderName: res.folder, sheetUrl: res.sheet, files: res.files });
  // The Careers page offers the resume upload only when Drive can take files.
  refresh();
  return { ok: true as const, folder: res.folder };
}

export async function removeHiringAction() {
  await requireAdmin();
  await saveHiring(null);
  refresh();
}

/** Saves one application from the inbox to Drive: one sent before it was connected, or that did not get through. */
export async function sendToDrive(id: string) {
  await requireAdmin();
  const s = (await getSubmissions()).find((x) => x.id === id && x.kind === "application");
  if (!s) return { error: "That application is no longer in the inbox." };
  const res = await saveApplicationToDrive(s);
  revalidatePath("/defense", "layout");
  return res.ok ? { ok: true as const } : { error: res.error };
}

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

export async function uploadImage(form: FormData) {
  await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || !file.type.startsWith("image/")) return { error: "Choose an image file." };
  if (file.size > 8 * 1024 * 1024) return { error: "That image is larger than 8 MB." };
  let out: Buffer;
  try {
    // Re-encode everything: this strips metadata, caps the size and rejects files that are not really images.
    out = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize(2400, 2400, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return { error: "That file could not be read as an image." };
  }
  try {
    return { url: await storeImage(`${newId()}.webp`, out, "image/webp") };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "The image could not be saved." };
  }
}

/* ------------------------------------------------------------------ */
/* Orders and inbox                                                    */
/* ------------------------------------------------------------------ */

const STATUSES: Order["status"][] = ["awaiting-payment", "paid", "whatsapp", "shipped", "delivered", "cancelled"];

export async function setOrderStatus(id: string, status: string) {
  await requireAdmin();
  if (!STATUSES.includes(status as Order["status"])) throw new Error("Unknown status");
  const orders = await getOrders();
  const order = orders.find((o) => o.id === id);
  if (!order) return;
  order.status = status as Order["status"];
  await saveOrders(orders);
  revalidatePath("/defense", "layout");
}

export async function markSubmission(id: string, read: boolean) {
  await requireAdmin();
  const all = await getSubmissions();
  const s = all.find((x) => x.id === id);
  if (!s) return;
  s.read = read;
  await saveSubmissions(all);
  revalidatePath("/defense", "layout");
}

export async function deleteSubmission(id: string) {
  await requireAdmin();
  await saveSubmissions((await getSubmissions()).filter((s) => s.id !== id));
  revalidatePath("/defense", "layout");
}
