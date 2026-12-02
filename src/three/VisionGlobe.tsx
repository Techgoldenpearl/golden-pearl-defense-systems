"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, Line, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Line2 } from "three-stdlib";
import outline from "@/data/india-outline.json";
import states from "@/data/india-states.json";
import { useInView } from "@/lib/useInView";
import { useTheme, type Theme } from "@/lib/useTheme";

/**
 * The vision in one picture: a wireframe globe turned to India, the country drawn on it from real imagery, a
 * protective dome over it, inbound tracks from the west and the north-east that are met on the dome by our
 * interceptors, and a satellite in orbit. Drag turns the globe, moving the pointer tilts it, and a click or tap
 * scrambles a fresh wave. Drawn on a transparent canvas so it sits on whichever theme the page is using.
 *
 * The map of India (the images are pre-built and live in /public/images/map):
 *  - india-terrain.webp: NASA Blue Marble Next Generation (October), public domain, cut along the boundary below.
 *  - india-normal.webp: surface normals from open elevation data (Terrarium tiles, SRTM/GMTED), for sunlight on the relief.
 *  - india-outline.json and india-states.json: the national boundary and the state and union territory boundaries as
 *    published by the Survey of India (DataMeet "india-soi" and "States/Admin2", CC BY-SA 2.5 / ODbL).
 * Do not swap the boundary for a generic world dataset: those draw the border differently.
 *
 * VisionMap.tsx is the same subject as a flat, close-up map; VisionVisual chooses which one is shown.
 */

type LonLat = [lon: number, lat: number];

const R = 1.76;
const SEG = 32;
/** The region the map textures cover (plate carree). */
const REGION = { lon0: 62, lon1: 104, lat0: 3, lat1: 43 };
const HOME: LonLat = [80, 22.5]; // the middle of the country: the globe is turned to it and the dome sits over it
const INDORE: LonLat = [75.86, 22.72];
const DOME = 0.64; // radius of the dome, in scene units
const MAP_GOLD = "#ffd76a"; // drawn over the satellite picture, so the same in both themes

function onGlobe([lon, lat]: LonLat, r = R) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Where our interceptors launch from. Illustrative points, not real sites. */
const BATTERIES: LonLat[] = [
  [76.4, 30.6],
  [86.6, 23.9],
  [94.3, 27.4],
  [73.2, 27.4],
  [71.6, 23.6],
];

/** Each track: where it comes from, where it is heading, and which battery answers it. */
const TRACKS: { from: LonLat; to: LonLat; battery: number }[] = [
  // From the north-east
  { from: [84.0, 46.0], to: [77.2, 28.6], battery: 0 },
  { from: [101.0, 43.0], to: [80.9, 26.8], battery: 1 },
  { from: [110.0, 37.0], to: [88.4, 22.6], battery: 1 },
  { from: [106.0, 30.0], to: [91.7, 26.1], battery: 2 },
  // From the west
  { from: [63.5, 31.5], to: [75.8, 26.9], battery: 3 },
  { from: [66.5, 34.0], to: [77.2, 28.6], battery: 0 },
  { from: [64.0, 27.0], to: [72.6, 23.0], battery: 4 },
  { from: [70.5, 36.5], to: [74.9, 31.6], battery: 3 },
];
const PERIOD = 5.2; // seconds from one launch of a track to the next

const FLY = 0.62; // share of each cycle a track spends in flight
const LAUNCH = 0.34; // when in the cycle the interceptor leaves the ground

/** Names on the map. There is only room for the largest cities at this size; phones show the capital and Indore. */
type Place = { name: string; p: LonLat; side?: "l" | "r"; kind?: "city" | "capital" | "hq" | "threat"; minor?: boolean };
const PLACES: Place[] = [
  { name: "New Delhi", p: [77.21, 28.61], kind: "capital" },
  { name: "Indore · HQ", p: INDORE, kind: "hq", side: "l" },
  { name: "Mumbai", p: [72.88, 19.08], side: "l", minor: true },
  { name: "Kolkata", p: [88.36, 22.57], minor: true },
  { name: "Chennai", p: [80.27, 13.08], minor: true },
  // Where the tracks come from
  { name: "Pakistan", p: [65.8, 29.8], kind: "threat", side: "l" },
  { name: "China", p: [96.5, 36.2], kind: "threat" },
];

