"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/** Studio lighting built from procedural light panels: no HDR download needed. */
export function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <directionalLight position={[4, 6, 5]} intensity={2.3} color="#fff1d6" />
      <directionalLight position={[-6, 2, -4]} intensity={2.4} color="#e0ae45" />
      <directionalLight position={[0, 1, 6]} intensity={0.6} color="#cfd6ea" />
      <pointLight position={[0, -3, 3]} intensity={8} color="#6f7fa8" distance={12} />
      <Environment resolution={256} frames={1} environmentIntensity={1.1}>
        <color attach="background" args={["#050506"]} />
        <Lightformer form="rect" intensity={3} color="#fff3dc" position={[0, 6, 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={3.5} color="#e8b84a" position={[-7, 1, 2]} rotation={[0, Math.PI / 2, 0]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#9fb4e0" position={[7, 2, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 2, 1]} />
        <Lightformer form="ring" intensity={4} color="#ffd88a" position={[0, 1, 8]} scale={3} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, -5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
      </Environment>
    </>
  );
}

export function Effects({ bloom = 0.9, vignette = 0.75 }: { bloom?: number; vignette?: number }) {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur intensity={bloom} luminanceThreshold={1.35} luminanceSmoothing={0.2} radius={0.8} />
      <Vignette eskil={false} offset={0.2} darkness={vignette} />
      {/* Compresses highlights so lit metal keeps its colour instead of clipping to white. */}
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}
