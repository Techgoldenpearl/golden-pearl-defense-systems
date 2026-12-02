"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Board, Chip, Chips2T, Grommet, JstSh, Led, PM, Pulses, Wire, route, type BoardPainter, type P2 } from "./pcb";

/* ------------------------------------------------------------------ */
/* Layout (millimetres; x right, z toward the viewer)                  */
/* ------------------------------------------------------------------ */

const W = 48;
const D = 46;
const QUADS: P2[] = [
  [1, -1], // M1 rear right
  [1, 1], // M2 front right
  [-1, -1], // M3 rear left
  [-1, 1], // M4 front left
];
const HOLES = QUADS.map(([sx, sz]) => ({ x: sx * 15.25, z: sz * 15.25, r: 2.1 }));

/** Six MOSFETs (three half-bridges) per motor channel. */
const FETS = QUADS.flatMap(([sx, sz], q) =>
  Array.from({ length: 6 }, (_, i) => ({
    x: sx * (5.3 + (i % 3) * 4.2),
    z: sz * (3.9 + Math.floor(i / 3) * 4.6),
    step: (i + q * 2) % 6,
  })),
);
const MOTOR_PADS = QUADS.flatMap(([sx, sz]) => [0, 1, 2].map((k) => ({ x: sx * 21, z: sz * (2.6 + k * 4.2) })));
const BAT = { pos: [8.5, -19.5] as P2, neg: [-8.5, -19.5] as P2 };
const BULK: [number, number, number][] = [-9.4, -7.4, -5.4, 5.4, 7.4, 9.4].map((x) => [x, -14.5, Math.PI / 2]);
const SMALL_CAPS: [number, number, number?][] = [
  [0, 2.9],
  [0, -2.9],
  [0, 8.6],
  [-12, 20.1],
  [-9.6, 20.1],
];

/** Where current visibly flows: battery pad, through a channel's bridge, out to its motor pads. */
const POWER_PATHS: P2[][] = QUADS.map(([sx, sz]) =>
  sz < 0
    ? [
        [sx * 8.5, -17],
        [sx * 9.5, -12],
        [sx * 9.5, -6.2],
        [sx * 18.8, -6.8],
      ]
    : [
        [sx * 8.5, -17],
        [sx * 3.2, -12],
        [sx * 3.2, 2.5],
        [sx * 9.5, 6.2],
        [sx * 18.8, 6.8],
      ],
);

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

