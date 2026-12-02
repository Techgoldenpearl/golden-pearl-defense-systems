"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Board, Chip, Chips2T, Grommet, Inductor, Led, PM, Pulses, type BoardPainter, type P2 } from "./pcb";

/**
 * Power distribution board. Battery power comes in through the XT60 at the
 * back, spreads through heavy copper to four speed-controller outputs, and two
 * regulators make clean 5 V and 12 V for the avionics.
 * Millimetres; x right, z toward the viewer.
 */

const W = 38;
const D = 38;
const QUADS: P2[] = [
  [1, -1],
  [1, 1],
  [-1, -1],
  [-1, 1],
];
const HOLES = QUADS.map(([sx, sz]) => ({ x: sx * 15.25, z: sz * 15.25, r: 2.1 }));
/** Each output is a positive and a negative pad. */
const OUT = QUADS.flatMap(([sx, sz]) => [
  { x: sx * 16.4, z: sz * 3.4, pos: true },
  { x: sx * 16.4, z: sz * 8.4, pos: false },
]);
const BULK: [number, number, number][] = [
  [-10, -12.6, Math.PI / 2],
  [10, -12.6, Math.PI / 2],
];
const CAPS: [number, number, number?][] = [
  [-8.6, 5.4, Math.PI / 2],
  [-1.6, 6.2, Math.PI / 2],
  [8.6, 5.4, Math.PI / 2],
  [1.6, 6.2, Math.PI / 2],
  [-5, 12.2],
  [5, 12.2],
  [0, -1.4],
];
const HEADER = ["5V", "G", "12V", "G", "CUR", "VBAT"];

/** Battery to each output: the paths that current visibly takes. */
const POWER: P2[][] = QUADS.map(([sx, sz]) => [
  [sx * 3.6, -11],
  [sx * 11.2, -7.5],
  [sx * 11.2, sz * 3.4],
  [sx * 14.2, sz * 3.4],
]);

function paint(p: BoardPainter) {
  // Exposed heavy-copper power planes down each side
  for (const s of [1, -1]) {
    p.pad(s * 11.2, 0, 3.6, 22, { r: 0.8 });
    for (let k = -4; k <= 4; k++) p.via(s * 11.2, k * 2.3, 0.34);
  }
  POWER.forEach((path) => p.trace(path, 1.2));
  p.trace(
    [
      [-5, 2.5],
      [-5, 13.6],
    ],
    0.5,
  );
  p.trace(
    [
      [5, 2.5],
      [5, 13.6],
    ],
    0.5,
  );
  for (let i = 0; i < 6; i++) p.trace([[(i - 2.5) * 2.54, 14.6], [(i - 2.5) * 2.54 * 0.6, 10.5]], 0.25);

  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 60; i++) {
    const x = (rnd() - 0.5) * (W - 4);
    const z = (rnd() - 0.5) * (D - 4);
    if (HOLES.some((h) => Math.hypot(x - h.x, z - h.z) < 4.2)) continue;
    p.via(x, z, 0.28);
  }
  HOLES.forEach((h) => p.disc(h.x, h.z, 3.6));

  // Outputs
  OUT.forEach((o) => {
    p.pad(o.x, o.z, 4.6, 3.4, { finish: "tin", r: 0.6 });
    p.silkText(o.pos ? "+" : "–", o.x - Math.sign(o.x) * 3.5, o.z, 1.5);
  });
  // Battery input
  p.pad(-3.6, -14.5, 5.2, 5.2, { finish: "tin", r: 0.8 });
  p.pad(3.6, -14.5, 5.2, 5.2, { finish: "tin", r: 0.8 });
  p.silkText("BAT  3-8S", 0, -9.1, 0.8);

  // Sense and regulators
  p.pad(-2.7, -5.6, 1.6, 3.6, { finish: "tin" });
  p.pad(2.7, -5.6, 1.6, 3.6, { finish: "tin" });
  for (const x of [-5, 5]) {
    p.pad(x - 1.9, 2.2, 1.3, 3.2, { finish: "tin" });
    p.pad(x + 1.9, 2.2, 1.3, 3.2, { finish: "tin" });
    p.pad(x, 8.4, 3.5, 3.5, { finish: "tin", r: 0.2 });
    p.silkRect(x, 2.2, 4.8, 4.6);
  }
  p.silkText("5V", -5, -1.2, 0.8);
  p.silkText("12V", 5, -1.2, 0.8);
  BULK.forEach(([x, z]) => {
    p.pad(x, z - 1.3, 1.9, 1.0, { finish: "tin" });
    p.pad(x, z + 1.3, 1.9, 1.0, { finish: "tin" });
  });
  CAPS.forEach(([x, z, r = 0]) => {
    const dx = Math.cos(r) * 0.75;
    const dz = -Math.sin(r) * 0.75;
    p.pad(x + dx, z + dz, 0.75, 1.0, { finish: "tin", rot: r });
    p.pad(x - dx, z - dz, 0.75, 1.0, { finish: "tin", rot: r });
  });

  // Header
  HEADER.forEach((label, i) => {
    const x = (i - 2.5) * 2.54;
    p.disc(x, 16, 0.95);
    p.silkText(label, x, 13.7, 0.52);
  });

  p.silkText("GOLDEN PEARL", 0, -2.9, 0.78);
  p.silkText("GP-PDB 200A", 0, 10.2, 0.62);
}

