/**
 * Every fixed piece of wording on the public pages, with the words the site was built with. The admin panel
 * (Page text) can replace any of them; an empty value brings the original back. Headings are written one line
 * per row, and a row that starts with * is set in gold.
 */

export type TextDef = { key: string; group: string; label: string; def: string; rows?: number; help?: string };

const HEAD = "One line per row. Start a row with * to set it in gold.";
const TOKENS = "{lines} is replaced by the number of product lines, in words (Six).";

const d = (group: string, key: string, label: string, def: string, extra: Partial<TextDef> = {}): TextDef => ({ group, key, label, def, ...extra });

const seo = (group: string, key: string, title: string, description: string): TextDef[] => [
  d(group, `${key}.seoTitle`, "Search title (SEO)", title, { help: "Shown in Google results and the browser tab. About 60 characters. The site name is added after it." }),
  d(group, `${key}.seoDescription`, "Search description (SEO)", description, { rows: 3, help: "Shown under the title in Google results. About 155 characters." }),
];

export const TEXT_DEFS: TextDef[] = [
  /* Whole site */
  d("Whole site", "seo.title", "Home page search title (SEO)", "Golden Pearl Defense Systems | Technology that Safeguards the Nation", { help: "The title Google shows for the home page and the browser tab." }),
  d("Whole site", "seo.description", "Home page search description (SEO)", "Golden Pearl Defense Systems designs and manufactures drones, counter-drone interceptors and the flight-critical electronics that power them.", { rows: 3 }),
  d("Whole site", "nav.productsNote", "Products menu: bottom line", "{lines} product lines, one integrated stack", { help: TOKENS }),
  d("Whole site", "footer.note", "Footer: small print", "Specifications are indicative and subject to change."),

  /* Home */
  d("Home page", "home.hero.title", "Headline", "Technology\nthat\n*Safeguards\n*the Nation", { rows: 4, help: HEAD }),
  d("Home page", "home.hero.intro", "Introduction", "We build what flies, and what makes it fly: **VTOL aircraft**, **Interceptors** and **Autonomous platforms**, together with the **Flight-critical electronics** that command them. One complete aerial defence stack, designed, built and tested in India.", { rows: 4, help: "Put **two stars** around words to set them in gold." }),
  d("Home page", "home.hero.cta1", "First button", "Explore Products"),
  d("Home page", "home.hero.cta2", "Second button", "Request Briefing"),
  d("Home page", "home.hero.coords", "Coordinates (bottom right)", "22.5546° N / 75.7600° E"),
  d("Home page", "home.hero.place", "Place (bottom right)", "Mhow · Indore · India"),
  d("Home page", "home.build.title", "What we build: headline", "{lines} lines\n*One stack", { rows: 2, help: `${HEAD} ${TOKENS}` }),
  d("Home page", "home.build.text", "What we build: line", "Aircraft, the electronics that fly them, the interceptors that defend against them, and the factory and test equipment behind it all.", { rows: 3 }),
  d("Home page", "home.build.cta", "What we build: button", "See all products"),
  d("Home page", "home.build.store", "What we build: store link", "Visit the store"),
  d("Home page", "home.vision.cta1", "Vision: first button", "About the company"),
  d("Home page", "home.vision.cta2", "Vision: second button", "Talk to us"),
  d("Home page", "home.cta.kicker", "Closing band: label", "Work with us"),
  d("Home page", "home.cta.text", "Closing band: text", "For capability briefings, partnerships and procurement enquiries, talk to our team.", { rows: 2 }),

  /* About */
  ...seo("About page", "about", "About Us", "Golden Pearl Defense Systems is an Indian defence technology company building drones, counter-drone interceptors and the electronics inside them."),
  d("About page", "about.title", "Headline", "We build the\n*whole system.", { rows: 2, help: HEAD }),
  d("About page", "about.intro", "Introduction", "Golden Pearl Defense Systems designs and manufactures unmanned aircraft, counter-drone interceptors and the flight-critical electronics inside them, from Mhow, Indore (MP).", { rows: 3 }),
  d("About page", "mission.statement", "Mission statement", "The threat got cheaper. Defence has to get smarter. We build interceptors that cost less than what they stop, and we build every flight-critical part of them ourselves.", { rows: 4 }),
  d("About page", "mission.f1.value", "Mission figure 1: number", "06"),
  d("About page", "mission.f1.label", "Mission figure 1: title", "Product lines"),
  d("About page", "mission.f1.note", "Mission figure 1: note", "From power stage to effector"),
  d("About page", "mission.f2.value", "Mission figure 2: number", "02"),
  d("About page", "mission.f2.label", "Mission figure 2: title", "Effectors, one picture"),
  d("About page", "mission.f2.note", "Mission figure 2: note", "Drone and missile on shared fire control"),
  d("About page", "mission.f3.value", "Mission figure 3: number", "01"),
  d("About page", "mission.f3.label", "Mission figure 3: title", "Roof"),
  d("About page", "mission.f3.note", "Mission figure 3: note", "Design, electronics and production together"),
  d("About page", "company.title", "Company: headline", "Built here.\n*Built to last.", { rows: 2, help: HEAD }),
  d("About page", "company.text", "Company: text", "Golden Pearl Defense Systems is an Indian defence technology company based in Mhow, Indore (MP). We exist to give those who protect others the tools to do it, at a cost a nation can sustain.", { rows: 4 }),
  d("About page", "company.photo", "Company: sentence on the photo", "The hardest terrain on earth is where these systems have to work.", { rows: 2 }),
  d("About page", "stack.title", "Stack: headline", "From silicon\n*to sky.", { rows: 2, help: HEAD }),
  d("About page", "stack.text", "Stack: text", "Most programmes integrate other people's parts. We own each layer, so a problem found in flight test can be fixed at the board that caused it.", { rows: 3 }),
  d("About page", "about.cta.title", "Closing band: headline", "The team behind\n*the systems.", { rows: 2, help: HEAD }),
  d("About page", "about.cta.text", "Closing band: text", "A small group of engineers who design, build and test everything described on this site.", { rows: 2 }),
  d("About page", "about.cta.button", "Closing band: button", "Our Team"),

  /* Products */
  ...seo("Products page", "products", "Products", "Drones, core electronics, counter-drone interceptors, software, production and test equipment from Golden Pearl Defense Systems."),
  d("Products page", "products.title", "Headline", "{lines} lines.\n*One stack.", { rows: 2, help: `${HEAD} ${TOKENS}` }),
  d("Products page", "products.intro", "Introduction", "From the ESC on the bench to the interceptor in the air, each product is designed to work with the others. Choose a line to see what is in it.", { rows: 3 }),
  d("Products page", "products.cta.title", "Closing band: headline", "Tell us the\n*problem.", { rows: 2, help: HEAD }),
  d("Products page", "products.cta.text", "Closing band: text", "Describe what you need to protect, fly or test, and we will point you to the right system.", { rows: 2 }),
  d("Products page", "doctrine.title", "Counter-Drone page: headline", "From detect\n*to defeat.", { rows: 2, help: HEAD }),
  d("Products page", "doctrine.text", "Counter-Drone page: text", "An engagement is a chain, and it is only as fast as its slowest link. Our systems are built to shorten every one of them.", { rows: 3 }),
  d("Products page", "product.specNote", "Product page: note under Technical data", "Indicative figures. Final specifications depend on configuration and are shared under briefing.", { rows: 2 }),
  d("Products page", "line.cta.text", "Product line page: closing text", "Specifications, integration and availability are shared with qualified enquiries.", { rows: 2 }),

  /* Customers */
  ...seo("Customers page", "customers", "Our Customers", "The organisations Golden Pearl Defense Systems builds for."),
  d("Customers page", "customers.title", "Headline", "Built for those\n*who protect.", { rows: 2, help: HEAD }),
  d("Customers page", "customers.intro", "Introduction", "Our systems are designed for the people responsible for keeping others safe, and for the engineers who build and test unmanned aircraft.", { rows: 3 }),
  d("Customers page", "customers.heading", "List headline", "{sectors} kinds\n*of customer.", { rows: 2, help: `${HEAD} {sectors} is replaced by the number of customer sectors, in words.` }),
  d("Customers page", "customers.note", "Note under the list", "Customer names are shared in briefings where the customer has agreed to act as a reference.", { rows: 2 }),
  d("Customers page", "customers.cta.title", "Closing band: headline", "Start with a\n*briefing.", { rows: 2, help: HEAD }),
  d("Customers page", "customers.cta.text", "Closing band: text", "Tell us what you need to protect, fly or test. We will show you the system and how it fits your operation.", { rows: 2 }),

  /* Team, partners, careers, contact, blog */
  ...seo("Team page", "team", "Our Team", "The engineers and leadership of Golden Pearl Defense Systems."),
  d("Team page", "team.title", "Headline", "The people\n*behind the system", { rows: 2, help: HEAD }),
  d("Team page", "team.intro", "Introduction", "", { rows: 2, help: "Optional." }),
  ...seo("Partners page", "partners", "Partners & Associates", "The organisations Golden Pearl Defense Systems works with."),
  d("Partners page", "partners.title", "Headline", "Stronger\n*together.", { rows: 2, help: HEAD }),
  d("Partners page", "partners.intro", "Introduction", "Defence technology is built by networks, not by single companies. We work with suppliers, integrators and institutions who share that view.", { rows: 3 }),
  d("Partners page", "partners.empty", "Text shown while no partner is listed", "We are building our network of technology, manufacturing and integration partners, and will list them here as each relationship is announced. If your organisation wants to build Indian defence technology with us, we would like to hear from you.", { rows: 4 }),
  d("Partners page", "partners.cta.title", "Closing band: headline", "Bring your\n*capability.", { rows: 2, help: HEAD }),
  d("Partners page", "partners.cta.text", "Closing band: text", "Suppliers, integrators and research groups: tell us what you do and where it fits.", { rows: 2 }),
  ...seo("Careers page", "careers", "Careers", "Open positions at Golden Pearl Defense Systems."),
  d("Careers page", "careers.title", "Headline", "Build what\n*protects", { rows: 2, help: HEAD }),
  d("Careers page", "careers.intro", "Introduction", "", { rows: 2, help: "Optional." }),
  d("Careers page", "careers.none", "Text shown while no job is open", "Don't see an opening that fits you right now? Fill in the form below anyway and our team will review your application.", { rows: 3 }),
  d("Careers page", "careers.apply", "Text beside the application form", "Your application goes straight to our team through this form, so a person reads it, not a filter.", { rows: 3 }),
  ...seo("Contact page", "contact", "Contact", "Request a briefing or get in touch with Golden Pearl Defense Systems."),
  d("Contact page", "contact.title", "Headline", "Request a\n*briefing.", { rows: 2, help: HEAD }),
  d("Contact page", "contact.intro", "Introduction", "For capability briefings, partnerships, procurement and careers, reach us by phone, email or the form below.", { rows: 3 }),
  ...seo("Blog page", "blog", "Blog", "News, insights and engineering notes from Golden Pearl Defense Systems on drones, counter-drone systems and defence electronics."),
  d("Blog page", "blog.title", "Headline", "Notes from\n*the workshop.", { rows: 2, help: HEAD }),
  d("Blog page", "blog.intro", "Introduction", "News, insights and engineering notes on drones, counter-drone systems and the electronics that fly them.", { rows: 3 }),
  d("Blog page", "blog.empty", "Text shown while there is no post", "Our first articles are on the way. Check back soon.", { rows: 2 }),
  d("Blog page", "blog.cta.title", "Closing band: headline", "Talk to the\n*team that builds it.", { rows: 2, help: HEAD }),
  d("Blog page", "blog.cta.text", "Closing band: text", "Questions about anything you read here? Our engineers are happy to answer.", { rows: 2 }),
  ...seo("Store page", "store", "Store", "Buy flight controllers, ESCs, GPS modules, motors and more, designed and built in India by Golden Pearl Defense Systems."),
];

export const TEXT_BY_KEY: Record<string, TextDef> = Object.fromEntries(TEXT_DEFS.map((t) => [t.key, t]));
export const TEXT_GROUPS = [...new Set(TEXT_DEFS.map((t) => t.group))];

/** The text for a key: what the admin saved, or the original wording. */
export const textOf = (texts: Record<string, string>, key: string) => {
  const saved = texts[key];
  return saved !== undefined && saved.trim() !== "" ? saved : (TEXT_BY_KEY[key]?.def ?? "");
};

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
export const countWord = (n: number) => WORDS[n] ?? String(n);

/** Replaces {lines} and {sectors} with the live counts. */
export const fillTokens = (text: string, vars: { lines?: number; sectors?: number }) =>
  text.replace(/\{lines\}/g, countWord(vars.lines ?? 0)).replace(/\{sectors\}/g, countWord(vars.sectors ?? 0));
