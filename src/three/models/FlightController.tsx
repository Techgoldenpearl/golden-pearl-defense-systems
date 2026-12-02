"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Baro, Board, Chip, Chips2T, Crystal, Grommet, Inductor, JstSh, LeadedIc, Led, PM, Pulses, TactSwitch, UsbC, rot2, route, type BoardPainter, type BoardTint, type P2 } from "./pcb";

/* ------------------------------------------------------------------ */
/* Layout (millimetres; x right, z toward the viewer)                  */
/* ------------------------------------------------------------------ */

const W = 37;
const D = 37;
const HOLES = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
].map(([sx, sz]) => ({ x: sx * 15.25, z: sz * 15.25, r: 2.1 }));

const MCU = { rot: Math.PI / 4, body: 7, pins: 12, pitch: 0.5 };

const JST = [
  { x: 0, z: 16.1, rot: 0, pins: 8 }, // ESC
  { x: -16.1, z: 0, rot: -Math.PI / 2, pins: 6 }, // GPS + compass
  { x: -5.5, z: -16.1, rot: Math.PI, pins: 4 }, // receiver
  { x: 5, z: -16.1, rot: Math.PI, pins: 6 }, // video link
];

const EDGE_PADS: { x: number; z: number; label?: string }[] = [
  { x: -17.2, z: -10.5, label: "5V" },
  { x: -17.2, z: -8.5, label: "G" },
  { x: -17.2, z: -6.5, label: "T1" },
  { x: -17.2, z: 6.5, label: "R1" },
  { x: -17.2, z: 8.5, label: "T2" },
  { x: -17.2, z: 10.5, label: "R2" },
  { x: 17.2, z: -10.5 },
  { x: 17.2, z: -8.5 },
  { x: 17.2, z: -6.5 },
  { x: 17.2, z: 6.5, label: "LED" },
  { x: 17.2, z: 8.5, label: "BZ" },
  { x: 17.2, z: 10.5, label: "G" },
];

const CAPS: [number, number, number?][] = [
  [4.6, 5.4, 0.785],
  [-4.8, 5.2, -0.785],
  [4.3, -5.2, -0.785],
  [-4.9, -5.0, 0.785],
  [-11.2, -7.4, Math.PI / 2],
  [-11.2, -9.2, Math.PI / 2],
  [-8.2, -11.2],
  [-6.0, -11.4],
  [5.0, -12.6],
  [0.6, -13.0],
  [-0.9, 11.8],
  [2.4, 13.2],
  [-11.8, 8.6, Math.PI / 2],
  [-9.2, 11.0],
  [-9.3, -1.4],
  [10.6, -2.6, Math.PI / 2],
  [10.6, 0, Math.PI / 2],
  [10.6, 2.6, Math.PI / 2],
  [13.6, -5.8],
  [8.6, -13.0],
];

const RESISTORS: [number, number, number?][] = [
  [10.85, 6.0],
  [10.85, 7.6],
  [10.85, 9.2],
  [2.8, -12.9],
  [-4.3, 12.4],
  [-12.0, -2.8, Math.PI / 2],
];

const LEDS = [
  { x: 12.6, z: 6.0 },
  { x: 12.6, z: 7.6 },
  { x: 12.6, z: 9.2 },
];

const IMUS: P2[] = [
  [-8.2, -8.2],
  [8.4, 8.6],
];

/** The Niyantrak range shares one layout; each board differs in its processor, sensors and finish. */
type Variant = { silk: string; rev: string; mcu: string[]; imus: P2[]; tint?: BoardTint; shield?: boolean };
const VARIANTS = {
  f405: { silk: "NIYANTRAK F405", rev: "V1.0", mcu: ["GP32F405", "168MHZ", "2646 A1"], imus: [IMUS[0]], tint: { mask: "#06142e", pour: "#0a1d40", trace: "#0f2650" } },
  h7: { silk: "NIYANTRAK H7", rev: "V1.2", mcu: ["GP32H7", "480MHZ", "2646 A1"], imus: IMUS },
  x: { silk: "NIYANTRAK X", rev: "V1.0", mcu: ["NIYANTRAK", "X", "2646 A1"], imus: IMUS, tint: { mask: "#260608", pour: "#330a0d", trace: "#3f0e12" }, shield: true },
} satisfies Record<string, Variant>;