export default function Pdb() {
  const mats = useMemo(
    () => ({
      xt: new THREE.MeshStandardMaterial({ color: "#e0aa08", roughness: 0.5 }),
      header: new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.6 }),
    }),
    [],
  );
  const solder = useMemo(() => new THREE.SphereGeometry(1.9, 18, 12), []);

  return (
    <group scale={0.052} rotation={[0, 0.3, 0]}>
      <Board w={W} d={D} r={4.6} holes={HOLES} paint={paint}>
        {HOLES.map((h) => (
          <Grommet key={`${h.x}${h.z}`} x={h.x} z={h.z} />
        ))}

        {/* XT60 battery connector, board-mounted */}
        <group position={[0, 0, -14.5]}>
          <mesh position={[0, 4.6, 0]} material={mats.xt}>
            <boxGeometry args={[15.8, 9.2, 8.1]} />
          </mesh>
          {[-3.6, 3.6].map((x) => (
            <group key={x}>
              <mesh position={[x, 9.25, 0]} rotation={[-Math.PI / 2, 0, 0]} material={PM.cavity}>
                <circleGeometry args={[2.7, 24]} />
              </mesh>
              <mesh position={[x, 7.6, 0]} material={PM.enig}>
                <cylinderGeometry args={[2.3, 2.3, 3.4, 24, 1, true]} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Pre-tinned output pads */}
        {OUT.map((o, i) => (
          <mesh key={i} geometry={solder} position={[o.x, 0.15, o.z]} scale={[1.12, 0.3, 0.84]} material={PM.tin} />
        ))}

        {/* Current-sense shunt and amplifier */}
        <Chip x={0} z={-5.6} w={4.2} d={3.2} h={0.62} lines={["R0002"]} />
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 2.65, 0.35, -5.6]} material={PM.tin}>
            <boxGeometry args={[1.1, 0.66, 3.25]} />
          </mesh>
        ))}

        {/* 5 V and 12 V regulators */}
        <Inductor x={-5} z={2.2} mark="4R7" />
        <Inductor x={5} z={2.2} mark="100" />
        <Chip x={-5} z={8.4} w={3} d={3} h={0.85} lines={["GPB", "5V3A"]} />
        <Chip x={5} z={8.4} w={3} d={3} h={0.85} lines={["GPB", "12V3A"]} />

        <Chips2T items={BULK} size={[3.2, 1.6, 1.6]} />
        <Chips2T items={CAPS} />

        <Led x={-9.6} z={12.4} color="#3be06c" level={() => 0.8} />
        <Led x={9.6} z={12.4} color="#ffb02e" level={() => 0.8} />
        <Led x={0} z={3.4} color="#ff3a2a" level={(t) => 0.55 + 0.45 * Math.sin(t * 3)} />

        {/* Output pin header */}
        <mesh position={[0, 1.25, 16]} material={mats.header}>
          <boxGeometry args={[15.6, 2.5, 2.5]} />
        </mesh>
        {HEADER.map((_, i) => (
          <mesh key={i} position={[(i - 2.5) * 2.54, 4.4, 16]} material={PM.enig}>
            <boxGeometry args={[0.64, 6.2, 0.64]} />
          </mesh>
        ))}

        <Pulses paths={POWER} speed={24} size={[1.9, 0.1, 0.7]} y={0.09} rest={3} color="#ffb347" />
      </Board>
    </group>
  );
}
