"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PresentationControls } from "@react-three/drei";
import * as THREE from "three";
import { Displayed } from "./models";
import { Effects, Precompile, StudioLights, usePrecompiled } from "./Rig";
import { M } from "./materials";
import { useInView } from "@/lib/useInView";

function Turning({ slug }: { slug: string }) {
  const g = useRef<THREE.Group>(null);
  const k = useRef(0);

  useFrame((_, dt) => {
    if (!g.current) return;
    k.current = THREE.MathUtils.damp(k.current, 1, 2.2, dt);
    g.current.scale.setScalar(0.65 + k.current * 0.35);
    g.current.rotation.y = (1 - k.current) * -2;
  });

  return (
    <group ref={g}>
      <Displayed slug={slug} speed={0.3} />
    </group>
  );
}

/** Single-product viewer for the detail pages. Drag to rotate. */
export default function ProductViewer({ slug }: { slug: string }) {
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "200px" });
  const [ready, onReady] = usePrecompiled();

  return (
    <div ref={ref} className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={inView && ready ? "always" : "never"}
        camera={{ position: [0, 0.4, 6.6], fov: 34 }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#070708"]} />
        <fog attach="fog" args={["#070708", 9, 16]} />
        <StudioLights />
        <PresentationControls global snap polar={[-0.35, 0.35]} azimuth={[-Math.PI, Math.PI]} speed={1.4}>
          <Turning slug={slug} />
        </PresentationControls>
        <group position={[0, -1.9, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh material={M.glowSoft}>
            <ringGeometry args={[2.2, 2.215, 128]} />
          </mesh>
          <mesh material={M.wire}>
            <ringGeometry args={[2.9, 2.908, 128]} />
          </mesh>
          <mesh material={M.wire}>
            <ringGeometry args={[1.5, 1.51, 96]} />
          </mesh>
        </group>
        <Effects bloom={0.85} vignette={0.6} />
        <Precompile onReady={onReady} name="viewer" />
      </Canvas>
    </div>
  );
}
