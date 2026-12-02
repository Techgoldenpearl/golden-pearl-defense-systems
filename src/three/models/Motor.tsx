"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M } from "../materials";
import { decalTexture } from "./aircraft";
import { PM, Wire } from "./pcb";

/**
 * Brushless outrunner motor. The rotor bell lifts off on a loop to show what
 * makes it turn: twelve wound stator teeth energised in three phases, and the
 * ring of magnets inside the bell. Then it reseats and spins up.
 */

const CYCLE = 13;
const TEETH = 12;
const MAGNETS = 14;
const PHASE_COLOR = ["#ffb347", "#ff7a3c", "#ffd98a"];

export default function Motor() {
  const built = useMemo(() => {
    // Copper windings: fine horizontal turns
    const winding = decalTexture(
      (g, w, h) => {
        g.fillStyle = "#a85d22";
        g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 4) {
          g.fillStyle = y % 8 ? "#c9793a" : "#7d4317";
          g.fillRect(0, y, w, 2);
        }
      },
      64,
      64,
    );
    winding.wrapS = winding.wrapT = THREE.RepeatWrapping;
    winding.repeat.set(1, 4);

    // Laser marking around the bell
    const marking = decalTexture(
      (g, w, h) => {
        g.fillStyle = "#1c1d23";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#c9a244";
        g.fillRect(0, h * 0.12, w, 5);
        g.fillRect(0, h * 0.86, w, 5);
        g.textAlign = "center";
        g.textBaseline = "middle";
        for (const x of [w * 0.25, w * 0.75]) {
          g.fillStyle = "#d9d6cb";
          g.font = '800 62px "Arial Narrow", Arial, sans-serif';
          g.fillText("GP 2807", x, h * 0.42);
          g.fillStyle = "#c9a244";
          g.font = "700 34px Arial, sans-serif";
          g.fillText("1300KV", x, h * 0.7);
        }
      },
      1024,
      160,
    );

    const cap = (() => {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
      const centre = new THREE.Path();
      centre.absarc(0, 0, 0.05, 0, Math.PI * 2, true);
      s.holes.push(centre);
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        const h = new THREE.Path();
        h.absarc(Math.cos(a) * 0.31, Math.sin(a) * 0.31, 0.115, 0, Math.PI * 2, true);
        s.holes.push(h);
      }
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false, curveSegments: 16 });
      g.rotateX(-Math.PI / 2);
      return g;
    })();

    return {
      tex: [winding, marking],
      cap,
      copper: new THREE.MeshStandardMaterial({ map: winding, roughness: 0.42, metalness: 0.85 }),
      steel: new THREE.MeshStandardMaterial({ color: "#3a3c44", roughness: 0.5, metalness: 0.85 }),
      alu: new THREE.MeshStandardMaterial({ color: "#a9acb4", roughness: 0.28, metalness: 1 }),
      anod: new THREE.MeshStandardMaterial({ color: "#1c1d23", roughness: 0.3, metalness: 0.92 }),
      bell: new THREE.MeshStandardMaterial({ map: marking, roughness: 0.3, metalness: 0.9 }),
      bellInside: new THREE.MeshStandardMaterial({ color: "#25262c", roughness: 0.45, metalness: 0.85, side: THREE.BackSide }),
      magnetN: new THREE.MeshStandardMaterial({ color: "#8d9098", roughness: 0.22, metalness: 1 }),
      magnetS: new THREE.MeshStandardMaterial({ color: "#5f626b", roughness: 0.22, metalness: 1 }),
      glow: PHASE_COLOR.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.4), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })),
    };
  }, []);
  useEffect(
    () => () => {
      built.tex.forEach((t) => t.dispose());
      built.cap.dispose();
      Object.values(built).forEach((v) => v instanceof THREE.Material && v.dispose());
      built.glow.forEach((m) => m.dispose());
    },
    [built],
  );

  const bell = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const spin = useRef(0);

  useFrame((s, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const sm = THREE.MathUtils.smoothstep;
    const lift = sm(p, 2.2, 3.6) - sm(p, 8.4, 9.8); // bell raised clear of the stator
    const run = sm(p, 10, 11.4) - sm(p, 12.4, 13) + (1 - sm(p, 0.4, 1.8)); // powered spin

    // Rotor speed: a slow turn while open so the magnets can be seen, fast when running
    spin.current += dt * (0.5 * lift + 38 * Math.max(0, run) + 0.25);
    if (bell.current) {
      bell.current.rotation.y = spin.current;
      bell.current.position.y = lift * 0.72;
    }
    if (root.current) root.current.position.y = Math.sin(t * 61) * 0.002 * Math.max(0, run);

    // Three phases, 120 degrees apart, light the windings they drive
    const drive = Math.max(lift, Math.max(0, run) * 0.6);
    built.glow.forEach((m, k) => {
      m.opacity = Math.max(0, Math.sin(t * 5 + (k * Math.PI * 2) / 3)) * 0.5 * drive;
    });
  });

  const teeth = useMemo(() => Array.from({ length: TEETH }, (_, i) => (i / TEETH) * Math.PI * 2), []);
  const magnets = useMemo(() => Array.from({ length: MAGNETS }, (_, i) => (i / MAGNETS) * Math.PI * 2), []);
  const leads = useMemo(
    () =>
      [-0.09, 0, 0.09].map(
        (x) =>
          [
            [x, -0.02, -0.42],
            [x, -0.02, -0.7],
            [x * 1.6, -0.1, -1.05],
            [x * 2.4, -0.34, -1.3],
            [x * 2.8, -0.62, -1.38],
          ] as [number, number, number][],
      ),
    [],
  );

  return (
    <group scale={1.45} rotation={[0, 0.4, 0]} position={[0, -0.35, 0.25]}>
      <group ref={root}>
        {/* Mounting base */}
        <mesh position={[0, 0, 0]} material={built.anod}>
          <cylinderGeometry args={[0.5, 0.46, 0.08, 48]} />
        </mesh>
        {[0, 1, 2, 3].map((k) => {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          return (
            <mesh key={k} position={[Math.cos(a) * 0.3, -0.041, Math.sin(a) * 0.3]} rotation={[Math.PI / 2, 0, 0]} material={PM.cavity}>
              <circleGeometry args={[0.035, 16]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
          <torusGeometry args={[0.5, 0.008, 8, 64]} />
        </mesh>

        {/* Bearing tube */}
        <mesh position={[0, 0.24, 0]} material={built.alu}>
          <cylinderGeometry args={[0.115, 0.115, 0.42, 28]} />
        </mesh>

        {/* Stator: laminated core, twelve teeth, each wound with copper */}
        <mesh position={[0, 0.22, 0]} material={built.steel}>
          <cylinderGeometry args={[0.2, 0.2, 0.24, 36]} />
        </mesh>
        {teeth.map((a, i) => (
          <group key={i} rotation={[0, -a, 0]} position={[0, 0.22, 0]}>
            <mesh position={[0.3, 0, 0]} material={built.steel}>
              <boxGeometry args={[0.24, 0.24, 0.06]} />
            </mesh>
            <mesh position={[0.435, 0, 0]} material={built.steel}>
              <boxGeometry args={[0.035, 0.24, 0.17]} />
            </mesh>
            <RoundedBox args={[0.15, 0.3, 0.13]} radius={0.035} smoothness={3} position={[0.31, 0, 0]} material={built.copper} />
            <RoundedBox args={[0.16, 0.31, 0.14]} radius={0.035} smoothness={2} position={[0.31, 0, 0]} material={built.glow[i % 3]} />
          </group>
        ))}

        {/* Phase leads */}
        <mesh position={[0, -0.02, -0.44]} material={PM.rubber}>
          <boxGeometry args={[0.32, 0.07, 0.1]} />
        </mesh>
        {leads.map((pts, i) => (
          <Wire key={i} points={pts} r={0.034} material={PM.silBlack} />
        ))}
        {leads.map((pts, i) => (
          <mesh key={`t${i}`} position={pts[4]} material={PM.tin}>
            <sphereGeometry args={[0.03, 12, 10]} />
          </mesh>
        ))}

        {/* Rotor: bell, magnets, shaft and propeller mount */}
        <group ref={bell}>
          <mesh position={[0, 0.25, 0]} material={built.bell}>
            <cylinderGeometry args={[0.52, 0.52, 0.34, 64, 1, true]} />
          </mesh>
          <mesh position={[0, 0.25, 0]} material={built.bellInside}>
            <cylinderGeometry args={[0.515, 0.515, 0.34, 64, 1, true]} />
          </mesh>
          {magnets.map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 0.487, 0.24, Math.sin(a) * 0.487]} rotation={[0, -a, 0]} material={i % 2 ? built.magnetN : built.magnetS}>
              <boxGeometry args={[0.04, 0.27, 0.19]} />
            </mesh>
          ))}
          <mesh geometry={built.cap} position={[0, 0.42, 0]} material={built.anod} />
          {[0.082, 0.42].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
              <torusGeometry args={[0.521, 0.007, 8, 72]} />
            </mesh>
          ))}
          <mesh position={[0, 0.47, 0]} material={built.anod}>
            <cylinderGeometry args={[0.13, 0.16, 0.05, 28]} />
          </mesh>
          <mesh position={[0, 0.34, 0]} material={built.alu}>
            <cylinderGeometry args={[0.045, 0.045, 0.72, 20]} />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const a = (k * Math.PI) / 2;
            return (
              <mesh key={k} position={[Math.cos(a) * 0.09, 0.496, Math.sin(a) * 0.09]} rotation={[-Math.PI / 2, 0, 0]} material={PM.cavity}>
                <circleGeometry args={[0.016, 12]} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.66, 0]} material={M.gold}>
            <cylinderGeometry args={[0.075, 0.08, 0.07, 6]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
