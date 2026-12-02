"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M } from "../materials";
import { Rotor, Strut, useCarbon, useRotorKit, type RotorDrive } from "./aircraft";
import { SkinPainter } from "./skin";

/**
 * Quad-plane VTOL, nose toward +Z. Four lift rotors raise it vertically; the
 * pusher takes over, the lift rotors stop and stow in line with the booms,
 * and it cruises on the wing before transitioning back to the hover.
 */

const CYCLE = 18;
const SPAN = 2.9;
const CHORD = 0.42;
const BOOM_X = 0.62;
const LIFT_Z = [0.6, -0.5];
const STREAKS = 14;
const RED = new THREE.Color("#ff2a1f");
const GREEN = new THREE.Color("#2cff6a");
const WHITE = new THREE.Color("#ffffff");

function fuselageSkin() {
  const p = new SkinPainter(768, 1852, 940, "#a2a6ae", "rgb(128,112,70)");
  p.band(0.9, 1, "#26282e", "rgb(128,95,150)"); // nose radome
  p.band(0, 0.07, "#2b2d33", "rgb(128,105,150)"); // motor mount
  p.brush(500);
  p.band(0.862, 0.872, "#c39a34", "rgb(132,84,235)");
  p.band(0.085, 0.092, "#c39a34", "rgb(132,84,235)");
  [0.07, 0.48, 0.78, 0.9].forEach((v) => p.joint(v));
  p.screwRing(0.885, 8, 6);
  p.screwRing(0.47, 8, 6);
  // Avionics hatch on the spine (u = 0.5 is the top)
  p.frame(0.41, 0.59, 0.52, 0.74, 3.5);
  for (const u of [0.425, 0.575]) for (const v of [0.54, 0.63, 0.72]) p.screw(u, v, 5.5);
  // Payload window on the belly (u = 0 / 1)
  p.patch(0.94, 1, 0.6, 0.72, "#07080a", "rgb(110,25,140)");
  p.patch(0, 0.06, 0.6, 0.72, "#07080a", "rgb(110,25,140)");
  for (const u of [0.25, 0.75]) {
    p.text("GOLDEN PEARL", u, 0.3, 0.048, { along: true });
    p.text("GP-08  VTOL", u, 0.62, 0.04, { along: true });
    p.text("S/N GP08-0031", u + 0.09, 0.4, 0.016, { along: true });
  }
  return p.textures();
}

/** Tapered wing with a cambered aerofoil section and a little dihedral. Leading edge at z = 0. */
function wingGeometry() {
  const s = new THREE.Shape();
  const T = 0.13;
  const N = 18;
  const up: [number, number][] = [];
  const lo: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const x = Math.pow(i / N, 1.6); // cluster points at the leading edge
    const yt = 5 * T * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    const camber = 0.03 * (1 - Math.pow(2 * x - 1, 2));
    up.push([x * CHORD, (camber + yt) * CHORD]);
    lo.push([x * CHORD, (camber - yt * 0.75) * CHORD]);
  }
  s.moveTo(up[0][0], up[0][1]);
  up.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  lo
    .slice(0, -1)
    .reverse()
    .forEach(([x, y]) => s.lineTo(x, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: SPAN, bevelEnabled: false, steps: 24 });
  g.rotateY(Math.PI / 2); // chord now runs toward -Z, span along X
  g.translate(-SPAN / 2, 0, 0);
  const pos = g.attributes.position;
  const quarter = -CHORD * 0.25;
  for (let i = 0; i < pos.count; i++) {
    const k = Math.abs(pos.getX(i)) / (SPAN / 2);
    const scale = 1 - 0.42 * k;
    pos.setZ(i, quarter + (pos.getZ(i) - quarter) * scale);
    pos.setY(i, pos.getY(i) * scale + Math.abs(pos.getX(i)) * 0.04);
  }
  g.computeVertexNormals();
  return g;
}

