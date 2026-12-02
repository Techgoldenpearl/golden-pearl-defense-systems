"use client";

import { useEffect, useState } from "react";

type Theme = "dark" | "light";
const KEY = "gp-theme";

/**
 * Switches the site between its dark and light themes and remembers the choice.
 * The saved theme is applied before first paint by the inline script in the
 * root layout; this button only reads that state and changes it.
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  }, []);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    setTheme(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage may be blocked; the choice then lasts for this visit only.
    }
  };

  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={dark}
      aria-label={dark ? "Dark mode is on. Switch to light mode" : "Light mode is on. Switch to dark mode"}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="group relative flex h-11 w-[4.25rem] shrink-0 items-center px-1"
    >
      {/* Sliding knob */}
      <span className={`absolute top-1 flex h-[calc(100%-0.5rem)] w-9 items-center justify-center bg-gold text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] ${dark ? "translate-x-0" : "translate-x-[1.55rem]"}`}>
        {dark ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
          </svg>
        ) : (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" fill="currentColor" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
          </svg>
        )}
      </span>
      {/* The icon of the mode you would switch to, shown faintly on the other side */}
      <span className={`flex w-full text-bone/50 ${dark ? "justify-end pr-1.5" : "justify-start pl-1.5"}`} aria-hidden="true">
        {dark ? (
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" />
          </svg>
        )}
      </span>
    </button>
  );
}
