"use client";

import { useEffect, type ReactNode } from "react";
import { useSceneGate } from "@/lib/ready";

/**
 * Holds a 3D scene back until creating it will not show as a stutter (see lib/ready). Wrap the scene where it is
 * placed:
 *
 *   <SceneSlot name="hero" lead warm={() => import("@/three/HeroScene")}><HeroScene /></SceneSlot>
 *
 * `lead` marks a scene on the first screen. `warm` starts downloading its code straight away, so that only the
 * building of the scene waits, not the download.
 */
export default function SceneSlot({ name, lead = false, warm, children }: { name: string; lead?: boolean; warm?: () => Promise<unknown>; children: ReactNode }) {
  const open = useSceneGate(name, lead);
  useEffect(() => {
    warm?.().catch(() => {});
    // Only on mount: `warm` is a new function on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return open ? <>{children}</> : null;
}
