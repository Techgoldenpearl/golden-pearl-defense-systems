"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Displayed } from "./models";
import { Effects, Precompile, StudioLights, usePrecompiled } from "./Rig";
import { M } from "./materials";
import { useInView } from "@/lib/useInView";

/** One model on the turntable. Scales in when active and out when not. */
function Slot({ slug, active }: { slug: string; active: boolean }) {
  const outer = useRef<THREE.Group>(null);
  const k = useRef(active ? 1 : 0);

  useFrame((_, dt) => {
    const o = outer.current;
    if (!o) return;
    k.current = THREE.MathUtils.damp(k.current, active ? 1 : 0, active ? 4.5 : 7, dt);
    const v = k.current;
    o.visible = v > 0.01;
    if (!o.visible) return;
    const e = v * v * (3 - 2 * v);
    o.scale.setScalar(0.55 + e * 0.45);
    o.position.y = (1 - e) * -0.9;
    o.rotation.y = (1 - e) * -1.6;
  });

  return (
    <group ref={outer} visible={active}>
      <Displayed slug={slug} />
    </group>
  );
}

/** Rings on the floor under the model, with a slow radar sweep. */
function Turntable() {
  const sweep = useRef<THREE.Mesh>(null);
  const ticks = useMemo(() => Array.from({ length: 48 }, (_, i) => (i / 48) * Math.PI * 2), []);
  useFrame((s) => {
    if (sweep.current) sweep.current.rotation.z = -s.clock.elapsedTime * 0.5;
  });
  return (
    <group position={[0, -1.75, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh material={M.glowSoft}>
        <ringGeometry args={[2.05, 2.065, 128]} />
      </mesh>
      <mesh material={M.wire}>
        <ringGeometry args={[1.4, 1.41, 96]} />
      </mesh>
      <mesh material={M.wire}>
        <ringGeometry args={[2.7, 2.708, 128]} />
      </mesh>
      {ticks.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0]} rotation={[0, 0, a]} material={i % 4 ? M.wire : M.glowSoft}>
          <planeGeometry args={[i % 4 ? 0.06 : 0.14, 0.008]} />
        </mesh>
      ))}
      <mesh ref={sweep} material={M.disc}>
        <circleGeometry args={[2.05, 48, 0, Math.PI / 5]} />
      </mesh>
    </group>
  );
}

/** Eases the whole stage toward the pointer for a little parallax. */
function PointerTilt({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const { size } = useThree();
  // Narrow canvases need the models pulled back to fit.
  const fit = Math.min(1, Math.max(0.62, size.width / size.height / 0.8));
  useFrame((s, dt) => {
    if (!g.current) return;
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, s.pointer.x * 0.22, 3, dt);
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -s.pointer.y * 0.12, 3, dt);
  });
  return (
    <group ref={g} scale={fit}>
      {children}
    </group>
  );
}

export default function ProductStage({ slugs, active }: { slugs: string[]; active: number }) {
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "200px" });
  const [ready, onReady] = usePrecompiled();

  return (
    <div ref={ref} className="h-full w-full">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={inView && ready ? "always" : "never"}
        camera={{ position: [0, 0.4, 6.2], fov: 34 }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
      >
        <color attach="background" args={["#070708"]} />
        <fog attach="fog" args={["#070708", 9, 16]} />
        <StudioLights />
        <PointerTilt>
          {slugs.map((slug, i) => (
            <Slot key={slug} slug={slug} active={i === active} />
          ))}
          <Turntable />
        </PointerTilt>
        <Effects bloom={0.85} vignette={0.6} />
        <Precompile onReady={onReady} />
      </Canvas>
    </div>
  );
}
