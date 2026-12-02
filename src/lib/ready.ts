"use client";

import { useEffect, useState } from "react";

/** The preloader fires this once the intro curtain has lifted. */
const EVENT = "gp:ready";

declare global {
  interface Window {
    __gpReady?: boolean;
  }
}

export function markReady() {
  if (typeof window === "undefined" || window.__gpReady) return;
  window.__gpReady = true;
  window.dispatchEvent(new Event(EVENT));
}

export function onReady(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  if (window.__gpReady) {
    cb();
    return () => {};
  }
  window.addEventListener(EVENT, cb, { once: true });
  return () => window.removeEventListener(EVENT, cb);
}

export function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => onReady(() => setReady(true)), []);
  return ready;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