export default function Vtol() {
  const liftKit = useRotorKit(0.3, 2);
  const pushKit = useRotorKit(0.24, 2);
  const carbon = useCarbon(2, 16);

  const kit = useMemo(() => {
    const skin = fuselageSkin();
    const curve = new THREE.SplineCurve(
      (
        [
          [0.07, -0.98],
          [0.085, -0.8],
          [0.105, -0.5],
          [0.125, -0.1],
          [0.13, 0.25],
          [0.125, 0.5],
          [0.1, 0.72],
          [0.06, 0.88],
          [0.0, 0.95],
        ] as [number, number][]
      ).map(([r, y]) => new THREE.Vector2(r, y)),
    );
    const fuselage = new THREE.LatheGeometry(curve.getSpacedPoints(80), 56);
    fuselage.rotateX(Math.PI / 2); // nose to +Z
    const paint = { color: "#a2a6ae", roughness: 0.5, metalness: 0.25, clearcoat: 0.3, clearcoatRoughness: 0.4 };
    return {
      skin,
      geo: { fuselage, wing: wingGeometry() },
      mat: {
        skin: new THREE.MeshPhysicalMaterial({ map: skin.map, bumpMap: skin.data, bumpScale: 1.4, roughnessMap: skin.data, metalnessMap: skin.data, roughness: 1, metalness: 1, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
        paint: new THREE.MeshPhysicalMaterial(paint),
        surface: new THREE.MeshPhysicalMaterial({ ...paint, color: "#33363d" }),
        alu: new THREE.MeshStandardMaterial({ color: "#3b3e47", roughness: 0.34, metalness: 0.92 }),
        rubber: new THREE.MeshStandardMaterial({ color: "#0f1014", roughness: 0.92 }),
        lens: new THREE.MeshPhysicalMaterial({ color: "#1c1040", roughness: 0.05, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.5 }),
        port: new THREE.MeshBasicMaterial({ toneMapped: false }),
        starboard: new THREE.MeshBasicMaterial({ toneMapped: false }),
        strobe: new THREE.MeshBasicMaterial({ toneMapped: false }),
        streak: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6ad").multiplyScalar(1.5), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
      },
    };
  }, []);
  useEffect(
    () => () => {
      Object.values(kit.geo).forEach((g) => g.dispose());
      Object.values(kit.mat).forEach((m) => m.dispose());
      kit.skin.map.dispose();
      kit.skin.data.dispose();
    },
    [kit],
  );
  const { geo, mat } = kit;

  const root = useRef<THREE.Group>(null);
  const ailerons = useRef<(THREE.Group | null)[]>([]);
  const turret = useRef<THREE.Group>(null);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const lift = useRef<RotorDrive>({ omega: 50, park: true, parkAngle: Math.PI / 2 });
  const push = useRef<RotorDrive>({ omega: 0 });
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const streakData = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, i) => ({
        x: (((i * 0.618) % 1) - 0.5) * 3.4,
        y: (((i * 0.37) % 1) - 0.4) * 1.1,
        speed: 5 + ((i * 0.77) % 1) * 4,
        len: 0.4 + ((i * 0.53) % 1) * 0.7,
        off: (i * 1.71) % 5,
      })),
    [],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const sm = THREE.MathUtils.smoothstep;
    // 1 in the hover, 0 in wing-borne cruise
    const hover = 1 - sm(p, 3.5, 6.5) + sm(p, 13, 16);
    const cruise = 1 - hover;
    const thrust = sm(p, 2.8, 5) - sm(p, 13.4, 15.6); // pusher leads the transition out and trails it back

    lift.current.omega = 52 * sm(hover, 0.08, 0.6);
    push.current.omega = 62 * thrust;
    liftKit.setBlur(sm(hover, 0.25, 0.8));
    pushKit.setBlur(sm(thrust, 0.2, 0.8));

    const bank = cruise * Math.sin(t * 0.5) * 0.38;
    if (root.current) {
      root.current.rotation.set(-0.04 * cruise + Math.sin(t * 0.9) * 0.025 * hover, 0, bank + Math.sin(t * 0.7) * 0.03 * hover);
      root.current.position.set(0, -0.12 * hover + 0.12 * cruise + Math.sin(t * 1.2) * 0.03 * hover, 0);
    }
    // Ailerons lead each roll: one up, one down
    const stick = cruise * Math.cos(t * 0.5) * 0.4;
    ailerons.current.forEach((g, i) => {
      if (g) g.rotation.x = stick * (i ? -1 : 1);
    });
    if (turret.current) turret.current.rotation.set(0.5 + Math.sin(t * 0.6) * 0.3, Math.sin(t * 0.4) * 0.8, 0);

    const blink = Math.sin(t * 5) > 0.2 ? 1 : 0.2;
    mat.port.color.copy(RED).multiplyScalar(0.3 + blink * 3);
    mat.starboard.color.copy(GREEN).multiplyScalar(0.3 + blink * 3);
    const sp = t % 1.3;
    mat.strobe.color.copy(WHITE).multiplyScalar(sp < 0.06 || (sp > 0.16 && sp < 0.22) ? 6 : 0.1);

    mat.streak.opacity = cruise * 0.16;
    const im = streaks.current;
    if (im) {
      im.visible = cruise > 0.02;
      if (im.visible) {
        streakData.forEach((d, i) => {
          scratch.position.set(d.x, d.y, 2.4 - ((t * d.speed + d.off) % 5));
          scratch.scale.set(1, 1, d.len);
          scratch.updateMatrix();
          im.setMatrixAt(i, scratch.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const wingY = 0.135;
  const wingZ = 0.28;

  return (
    <group scale={0.98}>
      <group ref={root}>
        {/* Fuselage */}
        <mesh geometry={geo.fuselage} material={mat.skin} />
        {/* Pitot probe */}
        <mesh position={[0, 0, 1.02]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
          <cylinderGeometry args={[0.004, 0.006, 0.16, 8]} />
        </mesh>
        {/* GNSS puck on the spine */}
        <mesh position={[0, 0.12, -0.32]} material={mat.surface}>
          <cylinderGeometry args={[0.06, 0.066, 0.03, 28]} />
        </mesh>

        {/* Wing, winglets, ailerons */}
        <group position={[0, wingY, wingZ]}>
          <mesh geometry={geo.wing} material={mat.paint} />
          {[1, -1].map((sx, i) => (
            <group key={sx}>
              <mesh position={[sx * (SPAN / 2 + 0.012), 0.14, -0.2]} rotation={[0.25, 0, sx * -0.2]} material={mat.surface}>
                <boxGeometry args={[0.012, 0.2, 0.2]} />
              </mesh>
              <mesh position={[sx * (SPAN / 2 + 0.02), 0.07, -0.13]} material={sx > 0 ? mat.port : mat.starboard}>
                <sphereGeometry args={[0.016, 12, 10]} />
              </mesh>
              <group
                position={[sx * 1.0, 0.052, -0.262]}
                ref={(el) => {
                  ailerons.current[i] = el;
                }}
              >
                <mesh position={[0, 0, -0.04]} material={mat.surface}>
                  <boxGeometry args={[0.56, 0.012, 0.08]} />
                </mesh>
              </group>
            </group>
          ))}
          <mesh position={[0, 0.045, -0.02]} material={M.gold}>
            <boxGeometry args={[0.3, 0.004, 0.02]} />
          </mesh>
        </group>

        {/* Booms with lift rotors and landing legs */}
        {[1, -1].map((sx) => (
          <group key={sx}>
            <Strut from={[sx * BOOM_X, 0.09, 0.72]} to={[sx * BOOM_X, 0.09, -0.98]} r={0.026} material={carbon} />
            <mesh position={[sx * BOOM_X, 0.09, 0.72]} material={mat.surface}>
              <sphereGeometry args={[0.027, 14, 10]} />
            </mesh>
            <mesh position={[sx * BOOM_X, 0.125, 0.14]} material={mat.alu}>
              <boxGeometry args={[0.07, 0.05, 0.2]} />
            </mesh>
            {LIFT_Z.map((z, k) => (
              <group key={z}>
                <mesh position={[sx * BOOM_X, 0.118, z]} material={mat.alu}>
                  <cylinderGeometry args={[0.055, 0.05, 0.02, 20]} />
                </mesh>
                <group position={[sx * BOOM_X, 0.128, z]}>
                  <Rotor kit={liftKit} ccw={(k + (sx > 0 ? 0 : 1)) % 2 === 1} motor={0.72} drive={lift} />
                </group>
                <Strut from={[sx * BOOM_X, 0.07, z]} to={[sx * BOOM_X, -0.2, z]} r={0.009} material={carbon} segments={8} />
                <mesh position={[sx * BOOM_X, -0.21, z]} material={mat.rubber}>
                  <sphereGeometry args={[0.02, 10, 8]} />
                </mesh>
              </group>
            ))}
            {/* Inverted-V tail */}
            <mesh position={[sx * 0.31, 0.29, -0.93]} rotation={[0, 0, sx * -0.573]} material={mat.paint}>
              <boxGeometry args={[0.74, 0.014, 0.26]} />
            </mesh>
            <mesh position={[sx * 0.31, 0.29, -1.075]} rotation={[0, 0, sx * -0.573]} material={mat.surface}>
              <boxGeometry args={[0.6, 0.012, 0.06]} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.5, -0.93]} material={mat.strobe}>
          <sphereGeometry args={[0.018, 12, 10]} />
        </mesh>

        {/* Pusher motor on the tail */}
        <group position={[0, 0, -0.98]} rotation={[-Math.PI / 2, 0, 0]}>
          <Rotor kit={pushKit} motor={0.8} drive={push} />
        </group>

        {/* Sensor turret under the nose */}
        <group position={[0, -0.135, 0.42]}>
          <mesh material={mat.alu}>
            <cylinderGeometry args={[0.05, 0.05, 0.02, 24]} />
          </mesh>
          <group ref={turret} position={[0, -0.05, 0]}>
            <mesh material={mat.surface}>
              <sphereGeometry args={[0.062, 24, 18]} />
            </mesh>
            <mesh position={[0, 0, 0.058]} material={mat.lens}>
              <circleGeometry args={[0.03, 20]} />
            </mesh>
          </group>
        </group>

        <instancedMesh ref={streaks} args={[undefined, undefined, STREAKS]} material={mat.streak} frustumCulled={false}>
          <boxGeometry args={[0.003, 0.003, 1]} />
        </instancedMesh>
      </group>
    </group>
  );
}
