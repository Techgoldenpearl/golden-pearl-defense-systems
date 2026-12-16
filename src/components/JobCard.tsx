"use client";

import { useId, useState } from "react";
import type { Job } from "@/lib/schemas";
import JobText, { briefOf, jobBlocks } from "./JobText";
import { Arrow } from "./ui";

/** One opening on the Careers page: the title and the short summary, with the rest of the description behind a click. */
export default function JobCard({ job }: { job: Job }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const [brief, rest] = briefOf(jobBlocks(job.summary));
  const more = rest.length > 0;

  return (
    <div className="grid grid-cols-1 gap-5 py-8 md:grid-cols-[1.2fr_1.5fr_auto] md:items-start md:gap-8 md:px-4">
      {/* Anywhere on a closed card opens it; the button below does the same for keyboards and also closes it. */}
      <div className={`contents ${more && !open ? "[&>*]:cursor-pointer" : ""}`} onClick={() => more && !open && setOpen(true)}>
        <div>
          <p className="label text-gold">{[job.team, job.type].filter(Boolean).join(" · ")}</p>
          <h3 className="display mt-3 text-2xl md:text-3xl">{job.title}</h3>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5">
            {/* Every position is on-site. */}
            <span className="label border border-gold/60 px-3 py-1.5 text-gold">On-site only</span>
            {job.location && <span className="label text-ash">{job.location}</span>}
          </div>
        </div>
        <div>
          <JobText blocks={brief} />
          {more && (
            <>
              <div id={id} aria-hidden={!open} className={`grid transition-[grid-template-rows,visibility] duration-500 ease-[var(--ease-out-expo)] ${open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}>
                <div className="overflow-hidden">
                  <div className={rest[0].kind === "points" ? "pt-2.5" : "pt-5"}>
                    <JobText blocks={rest} />
                    <p className="mt-5 border-l-2 border-gold pl-4 text-bone/95">This position is on-site only. Remote or hybrid work is not available.</p>
                  </div>
                </div>
              </div>
              <button type="button" aria-expanded={open} aria-controls={id} className="label mt-5 inline-flex items-center gap-2.5 text-gold transition-colors hover:text-gold-hi" onClick={() => setOpen(!open)}>
                {open ? "Show less" : "View full description"}
                <svg viewBox="0 0 12 8" width="11" height="8" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}>
                  <path d="m1 1.5 5 5 5-5" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
      <a href="#apply" className="btn btn-ghost">
        Apply <Arrow />
      </a>
    </div>
  );
}
