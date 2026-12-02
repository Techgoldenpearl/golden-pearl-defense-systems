"use client";

import { categories } from "@/data/site";
import { waLink } from "@/lib/whatsapp";
import { useSettings } from "./SiteContext";
import { EnquiryForm } from "./forms";
import { MaskedHeading, Reveal, SectionLabel } from "./ui";

/** Contact details and the enquiry form. Submissions are saved for the admin inbox and sent to WhatsApp. */
export default function Contact({ index = "06" }: { /** Section number shown in the label. */ index?: string } = {}) {
  const s = useSettings();
  const rows = [
    { k: "Address", v: s.address, href: undefined },
    { k: "Phone", v: s.phoneDisplay, href: `tel:+91${s.phone}` },
    { k: "WhatsApp", v: "Chat with us", href: waLink(s.whatsapp, "Hello Golden Pearl Defense Systems,") },
    { k: "Email", v: s.email, href: `mailto:${s.email}` },
    { k: "LinkedIn", v: "Company page", href: s.linkedinUrl },
    { k: "Instagram", v: `@${s.instagramHandle}`, href: s.instagramUrl },
  ].filter((r) => r.v && (r.href === undefined || r.href));

  return (
    <section id="contact" className="relative overflow-hidden bg-ink py-28 md:py-40">
      <div className="pointer-events-none absolute -right-40 top-1/2 h-[720px] w-[720px] -translate-y-1/2 rounded-full border border-gold/15" />
      <div className="pointer-events-none absolute -right-10 top-1/2 h-[460px] w-[460px] -translate-y-1/2 rounded-full border border-gold/10" />
      <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(ellipse_at_right,rgba(212,164,55,0.09),transparent_65%)]" />

      <div className="shell relative grid grid-cols-1 gap-16 lg:grid-cols-[1fr_1.05fr] lg:gap-24">
        <div className="min-w-0">
          <SectionLabel index={index}>Contact</SectionLabel>
          <MaskedHeading className="display mt-8 text-[clamp(2rem,4.1vw,3.75rem)]" lines={["Secure what", <span key="g" className="gold-text">matters.</span>]} />
          <Reveal className="mt-8 max-w-md text-bone/95">For capability briefings, partnerships and procurement enquiries, write to us or call. We work with government, defence and industry partners.</Reveal>

          <Reveal delay={120} className="mt-12 border-t border-white/15">
            <dl>
              {rows.map((row) => (
                <div key={row.k} className="grid grid-cols-[6.5rem_1fr] items-baseline gap-4 border-b border-white/15 py-5">
                  <dt className="label text-ash">{row.k}</dt>
                  <dd className="min-w-0 text-lg text-bone [overflow-wrap:anywhere]">
                    {row.href ? (
                      <a href={row.href} target={row.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="transition-colors hover:text-gold">
                        {row.v}
                      </a>
                    ) : (
                      row.v
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={150} className="min-w-0">
          <div className="bracket relative border border-white/15 bg-panel/80 p-7 backdrop-blur-sm md:p-10">
            <div className="label mb-8 flex items-center justify-between text-ash">
              <span>Request a briefing</span>
              <span className="flex items-center gap-2 text-gold">
                <span className="dot" /> Direct to our team
              </span>
            </div>
            <EnquiryForm interests={categories.map((c) => c.name)} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
