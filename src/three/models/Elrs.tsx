"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Board, Chip, Chips2T, PM, Pulses, Wire, route, type BoardPainter, type P2 } from "./pcb";

/**
 * Nano long-range control receiver with its T-dipole antenna.
 * Millimetres; x right, z toward the viewer. The board is 12 x 19 mm.
 */

const W = 12;
const D = 19;
const PADS = [-4.2, -1.4, 1.4, 4.2];
const PAD_LABELS = ["G", "5V", "TX", "RX"];
const CAPS: [number, number, number?][] = [
  [-4.7, -1.2, Math.PI / 2],
  [-4.7, 0.6, Math.PI / 2],
  [4.6, 0.4, Math.PI / 2],
  [4.6, 2.2, Math.PI / 2],
  [-4.5, 5.4],
  [-2.6, -8.2],
  [-0.4, -8.2],
  [4.4, -1.6, Math.PI / 2],
];
const UFL: P2 = [3.4, -7.4];
const RF: P2 = [-1.6, -4.4];
const MCU: P2 = [-0.4, 2.2];
const ANT: [number, number, number] = [0, 12, -17];

const NETS: P2[][] = [
  [[UFL[0], UFL[1] + 1.2], ...route([UFL[0], -5.2], [RF[0] + 2.2, RF[1]]).slice(1)],
  route([RF[0], RF[1] + 2.2], [MCU[0], MCU[1] - 2.8]),
  ...PADS.slice(2).map((x) => route([MCU[0] + 1.2, MCU[1] + 2.8], [x, 6.6])),
];

function paint(p: BoardPainter) {
  p.pour([
    [-5.4, -9],
    [5.4, -9],
    [5.4, -2],
    [-5.4, -2],
  ]);
  NETS.forEach((n, i) => p.trace(n, i === 0 ? 0.42 : 0.22));
  PADS.slice(0, 2).forEach((x) => p.trace(route([MCU[0] - 1.4, MCU[1] + 2.8], [x, 6.6]), 0.3));
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 26; i++) p.via((rnd() - 0.5) * 10.4, (rnd() - 0.5) * 17, 0.24);
  // Via fence along the RF feed
  for (let k = 0; k < 5; k++) p.via(5.1, -8.6 + k * 1.1, 0.22);

  p.pad(RF[0], RF[1], 4.5, 4.5, { finish: "tin", r: 0.2 });
  p.pad(MCU[0], MCU[1], 5.5, 5.5, { finish: "tin", r: 0.2 });
  p.pad(3.7, -3.2, 2.4, 2.0, { finish: "tin", r: 0.15 });
  p.disc(UFL[0], UFL[1], 1.7);
  CAPS.forEach(([x, z, r = 0]) => {
    const dx = Math.cos(r) * 0.5;
    const dz = -Math.sin(r) * 0.5;
    p.pad(x + dx, z + dz, 0.5, 0.65, { finish: "tin", rot: r });
    p.pad(x - dx, z - dz, 0.5, 0.65, { finish: "tin", rot: r });
  });
  PADS.forEach((x, i) => {
    p.pad(x, 8.1, 2.1, 2.3, { r: 0.4 });
    p.silkText(PAD_LABELS[i], x, 6.35, 0.62);
  });
  p.pad(4.6, 5.0, 0.6, 0.95, { finish: "tin" });
  p.pad(3.2, 5.0, 0.6, 0.95, { finish: "tin" });

  p.silkText("GP-ELRS", -2.4, -0.95, 0.62);
  p.silkText("2.4G", 3.9, -5.0, 0.5);
  p.silkText("ANT", 0.9, -8.7, 0.45);
  p.silkDot(RF[0] - 2.7, RF[1] + 2.7, 0.14);
  p.silkDot(MCU[0] - 3.2, MCU[1] + 3.2, 0.14);
}

const AMBER = new THREE.Color("#ffb02e");
const GREEN = new THREE.Color("#35e06a");
const CYCLE = 10;