/** Pointer control shared between the canvas wrapper (which gets the events) and the scene (which moves). */
type Control = { active: boolean; yaw: number; pitch: number; vYaw: number; vPitch: number; moved: number; lastX: number; lastY: number; scrambleAt: number; releasedAt: number };

const PALETTE: Record<Theme, { line: string; bright: string; threat: string; page: string; lineOpacity: number }> = {
  dark: { line: "#d4a437", bright: "#ffd76a", threat: "#ff4530", page: "#070708", lineOpacity: 0.34 },
  light: { line: "#8a640c", bright: "#6b4e09", threat: "#d92c12", page: "#f6f4ee", lineOpacity: 0.42 },
};

/** The ground: the satellite picture, lit by a low sun from the north-west, under slow cloud shadows. */
const landMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: null }, uNormal: { value: null }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform sampler2D uNormal; uniform float uTime; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p){
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
        return s;
      }
      void main(){
        vec4 t = texture2D(uMap, vUv);
        if (t.a < 0.004) discard;
        vec3 n = normalize(texture2D(uNormal, vUv).xyz * 2.0 - 1.0);
        vec3 sun = normalize(vec3(-0.62, 0.48, 0.62));
        float lit = dot(n, sun) / sun.z; // 1 on level ground
        vec3 col = t.rgb * clamp(mix(1.0, lit, 0.9), 0.32, 1.65) * 1.12;
        vec2 p = vUv * vec2(6.5, 6.0) + vec2(uTime * 0.026, uTime * 0.008);
        col *= 1.0 - 0.3 * smoothstep(0.58, 0.86, fbm(p + fbm(p * 0.7 + 4.0) * 1.7));
        gl_FragColor = vec4(col, t.a);
        #include <colorspace_fragment>
      }`,
  });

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
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, radius, 6, false), mat);
  mesh.frustumCulled = false;
  return { mesh, mat, curve };
}

const HALO = "0 0 2px rgba(0,0,0,0.95), 0 0 5px rgba(0,0,0,0.85), 0 1px 1px rgba(0,0,0,0.9)";

/** One name on the map: a dot where the place is, and the name beside it. */
function PlaceLabel({ place, at, occlude }: { place: Place; at: THREE.Vector3; occlude: RefObject<THREE.Mesh | null> }) {
  const kind = place.kind ?? "city";
  const big = kind !== "city";
  const threat = kind === "threat";
  return (
    <Html position={at} zIndexRange={[3, 0]} occlude={[occlude as RefObject<THREE.Object3D>]} className={`pointer-events-none select-none ${place.minor ? "hidden sm:block" : ""}`}>
      {kind !== "hq" && !threat && (
        <span
          className="absolute block rounded-full"
          style={{
            width: big ? 5 : 4,
            height: big ? 5 : 4,
            transform: "translate(-50%, -50%)",
            background: "#fff",
            boxShadow: big ? "0 0 0 1.5px rgba(0,0,0,0.7), 0 0 0 2.5px #fff" : "0 0 0 1px rgba(0,0,0,0.7)",
          }}
        />
      )}
      <span
        className="absolute whitespace-nowrap uppercase leading-none"
        style={{
          top: 0,
          ...(place.side === "l" ? { right: big ? 9 : 7 } : { left: big ? 9 : 7 }),
          transform: "translateY(-50%)",
          fontFamily: "var(--font-mono)",
          fontSize: threat ? 9 : big ? 10 : 9,
          fontWeight: big && !threat ? 700 : 500,
          letterSpacing: threat ? "0.26em" : "0.08em",
          color: kind === "hq" ? MAP_GOLD : threat ? "#ff6a52" : "#fff",
          textShadow: HALO,
          ...(threat ? { transform: "translate(-50%, -50%)", left: 0, right: "auto" } : {}),
        }}
      >
        {place.name}
      </span>
    </Html>
  );
}

const UP = new THREE.Vector3(0, 1, 0);
const OUT = new THREE.Vector3(0, 0, 1);
const tangent = new THREE.Vector3();
/** Turns a flat ring or disc so that it lies on the globe at `p`. */
const flatAt = (p: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(OUT, p.clone().normalize());

function Scene({ theme, ctl }: { theme: Theme; ctl: RefObject<Control> }) {
  const c = PALETTE[theme];
  const spin = useRef<THREE.Group>(null);
  const globe = useRef<THREE.Mesh>(null);
  const view = useRef({ x: 0, y: 0 });
  // When each track last launched; a scramble resets them all a moment apart
  const starts = useRef(TRACKS.map((_, i) => (-i / TRACKS.length) * PERIOD));
  const handled = useRef(-1);
  const flash = useRef(0);
  const sat = useRef<THREE.Mesh>(null);
  const flow = useRef<Line2>(null);
  const [terrain, normal] = useTexture(["/images/map/india-terrain.webp", "/images/map/india-normal.webp"]);

  const built = useMemo(() => {
    terrain.colorSpace = THREE.SRGBColorSpace;
    terrain.anisotropy = 8;
    normal.colorSpace = THREE.NoColorSpace;

    // Graticule
    const g: number[] = [];
    const seg = (a: THREE.Vector3, b: THREE.Vector3) => g.push(a.x, a.y, a.z, b.x, b.y, b.z);
    for (let lat = -60; lat <= 60; lat += 20) for (let lon = -180; lon < 180; lon += 6) seg(onGlobe([lon, lat]), onGlobe([lon + 6, lat]));
    for (let lon = -180; lon < 180; lon += 20) for (let lat = -80; lat < 80; lat += 6) seg(onGlobe([lon, lat]), onGlobe([lon, lat + 6]));
    const grid = new THREE.BufferGeometry();
    grid.setAttribute("position", new THREE.Float32BufferAttribute(g, 3));

    // Turn the globe so the country faces the viewer, a little above centre, with north still up:
    // first about the polar axis to bring its meridian to the front, then a tilt towards the viewer.
    const home = onGlobe(HOME, 1);
    const turn = Math.atan2(-home.x, home.z);
    const tilt = (HOME[1] * Math.PI) / 180 - Math.asin(0.16);

    // Land: the region as a patch of the sphere, carrying the satellite picture
    const N = 96, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = j / N;
        pos.push(...onGlobe([REGION.lon0 + u * (REGION.lon1 - REGION.lon0), REGION.lat0 + v * (REGION.lat1 - REGION.lat0)], R * 1.002).toArray());
        uv.push(u, v);
      }
    }
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1;
        idx.push(a, b, d, b, e, d);
      }
    }
    const land = new THREE.BufferGeometry();
    land.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    land.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    land.setIndex(idx);

    // Borders, lying just above the land
    const closed = (list: number[][]) => {
      const out: [number, number, number][] = [];
      for (const r of list) {
        for (let i = 0; i < r.length; i += 2) {
          const j = (i + 2) % r.length;
          out.push(onGlobe([r[i], r[i + 1]], R * 1.005).toArray(), onGlobe([r[j], r[j + 1]], R * 1.005).toArray());
        }
      }
      return out;
    };
    const rings = outline.rings as number[][];
    const edge = closed(rings.slice(0, 1)), isles = closed(rings.slice(1));
    const inner: [number, number, number][] = [];
    for (const l of states.lines as number[][]) {
      for (let i = 0; i + 3 < l.length; i += 2) inner.push(onGlobe([l[i], l[i + 1]], R * 1.004).toArray(), onGlobe([l[i + 2], l[i + 3]], R * 1.004).toArray());
    }

    // The dome sits over the middle of the country; tracks end where they meet it
    const centre = onGlobe(HOME, R - 0.06);
    const tracks = TRACKS.map((t) => {
      const a = onGlobe(t.from, 1), b = onGlobe(t.to, 1);
      const path = (u: number) => a.clone().lerp(b, u).normalize().multiplyScalar(R * (1 + 0.3 * Math.sin(u * Math.PI * 0.85)));
      let stop = 0.8;
      for (let u = 0; u <= 1; u += 0.002) {
        if (path(u).distanceTo(centre) <= DOME) {
          stop = u;
          break;
        }
      }
      const threat = trail(new THREE.CatmullRomCurve3(Array.from({ length: SEG }, (_, i) => path((i / (SEG - 1)) * stop))), 0.016);
      const hit = path(stop);
      const base = onGlobe(BATTERIES[t.battery], R * 1.006);
      // The interceptor climbs away from the ground, then bends over to meet the track on the dome
      const lift = base.clone().lerp(hit, 0.3).normalize().multiplyScalar(hit.length() * 1.03);
      const interceptor = trail(new THREE.QuadraticBezierCurve3(base, lift, hit), 0.014);
      return { threat, interceptor, hit, base, origin: onGlobe(t.from, R * 1.006), ripple: new THREE.Quaternion().setFromUnitVectors(OUT, hit.clone().sub(centre).normalize()) };
    });

    return { grid, turn, tilt, land, edge, isles, inner, tracks, centre, indore: onGlobe(INDORE, R * 1.012), batteries: BATTERIES.map((b) => onGlobe(b, R * 1.008)), places: PLACES.map((place) => ({ place, at: onGlobe(place.p, R * 1.012) })) };
  }, [terrain, normal]);

  const mats = useMemo(
    () => ({
      grid: new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }),
      page: new THREE.MeshBasicMaterial(),
      land: landMaterial(),
      bright: new THREE.MeshBasicMaterial(),
      gold: new THREE.MeshBasicMaterial(),
      goldGlow: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false }),
      red: new THREE.MeshBasicMaterial(),
      redGlow: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false }),
      dome: new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.2, depthWrite: false }),
      rings: [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      launch: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      blip: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      flash: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })),
      ripple: TRACKS.map(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })),
      orbit: new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5 }),
      // A soft rim of air round the globe
      air: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        uniforms: { uColor: { value: new THREE.Color() } },
        vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
          void main(){ float d = -dot(normalize(vN), normalize(vV)); float a = pow(smoothstep(0.0, 0.75, d), 3.0) * 0.5; gl_FragColor = vec4(uColor, a); }`,
      }),
    }),
    [],
  );

  // Re-colour for the active theme.
  useEffect(() => {
    mats.grid.color.set(c.line);
    mats.grid.opacity = c.lineOpacity;
    mats.page.color.set(c.page);
    mats.bright.color.set(c.bright);
    mats.dome.color.set(c.bright);
    mats.orbit.color.set(c.line);
    mats.air.uniforms.uColor.value.set(c.bright);
    mats.gold.color.set(MAP_GOLD);
    mats.goldGlow.color.set(MAP_GOLD);
    mats.red.color.set(c.threat);
    mats.redGlow.color.set(c.threat);
    mats.blip.forEach((m) => m.color.set(c.threat));
    [...mats.rings, ...mats.launch, ...mats.flash, ...mats.ripple].forEach((m) => m.color.set(MAP_GOLD));
    mats.land.uniforms.uMap.value = terrain;
    mats.land.uniforms.uNormal.value = normal;
    built.tracks.forEach((t) => {
      t.threat.mat.uniforms.uColor.value.set(c.threat);
      t.interceptor.mat.uniforms.uColor.value.set(MAP_GOLD);
    });
  }, [c, mats, built, terrain, normal]);

  useEffect(
    () => () => {
      built.grid.dispose();
      built.land.dispose();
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

  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const threats = useRef<(THREE.Mesh | null)[]>([]);
  const interceptors = useRef<(THREE.Mesh | null)[]>([]);
  const launches = useRef<(THREE.Mesh | null)[]>([]);
  const blips = useRef<(THREE.Mesh | null)[]>([]);
  const flashes = useRef<(THREE.Mesh | null)[]>([]);
  const ripples = useRef<(THREE.Mesh | null)[]>([]);
  const orbit = useMemo(() => new THREE.BufferGeometry().setFromPoints(Array.from({ length: 129 }, (_, i) => new THREE.Vector3(Math.cos((i / 128) * Math.PI * 2) * R * 1.3, 0, Math.sin((i / 128) * Math.PI * 2) * R * 1.3))), []);
  const orbitLine = useMemo(() => new THREE.Line(orbit, mats.orbit), [orbit, mats.orbit]);
  useEffect(() => () => orbit.dispose(), [orbit]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const k0 = ctl.current;
    // Drag turns the globe and keeps turning a little after release; the pointer's position tilts it; it still sways on its own
    if (!k0.active) {
      k0.yaw += k0.vYaw;
      k0.pitch = THREE.MathUtils.clamp(k0.pitch + k0.vPitch, -0.45, 0.45);
      k0.vYaw *= 0.94;
      k0.vPitch *= 0.9;
      // Left alone for a moment, it drifts back to face India
      if (performance.now() - k0.releasedAt > 2500) {
        k0.yaw = THREE.MathUtils.damp(k0.yaw, 0, 0.9, dt);
        k0.pitch = THREE.MathUtils.damp(k0.pitch, 0, 0.9, dt);
      }
    }
    view.current.x = THREE.MathUtils.damp(view.current.x, s.pointer.x, 3, dt);
    view.current.y = THREE.MathUtils.damp(view.current.y, s.pointer.y, 3, dt);
    if (spin.current) {
      spin.current.rotation.y = k0.yaw + Math.sin(t * 0.22) * 0.3 + view.current.x * 0.12;
      spin.current.rotation.x = k0.pitch - view.current.y * 0.08;
    }
    // A click or tap: every track launches again, one after another, and the dome flares
    if (k0.scrambleAt !== handled.current) {
      handled.current = k0.scrambleAt;
      starts.current = TRACKS.map((_, i) => t + i * 0.22);
      flash.current = 1;
    }
    flash.current = Math.max(0, flash.current - dt * 1.4);
    let domeGlow = 0;
    mats.land.uniforms.uTime.value = t;
    if (flow.current) flow.current.material.dashOffset = -t * 0.32;

    // Coverage pulses out from Indore
    rings.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.4 + i / 3) % 1;
      m.scale.setScalar(0.08 + k * 0.8);
      mats.rings[i].opacity = (1 - k) * 0.85;
    });

    built.tracks.forEach((tr, i) => {
      const k = Math.max(0, (t - starts.current[i]) / PERIOD) % 1;
      const fade = 1 - THREE.MathUtils.smoothstep(k, FLY, 0.9);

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
      const bl = blips.current[i];
      if (bl) {
        const q = k / 0.2;
        bl.visible = q < 1;
        if (bl.visible) {
          const pulse = (q * 2) % 1;
          bl.scale.setScalar(0.03 + pulse * 0.12);
          mats.blip[i].opacity = (1 - pulse) * 0.95;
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
          la.scale.setScalar(0.02 + l * 0.13);
          mats.launch[i].opacity = (1 - l) * 0.9;
        }
      }

      // The intercept: a flash, and a ripple that spreads across the dome
      const hit = (k - FLY) / 0.24;
      const f = flashes.current[i], rp = ripples.current[i];
      if (f && rp) {
        f.visible = rp.visible = hit > 0 && hit < 1;
        if (f.visible) {
          f.scale.setScalar(0.04 + Math.sqrt(hit) * 0.14);
          mats.flash[i].opacity = (1 - hit) * (1 - hit);
          rp.scale.setScalar(0.05 + hit * 0.36);
          mats.ripple[i].opacity = (1 - hit) * 0.95;
          domeGlow = Math.max(domeGlow, 1 - hit);
        }
      }
    });
    mats.dome.opacity = 0.2 + domeGlow * 0.3 + flash.current * 0.6;

    if (sat.current) {
      const a = t * 0.35;
      sat.current.position.set(Math.cos(a) * R * 1.3, 0, Math.sin(a) * R * 1.3);
    }
  });

  return (
    <group ref={spin}>
      <group rotation={[built.tilt, 0, 0]}>
        <group rotation={[0, built.turn, 0]}>
          {/* The body of the globe hides the lines on its far side */}
          <mesh ref={globe} material={mats.page}>
            <sphereGeometry args={[R * 0.992, 64, 40]} />
          </mesh>
          <lineSegments geometry={built.grid} material={mats.grid} />

          {/* India: the land, its states, and the national border with light running along it */}
          <mesh geometry={built.land} material={mats.land} renderOrder={1} />
          <Line points={built.inner} segments color="#fff3d6" lineWidth={0.7} transparent opacity={0.5} depthWrite={false} renderOrder={2} />
          <Line points={built.edge} segments color={MAP_GOLD} lineWidth={3.6} transparent opacity={0.14} depthWrite={false} renderOrder={2} />
          <Line points={built.edge} segments color={MAP_GOLD} lineWidth={1.5} transparent opacity={1} depthWrite={false} renderOrder={3} />
          <Line points={built.isles} segments color={MAP_GOLD} lineWidth={1} transparent opacity={0.9} depthWrite={false} renderOrder={3} />
          <Line ref={flow} points={built.edge} segments color="#fffbe8" lineWidth={2.8} transparent opacity={0.95} depthWrite={false} dashed dashSize={0.16} gapSize={1.1} renderOrder={4} />

          {/* Indore: where it is built, and the coverage that spreads from it */}
          <group position={built.indore} quaternion={flatAt(built.indore)}>
            <mesh material={mats.gold}>
              <sphereGeometry args={[0.032, 16, 12]} />
            </mesh>
            {[0, 1, 2].map((i) => (
              <mesh
                key={i}
                ref={(el) => {
                  rings.current[i] = el;
                }}
                position={[0, 0, 0.01]}
                material={mats.rings[i]}
              >
                <ringGeometry args={[0.955, 1, 72]} />
              </mesh>
            ))}
          </group>

          {/* The dome over the country */}
          <group position={built.centre} quaternion={flatAt(built.centre)}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.dome} renderOrder={5}>
              <sphereGeometry args={[DOME, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>

          {built.places.map(({ place, at }) => (
            <PlaceLabel key={place.name} place={place} at={at} occlude={globe} />
          ))}

          {/* Launch points */}
          {built.batteries.map((b, i) => (
            <mesh key={i} position={b} quaternion={flatAt(b)} material={mats.gold}>
              <circleGeometry args={[0.022, 4]} />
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
                <coneGeometry args={[0.03, 0.13, 10]} />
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
                <coneGeometry args={[0.026, 0.11, 10]} />
                <mesh material={mats.goldGlow}>
                  <sphereGeometry args={[0.044, 14, 10]} />
                </mesh>
              </mesh>
              <mesh
                ref={(el) => {
                  blips.current[i] = el;
                }}
                position={tr.origin}
                quaternion={flatAt(tr.origin)}
                material={mats.blip[i]}
                visible={false}
              >
                <ringGeometry args={[0.8, 1, 40]} />
              </mesh>
              <mesh
                ref={(el) => {
                  launches.current[i] = el;
                }}
                position={tr.base}
                quaternion={flatAt(tr.base)}
                material={mats.launch[i]}
                visible={false}
              >
                <ringGeometry args={[0.82, 1, 40]} />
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
              <mesh
                ref={(el) => {
                  ripples.current[i] = el;
                }}
                position={tr.hit}
                quaternion={tr.ripple}
                material={mats.ripple[i]}
                visible={false}
              >
                <ringGeometry args={[0.9, 1, 48]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      <mesh material={mats.air}>
        <sphereGeometry args={[R * 1.08, 64, 40]} />
      </mesh>

      {/* A satellite in orbit, for scale and motion */}
      <group rotation={[0.5, 0, 0.35]}>
        <primitive object={orbitLine} />
        <mesh ref={sat} material={mats.bright}>
          <boxGeometry args={[0.07, 0.07, 0.07]} />
        </mesh>
      </group>
    </group>
  );
}

export default function VisionGlobe() {
  const theme = useTheme();
  const [ref, inView] = useInView<HTMLDivElement>({ margin: "150px" });
  const ctl = useRef<Control>({ active: false, yaw: 0, pitch: 0, vYaw: 0, vPitch: 0, moved: 0, lastX: 0, lastY: 0, scrambleAt: -1, releasedAt: 0 });
  const [grabbing, setGrabbing] = useState(false);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(ctl.current, { active: true, moved: 0, lastX: e.clientX, lastY: e.clientY, vYaw: 0, vPitch: 0 });
    setGrabbing(true);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const k = ctl.current;
    if (!k.active) return;
    const dx = e.clientX - k.lastX, dy = e.clientY - k.lastY;
    k.lastX = e.clientX;
    k.lastY = e.clientY;
    k.moved += Math.abs(dx) + Math.abs(dy);
    k.vYaw = dx * 0.0045;
    k.vPitch = dy * 0.003;
    k.yaw += k.vYaw;
    k.pitch = THREE.MathUtils.clamp(k.pitch + k.vPitch, -0.45, 0.45);
  };
  const up = () => {
    const k = ctl.current;
    if (!k.active) return;
    k.active = false;
    k.releasedAt = performance.now();
    setGrabbing(false);
    if (k.moved < 6) k.scrambleAt = performance.now(); // a click, not a drag
  };

  return (
    <div
      ref={ref}
      className={`h-full w-full select-none ${grabbing ? "cursor-grabbing" : "cursor-grab"}`}
      style={{ touchAction: "pan-y" }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      title="Drag to turn the globe. Click to scramble the interceptors."
    >
      <Canvas dpr={[1, 2]} frameloop={inView ? "always" : "never"} flat camera={{ position: [0, 0, 6.5], fov: 36 }} gl={{ alpha: true, antialias: true }}>
        <Scene theme={theme} ctl={ctl} />
      </Canvas>
    </div>
  );
}
