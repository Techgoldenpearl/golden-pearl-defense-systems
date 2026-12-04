"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteItem, moveItem, saveItem } from "@/app/defense/actions";
import type { CollectionDef } from "@/lib/schemas";
import { FieldInput, btnDanger, btnGhost, btnGold } from "./Fields";

type Row = { id: string } & Record<string, unknown>;

const blank = (def: CollectionDef): Row => {
  const row: Row = { id: "" };
  for (const f of def.fields) {
    row[f.key] = f.type === "checkbox" ? f.key === "published" || f.key === "open" : f.type === "images" || f.type === "specs" ? [] : f.type === "select" ? (f.options?.[0] ?? "") : f.type === "date" ? new Date().toISOString().slice(0, 10) : "";
  }
  return row;
};

const firstImage = (v: unknown) => (Array.isArray(v) ? (v[0] as string | undefined) : (v as string | undefined)) || "";

/** List, add, edit, reorder and delete the items of one collection. */
export default function CollectionEditor({ name, def, rows }: { name: string; def: CollectionDef; rows: Row[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setError("");
      try {
        const res = (await fn()) as { error?: string } | undefined;
        if (res?.error) return setError(res.error);
        setEditing(null);
        router.refresh();
      } catch {
        setError("That did not save. Your session may have expired: reload and sign in again.");
      }
    });

  if (editing) {
    return (
      <form
        className="max-w-3xl space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveItem(name, editing));
        }}
      >
        <h2 className="text-xl font-bold text-bone">{editing.id ? `Edit ${def.singular}` : `New ${def.singular}`}</h2>
        {def.fields.map((f) => (
          <FieldInput key={f.key} field={f} value={editing[f.key]} onChange={(v) => setEditing({ ...editing, [f.key]: v })} />
        ))}
        {error && <p className="rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
        <div className="flex flex-wrap gap-3 border-t border-white/15 pt-6">
          <button type="submit" className={btnGold} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          <button type="button" className={btnGhost} onClick={() => setEditing(null)} disabled={pending}>
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-white/65">{def.note}</p>
        <button type="button" className={btnGold} onClick={() => setEditing(blank(def))}>
          Add {def.singular}
        </button>
      </div>
      {error && <p className="mt-4 rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}

      {rows.length === 0 ? (
        <p className="mt-8 rounded-sm border border-dashed border-white/20 p-10 text-center text-white/60">Nothing here yet. Add your first {def.singular}.</p>
      ) : (
        <ul className="mt-8 divide-y divide-white/10 border border-white/15">
          {rows.map((row, i) => {
            const img = def.imageKey ? firstImage(row[def.imageKey]) : "";
            const hidden = row.published === false || row.open === false;
            return (
              <li key={row.id} className="flex flex-wrap items-center gap-4 bg-white/[0.03] p-4">
                {def.imageKey &&
                  (img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" className="h-14 w-14 rounded-sm border border-white/15 bg-white/5 object-contain" />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-sm border border-dashed border-white/20 text-[0.65rem] text-white/40">none</span>
                  ))}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-bone">{String(row[def.titleKey] || "(untitled)")}</p>
                  <p className="truncate text-sm text-white/60">
                    {def.subtitleKey ? String(row[def.subtitleKey] ?? "") : ""}
                    {typeof row.price === "number" ? ` · ₹${row.price.toLocaleString("en-IN")} · ${row.stock} in stock` : ""}
                    {row.comingSoon === true ? " · coming soon" : ""}
                    {hidden ? " · hidden" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className={btnGhost} disabled={pending || i === 0} onClick={() => run(() => moveItem(name, row.id, -1))} aria-label="Move up">
                    ↑
                  </button>
                  <button type="button" className={btnGhost} disabled={pending || i === rows.length - 1} onClick={() => run(() => moveItem(name, row.id, 1))} aria-label="Move down">
                    ↓
                  </button>
                  <button type="button" className={btnGhost} onClick={() => setEditing(row)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className={btnDanger}
                    disabled={pending}
                    onClick={() => {
                      if (window.confirm(`Delete "${String(row[def.titleKey] || "this item")}"? This cannot be undone.`)) run(() => deleteItem(name, row.id));
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
