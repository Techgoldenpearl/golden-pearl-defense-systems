"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M, carbonWeave } from "../materials";
import { Board, Chip, Chips2T, Crystal, JstSh, PM, Pulses, TactSwitch, Wire, chipLabel, rot2, route, type BoardPainter, type P2 } from "./pcb";

/**
 * GNSS + compass puck on a carbon mast. Authored in millimetres with the
 * receiver board's top surface at y = 0; x right, z toward the viewer.
 */

const R_PCB = 27.5;
const ANT = 25; // ceramic patch antenna, square
const CYCLE = 14; // seconds: closed, open, acquire, fix, close
const LIFT = 26; // how far the radome rises (mm)
const SATS = 6;

const LEDS = Array.from({ length: 8 }, (_, k) => {
  const a = ((22.5 + 45 * k) * Math.PI) / 180;
  return { x: Math.cos(a) * 24.6, z: Math.sin(a) * 24.6, rot: -(a + Math.PI / 2) };
});
const SCREWS: P2[] = [
  [18.9, -14.8],
  [-18.9, 14.8],
  [-18.9, -14.8],
];
const CAPS: [number, number, number?][] = [
  [7.8, -16.2, Math.PI / 2],
  [10, -16.2, Math.PI / 2],
  [-9.5, 17],
  [-9.5, 19.5],
  [9.5, 17],
  [9.5, 19.5],
  [-16, -9.5],
  [-19, -9.2],
  [-15.5, 0.5, Math.PI / 2],
  [-15.2, 9.5],
  [-19.5, 10.2],
  [15.5, -1, Math.PI / 2],
  [15.5, 2, Math.PI / 2],
  [22, -3.5],
];
const CAN = { x: 0, z: 19.5, w: 12, d: 9 };
const MCU: P2 = [-19.5, 5];
const MAG: P2 = [-19, -4];
const CONN = { x: 0, z: -22.6 };

/** Nets that carry animated data pulses once the receiver is running. */
const DATA_PATHS: P2[][] = [
  [[-6, 19.5], ...route([-8.5, 19.5], [-17, 8.2]).slice(1)],
  [[-17, 2], ...route([-16.8, -0.5], [-3, -19.6]).slice(1)],
];

