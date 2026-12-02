"use client";

/**
 * Building blocks for realistic circuit boards.
 *
 * Everything here is authored in millimetres with the board's top surface at
 * y = 0, x to the right and z toward the viewer. The model that uses these
 * parts applies one overall scale.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { roundedRect } from "../materials";

export type P2 = [number, number];

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

/** Part materials. */
export const PM = {
  epoxy: std({ color: "#15161a", roughness: 0.62, metalness: 0.05 }),
  tin: std({ color: "#c4c7cd", roughness: 0.3, metalness: 1 }),
  enig: std({ color: "#c9a244", roughness: 0.3, metalness: 1 }),
  mlcc: std({ color: "#7f6848", roughness: 0.55, metalness: 0.1 }),
  resistor: std({ color: "#101114", roughness: 0.5 }),
  ferrite: std({ color: "#3d3e44", roughness: 0.85, metalness: 0.2 }),
  can: std({ color: "#b4b7bf", roughness: 0.25, metalness: 1 }),
  steel: std({ color: "#9da0a8", roughness: 0.32, metalness: 1 }),
  nylon: std({ color: "#cfc8b3", roughness: 0.6 }),
  cavity: std({ color: "#08080a", roughness: 0.85 }),
  silRed: std({ color: "#a81218", roughness: 0.5 }),
  silBlack: std({ color: "#0d0d0f", roughness: 0.45 }),
  xt: std({ color: "#e0aa08", roughness: 0.5 }),
  sleeve: std({ color: "#15161c", roughness: 0.38, metalness: 0.25 }),
  stripe: std({ color: "#b8923a", roughness: 0.45, metalness: 0.6 }),
  rubber: std({ color: "#0d0d0f", roughness: 0.9 }),
  grommet: std({ color: "#99560c", roughness: 0.78, side: THREE.DoubleSide }),
  anod: std({ color: "#4a4d57", roughness: 0.34, metalness: 0.9 }),
  thermal: std({ color: "#8fa3b5", roughness: 0.95 }),
  fr4: std({ color: "#2b2a1f", roughness: 0.7 }),
};

/** Rotates a board-plane vector the same way `rotation.y = a` does. */
export const rot2 = (x: number, z: number, a: number): P2 => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];

/** PCB-style route between two points: one 45-degree leg, then a straight run. */
export function route(a: P2, b: P2): P2[] {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const m = Math.min(Math.abs(dx), Math.abs(dz));
  const mid: P2 = [a[0] + Math.sign(dx) * m, a[1] + Math.sign(dz) * m];
  return [a, mid, b];
}

/* ------------------------------------------------------------------ */
/* Board texture painter                                               */
/* ------------------------------------------------------------------ */

const FINISH = {
  gold: ["#c9a548", "rgb(150,72,255)"],
  tin: ["#b6b9c0", "rgb(150,60,255)"],
} as const;
const SILK = ["#dcd9ce", "rgb(166,225,0)"] as const;

/**
 * Paints a board's artwork onto two canvases at once: the visible colour, and
 * a data map (R = height, G = roughness, B = metalness) so copper sits proud
 * of the mask and exposed pads shine like metal.
 */
export type BoardTint = { mask: string; pour: string; trace: string };
const BLACK_MASK: BoardTint = { mask: "#08090c", pour: "#0e1015", trace: "#14161d" };

export class BoardPainter {
  private c: CanvasRenderingContext2D;
  private o: CanvasRenderingContext2D;
  private cv: HTMLCanvasElement;
  private ov: HTMLCanvasElement;

  constructor(
    readonly w: number,
    readonly d: number,
    /** Solder-mask colour, and the slightly lighter shades copper shows through it. */
    private tint: BoardTint = BLACK_MASK,
  ) {
    const mask = tint.mask;
    const ppm = 2048 / Math.max(w, d);
    const make = () => {
      const el = document.createElement("canvas");
      el.width = Math.round(w * ppm);
      el.height = Math.round(d * ppm);
      const g = el.getContext("2d")!;
      // Draw in millimetres, origin at the board centre.
      g.setTransform(ppm, 0, 0, ppm, (w / 2) * ppm, (d / 2) * ppm);
      g.lineCap = "round";
      g.lineJoin = "round";
      return [el, g] as const;
    };
    [this.cv, this.c] = make();
    [this.ov, this.o] = make();
    this.c.fillStyle = mask;
    this.c.fillRect(-w / 2, -d / 2, w, d);
    this.o.fillStyle = "rgb(100,150,0)";
    this.o.fillRect(-w / 2, -d / 2, w, d);
  }

