"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Line2 } from "three-stdlib";
import outline from "@/data/india-outline.json";
import states from "@/data/india-states.json";
import { useInView } from "@/lib/useInView";
import { useTheme, type Theme } from "@/lib/useTheme";

/**
 * The vision in one picture: India seen from above, with its real terrain,
 * inbound tracks arriving over the northern border, and our interceptors
 * rising to stop each one in the air. Drawn on a transparent canvas so it
 * sits on whichever theme the page is using.
 *
 * What it is made of (the three images are pre-built and live in /public/images/map):
 *  - india-terrain.webp: NASA Blue Marble Next Generation (October), public domain. India is at full strength and
 *    the land and sea around it are faint; the cut follows the boundary below.
 *  - india-height.png and india-normal.webp: elevation of the same region (0-8000 m as 0-255) and the surface
 *    normals worked out from it, from the open Terrarium tiles (SRTM/GMTED). The first raises the ground, the
 *    second lights it.
 * The clouds are not imagery: they are noise, drifting slowly, and they cast shadows on the ground.
 *  - india-outline.json: the boundary of India as published by the Survey of India (DataMeet "india-soi", from
 *    Census of India 2011 / Survey of India data, CC BY-SA 2.5 / ODbL), simplified to about one kilometre.
 *  - india-states.json: the boundaries between the 28 states and 8 union territories (DataMeet "States/Admin2",
 *    same origin). Each shared border is kept once; stretches along the national boundary are left to the outline.
 * Do not swap the boundary for a generic world dataset: those draw the border differently.
 */

type LonLat = [lon: number, lat: number];

const CENTRE: LonLat = [83.4, 23.4];
const S = 0.106; // scene units per degree of latitude
const KX = Math.cos((22 * Math.PI) / 180); // a degree of longitude is shorter than a degree of latitude here
const at = ([lon, lat]: LonLat, z = 0) => new THREE.Vector3((lon - CENTRE[0]) * KX * S, (lat - CENTRE[1]) * S, z);

/** The region the textures cover (plate carree). */
const REGION = { lon0: 62, lon1: 104, lat0: 3, lat1: 43 };
const RELIEF = 0.24; // scene height of 8000 m: the mountains are exaggerated about thirty times so they read at this size
const MAP_GOLD = "#ffd76a"; // drawn over dark satellite imagery, so the same in both themes
const INDORE: LonLat = [75.86, 22.72];

/** Where our interceptors launch from. Illustrative points, not real sites. */
const BATTERIES: LonLat[] = [
  [76.4, 30.6],
  [86.6, 23.9],
  [94.3, 27.4],
];

/** Names on the map. `minor` ones are left off on phones, where there is no room for them. */
type Place = { name: string; p: LonLat; side?: "l" | "r" | "c"; kind?: "city" | "capital" | "hq" | "land" | "sea"; turn?: number; minor?: boolean };
const PLACES: Place[] = [
  { name: "New Delhi", p: [77.21, 28.61], kind: "capital" },
  { name: "Indore · HQ", p: INDORE, kind: "hq" },
  { name: "Mumbai", p: [72.88, 19.08], side: "l" },
  { name: "Kolkata", p: [88.36, 22.57] },
  { name: "Chennai", p: [80.27, 13.08] },
  { name: "Bengaluru", p: [77.59, 12.97], side: "l" },
  { name: "Hyderabad", p: [78.49, 17.39] },
  { name: "Srinagar", p: [74.8, 34.08], side: "l", minor: true },
  { name: "Leh", p: [77.58, 34.15], minor: true },
  { name: "Jaipur", p: [75.79, 26.91], minor: true },
  { name: "Lucknow", p: [80.95, 26.85], minor: true },
  { name: "Guwahati", p: [91.74, 26.14], side: "l", minor: true },
  { name: "Ahmedabad", p: [72.57, 23.02], side: "l", minor: true },
  { name: "Nagpur", p: [79.09, 21.15], minor: true },
  { name: "Bhubaneswar", p: [85.82, 20.3], minor: true },
  { name: "Visakhapatnam", p: [83.22, 17.69], minor: true },
  { name: "Kochi", p: [76.27, 9.93], side: "l", minor: true },
  { name: "Port Blair", p: [92.73, 11.62], minor: true },
  { name: "Himalaya", p: [83.4, 29.4], kind: "land", turn: 13, minor: true },
  { name: "Thar", p: [72.0, 27.1], kind: "land", minor: true },
  { name: "Deccan", p: [76.6, 15.6], kind: "land", minor: true },
  { name: "Arabian Sea", p: [70.0, 15.6], kind: "sea", minor: true },
  { name: "Bay of Bengal", p: [88.6, 15.6], kind: "sea", minor: true },
  { name: "Lakshadweep", p: [72.9, 8.6], kind: "sea", side: "c", minor: true },
  { name: "Andaman & Nicobar", p: [92.0, 8.9], kind: "sea", side: "l", minor: true },
];

