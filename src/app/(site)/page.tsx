import { getSettings, list } from "@/server/store";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import { IncubatedStrip, TeamPreview, Vision } from "@/components/HomeSections";
import WhatWeBuild from "@/components/WhatWeBuild";
import Social from "@/components/Social";
import { CtaBand } from "@/components/PageHero";

/**
 * The home page introduces the company: what it stands for, who is behind it
 * and where to go next. Product detail lives on the product pages.
 */
export default async function Home() {
  const [settings, team, incubators, social] = await Promise.all([getSettings(), list("team"), list("incubators"), list("social")]);

  return (
    <>
      <Hero />
      <Marquee logo={settings.makeInIndiaLogo} />
      <WhatWeBuild index="01" />
      <Vision settings={settings} index="02" />
      <IncubatedStrip orgs={incubators} index="03" />
      <TeamPreview team={team} index="04" />
      <Social posts={social} index="05" />
      <CtaBand kicker="Work with us" title={<>Secure what <span className="gold-text">matters.</span></>} text="For capability briefings, partnerships and procurement enquiries, talk to our team." />
    </>
  );
}