  private draw(col: string, data: string, fn: (g: CanvasRenderingContext2D) => void) {
    this.c.fillStyle = this.c.strokeStyle = col;
    fn(this.c);
    this.o.fillStyle = this.o.strokeStyle = data;
    fn(this.o);
  }

  private static path(g: CanvasRenderingContext2D, pts: P2[]) {
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
  }

  /** Copper pour under the mask. */
  pour(pts: P2[]) {
    this.draw(this.tint.pour, "rgb(120,140,0)", (g) => {
      BoardPainter.path(g, pts);
      g.closePath();
      g.fill();
    });
  }

  /** Copper trace under the mask. */
  trace(pts: P2[], width = 0.2) {
    this.draw(this.tint.trace, "rgb(134,132,0)", (g) => {
      g.lineWidth = width;
      BoardPainter.path(g, pts);
      g.stroke();
    });
  }

  pad(x: number, z: number, w: number, h: number, o: { finish?: keyof typeof FINISH; rot?: number; r?: number } = {}) {
    const [col, data] = FINISH[o.finish ?? "gold"];
    this.draw(col, data, (g) => {
      g.save();
      g.translate(x, z);
      g.rotate(-(o.rot ?? 0));
      g.beginPath();
      const r = Math.min(o.r ?? 0.12, w / 2, h / 2);
      if (g.roundRect) g.roundRect(-w / 2, -h / 2, w, h, r);
      else g.rect(-w / 2, -h / 2, w, h);
      g.fill();
      g.restore();
    });
  }

  disc(x: number, z: number, r: number, finish: keyof typeof FINISH = "gold") {
    const [col, data] = FINISH[finish];
    this.draw(col, data, (g) => {
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.fill();
    });
  }

  /** Exposed metal ring, e.g. a shield-contact land around the board edge. */
  ring(x: number, z: number, r: number, width: number, finish: keyof typeof FINISH = "gold") {
    const [col, data] = FINISH[finish];
    this.draw(col, data, (g) => {
      g.lineWidth = width;
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.stroke();
    });
  }

  via(x: number, z: number, r = 0.3) {
    this.disc(x, z, r);
    this.draw("#050506", "rgb(40,210,0)", (g) => {
      g.beginPath();
      g.arc(x, z, r * 0.45, 0, Math.PI * 2);
      g.fill();
    });
  }

  silkRect(x: number, z: number, w: number, h: number, rot = 0, lw = 0.12) {
    this.draw(SILK[0], SILK[1], (g) => {
      g.save();
      g.translate(x, z);
      g.rotate(-rot);
      g.lineWidth = lw;
      g.strokeRect(-w / 2, -h / 2, w, h);
      g.restore();
    });
  }

  silkLine(pts: P2[], lw = 0.12) {
    this.draw(SILK[0], SILK[1], (g) => {
      g.lineWidth = lw;
      BoardPainter.path(g, pts);
      g.stroke();
    });
  }

  silkDot(x: number, z: number, r = 0.2) {
    this.draw(SILK[0], SILK[1], (g) => {
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.fill();
    });
  }

  /** `size` is the cap height in millimetres. */
  silkText(text: string, x: number, z: number, size: number, o: { rot?: number; align?: CanvasTextAlign } = {}) {
    this.draw(SILK[0], SILK[1], (g) => {
      g.save();
      g.translate(x, z);
      g.rotate(-(o.rot ?? 0));
      // Draw at 100px and scale down: avoids browsers clamping tiny font sizes.
      g.scale(size / 72, size / 72);
      g.font = '700 100px "Arial Narrow", Arial, Helvetica, sans-serif';
      g.textAlign = o.align ?? "center";
      g.textBaseline = "middle";
      g.fillText(text, 0, 0);
      g.restore();
    });
  }

