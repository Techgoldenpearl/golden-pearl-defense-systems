"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M } from "../materials";
import { MiniQuad, decalTexture } from "./aircraft";

/**
 * Indoor flight volume: a netted truss cage with motion-capture cameras around
 * the top. A small drone flies a figure-of-eight inside while every camera
 * tracks it, and the ground station draws the path it has flown.
 */

const W = 3.4;
const H = 2.0;
const D = 2.4;
const TRAIL = 140;

/** Camera positions around the top frame. */
const CAMS: [number, number, number][] = [
  [-W / 2, H, -D / 2],
  [W / 2, H, -D / 2],
  [-W / 2, H, D / 2],
  [W / 2, H, D / 2],
  [0, H, -D / 2],
  [0, H, D / 2],
  [-W / 2, H, 0],
  [W / 2, H, 0],
];

function pathAt(t: number, out: THREE.Vector3) {
  const w = 0.7;
  return out.set(1.15 * Math.sin(w * t), 1.0 + 0.22 * Math.sin(w * t * 0.7 + 1), 0.72 * Math.sin(2 * w * t));
}

function netGeometry() {
  const p: number[] = [];
  const step = 0.2;
  const wall = (a: (u: number, v: number) => [number, number, number], uMax: number, vMax: number) => {
    for (let u = 0; u <= uMax + 1e-6; u += step) p.push(...a(u, 0), ...a(u, vMax));
    for (let v = 0; v <= vMax + 1e-6; v += step) p.push(...a(0, v), ...a(uMax, v));
  };
  wall((u, v) => [-W / 2 + u, v, -D / 2], W, H);
  wall((u, v) => [-W / 2 + u, v, D / 2], W, H);
  wall((u, v) => [-W / 2, v, -D / 2 + u], D, H);
  wall((u, v) => [W / 2, v, -D / 2 + u], D, H);
  wall((u, v) => [-W / 2 + u, H, -D / 2 + v], W, D);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
}

function drawStation(g: CanvasRenderingContext2D, w: number, h: number, pts: [number, number][]) {
  g.fillStyle = "#050a0d";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(120,170,200,0.16)";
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
  const X = (x: number) => w / 2 + (x / (W / 2)) * (w * 0.4);
  const Y = (z: number) => h / 2 + 12 + (z / (D / 2)) * (h * 0.32);
  g.strokeStyle = "rgba(190,200,210,0.6)";
  g.strokeRect(X(-W / 2), Y(-D / 2), X(W / 2) - X(-W / 2), Y(D / 2) - Y(-D / 2));
  g.strokeStyle = "#f6d98a";
  g.lineWidth = 2.5;
  g.beginPath();
  pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z))));
  g.stroke();
  const last = pts[pts.length - 1];
  g.fillStyle = "#35e06a";
  g.beginPath();
  g.arc(X(last[0]), Y(last[1]), 6, 0, Math.PI * 2);
  g.fill();
  g.textBaseline = "middle";
  g.font = '700 20px "Courier New", monospace';
  g.fillStyle = "#9fb4c4";
  g.fillText("MOCAP 120 HZ", 14, 20);
  g.fillStyle = "#35e06a";
  g.textAlign = "right";
  g.fillText("TRACKED 1/1", w - 14, 20);
  g.textAlign = "left";
}

