"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M } from "../materials";
import { Rotor, Strut, useRotorKit, type RotorDrive } from "./aircraft";
import { PM, Wire } from "./pcb";

/**
 * Motor thrust bench. The motor rides a linear carriage and pushes against a
 * load cell; the instrument panel shows thrust, speed and electrical power as
 * the bench runs a programmed throttle profile.
 */

const CYCLE = 12;
const MOTOR: [number, number, number] = [0.46, 0.74, 0];
const STREAKS = 22;

/** Throttle over one cycle: idle, half power, full power, wind down. */
function throttle(p: number) {
  const s = THREE.MathUtils.smoothstep;
  return 0.5 * s(p, 1, 3.4) + 0.5 * s(p, 5, 6.8) - s(p, 9, 11.2);
}

function drawPanel(g: CanvasRenderingContext2D, w: number, h: number, v: { thr: number; thrust: number; rpm: number; volts: number; amps: number }, hist: number[]) {
  g.fillStyle = "#050d09";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(60,255,150,0.12)";
  g.lineWidth = 1;
  for (let x = 0; x <= w; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
  for (let y = 0; y <= h; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.textBaseline = "middle";
  g.font = '700 22px "Courier New", monospace';
  g.fillStyle = "#8fb8a0";
  g.fillText("THRUST BENCH  GP-10", 18, 22);
  g.fillStyle = v.thr > 0.02 ? "#ffb02e" : "#35e06a";
  g.fillText(v.thr > 0.02 ? "RUN" : "IDLE", w - 78, 22);

  const watts = v.volts * v.amps;
  const rows: [string, string, string][] = [
    ["THRUST", v.thrust.toFixed(2), "kgf"],
    ["SPEED", String(Math.round(v.rpm)).padStart(4, "0"), "rpm"],
    ["CURRENT", v.amps.toFixed(1), "A"],
    ["POWER", String(Math.round(watts)).padStart(3, "0"), "W"],
  ];
  rows.forEach(([label, value, unit], i) => {
    const y = 66 + i * 46;
    g.font = '600 18px "Courier New", monospace';
    g.fillStyle = "#6f9783";
    g.fillText(label, 18, y);
    g.font = '700 34px "Courier New", monospace';
    g.fillStyle = i === 0 ? "#f6d98a" : "#bff5d6";
    g.textAlign = "right";
    g.fillText(value, 250, y);
    g.textAlign = "left";
    g.font = '600 18px "Courier New", monospace';
    g.fillStyle = "#6f9783";
    g.fillText(unit, 258, y);
  });

  // Thrust history trace
  const x0 = 310;
  const y0 = 52;
  const pw = w - x0 - 16;
  const ph = 170;
  g.strokeStyle = "rgba(143,184,160,0.5)";
  g.strokeRect(x0, y0, pw, ph);
  g.strokeStyle = "#f6d98a";
  g.lineWidth = 2.5;
  g.beginPath();
  hist.forEach((val, i) => {
    const x = x0 + (i / (hist.length - 1)) * pw;
    const y = y0 + ph - (val / 2.7) * (ph - 8) - 4;
    if (i) g.lineTo(x, y);
    else g.moveTo(x, y);
  });
  g.stroke();

  // Throttle bar
  g.font = '600 18px "Courier New", monospace';
  g.fillStyle = "#6f9783";
  g.fillText("THROTTLE", 18, h - 30);
  g.strokeStyle = "rgba(143,184,160,0.5)";
  g.lineWidth = 1;
  g.strokeRect(130, h - 42, w - 150, 24);
  g.fillStyle = "#35e06a";
  g.fillRect(133, h - 39, (w - 156) * v.thr, 18);
}

export default function ThrustBench() {
  const kit = useRotorKit(0.42, 2);
  const drive = useRef<RotorDrive>({ omega: 0 });

  const built = useMemo(() => {
    const el = document.createElement("canvas");
    el.width = 512;
    el.height = 320;
    const tex = new THREE.CanvasTexture(el);
    tex.colorSpace = THREE.SRGBColorSpace;
    return {
      el,
      tex,
      screen: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
      rail: new THREE.MeshStandardMaterial({ color: "#a9acb4", roughness: 0.3, metalness: 1 }),
      plate: new THREE.MeshStandardMaterial({ color: "#3a3d46", roughness: 0.38, metalness: 0.85 }),
      box: new THREE.MeshStandardMaterial({ color: "#2f323a", roughness: 0.5, metalness: 0.45 }),
      slot: new THREE.MeshStandardMaterial({ color: "#0f1014", roughness: 0.8 }),
      cage: new THREE.MeshStandardMaterial({ color: "#7c7f87", roughness: 0.35, metalness: 1 }),
      stop: new THREE.MeshStandardMaterial({ color: "#c0161b", roughness: 0.4 }),
      stopBase: new THREE.MeshStandardMaterial({ color: "#d4a81f", roughness: 0.5 }),
      sensor: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3a2a").multiplyScalar(3), toneMapped: false }),
      streak: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6ad").multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
    };
  }, []);
  useEffect(
    () => () => {
      built.tex.dispose();
      Object.values(built).forEach((v) => v instanceof THREE.Material && v.dispose());
    },
    [built],
  );

  const carriage = useRef<THREE.Group>(null);
  const cell = useRef<THREE.Mesh>(null);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const hist = useRef<number[]>(Array(60).fill(0));
  const tick = useRef(0);
  const streakData = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, i) => {
        const a = i * 2.4;
        const r = 0.08 + ((i * 0.618) % 1) * 0.36;
        return { y: Math.cos(a) * r, z: Math.sin(a) * r, speed: 1 + ((i * 0.37) % 1) * 0.6, off: (i * 0.71) % 1 };
      }),
    [],
  );

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const thr = Math.max(0, throttle(t % CYCLE));
    const ripple = 1 + Math.sin(t * 37) * 0.012 * thr;
    const thrust = 2.48 * thr * thr * ripple;
    const rpm = 8420 * Math.pow(thr, 0.92) * ripple;
    const amps = 0.4 + 31.2 * Math.pow(thr, 2.6) * ripple;
    const volts = 25.2 - amps * 0.011;

    drive.current.omega = thr > 0.01 ? 4 + thr * 62 : 0;
    kit.setBlur(THREE.MathUtils.smoothstep(thr, 0.12, 0.55));

    // The carriage is pulled along the rail and the load cell takes the strain
    const shake = Math.sin(t * 71) * 0.0015 * thr;
    if (carriage.current) carriage.current.position.set(thrust * 0.012 + shake, 0, shake);
    if (cell.current) cell.current.scale.x = 1 + thrust * 0.018;

    // Instrument panel, refreshed ten times a second
    tick.current += dt;
    if (tick.current > 0.1) {
      tick.current = 0;
      hist.current.push(thrust);
      hist.current.shift();
      drawPanel(built.el.getContext("2d")!, 512, 320, { thr, thrust, rpm, volts, amps }, hist.current);
      built.tex.needsUpdate = true;
    }

    // Air drawn through the propeller disc
    built.streak.opacity = thr * 0.3;
    const im = streaks.current;
    if (im) {
      im.visible = thr > 0.02;
      if (im.visible) {
        streakData.forEach((d, i) => {
          const k = (t * d.speed * (0.25 + thr * 0.8) + d.off) % 1;
          scratch.position.set(MOTOR[0] + 1.0 - k * 2.2, MOTOR[1] + d.y * (1 - k * 0.25), d.z * (1 - k * 0.25));
          scratch.scale.set(0.1 + thr * 0.3, 1, 1);
          scratch.updateMatrix();
          im.setMatrixAt(i, scratch.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const cageBars = useMemo(() => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2), []);
  const motorWires = useMemo(
    () =>
      [-0.03, 0, 0.03].map(
        (z) =>
          [
            [MOTOR[0] - 0.05, MOTOR[1] - 0.03, z],
            [MOTOR[0] - 0.14, 0.5, z],
            [MOTOR[0] - 0.14, 0.24, z],
            [-0.05, 0.1, 0.25 + z],
            [-0.5, 0.08, 0.3 + z],
          ] as [number, number, number][],
      ),
    [],
  );

  return (
    <group scale={0.96} position={[0.12, -0.55, 0]}>
      {/* Base plate on rubber feet */}
      <mesh position={[0, 0, 0]} material={built.plate}>
        <boxGeometry args={[2.7, 0.04, 1.15]} />
      </mesh>
      <mesh position={[0, 0.021, 0.57]} material={M.gold}>
        <boxGeometry args={[2.7, 0.004, 0.012]} />
      </mesh>
      {[
        [-1.25, -0.48],
        [1.25, -0.48],
        [-1.25, 0.48],
        [1.25, 0.48],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -0.04, z]} material={PM.rubber}>
          <cylinderGeometry args={[0.05, 0.06, 0.05, 16]} />
        </mesh>
      ))}

      {/* Aluminium extrusion rail with T-slot */}
      <mesh position={[0.25, 0.08, 0]} material={built.rail}>
        <boxGeometry args={[1.5, 0.12, 0.12]} />
      </mesh>
      <mesh position={[0.25, 0.1405, 0]} material={built.slot}>
        <boxGeometry args={[1.5, 0.002, 0.03]} />
      </mesh>
      <mesh position={[0.25, 0.08, 0.0605]} material={built.slot}>
        <boxGeometry args={[1.5, 0.03, 0.002]} />
      </mesh>

      {/* Fixed bracket and load cell */}
      <mesh position={[-0.2, 0.22, 0]} material={built.plate}>
        <boxGeometry args={[0.08, 0.16, 0.14]} />
      </mesh>
      <mesh ref={cell} position={[0.03, 0.24, 0]} material={built.rail}>
        <boxGeometry args={[0.38, 0.07, 0.07]} />
      </mesh>
      <mesh position={[0.03, 0.278, 0]} material={PM.nylon}>
        <boxGeometry args={[0.12, 0.008, 0.05]} />
      </mesh>
      <Wire
        points={[
          [-0.05, 0.28, 0.02],
          [-0.2, 0.34, 0.1],
          [-0.5, 0.14, 0.2],
          [-0.75, 0.08, 0.1],
        ]}
        r={0.008}
        material={PM.silBlack}
      />

      {/* Carriage, pylon and motor */}
      <group ref={carriage}>
        <mesh position={[0.36, 0.18, 0]} material={built.plate}>
          <boxGeometry args={[0.28, 0.08, 0.2]} />
        </mesh>
        <mesh position={[0.24, 0.24, 0]} material={built.plate}>
          <boxGeometry args={[0.04, 0.1, 0.12]} />
        </mesh>
        <mesh position={[0.38, 0.47, 0]} material={built.rail}>
          <boxGeometry args={[0.09, 0.5, 0.09]} />
        </mesh>
        <mesh position={[0.38, 0.47, 0.0455]} material={built.slot}>
          <boxGeometry args={[0.022, 0.5, 0.002]} />
        </mesh>
        <mesh position={[0.4, MOTOR[1], 0]} material={built.plate}>
          <boxGeometry args={[0.03, 0.2, 0.2]} />
        </mesh>
        <group position={[MOTOR[0] - 0.045, MOTOR[1], 0]} rotation={[0, 0, -Math.PI / 2]}>
          <Rotor kit={kit} drive={drive} />
        </group>
        {/* Optical speed pickup */}
        <Strut from={[0.4, MOTOR[1] + 0.1, 0.06]} to={[0.5, MOTOR[1] + 0.2, 0.16]} r={0.008} material={built.cage} segments={8} />
        <mesh position={[0.51, MOTOR[1] + 0.21, 0.17]} material={built.box}>
          <boxGeometry args={[0.05, 0.04, 0.04]} />
        </mesh>
        <mesh position={[0.537, MOTOR[1] + 0.21, 0.17]} material={built.sensor}>
          <sphereGeometry args={[0.008, 8, 8]} />
        </mesh>
      </group>
      {motorWires.map((pts, i) => (
        <Wire key={i} points={pts} r={0.012} material={i === 1 ? PM.silBlack : i ? PM.silRed : PM.nylon} />
      ))}

      {/* Propeller guard */}
      <group position={[MOTOR[0] + 0.14, MOTOR[1], 0]}>
        {[-0.22, 0.22].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={built.cage}>
            <torusGeometry args={[0.5, 0.009, 8, 56]} />
          </mesh>
        ))}
        {cageBars.map((a) => (
          <mesh key={a} position={[0, Math.cos(a) * 0.5, Math.sin(a) * 0.5]} rotation={[0, 0, Math.PI / 2]} material={built.cage}>
            <cylinderGeometry args={[0.005, 0.005, 0.44, 6]} />
          </mesh>
        ))}
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[0.22, 0, 0]} rotation={[(k * Math.PI) / 3, 0, 0]} material={built.cage}>
            <cylinderGeometry args={[0.004, 0.004, 1.0, 6]} />
          </mesh>
        ))}
        {[-0.3, 0.3].map((z) => (
          <Strut key={z} from={[0, -0.4, z]} to={[0, -MOTOR[1] + 0.02, z]} r={0.012} material={built.cage} segments={8} />
        ))}
      </group>

      {/* Speed controller on the deck */}
      <mesh position={[-0.52, 0.045, 0.3]} material={PM.fr4}>
        <boxGeometry args={[0.2, 0.012, 0.14]} />
      </mesh>
      <mesh position={[-0.52, 0.07, 0.3]} material={PM.anod}>
        <boxGeometry args={[0.16, 0.04, 0.11]} />
      </mesh>

      {/* Instrument box with screen, emergency stop and supply terminals */}
      <group position={[-0.92, 0.02, -0.1]}>
        <mesh position={[0, 0.13, 0]} material={built.box}>
          <boxGeometry args={[0.62, 0.26, 0.42]} />
        </mesh>
        <group position={[0, 0.3, 0.06]} rotation={[-0.62, 0, 0]}>
          <mesh material={built.box}>
            <boxGeometry args={[0.62, 0.36, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.0156]} material={built.screen}>
            <planeGeometry args={[0.54, 0.3375]} />
          </mesh>
        </group>
        <mesh position={[0.2, 0.275, -0.12]} material={built.stopBase}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 20]} />
        </mesh>
        <mesh position={[0.2, 0.31, -0.12]} material={built.stop}>
          <cylinderGeometry args={[0.042, 0.03, 0.045, 20]} />
        </mesh>
        {[-0.2, -0.12].map((x, i) => (
          <mesh key={x} position={[x, 0.28, -0.12]} material={i ? PM.silBlack : PM.silRed}>
            <cylinderGeometry args={[0.018, 0.018, 0.04, 12]} />
          </mesh>
        ))}
        {[-0.2, -0.12].map((x) => (
          <mesh key={`t${x}`} position={[x, 0.305, -0.12]} material={M.gold}>
            <cylinderGeometry args={[0.009, 0.009, 0.02, 8]} />
          </mesh>
        ))}
      </group>

      <instancedMesh ref={streaks} args={[undefined, undefined, STREAKS]} material={built.streak} frustumCulled={false}>
        <boxGeometry args={[1, 0.003, 0.003]} />
      </instancedMesh>
    </group>
  );
}
