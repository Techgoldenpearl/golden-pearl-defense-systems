/**
 * Content store for everything managed from the admin panel.
 *
 * Every read and write in the app goes through this module; where the data
 * actually lives (files locally, Redis and Blob on Vercel) is storage.ts.
 */

import { randomUUID } from "crypto";
import { readDoc, writeDoc } from "./storage";

export { UPLOADS } from "./storage";
import { company } from "@/data/site";
import { COLLECTIONS, categoryHref, slugify, type Banner, type BlogPost, type CategoryRow, type CollectionDef, type Job, type Order, type Org, type ProductRow, type Settings, type SocialPost, type SoftwareRow, type StackRow, type StoreProduct, type Submission, type TeamMember, type TitleText } from "@/lib/schemas";
import { buildCatalogue, categorySlug, type Catalogue } from "@/lib/catalogue";
import { SEED_CATEGORIES, SEED_DOCTRINE, SEED_PILLARS, SEED_PRODUCTS, SEED_SECTORS, SEED_SOFTWARE, SEED_STACK } from "./seeds";

/* ------------------------------------------------------------------ */
/* Seeds: what the site shows before anything has been edited          */
/* ------------------------------------------------------------------ */

const SEED_SETTINGS: Settings = {
  email: company.email,
  phone: company.phone,
  phoneDisplay: company.phoneDisplay,
  whatsapp: `91${company.phone}`,
  address: company.address,
  instagramUrl: "https://www.instagram.com/goldenpearldefensesystems/",
  instagramHandle: "goldenpearldefensesystems",
  instagramProfileEmbed: false,
  linkedinUrl: "https://in.linkedin.com/company/goldenpearldefensesystems",
  youtubeUrl: "https://www.youtube.com/@goldenpearldefensesystem",
  facebookUrl: "https://www.facebook.com/goldenpearldefensesystems",
  visionTitle: "राष्ट्ररक्षायै समर्पितम्",
  vision: "Dedicated to the defence of the nation.",
  shippingFlat: 99,
  freeShippingOver: 5000,
  bestSellersTitle: "Best selling products",
  bestSellersText: "Bench tested and ready to ship.",
  bestSellersCta: "View more",
  favicon: "",
  gaId: "",
};

const SEED_TEAM: TeamMember[] = [
  // LinkedIn profiles as entered in the admin panel; change them there.
  {
    id: "t1",
    name: "Bharat Agrawal",
    role: "Founder & CEO",
    group: "Founder",
    linkedin: "https://www.linkedin.com/in/bharat-agrawal-mhow/",
    photo: "/media/cb4729b6-c81f-4ae9-9552-9f3dd8a28276.webp",
  },
  {
    id: "t2",
    name: "Vivek Kumar",
    role: "Chief Technology Officer",
    group: "Core team",
    linkedin: "https://www.linkedin.com/in/vivek-kumar-41915bb9/",
    photo: "/media/a1704986-be01-4264-b620-73131818b218.webp",
  },
  {
    id: "t3",
    name: "Prithwijit Bose",
    role: "UAV Design Engineer",
    group: "Core team",
    linkedin: "https://www.linkedin.com/in/prithwijit-bose/",
    photo: "/media/9815eca8-6fb9-4bc3-bea6-7f88577bb054.webp",
  },
  {
    id: "t4",
    name: "Pankaj Patidar",
    role: "Software Engineer & AI/ML Engineer",
    group: "Core team",
    linkedin: "https://www.linkedin.com/in/pankaj-patidar-519a0930a/",
    photo: "/media/eb430790-07f1-4dfc-8363-4eaead15e5bd.webp",
  },
  {
    id: "t5",
    name: "Jayesh Patel",
    role: "Electronics Engineer",
    group: "Core team",
    linkedin: "https://www.linkedin.com/in/jayesh045/",
    photo: "/media/fdf19f38-3931-49f1-9b53-4e4213bdb224.webp",
  },
  {
    id: "t6",
    name: "Anik Rathore",
    role: "Electronics Engineer",
    group: "Core team",
    linkedin: "https://www.linkedin.com/in/anik-rathore/",
    photo: "/media/e93c47ea-8a14-4add-b17a-b86b909aadfc.webp",
  },
];

