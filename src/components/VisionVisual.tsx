"use client";

import dynamic from "next/dynamic";
import SceneSlot from "./SceneSlot";

// The WebGL scene must only load in the browser.
// VisionGlobe is the wireframe globe with India on it; VisionMap (same folder) is the flat close-up map, kept as an alternative.
const VisionGlobe = dynamic(() => import("@/three/VisionGlobe"), { ssr: false });

/** The globe beside the vision statement. */
export default function VisionVisual() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[22rem] sm:max-w-[30rem] lg:max-w-[36rem]" role="group" aria-label="A globe turned to India, with the map of India on it under a protective dome. Inbound threats are stopped at the dome by interceptors launched from inside the country.">
      <div className="absolute inset-0">
        <SceneSlot name="globe">
          <VisionGlobe />
        </SceneSlot>
      </div>
      <p className="label pointer-events-none absolute bottom-0 right-0 hidden text-right text-ash sm:block">
        22.7° N · 75.9° E
        <br />
        Indore, India
      </p>
    </div>
  );
}
