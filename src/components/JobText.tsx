type Point = { text: string; sub: string[] };
type Block = { kind: "heading" | "text"; text: string } | { kind: "points"; points: Point[] };

// A dash, bullet or number at the start of a line, with the spaces before it.
const POINT = /^(\s*)(?:[-–—•●▪·*]|\d{1,2}[.)])\s+(.+)$/;

/** Splits a job description, as typed in the admin panel, into headings, paragraphs and points. */
function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let base = 0;
  for (const line of source.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const last = blocks[blocks.length - 1];
    const m = POINT.exec(line);
    if (!m) {
      const text = line.trim();
      blocks.push(/:$/.test(text) ? { kind: "heading", text: text.replace(/\s*:$/, "") } : { kind: "text", text });
      continue;
    }
    const indent = m[1].replace(/\t/g, "  ").length;
    if (last?.kind !== "points") {
      base = indent;
      blocks.push({ kind: "points", points: [{ text: m[2].trim(), sub: [] }] });
    } else if (indent > base) last.points[last.points.length - 1].sub.push(m[2].trim());
    else last.points.push({ text: m[2].trim(), sub: [] });
  }
  return blocks;
}

/**
 * A job description. Lines that start with a dash become points, indented ones sit under the point above,
 * and a line that ends with a colon is a heading. Plain text stays a paragraph.
 */
export default function JobText({ text }: { text: string }) {
  return (
    <div className="space-y-4 leading-relaxed text-bone/95">
      {parse(text).map((b, i) =>
        b.kind !== "points" ? (
          <p key={i} className={b.kind === "heading" ? "font-semibold text-bone" : undefined}>
            {b.text}
          </p>
        ) : (
          <ul key={i} className="space-y-2.5">
            {b.points.map((p, k) => (
              <li key={k} className="flex gap-3.5">
                <span aria-hidden="true" className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold" />
                <div className="min-w-0">
                  {p.text}
                  {p.sub.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {p.sub.map((s, n) => (
                        <li key={n} className="flex gap-3">
                          <span aria-hidden="true" className="mt-[0.8em] h-px w-3 shrink-0 bg-gold" />
                          <span className="min-w-0">{s}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
