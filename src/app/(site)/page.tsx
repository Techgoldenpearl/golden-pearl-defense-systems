import { getSettings, list } from "@/server/store";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import { IncubatedStrip, Vision } from "@/components/HomeSections";
import WhatWeBuild from "@/components/WhatWeBuild";
import Social from "@/components/Social";
import { CtaBand } from "@/components/PageHero";

/**
 * The home page introduces the company: what it builds, what it stands for and
 * where to go next. Product detail lives on the product pages, the people on /team.
 */
export default async function Home() {
  const [settings, incubators, social] = await Promise.all([getSettings(), list("incubators"), list("social")]);

  return (
    <>
      <Hero />
      <Marquee />
      <WhatWeBuild index="01" />
      <Vision settings={settings} index="02" />
      <IncubatedStrip orgs={incubators} index="03" />
      <Social posts={social} index="04" />
      <CtaBand kicker="Work with us" text="For capability briefings, partnerships and procurement enquiries, talk to our team." />
    </>
  );
}