function paint(p: BoardPainter) {
  // Power planes: battery positive on the right, return on the left.
  for (const s of [1, -1]) {
    p.pour([
      [s * 4.2, -22.4],
      [s * 12.6, -22.4],
      [s * 17, -11.8],
      [s * 17, 11.6],
      [s * 3.5, 11.6],
      [s * 3.5, -12],
    ]);
  }

  // Control signals: FC connector to the controller, controller to drivers, drivers to gates.
  for (let i = 0; i < 8; i++) {
    const x = i - 3.5;
    p.trace(
      [
        [x, 17.6],
        [x, 12],
        [x * 0.5, 10.2],
        [x * 0.5, 2.4],
      ],
      0.2,
    );
  }
  FETS.forEach((f) => p.trace(route([Math.sign(f.x) * 1.6, Math.sign(f.z) * 5.6], [f.x - Math.sign(f.x) * 1.9, f.z]), 0.22));
  POWER_PATHS.forEach((path) => p.trace(path, 0.9));

  const rnd = seeded(11);
  for (let i = 0; i < 110; i++) {
    const x = (rnd() - 0.5) * (W - 3);
    const z = (rnd() - 0.5) * (D - 3);
    if (HOLES.some((h) => Math.hypot(x - h.x, z - h.z) < 4.2)) continue;
    p.via(x, z, 0.3);
  }

  HOLES.forEach((h) => p.disc(h.x, h.z, 3.6));

  // Power stage footprints
  FETS.forEach((f) => p.pad(f.x, f.z, 3.9, 3.6, { finish: "tin", r: 0.2 }));
  MOTOR_PADS.forEach((m) => p.pad(m.x, m.z, 4.6, 3.5, { finish: "tin", r: 0.6 }));
  QUADS.forEach(([sx, sz], q) => p.silkText(`M${q + 1}`, sx * 17.5, sz * 6.8, 1.25, { rot: sx > 0 ? -Math.PI / 2 : Math.PI / 2 }));

  // Battery input
  p.pad(BAT.pos[0], BAT.pos[1], 7.2, 5.6, { finish: "tin", r: 0.9 });
  p.pad(BAT.neg[0], BAT.neg[1], 7.2, 5.6, { finish: "tin", r: 0.9 });
  p.disc(2.5, -20.5, 1.0, "tin");
  p.disc(-2.5, -20.5, 1.0, "tin");
  p.silkText("+", 14, -20.6, 2.0);
  p.silkText("GND", -14.6, -20.9, 1.0);
  p.silkText("3-8S", 0, -17.4, 0.8);

  // Shunt and bulk capacitors
  p.pad(-2.7, -13.6, 1.6, 3.6, { finish: "tin" });
  p.pad(2.7, -13.6, 1.6, 3.6, { finish: "tin" });
  BULK.forEach(([x, z]) => {
    p.pad(x, z - 1.3, 1.9, 1.0, { finish: "tin" });
    p.pad(x, z + 1.3, 1.9, 1.0, { finish: "tin" });
  });

  // Logic
  p.pad(0, 0, 4.5, 4.5, { finish: "tin", r: 0.2 });
  p.pad(0, 5.6, 3.5, 3.5, { finish: "tin", r: 0.2 });
  p.pad(0, -5.6, 3.5, 3.5, { finish: "tin", r: 0.2 });
  p.pad(0, -9.6, 3.3, 2.1, { finish: "tin", r: 0.2 });
  SMALL_CAPS.forEach(([x, z]) => {
    p.pad(x - 0.75, z, 0.75, 1.0, { finish: "tin" });
    p.pad(x + 0.75, z, 0.75, 1.0, { finish: "tin" });
  });

  // FC connector
  for (let i = 0; i < 8; i++) p.pad(i - 3.5, 17.8, 0.55, 1.3, { finish: "tin" });
  for (const k of [-1, 1]) p.pad(k * 5.25, 21.3, 1.1, 2.0, { finish: "tin" });
  p.silkRect(0, 20.4, 10.5, 4.7);

  // Identity
  p.silkText("GOLDEN PEARL", 0, 13.5, 1.5);
  p.silkText("GP-ESC  65A  4IN1", 0, 15.75, 0.85);
  p.silkLine(
    [
      [-11, 12.1],
      [11, 12.1],
    ],
    0.14,
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

function Heatsink() {
  const fins = useMemo(() => Array.from({ length: 15 }, (_, i) => -15.9 + i * 2.271), []);
  return (
    <>
      <mesh material={PM.anod}>
        <boxGeometry args={[33, 1.5, 22]} />
      </mesh>
      {fins.map((x) => (
        <mesh key={x} position={[x, 3.75, 0]} material={PM.anod}>
          <boxGeometry args={[0.8, 6, 22]} />
        </mesh>
      ))}
      {/* Thermal interface pads that press onto the MOSFET rows */}
      {[-9.5, 9.5].map((x) => (
        <mesh key={x} position={[x, -1.0, 0]} material={PM.thermal}>
          <boxGeometry args={[12.4, 0.5, 21.4]} />
        </mesh>
      ))}
    </>
  );
}

/** Low-ESR bulk capacitor on flying leads, lying behind the board between the battery wires. */
function BulkCapacitor() {
  const legs = useMemo(
    () =>
      [1, -1].map(
        (s) =>
          [
            [s * 2.5, 5.2, -26],
            [s * 2.5, 5.0, -24.2],
            [s * 2.5, 2.4, -21.5],
            [s * 2.5, 0.3, -20.5],
          ] as [number, number, number][],
      ),
    [],
  );
  return (
    <group>
      <group position={[0, 5.2, -35]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={PM.sleeve}>
          <cylinderGeometry args={[5, 5, 18, 40]} />
        </mesh>
        {/* Polarity stripe along the sleeve */}
        <mesh material={PM.stripe}>
          <cylinderGeometry args={[5.04, 5.04, 16.5, 12, 1, true, Math.PI - 0.2, 0.4]} />
        </mesh>
        {/* Crimp groove near the lead end */}
        <mesh position={[0, 7.2, 0]} material={PM.rubber}>
          <cylinderGeometry args={[5.03, 5.03, 0.5, 40, 1, true]} />
        </mesh>
      </group>
      <mesh position={[0, 5.2, -25.98]} material={PM.rubber}>
        <circleGeometry args={[4.6, 32]} />
      </mesh>
      <group position={[0, 5.2, -44.02]} rotation={[0, Math.PI, 0]}>
        <mesh material={PM.can}>
          <circleGeometry args={[4.7, 32]} />
        </mesh>
        {[0, 1, 2].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI * 2) / 3 + Math.PI / 2]} position={[0, 0, 0.02]} material={PM.cavity}>
            <planeGeometry args={[3.4, 0.16]} />
          </mesh>
        ))}
      </group>
      {legs.map((pts, i) => (
        <Wire key={i} points={pts} r={0.4} material={PM.tin} />
      ))}
    </group>
  );
}

