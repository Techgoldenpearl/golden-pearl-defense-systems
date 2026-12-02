import * as THREE from "three";

/** Shared material instances so every model draws from one palette. */
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);

/** Unlit and brighter than 1.0 so the bloom pass picks it up. */
const glow = (hex: string, strength = 2.4, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).multiplyScalar(strength),
    toneMapped: false,
    transparent: opacity < 1,
    opacity,
  });

export const M = {
  hull: std({ color: "#2b2d35", metalness: 0.85, roughness: 0.34 }),
  hullLight: std({ color: "#5a5d69", metalness: 0.8, roughness: 0.38 }),
  carbon: std({ color: "#17171b", metalness: 0.5, roughness: 0.55 }),
  steel: std({ color: "#7d7f87", metalness: 1, roughness: 0.36 }),
  gold: std({ color: "#c9992f", metalness: 1, roughness: 0.3 }),
  goldDeep: std({ color: "#a87a22", metalness: 1, roughness: 0.34 }),
  glass: std({ color: "#07080a", metalness: 0.9, roughness: 0.08 }),
  pcb: std({ color: "#10201b", metalness: 0.35, roughness: 0.5 }),
  pcbBlack: std({ color: "#15161b", metalness: 0.45, roughness: 0.42 }),
  chip: std({ color: "#1d1e24", metalness: 0.3, roughness: 0.3 }),
  ceramic: std({ color: "#a8a18c", metalness: 0.05, roughness: 0.6 }),
  connector: std({ color: "#aaa699", metalness: 0, roughness: 0.7 }),
  wireRed: std({ color: "#8f1d14", metalness: 0.1, roughness: 0.6 }),
  floor: std({ color: "#1b1b21", metalness: 0.6, roughness: 0.5 }),
  glowGold: glow("#ffc94a"),
  glowSoft: glow("#ffc94a", 1.2, 0.5),
  glowHot: glow("#ffb347", 4),
  glowRed: glow("#ff4a2c", 3),
  disc: new THREE.MeshBasicMaterial({
    color: "#d4a437",
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
  }),
  wire: new THREE.MeshBasicMaterial({ color: "#d4a437", wireframe: true, transparent: true, opacity: 0.16 }),
  /** Thin solid gold for orbit rings and guide lines. */
  line: new THREE.MeshBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.4, side: THREE.DoubleSide }),
  gridLine: new THREE.LineBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.22 }),
};

export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A flat board lying in the XZ plane, `t` thick, centred on the origin. */
export function boardGeometry(w: number, d: number, t: number, r = 0.08) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), { depth: t, bevelEnabled: false, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -t / 2, 0);
  return g;
}

/** Swept trapezoid fin in the XY plane: root on the X axis, tip toward +Y. */
export function finGeometry(root: number, tip: number, span: number, sweep: number, t = 0.014) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(root, 0);
  s.lineTo(sweep + tip, span);
  s.lineTo(sweep, span);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  g.translate(-root / 2, 0, -t / 2);
  return g;
}

/** Flat rectangular grid in the XZ plane, for floors. */
export function gridGeometry(w: number, d: number, nx: number, nz: number) {
  const p: number[] = [];
  for (let i = 0; i <= nx; i++) {
    const x = -w / 2 + (i / nx) * w;
    p.push(x, 0, -d / 2, x, 0, d / 2);
  }
  for (let j = 0; j <= nz; j++) {
    const z = -d / 2 + (j / nz) * d;
    p.push(-w / 2, 0, z, w / 2, 0, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
}

/** Twill carbon-fibre weave as a repeating texture. Call on the client only. */
export function carbonWeave(repeatX = 8, repeatY = 8) {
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
  t.repeat.set(repeatX, repeatY);
  return t;
}
