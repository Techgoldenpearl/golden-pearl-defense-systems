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
import { COLLECTIONS, categoryHref, slugify, type Banner, type CollectionDef, type Job, type Order, type Org, type Settings, type SocialPost, type StoreProduct, type Submission, type TeamMember } from "@/lib/schemas";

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
  visionTitle: "राष्ट्ररक्षायै समर्पितम्",
  vision: "Dedicated to the defence of the nation.",
  shippingFlat: 99,
  freeShippingOver: 5000,
  bestSellersTitle: "Best selling products",
  bestSellersText: "Bench tested and ready to ship.",
  bestSellersCta: "View more",
  favicon: "",
};

const SEED_TEAM: TeamMember[] = [
  // LinkedIn profiles are added from the admin panel.
  {
    id: "t1",
    name: "Bharat Agrawal",
    role: "Founder & Director",
    group: "Founder",
    experience: "15+ years",
    education: "B.E. Mechanical Engineering, 2010",
    focus: "Fifteen years building ventures; founded the defence line and leads strategy and compliance.",
    linkedin: "",
    photo: "/media/cb4729b6-c81f-4ae9-9552-9f3dd8a28276.webp",
  },
  {
    id: "t2",
    name: "Vivek Kumar",
    role: "Chief Technology Officer",
    group: "Core team",
    experience: "10+ years",
    education: "B.Tech & M.Tech, Electronics & Communication",
    focus: "Embedded product developer; leads technology and product architecture.",
    linkedin: "",
    photo: "/media/a1704986-be01-4264-b620-73131818b218.webp",
  },
  {
    id: "t3",
    name: "Prithwijit Bose",
    role: "UAV Design Engineer",
    group: "Core team",
    experience: "3+ years",
    education: "B.Tech Aerospace Engineering, Centurion University of Technology & Management, Bhubaneswar",
    focus: "Aerospace engineer; airframe design and CAD modelling.",
    linkedin: "",
    photo: "/media/236bf1cd-45dd-4bdc-8d6d-7ff8e91f9384.webp",
  },
  {
    id: "t4",
    name: "Pankaj Patidar",
    role: "Software Engineer & AI/ML Engineer",
    group: "Core team",
    experience: "2+ years",
    education: "BCA, ITM University, Gwalior",
    focus: "Flight and ground software, AI and machine learning.",
    linkedin: "",
    photo: "/media/8a04a193-ac8d-455a-b75b-d93e2615522d.webp",
  },
  {
    id: "t5",
    name: "Jayesh Patel",
    role: "Electronics Engineer",
    group: "Engineering",
    experience: "1+ year",
    education: "B.Tech Electronics & Communication, SVVV Indore",
    focus: "Electronics research and development.",
    linkedin: "",
    photo: "/media/4bac0a74-98c1-4071-a343-7a589fbc4a1f.webp",
  },
  {
    id: "t6",
    name: "Anik Rathore",
    role: "Associate Engineer, Electronics",
    group: "Engineering",
    experience: "1+ year",
    education: "B.Tech Electronics & Communication, SVVV Indore",
    focus: "Electronics research and development.",
    linkedin: "",
    photo: "/media/7bb2a8ed-51ab-4b32-90da-85cf55831879.webp",
  },
  {
    id: "t7",
    name: "Piyush Kaushal",
    role: "Intern, Electronics",
    group: "Engineering",
    experience: "",
    education: "B.Tech, SD Bansal College, Indore",
    focus: "Electronics.",
    linkedin: "",
    photo: "",
  },
];

/** The incubators, as named by the company. Logos, links and descriptions are added from Admin → Incubators. */
const SEED_INCUBATORS: Org[] = [
  { id: "i1", name: "AIC Prestige", short: "AIC Prestige", city: "Indore", kind: "Incubator", url: "", logo: "/media/seed-aic-prestige-logo.png", image: "", about: "" },
  { id: "i2", name: "Medicaps Innovation & Incubation Foundation", short: "MII Foundation", city: "Indore", kind: "Incubator", url: "", logo: "/media/seed-mii-foundation-logo.png", image: "", about: "" },
];

const storeSeed = (p: Partial<StoreProduct> & Pick<StoreProduct, "slug" | "name" | "category" | "price" | "short" | "description" | "specs" | "model">): StoreProduct => ({
  id: `s-${p.slug}`,
  sku: `GP-${p.slug.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6)}`,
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
  incubators: SEED_INCUBATORS,
  partners: [] as Org[],
  social: [] as SocialPost[],
  store: SEED_STORE,
  banners: SEED_BANNERS,
};
type Listed = { team: TeamMember; jobs: Job; incubators: Org; partners: Org; social: SocialPost; store: StoreProduct; banners: Banner };
export type CollectionKey = keyof Listed;

/* ------------------------------------------------------------------ */
/* Reads and writes                                                    */
/* ------------------------------------------------------------------ */

export const list = <K extends CollectionKey>(name: K) => readDoc<Listed[K][]>(name, SEEDS[name] as Listed[K][]);
export const saveList = <K extends CollectionKey>(name: K, items: Listed[K][]) => writeDoc(name, items);

export const getSettings = async (): Promise<Settings> => ({ ...SEED_SETTINGS, ...(await readDoc<Partial<Settings>>("settings", {})) });
export const saveSettings = (s: Settings) => writeDoc("settings", s);

export const getOrders = () => readDoc<Order[]>("orders", []);
export const saveOrders = (o: Order[]) => writeDoc("orders", o);
export const getSubmissions = () => readDoc<Submission[]>("submissions", []);
export const saveSubmissions = (s: Submission[]) => writeDoc("submissions", s);

/** Razorpay keys entered in the admin panel. Read only on the server; see src/server/payments.ts. */
export const getPaymentKeys = () => readDoc<{ keyId: string; keySecret: string }>("payments", { keyId: "", keySecret: "" });
export const savePaymentKeys = (k: { keyId: string; keySecret: string }) => writeDoc("payments", k);

export const newId = () => randomUUID();

/** Products visible in the store. */
export async function publishedProducts() {
  return (await list("store")).filter((p) => p.published);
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

/** A collection's form, with any choices that depend on live content filled in. */
export async function collectionDef(name: CollectionKey): Promise<CollectionDef> {
  const def = COLLECTIONS[name] as CollectionDef;
  if (name !== "banners") return def;
  const categories = ["", ...categoriesOf(await list("store")).map((c) => c.name)];
  return { ...def, fields: def.fields.map((f) => (f.key === "category" ? { ...f, options: categories } : f)) };
}
