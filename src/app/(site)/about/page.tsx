import type { Metadata } from "next";
import PageHero, { CtaBand } from "@/components/PageHero";
import Mission from "@/components/Mission";
import Company from "@/components/Company";
import Stack from "@/components/Stack";
import { company } from "@/data/site";

export const metadata: Metadata = {
  title: "About Us",
  description: `${company.name} is an Indian defence technology company building drones, counter-drone interceptors and the electronics inside them.`,
};

export default function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Company" }, { label: "About Us" }]}
        label="About us"
        lines={["We build the", <span key="g" className="gold-text">whole system.</span>]}
        intro={`${company.name} designs and manufactures unmanned aircraft, counter-drone interceptors and the flight-critical electronics inside them, from ${company.address.replace(", India", "")}.`}
      />
      <Mission index="01" />
      <Company index="02" />
      <Stack index="03" />
      <CtaBand kicker="Meet the people" title={<>The team behind <span className="gold-text">the systems.</span></>} text="A small group of engineers who design, build and test everything described on this site." href="/team" cta="Our Team" />
    </>
  );
}
