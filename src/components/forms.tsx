"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { submitForm, type FormInput } from "@/app/(site)/actions";
import type { Spec } from "@/lib/schemas";
import ResumeField, { NO_RESUME, type Resume } from "./ResumeField";
import { Arrow } from "./ui";

type State = { status: "idle" | "sending" | "done" | "error"; message?: string; wa?: string };

/**
 * Sends a form to the server (which keeps it in the admin inbox) and then
 * opens WhatsApp with the same message addressed to the company number.
 */
export function useWhatsAppSubmit() {
  const [state, setState] = useState<State>({ status: "idle" });

  const send = async (input: FormInput, upload?: FormData) => {
    // Browsers only allow a new tab while the click is still being handled, so open it first and point it at WhatsApp afterwards.
    const tab = window.open("", "_blank");
    if (tab) {
      // A résumé takes a few seconds to upload, and the applicant is looking at this tab meanwhile.
      tab.document.title = "Sending…";
      tab.document.body.textContent = "Sending your details. WhatsApp will open here in a moment.";
    }
    setState({ status: "sending" });
    try {
      const res = await submitForm(input, upload);
      if ("error" in res && res.error) {
        tab?.close();
        setState({ status: "error", message: res.error });
        return false;
      }
      const wa = "wa" in res ? res.wa : "";
      if (wa && tab) tab.location.href = wa;
      else tab?.close();
      setState({ status: "done", wa });
      return true;
    } catch {
      tab?.close();
      setState({ status: "error", message: "Something went wrong while sending. Please try again." });
      return false;
    }
  };

  return { state, send, reset: () => setState({ status: "idle" }) };
}

function Label({ children, text }: { children: ReactNode; text: string }) {
  return (
    <label className="block">
      <span className="label text-ash">{text}</span>
      {children}
    </label>
  );
}

/** Shown in place of the form once it has been sent. */
function Sent({ title, text, wa, onAgain }: { title: string; text: string; wa?: string; onAgain: () => void }) {
  return (
    <div className="py-6 text-center" role="status">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold text-2xl text-gold">✓</span>
      <p className="display mt-6 text-2xl">{title}</p>
      <p className="mx-auto mt-3 max-w-sm text-bone/95">{text}</p>
      {wa && <p className="mx-auto mt-3 max-w-sm text-sm text-ash">One last step: WhatsApp has opened with your details filled in. Press Send there so our team gets them on WhatsApp too.</p>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-gold">
            Open WhatsApp <Arrow />
          </a>
        )}
        <button type="button" className="btn btn-ghost" onClick={onAgain}>
          Send another
        </button>
      </div>
    </div>
  );
}

function Footer({ state, cta }: { state: State; cta: string }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
      <button type="submit" className="btn btn-gold" disabled={state.status === "sending"}>
        {state.status === "sending" ? "Sending…" : cta} <Arrow />
      </button>
      <p className={`label ${state.status === "error" ? "text-threat" : "text-ash"}`} role="status">
        {state.status === "error" ? state.message : "WhatsApp opens next: press Send there too"}
      </p>
    </div>
  );
}

/** Hidden field that only bots fill in. */
const Honeypot = () => <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 opacity-0" />;

const read = (e: FormEvent<HTMLFormElement>) => {
  const f = new FormData(e.currentTarget);
  return (k: string) => String(f.get(k) ?? "").trim();
};

