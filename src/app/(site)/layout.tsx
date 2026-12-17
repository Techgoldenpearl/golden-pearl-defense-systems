import { buyableProducts, getSettings } from "@/server/store";
import { SiteProvider } from "@/components/SiteContext";
import SmoothScroll from "@/components/SmoothScroll";
import Preloader from "@/components/Preloader";
import RouteLoader from "@/components/RouteLoader";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/store/CartDrawer";
import Analytics from "@/components/Analytics";

/** Chrome for the public site: preloader, the loading screen between pages, navigation, cart and footer around every page. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, products] = await Promise.all([getSettings(), buyableProducts()]);
  // The cart only needs what it displays.
  const catalogue = products.map((p) => ({ slug: p.slug, name: p.name, price: p.price, stock: p.stock, image: p.images[0] ?? "" }));

  return (
    <SiteProvider settings={settings}>
      <Preloader />
      <RouteLoader />
      <SmoothScroll />
      <Nav />
      <main>{children}</main>
      <Footer settings={settings} />
      <CartDrawer catalogue={catalogue} />
      <Analytics id={settings.gaId} />
    </SiteProvider>
  );
}
