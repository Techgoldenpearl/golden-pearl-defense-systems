"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { Effects, StudioLights } from "./Rig";
import { M } from "./materials";
import { useInView } from "@/lib/useInView";

const PEARL = new THREE.Vector3(0, 2.1, 0);
const GOLD = new THREE.Color("#ffc94a");
const RED = new THREE.Color("#ff4a2c");
const SEG = 56;

/* ------------------------------------------------------------------ */
/* Radar floor                                                         */
/* ------------------------------------------------------------------ */

function RadarGround() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#d4a437") } },
        vertexShader: /* glsl */ `
          varying vec2 vP;
          void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform vec3 uColor; varying vec2 vP;
          float gridLine(float v, float w){
            float f = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-5);
            return 1.0 - min(f / w, 1.0);
          }
          void main(){
            float r = length(vP);
            float a = atan(vP.y, vP.x);
            float rings  = gridLine(r / 2.5, 1.1);
            float spokes = gridLine(a / (3.14159265 / 6.0), 1.1) * smoothstep(1.0, 3.0, r);
            float grid   = max(gridLine(vP.x, 0.9), gridLine(vP.y, 0.9)) * 0.22;
            float sw     = fract((a - uTime * 0.55) / 6.2831853);
            float sweep  = pow(sw, 7.0) * (1.0 - smoothstep(0.97, 1.0, sw));
            float pulseR = mod(uTime * 3.2, 30.0);
            float pulse  = (1.0 - smoothstep(0.0, 0.5, abs(r - pulseR))) * 0.4;
            float fade   = 1.0 - smoothstep(4.0, 30.0, r);
            float lines  = rings * 0.5 + spokes * 0.26 + grid * 0.6;
            float alpha  = (lines * (1.0 + sweep * 1.8) + sweep * 0.04 + pulse) * fade;
            gl_FragColor = vec4(uColor * (1.0 + sweep * 1.6 + pulse * 1.5), alpha * 0.8);
          }
        `,
      }),
    [],
  );
  useFrame((s) => {
    mat.uniforms.uTime.value = s.clock.elapsedTime;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={mat}>
      <planeGeometry args={[70, 70]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* The circuit on the pearl                                            */
/* ------------------------------------------------------------------ */

const PEARL_R = 0.95;

/** Shared between the pearl's parts: where the energy sweep is this frame. */
type Sweep = { k: number; worldY: number; worldW: number };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Lays out PCB-style traces on a latitude/longitude grid round the pearl: straight runs and 45° bends, never
 * crossing, each ending in a via. Seeded, so the pattern is the same on every visit.
 */
function circuitLayout() {
  const rnd = mulberry32(11);
  const COLS = 30, ROWS = 11, STEP = 12, LAT0 = -60;
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const key = (c: number, r: number) => `${((c % COLS) + COLS) % COLS},${r}`;
  const used = new Set<string>();
  const traces: [number, number][][] = [];
  for (let attempt = 0; attempt < 900 && traces.length < 36; attempt++) {
    let c = Math.floor(rnd() * COLS), r = Math.floor(rnd() * ROWS);
    if (used.has(key(c, r))) continue;
    const path: [number, number][] = [[c, r]];
    const mine = new Set([key(c, r)]);
    let dir = Math.floor(rnd() * 8);
    const legs = 2 + Math.floor(rnd() * 3);
    for (let l = 0; l < legs; l++) {
      if (l > 0) dir = (dir + (rnd() < 0.5 ? 1 : -1) * (rnd() < 0.65 ? 1 : 2) + 8) % 8;
      const len = 1 + Math.floor(rnd() * 3);
      let moved = 0;
      for (let k = 0; k < len; k++) {
        const [dc, dr] = DIRS[dir];
        const nc = c + dc, nr = r + dr;
        if (nr < 0 || nr >= ROWS) break;
        const kk = key(nc, nr);
        if (used.has(kk) || mine.has(kk)) break;
        if (dc && dr) {
          // Two diagonals through the same cell would cross
          const dk = "d" + key(Math.min(c, nc), Math.min(r, nr));
          if (used.has(dk) || mine.has(dk)) break;
          mine.add(dk);
        }
        c = nc;
        r = nr;
        mine.add(kk);
        path.push([c, r]);
        moved++;
      }
      if (!moved) break;
    }
    if (path.length < 3) continue;
    mine.forEach((k) => used.add(k));
    traces.push(path);
  }
  const toVec = ([c, r]: [number, number], radius: number) => {
    const lon = ((c * STEP + 3) * Math.PI) / 180, lat = ((LAT0 + r * STEP) * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)).multiplyScalar(radius);
  };
  return { traces, toVec };
}

const CIRCUIT_VERTEX = /* glsl */ `
  attribute float aD; attribute float aL; attribute float aS; attribute vec2 aUV;
  varying float vD; varying float vL; varying float vS; varying vec2 vUV; varying float vWy;
  void main(){ vD = aD; vL = aL; vS = aS; vUV = aUV; vWy = (modelMatrix * vec4(position, 1.0)).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/**
 * How far along its trace the pulse has run, in scene units. Each trace has its own speed and a pause before the
 * next pulse, so the pearl never flashes all at once. Shared by traces and vias.
 */
const PULSE = /* glsl */ `
  uniform float uTime; uniform float uSweepY; uniform float uSweepW; varying float vWy;
  float sweepHere(){ return exp(-pow((vWy - uSweepY) / uSweepW, 2.0)); }
  float head(float len, float seed){
    float period = len + 0.8 + seed * 1.8;
    return mod(uTime * (0.42 + seed * 0.34) + seed * 17.0, period);
  }
  const vec3 GROOVE = vec3(0.12, 0.07, 0.012);
  const vec3 HOT = vec3(1.0, 0.74, 0.32) * 3.8;
`;

/** Etched traces and vias over the pearl, with light running along them; the whole shell turns slowly. */
function CircuitShell({ sweep }: { sweep: RefObject<Sweep> }) {
  const spin = useRef<THREE.Group>(null);
  const { traceGeo, viaGeo, traceMat, viaMat } = useMemo(() => {
    const { traces, toVec } = circuitLayout();
    const rnd = mulberry32(5);
    const W = 0.032, VIA = 0.06, RT = PEARL_R * 1.007, RV = PEARL_R * 1.009;
    const tp: number[] = [], tD: number[] = [], tL: number[] = [], tS: number[] = [], tUV: number[] = [], tI: number[] = [];
    const vp: number[] = [], vD: number[] = [], vL: number[] = [], vS: number[] = [], vUV: number[] = [], vI: number[] = [];

    /** A via: a square that the shader cuts into a ringed pad. `along` is where on its trace it sits. */
    const via = (centre: THREE.Vector3, along: number, len: number, seed: number) => {
      const n = centre.clone().normalize();
      const u = new THREE.Vector3(0, 1, 0).cross(n);
      if (u.lengthSq() < 1e-4) u.set(1, 0, 0);
      u.normalize();
      const v = n.clone().cross(u).normalize();
      const c = n.multiplyScalar(RV), base = vp.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const p = c.clone().addScaledVector(u, a * VIA).addScaledVector(v, b * VIA);
        vp.push(p.x, p.y, p.z);
        vD.push(along);
        vL.push(len);
        vS.push(seed);
        vUV.push(a, b);
      }
      vI.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    for (const path of traces) {
      const seed = rnd();
      // Sample each leg finely so the trace hugs the sphere
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < path.length - 1; i++) {
        const [c0, r0] = path[i], [c1, r1] = path[i + 1];
        for (let k = 0; k < 6; k++) pts.push(toVec([c0 + ((c1 - c0) * k) / 6, r0 + ((r1 - r0) * k) / 6], RT));
      }
      pts.push(toVec(path[path.length - 1], RT));
      let len = 0;
      const dist = pts.map((p, i) => (i ? (len += p.distanceTo(pts[i - 1])) : 0));
      const base = tp.length / 3;
      pts.forEach((p, i) => {
        const n = p.clone().normalize();
        const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
        const t = next.clone().sub(prev).normalize();
        // Mitre at the bends, so a corner keeps the full width
        const scale = i > 0 && i < pts.length - 1 ? 1 / Math.max(0.6, t.dot(p.clone().sub(prev).normalize())) : 1;
        const side = n.clone().cross(t).normalize().multiplyScalar((W / 2) * scale);
        for (const sgn of [1, -1]) {
          const q = p.clone().addScaledVector(side, sgn);
          tp.push(q.x, q.y, q.z);
          tD.push(dist[i]);
          tL.push(len);
          tS.push(seed);
          tUV.push(0, sgn);
        }
        if (i < pts.length - 1) {
          const a = base + i * 2;
          tI.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      via(pts[0], 0, len, seed);
      via(pts[pts.length - 1], len, len, seed);
    }

    const build = (pos: number[], idx: number[], attrs: Record<string, [number[], number]>) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      for (const [k, [arr, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.Float32BufferAttribute(arr, size));
      g.setIndex(idx);
      return g;
    };
    const traceGeo = build(tp, tI, { aD: [tD, 1], aL: [tL, 1], aS: [tS, 1], aUV: [tUV, 2] });
    const viaGeo = build(vp, vI, { aD: [vD, 1], aL: [vL, 1], aS: [vS, 1], aUV: [vUV, 2] });

    const uniforms = { uTime: { value: 0 }, uSweepY: { value: 0 }, uSweepW: { value: 1 } };
    const common = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: CIRCUIT_VERTEX, uniforms };
    const traceMat = new THREE.ShaderMaterial({
      ...common,
      fragmentShader: /* glsl */ `
        varying float vD; varying float vL; varying float vS; varying vec2 vUV;
        ${PULSE}
        void main(){
          float edge = 1.0 - smoothstep(0.55, 1.0, abs(vUV.y));
          float d = head(vL, vS) - vD; // how far behind the head this point is
          float pulse = step(0.0, d) * pow(max(0.0, 1.0 - d / 0.42), 1.6);
          // A thin lit core down the middle of the groove, so the circuit reads as live between pulses
          float core = (1.0 - smoothstep(0.0, 0.32, abs(vUV.y))) * 0.55;
          vec3 col = mix(GROOVE + vec3(1.0, 0.7, 0.26) * core, HOT, max(pulse, sweepHere() * 0.7));
          gl_FragColor = vec4(col, edge * max(0.9, pulse));
        }`,
    });
    const viaMat = new THREE.ShaderMaterial({
      ...common,
      fragmentShader: /* glsl */ `
        varying float vD; varying float vL; varying float vS; varying vec2 vUV;
        ${PULSE}
        void main(){
          float r = length(vUV);
          if (r > 1.0) discard;
          float since = head(vL, vS) - vD; // the via lights as the pulse leaves it (start) or arrives (end)
          float glow = max(step(0.0, since) * (1.0 - smoothstep(0.0, 0.45, since)), sweepHere());
          float ring = smoothstep(1.0, 0.86, r) * smoothstep(0.42, 0.56, r);
          // A dark ring round a small gold eye that flares as the pulse passes
          float eye = 1.0 - smoothstep(0.26, 0.36, r);
          vec3 pad = mix(GROOVE, mix(vec3(0.95, 0.7, 0.24), HOT, glow), eye);
          gl_FragColor = vec4(mix(pad, GROOVE, ring), smoothstep(1.0, 0.86, r));
        }`,
    });
    return { traceGeo, viaGeo, traceMat, viaMat };
  }, []);

  useEffect(
    () => () => {
      traceGeo.dispose();
      viaGeo.dispose();
      traceMat.dispose();
      viaMat.dispose();
    },
    [traceGeo, viaGeo, traceMat, viaMat],
  );

  useFrame((st) => {
    traceMat.uniforms.uTime.value = st.clock.elapsedTime;
    traceMat.uniforms.uSweepY.value = sweep.current.worldY;
    traceMat.uniforms.uSweepW.value = sweep.current.worldW;
    if (spin.current) spin.current.rotation.y = st.clock.elapsedTime * 0.14;
  });

  return (
    <group rotation={[0.32, 0, -0.18]}>
      <group ref={spin}>
        <mesh geometry={traceGeo} material={traceMat} renderOrder={2} />
        <mesh geometry={viaGeo} material={viaMat} renderOrder={3} />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* The pearl and its reticle (echoes the company mark)                 */
/* ------------------------------------------------------------------ */

/** Polished gold with a clear lacquer and a faint pearly shimmer that shifts as it turns. */
function usePearlMaterials() {
  const mats = useMemo(() => {
    const body = new THREE.MeshPhysicalMaterial({
      color: "#d9a63c",
      metalness: 1,
      roughness: 0.21,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      iridescence: 0.14,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [260, 420],
      envMapIntensity: 1.1,
    });
    const fresnel = (side: THREE.Side, frag: string) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side,
        uniforms: { uColor: { value: new THREE.Color("#ffb648") }, uBreath: { value: 1 } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: frag,
      });
    // A soft aura just outside the silhouette (drawn on the back of a larger shell)
    const aura = fresnel(
      THREE.BackSide,
      /* glsl */ `
        uniform vec3 uColor; uniform float uBreath; varying vec3 vN; varying vec3 vV;
        void main(){
          float d = -dot(normalize(vN), normalize(vV));
          float a = pow(smoothstep(0.0, 0.62, d), 3.4) * uBreath * 0.6;
          gl_FragColor = vec4(uColor * a * 1.4, a);
        }`,
    );
    // Light catching the edge of the pearl itself
    const rim = fresnel(
      THREE.FrontSide,
      /* glsl */ `
        uniform vec3 uColor; uniform float uBreath; varying vec3 vN; varying vec3 vV;
        void main(){
          float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 4.0) * uBreath * 0.7;
          gl_FragColor = vec4(uColor * f, f);
        }`,
    );
    return { body, aura, rim };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

/**
 * Two tilted orbits round the pearl, each carrying a pair of bright beads with a fading wake: the pearl as the
 * core of the system.
 */
function Orbits() {
  const ORBITS = useMemo(
    () => [
      { r: 1.27, tilt: [1.16, 0.32, 0] as const, speed: 0.95 },
      { r: 1.33, tilt: [-0.95, 0.85, 0.35] as const, speed: -0.72 },
    ],
    [],
  );
  const mats = useMemo(
    () =>
      ORBITS.map(
        () =>
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            uniforms: { uAngle: { value: 0 }, uColor: { value: new THREE.Color("#ffc65a") } },
            vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
            fragmentShader: /* glsl */ `
              uniform float uAngle; uniform vec3 uColor; varying vec2 vP;
              void main(){
                float a = atan(vP.y, vP.x);
                float wake = 0.0;
                for (int k = 0; k < 2; k++) {
                  float behind = fract((uAngle + float(k) * 3.14159265 - a) / 6.2831853);
                  wake = max(wake, pow(1.0 - behind, 9.0));
                }
                gl_FragColor = vec4(uColor * (0.7 + wake * 3.4), 0.2 + wake);
              }`,
          }),
      ),
    [ORBITS],
  );
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const beads = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    ORBITS.forEach((o, i) => {
      const angle = t * o.speed;
      mats[i].uniforms.uAngle.value = o.speed < 0 ? -angle + Math.PI : angle;
      for (let k = 0; k < 2; k++) {
        const b = beads.current[i * 2 + k];
        const a = mats[i].uniforms.uAngle.value + k * Math.PI;
        if (b) b.position.set(Math.cos(a) * o.r, Math.sin(a) * o.r, 0);
      }
    });
  });

  return (
    <>
      {ORBITS.map((o, i) => (
        <group key={i} rotation={o.tilt as unknown as THREE.Euler}>
          <mesh material={mats[i]} scale={o.speed < 0 ? [-1, 1, 1] : [1, 1, 1]}>
            <ringGeometry args={[o.r - 0.009, o.r + 0.009, 160]} />
          </mesh>
          {[0, 1].map((k) => (
            <mesh
              key={k}
              ref={(el) => {
                beads.current[i * 2 + k] = el;
              }}
              material={M.glowHot}
              scale={o.speed < 0 ? [-1, 1, 1] : [1, 1, 1]}
            >
              <sphereGeometry args={[0.026, 12, 10]} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
}

const SWEEP_CYCLE = 4.6; // seconds from one sweep to the next

/**
 * A band of light that climbs the pearl every few seconds and lights a honeycomb on the shell as it passes.
 * The circuit under it brightens too (see CircuitShell).
 */
function EnergySweep({ sweep }: { sweep: RefObject<Sweep> }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uK: { value: 0 }, uColor: { value: new THREE.Color("#ffc258") } },
        vertexShader: /* glsl */ `
          varying vec3 vN; varying vec3 vV; varying vec3 vP;
          void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position / ${PEARL_R.toFixed(3)}; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: /* glsl */ `
          uniform float uK; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying vec3 vP;
          float hexDist(vec2 p){ p = abs(p); return max(dot(p, normalize(vec2(1.0, 1.732))), p.x); }
          void main(){
            float y = -1.2 + uK * 2.4;
            float band = exp(-pow((vP.y - y) / 0.17, 2.0));
            if (band < 0.01) discard;
            // Honeycomb laid over longitude and latitude
            float lon = atan(vP.z, vP.x), lat = asin(clamp(vP.y, -1.0, 1.0));
            vec2 h = vec2(lon * 5.5, lat * 6.4);
            vec2 r = vec2(1.0, 1.732);
            vec2 a = mod(h, r) - r * 0.5, b = mod(h - r * 0.5, r) - r * 0.5;
            vec2 g = dot(a, a) < dot(b, b) ? a : b;
            float edge = smoothstep(0.4, 0.5, hexDist(g));
            float fres = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 1.4);
            float fade = 1.0 - smoothstep(0.84, 1.0, uK);
            float al = band * (0.18 + edge * 0.85) * (0.45 + fres) * fade;
            gl_FragColor = vec4(uColor * al * 2.4, al);
          }`,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    mat.uniforms.uK.value = sweep.current.k;
  });
  return (
    <mesh material={mat} renderOrder={5}>
      <sphereGeometry args={[PEARL_R * 1.03, 96, 64]} />
    </mesh>
  );
}

