"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M, finGeometry } from "../materials";

/**
 * Bullet-bodied quad interceptor. The airframe's long axis is +Y (nose up):
 * it lifts off vertically on four rotors, then pitches over and flies nose-first.
 */

const ARMS = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);
const ARM_R = 0.9; // motor axis distance from the body axis
const PROP_R = 0.46;
const CYCLE = 14; // seconds: hover, pitch over, dash, flare back

/* ------------------------------------------------------------------ */
/* Procedural textures                                                 */
/* ------------------------------------------------------------------ */

/** Painted composite skin: panel joints, access hatch, fasteners, stencils, identification band. */
function fuselageTextures() {
  const W = 1536;
  const H = 1840;
  const PPU = 889; // pixels per scene unit, both ways
  const make = () => {
    const el = document.createElement("canvas");
    el.width = W;
    el.height = H;
    return [el, el.getContext("2d")!] as const;
  };
  const [cEl, c] = make();
  const [dEl, d] = make(); // R = height, G = roughness, B = metalness
  const X = (u: number) => u * W;
  const Y = (v: number) => (1 - v) * H; // v = 0 at the tail, 1 at the nose joint

  c.fillStyle = "#33363d";
  c.fillRect(0, 0, W, H);
  d.fillStyle = "rgb(128,122,60)";
  d.fillRect(0, 0, W, H);

  // Lighter forward section, darker tail cone
  c.fillStyle = "#3c4048";
  c.fillRect(0, Y(0.95), W, Y(0.6) - Y(0.95));
  c.fillStyle = "#2a2c32";
  c.fillRect(0, Y(0.16), W, H - Y(0.16));
  c.fillStyle = "#24262b";
  c.fillRect(0, 0, W, Y(0.95));

  // Faint lengthwise brushing so the paint is not perfectly flat
  for (let i = 0; i < 900; i++) {
    c.fillStyle = `rgba(${Math.random() > 0.5 ? "255,255,255" : "0,0,0"},${0.012 + Math.random() * 0.02})`;
    c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 40 + Math.random() * 260);
  }

  const both = (col: string, data: string, fn: (g: CanvasRenderingContext2D) => void) => {
    c.fillStyle = c.strokeStyle = col;
    fn(c);
    d.fillStyle = d.strokeStyle = data;
    fn(d);
  };
  const joint = (v: number) => {
    both("#101114", "rgb(40,150,40)", (g) => g.fillRect(0, Y(v) - 2.5, W, 5));
    c.fillStyle = "rgba(255,255,255,0.07)";
    c.fillRect(0, Y(v) + 2.5, W, 1.5);
  };
  const screw = (u: number, v: number, r = 9) => {
    both("#8a8d94", "rgb(170,70,255)", (g) => {
      g.beginPath();
      g.arc(X(u), Y(v), r, 0, Math.PI * 2);
      g.fill();
    });
    both("#1a1b1f", "rgb(60,140,255)", (g) => {
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(X(u) - r * 0.6, Y(v));
      g.lineTo(X(u) + r * 0.6, Y(v));
      g.moveTo(X(u), Y(v) - r * 0.6);
      g.lineTo(X(u), Y(v) + r * 0.6);
      g.stroke();
    });
  };
  /** `cap` is the letter height in scene units. `along` runs the text tail-to-nose. */
  const text = (s: string, u: number, v: number, cap: number, o: { along?: boolean; col?: string } = {}) => {
    both(o.col ?? "#d8d5ca", "rgb(134,170,40)", (g) => {
      g.save();
      g.translate(X(u), Y(v));
      if (o.along) g.rotate(-Math.PI / 2);
      g.font = `700 ${(cap * PPU) / 0.72}px "Arial Narrow", Arial, Helvetica, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(s, 0, 0);
      g.restore();
    });
  };

  // Section joints
  [0.16, 0.46, 0.6, 0.95].forEach(joint);

  // Identification band (painted metallic gold) and pinstripe
  both("#c39a34", "rgb(132,84,235)", (g) => g.fillRect(0, Y(0.725), W, Y(0.7) - Y(0.725)));
  both("#c39a34", "rgb(132,84,235)", (g) => g.fillRect(0, Y(0.745), W, 5));
  both("#c39a34", "rgb(132,84,235)", (g) => g.fillRect(0, Y(0.938), W, 6));

  // Hazard ring ahead of the payload bay
  const hz0 = Y(0.49);
  const hzH = Y(0.472) - hz0;
  c.save();
  c.beginPath();
  c.rect(0, hz0, W, hzH);
  c.clip();
  c.fillStyle = "#d4a81f";
  c.fillRect(0, hz0, W, hzH);
  c.fillStyle = "#15161a";
  for (let x = -hzH; x < W + hzH; x += hzH * 1.6) {
    c.beginPath();
    c.moveTo(x, hz0 + hzH);
    c.lineTo(x + hzH * 0.8, hz0 + hzH);
    c.lineTo(x + hzH * 1.8, hz0);
    c.lineTo(x + hzH, hz0);
    c.fill();
  }
  c.restore();

  // Battery / payload hatch on the -Z side
  both("#0f1013", "rgb(40,150,40)", (g) => {
    g.lineWidth = 5;
    g.strokeRect(X(0.41), Y(0.44), X(0.59) - X(0.41), Y(0.2) - Y(0.44));
  });
  for (const u of [0.425, 0.575]) for (const v of [0.22, 0.32, 0.42]) screw(u, v);
  text("BATT", 0.5, 0.39, 0.045);
  text("7S  LI-ION", 0.5, 0.355, 0.026);
  // Latch
  both("#8a8d94", "rgb(160,80,255)", (g) => g.fillRect(X(0.485), Y(0.245), X(0.03), 26));

  // Fastener rings
  for (let i = 0; i < 8; i++) {
    screw((i + 0.5) / 8, 0.965, 8);
    screw((i + 0.5) / 8, 0.145, 8);
    screw((i + 0.5) / 8, 0.615, 7);
  }

  // Stencils on both flanks
  for (const u of [0.25, 0.75]) {
    text("GOLDEN PEARL", u, 0.325, 0.062, { along: true });
    text("GP-01", u, 0.83, 0.1);
    text("INTERCEPTOR", u, 0.775, 0.03);
    text("S/N GP01-0418", u, 0.655, 0.024);
  }
  // Small cautions next to each arm root
  for (const u of [0.0, 0.5]) text("⚠ ROTORS", (u + 0.125) % 1, 0.635, 0.022, { col: "#d4a81f" });
  text("▲ FWD", 0.0 + 0.06, 0.9, 0.028);
  text("▲ FWD", 0.5, 0.9, 0.028);

  const map = new THREE.CanvasTexture(cEl);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const data = new THREE.CanvasTexture(dEl);
  data.anisotropy = 8;
  return { map, data };
}

/** Twill carbon-fibre weave. */
function carbonTexture() {
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const g = el.getContext("2d")!;
  const n = 8;
  const s = 64 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const warp = (i + j) % 4 < 2;
      const grad = warp ? g.createLinearGradient(i * s, 0, (i + 1) * s, 0) : g.createLinearGradient(0, j * s, 0, (j + 1) * s);
      grad.addColorStop(0, "#0f1014");
      grad.addColorStop(0.5, warp ? "#2c2d32" : "#222328");
      grad.addColorStop(1, "#0f1014");
      g.fillStyle = grad;
      g.fillRect(i * s, j * s, s, s);
    }
  }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** What a spinning propeller looks like to the eye: a faint streaked disc. */
function blurDiscTexture() {
  const S = 256;
  const el = document.createElement("canvas");
  el.width = el.height = S;
  const g = el.getContext("2d")!;
  const grad = g.createRadialGradient(S / 2, S / 2, S * 0.06, S / 2, S / 2, S / 2);
  grad.addColorStop(0, "rgba(40,40,46,0)");
  grad.addColorStop(0.18, "rgba(70,72,80,0.55)");
  grad.addColorStop(0.7, "rgba(95,97,105,0.4)");
  grad.addColorStop(0.93, "rgba(150,150,158,0.5)");
  grad.addColorStop(1, "rgba(150,150,158,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  // Three brighter lobes where blades dwell under strobing light
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 3; k++) {
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate((k * Math.PI * 2) / 3);
    const lobe = g.createLinearGradient(0, -S * 0.09, 0, S * 0.09);
    lobe.addColorStop(0, "rgba(200,200,210,0)");
    lobe.addColorStop(0.5, "rgba(200,200,210,0.22)");
    lobe.addColorStop(1, "rgba(200,200,210,0)");
    g.fillStyle = lobe;
    g.beginPath();
    g.moveTo(S * 0.04, 0);
    g.lineTo(S * 0.47, -S * 0.09);
    g.lineTo(S * 0.47, S * 0.09);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

/** One propeller blade along +X with real twist and taper. Thrust axis is +Y. */
function bladeGeometry(R = PROP_R, hub = 0.03) {
  const N = 18;
  const pos: number[] = [];
  const idx: number[] = [];
  const PITCH = 0.56; // advance per revolution
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const r = hub + (R - hub) * t;
    const chord = 0.012 + 0.105 * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.45 * t * t) + 0.018 * (1 - t);
    const a = Math.atan(PITCH / (2 * Math.PI * Math.max(r, 0.07)));
    const th = 0.016 * (1 - 0.7 * t) + 0.002;
    const sweep = -0.035 * t * t;
    // Section: leading edge, upper camber, trailing edge, lower surface
    const sec: [number, number][] = [
      [0.36 * chord, 0],
      [0.08 * chord, th * 0.62],
      [-0.64 * chord, 0],
      [0.02 * chord, -th * 0.38],
    ];
    for (const [cu, nv] of sec) {
      const y = cu * Math.sin(a) + nv * Math.cos(a);
      const z = cu * Math.cos(a) - nv * Math.sin(a) + sweep;
      pos.push(r, y, z);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k;
      const b = i * 4 + ((k + 1) % 4);
      const c = a + 4;
      const d = b + 4;
      idx.push(a, c, b, b, c, d);
    }
  }
  const tip = N * 4;
  idx.push(tip, tip + 1, tip + 2, tip, tip + 2, tip + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const lathe = (pts: [number, number][], seg = 48) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

/* ------------------------------------------------------------------ */
/* Model                                                               */
/* ------------------------------------------------------------------ */

type Kit = ReturnType<typeof buildKit>;

function buildKit() {
  const skin = fuselageTextures();
  const weave = carbonTexture();
  const weaveFin = weave.clone();
  weaveFin.needsUpdate = true; // a cloned canvas texture is not uploaded until flagged
  weaveFin.repeat.set(9, 9);
  weave.repeat.set(10, 3);
  const disc = blurDiscTexture();

  // Fuselage profile, sampled evenly along its length so the artwork is not stretched.
  const curve = new THREE.SplineCurve(
    (
      [
        [0.1, -1.0],
        [0.17, -0.9],
        [0.235, -0.7],
        [0.268, -0.4],
        [0.275, 0.0],
        [0.275, 0.45],
        [0.262, 0.75],
        [0.232, 0.93],
        [0.2, 1.02],
      ] as [number, number][]
    ).map(([r, y]) => new THREE.Vector2(r, y)),
  );
  const fuselage = new THREE.LatheGeometry(curve.getSpacedPoints(90), 72);

  const arm = new THREE.CylinderGeometry(0.03, 0.037, ARM_R - 0.27, 20);
  arm.rotateZ(Math.PI / 2);
  arm.scale(1, 2.5, 0.9); // streamline section: chord along the flight axis

  const bellTop = (() => {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.088, 0, Math.PI * 2, false);
    const centre = new THREE.Path();
    centre.absarc(0, 0, 0.014, 0, Math.PI * 2, true);
    s.holes.push(centre);
    for (let k = 0; k < 6; k++) {
      const h = new THREE.Path();
      const a = (k / 6) * Math.PI * 2;
      h.absarc(Math.cos(a) * 0.056, Math.sin(a) * 0.056, 0.018, 0, Math.PI * 2, true);
      s.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    return g;
  })();

  const fin = finGeometry(0.5, 0.2, 0.34, 0.27, 0.02);
  // Give the fin plate weave-friendly UVs.
  {
    const p = fin.attributes.position;
    const uv = fin.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
  }

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

  return {
    geo: {
      fuselage,
      dome: lathe([
        [0.2, 1.02],
        [0.198, 1.08],
        [0.172, 1.2],
        [0.115, 1.29],
        [0.055, 1.33],
        [0, 1.342],
      ]),
      pod: lathe(
        [
          [0, -0.38],
          [0.034, -0.31],
          [0.066, -0.18],
          [0.087, -0.03],
          [0.093, 0.035],
        ],
        28,
      ),
      arm,
      bellTop,
      blade: bladeGeometry(),
      fin,
    },
    mat: {
      skin: phys({ map: skin.map, bumpMap: skin.data, bumpScale: 1.6, roughnessMap: skin.data, metalnessMap: skin.data, roughness: 1, metalness: 1, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
      carbonArm: phys({ map: weave, roughness: 0.42, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.18 }),
      carbonFin: phys({ map: weaveFin, roughness: 0.55, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.6 }),
      dome: phys({ color: "#dfe7f2", transparent: true, opacity: 0.22, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4, depthWrite: false }),
      lens: phys({ color: "#1c1040", roughness: 0.05, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.5 }),
      anod: std({ color: "#1d1e24", roughness: 0.3, metalness: 0.92 }),
      alu: std({ color: "#8f929b", roughness: 0.32, metalness: 1 }),
      copper: std({ color: "#b4652a", roughness: 0.42, metalness: 1 }),
      rubber: std({ color: "#0f1014", roughness: 0.92 }),
      blade: std({ color: "#1a1b1f", roughness: 0.38, metalness: 0.2, transparent: true, side: THREE.DoubleSide }),
      disc: new THREE.MeshBasicMaterial({ map: disc, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      streak: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6ad").multiplyScalar(1.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
      navRed: new THREE.MeshBasicMaterial({ toneMapped: false }),
      navGreen: new THREE.MeshBasicMaterial({ toneMapped: false }),
      strobe: new THREE.MeshBasicMaterial({ toneMapped: false }),
    },
    textures: [skin.map, skin.data, weave, weaveFin, disc],
  };
}

const RED = new THREE.Color("#ff2a1f");
const GREEN = new THREE.Color("#2cff6a");
const WHITE = new THREE.Color("#ffffff");

/** Brushless outrunner with a three-blade propeller. `spin` receives the rotating part. */
function Rotor({ kit, ccw, spin }: { kit: Kit; ccw: boolean; spin: (el: THREE.Group | null) => void }) {
  const { geo, mat } = kit;
  return (
    <group>
      {/* Streamlined pod behind the motor (houses the speed controller) */}
      <mesh geometry={geo.pod} material={mat.carbonArm} />
      {/* Mount and stator */}
      <mesh position={[0, 0.045, 0]} material={mat.anod}>
        <cylinderGeometry args={[0.094, 0.094, 0.02, 32]} />
      </mesh>
      <mesh position={[0, 0.085, 0]} material={mat.copper}>
        <cylinderGeometry args={[0.068, 0.068, 0.062, 24]} />
      </mesh>
      <mesh position={[0, 0.085, 0]} material={mat.alu}>
        <cylinderGeometry args={[0.03, 0.03, 0.07, 16]} />
      </mesh>

      <group ref={spin}>
        {/* Rotor bell */}
        <mesh position={[0, 0.112, 0]} material={mat.anod}>
          <cylinderGeometry args={[0.088, 0.088, 0.076, 36, 1, true]} />
        </mesh>
        <mesh geometry={geo.bellTop} position={[0, 0.15, 0]} material={mat.anod} />
        {[0.074, 0.152].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
            <torusGeometry args={[0.0885, 0.0035, 8, 40]} />
          </mesh>
        ))}
        {/* Shaft, hub, lock nut */}
        <mesh position={[0, 0.19, 0]} material={mat.alu}>
          <cylinderGeometry args={[0.012, 0.012, 0.09, 12]} />
        </mesh>
        <mesh position={[0, 0.185, 0]} material={mat.blade}>
          <cylinderGeometry args={[0.036, 0.04, 0.03, 20]} />
        </mesh>
        <mesh position={[0, 0.215, 0]} material={M.gold}>
          <cylinderGeometry args={[0.02, 0.022, 0.026, 6]} />
        </mesh>
        {/* Blades: mirrored on counter-rotating rotors */}
        <group position={[0, 0.185, 0]} scale={[1, 1, ccw ? -1 : 1]}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} geometry={geo.blade} rotation={[0, (k * Math.PI * 2) / 3, 0]} material={mat.blade} />
          ))}
        </group>
        <mesh position={[0, 0.187, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.disc}>
          <circleGeometry args={[PROP_R, 48]} />
        </mesh>
      </group>
    </group>
  );
}

const STREAKS = 16;

export default function InterceptorDrone() {
  const kit = useMemo(buildKit, []);
  const { geo, mat } = kit;

  const root = useRef<THREE.Group>(null);
  const gimbal = useRef<THREE.Group>(null);
  const rotors = useRef<(THREE.Group | null)[]>([]);
  const streaks = useRef<THREE.InstancedMesh>(null);

  const streakData = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, i) => ({
        a: (i / STREAKS) * Math.PI * 2 + Math.sin(i * 12.9) * 0.4,
        r: 0.7 + ((i * 0.618) % 1) * 1.0,
        speed: 5 + ((i * 0.37) % 1) * 4,
        len: 0.35 + ((i * 0.77) % 1) * 0.7,
        off: (i * 1.71) % 4.6,
      })),
    [],
  );
  const scratch = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (streaks.current) streaks.current.frustumCulled = false;
  }, []);

  useEffect(
    () => () => {
      Object.values(kit.geo).forEach((g) => g.dispose());
      Object.values(kit.mat).forEach((m) => m.dispose());
      kit.textures.forEach((t) => t.dispose());
    },
    [kit],
  );

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    // 0 = hovering nose-up, 1 = pitched over in a high-speed dash
    const dash = THREE.MathUtils.smoothstep(p, 2.6, 5.0) - THREE.MathUtils.smoothstep(p, 10.6, 13.2);
    const throttle = 0.42 + 0.58 * dash;

    if (root.current) {
      const buzz = Math.sin(t * 61) * 0.0025 * throttle;
      root.current.rotation.set(0.16 + Math.sin(t * 1.3) * 0.035 * (1 - dash * 0.5), 0, THREE.MathUtils.lerp(-0.2, -1.06, dash) + Math.sin(t * 1.7) * 0.03);
      root.current.position.set(Math.sin(t * 0.8) * 0.04 * (1 - dash), buzz + Math.sin(t * 1.1) * 0.03, 0);
    }

    // Rotors: blades are readable at hover and smear into a disc at full power.
    const omega = THREE.MathUtils.lerp(20, 64, throttle);
    rotors.current.forEach((g, i) => {
      if (g) g.rotation.y += dt * omega * (i % 2 ? -1 : 1);
    });
    mat.blade.opacity = THREE.MathUtils.lerp(0.95, 0.1, dash);
    mat.disc.opacity = THREE.MathUtils.lerp(0.16, 0.5, dash);

    // Seeker: searches while hovering, holds steady once committed.
    if (gimbal.current) {
      const search = 1 - dash * 0.85;
      gimbal.current.rotation.x = Math.sin(t * 0.9) * 0.34 * search + Math.sin(t * 7) * 0.012;
      gimbal.current.rotation.z = Math.sin(t * 0.63 + 1) * 0.34 * search;
    }

    // Navigation lights and tail strobe
    const blink = Math.sin(t * 5) > 0.2 ? 1 : 0.15;
    mat.navRed.color.copy(RED).multiplyScalar(0.3 + blink * 3.2);
    mat.navGreen.color.copy(GREEN).multiplyScalar(0.3 + blink * 3.2);
    const sp = t % 1.3;
    mat.strobe.color.copy(WHITE).multiplyScalar(sp < 0.06 || (sp > 0.16 && sp < 0.22) ? 6 : 0.12);

    // Airflow streaks, only while dashing
    mat.streak.opacity = dash * 0.28;
    const im = streaks.current;
    if (im) {
      im.visible = dash > 0.02;
      if (im.visible) {
        streakData.forEach((d, i) => {
          const y = 2.3 - ((t * d.speed + d.off) % 4.6);
          scratch.position.set(Math.cos(d.a) * d.r, y, Math.sin(d.a) * d.r);
          scratch.scale.set(1, d.len * (0.4 + dash * 0.8), 1);
          scratch.updateMatrix();
          im.setMatrixAt(i, scratch.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group scale={1.12}>
      <group ref={root}>
        {/* Airframe */}
        <mesh geometry={geo.fuselage} material={mat.skin} />

        {/* Seeker bay under a clear nose dome */}
        <mesh position={[0, 1.022, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.anod}>
          <circleGeometry args={[0.198, 40]} />
        </mesh>
        <mesh position={[0, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
          <torusGeometry args={[0.2, 0.008, 10, 56]} />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[k * 0.105, 1.09, 0]} material={mat.alu}>
            <boxGeometry args={[0.014, 0.13, 0.04]} />
          </mesh>
        ))}
        <group ref={gimbal} position={[0, 1.14, 0]}>
          <mesh material={mat.anod}>
            <sphereGeometry args={[0.082, 32, 24]} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} material={mat.alu}>
            <cylinderGeometry args={[0.014, 0.014, 0.2, 12]} />
          </mesh>
          {/* Day camera */}
          <mesh position={[-0.022, 0.078, 0]} material={mat.anod}>
            <cylinderGeometry args={[0.04, 0.044, 0.05, 28]} />
          </mesh>
          <mesh position={[-0.022, 0.104, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.lens}>
            <circleGeometry args={[0.034, 28]} />
          </mesh>
          <mesh position={[-0.022, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.gold}>
            <ringGeometry args={[0.034, 0.039, 28]} />
          </mesh>
          {/* Thermal channel */}
          <mesh position={[0.045, 0.07, 0]} material={mat.anod}>
            <cylinderGeometry args={[0.02, 0.022, 0.04, 20]} />
          </mesh>
          <mesh position={[0.045, 0.0905, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.lens}>
            <circleGeometry args={[0.016, 20]} />
          </mesh>
        </group>
        <mesh geometry={geo.dome} material={mat.dome} />

        {/* Arm hub: machined collar the four arms bolt into */}
        <mesh position={[0, 0.1, 0]} material={mat.anod}>
          <cylinderGeometry args={[0.284, 0.284, 0.2, 56]} />
        </mesh>
        {[0.0, 0.2].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
            <torusGeometry args={[0.284, 0.006, 8, 64]} />
          </mesh>
        ))}

        {ARMS.map((a, i) => (
          <group key={a} rotation={[0, a, 0]} position={[0, 0.1, 0]}>
            {/* Socket and bolts */}
            <mesh position={[0.305, 0, 0]} material={mat.anod}>
              <boxGeometry args={[0.09, 0.17, 0.1]} />
            </mesh>
            {[-0.055, 0.055].map((y) => (
              <mesh key={y} position={[0.352, y, 0]} rotation={[0, 0, Math.PI / 2]} material={mat.alu}>
                <cylinderGeometry args={[0.013, 0.013, 0.01, 6]} />
              </mesh>
            ))}
            <mesh geometry={geo.arm} position={[(ARM_R + 0.27) / 2, 0, 0]} material={mat.carbonArm} />
            <group position={[ARM_R, 0, 0]}>
              <Rotor
                kit={kit}
                ccw={i % 2 === 1}
                spin={(el) => {
                  rotors.current[i] = el;
                }}
              />
              {/* Navigation light on the pod tail: red to port, green to starboard */}
              <mesh position={[0, -0.36, 0]} material={Math.cos(a) < 0 ? mat.navRed : mat.navGreen}>
                <sphereGeometry args={[0.017, 12, 10]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* GNSS antenna puck on the spine */}
        <group position={[0, 0.52, 0.276]}>
          <mesh material={mat.anod}>
            <boxGeometry args={[0.13, 0.13, 0.03]} />
          </mesh>
          <mesh position={[0, 0, 0.017]} material={M.ceramic}>
            <boxGeometry args={[0.09, 0.09, 0.008]} />
          </mesh>
        </group>

        {/* Tail fins double as landing legs */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, -0.7, 0]}>
            <mesh geometry={geo.fin} material={mat.carbonFin} rotation={[0, 0, -Math.PI / 2]} position={[0.225, 0.03, 0]} />
            <mesh position={[0.565, -0.335, 0]} material={mat.rubber}>
              <sphereGeometry args={[0.026, 14, 10]} />
            </mesh>
          </group>
        ))}

        {/* Data-link and video antennas */}
        {[Math.PI / 4, (5 * Math.PI) / 4].map((a) => (
          <group key={a} rotation={[0, a, 0]} position={[0, -0.5, 0]}>
            <group position={[0.262, 0, 0]} rotation={[0, 0, -2.2]}>
              <mesh position={[0, 0.02, 0]} material={M.gold}>
                <cylinderGeometry args={[0.013, 0.013, 0.04, 6]} />
              </mesh>
              <mesh position={[0, 0.2, 0]} material={mat.rubber}>
                <cylinderGeometry args={[0.007, 0.007, 0.34, 8]} />
              </mesh>
              <mesh position={[0, 0.39, 0]} material={mat.rubber}>
                <cylinderGeometry args={[0.012, 0.012, 0.1, 10]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* Tail cap and strobe */}
        <mesh position={[0, -1.005, 0]} material={mat.anod}>
          <cylinderGeometry args={[0.1, 0.092, 0.02, 32]} />
        </mesh>
        <mesh position={[0, -1.022, 0]} material={mat.strobe}>
          <sphereGeometry args={[0.03, 16, 12]} />
        </mesh>

        {/* Airflow */}
        <instancedMesh ref={streaks} args={[undefined, undefined, STREAKS]} material={mat.streak}>
          <boxGeometry args={[0.003, 1, 0.003]} />
        </instancedMesh>
      </group>
    </group>
  );
}
