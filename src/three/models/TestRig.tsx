"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M } from "../materials";
import { MiniQuad, Strut } from "./aircraft";
import { PM } from "./pcb";

/**
 * Three-axis attitude rig. A yoke on a turntable gives yaw; the outer ring
 * pitches in the yoke; the inner ring rolls in the outer ring. The drone sits
 * at the centre with its motors running, free to rotate but not to fly away.
 * The rig commands steps on one axis at a time and the response is plotted.
 */

const CENTRE = 1.3;
const R_OUT = 1.04;
const R_IN = 0.86;
const CYCLE = 12;
const AXES = ["ROLL", "PITCH", "YAW"] as const;

/** Second-order response: a real airframe overshoots a step and settles. */
type Axis = { x: number; v: number };
function stepAxis(a: Axis, target: number, dt: number, w = 9, zeta = 0.42) {
  const acc = w * w * (target - a.x) - 2 * zeta * w * a.v;
  a.v += acc * dt;
  a.x += a.v * dt;
}

function drawPlot(g: CanvasRenderingContext2D, w: number, h: number, axis: string, cmd: number[], resp: number[]) {
  g.fillStyle = "#050a0d";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(120,170,200,0.14)";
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
  const trace = (data: number[], col: string, lw: number) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    data.forEach((v, i) => {
      const x = 14 + (i / (data.length - 1)) * (w - 28);
      const y = h / 2 + 18 - v * (h * 0.36);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
  };
  trace(cmd, "rgba(190,200,210,0.75)", 2);
  trace(resp, "#f6d98a", 3);
  g.textBaseline = "middle";
  g.font = '700 22px "Courier New", monospace';
  g.fillStyle = "#9fb4c4";
  g.fillText("STEP RESPONSE", 16, 22);
  g.fillStyle = "#f6d98a";
  g.textAlign = "right";
  g.fillText(`AXIS ${axis}`, w - 16, 22);
  g.textAlign = "left";
  g.font = '600 16px "Courier New", monospace';
  g.fillStyle = "rgba(190,200,210,0.75)";
  g.fillText("— command", 16, h - 16);
  g.fillStyle = "#f6d98a";
  g.fillText("— response", 150, h - 16);
}

/** Bearing housing with an encoder cap, as fitted at every pivot. */
function Pivot({ position, axis }: { position: [number, number, number]; axis: "x" | "z" }) {
  return (
    <group position={position} rotation={axis === "x" ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]}>
      <mesh material={PM.anod}>
        <cylinderGeometry args={[0.06, 0.06, 0.1, 20]} />
      </mesh>
      <mesh position={[0, 0.06, 0]} material={M.gold}>
        <cylinderGeometry args={[0.04, 0.045, 0.03, 20]} />
      </mesh>
    </group>
  );
}