/** Each track: where it comes from, where it is heading, and which battery answers it. */
const TRACKS: { from: LonLat; to: LonLat; battery: number; peak: number }[] = [
  { from: [75.2, 40.4], to: [75.8, 31.6], battery: 0, peak: 0.62 },
  { from: [89.0, 37.0], to: [88.4, 22.6], battery: 1, peak: 0.74 },
  { from: [83.6, 39.2], to: [77.2, 28.6], battery: 0, peak: 0.68 },
  { from: [98.6, 35.2], to: [91.7, 26.1], battery: 2, peak: 0.6 },
  { from: [79.6, 40.6], to: [78.0, 30.3], battery: 0, peak: 0.66 },
  { from: [94.2, 36.4], to: [93.9, 27.1], battery: 2, peak: 0.58 },
];
const SWEEP = 1.75; // reach of the radar sweep from Indore, in scene units

const TILT = 0.66; // how far the table leans away from the viewer, in radians
const STOP = 0.72; // how far along its path a track gets before it is intercepted
const FLY = 0.62; // share of each cycle the track spends in flight
const LAUNCH = 0.3; // when in the cycle the interceptor leaves the ground

const PALETTE: Record<Theme, { threat: string; sea: string; seaHalo: string }> = {
  dark: { threat: "#ff4530", sea: "#a8c6ea", seaHalo: "0 0 3px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.7)" },
  light: { threat: "#e02a10", sea: "#2c4a68", seaHalo: "0 0 3px rgba(255,255,255,0.95), 0 0 6px rgba(255,255,255,0.8)" },
};

/** Soft, slowly drifting cloud cover. Shared by the cloud layer and by the ground, which needs it for the shadows. */
const CLOUDS = /* glsl */ `
  uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p){
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
    return s;
  }
  float cloud(vec2 uv){
    vec2 p = uv * vec2(6.5, 6.0) + vec2(uTime * 0.026, uTime * 0.008);
    float warp = fbm(p * 0.7 + 4.0);
    return smoothstep(0.6, 0.88, fbm(p + warp * 1.7));
  }`;
const PLAIN_VERTEX = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/** The ground: the satellite picture, lit by a low sun from the north-west, under passing cloud shadows and a little haze. */
const landMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: null }, uNormal: { value: null }, uTime: { value: 0 } },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform sampler2D uNormal; varying vec2 vUv;
      ${CLOUDS}
      void main(){
        vec4 t = texture2D(uMap, vUv);
        vec3 n = normalize(texture2D(uNormal, vUv).xyz * 2.0 - 1.0);
        vec3 sun = normalize(vec3(-0.62, 0.48, 0.62));
        float lit = dot(n, sun) / sun.z; // 1 on level ground
        vec3 col = t.rgb * clamp(mix(1.0, lit, 0.9), 0.32, 1.65);
        col *= 1.0 - 0.45 * cloud(vUv + vec2(-0.010, 0.009));
        col = mix(col, vec3(0.5, 0.62, 0.8), 0.13 * smoothstep(0.5, 1.0, vUv.y));
        gl_FragColor = vec4(col, t.a);
        #include <colorspace_fragment>
      }`,
  });

/** The clouds themselves, a little above the highest ground. They thin out wherever the picture below does. */
const cloudMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: null }, uTime: { value: 0 } },
    vertexShader: PLAIN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying vec2 vUv;
      ${CLOUDS}
      void main(){
        float d = cloud(vUv), a = d * 0.8 * texture2D(uMap, vUv).a;
        if (a < 0.004) discard;
        gl_FragColor = vec4(mix(vec3(0.74, 0.79, 0.86), vec3(1.0), d), a);
        #include <colorspace_fragment>
      }`,
  });

