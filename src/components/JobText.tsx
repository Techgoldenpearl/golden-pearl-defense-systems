type Point = { text: string; sub: string[] };
type Block = { kind: "heading" | "text"; text: string } | { kind: "points"; points: Point[] };

// A dash, bullet or number at the start of a line, with the spaces before it.
const POINT = /^(\s*)(?:[-–—•●▪·*]|\d{1,2}[.)])\s+(.+)$/;

/**
 * A heading ends with a colon, or is a short line on its own right above its text or points ("Short Summary").
 * "Experience: 4–8 years" and a sentence are not headings.
 */
function isHeading(lines: string[], i: number) {
  const text = lines[i].trim();
  if (text.endsWith(":")) return true;
  if (text.length > 80 || /[.!?,;]$/.test(text) || text.includes(":") || lines[i - 1]?.trim()) return false;
  const next = lines.slice(i + 1).find((l) => l.trim());
  return Boolean(next && (POINT.test(next) || lines[i + 1].trim()));
}

/**
 * Splits a job description, as typed in the admin panel, into headings, paragraphs and points. Lines that start
 * with a dash or a bullet become points, and indented ones sit under the point above.
 */
export function jobBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  const lines = source.split(/\r?\n/);
  let base = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const last = blocks[blocks.length - 1];
    const m = POINT.exec(line);
    if (!m) {
      const text = line.trim();
      blocks.push(isHeading(lines, i) ? { kind: "heading", text: text.replace(/\s*:$/, "") } : { kind: "text", text });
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
 * What a visitor sees of a description at first, and what opens with a click. The opening lines, up to the first
 * list of points, are shown whole (at most four paragraphs); a description that starts with points shows two of them.
 */
export function briefOf(blocks: Block[]): [Block[], Block[]] {
  const points = blocks.findIndex((b) => b.kind === "points");
  let end = points < 0 ? blocks.length : points;
  let paragraphs = 0;
  for (let i = 0; i < end; i++) if (blocks[i].kind === "text" && ++paragraphs === 4) end = i + 1;
  if (paragraphs > 0) {
    while (blocks[end - 1].kind === "heading") end--; // a heading belongs with what follows it
    return [blocks.slice(0, end), blocks.slice(end)];
  }
  const first = blocks[points];
  if (first?.kind !== "points" || first.points.length <= 2) return [blocks.slice(0, points + 1), blocks.slice(points + 1)];
  return [
    [...blocks.slice(0, points), { kind: "points", points: first.points.slice(0, 2) }],
    [{ kind: "points", points: first.points.slice(2) }, ...blocks.slice(points + 1)],
  ];
}

export default function JobText({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4 leading-relaxed text-bone/95">
      {blocks.map((b, i) =>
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
