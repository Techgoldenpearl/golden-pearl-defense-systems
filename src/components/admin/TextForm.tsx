"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { savePageText } from "@/app/defense/actions";
import { TEXT_DEFS, TEXT_GROUPS } from "@/lib/texts";
import { FieldInput, btnGhost, btnGold } from "./Fields";

/** Every editable wording of the public pages, grouped by page. A box left equal to the original wording is not stored. */
export function TextForm({ saved }: { saved: Record<string, string> }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(TEXT_DEFS.map((t) => [t.key, saved[t.key] ?? t.def])));
  const [group, setGroup] = useState(TEXT_GROUPS[0]);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      setMsg("");
      try {
        await savePageText(values);
        setMsg("Saved. The site is updated.");
        router.refresh();
      } catch {
        setMsg("That did not save. Reload and sign in again.");
      }
    });

  return (
    <form
      className="max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Pages">
        {TEXT_GROUPS.map((g) => (
          <button key={g} type="button" role="tab" aria-selected={g === group} onClick={() => setGroup(g)} className={`rounded-sm border px-3 py-2 text-sm font-semibold transition-colors ${g === group ? "border-gold bg-gold/15 text-gold" : "border-white/20 text-bone/80 hover:border-gold"}`}>
            {g}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {TEXT_DEFS.filter((t) => t.group === group).map((t) => (
          <div key={t.key}>
            <FieldInput field={{ key: t.key, label: t.label, type: (t.rows ?? 1) > 1 ? "textarea" : "text", rows: t.rows, help: t.help }} value={values[t.key]} onChange={(v) => setValues({ ...values, [t.key]: String(v) })} />
            {values[t.key] !== t.def && (
              <button type="button" className="mt-1.5 text-sm text-gold hover:underline" onClick={() => setValues({ ...values, [t.key]: t.def })}>
                Use the original wording
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-white/15 pt-6">
        <button type="submit" className={btnGold} disabled={pending}>
          {pending ? "Saving…" : "Save all page text"}
        </button>
        <button type="button" className={btnGhost} disabled={pending} onClick={() => setValues(Object.fromEntries(TEXT_DEFS.map((t) => [t.key, t.def])))}>
          Reset everything to the original
        </button>
        {msg && <span className="text-sm text-white/75">{msg}</span>}
      </div>
    </form>
  );
}
