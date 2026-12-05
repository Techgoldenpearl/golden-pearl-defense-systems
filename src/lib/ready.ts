"use client";

import { useEffect, useState } from "react";

/**
 * The intro (see Preloader) and the rest of the page keep in step through three moments:
 *
 *   hold   the counter has run up and is waiting. Only the orbits are moving, and those keep turning even when the
 *          page is busy, so this is when the 3D scenes of the first screen are created: the pause it costs is not seen.
 *   drawn  each of those scenes says when its first frame is on screen, and the intro goes on to 100.
 *   ready  the curtain has lifted. Page entrances start, and scenes further down are created a little later.
 */
const READY = "gp:ready";
const HOLD = "gp:hold";
const DRAWN = "gp:drawn";

declare global {
  interface Window {
    __gpReady?: boolean;
    __gpHold?: boolean;
    __gpScenes?: Set<string>;
  }
}

const once = (flag: "__gpReady" | "__gpHold", event: string) => (cb: () => void) => {
  if (typeof window === "undefined") return () => {};
  if (window[flag]) {
    cb();
    return () => {};
  }
  window.addEventListener(event, cb, { once: true });
  return () => window.removeEventListener(event, cb);
};

export function markHold() {
  if (typeof window === "undefined" || window.__gpHold) return;
  window.__gpHold = true;
  window.dispatchEvent(new Event(HOLD));
}

export function markReady() {
  if (typeof window === "undefined" || window.__gpReady) return;
  markHold();
  window.__gpReady = true;
  window.dispatchEvent(new Event(READY));
}

export const onHold = once("__gpHold", HOLD);
export const onReady = once("__gpReady", READY);

export function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => onReady(() => setReady(true)), []);
  return ready;
}

const scenes = () => (window.__gpScenes ??= new Set<string>());

/** A scene on the first screen: the intro waits for it (for a while) before it opens. */
export function expectScene(name: string) {
  if (typeof window === "undefined" || window.__gpReady) return;
  scenes().add(name);
}

/** That scene has its first frame on screen. */
export function sceneDrawn(name: string) {
  if (typeof window === "undefined") return;
  if (scenes().delete(name)) window.dispatchEvent(new Event(DRAWN));
}

/** Resolves when every expected scene is drawn, or after `maxWait` ms: a scene that fails must not trap the page. */
export function scenesDrawn(maxWait: number) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      window.removeEventListener(DRAWN, check);
      window.clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (scenes().size === 0) finish();
    };
    const timer = window.setTimeout(finish, maxWait);
    window.addEventListener(DRAWN, check);
    check();
  });
}

/**
 * When a 3D scene may be created. A `lead` scene is on the first screen: it is created at the hold, and the intro
 * waits for it. Any other is created once the intro is over and the page's entrance has played, so that building it
 * interrupts neither. After the first load both are true at once, so moving between pages is not held up.
 */
export function useSceneGate(name: string, lead: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (lead) {
      expectScene(name);
      return onHold(() => setOpen(true));
    }
    if (window.__gpReady) {
      setOpen(true);
      return;
    }
    let timer: number | undefined;
    const off = onReady(() => {
      timer = window.setTimeout(() => setOpen(true), 2600);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [name, lead]);
  return open;
}

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