export default function FlightArena() {
  const built = useMemo(() => {
    const floor = decalTexture(
      (g, w, h) => {
        g.fillStyle = "#17181c";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(255,255,255,0.06)";
        g.lineWidth = 2;
        for (let x = 0; x <= w; x += w / 17) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, h);
          g.stroke();
        }
        for (let y = 0; y <= h; y += h / 12) {
          g.beginPath();
          g.moveTo(0, y);
          g.lineTo(w, y);
          g.stroke();
        }
        // Landing pad
        g.strokeStyle = "#c9a244";
        g.lineWidth = 8;
        g.beginPath();
        g.arc(w / 2, h / 2, h * 0.17, 0, Math.PI * 2);
        g.stroke();
        g.fillStyle = "#c9a244";
        g.font = `800 ${h * 0.2}px Arial, sans-serif`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("H", w / 2, h / 2 + 4);
        // Calibration marks
        g.fillStyle = "#d8d5ca";
        for (const [x, y] of [
          [0.08, 0.1],
          [0.92, 0.1],
          [0.08, 0.9],
          [0.92, 0.9],
        ]) {
          g.fillRect(w * x - 26, h * y - 4, 52, 8);
          g.fillRect(w * x - 4, h * y - 26, 8, 52);
        }
        // Hazard border
        g.strokeStyle = "#d4a81f";
        g.lineWidth = 10;
        g.setLineDash([36, 24]);
        g.strokeRect(14, 14, w - 28, h - 28);
      },
      1024,
      724,
    );
    const el = document.createElement("canvas");
    el.width = 512;
    el.height = 320;
    const screenTex = new THREE.CanvasTexture(el);
    screenTex.colorSpace = THREE.SRGBColorSpace;

    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(CAMS.length * 6), 3));
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    const col = new Float32Array(TRAIL * 3);
    for (let i = 0; i < TRAIL; i++) {
      const k = Math.pow(i / (TRAIL - 1), 1.6) * 2.2;
      col.set([1.0 * k, 0.79 * k, 0.29 * k], i * 3);
    }
    trailGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));

    return {
      floor,
      el,
      screenTex,
      geo: { net: netGeometry(), rays: rayGeo, trail: trailGeo },
      mat: {
        floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.85 }),
        truss: new THREE.MeshStandardMaterial({ color: "#8f929b", roughness: 0.32, metalness: 1 }),
        dark: new THREE.MeshStandardMaterial({ color: "#1b1c21", roughness: 0.5, metalness: 0.5 }),
        net: new THREE.LineBasicMaterial({ color: "#cfd3da", transparent: true, opacity: 0.13, depthWrite: false }),
        ir: new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }),
        rays: new THREE.LineBasicMaterial({ color: "#ff3a2a", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }),
        trail: new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
        screen: new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }),
        wood: new THREE.MeshStandardMaterial({ color: "#2a2b31", roughness: 0.6, metalness: 0.2 }),
      },
    };
  }, []);
  useEffect(
    () => () => {
      built.floor.dispose();
      built.screenTex.dispose();
      Object.values(built.geo).forEach((g) => g.dispose());
      Object.values(built.mat).forEach((m) => m.dispose());
    },
    [built],
  );
  const { geo, mat } = built;
  const trailLine = useMemo(() => {
    const line = new THREE.Line(geo.trail, mat.trail);
    line.frustumCulled = false;
    return line;
  }, [geo.trail, mat.trail]);

  // Aim every camera at the middle of the volume once.
  const camQuats = useMemo(() => {
    const o = new THREE.Object3D();
    return CAMS.map((c) => {
      o.position.set(c[0] * 0.96, c[1] - 0.08, c[2] * 0.96);
      o.lookAt(0, 0.9, 0);
      return o.quaternion.clone();
    });
  }, []);

  const drone = useRef<THREE.Group>(null);
  const state = useRef({ pos: new THREE.Vector3(), next: new THREE.Vector3(), prevVx: 0, tick: 0, primed: false, track: [] as [number, number][] });
  const RED = useMemo(() => new THREE.Color("#ff3a2a"), []);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const S = state.current;
    pathAt(t, S.pos);
    pathAt(t + 0.05, S.next);
    const vx = (S.next.x - S.pos.x) / 0.05;
    const vz = (S.next.z - S.pos.z) / 0.05;

    if (drone.current) {
      drone.current.position.copy(S.pos);
      // Nose along the direction of travel, banking into each turn
      const yaw = Math.atan2(vx, vz);
      const lateral = THREE.MathUtils.clamp((vx - S.prevVx) / Math.max(dt, 0.001), -4, 4);
      drone.current.rotation.set(0.16, yaw, 0, "YXZ");
      drone.current.rotation.z = THREE.MathUtils.damp(drone.current.rotation.z, -lateral * 0.09 * Math.cos(yaw), 6, dt);
    }
    S.prevVx = vx;

    // Trail: shift the history along and append the newest point
    const tp = geo.trail.attributes.position as THREE.BufferAttribute;
    const arr = tp.array as Float32Array;
    if (!S.primed) {
      for (let i = 0; i < TRAIL; i++) arr.set([S.pos.x, S.pos.y, S.pos.z], i * 3);
      S.primed = true;
    } else {
      arr.copyWithin(0, 3);
      arr.set([S.pos.x, S.pos.y, S.pos.z], (TRAIL - 1) * 3);
    }
    tp.needsUpdate = true;

    // Tracking lines from each camera to the aircraft
    const rp = geo.rays.attributes.position as THREE.BufferAttribute;
    CAMS.forEach((c, i) => {
      rp.setXYZ(i * 2, c[0] * 0.96, c[1] - 0.08, c[2] * 0.96);
      rp.setXYZ(i * 2 + 1, S.pos.x, S.pos.y + 0.05, S.pos.z);
    });
    rp.needsUpdate = true;
    mat.rays.opacity = 0.16 + Math.sin(t * 30) * 0.05;
    mat.ir.color.copy(RED).multiplyScalar(2.2 + Math.sin(t * 6) * 0.8);

    // Ground-station plot
    S.tick += dt;
    if (S.tick > 0.1) {
      S.tick = 0;
      S.track.push([S.pos.x, S.pos.z]);
      if (S.track.length > 90) S.track.shift();
      drawStation(built.el.getContext("2d")!, 512, 320, S.track);
      built.screenTex.needsUpdate = true;
    }
  });

  const posts: [number, number][] = [
    [-W / 2, -D / 2],
    [W / 2, -D / 2],
    [-W / 2, D / 2],
    [W / 2, D / 2],
  ];
  const T = 0.06;

  return (
    <group scale={0.66} position={[-0.25, -0.66, 0]}>
      {/* Floor */}
      <mesh position={[0, -0.015, 0]} material={mat.dark}>
        <boxGeometry args={[W + 0.2, 0.03, D + 0.2]} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.floor}>
        <planeGeometry args={[W, D]} />
      </mesh>

      {/* Truss frame */}
      {posts.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh position={[x, H / 2, z]} material={mat.truss}>
            <boxGeometry args={[T, H, T]} />
          </mesh>
          <mesh position={[x, H, z]} material={M.gold}>
            <boxGeometry args={[T * 1.5, T * 1.5, T * 1.5]} />
          </mesh>
          <mesh position={[x, 0.03, z]} material={mat.dark}>
            <boxGeometry args={[0.16, 0.06, 0.16]} />
          </mesh>
        </group>
      ))}
      {[-D / 2, D / 2].map((z) => (
        <mesh key={z} position={[0, H, z]} material={mat.truss}>
          <boxGeometry args={[W, T, T]} />
        </mesh>
      ))}
      {[-W / 2, W / 2].map((x) => (
        <mesh key={x} position={[x, H, 0]} material={mat.truss}>
          <boxGeometry args={[T, T, D]} />
        </mesh>
      ))}

      {/* Safety net on four walls and the roof */}
      <lineSegments geometry={geo.net} material={mat.net} />

      {/* Motion-capture cameras */}
      {CAMS.map((c, i) => (
        <group key={i} position={[c[0] * 0.96, c[1] - 0.08, c[2] * 0.96]} quaternion={camQuats[i]}>
          <mesh material={mat.dark}>
            <boxGeometry args={[0.11, 0.08, 0.12]} />
          </mesh>
          <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={M.glass}>
            <cylinderGeometry args={[0.022, 0.026, 0.03, 16]} />
          </mesh>
          <mesh position={[0, 0, 0.062]} material={mat.ir}>
            <ringGeometry args={[0.03, 0.042, 24]} />
          </mesh>
          <mesh position={[0, 0.06, -0.02]} material={mat.truss}>
            <cylinderGeometry args={[0.008, 0.008, 0.06, 8]} />
          </mesh>
        </group>
      ))}
      <lineSegments geometry={geo.rays} material={mat.rays} frustumCulled={false} />

      {/* Aircraft and the path it has flown */}
      <group ref={drone}>
        <MiniQuad size={0.62} omega={58} markers />
      </group>
      <primitive object={trailLine} />

      {/* Ground station */}
      <group position={[W / 2 + 0.55, 0, D / 2 - 0.5]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.5, 0]} material={mat.wood}>
          <boxGeometry args={[0.7, 0.035, 0.42]} />
        </mesh>
        {[
          [-0.31, -0.17],
          [0.31, -0.17],
          [-0.31, 0.17],
          [0.31, 0.17],
        ].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.24, z]} material={mat.truss}>
            <cylinderGeometry args={[0.012, 0.012, 0.48, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 0.53, 0.05]} material={mat.dark}>
          <boxGeometry args={[0.4, 0.016, 0.27]} />
        </mesh>
        <group position={[0, 0.535, -0.085]} rotation={[-0.28, 0, 0]}>
          <mesh position={[0, 0.13, 0]} material={mat.dark}>
            <boxGeometry args={[0.4, 0.26, 0.012]} />
          </mesh>
          <mesh position={[0, 0.13, 0.0065]} material={mat.screen}>
            <planeGeometry args={[0.37, 0.231]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
