"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useInView } from "@/lib/useInView";
import { Precompile, usePrecompiled } from "./Rig";

/**
 * Lightweight animated backdrop for inner-page headers: a slow radar field
 * with drifting motes. No models and no post-processing, so it costs little.
 */

function Field() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#d4a437") } },
        vertexShader: /* glsl */ `
          varying vec2 vP;
          void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor; varying vec2 vP;
          float gridLine(float v, float w){
            float f = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-5);
            return 1.0 - min(f / w, 1.0);
          }
          void main(){
            float r = length(vP);
            float a = atan(vP.y, vP.x);
            float rings  = gridLine(r / 2.5, 1.1);
            float spokes = gridLine(a / (3.14159265 / 8.0), 1.1) * smoothstep(1.0, 3.0, r);
            float grid   = max(gridLine(vP.x, 0.9), gridLine(vP.y, 0.9)) * 0.2;
            float sw     = fract((a - uTime * 0.35) / 6.2831853);
            float sweep  = pow(max(sw, 0.0), 8.0) * (1.0 - smoothstep(0.97, 1.0, sw));
            float pulse  = (1.0 - smoothstep(0.0, 0.5, abs(r - mod(uTime * 2.4, 30.0)))) * 0.35;
            float fade   = 1.0 - smoothstep(4.0, 30.0, r);
            float alpha  = ((rings * 0.5 + spokes * 0.22 + grid * 0.6) * (1.0 + sweep * 1.8) + pulse) * fade;
            gl_FragColor = vec4(uColor * (1.0 + sweep * 1.4 + pulse), alpha * 0.7);
          }
        `,
      }),
    [],
  );
  const dust = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = 500;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = (Math.random() - 0.5) * 50;
      p[i * 3 + 1] = Math.random() * 14 + 0.2;
      p[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    mat.uniforms.uTime.value = t;
    if (dust.current) dust.current.rotation.y = t * 0.014;
    // Slow orbit with a little pointer parallax
    const a = t * 0.03 + s.pointer.x * 0.12 + 0.6;
    s.camera.position.set(Math.sin(a) * 15, 4.2 - s.pointer.y * 0.5, Math.cos(a) * 15);
    s.camera.lookAt(-4, 1.6, 0);
  });

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
        <planeGeometry args={[70, 70]} />
      </mesh>
      <points ref={dust} geometry={geo}>
        <pointsMaterial color="#f6d98a" size={0.055} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
      </points>
    </>
  );
}

export default function BackdropScene() {
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "100px" });
  const [ready, onReady] = usePrecompiled();
  return (
    <div ref={ref} className="h-full w-full">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={inView && ready ? "always" : "never"}
        camera={{ position: [0, 4.2, 15], fov: 42, near: 0.1, far: 120 }}
        gl={{ antialias: true, powerPreference: "low-power" }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
      >
        <color attach="background" args={["#070708"]} />
        <fog attach="fog" args={["#070708", 16, 44]} />
        <Field />
        <Precompile onReady={onReady} offscreen={false} name="backdrop" />
      </Canvas>
    </div>
  );
}