/** Fan the processor's pins out to the nearest connector pins and parts, the way a router would. */
function buildTraces(): P2[][] {
  const targets: P2[] = [];
  JST.forEach((j) => {
    for (let i = 0; i < j.pins; i++) {
      const [dx, dz] = rot2(i - (j.pins - 1) / 2, -3.1, j.rot);
      targets.push([j.x + dx, j.z + dz]);
    }
  });
  EDGE_PADS.forEach((e) => targets.push([e.x - Math.sign(e.x) * 1.1, e.z]));
  const around = (x: number, z: number, r: number, n: number) => {
    for (let k = 0; k < n; k++) targets.push([x + Math.cos((k / n) * Math.PI * 2 + 0.4) * r, z + Math.sin((k / n) * Math.PI * 2 + 0.4) * r]);
  };
  around(-8.2, -8.2, 1.9, 4);
  around(8.4, 8.6, 1.9, 4);
  around(-9.3, 3.2, 3.3, 6);
  around(8.6, -8.4, 3.6, 8);
  around(2.2, -10.4, 1.9, 3);
  around(-9.2, 8.6, 1.6, 2);
  around(-4.3, 9.9, 1.9, 2);
  targets.push([11.6, 6], [11.6, 7.6], [11.6, 9.2], [11.9, -9], [11.9, -1.5], [11.9, -0.5], [11.9, 0.5], [11.9, 1.5]);

  const used = new Set<number>();
  const out: P2[][] = [];
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < MCU.pins; i++) {
      const a = (s * Math.PI) / 2 + MCU.rot;
      const tip = rot2((i - (MCU.pins - 1) / 2) * MCU.pitch, 5.2, a);
      const dir = rot2(0, 1, a);
      const len = 0.6 + 0.3 * Math.min(i, MCU.pins - 1 - i);
      const p1: P2 = [tip[0] + dir[0] * len, tip[1] + dir[1] * len];
      let best = -1;
      let bestDist = Infinity;
      targets.forEach((t, k) => {
        if (used.has(k)) return;
        const vx = t[0] - p1[0];
        const vz = t[1] - p1[1];
        if (vx * dir[0] + vz * dir[1] < 0.5) return;
        const dd = Math.hypot(vx, vz);
        if (dd < bestDist) {
          bestDist = dd;
          best = k;
        }
      });
      if (best < 0) continue;
      used.add(best);
      out.push([tip, ...route(p1, targets[best])]);
    }
  }
  return out;
}

const TRACES = buildTraces();
// A handful of the longer nets carry animated pulses.
const LIVE = TRACES.filter((t) => t.length > 2)
  .map((t) => ({ t, len: t.slice(1).reduce((acc, p, i) => acc + Math.hypot(p[0] - t[i][0], p[1] - t[i][1]), 0) }))
  .sort((a, b) => b.len - a.len)
  .filter((_, i) => i % 3 === 0)
  .slice(0, 10)
  .map((x) => x.t);