/**
 * The radar sweep: a bright edge turning about Indore with a fading wedge behind it. It is strong over India,
 * faint beyond the border and gone where the picture is, because it reads the ground texture for its strength.
 */
const sweepMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uMap: { value: null }, uAngle: { value: 0 }, uColor: { value: new THREE.Color(MAP_GOLD) }, uOrigin: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2(1, 1) }, uStrength: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform float uAngle; uniform float uStrength; uniform vec3 uColor; uniform vec2 uOrigin; uniform vec2 uSize; varying vec2 vP;
      void main(){
        float r = length(vP) / ${SWEEP.toFixed(2)};
        if (r > 1.0) discard;
        float a = fract((atan(vP.y, vP.x) - uAngle) / 6.2831853);
        float wedge = smoothstep(0.78, 1.0, a);
        float edge = smoothstep(0.985, 1.0, a);
        float land = texture2D(uMap, (vP + uOrigin) / uSize + 0.5).a;
        float strength = (wedge * wedge * 0.34 + edge * 0.6) * (1.0 - r * r * 0.75) * smoothstep(0.0, 0.7, land) * uStrength;
        if (strength < 0.004) discard;
        gl_FragColor = vec4(uColor * strength, strength);
      }`,
  });

const HALO = "0 0 2px rgba(0,0,0,0.95), 0 0 5px rgba(0,0,0,0.85), 0 1px 1px rgba(0,0,0,0.9)";

/** One name on the map: a dot where the place is, and the name beside it. */
function PlaceLabel({ place, at: where, theme }: { place: Place; at: THREE.Vector3; theme: Theme }) {
  const kind = place.kind ?? "city";
  const c = PALETTE[theme];
  const left = place.side === "l";
  const dot = kind === "city" || kind === "capital";
  const centred = kind === "land" || place.side === "c" || (kind === "sea" && !place.side);
  return (
    <Html position={where} zIndexRange={[3, 0]} className={`pointer-events-none select-none ${place.minor ? "hidden sm:block" : ""}`}>
      {dot && (
        <span
          className="absolute block rounded-full"
          style={{
            width: kind === "capital" ? 5 : 4,
            height: kind === "capital" ? 5 : 4,
            transform: "translate(-50%, -50%)",
            background: "#fff",
            boxShadow: kind === "capital" ? "0 0 0 1.5px rgba(0,0,0,0.7), 0 0 0 2.5px #fff" : "0 0 0 1px rgba(0,0,0,0.7)",
          }}
        />
      )}
      <span
        className="absolute whitespace-nowrap uppercase leading-none"
        style={{
          top: 0,
          ...(centred ? { left: 0 } : left ? { right: kind === "hq" ? 9 : 7 } : { left: kind === "hq" ? 9 : 7 }),
          transform: centred ? `translate(-50%, -50%) rotate(${place.turn ?? 0}deg)` : "translateY(-50%)",
          fontFamily: "var(--font-mono)",
          fontSize: kind === "capital" || kind === "hq" ? 10 : 9,
          fontWeight: kind === "capital" || kind === "hq" ? 700 : 500,
          letterSpacing: kind === "land" ? "0.34em" : kind === "sea" ? "0.2em" : "0.08em",
          fontStyle: kind === "land" || kind === "sea" ? "italic" : "normal",
          color: kind === "hq" ? MAP_GOLD : kind === "sea" ? c.sea : kind === "land" ? "rgba(255,246,222,0.82)" : "#fff",
          textShadow: kind === "sea" ? c.seaHalo : HALO,
        }}
      >
        {place.name}
      </span>
    </Html>
  );
}

/** Reads the elevation texture once and answers "how high is the ground here", in scene units. */
function elevationOf(tex: THREE.Texture) {
  const img = tex.image as HTMLImageElement;
  const w = img.width, h = img.height;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return () => 0;
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, w, h).data;
  return (lon: number, lat: number) => {
    const fx = THREE.MathUtils.clamp(((lon - REGION.lon0) / (REGION.lon1 - REGION.lon0)) * w - 0.5, 0, w - 1.001);
    const fy = THREE.MathUtils.clamp(((REGION.lat1 - lat) / (REGION.lat1 - REGION.lat0)) * h - 0.5, 0, h - 1.001);
    const i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const v = (x: number, y: number) => px[(y * w + x) * 4];
    return (((v(i, j) * (1 - tx) + v(i + 1, j) * tx) * (1 - ty) + (v(i, j + 1) * (1 - tx) + v(i + 1, j + 1) * tx) * ty) / 255) * RELIEF;
  };
}

/** A tube whose colour runs from a faint tail to a bright head; nothing is drawn ahead of the head. */
function trail(curve: THREE.Curve<THREE.Vector3>, radius: number) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uHead: { value: 0 }, uColor: { value: new THREE.Color() }, uFade: { value: 1 } },
    vertexShader: /* glsl */ `varying float vT; void main(){ vT = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uHead; uniform float uFade; varying float vT;
      void main(){
        float a = step(vT, uHead) * mix(0.3, 1.0, smoothstep(uHead - 0.55, uHead, vT)) * uFade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, radius, 6, false), mat);
  mesh.frustumCulled = false;
  return { mesh, mat, curve };
}

