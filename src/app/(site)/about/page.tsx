import PageHero, { CtaBand } from "@/components/PageHero";
import Mission from "@/components/Mission";
import Company from "@/components/Company";
import Stack from "@/components/Stack";
import { headingLines } from "@/lib/rich";
import { getPage, seoFor } from "@/server/page";

export const generateMetadata = () => seoFor("about", "/about");

export default async function AboutPage() {
  const { t } = await getPage();
  return (
    <>
      <PageHero crumbs={[{ label: "Company" }, { label: "About Us" }]} label="About us" lines={headingLines(t("about.title"))} intro={t("about.intro")} />
      <Mission index="01" />
      <Company index="02" />
      <Stack index="03" />
      <CtaBand kicker="Meet the people" title={<>{headingLines(t("about.cta.title"))}</>} text={t("about.cta.text")} href="/team" cta={t("about.cta.button")} />
    </>
  );
}