export default function Elrs() {
  const mats = useMemo(
    () => ({
      led: new THREE.MeshBasicMaterial({ toneMapped: false }),
      waves: [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })),
      shrink: new THREE.MeshStandardMaterial({ color: "#0e0e10", roughness: 0.55 }),
      yellow: new THREE.MeshStandardMaterial({ color: "#c9a012", roughness: 0.5 }),
      white: new THREE.MeshStandardMaterial({ color: "#cfcdc6", roughness: 0.5 }),
    }),
    [],
  );
  const waves = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const bound = THREE.MathUtils.smoothstep(p, 2.6, 3.0) - THREE.MathUtils.smoothstep(p, 9.5, 10);
    // Fast double-flash while binding, steady once the link is up
    const flash = p % 0.5 < 0.08 || (p % 0.5 > 0.16 && p % 0.5 < 0.24) ? 1 : 0.05;
    mats.led.color.copy(AMBER).multiplyScalar(flash * 4 * (1 - bound));
    mats.led.color.add(GREEN.clone().multiplyScalar(bound * 3.4));

    // Radiation rolls outward from the dipole once linked
    waves.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.55 + i / 4) % 1;
      m.scale.setScalar(2 + k * 15);
      mats.waves[i].opacity = (1 - k) * (1 - k) * 0.55 * bound;
      mats.waves[i].color.copy(GREEN).lerp(AMBER, 0.35).multiplyScalar(2);
    });
  });

  const wires = useMemo(
    () =>
      PADS.map(
        (x, i) =>
          [
            [x, 0.7, 7.6],
            [x, 0.9, 10.5],
            [x * 0.75, 0.6, 14],
            [x * 0.35, -0.6, 18],
            [(i - 1.5) * 0.9, -2.6, 22],
          ] as [number, number, number][],
      ),
    [],
  );
  const wireMats = [PM.silBlack, PM.silRed, mats.yellow, mats.white];
  const coax = useMemo<[number, number, number][]>(
    () => [
      [UFL[0], 1.5, UFL[1]],
      [UFL[0], 3.2, UFL[1] - 1.2],
      [UFL[0] - 0.6, 6.5, -11.5],
      [0.6, 10, -15.5],
      [0, 12, -17],
    ],
    [],
  );

  return (
    <group scale={0.068} position={[0, -0.25, 0.2]}>
      <Board w={W} d={D} r={1.2} holes={[]} paint={paint}>
        <Chip x={RF[0]} z={RF[1]} w={4} d={4} h={0.8} lines={["GP1280", "2.4G"]} />
        <Chip x={MCU[0]} z={MCU[1]} w={5} d={5} h={0.85} lines={["GP8285", "ELRS"]} />
        {/* Crystal */}
        <mesh position={[3.7, 0.38, -3.2]} material={PM.can}>
          <boxGeometry args={[2.0, 0.65, 1.6]} />
        </mesh>
        <Chips2T items={CAPS} size={[1.0, 0.5, 0.45]} />

        {/* Status LED */}
        <mesh position={[3.9, 0.28, 5.0]} material={mats.led}>
          <boxGeometry args={[0.9, 0.5, 0.7]} />
        </mesh>

        {/* U.FL jack and plug */}
        <mesh position={[UFL[0], 0.35, UFL[1]]} material={PM.enig}>
          <cylinderGeometry args={[1.0, 1.1, 0.6, 24]} />
        </mesh>
        <mesh position={[UFL[0], 1.0, UFL[1]]} material={PM.enig}>
          <cylinderGeometry args={[1.25, 1.25, 0.9, 24]} />
        </mesh>

        {/* Solder joints and lead wires */}
        {PADS.map((x) => (
          <mesh key={x} position={[x, 0.35, 8.1]} scale={[1, 0.45, 1.05]} material={PM.tin}>
            <sphereGeometry args={[0.95, 16, 12]} />
          </mesh>
        ))}
        {wires.map((pts, i) => (
          <Wire key={i} points={pts} r={0.5} material={wireMats[i]} />
        ))}

        <Pulses paths={NETS} speed={7} size={[0.6, 0.05, 0.16]} y={0.06} rest={5} color="#6dffa0" />
      </Board>

      {/* Coax and T-dipole antenna */}
      <Wire points={coax} r={0.55} material={mats.shrink} />
      <group position={ANT}>
        <mesh material={mats.shrink}>
          <boxGeometry args={[3.2, 2.2, 2.2]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={mats.shrink}>
          <cylinderGeometry args={[0.75, 0.75, 31, 14]} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 15.5, 0, 0]} material={mats.shrink}>
            <sphereGeometry args={[0.85, 12, 10]} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              waves.current[i] = el;
            }}
            rotation={[0, Math.PI / 2, 0]}
            material={mats.waves[i]}
          >
            <ringGeometry args={[0.965, 1, 64]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