  textures() {
    const map = new THREE.CanvasTexture(this.cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const data = new THREE.CanvasTexture(this.ov);
    data.anisotropy = 8;
    return { map, data };
  }
}

/* ------------------------------------------------------------------ */
/* Board                                                               */
/* ------------------------------------------------------------------ */

export function Board({
  w,
  d,
  r,
  t = 1.6,
  holes,
  paint,
  tint,
  children,
}: {
  w: number;
  d: number;
  r: number;
  t?: number;
  holes: { x: number; z: number; r: number }[];
  paint: (p: BoardPainter) => void;
  tint?: BoardTint;
  children?: ReactNode;
}) {
  const built = useMemo(() => {
    // A corner radius of half the width means a round board.
    const shape = r >= Math.min(w, d) / 2 - 1e-6 ? new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false) : roundedRect(w, d, r);
    holes.forEach((h) => {
      const path = new THREE.Path();
      path.absarc(h.x, -h.z, h.r, 0, Math.PI * 2, true);
      shape.holes.push(path);
    });
    const geo = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 12 });
    // Map the artwork 1:1 onto the board outline.
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + d / 2) / d);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -t, 0);

    const painter = new BoardPainter(w, d, tint);
    paint(painter);
    const { map, data } = painter.textures();
    const top = new THREE.MeshPhysicalMaterial({
      map,
      roughnessMap: data,
      metalnessMap: data,
      bumpMap: data,
      bumpScale: 2.2,
      roughness: 1,
      metalness: 1,
      clearcoat: 0.08,
      clearcoatRoughness: 0.6,
      envMapIntensity: 0.55,
    });
    return { geo, top, map, data };
    // The board artwork is fixed for the lifetime of the model.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      built.geo.dispose();
      built.top.dispose();
      built.map.dispose();
      built.data.dispose();
    },
    [built],
  );

  return (
    <group>
      <mesh geometry={built.geo} material={[built.top, PM.fr4]} />
      {children}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Instancing helper                                                   */
/* ------------------------------------------------------------------ */

const Y = new THREE.Vector3(0, 1, 0);
const ONE = new THREE.Vector3(1, 1, 1);

export function matrixAt(x: number, y: number, z: number, ry = 0) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(Y, ry), ONE);
}

export function Inst({ geo, mat, items }: { geo: THREE.BufferGeometry; mat: THREE.Material; items: THREE.Matrix4[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    items.forEach((it, i) => m.setMatrixAt(i, it));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, mat, items.length]} />;
}

/* ------------------------------------------------------------------ */
/* IC packages                                                         */
/* ------------------------------------------------------------------ */

const labelCache = new Map<string, THREE.MeshStandardMaterial>();

/** Laser-etched top marking for a package. */
export function chipLabel(lines: string[], aspect = 1, o: { bg?: string; fg?: string; dot?: boolean } = {}) {
  const key = `${lines.join("|")}/${aspect.toFixed(2)}/${o.bg}/${o.fg}/${o.dot}`;
  const hit = labelCache.get(key);
  if (hit) return hit;
  const W = 256;
  const H = Math.round(256 / aspect);
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const g = el.getContext("2d")!;
  g.fillStyle = o.bg ?? "#16171b";
  g.fillRect(0, 0, W, H);
  g.fillStyle = o.fg ?? "#8b8e95";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const longest = Math.max(...lines.map((l) => l.length), 4);
  const size = Math.min((W * 1.5) / longest, (H * 0.62) / lines.length);
  g.font = `600 ${size}px Arial, Helvetica, sans-serif`;
  lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * size * 1.12));
  if (o.dot !== false) {
    g.fillStyle = "#2c2d33";
    g.beginPath();
    g.arc(W * 0.12, H - W * 0.12, W * 0.05, 0, Math.PI * 2);
    g.fill();
  }
  const map = new THREE.CanvasTexture(el);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = std({ map, roughness: 0.55, metalness: 0.05 });
  labelCache.set(key, mat);
  return mat;
}

type Placed = { x: number; z: number; rot?: number };

