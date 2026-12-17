/**
 * Shapes of everything the admin panel manages, and the form fields used to
 * edit each one. Shared by the server (to validate what it saves) and the
 * admin UI (to draw the forms), so the two can never drift apart.
 */

export type Spec = { label: string; value: string };

export type TeamMember = {
  id: string;
  name: string;
  role: string;
  /** The level of the organisation chart this person sits on; see TEAM_GROUPS. */
  group: string;
  /** Public LinkedIn profile; the card on the team page opens it. */
  linkedin: string;
  photo: string;
};

/** The levels of the team chart, top of the company first. */
export const TEAM_GROUPS = ["Founder", "Core team", "Engineering"];
export type Job = { id: string; title: string; team: string; location: string; type: string; summary: string; posted: string; open: boolean };
export type Org = { id: string; name: string; short: string; city: string; kind: string; url: string; logo: string; image: string; about: string };
export type SocialPost = { id: string; network: string; url: string; caption: string };
export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  sku: string;
  price: number;
  /** Shown as "Coming soon" in place of the price, and cannot be bought, until this is switched off in the admin panel. */
  comingSoon: boolean;
  compareAt: number;
  stock: number;
  short: string;
  description: string;
  specs: Spec[];
  images: string[];
  /** Key of a live 3D model to show on the product page (see src/three/models). */
  model: string;
  published: boolean;
  /** Shown in the "Best sellers" row on the store page. */
  bestSeller: boolean;
};
/** One slide of the carousel at the top of the store. Clicking it opens the products of `category`. */
export type Banner = { id: string; title: string; subtitle: string; category: string; cta: string; image: string; published: boolean };

export type Settings = {
  email: string;
  phone: string;
  phoneDisplay: string;
  /** Digits only, with country code, e.g. 917999994187. Enquiries and orders are sent here. */
  whatsapp: string;
  address: string;
  instagramUrl: string;
  instagramHandle: string;
  instagramProfileEmbed: boolean;
  linkedinUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  visionTitle: string;
  vision: string;
  shippingFlat: number;
  freeShippingOver: number;
  /** Heading, line and button of the best sellers row on the store page. */
  bestSellersTitle: string;
  bestSellersText: string;
  bestSellersCta: string;
  favicon: string;
  /** Google Analytics measurement ID (G-XXXXXXX). Empty turns tracking off. */
  gaId: string;
};

export type Customer = { name: string; phone: string; email: string; address: string; city: string; state: string; pincode: string; note: string };
export type OrderItem = { slug: string; name: string; price: number; qty: number };
export type Order = {
  id: string;
  number: string;
  at: string;
  status: "awaiting-payment" | "paid" | "whatsapp" | "shipped" | "delivered" | "cancelled";
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  customer: Customer;
  razorpayOrderId: string;
  razorpayPaymentId: string;
};
export type Submission = { id: string; kind: "enquiry" | "application"; at: string; name: string; phone: string; email: string; fields: Spec[]; read: boolean; /** Saved to the hiring sheet in Google Drive. */ drive?: boolean; /** Why it could not be saved there, until it has been. */ driveError?: string };

export type Field = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "checkbox" | "select" | "image" | "images" | "specs" | "date" | "url";
  options?: string[];
  /** What a select shows for its empty option. */
  noneLabel?: string;
  required?: boolean;
  help?: string;
  /** Lines a textarea shows before it starts to grow with its text. */
  rows?: number;
};

export type CollectionDef = {
  title: string;
  singular: string;
  note?: string;
  /** Field shown as each row's heading, and the one beneath it. */
  titleKey: string;
  subtitleKey?: string;
  imageKey?: string;
  fields: Field[];
};

export const MODEL_KEYS = ["", "flight-controller-f405", "flight-controller", "flight-controller-x", "esc", "elrs", "gps", "motor", "pdb", "quadcopter", "vtol", "interceptor-drone", "interceptor-missile", "thrust-bench", "test-rig", "indoor-flight-test", "drone-factory"];

const orgFields: Field[] = [
  { key: "name", label: "Name", type: "text", required: true },
  { key: "short", label: "Short name / initials", type: "text", help: "Shown when there is no logo." },
  { key: "kind", label: "Relationship", type: "text", help: "For example: Technology partner, Supplier." },
  { key: "city", label: "City", type: "text" },
  { key: "url", label: "Website", type: "url" },
  { key: "logo", label: "Logo", type: "image" },
  { key: "image", label: "Photo", type: "image" },
  { key: "about", label: "About", type: "textarea" },
];