/** Battery lead: two silicone wires into an XT60. */
function BatteryLead() {
  const paths = useMemo(
    () =>
      [1, -1].map(
        (s) =>
          [
            [s * 8.5, 2.2, -17.6],
            [s * 8.5, 2.2, -22.5],
            [s * 9.5, 2.7, -28.5],
            [s * 9.6, 3.5, -35.5],
            [s * 7.4, 3.9, -41.5],
            [s * 3.6, 4.05, -45],
            [s * 3.6, 4.05, -47.5],
          ] as [number, number, number][],
      ),
    [],
  );
  const body = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-7.9, -4.05);
    s.lineTo(7.9, -4.05);
    s.lineTo(7.9, 1.6);
    s.lineTo(5.4, 4.05);
    s.lineTo(-5.4, 4.05);
    s.lineTo(-7.9, 1.6);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 16, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2 });
  }, []);
  return (
    <group>
      <Wire points={paths[0]} r={2.1} material={PM.silRed} />
      <Wire points={paths[1]} r={2.1} material={PM.silBlack} />
      {/* Solder joints on the battery pads */}
      {[BAT.pos, BAT.neg].map(([x, z]) => (
        <mesh key={x} position={[x, 0.7, z]} scale={[1, 0.42, 0.82]} material={PM.tin}>
          <sphereGeometry args={[3.3, 24, 16]} />
        </mesh>
      ))}
      <mesh geometry={body} material={PM.xt} position={[0, 4.05, -63.5]} />
      {[3.6, -3.6].map((x) => (
        <group key={x}>
          <mesh position={[x, 4.05, -45.8]} rotation={[Math.PI / 2, 0, 0]} material={PM.rubber}>
            <cylinderGeometry args={[2.7, 2.7, 4, 20]} />
          </mesh>
          <mesh position={[x, 4.05, -62.2]} rotation={[Math.PI / 2, 0, 0]} material={PM.enig}>
            <cylinderGeometry args={[2.3, 2.3, 3.2, 24]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

const CYCLE = 11; // seconds: seated, lift, hold, reseat
const SEATED = 2.2;

/**
 * 4-in-1 speed controller. The heat spreader lifts on a loop to show the power
 * stage, where the MOSFETs light in commutation order and current runs out to
 * the motor pads.
 */
export default function Esc({ bare = false }: { /** Board only: no heat spreader, capacitor or battery lead. Used in the stack view. */ bare?: boolean }) {
  const sink = useRef<THREE.Group>(null);
  const glow = useMemo(
    () =>
      Array.from(
        { length: 6 },
        () => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9d2e").multiplyScalar(2.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
      ),
    [],
  );
  const solder = useMemo(() => new THREE.SphereGeometry(1.9, 18, 12), []);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const lift = THREE.MathUtils.smoothstep(p, 2.2, 3.8) - THREE.MathUtils.smoothstep(p, 8.6, 10.4);
    if (sink.current) {
      sink.current.position.y = SEATED + lift * 15;
      sink.current.rotation.z = lift * 0.07;
      sink.current.rotation.x = lift * -0.05;
    }
    // Six-step commutation: two switches conduct at any moment.
    const step = (t * 7) % 6;
    glow.forEach((m, i) => {
      const dist = Math.min(Math.abs(step - i), 6 - Math.abs(step - i));
      m.opacity = Math.max(0, 1 - dist / 1.1) * 0.42;
    });
  });

  return (
    <group scale={0.035} rotation={[0, bare ? 0 : -0.3, 0]}>
      <group position={[0, 0, bare ? 0 : 17]}>
        <Board w={W} d={D} r={5} holes={HOLES} paint={paint}>
          {HOLES.map((h) => (
            <Grommet key={`${h.x}${h.z}`} x={h.x} z={h.z} />
          ))}

          {/* Power stage */}
          {FETS.map((f, i) => (
            <Chip key={i} x={f.x} z={f.z} w={3.3} d={3.3} h={0.9} lines={["GP33", "40V"]}>
              {[-1, 1].map((k) => (
                <mesh key={k} position={[k * 1.68, 0.2, 0]} material={PM.tin}>
                  <boxGeometry args={[0.26, 0.3, 2.7]} />
                </mesh>
              ))}
              <mesh position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]} material={glow[f.step]}>
                <planeGeometry args={[3.2, 3.2]} />
              </mesh>
            </Chip>
          ))}
          {MOTOR_PADS.map((m, i) => (
            <mesh key={i} geometry={solder} position={[m.x, 0.15, m.z]} scale={[1.12, 0.3, 0.84]} material={PM.tin} />
          ))}

          {/* Logic */}
          <Chip x={0} z={0} w={4} d={4} h={0.85} lines={["GP32G0", "ESC"]} />
          <Chip x={0} z={5.6} w={3} d={3} h={0.85} lines={["GPD", "6288"]} />
          <Chip x={0} z={-5.6} w={3} d={3} h={0.85} lines={["GPD", "6288"]} />
          <Chip x={0} z={-9.6} w={2.9} d={1.6} h={1.1} lines={["3V3"]} />

          {/* Current sense shunt */}
          <Chip x={0} z={-13.6} w={4.2} d={3.2} h={0.62} lines={["R0005"]} />
          {[-1, 1].map((k) => (
            <mesh key={k} position={[k * 2.65, 0.35, -13.6]} material={PM.tin}>
              <boxGeometry args={[1.1, 0.66, 3.25]} />
            </mesh>
          ))}

          <Chips2T items={BULK} size={[3.2, 1.6, 1.6]} />
          <Chips2T items={SMALL_CAPS} />

          <Led x={-12} z={18.3} color="#3be06c" level={() => 0.8} />
          <Led x={-9.6} z={18.3} color="#ff5a2e" level={(t) => (Math.sin(t * 14) > 0 ? 1 : 0.1)} />

          <JstSh x={0} z={20.4} pins={8} />

          <Pulses paths={POWER_PATHS} speed={26} size={[1.8, 0.1, 0.6]} y={0.09} rest={4} color="#ffb347" />

          {!bare && (
            <>
              <group ref={sink} position={[0, SEATED, 0]}>
                <Heatsink />
              </group>
              <BulkCapacitor />
              <BatteryLead />
            </>
          )}
        </Board>
      </group>
    </group>
  );
}