/** Leadless package (QFN / DFN / LGA): a body sitting flat on its pads. */
export function Chip({ x, z, rot = 0, w, d, h = 0.85, lines, children }: Placed & { w: number; d: number; h?: number; lines: string[]; children?: ReactNode }) {
  const label = useMemo(() => chipLabel(lines, w / d), [lines, w, d]);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2 + 0.04, 0]} material={PM.epoxy}>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      <mesh position={[0, h + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={label}>
        <planeGeometry args={[w * 0.96, d * 0.96]} />
      </mesh>
      {children}
    </group>
  );
}

/** Gull-wing package (QFP / SOIC / TSSOP). `sides` are the angles that carry leads. */
export function LeadedIc({
  x,
  z,
  rot = 0,
  w,
  d,
  h = 1.4,
  lines,
  pins,
  pitch,
  sides = [0, Math.PI],
}: Placed & { w: number; d: number; h?: number; lines: string[]; pins: number; pitch: number; sides?: number[] }) {
  const label = useMemo(() => chipLabel(lines, w / d), [lines, w, d]);
  const lw = Math.min(0.32, pitch * 0.5);
  const parts = useMemo(() => {
    const shoulder: THREE.Matrix4[] = [];
    const riser: THREE.Matrix4[] = [];
    const foot: THREE.Matrix4[] = [];
    for (const a of sides) {
      const half = (Math.abs(Math.sin(a)) > 0.5 ? w : d) / 2;
      const q = new THREE.Quaternion().setFromAxisAngle(Y, a);
      for (let i = 0; i < pins; i++) {
        const off = (i - (pins - 1) / 2) * pitch;
        const at = (lz: number, y: number) => new THREE.Matrix4().compose(new THREE.Vector3(off, y, lz).applyQuaternion(q), q, ONE);
        shoulder.push(at(half + 0.2, h * 0.55 + 0.1));
        riser.push(at(half + 0.42, h * 0.3 + 0.08));
        foot.push(at(half + 0.68, 0.08));
      }
    }
    return {
      shoulder,
      riser,
      foot,
      gShoulder: new THREE.BoxGeometry(lw, 0.13, 0.46),
      gRiser: new THREE.BoxGeometry(lw, h * 0.55, 0.13),
      gFoot: new THREE.BoxGeometry(lw, 0.13, 0.58),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, d, h, pins, pitch, lw, sides.join()]);

  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2 + 0.14, 0]} material={PM.epoxy}>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      <mesh position={[0, h + 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} material={label}>
        <planeGeometry args={[w * 0.95, d * 0.95]} />
      </mesh>
      <Inst geo={parts.gShoulder} mat={PM.tin} items={parts.shoulder} />
      <Inst geo={parts.gRiser} mat={PM.tin} items={parts.riser} />
      <Inst geo={parts.gFoot} mat={PM.tin} items={parts.foot} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Passives                                                            */
/* ------------------------------------------------------------------ */

/** A field of identical two-terminal chips (capacitors or resistors). Items are [x, z, rot]. */
export function Chips2T({ items, size = [1.6, 0.8, 0.8], body = PM.mlcc }: { items: [number, number, number?][]; size?: [number, number, number]; body?: THREE.Material }) {
  const [l, w, h] = size;
  const built = useMemo(() => {
    const bodies: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    for (const [x, z, r = 0] of items) {
      bodies.push(matrixAt(x, h / 2 + 0.03, z, r));
      for (const s of [-1, 1]) {
        const [dx, dz] = rot2(s * l * 0.37, 0, r);
        caps.push(matrixAt(x + dx, h / 2 + 0.03, z + dz, r));
      }
    }
    return { bodies, caps, gBody: new THREE.BoxGeometry(l * 0.5, h, w), gCap: new THREE.BoxGeometry(l * 0.26, h * 1.04, w * 1.04) };
  }, [items, l, w, h]);
  return (
    <>
      <Inst geo={built.gBody} mat={body} items={built.bodies} />
      <Inst geo={built.gCap} mat={PM.tin} items={built.caps} />
    </>
  );
}

export function Inductor({ x, z, rot = 0, s = 4, h = 2, mark = "4R7" }: Placed & { s?: number; h?: number; mark?: string }) {
  const label = useMemo(() => chipLabel([mark], 1, { bg: "#3d3e44", fg: "#c8c8c8", dot: false }), [mark]);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2 + 0.05, 0]} material={PM.ferrite}>
        <boxGeometry args={[s, h, s]} />
      </mesh>
      <mesh position={[0, h + 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={label}>
        <planeGeometry args={[s * 0.9, s * 0.9]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (s / 2 + 0.02), 0.4, 0]} material={PM.tin}>
          <boxGeometry args={[0.12, 0.8, s * 0.55]} />
        </mesh>
      ))}
    </group>
  );
}

