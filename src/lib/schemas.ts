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

/** A product of the technical catalogue (the Products pages). Text lists are kept as plain text so one form edits them. */
export type ProductRow = {
  id: string;
  slug: string;
  code: string;
  name: string;
  /** Slug of the product line it belongs to. */
  category: string;
  tagline: string;
  summary: string;
  /** Paragraphs, separated by a blank line. */
  overview: string;
  highlights: Spec[];
  specs: Spec[];
  /** label = title, value = text. */
  features: Spec[];
  /** One reading per line. */
  telemetry: string;
  /** One variant per line: CODE | Name | Note. */
  variants: string;
  model: string;
  image: string;
  published: boolean;
};
export type CategoryRow = { id: string; slug: string; name: string; tagline: string; summary: string; model: string; kind: string; image: string; telemetry: string; published: boolean };
export type SoftwareRow = { id: string; name: string; status: string; summary: string; link: string; published: boolean };
export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  cover: string;
  coverAlt: string;
  author: string;
  date: string;
  category: string;
  tags: string;
  content: string;
  images: string[];
  seoTitle: string;
  seoDescription: string;
  published: boolean;
};
export type TitleText = { id: string; title: string; text: string };
export type StackRow = { id: string; title: string; items: string; text: string };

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
  /** For a list of pairs: what the two boxes and the add button say. */
  pair?: { a: string; b: string; add: string };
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
  blog: {
    title: "Blog",
    singular: "blog post",
    note: "Articles for the Blog page. Each post gets its own address (/blog/url-name), shows up in the sitemap and RSS feed, and can carry its own search title and description. Only published posts are visible. The newest date shows first.",
    titleKey: "title",
    subtitleKey: "date",
    imageKey: "cover",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, help: "The headline of the article. Also the default search-result title." },
      { key: "slug", label: "URL name", type: "text", help: "Lowercase letters and dashes, e.g. how-interceptor-drones-work. Leave empty to make one from the title. Do not change it after the post is public." },
      { key: "date", label: "Publish date", type: "date" },
      { key: "category", label: "Category", type: "text", help: "For example: Counter-drone, Electronics, Company news." },
      { key: "tags", label: "Tags", type: "text", help: "Separated by commas, e.g. drones, defence, india. Used as search keywords." },
      { key: "author", label: "Author", type: "text" },
      { key: "excerpt", label: "Short summary", type: "textarea", rows: 3, help: "Two sentences. Shown on the blog list and used as the search description when none is set below." },
      { key: "cover", label: "Cover image", type: "image", help: "A wide picture, at least 1600 × 900 px. Shown on the list, at the top of the article and when the link is shared." },
      { key: "coverAlt", label: "Cover image description", type: "text", help: "Describes the picture for search engines and screen readers." },
      {
        key: "content",
        label: "Article",
        type: "textarea",
        rows: 24,
        help: "Write plain paragraphs, separated by a blank line. ## Heading, ### Smaller heading. A line starting with - is a bullet; 1. a numbered point; > a quote. **bold**, *italic*, [link text](https://…). To place one of the pictures added below, write [image 1] on its own line.",
      },
      { key: "images", label: "Pictures inside the article", type: "images", help: "Upload here, then write [image 1], [image 2]… in the article where each should appear." },
      { key: "seoTitle", label: "Search title (SEO)", type: "text", help: "Optional. Up to about 60 characters. Empty uses the post title." },
      { key: "seoDescription", label: "Search description (SEO)", type: "textarea", rows: 3, help: "Optional. Up to about 155 characters. Empty uses the short summary." },
      { key: "published", label: "Published", type: "checkbox" },
    ],
  },
  catalogue: {
    title: "Catalogue products",
    singular: "product",
    note: "The products on the Products pages (not the store). Each one gets its own page under its product line. The order here is the order in the menus and on the line's page. The live 3D model is optional: a product without one shows its picture.",
    titleKey: "name",
    subtitleKey: "category",
    imageKey: "image",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "URL name", type: "text", help: "Lowercase letters and dashes. Leave empty to make one from the name." },
      { key: "code", label: "Product code", type: "text", help: "For example GP-12." },
      // The choices are the product lines (see collectionDef in src/server/store.ts).
      { key: "category", label: "Product line", type: "select", options: [""], required: true, help: "Choose the line it belongs to. Add or edit lines under Product lines." },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "summary", label: "Summary", type: "textarea", rows: 3 },
      { key: "overview", label: "Overview", type: "textarea", rows: 8, help: "Separate paragraphs with a blank line. The first is shown larger." },
      { key: "highlights", label: "Headline figures", type: "specs", help: "Three figures shown under the top of the page, e.g. Top speed: 300 km/h." },
      { key: "features", label: "Capabilities", type: "specs", pair: { a: "Title", b: "Text", add: "Add a capability" } },
      { key: "specs", label: "Technical data", type: "specs" },
      { key: "telemetry", label: "Telemetry lines", type: "textarea", rows: 5, help: "One short reading per line, e.g. LOOP = 8.0 KHZ. They scroll over the model." },
      { key: "variants", label: "Variants", type: "textarea", rows: 4, help: "Optional, one per line: CODE | Name | Note, e.g. TYPE 01 | Falcon | Short range." },
      { key: "model", label: "Live 3D model", type: "select", options: MODEL_KEYS, help: "Optional. Leave empty to use the model named like the URL name, if there is one." },
      { key: "image", label: "Picture", type: "image", help: "Shown in place of the live model when the product has none." },
      { key: "published", label: "Published", type: "checkbox" },
    ],
  },
  categories: {
    title: "Product lines",
    singular: "product line",
    note: "The lines shown on the Products page, in the menus and on the home page. The order here is the order everywhere. A line of kind Several products lists its products; Single product is that one product's page; Software lists the Software items.",
    titleKey: "name",
    subtitleKey: "tagline",
    imageKey: "image",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "slug", label: "URL name", type: "text", help: "Lowercase letters and dashes. Leave empty to make one from the name. Products are linked to a line by this name." },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "summary", label: "Summary", type: "textarea", rows: 3 },
      { key: "kind", label: "Kind", type: "select", options: ["range", "single", "teaser"], help: "range = several products, single = one product's page, teaser = the Software line." },
      { key: "model", label: "Home page model", type: "select", options: MODEL_KEYS, help: "Optional." },
      { key: "image", label: "Home page picture", type: "image", help: "Shown on the home page while this line is active. Wide, about 5:4." },
      { key: "telemetry", label: "Telemetry lines", type: "textarea", rows: 4, help: "One short reading per line." },
      { key: "published", label: "Shown on the site", type: "checkbox" },
    ],
  },
  software: {
    title: "Software",
    singular: "software product",
    note: "Software products shown on the Software page and in the menu. Add the name now; add a summary and mark it Launched when it is ready to be described.",
    titleKey: "name",
    subtitleKey: "status",
    fields: [
      { key: "name", label: "Name", type: "text", required: true },
      { key: "status", label: "Status", type: "select", options: ["Coming soon", "Launched"] },
      { key: "summary", label: "What it does", type: "textarea", rows: 4, help: "Optional. While empty, the page shows a redacted placeholder." },
      { key: "link", label: "Link", type: "url", help: "Optional. Where to open or try it once launched." },
      { key: "published", label: "Shown on the site", type: "checkbox" },
    ],
  },
  doctrine: {
    title: "Doctrine steps",
    singular: "step",
    note: "The steps of \"From detect to defeat\" on the Counter-Drone page. They are numbered by their order. The small animated drawing beside each step stays as designed (it covers the first four).",
    titleKey: "title",
    fields: [
      { key: "title", label: "Step", type: "text", required: true },
      { key: "text", label: "Text", type: "textarea", rows: 3 },
    ],
  },
  pillars: {
    title: "Company pillars",
    singular: "pillar",
    note: "The cards under the photo on the About page.",
    titleKey: "title",
    fields: [
      { key: "title", label: "Title", type: "text", required: true },
      { key: "text", label: "Text", type: "textarea", rows: 3 },
    ],
  },
  stack: {
    title: "Stack layers",
    singular: "layer",
    note: "The layers beside the 3D stack on the About page, top layer first. They are numbered from the bottom. The 3D stack itself is fixed.",
    titleKey: "title",
    subtitleKey: "items",
    fields: [
      { key: "title", label: "Layer", type: "text", required: true },
      { key: "items", label: "What is in it", type: "text", help: "e.g. Interceptor Drone · Interceptor Missile" },
      { key: "text", label: "Text", type: "textarea", rows: 3 },
    ],
  },
  sectors: {
    title: "Customer sectors",
    singular: "sector",
    note: "The kinds of customer on the Customers page.",
    titleKey: "title",
    fields: [
      { key: "title", label: "Sector", type: "text", required: true },
      { key: "text", label: "Text", type: "textarea", rows: 3 },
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
        out[f.key] = String(v ?? "").trim().slice(0, f.type === "textarea" ? 50000 : 300);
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