function paint(p: BoardPainter) {
  // Ground plane under the antenna, fenced with stitching vias
  p.pour([
    [-14.4, -14.4],
    [14.4, -14.4],
    [14.4, 14.4],
    [-14.4, 14.4],
  ]);
  for (let k = -6; k <= 6; k++) {
    const o = k * 2.25;
    p.via(o, -13.7, 0.3);
    p.via(o, 13.7, 0.3);
    p.via(-13.7, o, 0.3);
    p.via(13.7, o, 0.3);
  }
  // Shield-contact land around the rim
  p.ring(0, 0, 26.75, 0.9);

  // Routing
  DATA_PATHS.forEach((t) => p.trace(t, 0.25));
  p.trace(
    [
      [3, 12.6],
      [3, 15.2],
    ],
    0.5,
  );
  p.trace(route([-17.5, -4], [-17.2, 2.4]), 0.2);
  p.trace(route([6, 19.5], [16.4, -4.8]), 0.2);
  p.trace(route([17, 9.8], [19.2, 7.6]), 0.2);
  for (let i = 0; i < 6; i++) p.trace(route([-17 + i * 0.4, 7.6], [2.5 - i, -20]), 0.18);
  // Status LED chain runs round the rim
  p.trace(
    Array.from({ length: 49 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      return [Math.cos(a) * 23.4, Math.sin(a) * 23.4] as P2;
    }),
    0.2,
  );

  // Loose vias
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 15 + rnd() * 9.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 14.6 && Math.abs(z) < 14.6) continue;
    p.via(x, z, 0.26);
  }

  // Footprints
  SCREWS.forEach(([x, z]) => p.disc(x, z, 2.5));
  LEDS.forEach((l) => {
    for (const s of [-1, 1]) {
      const [dx, dz] = rot2(s * 0.75, 0, l.rot);
      p.pad(l.x + dx, l.z + dz, 0.6, 0.95, { finish: "tin", rot: l.rot });
    }
  });
  CAPS.forEach(([x, z, r = 0]) => {
    for (const s of [-1, 1]) {
      const [dx, dz] = rot2(s * 0.75, 0, r);
      p.pad(x + dx, z + dz, 0.75, 1.0, { finish: "tin", rot: r });
    }
  });
  // Shield can frame
  p.pad(CAN.x, CAN.z - CAN.d / 2, CAN.w + 0.8, 0.8, { finish: "tin" });
  p.pad(CAN.x, CAN.z + CAN.d / 2, CAN.w + 0.8, 0.8, { finish: "tin" });
  p.pad(CAN.x - CAN.w / 2, CAN.z, 0.8, CAN.d + 0.8, { finish: "tin" });
  p.pad(CAN.x + CAN.w / 2, CAN.z, 0.8, CAN.d + 0.8, { finish: "tin" });
  p.pad(MCU[0], MCU[1], 5.5, 5.5, { finish: "tin", r: 0.25 });
  p.pad(MAG[0], MAG[1], 3.5, 3.5, { finish: "tin", r: 0.2 });
  p.pad(18, -6, 3.6, 2.9, { finish: "tin", r: 0.2 });
  p.disc(20, 4, 3.9, "tin");
  p.pad(17.5, 12, 3.6, 4.6, { finish: "tin", r: 0.2 });
  for (let i = 0; i < 6; i++) p.pad(CONN.x + (i - 2.5), CONN.z + 2.6, 0.55, 1.3, { finish: "tin" });
  for (const k of [-1, 1]) p.pad(CONN.x + k * 4.25, CONN.z - 0.9, 1.1, 2.0, { finish: "tin" });

  // Silkscreen
  p.silkText("GOLDEN PEARL", -12.6, -16.5, 0.95);
  p.silkText("GP-GNSS M10", -12.3, -18.7, 0.78);
  p.silkText("CAN / UART", 0, -18.4, 0.6);
  p.silkText("N", 14.2, -19.6, 1.0);
  p.silkLine(
    [
      [13.4, -21.2],
      [14.2, -22.6],
      [15.0, -21.2],
    ],
    0.16,
  );
  p.silkText("SAFETY", 17.5, 15.6, 0.55);
  p.silkText("BT1", 22.2, 8.4, 0.55);
  p.silkDot(MAG[0] - 2.2, MAG[1] + 2.2, 0.18);
  p.silkDot(MCU[0] - 3.2, MCU[1] + 3.2, 0.2);
  p.silkRect(0, 0, 26.2, 26.2, 0, 0.14);
}