export const COLLECTIONS = {
  team: {
    title: "Team",
    singular: "team member",
    note: "The team page is an organisation chart: Founder on top, then the Core team, then Engineering. Inside each level the order here is the order on the site; use the arrows to move people.",
    titleKey: "name",
    subtitleKey: "role",
    imageKey: "photo",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "role", label: "Role / post", type: "text", required: true },
      { key: "group", label: "Level in the chart", type: "select", options: TEAM_GROUPS, help: "Founder is the top level, Core team the second, Engineering the third." },
      { key: "linkedin", label: "LinkedIn profile", type: "url", help: "Clicking the person's card on the team page opens this. Leave empty for no link." },
      { key: "photo", label: "Photo", type: "image", help: "Portrait or square, at least 800 px wide, with the face in the upper half." },
    ],
  },
  jobs: {
    title: "Careers",
    singular: "job posting",
    note: "Only postings marked open appear on the Careers page. Where applications are saved is set under Settings → Job applications.",
    titleKey: "title",
    subtitleKey: "team",
    fields: [
      { key: "title", label: "Job title", type: "text", required: true },
      { key: "team", label: "Team", type: "text" },
      { key: "location", label: "Location", type: "text" },
      { key: "type", label: "Type", type: "select", options: ["Full-time", "Part-time", "Internship", "Contract"] },
      { key: "summary", label: "Summary and requirements", type: "textarea", rows: 18, help: "Start a line with a dash (-) to show it as a point; put two spaces before the dash to place it under the point above. A line that ends with a colon (:) becomes a heading, and so does a short line right above its text. Visitors see everything before the first list of points (or the first two points, if it starts with them) and open the rest with a click. “On-site only” is added to every posting." },
      { key: "posted", label: "Posted on", type: "date", help: "For your own record. It is not shown on the website." },
      { key: "open", label: "Open for applications", type: "checkbox" },
    ],
  },
  partners: { title: "Partners & Associates", singular: "partner", titleKey: "name", subtitleKey: "kind", imageKey: "logo", fields: orgFields },
  social: {
    title: "Social posts",
    singular: "post",
    note: "Paste the link of an Instagram or LinkedIn post. The newest should be first. Posts must be public to appear.",
    titleKey: "url",
    subtitleKey: "network",
    fields: [
      { key: "network", label: "Network", type: "select", options: ["instagram", "linkedin"] },
      { key: "url", label: "Post link", type: "url", required: true, help: "Instagram: https://www.instagram.com/p/…  LinkedIn: copy the link from the post's menu." },
      { key: "caption", label: "Note (not shown)", type: "text" },
    ],
  },
  store: {
    title: "Store products",
    singular: "product",
    note: "Prices are in rupees, inclusive of tax. Unpublished products are hidden from the store. A product marked Coming soon is shown without its price and cannot be bought.",
    titleKey: "name",
    subtitleKey: "category",
    imageKey: "images",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "URL name", type: "text", help: "Lowercase letters and dashes. Leave empty to make one from the name." },
      { key: "category", label: "Category", type: "text" },
      { key: "sku", label: "SKU", type: "text" },
      { key: "price", label: "Price (₹)", type: "number", required: true },
      { key: "comingSoon", label: "Coming soon", type: "checkbox", help: "While ticked, the store shows “Coming soon” instead of the price and the product cannot be bought. Untick it once the price and details are final." },
      { key: "compareAt", label: "Strike-through price (₹)", type: "number", help: "Optional. Shown crossed out next to the price." },
      { key: "stock", label: "Stock", type: "number" },
      { key: "short", label: "Short description", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "specs", label: "Specifications", type: "specs" },
      { key: "images", label: "Images", type: "images" },
      { key: "model", label: "Live 3D model", type: "select", options: MODEL_KEYS, help: "Optional. Shows the interactive model on the product page. flight-controller-f405, flight-controller and flight-controller-x are the Niyantrak F405, H7 and X boards." },
      { key: "published", label: "Published", type: "checkbox" },
      { key: "bestSeller", label: "Best seller", type: "checkbox", help: "Shown in the Best sellers row on the store page, in the order of this list." },
    ],
  },
  banners: {
    title: "Store banners",
    singular: "banner",
    note: "The sliding banners at the top of the store. Each one opens the products of its category. The order here is the order they slide in.",
    titleKey: "title",
    subtitleKey: "category",
    imageKey: "image",
    fields: [
      { key: "title", label: "Headline", type: "text", required: true },
      { key: "subtitle", label: "Line under the headline", type: "text" },
      // The choices are filled in from the categories of the store products (see collectionDef in src/server/store.ts).
      { key: "category", label: "Opens category", type: "select", options: [""], noneLabel: "All products", help: "Clicking the banner shows every product in this category. Categories come from your store products." },
      { key: "cta", label: "Button text", type: "text", help: "The button under the product, which opens the category. Leave empty for “View all products”." },
      { key: "image", label: "Banner image", type: "image", required: true, help: "A wide picture, about 2400 × 1000 px. Keep the product in the middle and the top third plain: the headline is written over it, and phones show only the middle of the picture." },
      { key: "published", label: "Show on the store", type: "checkbox" },
    ],
  },
} satisfies Record<string, CollectionDef>;