/** Gold motes drifting round the pearl, each twinkling to its own clock; the whole cloud turns slowly. */
function Motes({ count }: { count: number }) {
  const group = useRef<THREE.Group>(null);
  const { geo, mat } = useMemo(() => {
    const rnd = mulberry32(23);
    const pos = new Float32Array(count * 3), phase = new Float32Array(count), size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = PEARL_R * (1.3 + rnd() * 1.1);
      const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.cos(ph) * 0.8;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      phase[i] = rnd();
      size[i] = 2.2 + rnd() * 4.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color("#ffc96a") }, uDpr: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aPhase; attribute float aSize; uniform float uTime; uniform float uDpr; varying float vA;
        void main(){
          vec3 p = position;
          p.y += sin(uTime * 0.7 + aPhase * 6.2831) * 0.09;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float tw = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 1.6 + aPhase * 6.2831), 2.0);
          vA = tw;
          gl_PointSize = aSize * (0.6 + tw) * uDpr * (26.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          float a = pow(1.0 - d, 2.2) * vA;
          gl_FragColor = vec4(uColor * a * 2.6, a);
        }`,
    });
    return { geo, mat };
  }, [count]);
  useEffect(
    () => () => {
      geo.dispose();
      mat.dispose();
    },
    [geo, mat],
  );
  useFrame((st) => {
    mat.uniforms.uTime.value = st.clock.elapsedTime;
    mat.uniforms.uDpr.value = st.gl.getPixelRatio();
    if (group.current) {
      group.current.rotation.y = st.clock.elapsedTime * 0.11;
      group.current.rotation.x = Math.sin(st.clock.elapsedTime * 0.23) * 0.12;
    }
  });
  return (
    <group ref={group}>
      <points geometry={geo} material={mat} frustumCulled={false} />
    </group>
  );
}

/** Rings that ripple out from the pearl, one after another, always facing the viewer. */
function Halo() {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const mats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc94a").multiplyScalar(1.6), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), []);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.26 + i / 3) % 1;
      m.scale.setScalar(PEARL_R * (1.08 + k * 1.25));
      mats[i].opacity = Math.pow(1 - k, 2.2) * 0.55;
    });
  });
  return (
    <Billboard>
      {mats.map((mat, i) => (
        <mesh
          key={i}
          ref={(el) => {
            rings.current[i] = el;
          }}
          material={mat}
        >
          <ringGeometry args={[0.985, 1, 96]} />
        </mesh>
      ))}
    </Billboard>
  );
}

function Pearl() {
  // Larger beside the headline on wide screens; on narrow ones it sits above the copy and must leave it room
  const wide = useThree((st) => st.size.width >= 1024);
  const pearl = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const reticle = useRef<THREE.Group>(null);
  const outer = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.PointLight>(null);
  const mats = usePearlMaterials();
  const sweep = useRef<Sweep>({ k: 0, worldY: 0, worldW: 1 });
  const world = useMemo(() => new THREE.Vector3(), []);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const scale = wide ? 1.22 : 1;
    if (pearl.current) {
      pearl.current.position.y = PEARL.y + Math.sin(t * 0.8) * 0.08;
      pearl.current.getWorldPosition(world);
    }
    if (body.current) body.current.rotation.y = t * 0.07;
    if (reticle.current) reticle.current.rotation.z = t * 0.12;
    if (outer.current) outer.current.rotation.z = -t * 0.2;
    // The sweep: where its band is, in pearl units and in the world, for the circuit underneath
    const k = (t % SWEEP_CYCLE) / SWEEP_CYCLE;
    sweep.current.k = k;
    sweep.current.worldY = world.y + (-1.2 + k * 2.4) * PEARL_R * scale;
    sweep.current.worldW = 0.17 * PEARL_R * scale;
    // A slow breath through the aura and the light it throws on the floor, with a kick as each sweep tops out
    const kick = Math.exp(-Math.pow((k - 0.92) / 0.05, 2));
    const breath = 0.85 + Math.sin(t * 1.1) * 0.15 + kick * 0.5;
    mats.aura.uniforms.uBreath.value = breath;
    mats.rim.uniforms.uBreath.value = 0.8 + breath * 0.2;
    if (glow.current) glow.current.intensity = 11 + breath * 4;
  });

  return (
    <group ref={pearl} position={PEARL} scale={wide ? 1.22 : 1}>
      <mesh ref={body} material={mats.body}>
        <sphereGeometry args={[PEARL_R, 128, 96]} />
      </mesh>
      <CircuitShell sweep={sweep} />
      <mesh material={mats.rim} renderOrder={4}>
        <sphereGeometry args={[PEARL_R * 1.012, 96, 64]} />
      </mesh>
      <EnergySweep sweep={sweep} />
      <mesh material={mats.aura} renderOrder={1}>
        <sphereGeometry args={[PEARL_R * 1.28, 96, 64]} />
      </mesh>
      <Orbits />
      <Halo />
      <Motes count={wide ? 140 : 90} />
      <Billboard>
        <group ref={reticle}>
          {[0, 1, 2, 3].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
              {/* Arc with a gap at each quadrant, and a tick pointing inward */}
              <mesh rotation={[0, 0, 0.12]} material={M.glowGold}>
                <ringGeometry args={[1.52, 1.54, 48, 1, 0, Math.PI / 2 - 0.24]} />
              </mesh>
              <mesh position={[1.72, 0, 0]} material={M.glowGold}>
                <planeGeometry args={[0.5, 0.018]} />
              </mesh>
            </group>
          ))}
        </group>
        <mesh ref={outer} material={M.glowSoft}>
          <ringGeometry args={[2.12, 2.128, 96, 1, 0, Math.PI * 1.5]} />
        </mesh>
      </Billboard>
      {/* Low enough that the pearl only catches a small highlight of it */}
      <pointLight ref={glow} color="#ffc56a" intensity={14} distance={9} position={[0, -1.7, 0]} />
    </group>
  );
}

/** Protective dome drawn as clean meridians and parallels. */
function ShieldDome() {
  const ref = useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => {
    const R = 9;
    const pts: number[] = [];
    const push = (a: THREE.Vector3, b: THREE.Vector3) => pts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const at = (az: number, el: number) => new THREE.Vector3(Math.cos(az) * Math.cos(el) * R, Math.sin(el) * R, Math.sin(az) * Math.cos(el) * R);
    const MER = 18;
    const PAR = 5;
    const STEPS = 48;
    for (let m = 0; m < MER; m++) {
      const az = (m / MER) * Math.PI * 2;
      for (let s = 0; s < 20; s++) push(at(az, (s / 20) * (Math.PI / 2)), at(az, ((s + 1) / 20) * (Math.PI / 2)));
    }
    for (let p = 1; p <= PAR; p++) {
      const el = (p / (PAR + 1)) * (Math.PI / 2);
      for (let s = 0; s < STEPS; s++) push(at((s / STEPS) * Math.PI * 2, el), at(((s + 1) / STEPS) * Math.PI * 2, el));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.03;
  });
  return (
    <lineSegments ref={ref} geometry={geo}>
      <lineBasicMaterial color="#d4a437" transparent opacity={0.1} depthWrite={false} />
    </lineSegments>
  );
}

/* ------------------------------------------------------------------ */
/* Engagements: threats inbound, interceptors out, flash on contact    */
/* ------------------------------------------------------------------ */

const trailShader = {
  vertexShader: /* glsl */ `
    attribute float aT; varying float vT;
    void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor; uniform float uHead; uniform float uTail; uniform float uOpacity; varying float vT;
    void main(){
      float a = smoothstep(uHead - uTail, uHead, vT) * step(vT, uHead);
      gl_FragColor = vec4(uColor * (1.0 + a * 2.5), a * uOpacity);
    }
  `,
};

function makeTrail(color: THREE.Color, tail: number) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SEG * 3), 3));
  const aT = new Float32Array(SEG);
  for (let i = 0; i < SEG; i++) aT[i] = i / (SEG - 1);
  geo.setAttribute("aT", new THREE.BufferAttribute(aT, 1));
  const mat = new THREE.ShaderMaterial({
    ...trailShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: color }, uHead: { value: 0 }, uTail: { value: tail }, uOpacity: { value: 1 } },
  });
  const line = new THREE.Line(geo, mat);
  line.frustumCulled = false;
  return line;
}

type Engagement = {
  t: number;
  dur: number;
  start: THREE.Vector3;
  hit: THREE.Vector3;
  origin: THREE.Vector3;
  ctrl: THREE.Vector3;
  threatTrail: THREE.Line;
  shotTrail: THREE.Line;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();

function bezier(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, t: number) {
  const u = 1 - t;
  return out.set(
    u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    u * u * a.z + 2 * u * t * b.z + t * t * c.z,
  );
}

function roll(e: Engagement) {
  const az = rand(0, Math.PI * 2);
  const el = rand(0.3, 0.85);
  const R = rand(17, 22);
  e.start.set(Math.cos(az) * Math.cos(el) * R, Math.sin(el) * R + 1, Math.sin(az) * Math.cos(el) * R);
  // Intercept somewhere along the inbound line, well short of the pearl.
  tmp.copy(e.start).sub(PEARL).normalize();
  e.hit.copy(PEARL).addScaledVector(tmp, rand(5.5, 8.5));
  const az2 = az + rand(-0.9, 0.9);
  e.origin.set(Math.cos(az2) * 1.6, 0.1, Math.sin(az2) * 1.6);
  e.ctrl.copy(e.origin).lerp(e.hit, 0.35);
  e.ctrl.y = e.hit.y + rand(2, 4.5);
  e.dur = rand(5.5, 8.5);

  const tp = e.threatTrail.geometry.attributes.position as THREE.BufferAttribute;
  const sp = e.shotTrail.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < SEG; i++) {
    const k = i / (SEG - 1);
    tmp.copy(e.start).lerp(e.hit, k);
    tp.setXYZ(i, tmp.x, tmp.y, tmp.z);
    bezier(tmp, e.origin, e.ctrl, e.hit, k);
    sp.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  tp.needsUpdate = true;
  sp.needsUpdate = true;
}

const T_LAUNCH = 0.24;
const T_HIT = 0.64;

function Engagements({ count }: { count: number }) {
  const threats = useRef<(THREE.Mesh | null)[]>([]);
  const shots = useRef<(THREE.Mesh | null)[]>([]);
  const flashes = useRef<(THREE.Mesh | null)[]>([]);
  const rings = useRef<(THREE.Mesh | null)[]>([]);

  const list = useMemo<Engagement[]>(
    () =>
      Array.from({ length: count }, (_, i) => {
        const e: Engagement = {
          t: 0,
          dur: 6,
          start: new THREE.Vector3(),
          hit: new THREE.Vector3(),
          origin: new THREE.Vector3(),
          ctrl: new THREE.Vector3(),
          threatTrail: makeTrail(RED, 0.3),
          shotTrail: makeTrail(GOLD, 0.55),
        };
        roll(e);
        // Stagger so the sky is never empty and never synchronised.
        e.t = (i / count) * e.dur + rand(0, 0.6);
        return e;
      }),
    [count],
  );

  // Object3D.lookAt aims +Z at the target, so lay the cone along Z.
  const shotGeo = useMemo(() => new THREE.ConeGeometry(0.05, 0.32, 8).rotateX(Math.PI / 2), []);

  const flashMats = useMemo(
    () =>
      list.map(() => ({
        core: new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0c8").multiplyScalar(4), transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
        ring: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc94a").multiplyScalar(2.5), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
      })),
    [list],
  );

  useEffect(
    () => () => {
      list.forEach((e) => {
        e.threatTrail.geometry.dispose();
        e.shotTrail.geometry.dispose();
        (e.threatTrail.material as THREE.Material).dispose();
        (e.shotTrail.material as THREE.Material).dispose();
      });
      flashMats.forEach((m) => {
        m.core.dispose();
        m.ring.dispose();
      });
    },
    [list, flashMats],
  );

  useFrame((s, dt) => {
    list.forEach((e, i) => {
      e.t += Math.min(dt, 0.05);
      if (e.t >= e.dur) {
        roll(e);
        e.t = 0;
      }
      const tau = e.t / e.dur;
      const threat = threats.current[i];
      const shot = shots.current[i];
      const flash = flashes.current[i];
      const ring = rings.current[i];
      const tu = (e.threatTrail.material as THREE.ShaderMaterial).uniforms;
      const su = (e.shotTrail.material as THREE.ShaderMaterial).uniforms;

      const pT = Math.min(tau / T_HIT, 1);
      const rawS = THREE.MathUtils.clamp((tau - T_LAUNCH) / (T_HIT - T_LAUNCH), 0, 1);
      const pS = Math.pow(rawS, 1.7); // accelerates off the rail
      const live = tau < T_HIT;
      const fadeOut = 1 - THREE.MathUtils.smoothstep(tau, T_HIT, 0.92);

      tu.uHead.value = pT;
      tu.uOpacity.value = fadeOut * 0.8;
      su.uHead.value = pS;
      su.uOpacity.value = fadeOut;

      if (threat) {
        threat.visible = live;
        threat.position.copy(e.start).lerp(e.hit, pT);
        threat.rotation.x += dt * 2;
        threat.rotation.y += dt * 3;
      }
      if (shot) {
        shot.visible = live && tau > T_LAUNCH;
        bezier(shot.position, e.origin, e.ctrl, e.hit, pS);
        bezier(tmp2, e.origin, e.ctrl, e.hit, Math.min(pS + 0.02, 1));
        shot.lookAt(tmp2);
      }

      const f = (tau - T_HIT) / 0.14;
      const on = f >= 0 && f <= 1;
      if (flash) {
        flash.visible = on;
        if (on) {
          flash.position.copy(e.hit);
          flash.scale.setScalar(0.5 + f * 0.9);
          flashMats[i].core.opacity = (1 - f) * (1 - f);
        }
      }
      if (ring) {
        ring.visible = on;
        if (on) {
          ring.position.copy(e.hit);
          ring.quaternion.copy(s.camera.quaternion);
          ring.scale.setScalar(0.3 + f * 2.4);
          flashMats[i].ring.opacity = (1 - f) * 0.8;
        }
      }
    });
  });

  return (
    <>
      {list.map((e, i) => (
        <group key={i}>
          <primitive object={e.threatTrail} />
          <primitive object={e.shotTrail} />
          <mesh
            ref={(el) => {
              threats.current[i] = el;
            }}
            material={M.glowRed}
          >
            <octahedronGeometry args={[0.13, 0]} />
          </mesh>
          <mesh
            ref={(el) => {
              shots.current[i] = el;
            }}
            geometry={shotGeo}
            material={M.glowHot}
          />
          <mesh
            ref={(el) => {
              flashes.current[i] = el;
            }}
            material={flashMats[i].core}
            visible={false}
          >
            <sphereGeometry args={[0.2, 20, 16]} />
          </mesh>
          <mesh
            ref={(el) => {
              rings.current[i] = el;
            }}
            material={flashMats[i].ring}
            visible={false}
          >
            <ringGeometry args={[0.485, 0.5, 48]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Atmosphere and camera                                               */
/* ------------------------------------------------------------------ */

function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = rand(-26, 26);
      p[i * 3 + 1] = rand(0.2, 18);
      p[i * 3 + 2] = rand(-26, 26);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = s.clock.elapsedTime * 0.012;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial color="#f6d98a" size={0.055} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function CameraRig() {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const ptr = useRef({ x: 0, y: 0 });

  // Shift the frame so the pearl sits beside the headline on wide screens and above it on narrow ones.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const wide = size.width >= 1024;
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.26 : 0, wide ? 0 : size.height * 0.37, size.width, size.height);
    return () => cam.clearViewOffset();
  }, [camera, size]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const scroll = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.2);
    ptr.current.x = THREE.MathUtils.damp(ptr.current.x, s.pointer.x, 2, dt);
    ptr.current.y = THREE.MathUtils.damp(ptr.current.y, s.pointer.y, 2, dt);
    const narrow = size.width < 1024;
    const a = t * 0.045 + ptr.current.x * 0.22 + 0.5;
    const r = (narrow ? 21 : 16.5) + scroll * 5;
    camera.position.set(Math.sin(a) * r, 4.4 - ptr.current.y * 0.9 + scroll * 6, Math.cos(a) * r);
    look.set(0, 2.6 + scroll * 1.5, 0);
    camera.lookAt(look);
  });
  return null;
}

export default function HeroScene() {
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "100px" });
  const small = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div ref={ref} className="h-full w-full">
      <Canvas
        dpr={[1, 1.6]}
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0, 4.4, 16.5], fov: 42, near: 0.1, far: 120 }}
        gl={{ antialias: false, powerPreference: "high-performance" }}
        eventSource={typeof document !== "undefined" ? document.body : undefined}
        eventPrefix="client"
      >
        <color attach="background" args={["#070708"]} />
        <fog attach="fog" args={["#070708", 18, 46]} />
        <StudioLights />
        <CameraRig />
        <RadarGround />
        <Pearl />
        <ShieldDome />
        <Engagements count={small ? 4 : 6} />
        <Dust count={small ? 350 : 800} />
        <Effects bloom={1.15} vignette={0.85} />
      </Canvas>
    </div>
  );
}
