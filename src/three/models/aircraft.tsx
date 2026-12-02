"use client";

/**
 * Parts shared by the aircraft models: a brushless motor with a real twisted
 * propeller, carbon-fibre materials, and a small quadcopter used inside the
 * test equipment.
 */

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M, carbonWeave } from "../materials";

/* ------------------------------------------------------------------ */
/* Propeller                                                           */
/* ------------------------------------------------------------------ */

/** One blade along +X with twist and taper. Thrust axis is +Y. */
export function bladeGeometry(R: number, hub = R * 0.065, pitch = R * 1.2) {
  const N = 18;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const r = hub + (R - hub) * t;
    const chord = R * (0.026 + 0.228 * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.45 * t * t) + 0.04 * (1 - t));
    const a = Math.atan(pitch / (2 * Math.PI * Math.max(r, R * 0.15)));
    const th = R * (0.035 * (1 - 0.7 * t) + 0.004);
    const sweep = -0.076 * R * t * t;
    const sec: [number, number][] = [
      [0.36 * chord, 0],
      [0.08 * chord, th * 0.62],
      [-0.64 * chord, 0],
      [0.02 * chord, -th * 0.38],
    ];
    for (const [cu, nv] of sec) pos.push(r, cu * Math.sin(a) + nv * Math.cos(a), cu * Math.cos(a) - nv * Math.sin(a) + sweep);
  }
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k;
      const b = i * 4 + ((k + 1) % 4);
      idx.push(a, a + 4, b, b, a + 4, b + 4);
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

