"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/app/defense/actions";
import type { Field, Spec } from "@/lib/schemas";

export const inputCls = "w-full rounded-sm border border-white/20 bg-black/40 px-3 py-2.5 text-[0.95rem] text-bone placeholder:text-white/35 focus:border-gold focus:outline-none";
export const btn = "inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50";
export const btnGold = `${btn} bg-gold text-black hover:bg-gold-hi`;
export const btnGhost = `${btn} border border-white/25 text-bone hover:border-gold hover:text-gold`;
export const btnDanger = `${btn} border border-red-500/50 text-red-300 hover:bg-red-500/15`;

/** Uploads one image and reports its URL. */
function Uploader({ onDone, label = "Upload image" }: { onDone: (url: string) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await uploadImage(form);
      if ("error" in res && res.error) setError(res.error);
      else if ("url" in res && res.url) onDone(res.url);
    } catch {
      setError("Upload failed. The file may be too large.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  return (
    <span className="inline-flex flex-col gap-1">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" className={btnGhost} disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : label}
      </button>
      {error && <span className="text-sm text-red-300">{error}</span>}
    </span>
  );
}

function Thumb({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <span className="relative inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-24 w-24 rounded-sm border border-white/20 bg-white/5 object-contain" />
      <button type="button" onClick={onRemove} aria-label="Remove image" className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
        ×
      </button>
    </span>
  );
}

/** One form control, chosen by the field's type. */
export function FieldInput({ field, value, onChange }: { field: Field; value: unknown; onChange: (v: unknown) => void }) {
  const id = `f-${field.key}`;
  const label = (
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-bone">
      {field.label}
      {field.required && <span className="text-gold"> *</span>}
    </label>
  );
  const help = field.help && <p className="mt-1.5 text-sm text-white/55">{field.help}</p>;

  switch (field.type) {
    case "textarea": {
      const rows = field.rows ?? 4;
      return (
        <div>
          {label}
          {/* Grows with the text, so a long one is never read through a small window. Where the browser cannot do that, `rows` sets the height. */}
          <textarea id={id} rows={rows} className={`${inputCls} leading-relaxed [field-sizing:content]`} style={{ minHeight: `calc(${rows}lh + 1.4rem)` }} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
          {help}
        </div>
      );
    }
    case "checkbox":
      return (
        <div>
          <label className="flex items-center gap-3 text-sm font-semibold text-bone">
            <input id={id} type="checkbox" className="h-5 w-5 accent-[#d4a437]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
            {field.label}
          </label>
          {help}
        </div>
      );
    case "select":
      return (
        <div>
          {label}
          <select id={id} className={inputCls} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
            {field.options?.map((o) => (
              <option key={o} value={o} className="bg-[#16171c]">
                {o || field.noneLabel || "None"}
              </option>
            ))}
          </select>
          {help}
        </div>
      );
    case "image":
      return (
        <div>
          {label}
          <div className="flex flex-wrap items-center gap-4">
            {value ? <Thumb src={String(value)} onRemove={() => onChange("")} /> : <span className="flex h-24 w-24 items-center justify-center rounded-sm border border-dashed border-white/25 text-xs text-white/45">No image</span>}
            <Uploader onDone={onChange} label={value ? "Replace" : "Upload image"} />
          </div>
          {help}
        </div>
      );
    case "images": {
      const list = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div>
          {label}
          <div className="flex flex-wrap items-center gap-4">
            {list.map((src) => (
              <Thumb key={src} src={src} onRemove={() => onChange(list.filter((s) => s !== src))} />
            ))}
            <Uploader onDone={(url) => onChange([...list, url])} label="Add image" />
          </div>
          <p className="mt-1.5 text-sm text-white/55">The first image is the one shown on the store listing.</p>
        </div>
      );
    }
    case "specs": {
      const rows = Array.isArray(value) ? (value as Spec[]) : [];
      const set = (i: number, patch: Partial<Spec>) => onChange(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
      return (
        <div>
          {label}
          <div className="space-y-2">
            {rows.map((r, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} placeholder={field.pair?.a ?? "Label"} value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
                <input className={inputCls} placeholder={field.pair?.b ?? "Value"} value={r.value} onChange={(e) => set(i, { value: e.target.value })} />
                <button type="button" className={btnDanger} onClick={() => onChange(rows.filter((_, k) => k !== i))} aria-label="Remove row">
                  ×
                </button>
              </div>
            ))}
            <button type="button" className={btnGhost} onClick={() => onChange([...rows, { label: "", value: "" }])}>
              {field.pair?.add ?? "Add a specification"}
            </button>
          </div>
          {help}
        </div>
      );
    }
    default:
      return (
        <div>
          {label}
          <input
            id={id}
            type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
            min={field.type === "number" ? 0 : undefined}
            className={inputCls}
            value={value === undefined || value === null ? "" : String(value)}
            onChange={(e) => onChange(field.type === "number" ? e.target.value : e.target.value)}
          />
          {help}
        </div>
      );
  }
}