function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const paintFor = (v: Variant) => (p: BoardPainter) => {
  // Copper
  p.pour([
    [-12, -13.5],
    [-1, -13.5],
    [-1, -8],
    [-6, -6],
    [-12, -6],
  ]);
  p.pour([
    [0, 8],
    [6, 8],
    [6, 13.4],
    [0, 13.4],
  ]);
  TRACES.forEach((t) => p.trace(t, 0.2));
  p.trace(
    [
      [-2.2, -10.6],
      [2.2, -10.4],
      [5.4, -10.4],
    ],
    0.7,
  );
  p.trace(
    [
      [2.4, 10.4],
      [2.4, 14],
    ],
    0.7,
  );

  // Stitching vias
  const rnd = seeded(7);
  for (let i = 0; i < 90; i++) {
    const x = (rnd() - 0.5) * (W - 3);
    const z = (rnd() - 0.5) * (D - 3);
    if (HOLES.some((h) => Math.hypot(x - h.x, z - h.z) < 4.2)) continue;
    p.via(x, z, 0.27);
  }

  // Mounting hole lands
  HOLES.forEach((h) => p.disc(h.x, h.z, 3.6));

  // Processor
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2 + MCU.rot;
    for (let i = 0; i < MCU.pins; i++) {
      const [x, z] = rot2((i - (MCU.pins - 1) / 2) * MCU.pitch, 4.6, a);
      p.pad(x, z, 0.28, 1.2, { finish: "tin", rot: a, r: 0.08 });
    }
  }
  p.silkDot(...rot2(-4.6, 4.6, MCU.rot), 0.28);

  // Connectors
  JST.forEach((j) => {
    const w = j.pins + 2;
    for (let i = 0; i < j.pins; i++) {
      const [dx, dz] = rot2(i - (j.pins - 1) / 2, -2.6, j.rot);
      p.pad(j.x + dx, j.z + dz, 0.55, 1.3, { finish: "tin", rot: j.rot });
    }
    for (const k of [-1, 1]) {
      const [dx, dz] = rot2(k * (w / 2 + 0.25), 0.9, j.rot);
      p.pad(j.x + dx, j.z + dz, 1.1, 2.0, { finish: "tin", rot: j.rot });
    }
    p.silkRect(j.x, j.z, w + 0.5, 4.7, j.rot);
  });

  // USB footprint
  p.pad(13.2, 0, 1.2, 6.4, { finish: "tin" });
  p.pad(16, -4.9, 2.4, 0.9, { finish: "tin" });
  p.pad(16, 4.9, 2.4, 0.9, { finish: "tin" });

  // Edge pads
  EDGE_PADS.forEach((e) => {
    p.pad(e.x, e.z, 1.8, 1.4, { r: 0.35 });
    if (e.label) p.silkText(e.label, e.x - Math.sign(e.x) * 1.25, e.z, 0.72, { align: e.x < 0 ? "left" : "right" });
  });

  // Passives
  const twoPads = (x: number, z: number, r: number, off: number, pw: number, ph: number) => {
    for (const s of [-1, 1]) {
      const [dx, dz] = rot2(s * off, 0, r);
      p.pad(x + dx, z + dz, pw, ph, { finish: "tin", rot: r });
    }
  };
  CAPS.forEach(([x, z, r = 0]) => twoPads(x, z, r, 0.75, 0.75, 1.0));
  RESISTORS.forEach(([x, z, r = 0]) => twoPads(x, z, r, 0.5, 0.5, 0.65));
  LEDS.forEach((l) => twoPads(l.x, l.z, 0, 0.75, 0.6, 0.95));

  // ICs
  v.imus.forEach(([x, z]) => {
    p.pad(x, z, 3.5, 3.5, { finish: "tin", r: 0.2 });
    p.silkDot(x - 2.1, z + 2.1, 0.18);
  });
  p.pad(2.2, -10.4, 3.5, 3.5, { finish: "tin", r: 0.2 });
  const leadRow = (x: number, z: number, n: number, pitch: number, off: number) => {
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) p.pad(x + (i - (n - 1) / 2) * pitch, z + s * off, Math.min(0.6, pitch * 0.6), 1.2, { finish: "tin", r: 0.06 });
  };
  leadRow(-9.3, 3.2, 4, 1.27, 2.7);
  leadRow(8.6, -8.4, 10, 0.65, 2.95);
  p.silkDot(-12.2, 5.4, 0.18);
  p.silkDot(5.0, -5.6, 0.18);

  // Regulators, clock, sensors
  for (const [x, z] of [
    [-2.2, -10.6],
    [2.4, 10.4],
  ] as P2[]) {
    p.pad(x - 1.9, z, 1.3, 3.2, { finish: "tin" });
    p.pad(x + 1.9, z, 1.3, 3.2, { finish: "tin" });
    p.silkRect(x, z, 4.8, 4.6);
  }
  p.pad(-4.3, 9.9, 3.6, 2.9, { finish: "tin", r: 0.2 });
  p.pad(-9.2, 8.6, 2.9, 2.4, { finish: "tin", r: 0.2 });
  p.pad(13.6, -9, 3.6, 4.6, { finish: "tin", r: 0.2 });
  p.silkText("BOOT", 13.6, -11.9, 0.62);

  // Identity
  p.silkText(v.silk, -11, -4.7, 0.7);
  p.silkText("GOLDEN PEARL", 8.6, 12.6, 0.82);
  p.silkText(v.rev, -11.3, 12.6, 0.62);
  p.silkText("ESC", 0, 12.95, 0.6);
  p.silkText("GPS", -12.9, 0, 0.6, { rot: Math.PI / 2 });
  p.silkText("RX", -5.5, -13.1, 0.6);
  p.silkText("VTX", 9.8, -13.9, 0.6);
  // Forward arrow
  p.silkLine(
    [
      [-12.6, -13],
      [-11.8, -14.2],
      [-11, -13],
    ],
    0.16,
  );
};
// One painter per board, so each keeps a stable identity.
const PAINT = { f405: paintFor(VARIANTS.f405), h7: paintFor(VARIANTS.h7), x: paintFor(VARIANTS.x) };

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

