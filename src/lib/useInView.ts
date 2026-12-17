"use client";

import { useEffect, useRef, useState } from "react";
import { onCover } from "./navigation";

/**
 * Tracks whether an element is on screen. `once` latches after the first hit.
 * Without `once`, an element also counts as off screen while the loading screen covers the page.
 */
export function useInView<T extends Element>(options: { once?: boolean; margin?: string; threshold?: number } = {}) {
  const { once = false, margin = "0px", threshold = 0 } = options;
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = false;
    const update = () => setInView(visible && !window.__gpCovered);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (once) {
          if (!entry.isIntersecting) return;
          setInView(true);
          io.disconnect();
        } else {
          visible = entry.isIntersecting;
          update();
        }
      },
      { rootMargin: margin, threshold },
    );
    io.observe(el);
    const off = once ? undefined : onCover(update);
    return () => {
      io.disconnect();
      off?.();
    };
  }, [once, margin, threshold]);

  return [ref, inView] as const;
}
