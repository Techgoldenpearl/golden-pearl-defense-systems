"use client";

import { useRef, useState, type DragEvent } from "react";
import { RESUME_ACCEPT, resumeProblem } from "@/lib/resume";

export type Resume = { from: "" | "device" | "drive"; file: File | null };
export const NO_RESUME: Resume = { from: "", file: null };

const choice = "flex min-h-[6.5rem] flex-1 flex-col items-center justify-center gap-1.5 border px-4 py-5 text-center transition-colors hover:border-gold hover:bg-gold/[0.06] focus-visible:border-gold focus-visible:outline-none";
const icon = { viewBox: "0 0 24 24", width: 24, height: 24, fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className: "text-gold" };
const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/**
 * The resume box: a file from the applicant's device, or a link from their Google Drive. Without `canUpload`
 * (the company's Drive cannot take files yet, see src/server/hiring.ts) only the link is offered.
 */
export default function ResumeField({ value, onChange, canUpload, problem }: { value: Resume; onChange: (r: Resume) => void; canUpload: boolean; problem?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [refused, setRefused] = useState("");
  const error = refused || problem;
  const from = canUpload ? value.from : "drive";

  const pick = (file?: File | null) => {
    if (!file) return;
    const wrong = resumeProblem(file);
    setRefused(wrong);
    if (!wrong) onChange({ from: "device", file });
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    if (canUpload) pick(e.dataTransfer.files[0]);
  };

  return (
    <div role="group" aria-labelledby="resume-label">
      <span id="resume-label" className="label text-ash">
        Resume *
      </span>

      <div className={`mt-3 border border-dashed p-3 ${error ? "border-threat" : "border-white/30"}`} onDragOver={(e) => e.preventDefault()} onDrop={drop}>
        {canUpload && (
          <>
            <input
              ref={input}
              type="file"
              accept={RESUME_ACCEPT}
              className="hidden"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = ""; // so the same file can be chosen again after removing it
              }}
            />
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" className={`${choice} ${from === "device" ? "border-gold bg-gold/[0.08]" : "border-white/15"}`} onClick={() => input.current?.click()}>
                <svg {...icon}>
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
                </svg>
                <span className="font-semibold text-bone">Upload from device</span>
                <span className="text-sm text-ash">PDF or Word, up to 4 MB</span>
              </button>
              <a
                href="https://drive.google.com/drive/my-drive"
                target="_blank"
                rel="noopener noreferrer"
                className={`${choice} ${from === "drive" ? "border-gold bg-gold/[0.08]" : "border-white/15"}`}
                onClick={() => {
                  setRefused("");
                  onChange({ from: "drive", file: null });
                }}
              >
                <svg {...icon}>
                  <path d="M8.5 4h7l6 10.5-3.5 6H6l-3.5-6L8.5 4Zm0 0 6.2 10.5M15.5 4 6 20.5M2.5 14.5h19" />
                </svg>
                <span className="font-semibold text-bone">Choose from Google Drive</span>
                <span className="text-sm text-ash">Opens Drive; copy the file&apos;s link</span>
              </a>
            </div>
          </>
        )}

        {from === "device" && value.file && (
          <div className="mt-3 flex items-center justify-between gap-4 bg-gold/[0.06] px-4 py-3">
            <span className="min-w-0 truncate text-bone">
              {value.file.name} <span className="text-sm text-ash">· {size(value.file.size)}</span>
            </span>
            <button type="button" className="label shrink-0 text-gold hover:text-gold-hi" onClick={() => onChange(NO_RESUME)}>
              Remove
            </button>
          </div>
        )}

        {from === "drive" && (
          <div className={canUpload ? "mt-3 px-1" : "px-1"}>
            <input name="link" type="url" required className="field" aria-label="Link to your resume" placeholder="Paste the link: https://drive.google.com/…" />
            <p className="mt-2.5 text-sm text-ash">
              In Drive, set the file to “Anyone with the link” so we can open it.
              {!canUpload && (
                <>
                  {" "}
                  <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener noreferrer" className="text-gold hover:text-gold-hi">
                    Open Google Drive ↗
                  </a>
                </>
              )}
            </p>
          </div>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-threat">
          {error}
        </p>
      )}
    </div>
  );
}