/** What a fast propeller looks like to the eye: a faint streaked disc. */
function blurDisc(blades: number) {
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
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < blades; k++) {
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate((k * Math.PI * 2) / blades);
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

export type RotorKit = {
  propR: number;
  blades: number;
  blade: THREE.BufferGeometry;
  bellTop: THREE.BufferGeometry;
  mat: {
    blade: THREE.MeshStandardMaterial;
    disc: THREE.MeshBasicMaterial;
    anod: THREE.MeshStandardMaterial;
    alu: THREE.MeshStandardMaterial;
    copper: THREE.MeshStandardMaterial;
  };
  tex: THREE.Texture;
  /** 0 = blades clearly visible, 1 = fully smeared into a disc. */
  setBlur: (k: number) => void;
};

/** Geometry and materials for a set of identical rotors. One kit per rotor size. */
export function useRotorKit(propR: number, blades = 2): RotorKit {
  const kit = useMemo<RotorKit>(() => {
    const tex = blurDisc(blades);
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
    const mat = {
      blade: new THREE.MeshStandardMaterial({ color: "#1a1b1f", roughness: 0.38, metalness: 0.2, transparent: true, side: THREE.DoubleSide }),
      disc: new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      anod: new THREE.MeshStandardMaterial({ color: "#1d1e24", roughness: 0.3, metalness: 0.92 }),
      alu: new THREE.MeshStandardMaterial({ color: "#8f929b", roughness: 0.32, metalness: 1 }),
      copper: new THREE.MeshStandardMaterial({ color: "#b4652a", roughness: 0.42, metalness: 1 }),
    };
    return {
      propR,
      blades,
      blade: bladeGeometry(propR),
      bellTop,
      mat,
      tex,
      setBlur: (k: number) => {
        mat.blade.opacity = THREE.MathUtils.lerp(0.95, 0.1, k);
        mat.disc.opacity = THREE.MathUtils.lerp(0.12, 0.5, k);
      },
    };
  }, [propR, blades]);

  useEffect(
    () => () => {
      kit.blade.dispose();
      kit.bellTop.dispose();
      Object.values(kit.mat).forEach((m) => m.dispose());
      kit.tex.dispose();
    },
    [kit],
  );
  return kit;
}

export type RotorDrive = {
  /** Angular speed in rad/s. */
  omega: number;
  /** When true and nearly stopped, the blades turn to `parkAngle` and hold there. */
  park?: boolean;
  parkAngle?: number;
};

/**
 * Brushless outrunner and propeller. Thrust axis is +Y; the motor base sits at y = 0.
 * `motor` scales the motor only, so one design serves small and large propellers.
 */
export function Rotor({ kit, ccw = false, motor = 1, drive }: { kit: RotorKit; ccw?: boolean; motor?: number; drive: MutableRefObject<RotorDrive> }) {
  const spin = useRef<THREE.Group>(null);
  const { mat } = kit;

  useFrame((_, dt) => {
    const g = spin.current;
    if (!g) return;
    const d = drive.current;
    if (d.park && Math.abs(d.omega) < 1.5) {
      // Ease to the nearest parked position (blades are symmetric, so any multiple of a blade pitch will do).
      const step = (Math.PI * 2) / kit.blades;
      const target = d.parkAngle ?? 0;
      const off = ((((g.rotation.y - target) % step) + step * 1.5) % step) - step / 2;
      g.rotation.y -= off * Math.min(1, dt * 5);
    } else {
      g.rotation.y += dt * d.omega * (ccw ? -1 : 1);
    }
  });

  const hubY = 0.185 * motor;
  return (
    <group>
      <group scale={motor}>
        <mesh position={[0, 0.012, 0]} material={mat.anod}>
          <cylinderGeometry args={[0.094, 0.094, 0.024, 32]} />
        </mesh>
        <mesh position={[0, 0.055, 0]} material={mat.copper}>
          <cylinderGeometry args={[0.068, 0.068, 0.062, 24]} />
        </mesh>
        <mesh position={[0, 0.055, 0]} material={mat.alu}>
          <cylinderGeometry args={[0.03, 0.03, 0.07, 16]} />
        </mesh>
      </group>
      <group ref={spin}>
        <group scale={motor}>
          <mesh position={[0, 0.082, 0]} material={mat.anod}>
            <cylinderGeometry args={[0.088, 0.088, 0.076, 36, 1, true]} />
          </mesh>
          <mesh geometry={kit.bellTop} position={[0, 0.12, 0]} material={mat.anod} />
          {[0.044, 0.122].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
              <torusGeometry args={[0.0885, 0.0035, 8, 40]} />
            </mesh>
          ))}
          <mesh position={[0, 0.16, 0]} material={mat.alu}>
            <cylinderGeometry args={[0.012, 0.012, 0.09, 12]} />
          </mesh>
          <mesh position={[0, 0.195, 0]} material={M.gold}>
            <cylinderGeometry args={[0.02, 0.022, 0.026, 6]} />
          </mesh>
        </group>
        <mesh position={[0, hubY - 0.03 * motor, 0]} material={mat.blade}>
          <cylinderGeometry args={[kit.propR * 0.075, kit.propR * 0.085, 0.03 * motor, 20]} />
        </mesh>
        <group position={[0, hubY - 0.03 * motor, 0]} scale={[1, 1, ccw ? -1 : 1]}>
          {Array.from({ length: kit.blades }, (_, k) => (
            <mesh key={k} geometry={kit.blade} rotation={[0, (k * Math.PI * 2) / kit.blades, 0]} material={mat.blade} />
          ))}
        </group>
        <mesh position={[0, hubY - 0.026 * motor, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.disc}>
          <circleGeometry args={[kit.propR, 48]} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Carbon fibre                                                        */
/* ------------------------------------------------------------------ */

/** Glossy woven carbon. `repeat` sets how many weave tiles cover the part. */
export function useCarbon(repeatX = 8, repeatY = 8) {
  const built = useMemo(() => {
    const map = carbonWeave(repeatX, repeatY);
    const mat = new THREE.MeshPhysicalMaterial({ map, roughness: 0.42, metalness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.2 });
    return { map, mat };
  }, [repeatX, repeatY]);
  useEffect(
    () => () => {
      built.mat.dispose();
      built.map.dispose();
    },
    [built],
  );
  return built.mat;
}

/* ------------------------------------------------------------------ */
/* Small quadcopter                                                    */
/* ------------------------------------------------------------------ */

const QUAD_ARMS = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);

/**
 * A compact X-frame quadcopter, about 1 unit motor-to-motor at `size` = 1.
 * Used as the aircraft under test in the rig and the indoor flight volume.
 */
export function MiniQuad({ size = 1, omega = 55, markers = false }: { size?: number; omega?: number; markers?: boolean }) {
  const kit = useRotorKit(0.27, 2);
  const carbon = useCarbon(6, 2);
  const drive = useRef<RotorDrive>({ omega });
  drive.current.omega = omega;
  kit.setBlur(Math.min(1, Math.abs(omega) / 50));

  return (
    <group scale={size}>
      {/* Frame plates */}
      {[0.03, -0.03].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={carbon}>
          <boxGeometry args={[0.2, 0.012, 0.34]} />
        </mesh>
      ))}
      {QUAD_ARMS.map((a, i) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh position={[0.28, 0, 0]} material={carbon}>
            <boxGeometry args={[0.46, 0.022, 0.05]} />
          </mesh>
          <group position={[0.5, 0.011, 0]}>
            <Rotor kit={kit} ccw={i % 2 === 1} motor={0.62} drive={drive} />
          </group>
          <mesh position={[0.5, -0.02, 0]} material={i < 2 ? M.glowRed : M.glowGold}>
            <boxGeometry args={[0.03, 0.01, 0.03]} />
          </mesh>
        </group>
      ))}
      {/* Electronics stack and battery */}
      <mesh position={[0, 0, 0]} material={M.chip}>
        <boxGeometry args={[0.12, 0.048, 0.12]} />
      </mesh>
      <mesh position={[0, 0.075, -0.01]} material={M.hull}>
        <boxGeometry args={[0.13, 0.075, 0.28]} />
      </mesh>
      <mesh position={[0, 0.075, -0.01]} material={M.gold}>
        <boxGeometry args={[0.134, 0.012, 0.05]} />
      </mesh>
      {/* Camera */}
      <mesh position={[0, 0.01, 0.19]} material={M.hullLight}>
        <boxGeometry args={[0.07, 0.07, 0.05]} />
      </mesh>
      <mesh position={[0, 0.01, 0.218]} material={M.glass}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
      </mesh>
      {/* Antenna */}
      <mesh position={[0, 0.06, -0.2]} rotation={[-0.5, 0, 0]} material={M.carbon}>
        <cylinderGeometry args={[0.005, 0.005, 0.18, 6]} />
      </mesh>
      {/* Reflective markers for optical tracking */}
      {markers &&
        (
          [
            [0.16, 0.14, 0.1],
            [-0.14, 0.17, -0.02],
            [0.04, 0.13, -0.2],
            [-0.06, 0.2, 0.14],
          ] as [number, number, number][]
        ).map((p, i) => (
          <group key={i}>
            <mesh position={[p[0], p[1] / 2 + 0.03, p[2]]} material={M.carbon}>
              <cylinderGeometry args={[0.004, 0.004, p[1] - 0.04, 6]} />
            </mesh>
            <mesh position={p} material={M.steel}>
              <sphereGeometry args={[0.022, 14, 10]} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const UP = new THREE.Vector3(0, 1, 0);

/** A round tube between two points. */
export function Strut({ from, to, r, material, segments = 14 }: { from: [number, number, number]; to: [number, number, number]; r: number; material: THREE.Material; segments?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const len = dir.length();
    return { pos: a.add(b).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()), len };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from.join(), to.join()]);
  return (
    <mesh position={pos} quaternion={quat} material={material}>
      <cylinderGeometry args={[r, r, len, segments]} />
    </mesh>
  );
}

/** Small printed label or marking as a texture. Call on the client only. */
export function decalTexture(draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w = 512, h = 256) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
