"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeHiringAction, saveHiringAction } from "@/app/defense/actions";
import type { HiringInfo } from "@/server/hiring";
import { btnDanger, btnGhost, btnGold, inputCls } from "./Fields";

const step = "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold text-sm font-bold text-gold";
const inlineLink = "text-gold underline hover:text-gold-hi";

/** Where job applications go: the Google Drive folder, and the script in the owner's account that writes to it. */
export default function HiringForm({ status, whatsapp }: { status: HiringInfo; whatsapp: string }) {
  const router = useRouter();
  const [folderUrl, setFolderUrl] = useState(status.folderUrl);
  const [scriptUrl, setScriptUrl] = useState(status.scriptUrl);
  const [copied, setCopied] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      setNote(null);
      try {
        const res = await saveHiringAction({ folderUrl, scriptUrl });
        if ("error" in res) return setNote({ ok: false, text: res.error ?? "That did not save." });
        setNote({ ok: true, text: `Connected. New applications are saved in the “Job applications” sheet in ${res.folder ? `“${res.folder}”` : "your folder"}.` });
        router.refresh();
      } catch {
        setNote({ ok: false, text: "That did not save. Reload and sign in again." });
      }
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(status.script);
      setCopied("Copied");
    } catch {
      setCopied("Could not copy. Open “Show the script” and copy it by hand.");
    }
  };

  return (
    <section id="hiring" className="mt-8 max-w-3xl scroll-mt-8 border border-white/15 bg-white/[0.03] p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Job applications (Google Drive)</h2>
        {status.ready ? (
          <span className="rounded-sm border border-emerald-400/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-emerald-300">Connected{status.folderName && ` · ${status.folderName}`}</span>
        ) : (
          <span className="rounded-sm border border-red-400/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-red-300">Not connected</span>
        )}
      </div>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-white/70">
        Every application from the Careers page is added as a row to a sheet named “Job applications” in this folder, and résumé files are saved in “Resumes” beside it. It also stays in the Inbox here, and opens in the applicant&apos;s WhatsApp addressed to {whatsapp || "your WhatsApp number"} (change the number below, under Website details).
      </p>
      {status.ready && !status.files && (
        <div className="mt-4 rounded-sm border border-amber-400/50 bg-amber-400/10 px-4 py-3 text-sm leading-relaxed text-amber-100">
          <p className="font-semibold">Update the script to let applicants upload résumé files</p>
          <p className="mt-1">
            Until then the form asks for a link only. Press “Copy the script” below, replace everything in your Apps Script project with it and save. Then choose Deploy → Manage deployments → the pencil → Version: New version → Deploy, and press “Check and connect” here. The links stay the same.
          </p>
        </div>
      )}
      {status.sheetUrl && (
        <p className="mt-3 text-[0.95rem]">
          <a href={status.sheetUrl} target="_blank" rel="noopener noreferrer" className={inlineLink}>
            Open the applications sheet ↗
          </a>
        </p>
      )}

      <ol className="mt-6 space-y-6">
        <li className="flex gap-4">
          <span className={step}>1</span>
          <div className="min-w-0 flex-1">
            <label htmlFor="drive-folder" className="mb-1.5 block text-sm font-semibold text-bone">
              Google Drive folder link
            </label>
            <input id="drive-folder" className={inputCls} value={folderUrl} onChange={(e) => setFolderUrl(e.target.value)} placeholder="https://drive.google.com/drive/folders/…" autoComplete="off" spellCheck={false} />
            <p className="mt-1.5 text-sm text-white/55">To use another folder later, change only this link and press Check and connect.</p>
          </div>
        </li>
        <li className="flex gap-4">
          <span className={step}>2</span>
          <div className="min-w-0 flex-1 text-[0.95rem] leading-relaxed text-white/75">
            <p className="text-sm font-semibold text-bone">Give the website permission to write there (once)</p>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                Sign in to the Google account that owns the folder and open{" "}
                <a href="https://script.google.com/create" target="_blank" rel="noopener noreferrer" className={inlineLink}>
                  a new Apps Script ↗
                </a>
                .
              </li>
              <li>Delete what is there, paste the script below, and save.</li>
              <li>
                Choose <span className="text-bone">Deploy → New deployment → Web app</span>. Set <span className="text-bone">Execute as: Me</span> and <span className="text-bone">Who has access: Anyone</span>, then press Deploy and allow access.
              </li>
              <li>Copy the Web app link Google shows.</li>
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" className={btnGhost} onClick={copy}>
                Copy the script
              </button>
              {copied && (
                <span role="status" className="text-sm text-white/70">
                  {copied}
                </span>
              )}
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-white/60 hover:text-gold">Show the script</summary>
              <textarea readOnly rows={10} aria-label="Apps Script" className={`${inputCls} mt-2 font-mono !text-xs`} value={status.script} onFocus={(e) => e.target.select()} />
            </details>
            <p className="mt-3 text-sm text-white/55">The script holds a private key for this website. Do not share it.</p>
          </div>
        </li>
        <li className="flex gap-4">
          <span className={step}>3</span>
          <div className="min-w-0 flex-1">
            <label htmlFor="drive-script" className="mb-1.5 block text-sm font-semibold text-bone">
              Web app link
            </label>
            <input id="drive-script" className={inputCls} value={scriptUrl} onChange={(e) => setScriptUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" autoComplete="off" spellCheck={false} />
          </div>
        </li>
      </ol>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className={btnGold} disabled={pending || !folderUrl.trim() || !scriptUrl.trim()} onClick={save}>
          {pending ? "Checking with Google…" : "Check and connect"}
        </button>
        {status.ready && (
          <button
            type="button"
            className={btnDanger}
            disabled={pending}
            onClick={() => {
              if (!window.confirm("Disconnect Google Drive? New applications will stay in the Inbox but will not be added to the sheet. The sheet itself is not deleted.")) return;
              start(async () => {
                await removeHiringAction();
                setFolderUrl("");
                setScriptUrl("");
                setNote({ ok: true, text: "Disconnected. Applications are kept in the Inbox only." });
                router.refresh();
              });
            }}
          >
            Disconnect
          </button>
        )}
      </div>
      {note && (
        <p role="status" className={`mt-4 rounded-sm border px-4 py-3 text-sm ${note.ok ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-100" : "border-red-500/50 bg-red-500/10 text-red-200"}`}>
          {note.text}
        </p>
      )}
    </section>
  );
}