const UP = new THREE.Vector3(0, 1, 0);
const tangent = new THREE.Vector3();

function Scene({ theme }: { theme: Theme }) {
  const c = PALETTE[theme];
  const sway = useRef<THREE.Group>(null);
  const [terrain, height, normal] = useTexture(["/images/map/india-terrain.webp", "/images/map/india-height.png", "/images/map/india-normal.webp"]);

  const built = useMemo(() => {
    terrain.colorSpace = THREE.SRGBColorSpace;
    terrain.anisotropy = 8;
    normal.colorSpace = THREE.NoColorSpace;
    const ground = elevationOf(height);
    const on = (p: LonLat, lift = 0) => at(p, ground(p[0], p[1]) + lift);
    const rings = outline.rings as number[][];

    // Land: a fine grid of the region, raised to the real elevation
    const w = (REGION.lon1 - REGION.lon0) * KX * S, h = (REGION.lat1 - REGION.lat0) * S;
    const land = new THREE.PlaneGeometry(w, h, 320, 320);
    const pos = land.attributes.position, uv = land.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      pos.setZ(i, ground(REGION.lon0 + uv.getX(i) * (REGION.lon1 - REGION.lon0), REGION.lat0 + uv.getY(i) * (REGION.lat1 - REGION.lat0)));
    }
    const landAt = at([(REGION.lon0 + REGION.lon1) / 2, (REGION.lat0 + REGION.lat1) / 2]);

    // Border: every ring as line segments, lying on the terrain
    const segments = (list: number[][]) => {
      const out: [number, number, number][] = [];
      for (const r of list) {
        for (let i = 0; i < r.length; i += 2) {
          const j = (i + 2) % r.length;
          out.push(on([r[i], r[i + 1]], 0.006).toArray(), on([r[j], r[j + 1]], 0.006).toArray());
        }
      }
      return out;
    };
    const edge = segments(rings.slice(0, 1)), isles = segments(rings.slice(1));

    // State and union territory boundaries: open lines, also on the terrain
    const inner: [number, number, number][] = [];
    for (const l of states.lines as number[][]) {
      for (let i = 0; i + 3 < l.length; i += 2) inner.push(on([l[i], l[i + 1]], 0.005).toArray(), on([l[i + 2], l[i + 3]], 0.005).toArray());
    }

    // The cloud layer floats just above the highest ground
    const sky = new THREE.PlaneGeometry(w, h);

    const tracks = TRACKS.map((t) => {
      const a = on(t.from), b = on(t.to);
      const path = (u: number) => {
        const p = a.clone().lerp(b, u);
        return p.setZ(p.z + t.peak * Math.sin(Math.PI * u));
      };
      const threat = trail(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => path((i / 24) * STOP))), 0.018);
      const hit = path(STOP);
      const base = on(BATTERIES[t.battery]);
      // The interceptor climbs steeply, then bends over to meet the track
      const interceptor = trail(new THREE.QuadraticBezierCurve3(base, base.clone().lerp(hit, 0.22).setZ(hit.z * 1.12), hit), 0.016);
      return { threat, interceptor, hit, base, origin: a.clone().setZ(a.z + 0.014) };
    });

    return {
      edge,
      isles,
      inner,
      land,
      sky,
      landAt,
      skyAt: landAt.clone().setZ(RELIEF + 0.05),
      size: new THREE.Vector2(w, h),
      tracks,
      indore: on(INDORE, 0.012),
      batteries: BATTERIES.map((b) => on(b, 0.014)),
      places: PLACES.map((place) => ({ place, at: on(place.p, 0.02) })),
    };
  }, [terrain, height, normal]);

  const mats = useMemo(
    () => ({
      land: landMaterial(),
      cloud: cloudMaterial(),
      gold: new THREE.MeshBasicMaterial(),
      red: new THREE.MeshBasicMaterial(),
      goldGlow: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false }),
      redGlow: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.24, depthWrite: false }),
      pulse: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      launch: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      flash: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })),
      burst: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      burst2: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      blip: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      sweep: sweepMaterial(),
    }),
    [],
  );

  // Re-colour for the active theme.
  useEffect(() => {
    mats.land.uniforms.uMap.value = terrain;
    mats.land.uniforms.uNormal.value = normal;
    mats.cloud.uniforms.uMap.value = terrain;
    mats.gold.color.set(MAP_GOLD);
    mats.goldGlow.color.set(MAP_GOLD);
    mats.red.color.set(c.threat);
    mats.redGlow.color.set(c.threat);
    mats.blip.forEach((m) => m.color.set(c.threat));
    mats.burst2.forEach((m) => m.color.set(MAP_GOLD));
    mats.sweep.uniforms.uMap.value = terrain;
    mats.sweep.uniforms.uSize.value.copy(built.size);
    mats.sweep.uniforms.uOrigin.value.set(built.indore.x - built.landAt.x, built.indore.y - built.landAt.y);
    // Additive light shows on the dark page; on the light one it needs to be stronger to read at all
    mats.sweep.uniforms.uStrength.value = theme === "dark" ? 1 : 1.25;
    [...mats.pulse, ...mats.launch, ...mats.flash, ...mats.burst].forEach((m) => m.color.set(MAP_GOLD));
    built.tracks.forEach((t) => {
      t.threat.mat.uniforms.uColor.value.set(c.threat);
      t.interceptor.mat.uniforms.uColor.value.set(MAP_GOLD);
    });
  }, [c, mats, built, terrain, normal, theme]);

  useEffect(
    () => () => {
      built.land.dispose();
      built.sky.dispose();
      built.tracks.forEach((t) =>
        [t.threat, t.interceptor].forEach((x) => {
          x.mesh.geometry.dispose();
          x.mat.dispose();
        }),
      );
      Object.values(mats)
        .flat()
        .forEach((m) => m.dispose());
    },
    [built, mats],
  );

  const table = useRef<THREE.Group>(null);
  const flow = useRef<Line2>(null);
  const bursts2 = useRef<(THREE.Mesh | null)[]>([]);
  const blips = useRef<(THREE.Mesh | null)[]>([]);
  const pulses = useRef<(THREE.Mesh | null)[]>([]);
  const threats = useRef<(THREE.Mesh | null)[]>([]);
  const interceptors = useRef<(THREE.Mesh | null)[]>([]);
  const launches = useRef<(THREE.Mesh | null)[]>([]);
  const flashes = useRef<(THREE.Mesh | null)[]>([]);
  const bursts = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    // The whole map turns slowly from side to side and rocks a little, so it never sits still
    if (sway.current) sway.current.rotation.z = Math.sin(t * 0.24) * 0.2;
    if (table.current) {
      table.current.rotation.x = -TILT + Math.sin(t * 0.31) * 0.05;
      table.current.position.y = 0.16 + Math.sin(t * 0.5) * 0.035;
    }
    mats.sweep.uniforms.uAngle.value = -t * 0.85;
    // Light running along the border
    if (flow.current) flow.current.material.dashOffset = -t * 0.9;
    mats.land.uniforms.uTime.value = mats.cloud.uniforms.uTime.value = t;

    // Coverage pulses out from Indore across the country
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.2 + i / 3) % 1;
      m.scale.setScalar(0.06 + k * 1.55);
      mats.pulse[i].opacity = (1 - k) * (1 - k) * 0.85;
    });

    built.tracks.forEach((tr, i) => {
      const k = (t * 0.19 + i / TRACKS.length) % 1;
      const fade = 1 - THREE.MathUtils.smoothstep(k, FLY, 0.88);

      // The inbound track
      const u = Math.min(1, k / FLY);
      tr.threat.mat.uniforms.uHead.value = u;
      tr.threat.mat.uniforms.uFade.value = fade;
      const th = threats.current[i];
      if (th) {
        th.visible = k < FLY;
        if (th.visible) {
          tr.threat.curve.getPoint(u, th.position);
          th.quaternion.setFromUnitVectors(UP, tr.threat.curve.getTangent(u, tangent));
        }
      }

      // Our interceptor: off the ground late, arriving at the same instant
      const v = Math.pow(THREE.MathUtils.clamp((k - LAUNCH) / (FLY - LAUNCH), 0, 1), 1.5);
      tr.interceptor.mat.uniforms.uHead.value = v;
      tr.interceptor.mat.uniforms.uFade.value = k < LAUNCH ? 0 : fade;
      const ic = interceptors.current[i];
      if (ic) {
        ic.visible = k > LAUNCH && k < FLY;
        if (ic.visible) {
          tr.interceptor.curve.getPoint(v, ic.position);
          ic.quaternion.setFromUnitVectors(UP, tr.interceptor.curve.getTangent(Math.max(v, 0.01), tangent));
        }
      }
      const la = launches.current[i];
      if (la) {
        const l = (k - LAUNCH) / 0.14;
        la.visible = l > 0 && l < 1;
        if (la.visible) {
          la.scale.setScalar(0.03 + l * 0.2);
          mats.launch[i].opacity = (1 - l) * 0.9;
        }
      }

      // The intercept
      const hit = (k - FLY) / 0.2;
      const f = flashes.current[i], b = bursts.current[i];
      if (f && b) {
        f.visible = b.visible = hit > 0 && hit < 1;
        if (f.visible) {
          f.scale.setScalar(0.05 + Math.sqrt(hit) * 0.15);
          mats.flash[i].opacity = (1 - hit) * (1 - hit);
          b.scale.setScalar(0.06 + hit * 0.46);
          mats.burst[i].opacity = (1 - hit) * 0.95;
        }
      }
      // A second, slower shock ring, and a warning blip where the track was first seen
      const b2 = bursts2.current[i];
      if (b2) {
        const h2 = (k - FLY - 0.05) / 0.26;
        b2.visible = h2 > 0 && h2 < 1;
        if (b2.visible) {
          b2.scale.setScalar(0.05 + h2 * 0.3);
          mats.burst2[i].opacity = (1 - h2) * 0.6;
        }
      }
      const bl = blips.current[i];
      if (bl) {
        const q = k / 0.2;
        bl.visible = q < 1;
        if (bl.visible) {
          const pulse = (q * 2) % 1;
          bl.scale.setScalar(0.04 + pulse * 0.16);
          mats.blip[i].opacity = (1 - pulse) * 0.95;
        }
      }
    });
  });

  return (
    // Tilted away from the viewer: north at the far edge, height towards the camera.
    <group ref={table} rotation={[-TILT, 0, 0]} position={[0, 0.16, 0]}>
      <group ref={sway}>
        <mesh geometry={built.land} material={mats.land} position={built.landAt} renderOrder={-3} />
        <mesh geometry={built.sky} material={mats.cloud} position={built.skyAt} renderOrder={-2} />
        {/* State lines, then the national border: a soft glow under a crisp line */}
        <Line points={built.inner} segments color="#fff3d6" lineWidth={0.8} transparent opacity={0.5} depthWrite={false} />
        <Line points={built.edge} segments color={MAP_GOLD} lineWidth={4} transparent opacity={0.12} depthWrite={false} />
        <Line points={built.edge} segments color={MAP_GOLD} lineWidth={1.6} transparent opacity={1} depthWrite={false} />
        {/* Bright stretches that travel round the border */}
        <Line ref={flow} points={built.edge} segments color="#fffbe8" lineWidth={3.2} transparent opacity={0.95} depthWrite={false} dashed dashSize={0.55} gapSize={3.2} />
        <Line points={built.isles} segments color={MAP_GOLD} lineWidth={1} transparent opacity={0.9} depthWrite={false} />

        {/* Indore: where it is built, the radar turning about it, and the coverage that spreads from it */}
        <group position={built.indore}>
          <mesh material={mats.sweep} position={[0, 0, 0.03]}>
            <circleGeometry args={[SWEEP, 96]} />
          </mesh>
          <mesh material={mats.gold}>
            <sphereGeometry args={[0.042, 16, 12]} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <mesh
              key={i}
              ref={(el) => {
                pulses.current[i] = el;
              }}
              material={mats.pulse[i]}
            >
              <ringGeometry args={[0.965, 1, 96]} />
            </mesh>
          ))}
        </group>

        {built.places.map(({ place, at: where }) => (
          <PlaceLabel key={place.name} place={place} at={where} theme={theme} />
        ))}

        {/* Launch points */}
        {built.batteries.map((b, i) => (
          <mesh key={i} position={b} rotation={[0, 0, Math.PI / 4]} material={mats.gold}>
            <planeGeometry args={[0.06, 0.06]} />
          </mesh>
        ))}

        {built.tracks.map((tr, i) => (
          <group key={i}>
            <primitive object={tr.threat.mesh} />
            <primitive object={tr.interceptor.mesh} />
            <mesh
              ref={(el) => {
                threats.current[i] = el;
              }}
              material={mats.red}
              visible={false}
            >
              <coneGeometry args={[0.036, 0.16, 10]} />
              <mesh material={mats.redGlow}>
                <sphereGeometry args={[0.05, 14, 10]} />
              </mesh>
            </mesh>
            <mesh
              ref={(el) => {
                interceptors.current[i] = el;
              }}
              material={mats.gold}
              visible={false}
            >
              <coneGeometry args={[0.032, 0.14, 10]} />
              <mesh material={mats.goldGlow}>
                <sphereGeometry args={[0.045, 14, 10]} />
              </mesh>
            </mesh>
            <mesh
              ref={(el) => {
                launches.current[i] = el;
              }}
              position={tr.base.clone().setZ(tr.base.z + 0.014)}
              material={mats.launch[i]}
              visible={false}
            >
              <ringGeometry args={[0.82, 1, 48]} />
            </mesh>
            <mesh
              ref={(el) => {
                flashes.current[i] = el;
              }}
              position={tr.hit}
              material={mats.flash[i]}
              visible={false}
            >
              <sphereGeometry args={[1, 16, 12]} />
            </mesh>
            {/* The shock ring faces the viewer, so undo the table's tilt */}
            <mesh
              ref={(el) => {
                bursts.current[i] = el;
              }}
              position={tr.hit}
              rotation={[TILT, 0, 0]}
              material={mats.burst[i]}
              visible={false}
            >
              <ringGeometry args={[0.9, 1, 48]} />
            </mesh>
            <mesh
              ref={(el) => {
                bursts2.current[i] = el;
              }}
              position={tr.hit}
              rotation={[TILT, 0, 0]}
              material={mats.burst2[i]}
              visible={false}
            >
              <ringGeometry args={[0.93, 1, 48]} />
            </mesh>
            <mesh
              ref={(el) => {
                blips.current[i] = el;
              }}
              position={tr.origin}
              material={mats.blip[i]}
              visible={false}
            >
              <ringGeometry args={[0.8, 1, 40]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export default function VisionMap() {
  const theme = useTheme();
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "150px" });
  return (
    <div ref={ref} className="h-full w-full">
      <Canvas dpr={[1, 2]} frameloop={inView ? "always" : "never"} flat camera={{ position: [0, 0, 6.5], fov: 36 }} gl={{ alpha: true, antialias: true }}>
        <Scene theme={theme} />
      </Canvas>
    </div>
  );
}