export function Crystal({ x, z, rot = 0 }: Placed) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.38, 0]} material={PM.can}>
        <boxGeometry args={[3.2, 0.7, 2.5]} />
      </mesh>
      <mesh position={[0, 0.75, 0]} material={PM.steel}>
        <boxGeometry args={[2.7, 0.05, 2.0]} />
      </mesh>
    </group>
  );
}

/** Barometer: a small steel lid with a vent port. */
export function Baro({ x, z, rot = 0 }: Placed) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.5, 0]} material={PM.steel}>
        <boxGeometry args={[2.5, 0.95, 2.0]} />
      </mesh>
      <mesh position={[0.6, 0.985, -0.3]} rotation={[-Math.PI / 2, 0, 0]} material={PM.cavity}>
        <circleGeometry args={[0.24, 16]} />
      </mesh>
    </group>
  );
}

export function TactSwitch({ x, z, rot = 0 }: Placed) {
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.35, 0]} material={PM.epoxy}>
        <boxGeometry args={[3, 0.6, 4]} />
      </mesh>
      <mesh position={[0, 1.0, 0]} material={PM.steel}>
        <boxGeometry args={[3, 0.75, 3.6]} />
      </mesh>
      <mesh position={[0, 1.6, 0]} material={PM.rubber}>
        <cylinderGeometry args={[0.85, 0.85, 0.5, 20]} />
      </mesh>
    </group>
  );
}

/** Surface-mount LED. `level(t)` returns brightness 0..1 for the current time. */
export function Led({ x, z, rot = 0, color, level }: Placed & { color: string; level: (t: number) => number }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const base = useMemo(() => new THREE.Color(color), [color]);
  useFrame((s) => {
    const v = level(s.clock.elapsedTime);
    mat.color.copy(base).multiplyScalar(0.12 + v * 4.5);
  });
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.28, 0]} material={mat}>
        <boxGeometry args={[1.0, 0.5, 0.8]} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.65, 0.22, 0]} material={PM.tin}>
          <boxGeometry args={[0.32, 0.42, 0.82]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Connectors and hardware                                             */
/* ------------------------------------------------------------------ */

/** JST-SH style side-entry header. The mating face points along local +z. */
export function JstSh({ x, z, rot = 0, pins }: Placed & { pins: number }) {
  const w = pins + 2;
  const offs = useMemo(() => Array.from({ length: pins }, (_, i) => i - (pins - 1) / 2), [pins]);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, 1.5, 0]} material={PM.nylon}>
        <boxGeometry args={[w, 2.9, 4.2]} />
      </mesh>
      <mesh position={[0, 1.45, 2.0]} material={PM.cavity}>
        <boxGeometry args={[w - 0.9, 1.75, 0.26]} />
      </mesh>
      {offs.map((o) => (
        <group key={o}>
          <mesh position={[o, 1.25, 2.12]} material={PM.enig}>
            <boxGeometry args={[0.3, 0.3, 0.12]} />
          </mesh>
          <mesh position={[o, 0.09, -2.5]} material={PM.tin}>
            <boxGeometry args={[0.32, 0.14, 0.9]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (w / 2 + 0.25), 0.1, 0.9]} material={PM.tin}>
          <boxGeometry args={[0.7, 0.16, 1.7]} />
        </mesh>
      ))}
    </group>
  );
}

