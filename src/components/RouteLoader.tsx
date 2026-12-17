"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { onNavigation, setCovered } from "@/lib/navigation";
import { onReady, prefersReducedMotion } from "@/lib/ready";
import type { MissileLoader } from "@/three/missileLoader";
import MissileArt from "./MissileArt";

/** A page that arrives sooner than this is simply shown: the loading screen is for slow connections. */
const PATIENCE = 350;
/** Once up, the screen stays at least this long, so it never flashes by. */
const AT_LEAST = 900;
/** The missile leaves and the screen clears. */
const LEAVE = 650;
/** Never keep anyone behind the screen for ever, should a page not come at all. */
const GIVE_UP = 45000;
const SLOW = 7000;

const loadMissile = () => import("@/three/missileLoader");

/** "/products/counter-drone" reads "Counter drone"; an order's page, whose address ends in a code, reads "Order". */
function nameOf(pathname: string) {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return "Home";
  const last = parts[0] === "store" && parts[1] === "order" ? "order" : parts[parts.length - 1];
  const words = decodeURIComponent(last).replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The screen between two pages when the connection is slow: a missile in flight, which speeds off as the next page
 * arrives. Nothing is shown when the page is there at once.
 *
 * The 3D missile is fetched quietly once the first page has settled. If it is not here yet when it is needed, a line
 * drawing of the same missile takes its place until it is.
 */
export default function RouteLoader() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "show" | "leave">("idle");
  const [to, setTo] = useState("");
  const shown = useRef(pathname);
  const since = useRef(0); // when the screen went up; 0 while it is down
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  /** The page is here, or there is nothing to wait for. */
  const settle = useCallback(() => {
    clearTimers();
    if (!since.current) return;
    later(
      () => {
        setCovered(false);
        setPhase("leave");
        later(() => {
          since.current = 0;
          setPhase("idle");
        }, LEAVE);
      },
      Math.max(0, AT_LEAST - (performance.now() - since.current)),
    );
  }, []);

  useEffect(
    () =>
      onNavigation((url) => {
        const target = new URL(url, window.location.href).pathname;
        // A link within the page, or back to the page still on screen
        if (target === shown.current) return settle();
        clearTimers();
        if (since.current) {
          // Already up, for a page they have since changed their mind about: carry on for the new one.
          setTo(nameOf(target));
          setPhase("show");
          setCovered(true);
        } else {
          later(() => {
            since.current = performance.now();
            setTo(nameOf(target));
            setPhase("show");
            setCovered(true);
          }, PATIENCE);
        }
        later(settle, GIVE_UP);
      }),
    [settle],
  );

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    settle();
  }, [pathname, settle]);

  useEffect(
    () => () => {
      clearTimers();
      setCovered(false);
    },
    [],
  );

  // Have the missile ready before it is needed, without getting in the way of the first page.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let timer: number | undefined;
    const off = onReady(() => {
      timer = window.setTimeout(() => loadMissile().catch(() => {}), 3000);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  if (phase === "idle") return null;
  return <Screen to={to} leaving={phase === "leave"} />;
}

function Screen({ to, leaving }: { to: string; leaving: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const missile = useRef<MissileLoader | null>(null);
  const [drawn, setDrawn] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let live = true;
    loadMissile()
      .then(({ startMissile }) => {
        if (live && host.current) missile.current = startMissile(host.current, () => live && setDrawn(true));
      })
      // No WebGL, or the code did not arrive: the line drawing stays.
      .catch(() => {});
    return () => {
      live = false;
      missile.current?.dispose();
      missile.current = null;
    };
  }, []);

  useEffect(() => {
    if (leaving) missile.current?.launch();
  }, [leaving]);

  return (
    <div className="route-loader dark-zone" data-leaving={leaving} role="status">
      <div className="grid-bg absolute inset-0 opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_70%)]" />

      {/* The line drawing, until the 3D missile has its first frame */}
      <div className={`absolute inset-0 grid place-items-center transition-opacity duration-300 ${drawn ? "opacity-0" : ""}`} aria-hidden="true">
        <div className="route-loader-sketch w-[min(62vw,20rem)] text-gold">
          <svg viewBox="0 0 160 76" className="w-full -rotate-12 overflow-visible">
            <MissileArt />
          </svg>
        </div>
      </div>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${drawn ? "" : "opacity-0"}`} aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--color-ink)_100%)]" />

      <div className="route-loader-text absolute inset-x-0 bottom-[12%] flex flex-col items-center gap-3 px-6 text-center">
        <span className="label text-gold">Loading</span>
        <span className="display text-2xl text-bone md:text-4xl">{to}</span>
        <span className="relative mt-2 h-0.5 w-[min(60vw,16rem)] overflow-hidden bg-white/15" aria-hidden="true">
          <span className="route-loader-bar absolute inset-y-0 left-0 w-2/5" />
        </span>
        <span className={`mt-1 text-sm text-ash transition-opacity duration-500 ${slow ? "" : "opacity-0"}`}>{slow ? "Your connection is slow. Still on the way." : " "}</span>
      </div>
    </div>
  );
}