const storeSeed = (p: Partial<StoreProduct> & Pick<StoreProduct, "slug" | "name" | "category" | "price" | "short" | "description" | "specs" | "model">): StoreProduct => ({
  id: `s-${p.slug}`,
  sku: `GP-${p.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)}`,
  comingSoon: true,
  compareAt: 0,
  stock: 25,
  images: [`/media/store-${p.slug}.webp`],
  published: true,
  bestSeller: false,
  ...p,
});

/** Prices here are placeholders: set real ones in the admin panel before taking orders. */
const SEED_STORE: StoreProduct[] = [
  // The Niyantrak flight controller range. Specifications beyond the names are placeholders: correct them in the admin panel.
  storeSeed({
    slug: "niyantrak-f405",
    name: "Niyantrak F405",
    category: "Flight Controllers",
    price: 3999,
    model: "flight-controller-f405",
    short: "Flight controller built around an F405-class processor.",
    description: "The F405 board of the Niyantrak flight controller range. Designed, assembled and tested in-house.",
    specs: [
      { label: "Range", value: "Niyantrak" },
      { label: "Processor", value: "F405 class" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
  }),
  storeSeed({
    slug: "niyantrak-h7",
    name: "Niyantrak H7",
    category: "Flight Controllers",
    price: 6499,
    bestSeller: true,
    model: "flight-controller",
    short: "480 MHz autopilot with dual redundant IMUs.",
    description: "The H7 board of the Niyantrak flight controller range: a high-rate autopilot with redundant inertial sensing, black-box logging and open interfaces. Designed, assembled and tested in-house.",
    specs: [
      { label: "Range", value: "Niyantrak" },
      { label: "Processor", value: "H7 class, 32-bit, 480 MHz" },
      { label: "IMU", value: "Dual, isolated" },
      { label: "Input", value: "3S – 8S" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
  }),
  storeSeed({
    slug: "niyantrak-x",
    name: "Niyantrak X",
    category: "Flight Controllers",
    price: 9999,
    model: "flight-controller-x",
    short: "The X board of the Niyantrak flight controller range.",
    description: "The third flight controller in the Niyantrak range. Its full specification will be published here. Designed, assembled and tested in-house.",
    specs: [
      { label: "Range", value: "Niyantrak" },
      { label: "Specification", value: "To be announced" },
    ],
  }),
  storeSeed({
    slug: "esc",
    name: "GP-ESC 65A 4-in-1",
    category: "ESC",
    price: 7999,
    bestSeller: true,
    model: "esc",
    short: "Four 65 A channels on one board, 3S – 8S.",
    description: "A 4-in-1 ESC with low-resistance power stages, bidirectional telemetry and full fault protection.",
    specs: [
      { label: "Continuous current", value: "65 A per channel" },
      { label: "Input", value: "3S – 8S LiPo" },
      { label: "Protocol", value: "DShot 300 / 600 / 1200" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
  }),
  storeSeed({
    slug: "elrs",
    name: "GP-ELRS 2.4 GHz Receiver",
    category: "Radio Link",
    price: 1499,
    model: "elrs",
    short: "Nano long-range receiver, ExpressLRS-compatible.",
    description: "A postage-stamp control receiver with long-range modulation, high packet rates and live link telemetry. Supplied with a T-dipole antenna.",
    specs: [
      { label: "Frequency", value: "2.4 GHz ISM" },
      { label: "Packet rate", value: "50 – 500 Hz" },
      { label: "Interface", value: "CRSF over UART" },
      { label: "Size", value: "12 × 19 mm" },
    ],
  }),
  storeSeed({
    slug: "gps",
    name: "GP-M10 GNSS + Compass",
    category: "GPS / GNSS",
    price: 4999,
    bestSeller: true,
    model: "gps",
    short: "Multi-band, multi-constellation GNSS with compass.",
    description: "A GNSS receiver that tracks several constellations, including NavIC, with an integrated compass and jamming indicators.",
    specs: [
      { label: "Constellations", value: "GPS, NavIC, GLONASS, Galileo, BeiDou" },
      { label: "Update rate", value: "Up to 25 Hz" },
      { label: "Interface", value: "UART, DroneCAN" },
      { label: "Supply", value: "5 V" },
    ],
  }),
  storeSeed({
    slug: "motor",
    name: "GP-2807 Brushless Motor",
    category: "Motors",
    price: 2299,
    bestSeller: true,
    model: "motor",
    short: "2807-class outrunner for 7-inch long-range builds.",
    description: "A brushless outrunner with curved arc magnets, a hardened hollow shaft and high-temperature windings. Balanced and tested on our own thrust bench.",
    specs: [
      { label: "Stator", value: "28 × 7 mm" },
      { label: "KV", value: "1300" },
      { label: "Input", value: "4S – 6S" },
      { label: "Mounting", value: "19 × 19 mm, M3" },
    ],
  }),
  storeSeed({
    slug: "pdb",
    name: "GP-PDB Power Distribution Board",
    category: "Power Distribution",
    price: 1299,
    model: "pdb",
    short: "High-current distribution with 5 V and 12 V regulators.",
    description: "A power distribution board with an XT60 input, four high-current ESC outputs, filtered 5 V and 12 V rails and a current sensor.",
    specs: [
      { label: "Input", value: "3S – 8S" },
      { label: "Continuous current", value: "200 A total" },
      { label: "Regulated rails", value: "5 V 3 A, 12 V 3 A" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
  }),
];

const bannerSeed = (slug: string, category: string, title: string, subtitle: string, cta: string): Banner => ({ id: `b-${slug}`, title, subtitle, category, cta, image: `/media/banner-${slug}.webp`, published: true });

/** One banner per store category. Replace the pictures and wording in the admin panel. */
const SEED_BANNERS: Banner[] = [
  bannerSeed("flight-controller", "Flight Controllers", "Flight Controllers", "The autopilot at the centre of every build", "View all flight controllers"),
  bannerSeed("esc", "ESC", "ESC", "Clean power to every motor", "View all ESCs"),
  bannerSeed("gps", "GPS / GNSS", "GPS / GNSS Modules", "Know exactly where you are", "View all GPS modules"),
  bannerSeed("elrs", "Radio Link", "Radio Link", "Long-range control that holds", "View all radio links"),
  bannerSeed("motor", "Motors", "Brushless Motors", "Thrust proven on our own bench", "View all motors"),
  bannerSeed("pdb", "Power Distribution", "Power Distribution", "One battery in, every rail out", "View all power boards"),
];

const SEEDS = {
  team: SEED_TEAM,
  jobs: [] as Job[],
  partners: [] as Org[],
  social: [] as SocialPost[],
  store: SEED_STORE,
  banners: SEED_BANNERS,
  blog: [] as BlogPost[],
  catalogue: SEED_PRODUCTS,
  categories: SEED_CATEGORIES,
  software: SEED_SOFTWARE,
  doctrine: SEED_DOCTRINE,
  pillars: SEED_PILLARS,
  stack: SEED_STACK,
  sectors: SEED_SECTORS,
};
type Listed = {
  team: TeamMember;
  jobs: Job;
  partners: Org;
  social: SocialPost;
  store: StoreProduct;
  banners: Banner;
  blog: BlogPost;
  catalogue: ProductRow;
  categories: CategoryRow;
  software: SoftwareRow;
  doctrine: TitleText;
  pillars: TitleText;
  stack: StackRow;
  sectors: TitleText;
};
export type CollectionKey = keyof Listed;

/* ------------------------------------------------------------------ */
/* Reads and writes                                                    */
/* ------------------------------------------------------------------ */

/** A product saved before the Coming soon switch existed has no value for it: it stays coming soon until someone unticks it. */
const withDefaults = <K extends CollectionKey>(name: K, rows: Listed[K][]): Listed[K][] => (name === "store" ? ((rows as StoreProduct[]).map((p) => ({ ...p, comingSoon: p.comingSoon ?? true })) as Listed[K][]) : rows);

export const list = async <K extends CollectionKey>(name: K) => withDefaults(name, await readDoc<Listed[K][]>(name, SEEDS[name] as Listed[K][]));
export const saveList = <K extends CollectionKey>(name: K, items: Listed[K][]) => writeDoc(name, items);

export const getSettings = async (): Promise<Settings> => ({ ...SEED_SETTINGS, ...(await readDoc<Partial<Settings>>("settings", {})) });
export const saveSettings = (s: Settings) => writeDoc("settings", s);

/** Wording changed in Admin → Page text, by key (see src/lib/texts.ts). Keys that were never changed are absent. */
export const getTexts = () => readDoc<Record<string, string>>("texts", {});
export const saveTexts = (t: Record<string, string>) => writeDoc("texts", t);

export const getOrders = () => readDoc<Order[]>("orders", []);
export const saveOrders = (o: Order[]) => writeDoc("orders", o);
export const getSubmissions = () => readDoc<Submission[]>("submissions", []);
export const saveSubmissions = (s: Submission[]) => writeDoc("submissions", s);

/** Razorpay keys entered in the admin panel. Read only on the server; see src/server/payments.ts. */
export const getPaymentKeys = () => readDoc<{ keyId: string; keySecret: string }>("payments", { keyId: "", keySecret: "" });
export const savePaymentKeys = (k: { keyId: string; keySecret: string }) => writeDoc("payments", k);

/**
 * Where job applications are saved in Google Drive; see src/server/hiring.ts. It holds the connector's key, so it is
 * kept apart from Settings, which the browser receives.
 */
export type Hiring = { folderUrl: string; scriptUrl: string; key: string; folderName: string; sheetUrl: string; /** The script in Google is recent enough to save resume files. */ files?: boolean };
const NO_HIRING: Hiring = { folderUrl: "", scriptUrl: "", key: "", folderName: "", sheetUrl: "" };
export const getHiring = () => readDoc<Hiring>("hiring", NO_HIRING);
export const saveHiring = (h: Hiring | null) => writeDoc("hiring", h ?? NO_HIRING);

export const newId = () => randomUUID();

/** Products visible in the store. */
export async function publishedProducts() {
  return (await list("store")).filter((p) => p.published);
}

/** Products that can go in a cart and be paid for: visible, and no longer coming soon. */
export async function buyableProducts() {
  return (await publishedProducts()).filter((p) => !p.comingSoon);
}

export type StoreCategory = { name: string; slug: string; href: string; count: number; image: string };

/** The store's categories, in the order their first product appears, with what a tile or link needs. */
export function categoriesOf(products: StoreProduct[]): StoreCategory[] {
  const out = new Map<string, StoreCategory>();
  for (const p of products) {
    const name = (p.category ?? "").trim();
    const slug = slugify(name);
    if (!slug) continue;
    const c = out.get(slug);
    if (c) c.count++;
    else out.set(slug, { name, slug, href: categoryHref(name), count: 1, image: p.images[0] ?? "" });
  }
  return [...out.values()];
}

/** Banners to show on the store, each with the page it opens. */
export async function storeBanners(products: StoreProduct[]) {
  const live = new Set(categoriesOf(products).map((c) => c.slug));
  return (await list("banners"))
    .filter((b) => b.published && b.image)
    .map((b) => ({ ...b, slug: slugify(b.category), href: live.has(slugify(b.category)) ? categoryHref(b.category) : "/store/all" }));
}

/** The catalogue as the Products pages use it: published lines, products and software. */
export async function getCatalogue(): Promise<Catalogue> {
  const [categories, products, software] = await Promise.all([list("categories"), list("catalogue"), list("software")]);
  return buildCatalogue(categories, products, software);
}

export type Content = {
  catalogue: Catalogue;
  texts: Record<string, string>;
  doctrine: TitleText[];
  pillars: TitleText[];
  stack: StackRow[];
  sectors: TitleText[];
};

/** Everything editable that the public pages show, read in one go. */
export async function getContent(): Promise<Content> {
  const [catalogue, texts, doctrine, pillars, stack, sectors] = await Promise.all([getCatalogue(), getTexts(), list("doctrine"), list("pillars"), list("stack"), list("sectors")]);
  return { catalogue, texts, doctrine, pillars, stack, sectors };
}

/** Posts that are visible: published, and dated today or earlier, newest first. */
export async function publishedPosts() {
  const today = new Date().toISOString().slice(0, 10);
  return (await list("blog"))
    .filter((p) => p.published && p.title && (!p.date || p.date <= today))
    .map((p) => ({ ...p, slug: slugify(p.slug || p.title) }))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

/** A collection's form, with any choices that depend on live content filled in. */
export async function collectionDef(name: CollectionKey): Promise<CollectionDef> {
  const def = COLLECTIONS[name] as CollectionDef;
  if (name === "catalogue") {
    const lines = (await list("categories")).map(categorySlug).filter(Boolean);
    return { ...def, fields: def.fields.map((f) => (f.key === "category" ? { ...f, options: ["", ...lines] } : f)) };
  }
  if (name !== "banners") return def;
  const categories = ["", ...categoriesOf(await list("store")).map((c) => c.name)];
  return { ...def, fields: def.fields.map((f) => (f.key === "category" ? { ...f, options: categories } : f)) };
}