export type CollectionName = keyof typeof COLLECTIONS;

export const SETTINGS_FIELDS: Field[] = [
  { key: "visionTitle", label: "Vision headline", type: "text", help: "Devanagari text is set in the Sanskrit face, in gold; Latin text in the display face." },
  { key: "vision", label: "Vision statement", type: "textarea" },
  { key: "email", label: "Email", type: "text" },
  { key: "phone", label: "Phone (digits)", type: "text" },
  { key: "phoneDisplay", label: "Phone (as displayed)", type: "text" },
  { key: "whatsapp", label: "WhatsApp number", type: "text", help: "Digits with country code, e.g. 917999994187. Enquiries and orders are sent here." },
  { key: "address", label: "Address", type: "text" },
  { key: "instagramUrl", label: "Instagram page", type: "url" },
  { key: "instagramHandle", label: "Instagram handle", type: "text" },
  { key: "instagramProfileEmbed", label: "Show Instagram's live profile feed", type: "checkbox", help: "Works only if the account is public and professional. Otherwise leave off and add post links under Social posts." },
  { key: "linkedinUrl", label: "LinkedIn page", type: "url" },
  { key: "youtubeUrl", label: "YouTube channel", type: "url", help: "Leave empty to hide it from the site." },
  { key: "facebookUrl", label: "Facebook page", type: "url", help: "Leave empty to hide it from the site." },
  { key: "bestSellersTitle", label: "Store: best sellers heading", type: "text", help: "The heading above the best sellers on the store page. The last word is shown in gold." },
  { key: "bestSellersText", label: "Store: best sellers line", type: "text", help: "The short line beside the heading. Leave empty to hide it." },
  { key: "bestSellersCta", label: "Store: best sellers button", type: "text", help: "The button that opens the page with every product. Leave empty for “View more”." },
  { key: "favicon", label: "Browser tab icon (favicon)", type: "image", help: "A square image, 512 × 512 px or larger, PNG with a transparent background. Used for the browser tab, phone home screens and search results. Clear it to go back to the shield. Browsers keep the old icon for a while; a hard refresh shows the new one." },
  { key: "shippingFlat", label: "Shipping charge (₹)", type: "number" },
  { key: "freeShippingOver", label: "Free shipping above (₹)", type: "number", help: "0 turns free shipping off." },
  {
    key: "gaId",
    label: "Google Analytics measurement ID",
    type: "text",
    help: "Looks like G-XXXXXXXXXX: Google Analytics → Admin → Data streams → your web stream. Visits, pages and store purchases are then reported to Google Analytics and shown under Analytics here. Leave empty to turn tracking off.",
  },
];

/** A Google Analytics 4 measurement ID, upper-cased, or empty when the text is not one. */
export const gaMeasurementId = (s: string) => {
  const id = s.trim().toUpperCase();
  return /^G-[A-Z0-9]{4,20}$/.test(id) ? id : "";
};

/** An image the site may show: one of its own under /media/, or an upload in the project's Vercel Blob store (see storeImage). */
const isImageUrl = (v: unknown): v is string => typeof v === "string" && (v.startsWith("/media/") || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/uploads\/[^?#\s]+$/.test(v));

/** Keeps only the fields a form defines, coerced to the right type. Never trust what a browser sends. */
export function clean(fields: Field[], input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = input[f.key];
    switch (f.type) {
      case "number": {
        const n = Number(v);
        out[f.key] = Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
        break;
      }
      case "checkbox":
        out[f.key] = v === true || v === "true" || v === "on";
        break;
      case "images":
        out[f.key] = Array.isArray(v) ? v.filter(isImageUrl).slice(0, 12) : [];
        break;
      case "image":
        out[f.key] = isImageUrl(v) ? v : "";
        break;
      case "specs":
        out[f.key] = Array.isArray(v)
          ? v
              .map((s) => ({ label: String((s as Spec)?.label ?? "").slice(0, 80), value: String((s as Spec)?.value ?? "").slice(0, 200) }))
              .filter((s) => s.label || s.value)
              .slice(0, 30)
          : [];
        break;
      case "select":
        out[f.key] = f.options?.includes(String(v ?? "")) ? String(v ?? "") : (f.options?.[0] ?? "");
        break;
      case "url": {
        const s = String(v ?? "").trim();
        out[f.key] = /^https?:\/\//i.test(s) ? s.slice(0, 500) : "";
        break;
      }
      default:
        out[f.key] = String(v ?? "").trim().slice(0, f.type === "textarea" ? 10000 : 300);
    }
  }
  return out;
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Address of the store page that lists one category. */
export const categoryHref = (category: string) => `/store/category/${slugify(category)}`;

export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