export function EnquiryForm({ interests }: { interests: string[] }) {
  const { state, send, reset } = useWhatsAppSubmit();
  if (state.status === "done") return <Sent title="Enquiry sent" text="We have your details and will get back to you." wa={state.wa} onAgain={reset} />;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const get = read(e);
    const fields: Spec[] = [
      { label: "Organisation", value: get("org") },
      { label: "Interest", value: get("interest") || "General enquiry" },
      { label: "Message", value: get("message") },
    ];
    void send({ kind: "enquiry", name: get("name"), phone: get("phone"), email: get("email"), fields, website: get("website") });
  };

  return (
    <form onSubmit={onSubmit}>
      <Honeypot />
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
        <Label text="Name *">
          <input name="name" required autoComplete="name" className="field" placeholder="Full name" />
        </Label>
        <Label text="Organisation">
          <input name="org" autoComplete="organization" className="field" placeholder="Unit / company" />
        </Label>
        <Label text="Phone *">
          <input name="phone" type="tel" required autoComplete="tel" className="field" placeholder="+91" />
        </Label>
        <Label text="Email">
          <input name="email" type="email" autoComplete="email" className="field" placeholder="name@organisation" />
        </Label>
        <div className="sm:col-span-2">
          <Label text="Area of interest">
            <select name="interest" className="field" defaultValue="">
              <option value="">General enquiry</option>
              {interests.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </Label>
        </div>
        <div className="sm:col-span-2">
          <Label text="Message">
            <textarea name="message" rows={4} className="field resize-none" placeholder="Tell us about your requirement" />
          </Label>
        </div>
      </div>
      <Footer state={state} cta="Send enquiry" />
    </form>
  );
}

/** Whole years of experience an applicant can choose. */
const YEARS = Array.from({ length: 21 }, (_, n) => n);
const years = (n: string) => (n === "" ? "" : n === "0" ? "0 (fresher)" : n === "1" ? "1 year" : `${n} years`);

export function ApplicationForm({ roles, canUpload }: { roles: string[]; /** Résumé files can be saved to the company's Drive. */ canUpload: boolean }) {
  const { state, send, reset } = useWhatsAppSubmit();
  const [resume, setResume] = useState<Resume>(NO_RESUME);
  const [problem, setProblem] = useState("");
  const again = () => {
    setResume(NO_RESUME);
    reset();
  };
  if (state.status === "done") return <Sent title="Application sent" text="Thank you for applying. Our team will review your details and contact you soon." wa={state.wa} onAgain={again} />;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (canUpload && !resume.from) return setProblem("Please add your résumé: upload a file or share a Google Drive link.");
    const get = read(e);
    let upload: FormData | undefined;
    if (resume.file) {
      upload = new FormData();
      upload.set("resume", resume.file);
    }
    const fields: Spec[] = [
      { label: "Applying for", value: get("role") || "Open application" },
      { label: "Experience", value: years(get("experience")) },
      { label: "Current city", value: get("city") },
      { label: "Current package", value: get("currentPackage") },
      { label: "Expected package", value: get("expectedPackage") },
      { label: "Résumé / portfolio link", value: get("link") },
      { label: "About", value: get("message") },
    ];
    void send({ kind: "application", name: get("name"), phone: get("phone"), email: get("email"), fields, website: get("website") }, upload);
  };

  return (
    <form onSubmit={onSubmit}>
      <Honeypot />
      <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
        <Label text="Name *">
          <input name="name" required autoComplete="name" className="field" placeholder="Full name" />
        </Label>
        <Label text="Applying for">
          <select name="role" className="field" defaultValue="">
            <option value="">Open application</option>
            {roles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </Label>
        <Label text="Phone *">
          <input name="phone" type="tel" required autoComplete="tel" className="field" placeholder="+91" />
        </Label>
        <Label text="Email *">
          <input name="email" type="email" required autoComplete="email" className="field" placeholder="you@gmail.com" />
        </Label>
        <Label text="Experience (years)">
          <select name="experience" className="field" defaultValue="">
            <option value="">Select</option>
            {YEARS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Label>
        <Label text="Current city">
          <input name="city" autoComplete="address-level2" className="field" placeholder="City" />
        </Label>
        <Label text="Current package *">
          <input name="currentPackage" required className="field" placeholder="e.g. ₹6 LPA, or fresher" />
        </Label>
        <Label text="Expected package *">
          <input name="expectedPackage" required className="field" placeholder="e.g. ₹8 LPA" />
        </Label>
        <div className="sm:col-span-2">
          <ResumeField
            value={resume}
            onChange={(r) => {
              setResume(r);
              setProblem("");
            }}
            canUpload={canUpload}
            problem={problem}
          />
        </div>
        <div className="sm:col-span-2">
          <Label text="Why you (optional)">
            <textarea name="message" rows={4} className="field resize-none" placeholder="What have you built, and what do you want to work on?" />
          </Label>
        </div>
      </div>
      <Footer state={state} cta="Send application" />
    </form>
  );
}
