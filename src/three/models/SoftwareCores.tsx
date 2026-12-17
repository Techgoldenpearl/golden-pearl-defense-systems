"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getSoftwareNames } from "@/lib/softwareNames";

/**
 * One sealed slab per software product: the name is on the glass, code streams
 * behind it, and nothing else is given away until launch.
 */

const GLYPHS = "0123456789ABCDEF<>/{}[]=+*#";

function codeTexture(seed: number) {
  const el = document.createElement("canvas");
  el.width = 256;
  el.height = 512;
  const g = el.getContext("2d")!;
  g.fillStyle = "#06070a";
  g.fillRect(0, 0, 256, 512);
  let a = seed;
  const rnd = () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
  g.font = '600 15px "Courier New", monospace';
  g.textBaseline = "top";
  for (let col = 0; col < 16; col++) {
    const bright = rnd();
    for (let row = 0; row < 32; row++) {
      if (rnd() < 0.28) continue;
      const hot = rnd() < 0.06;
      g.fillStyle = hot ? "rgba(255,240,200,0.95)" : `rgba(212,164,55,${0.12 + bright * 0.5 * rnd()})`;
      g.fillText(GLYPHS[(rnd() * GLYPHS.length) | 0], col * 16 + 2, row * 16);
    }
  }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function plateTexture(n: number, name: string) {
  const el = document.createElement("canvas");
  el.width = 512;
  el.height = 840;
  const g = el.getContext("2d")!;
  g.clearRect(0, 0, 512, 840);
  // Padlock
  g.strokeStyle = "#f6d98a";
  g.fillStyle = "#f6d98a";
  g.lineWidth = 12;
  g.beginPath();
  g.arc(256, 300, 52, Math.PI, 0);
  g.lineTo(308, 344);
  g.moveTo(204, 300);
  g.lineTo(204, 344);
  g.stroke();
  g.fillRect(176, 340, 160, 120);
  g.fillStyle = "#0a0a0c";
  g.beginPath();
  g.arc(256, 388, 16, 0, Math.PI * 2);
  g.fill();
  g.fillRect(250, 392, 12, 36);

  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#f6d98a";
  g.font = '800 150px "Arial Narrow", Arial, sans-serif';
  g.fillText(`0${n}`, 256, 130);
  // The name, shrunk until it fits the slab.
  g.fillStyle = "#ece8df";
  let size = 58;
  do g.font = `800 ${size}px Arial, sans-serif`;
  while (g.measureText(name.toUpperCase()).width > 430 && --size > 24);
  g.fillText(name.toUpperCase(), 256, 566);
  g.fillStyle = "rgba(236,232,223,0.6)";
  g.font = '600 26px "Courier New", monospace';
  g.fillText("DETAILS AT LAUNCH", 256, 636);
  g.strokeStyle = "rgba(246,217,138,0.7)";
  g.lineWidth = 3;
  g.strokeRect(96, 716, 320, 58);
  g.fillStyle = "#f6d98a";
  g.font = '700 28px "Courier New", monospace';
  g.fillText("COMING SOON", 256, 746);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Spread in a shallow arc that faces the viewer. One slab per software product, named from the admin panel. */
const makeSlabs = (names: string[]) =>
  names.map((name, i, all) => {
    const k = i - (all.length - 1) / 2;
    return { name, x: k * 0.9, rot: k * -0.3, phase: i * 1.6 };
  });
const W = 0.78;
const H = 1.28;

export default function SoftwareCores() {
  const SLABS = useMemo(() => makeSlabs(getSoftwareNames()), []);
  const built = useMemo(() => {
    const code = SLABS.map((_, i) => codeTexture(11 + i * 97));
    const plate = SLABS.map((sl, i) => plateTexture(i + 1, sl.name));
    const edge = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.02, H + 0.02, 0.14));
    return {
      code,
      plate,
      edge,
      glass: new THREE.MeshPhysicalMaterial({ color: "#0b0c10", roughness: 0.08, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
      codeMats: code.map((map) => new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, opacity: 0.9 })),
      plateMats: plate.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false })),
      line: new THREE.LineBasicMaterial({ color: new THREE.Color("#f0c260").multiplyScalar(1.6), toneMapped: false }),
      scan: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a0").multiplyScalar(2.6), transparent: true, opacity: 0.7, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
    };
  }, [SLABS]);
  useEffect(
    () => () => {
      [...built.code, ...built.plate].forEach((t) => t.dispose());
      built.edge.dispose();
      [built.glass, ...built.codeMats, ...built.plateMats, built.line, built.scan].forEach((m) => m.dispose());
    },
    [built],
  );

  const slabs = useRef<(THREE.Group | null)[]>([]);
  const scans = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    built.code.forEach((tex, i) => {
      tex.offset.y += dt * (0.05 + i * 0.018);
    });
    slabs.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = Math.sin(t * 0.8 + SLABS[i].phase) * 0.06;
      g.rotation.y = SLABS[i].rot + Math.sin(t * 0.5 + SLABS[i].phase) * 0.12;
    });
    scans.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.28 + i * 0.12) % 1;
      m.position.y = (k - 0.5) * H;
      built.scan.opacity = 0.55;
      m.scale.x = 0.94;
      m.visible = k > 0.02 && k < 0.98;
    });
  });

  return (
    <group scale={0.92 * Math.min(1, 3.6 / SLABS.length)}>
      {SLABS.map((sl, i) => (
        <group
          key={i}
          position={[sl.x, 0, Math.abs(sl.x) * -0.22]}
          ref={(el) => {
            slabs.current[i] = el;
          }}
        >
          <RoundedBox args={[W, H, 0.12]} radius={0.03} smoothness={4} material={built.glass} />
          <mesh position={[0, 0, 0.0615]} material={built.codeMats[i]}>
            <planeGeometry args={[W - 0.08, H - 0.08]} />
          </mesh>
          <mesh position={[0, 0, 0.066]} material={built.plateMats[i]}>
            <planeGeometry args={[W - 0.08, ((W - 0.08) * 840) / 512]} />
          </mesh>
          <lineSegments geometry={built.edge} material={built.line} />
          <mesh
            ref={(el) => {
              scans.current[i] = el;
            }}
            position={[0, 0, 0.07]}
            material={built.scan}
          >
            <planeGeometry args={[W, 0.012]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
