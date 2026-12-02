import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import Contact from "@/components/Contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Request a briefing or get in touch with Golden Pearl Defense Systems.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Contact" }]}
        label="Contact"
        lines={["Request a", <span key="g" className="gold-text">briefing.</span>]}
        intro="For capability briefings, partnerships, procurement and careers, reach us by phone, email or the form below."
      />
      <Contact index="01" />
    </>
  );
}