/** USB-C receptacle. The opening points along local +z. */
export function UsbC({ x, z, rot = 0 }: Placed) {
  const shell = useMemo(() => {
    const s = roundedRect(8.94, 3.2, 1.3);
    const hole = roundedRect(8.34, 2.6, 1.05);
    s.holes.push(new THREE.Path(hole.getPoints(8).reverse()));
    return new THREE.ExtrudeGeometry(s, { depth: 7.2, bevelEnabled: false, curveSegments: 8 });
  }, []);
  const back = useMemo(() => new THREE.ShapeGeometry(roundedRect(8.94, 3.2, 1.3), 8), []);
  return (
    <group position={[x, 1.68, z]} rotation={[0, rot, 0]}>
      <group position={[0, 0, -3.6]}>
        <mesh geometry={shell} material={PM.steel} />
        <mesh geometry={back} material={PM.steel} position={[0, 0, 0.02]} />
        <mesh position={[0, 0, 3.4]} material={PM.cavity}>
          <boxGeometry args={[6.7, 0.7, 5.6]} />
        </mesh>
        <mesh position={[0, 0, 5.4]} material={PM.enig}>
          <boxGeometry args={[5.6, 0.74, 1.4]} />
        </mesh>
      </group>
    </group>
  );
}

/** Silicone soft-mount grommet seated through a mounting hole. */
export function Grommet({ x, z, t = 1.6 }: { x: number; z: number; t?: number }) {
  const geo = useMemo(() => {
    const p: P2[] = [
      [1.5, -t - 1.1],
      [3.0, -t - 1.1],
      [3.2, -t - 0.9],
      [3.2, -t],
      [2.05, -t],
      [2.05, 0],
      [3.2, 0],
      [3.2, 0.9],
      [3.0, 1.1],
      [1.5, 1.1],
      [1.5, -t - 1.1],
    ];
    return new THREE.LatheGeometry(
      p.map(([a, b]) => new THREE.Vector2(a, b)),
      32,
    );
  }, [t]);
  return <mesh geometry={geo} material={PM.grommet} position={[x, 0, z]} />;
}

/** A round cable following a smooth path. */
export function Wire({ points, r, material }: { points: [number, number, number][]; r: number; material: THREE.Material }) {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 40, r, 14), [points, r]);
  return <mesh geometry={geo} material={material} />;
}

/* ------------------------------------------------------------------ */
/* Signal pulses                                                       */
/* ------------------------------------------------------------------ */

/** Small glowing dashes that travel along board traces, to show current or data in motion. */
export function Pulses({
  paths,
  speed = 14,
  color = "#ffcf6b",
  size = [0.9, 0.1, 0.24],
  y = 0.1,
  rest = 6,
}: {
  paths: P2[][];
  speed?: number;
  color?: string;
  size?: [number, number, number];
  y?: number;
  /** Idle distance (mm) between one pulse finishing and the next starting. */
  rest?: number;
}) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3.5), toneMapped: false }), [color]);
  const tracks = useMemo(
    () =>
      paths.map((pts, i) => {
        const segs: { a: P2; b: P2; len: number; ang: number }[] = [];
        let total = 0;
        for (let k = 0; k < pts.length - 1; k++) {
          const a = pts[k];
          const b = pts[k + 1];
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len < 1e-4) continue;
          segs.push({ a, b, len, ang: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });
          total += len;
        }
        return { segs, total, phase: (i * 7.3) % (total + rest) };
      }),
    [paths, rest],
  );

  useFrame((s) => {
    tracks.forEach((tr, i) => {
      const m = refs.current[i];
      if (!m) return;
      let dist = (s.clock.elapsedTime * speed + tr.phase) % (tr.total + rest);
      if (dist > tr.total) {
        m.visible = false;
        return;
      }
      m.visible = true;
      // Grow in at the start and shrink out at the end rather than popping.
      const ends = Math.min(1, dist / 1.2, (tr.total - dist) / 1.2);
      for (const seg of tr.segs) {
        if (dist <= seg.len) {
          const k = dist / seg.len;
          m.position.set(seg.a[0] + (seg.b[0] - seg.a[0]) * k, y, seg.a[1] + (seg.b[1] - seg.a[1]) * k);
          m.rotation.y = seg.ang;
          break;
        }
        dist -= seg.len;
      }
      m.scale.set(Math.max(0.05, ends), 1, 1);
    });
  });

  return (
    <>
      {tracks.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          material={mat}
        >
          <boxGeometry args={size} />
        </mesh>
      ))}
    </>
  );
}