/** Expanding ring above an inertial sensor, one per sample burst. */
function SenseRing({ x, z, phase }: { x: number; z: number; phase: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc94a").multiplyScalar(2.2), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    [],
  );
  useFrame((s) => {
    const k = (s.clock.elapsedTime * 0.7 + phase) % 1;
    if (ref.current) ref.current.scale.setScalar(1 + k * 1.6);
    mat.opacity = (1 - k) * (1 - k) * 0.8;
  });
  return (
    <mesh ref={ref} position={[x, 1.1, z]} rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <ringGeometry args={[1.9, 2.02, 4, 1, Math.PI / 4]} />
    </mesh>
  );
}

const heartbeat = (t: number) => {
  const p = t % 1.4;
  return p < 0.09 || (p > 0.22 && p < 0.31) ? 1 : 0;
};
const breathing = (t: number) => 0.5 + 0.5 * Math.sin(t * 2.2);
const steady = () => 0.75;

/** Autopilot board, modelled part by part, with live status LEDs and signals moving on its nets. */
function FlightControllerBoard({ kind }: { kind: keyof typeof VARIANTS }) {
  const v: Variant = VARIANTS[kind];
  return (
    <group scale={0.056} rotation={[0, 0.35, 0]}>
      <Board w={W} d={D} r={4.6} holes={HOLES} paint={PAINT[kind]} tint={v.tint}>
        {HOLES.map((h) => (
          <Grommet key={`${h.x}${h.z}`} x={h.x} z={h.z} />
        ))}

        <LeadedIc x={0} z={0} rot={MCU.rot} w={MCU.body} d={MCU.body} h={1.4} pins={MCU.pins} pitch={MCU.pitch} sides={[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]} lines={v.mcu} />

        {v.imus.map(([x, z], i) => (
          <group key={i}>
            <Chip x={x} z={z} w={3} d={3} h={0.9} lines={["GP6", i ? "IMU-B" : "IMU-A"]} />
            <SenseRing x={x} z={z} phase={i * 0.5} />
          </group>
        ))}
        <Chip x={2.2} z={-10.4} w={3} d={3} h={0.85} lines={["GPB", "5V3A"]} />
        <LeadedIc x={-9.3} z={3.2} w={4.9} d={3.9} h={1.4} pins={4} pitch={1.27} lines={["GP25Q", "128M"]} />
        <LeadedIc x={8.6} z={-8.4} w={6.5} d={4.4} h={1.0} pins={10} pitch={0.65} lines={["GP7456", "OSD"]} />
        {/* The X board carries a screening can over its second sensor */}
        {v.shield && (
          <group position={[8.4, 0, 8.6]}>
            <mesh position={[0, 1.15, 0]} material={PM.stripe}>
              <boxGeometry args={[6.4, 2.1, 6.4]} />
            </mesh>
            <mesh position={[0, 2.22, 0]} material={PM.enig}>
              <boxGeometry args={[5.6, 0.06, 5.6]} />
            </mesh>
          </group>
        )}

        <Inductor x={-2.2} z={-10.6} mark="4R7" />
        <Inductor x={2.4} z={10.4} mark="100" />
        <Crystal x={-4.3} z={9.9} />
        <Baro x={-9.2} z={8.6} />
        <TactSwitch x={13.6} z={-9} />

        <Chips2T items={CAPS} />
        <Chips2T items={RESISTORS} size={[1.0, 0.5, 0.35]} body={PM.resistor} />

        <Led {...LEDS[0]} color="#3aa0ff" level={heartbeat} />
        <Led {...LEDS[1]} color="#3be06c" level={steady} />
        <Led {...LEDS[2]} color="#ffb02e" level={breathing} />

        {JST.map((j) => (
          <JstSh key={`${j.x}${j.z}`} {...j} />
        ))}
        <UsbC x={15.9} z={0} rot={Math.PI / 2} />

        <Pulses paths={LIVE} speed={16} size={[0.8, 0.06, 0.2]} y={0.07} rest={9} />
      </Board>
    </group>
  );
}

/** Niyantrak H7: the board shown across the site. */
export default function FlightController() {
  return <FlightControllerBoard kind="h7" />;
}
export function FlightControllerF405() {
  return <FlightControllerBoard kind="f405" />;
}
export function FlightControllerX() {
  return <FlightControllerBoard kind="x" />;
}
