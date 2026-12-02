"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useInView } from "@/lib/useInView";
import { prefersReducedMotion } from "@/lib/ready";

/** Fades and lifts its children in when scrolled into view. */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article" | "p" | "span";
}) {
  const [ref, inView] = useInView<HTMLElement>({ once: true, margin: "0px 0px -8% 0px" });
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} data-in={inView} className={`reveal ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>
      {children}
    </Tag>
  );
}

/** Heading whose lines slide up from behind a mask. Pass one string per line. */
export function MaskedHeading({
  lines,
  className = "",
  as: Tag = "h2",
  stagger = 90,
  tall = false,
}: {
  lines: ReactNode[];
  className?: string;
  as?: "h1" | "h2" | "h3";
  stagger?: number;
  /** Extra room above each line, for scripts with marks over the letters. */
  tall?: boolean;
}) {
  const [ref, inView] = useInView<HTMLHeadingElement>({ once: true, margin: "0px 0px -10% 0px" });
  return (
    <Tag ref={ref} data-in={inView} className={className}>
      {lines.map((line, i) => (
        <span key={i} className={tall ? "line-mask line-mask-tall" : "line-mask"} style={{ "--d": `${i * stagger}ms` } as CSSProperties}>
          <span>{line}</span>
        </span>
      ))}
    </Tag>
  );
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_=<>";

/** Text that decodes from random glyphs when it enters the viewport. */
export function Scramble({ text, className = "", trigger }: { text: string; className?: string; trigger?: unknown }) {
  const [ref, inView] = useInView<HTMLSpanElement>({ once: true });
  const [out, setOut] = useState(text);

  useEffect(() => {
    if (!inView || prefersReducedMotion()) {
      setOut(text);
      return;
    }
    let frame = 0;
    let raf = 0;
    const total = Math.max(14, text.length * 1.4);
    const step = () => {
      frame++;
      const solved = Math.floor((frame / total) * text.length);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < solved || ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setOut(s);
      if (frame < total) raf = requestAnimationFrame(step);
      else setOut(text);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, text, trigger]);

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true">{out}</span>
    </span>
  );
}

/** "// 02 — SYSTEMS" style section marker. */
/** A section's small heading. `index` is accepted for compatibility but no longer shown. */
export function SectionLabel({ children }: { index?: string; children: string }) {
  return (
    <div className="label flex items-center gap-3 text-gold">
      <span className="dot" />
      <Scramble text={`// ${children}`} />
    </div>
  );
}

/** Cycles through telemetry lines with a typewriter effect. */
export function Telemetry({ lines, className = "" }: { lines: string[]; className?: string }) {
  const [text, setText] = useState("");
  const key = lines.join("|");
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    if (prefersReducedMotion()) {
      setText(linesRef.current[0] ?? "");
      return;
    }
    let li = 0;
    let ci = 0;
    let hold = 0;
    setText("");
    const id = window.setInterval(() => {
      const line = linesRef.current[li % linesRef.current.length];
      if (ci < line.length) {
        ci++;
        setText(line.slice(0, ci));
      } else if (hold < 26) {
        hold++;
      } else {
        li++;
        ci = 0;
        hold = 0;
      }
    }, 42);
    return () => window.clearInterval(id);
  }, [key]);

  return (
    <span className={`label ${className}`}>
      <span className="text-gold">&gt;</span> {text}
      <span className="caret text-gold">_</span>
    </span>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`arrow ${className}`} width="16" height="10" viewBox="0 0 16 10" fill="none" aria-hidden="true">
      <path d="M0 5h14M10 1l4 4-4 4" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