/** Printed top of the radome: heading arrow and product marks. */
function topDecal() {
  const S = 512;
  const el = document.createElement("canvas");
  el.width = el.height = S;
  const g = el.getContext("2d")!;
  g.fillStyle = "#15161a";
  g.fillRect(0, 0, S, S);
  g.strokeStyle = g.fillStyle = "#c9a244";
  g.lineWidth = 4;
  g.beginPath();
  g.arc(S / 2, S / 2, S * 0.46, 0, Math.PI * 2);
  g.stroke();
  // Heading arrow (points to the far side: the airframe's nose)
  g.beginPath();
  g.moveTo(S / 2, S * 0.1);
  g.lineTo(S * 0.62, S * 0.3);
  g.lineTo(S * 0.54, S * 0.3);
  g.lineTo(S * 0.54, S * 0.42);
  g.lineTo(S * 0.46, S * 0.42);
  g.lineTo(S * 0.46, S * 0.3);
  g.lineTo(S * 0.38, S * 0.3);
  g.closePath();
  g.fill();
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '700 54px "Arial Narrow", Arial, sans-serif';
  g.fillText("GOLDEN PEARL", S / 2, S * 0.56);
  g.fillStyle = "#b9b6ab";
  g.font = "600 40px Arial, sans-serif";
  g.fillText("GNSS  +  COMPASS", S / 2, S * 0.68);
  g.font = "600 30px Arial, sans-serif";
  g.fillText("GP-M10   L1 / L5", S / 2, S * 0.78);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const lathe = (pts: P2[], seg = 72) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

const AMBER = new THREE.Color("#ffb02e");
const GREEN = new THREE.Color("#35e06a");
const tmpA = new THREE.Color();

function buildKit() {
  const weave = carbonWeave(3, 8);
  const decal = topDecal();
  const patch = (() => {
    const h = 10.3;
    const c = 3.2; // trimmed corners give the patch its circular polarisation
    const s = new THREE.Shape();
    s.moveTo(-h + c, -h);
    s.lineTo(h, -h);
    s.lineTo(h, h - c);
    s.lineTo(h - c, h);
    s.lineTo(-h, h);
    s.lineTo(-h, -h + c);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  })();
  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

  // Link beams: one line per satellite, drawn as dashes that run down to the antenna.
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SATS * 6), 3));
  const aT = new Float32Array(SATS * 2);
  for (let i = 0; i < SATS; i++) aT[i * 2 + 1] = 1;
  beamGeo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  beamGeo.setAttribute("aLock", new THREE.BufferAttribute(new Float32Array(SATS * 2), 1));
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() } },
    vertexShader: /* glsl */ `
      attribute float aT; attribute float aLock; varying float vT; varying float vLock;
      void main(){ vT = aT; vLock = aLock; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; varying float vT; varying float vLock;
      void main(){
        float dash = step(0.5, fract(vT * 9.0 - uTime * 1.8));
        float a = vLock * (0.1 + 0.75 * dash) * (0.35 + 0.65 * vT);
        gl_FragColor = vec4(uColor * (1.0 + dash * 1.6), a);
      }
    `,
  });

  return {
    geo: {
      lower: lathe([
        [0, -8],
        [22, -8],
        [28.6, -6.2],
        [30.6, -2.5],
        [30.6, 1.0],
        [28.6, 1.0],
        [28.6, -1.7],
      ]),
      radome: lathe([
        [28.9, 2.6],
        [30.6, 2.6],
        [30.6, 5.6],
        [29.6, 9.6],
        [26.2, 12.7],
        [20.2, 14.5],
        [14, 15],
        [0, 15],
      ]),
      patch,
      beam: beamGeo,
    },
    mat: {
      shell: std({ color: "#17181c", roughness: 0.78, metalness: 0.05, side: THREE.DoubleSide }),
      decal: std({ map: decal, roughness: 0.7, metalness: 0.05 }),
      ceramic: std({ color: "#d3cebe", roughness: 0.55 }),
      silver: std({ color: "#c6c8cd", roughness: 0.45, metalness: 0.9 }),
      foam: std({ color: "#101012", roughness: 0.95 }),
      carbon: new THREE.MeshPhysicalMaterial({ map: weave, roughness: 0.42, metalness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.2 }),
      alu: std({ color: "#3a3d46", roughness: 0.34, metalness: 0.92 }),
      solar: std({ color: "#0e1838", roughness: 0.25, metalness: 0.7 }),
      diffuser: new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
      leds: LEDS.map(() => new THREE.MeshBasicMaterial({ toneMapped: false })),
      waves: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })),
      beam: beamMat,
    },
    textures: [weave, decal],
  };
}

