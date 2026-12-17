import type { ReactNode } from "react";

/** A heading written one line per row: a row that starts with * is set in gold. */
export function headingLines(text: string): ReactNode[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l, i) =>
      l.startsWith("*") ? (
        <span key={i} className="gold-text">
          {l.replace(/^\*+\s*/, "")}
        </span>
      ) : (
        l
      ),
    );
}

/** Plain text with **words** picked out in gold, as in the home page introduction. */
export function emphasis(text: string): ReactNode[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap font-semibold text-gold-hi">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
