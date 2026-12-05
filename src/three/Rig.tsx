"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { sceneDrawn } from "@/lib/ready";

/**
 * Builds a scene's shaders before its first frame, without stopping the page.
 *
 * Left alone, three.js compiles each shader the first time it draws with it and waits for the GPU driver to finish,
 * which froze the page for around half a second while the intro was still playing. `compileAsync` hands the same work
 * to the driver's own threads and reports back when it is done. Put <Precompile> last inside a <Canvas> and keep the
 * frame loop off until `ready` is true:
 *
 *   const [ready, onReady] = usePrecompiled();
 *   <Canvas frameloop={inView && ready ? "always" : "never"}> … <Precompile onReady={onReady} /></Canvas>
 *
 * A shader is built for where it draws: straight to the screen it tone-maps and converts to sRGB itself, into the
 * <Effects> buffer it does neither. Scenes that use <Effects> therefore compile against an off-screen target (the
 * default); pass `offscreen={false}` for a scene drawn straight to the canvas. Getting this wrong is harmless but
 * useless: the shaders are simply built a second time on the first frame.
 *
 * `name` is for a scene the intro waits for (see lib/ready): it is reported as drawn once its first frames are out.
 */
export function usePrecompiled() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  return [ready, onReady] as const;
}

export function Precompile({ onReady, offscreen = true, name }: { onReady: () => void; offscreen?: boolean; name?: string }) {
  const frames = useRef(-1); // -1 until the shaders are in
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let live = true;
    let drawnLate: number | undefined;
    const done = () => {
      if (!live) return;
      live = false;
      frames.current = 0;
      onReady();
      // A scene that is off screen draws no frames: do not keep the intro waiting for it.
      if (name) drawnLate = window.setTimeout(() => sceneDrawn(name), 1500);
    };
    // Never leave a scene dark because a driver did not answer.
    const giveUp = window.setTimeout(done, 4000);
    // The programs are created during this call, so the target only has to be in place for its duration.
    const target = offscreen ? new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }) : null;
    const before = gl.getRenderTarget();
    if (target) gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    if (target) gl.setRenderTarget(before);
    compiled.then(done, done);
    return () => {
      live = false;
      window.clearTimeout(giveUp);
      window.clearTimeout(drawnLate);
      target?.dispose();
    };
  }, [gl, scene, camera, onReady, offscreen, name]);
  // The first frame still has work of its own (buffers, the environment map). Two frames on, that is behind us.
  useFrame(() => {
    if (frames.current < 0 || frames.current > 2) return;
    frames.current += 1;
    if (frames.current === 3 && name) sceneDrawn(name);
  });
  return null;
}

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
