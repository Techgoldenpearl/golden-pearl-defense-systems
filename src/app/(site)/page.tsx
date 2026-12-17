import { getSettings, list } from "@/server/store";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import { Vision } from "@/components/HomeSections";
import WhatWeBuild from "@/components/WhatWeBuild";
import Social from "@/components/Social";
import { CtaBand } from "@/components/PageHero";
import { getPage } from "@/server/page";

/**
 * The home page introduces the company: what it builds, what it stands for and
 * where to go next. Product detail lives on the product pages, the people on /team.
 */
export default async function Home() {
  const [settings, social, { t }] = await Promise.all([getSettings(), list("social"), getPage()]);

  return (
    <>
      <Hero />
      <Marquee />
      <WhatWeBuild index="01" />
      <Vision settings={settings} index="02" cta1={t("home.vision.cta1")} cta2={t("home.vision.cta2")} />
      <Social posts={social} index="03" />
      <CtaBand kicker={t("home.cta.kicker")} text={t("home.cta.text")} />
    </>
  );
}
