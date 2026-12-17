import { buyableProducts, getContent, getSettings } from "@/server/store";
import { SiteProvider } from "@/components/SiteContext";
import SmoothScroll from "@/components/SmoothScroll";
import Preloader from "@/components/Preloader";
import RouteLoader from "@/components/RouteLoader";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/store/CartDrawer";
import Analytics from "@/components/Analytics";
import { textOf } from "@/lib/texts";

/** Chrome for the public site: preloader, the loading screen between pages, navigation, cart and footer around every page. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, products, content] = await Promise.all([getSettings(), buyableProducts(), getContent()]);
  // The cart only needs what it displays.
  const catalogue = products.map((p) => ({ slug: p.slug, name: p.name, price: p.price, stock: p.stock, image: p.images[0] ?? "" }));

  // Menus and the product header only need names and addresses: the full specifications stay on the server.
  const slim = { ...content, catalogue: { ...content.catalogue, products: content.catalogue.products.map((p) => ({ slug: p.slug, code: p.code, name: p.name, category: p.category, model: p.model, image: p.image, tagline: "", summary: "", overview: [], highlights: [], specs: [], features: [], telemetry: [] })) } };

  return (
    <SiteProvider settings={settings} content={slim}>
      <Preloader />
      <RouteLoader />
      <SmoothScroll />
      <Nav />
      <main>{children}</main>
      <Footer settings={settings} categories={content.catalogue.categories} note={textOf(content.texts, "footer.note")} />
      <CartDrawer catalogue={catalogue} />
      <Analytics id={settings.gaId} />
    </SiteProvider>
  );
}
