import PageHero from "@/components/PageHero";
import Contact from "@/components/Contact";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";

export const generateMetadata = () => seoFor("contact", "/contact");

export default async function ContactPage() {
  const { t } = await getPage();
  return (
    <>
      <PageHero crumbs={[{ label: "Contact" }]} label="Contact" lines={headingLines(t("contact.title"))} intro={t("contact.intro")} />
      <Contact />
    </>
  );
}