export default function TestRig() {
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
      steel: new THREE.MeshStandardMaterial({ color: "#3a3d46", roughness: 0.38, metalness: 0.85 }),
      tube: new THREE.MeshStandardMaterial({ color: "#a9acb4", roughness: 0.28, metalness: 1 }),
      tubeDark: new THREE.MeshStandardMaterial({ color: "#5a5d68", roughness: 0.3, metalness: 0.95 }),
    };
  }, []);
  useEffect(
    () => () => {
      built.tex.dispose();
      Object.values(built).forEach((v) => v instanceof THREE.Material && v.dispose());
    },
    [built],
  );

  const yoke = useRef<THREE.Group>(null);
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const state = useRef({ roll: { x: 0, v: 0 }, pitch: { x: 0, v: 0 }, yaw: { x: 0, v: 0 }, tick: 0, cmd: Array(90).fill(0) as number[], resp: Array(90).fill(0) as number[] });

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.033);
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const active = Math.min(2, Math.floor(p / 4));
    // A square-wave command on the active axis; the other two are held at zero.
    const square = Math.floor((p % 4) / 1) % 2 === 0 ? 1 : -1;
    const amp = p % 4 < 0.25 ? 0 : square;
    const cmd = [active === 0 ? amp * 0.42 : 0, active === 1 ? amp * 0.36 : 0, active === 2 ? amp * 0.8 : 0];

    const S = state.current;
    stepAxis(S.roll, cmd[0], dt);
    stepAxis(S.pitch, cmd[1], dt);
    stepAxis(S.yaw, cmd[2], dt, 6.5, 0.5);
    if (yoke.current) yoke.current.rotation.y = S.yaw.x;
    if (outer.current) outer.current.rotation.x = S.pitch.x;
    if (inner.current) inner.current.rotation.z = S.roll.x;

    S.tick += dt;
    if (S.tick > 0.045) {
      S.tick = 0;
      const scale = [0.42, 0.36, 0.8][active];
      const now = [S.roll.x, S.pitch.x, S.yaw.x][active];
      S.cmd.push(cmd[active] / scale);
      S.cmd.shift();
      S.resp.push(now / scale);
      S.resp.shift();
      drawPlot(built.el.getContext("2d")!, 512, 320, AXES[active], S.cmd, S.resp);
      built.tex.needsUpdate = true;
    }
  });

  return (
    <group scale={0.94} position={[0, -1.15, 0]}>
      {/* Floor plate */}
      <mesh position={[0, 0.02, 0]} material={built.steel}>
        <cylinderGeometry args={[1.42, 1.45, 0.04, 64]} />
      </mesh>
      <mesh position={[0, 0.041, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.glowSoft}>
        <ringGeometry args={[1.36, 1.375, 96]} />
      </mesh>

      {/* Turntable bearing and slip ring */}
      <mesh position={[0, 0.07, 0]} material={built.tubeDark}>
        <cylinderGeometry args={[0.42, 0.46, 0.06, 48]} />
      </mesh>
      <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
        <torusGeometry args={[0.43, 0.008, 8, 64]} />
      </mesh>

      <group ref={yoke}>
        {/* Yoke: yaw axis */}
        <mesh position={[0, 0.14, 0]} material={built.steel}>
          <boxGeometry args={[2.42, 0.08, 0.16]} />
        </mesh>
        {[-1, 1].map((sx) => (
          <group key={sx}>
            <mesh position={[sx * 1.16, CENTRE / 2 + 0.07, 0]} material={built.steel}>
              <boxGeometry args={[0.08, CENTRE - 0.02, 0.14]} />
            </mesh>
            <Strut from={[sx * 0.72, 0.16, 0]} to={[sx * 1.12, 0.7, 0]} r={0.022} material={built.tubeDark} />
            <Pivot position={[sx * 1.16, CENTRE, 0]} axis="x" />
          </group>
        ))}

        <group ref={outer} position={[0, CENTRE, 0]}>
          {/* Outer ring: pitch axis */}
          <mesh rotation={[Math.PI / 2, 0, 0]} material={built.tube}>
            <torusGeometry args={[R_OUT, 0.024, 12, 96]} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * (R_OUT + 0.04), 0, 0]} rotation={[0, 0, Math.PI / 2]} material={built.tube}>
              <cylinderGeometry args={[0.02, 0.02, 0.1, 12]} />
            </mesh>
          ))}
          {[-1, 1].map((sz) => (
            <Pivot key={sz} position={[0, 0, sz * (R_OUT - 0.09)]} axis="z" />
          ))}

          <group ref={inner}>
            {/* Inner ring: roll axis */}
            <mesh rotation={[Math.PI / 2, 0, 0]} material={built.tubeDark}>
              <torusGeometry args={[R_IN, 0.02, 12, 96]} />
            </mesh>
            {/* Cradle across the ring, drone clamped at its centre of gravity */}
            <mesh position={[0, -0.07, 0]} rotation={[0, 0, Math.PI / 2]} material={built.tube}>
              <cylinderGeometry args={[0.016, 0.016, R_IN * 2, 12]} />
            </mesh>
            <mesh position={[0, -0.05, 0]} material={built.steel}>
              <boxGeometry args={[0.26, 0.02, 0.2]} />
            </mesh>
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 0.1, -0.02, 0]} material={M.gold}>
                <boxGeometry args={[0.02, 0.05, 0.16]} />
              </mesh>
            ))}
            <group position={[0, 0.0, 0]}>
              <MiniQuad size={1.0} omega={56} />
            </group>
          </group>
        </group>
      </group>

      {/* Operator display */}
      <group position={[1.12, 0, 1.12]} rotation={[0, Math.PI / 4, 0]}>
        <mesh position={[0, 0.4, 0]} material={built.tubeDark}>
          <cylinderGeometry args={[0.022, 0.022, 0.76, 12]} />
        </mesh>
        <mesh position={[0, 0.05, 0]} material={built.steel}>
          <cylinderGeometry args={[0.16, 0.18, 0.03, 24]} />
        </mesh>
        <group position={[0, 0.86, 0.02]} rotation={[-0.3, 0, 0]}>
          <mesh material={built.steel}>
            <boxGeometry args={[0.66, 0.44, 0.035]} />
          </mesh>
          <mesh position={[0, 0, 0.0185]} material={built.screen}>
            <planeGeometry args={[0.6, 0.375]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
