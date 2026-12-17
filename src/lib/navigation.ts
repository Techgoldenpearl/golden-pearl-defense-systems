/**
 * Page changes inside the site, as events any component can follow.
 *
 * Next.js reports the start of every one, whether it came from a link, a button or the back key (see
 * src/instrumentation-client.ts). When it ends is known from the pathname, which changes as the new page goes up.
 */
const START = "gp:navigate";
const COVER = "gp:cover";

declare global {
  interface Window {
    __gpCovered?: boolean;
  }
}

export function announceNavigation(url: string) {
  window.dispatchEvent(new CustomEvent(START, { detail: url }));
}

export function onNavigation(cb: (url: string) => void) {
  const listen = (e: Event) => cb((e as CustomEvent<string>).detail);
  window.addEventListener(START, listen);
  return () => window.removeEventListener(START, listen);
}

/** The page is hidden behind the loading screen, so its own 3D scenes can rest (see useInView). */
export function setCovered(covered: boolean) {
  if (Boolean(window.__gpCovered) === covered) return;
  window.__gpCovered = covered;
  window.dispatchEvent(new Event(COVER));
}

export function onCover(cb: () => void) {
  window.addEventListener(COVER, cb);
  return () => window.removeEventListener(COVER, cb);
}