/** Navigation satellite: foil-wrapped bus, two solar wings, antenna farm facing the ground. */
function Satellite({ solar }: { solar: THREE.Material }) {
  return (
    <group>
      <mesh material={M.gold}>
        <boxGeometry args={[4.2, 5, 4.2]} />
      </mesh>
      {[-1, 1].map((k) => (
        <group key={k}>
          <mesh position={[k * 3, 0, 0]} material={PM.steel}>
            <boxGeometry args={[1.8, 0.4, 0.4]} />
          </mesh>
          <mesh position={[k * 8.6, 0, 0]} material={solar}>
            <boxGeometry args={[9.4, 0.25, 4.4]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -3.3, 0]} material={PM.can}>
        <cylinderGeometry args={[1.9, 0.9, 1.6, 16]} />
      </mesh>
    </group>
  );
}

export default function GpsModule({ bare = false }: { /** Puck only: no mast, harness or satellites. Used in the stack view. */ bare?: boolean }) {
  const kit = useMemo(buildKit, []);
  const { geo, mat } = kit;
  const canLabel = useMemo(() => chipLabel(["GP-M10", "GNSS  L1+L5"], CAN.w / CAN.d, { bg: "#b7bac2", fg: "#33353b", dot: false }), []);

  const radome = useRef<THREE.Group>(null);
  const sats = useRef<(THREE.Group | null)[]>([]);
  const waves = useRef<(THREE.Mesh | null)[]>([]);

  const orbits = useMemo(
    () =>
      Array.from({ length: SATS }, (_, i) => ({
        a: (i / SATS) * Math.PI * 2 + 0.4,
        r: 38 + (i % 3) * 8,
        h: 40 + ((i * 2) % 3) * 6,
        speed: (i % 2 ? 1 : -1) * (0.05 + (i % 3) * 0.02),
      })),
    [],
  );

  useEffect(
    () => () => {
      Object.values(kit.geo).forEach((g) => g.dispose());
      Object.values(kit.mat)
        .flat()
        .forEach((m) => m.dispose());
      kit.textures.forEach((t) => t.dispose());
    },
    [kit],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const sm = THREE.MathUtils.smoothstep;

    // Radome lifts clear, then reseats.
    const lift = sm(p, 2, 3.5) - sm(p, 10.8, 12.2);
    if (radome.current) {
      radome.current.position.y = lift * (bare ? 11 : LIFT); // stay clear of the deck above in the stack view
      radome.current.rotation.y = lift * 0.5;
    }

    // Satellites are acquired one at a time; four or more gives a position fix.
    const locks = THREE.MathUtils.clamp((p - 3.6) / 0.62, 0, SATS) * (1 - sm(p, 12.8, 13.7));
    const fix = sm(locks, 3.6, 4.3);

    // Status lights: amber chase while searching, steady green on fix.
    mat.leds.forEach((m, k) => {
      const chase = Math.max(0, 1 - (((t * 7 - k) % 8) + 8) % 8 / 3);
      m.color.copy(AMBER).multiplyScalar((0.08 + chase * 4) * (1 - fix));
      m.color.add(tmpA.copy(GREEN).multiplyScalar(fix * (3 + Math.sin(t * 3) * 0.5)));
    });
    mat.diffuser.color.copy(AMBER).multiplyScalar((0.9 + Math.sin(t * 4) * 0.5) * (1 - fix));
    mat.diffuser.color.add(tmpA.copy(GREEN).multiplyScalar(fix * 2.1));

    // Satellites drift overhead; each locked one links down to the patch antenna.
    const pos = geo.beam.attributes.position as THREE.BufferAttribute;
    const lock = geo.beam.attributes.aLock as THREE.BufferAttribute;
    orbits.forEach((o, i) => {
      const a = o.a + t * o.speed;
      const x = Math.cos(a) * o.r;
      const z = Math.sin(a) * o.r;
      const g = sats.current[i];
      if (g) {
        g.position.set(x, o.h, z);
        g.rotation.y = -a;
      }
      const l = THREE.MathUtils.clamp(locks - i, 0, 1);
      pos.setXYZ(i * 2, x, o.h - 4, z);
      pos.setXYZ(i * 2 + 1, 0, 4.4, 0);
      lock.setX(i * 2, l);
      lock.setX(i * 2 + 1, l);
    });
    pos.needsUpdate = true;
    lock.needsUpdate = true;
    mat.beam.uniforms.uTime.value = t;
    mat.beam.uniforms.uColor.value.copy(AMBER).lerp(GREEN, fix);

    // Position solution pulses out from the antenna once fixed.
    waves.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.5 + i / 3) % 1;
      m.scale.setScalar(6 + k * 22);
      m.position.y = 4.6 + k * 16;
      mat.waves[i].opacity = (1 - k) * 0.6 * fix * lift;
      mat.waves[i].color.copy(GREEN).multiplyScalar(2);
    });
  });

  return (
    <group scale={0.031}>
      <group position={[0, bare ? 8 : 4, 0]}>
        {/* Lower housing with the light ring on its rim */}
        <mesh geometry={geo.lower} material={mat.shell} />
        <mesh position={[0, 1.8, 0]} material={mat.diffuser}>
          <cylinderGeometry args={[30.3, 30.3, 1.6, 72, 1, true]} />
        </mesh>

        {/* Receiver board */}
        <Board w={R_PCB * 2} d={R_PCB * 2} r={R_PCB} holes={SCREWS.map(([x, z]) => ({ x, z, r: 1.2 }))} paint={paint}>
          {/* Ceramic patch antenna on its foam pad */}
          <mesh position={[0, 0.15, 0]} material={mat.foam}>
            <boxGeometry args={[ANT - 1, 0.3, ANT - 1]} />
          </mesh>
          <mesh position={[0, 2.3, 0]} material={mat.ceramic}>
            <boxGeometry args={[ANT, 4, ANT]} />
          </mesh>
          <mesh geometry={geo.patch} position={[0, 4.32, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.silver} />
          <mesh position={[3, 4.36, -3]} scale={[1, 0.4, 1]} material={PM.tin}>
            <sphereGeometry args={[1.0, 16, 12]} />
          </mesh>

          {/* Receiver under its RF shield */}
          <mesh position={[CAN.x, 1.25, CAN.z]} material={PM.can}>
            <boxGeometry args={[CAN.w, 2.4, CAN.d]} />
          </mesh>
          <mesh position={[CAN.x, 2.46, CAN.z]} rotation={[-Math.PI / 2, 0, 0]} material={canLabel}>
            <planeGeometry args={[CAN.w * 0.9, CAN.d * 0.86]} />
          </mesh>

          <Chip x={MCU[0]} z={MCU[1]} w={5} d={5} h={0.85} lines={["GP32", "CAN"]} />
          <Chip x={MAG[0]} z={MAG[1]} w={3} d={3} h={0.9} lines={["GP58", "MAG"]} />
          <Crystal x={18} z={-6} />
          <TactSwitch x={17.5} z={12} />
          {/* Backup cell keeps the almanac for a fast restart */}
          <mesh position={[20, 1.1, 4]} material={PM.steel}>
            <cylinderGeometry args={[3.4, 3.4, 2.0, 32]} />
          </mesh>
          <mesh position={[20, 2.14, 4]} material={PM.can}>
            <cylinderGeometry args={[2.7, 2.7, 0.1, 32]} />
          </mesh>
          <Chips2T items={CAPS} />

          {LEDS.map((l, k) => (
            <group key={k} position={[l.x, 0, l.z]} rotation={[0, l.rot, 0]}>
              <mesh position={[0, 0.3, 0]} material={mat.leds[k]}>
                <boxGeometry args={[1.0, 0.55, 0.8]} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.65, 0.22, 0]} material={PM.tin}>
                  <boxGeometry args={[0.32, 0.42, 0.82]} />
                </mesh>
              ))}
            </group>
          ))}

          {SCREWS.map(([x, z]) => (
            <group key={`${x}${z}`} position={[x, 0, z]}>
              <mesh position={[0, 0.6, 0]} material={PM.steel}>
                <cylinderGeometry args={[2, 2, 1.2, 20]} />
              </mesh>
              <mesh position={[0, 1.21, 0]} rotation={[-Math.PI / 2, 0, 0]} material={PM.cavity}>
                <circleGeometry args={[0.95, 6]} />
              </mesh>
            </group>
          ))}

          {/* Harness connector, plug and leads */}
          <JstSh x={CONN.x} z={CONN.z} rot={Math.PI} pins={6} />
          <mesh position={[0, 1.45, -25.6]} material={PM.nylon}>
            <boxGeometry args={[7, 2.1, 2.6]} />
          </mesh>
          {["#a81218", "#0d0d0f", "#d7b21a", "#1f8a3a", "#d8d8d8", "#0d0d0f"].map((_, i) => (
            <mesh key={i} position={[(i - 2.5) * 1.0, 1.5, -27.6]} rotation={[Math.PI / 2, 0, 0]} material={i === 0 ? PM.silRed : i % 2 ? PM.silBlack : PM.nylon}>
              <cylinderGeometry args={[0.36, 0.36, 2.4, 8]} />
            </mesh>
          ))}

          <Pulses paths={DATA_PATHS} speed={18} size={[1.0, 0.07, 0.26]} y={0.08} rest={10} color="#6dffa0" />
        </Board>

        {!bare && (
          <>
        {/* Cable gland and harness down the mast */}
        <mesh position={[0, 1.8, -29.7]} material={PM.rubber}>
          <boxGeometry args={[7.4, 1.5, 3.2]} />
        </mesh>
        <Wire
          points={[
            [0, 1.8, -31],
            [0, 1.0, -34.5],
            [0, -5, -36.5],
            [0, -13, -30],
            [0, -20, -15],
            [0, -27, -7.4],
            [0, -34, -6.7],
            [0, -41, -6.7],
          ]}
          r={1.5}
          material={PM.silBlack}
        />
        {[-27, -37].map((y) => (
          <mesh key={y} position={[0, y, -1.2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.22, 1]} material={PM.rubber}>
            <torusGeometry args={[6.1, 0.4, 8, 32]} />
          </mesh>
        ))}

        {/* Mast: top plate, carbon tube, folding base */}
        <mesh position={[0, -9.2, 0]} material={mat.alu}>
          <cylinderGeometry args={[15, 13, 2.4, 40]} />
        </mesh>
        <mesh position={[0, -25.5, 0]} material={mat.carbon}>
          <cylinderGeometry args={[5, 5, 31, 32]} />
        </mesh>
        <mesh position={[0, -46, 0]} material={mat.alu}>
          <cylinderGeometry args={[8, 8, 11, 32]} />
        </mesh>
        <mesh position={[0, -46, 0]} rotation={[0, 0, Math.PI / 2]} material={M.gold}>
          <cylinderGeometry args={[2.1, 2.1, 17.5, 6]} />
        </mesh>
        <mesh position={[0, -53, 0]} material={mat.alu}>
          <boxGeometry args={[30, 3, 30]} />
        </mesh>
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz]) => (
          <mesh key={`${sx}${sz}`} position={[sx * 11.5, -51.1, sz * 11.5]} material={PM.steel}>
            <cylinderGeometry args={[1.9, 1.9, 1.2, 6]} />
          </mesh>
        ))}

          </>
        )}

        {/* Radome */}
        <group ref={radome}>
          <mesh geometry={geo.radome} material={mat.shell} />
          <mesh position={[0, 15.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.decal}>
            <circleGeometry args={[13.6, 48]} />
          </mesh>
        </group>

        {/* Position pulses */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              waves.current[i] = el;
            }}
            rotation={[-Math.PI / 2, 0, 0]}
            material={mat.waves[i]}
          >
            <ringGeometry args={[0.96, 1, 64]} />
          </mesh>
        ))}

        {/* Constellation and its downlinks */}
        {!bare && orbits.map((_, i) => (
          <group
            key={i}
            ref={(el) => {
              sats.current[i] = el;
            }}
          >
            <Satellite solar={mat.solar} />
          </group>
        ))}
        {!bare && <lineSegments geometry={geo.beam} material={mat.beam} frustumCulled={false} />}
      </group>
    </group>
  );
}
