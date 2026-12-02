"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M } from "../materials";
import { Rotor, Strut, decalTexture, useCarbon, useRotorKit, type RotorDrive } from "./aircraft";

/**
 * Utility quadcopter, nose toward +Z. It spools up, lifts off its skids,
 * hovers while the gimbal searches, then lands and winds down.
 */

const CYCLE = 15;
const MOTORS: [number, number][] = [
  [0.78, 0.78],
  [-0.78, 0.78],
  [-0.78, -0.78],
  [0.78, -0.78],
];
const GROUND = -0.42; // body height with the skids on the deck
const RED = new THREE.Color("#ff2a1f");
const GREEN = new THREE.Color("#2cff6a");
const WHITE = new THREE.Color("#ffffff");

export default function Quadcopter() {
  const kit = useRotorKit(0.6, 2);
  const carbon = useCarbon(2, 12);
  const carbonPlate = useCarbon(6, 6);

  const built = useMemo(() => {
    const decal = decalTexture((g, w, h) => {
      g.fillStyle = "#474b56";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#c9a244";
      g.fillRect(0, h * 0.14, w, 6);
      g.fillRect(0, h * 0.84, w, 6);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = '800 92px "Arial Narrow", Arial, sans-serif';
      g.fillText("GP-07", w / 2, h * 0.42);
      g.fillStyle = "#d8d5ca";
      g.font = "700 40px Arial, sans-serif";
      g.fillText("GOLDEN PEARL", w / 2, h * 0.68);
    });
    return {
      decal,
      shell: new THREE.MeshPhysicalMaterial({ color: "#474b56", roughness: 0.45, metalness: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.35 }),
      decalMat: new THREE.MeshPhysicalMaterial({ map: decal, roughness: 0.5, metalness: 0.3, clearcoat: 0.45, clearcoatRoughness: 0.35 }),
      alu: new THREE.MeshStandardMaterial({ color: "#3b3e47", roughness: 0.34, metalness: 0.92 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#0f1014", roughness: 0.92 }),
      lens: new THREE.MeshPhysicalMaterial({ color: "#1c1040", roughness: 0.05, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.5 }),
      battery: new THREE.MeshStandardMaterial({ color: "#16171d", roughness: 0.45, metalness: 0.3 }),
      front: new THREE.MeshBasicMaterial({ toneMapped: false }),
      rear: new THREE.MeshBasicMaterial({ toneMapped: false }),
      strobe: new THREE.MeshBasicMaterial({ toneMapped: false }),
      gauge: new THREE.MeshBasicMaterial({ color: new THREE.Color("#35e06a").multiplyScalar(2.4), toneMapped: false }),
      wash: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6ad").multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
    };
  }, []);
  useEffect(
    () => () => {
      built.decal.dispose();
      Object.values(built).forEach((v) => v instanceof THREE.Material && v.dispose());
    },
    [built],
  );

  const root = useRef<THREE.Group>(null);
  const gimbalYaw = useRef<THREE.Group>(null);
  const gimbalTilt = useRef<THREE.Group>(null);
  const wash = useRef<THREE.InstancedMesh>(null);
  const drive = useRef<RotorDrive>({ omega: 0 });
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const washData = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const m = MOTORS[i % 4];
        const a = i * 2.4;
        const r = 0.15 + ((i * 0.618) % 1) * 0.4;
        return { x: m[0] + Math.cos(a) * r, z: m[1] + Math.sin(a) * r, speed: 2.2 + ((i * 0.37) % 1) * 1.6, off: (i * 0.71) % 1 };
      }),
    [],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const sm = THREE.MathUtils.smoothstep;
    const power = sm(p, 0.8, 2.6) - sm(p, 13.2, 14.6); // motors
    const air = sm(p, 2.4, 4.4) - sm(p, 11, 13.2); // airborne

    drive.current.omega = THREE.MathUtils.lerp(5, 58, power);
    kit.setBlur(sm(power, 0.25, 0.9));

    // Airframe: sits level on its skids, then drifts and leans a little in the hover
    const roll = Math.sin(t * 0.8) * 0.07 * air;
    const pitch = Math.sin(t * 0.55 + 1) * 0.08 * air;
    if (root.current) {
      root.current.position.set(Math.sin(t * 0.55 + 1) * 0.1 * air, GROUND + air * 0.72 + Math.sin(t * 1.3) * 0.03 * air, Math.sin(t * 0.8) * 0.06 * air);
      root.current.rotation.set(pitch, 0, roll);
    }

    // Gimbal holds the camera steady against the airframe and sweeps the ground
    if (gimbalYaw.current) gimbalYaw.current.rotation.y = Math.sin(t * 0.45) * 0.9 * air;
    if (gimbalTilt.current) gimbalTilt.current.rotation.set(-pitch + 0.35 * air + Math.sin(t * 0.7) * 0.22 * air, 0, -roll);

    // Lights: red forward, green aft, white anti-collision strobe
    const blink = Math.sin(t * 5) > 0.2 ? 1 : 0.2;
    built.front.color.copy(RED).multiplyScalar(0.3 + blink * 3);
    built.rear.color.copy(GREEN).multiplyScalar(0.3 + blink * 3);
    const sp = t % 1.3;
    built.strobe.color.copy(WHITE).multiplyScalar(sp < 0.06 || (sp > 0.16 && sp < 0.22) ? 6 : 0.1);

    // Downwash under each rotor
    built.wash.opacity = power * 0.05;
    const im = wash.current;
    if (im) {
      washData.forEach((d, i) => {
        const k = (t * d.speed * 0.35 + d.off) % 1;
        scratch.position.set(d.x, 0.1 - k * 0.95, d.z);
        scratch.scale.set(1, 0.12 + Math.sin(k * Math.PI) * 0.25, 1);
        scratch.updateMatrix();
        im.setMatrixAt(i, scratch.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group scale={0.98}>
      <group ref={root} position={[0, GROUND, 0]}>
        {/* Fuselage shell */}
        <RoundedBox args={[0.5, 0.17, 0.86]} radius={0.07} smoothness={5} material={built.shell} />
        <mesh position={[0, 0.0865, 0.04]} rotation={[-Math.PI / 2, 0, 0]} material={built.decalMat}>
          <planeGeometry args={[0.34, 0.17]} />
        </mesh>
        {/* Obstacle sensor bar and tail vents */}
        <mesh position={[0, 0.01, 0.432]} material={M.glass}>
          <boxGeometry args={[0.3, 0.05, 0.008]} />
        </mesh>
        {[-0.07, 0, 0.07].map((x) => (
          <mesh key={x} position={[x, 0.087, -0.2]} material={built.rubber}>
            <boxGeometry args={[0.04, 0.004, 0.14]} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0]} material={M.gold}>
          <boxGeometry args={[0.504, 0.008, 0.6]} />
        </mesh>

        {/* Battery, slid in from the rear */}
        <mesh position={[0, 0.0, -0.46]} material={built.battery}>
          <boxGeometry args={[0.32, 0.11, 0.1]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[-0.06 + i * 0.04, 0.02, -0.512]} material={built.gauge}>
            <boxGeometry args={[0.022, 0.012, 0.004]} />
          </mesh>
        ))}
        <mesh position={[0, -0.025, -0.52]} material={built.alu}>
          <boxGeometry args={[0.14, 0.02, 0.02]} />
        </mesh>

        {/* GNSS mast */}
        <mesh position={[0, 0.185, -0.24]} material={carbon}>
          <cylinderGeometry args={[0.012, 0.012, 0.2, 12]} />
        </mesh>
        <mesh position={[0, 0.3, -0.24]} material={built.battery}>
          <cylinderGeometry args={[0.078, 0.078, 0.036, 32]} />
        </mesh>
        <mesh position={[0, 0.3, -0.24]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
          <torusGeometry args={[0.079, 0.004, 8, 40]} />
        </mesh>

        {/* Arms, hinges, motors */}
        {MOTORS.map(([x, z], i) => {
          const rootX = Math.sign(x) * 0.21;
          const rootZ = Math.sign(z) * 0.31;
          return (
            <group key={i}>
              <mesh position={[rootX, 0, rootZ]} material={built.alu}>
                <boxGeometry args={[0.1, 0.085, 0.1]} />
              </mesh>
              <mesh position={[rootX, 0, rootZ]} material={M.gold}>
                <cylinderGeometry args={[0.016, 0.016, 0.1, 12]} />
              </mesh>
              <Strut from={[rootX, 0, rootZ]} to={[x, 0, z]} r={0.024} material={carbon} />
              <mesh position={[x, 0, z]} material={built.alu}>
                <cylinderGeometry args={[0.07, 0.06, 0.05, 24]} />
              </mesh>
              <group position={[x, 0.025, z]}>
                <Rotor kit={kit} ccw={i % 2 === 1} motor={1.25} drive={drive} />
              </group>
              <mesh position={[x, -0.035, z]} material={z > 0 ? built.front : built.rear}>
                <boxGeometry args={[0.06, 0.016, 0.06]} />
              </mesh>
            </group>
          );
        })}

        {/* Landing skids */}
        {[-1, 1].map((sx) => (
          <group key={sx}>
            <Strut from={[sx * 0.2, -0.08, 0.2]} to={[sx * 0.42, -0.5, 0.24]} r={0.014} material={carbon} />
            <Strut from={[sx * 0.2, -0.08, -0.2]} to={[sx * 0.42, -0.5, -0.24]} r={0.014} material={carbon} />
            <Strut from={[sx * 0.42, -0.5, -0.46]} to={[sx * 0.42, -0.5, 0.46]} r={0.018} material={carbon} />
            {[-0.46, 0.46].map((z) => (
              <mesh key={z} position={[sx * 0.42, -0.5, z]} material={built.rubber}>
                <sphereGeometry args={[0.026, 14, 10]} />
              </mesh>
            ))}
            {[-0.24, 0.24].map((z) => (
              <mesh key={z} position={[sx * 0.42, -0.5, z]} rotation={[Math.PI / 2, 0, 0]} material={built.rubber}>
                <cylinderGeometry args={[0.026, 0.026, 0.12, 12]} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Stabilised camera */}
        <group position={[0, -0.09, 0.27]}>
          <mesh material={carbonPlate} position={[0, -0.012, 0]}>
            <boxGeometry args={[0.16, 0.008, 0.12]} />
          </mesh>
          {[
            [-0.06, -0.04],
            [0.06, -0.04],
            [-0.06, 0.04],
            [0.06, 0.04],
          ].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0, z]} material={built.rubber}>
              <sphereGeometry args={[0.014, 10, 8]} />
            </mesh>
          ))}
          <group ref={gimbalYaw} position={[0, -0.02, 0]}>
            <mesh position={[0, -0.03, 0]} material={built.alu}>
              <cylinderGeometry args={[0.04, 0.04, 0.045, 24]} />
            </mesh>
            <mesh position={[0.075, -0.1, 0]} material={built.alu}>
              <boxGeometry args={[0.02, 0.16, 0.035]} />
            </mesh>
            <mesh position={[0.04, -0.045, 0]} material={built.alu}>
              <boxGeometry args={[0.09, 0.02, 0.035]} />
            </mesh>
            <group ref={gimbalTilt} position={[0, -0.16, 0]}>
              <mesh position={[0.062, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={built.alu}>
                <cylinderGeometry args={[0.032, 0.032, 0.03, 20]} />
              </mesh>
              <RoundedBox args={[0.1, 0.085, 0.12]} radius={0.016} smoothness={3} material={built.battery} />
              <mesh position={[-0.012, 0.004, 0.072]} rotation={[Math.PI / 2, 0, 0]} material={built.alu}>
                <cylinderGeometry args={[0.033, 0.036, 0.03, 24]} />
              </mesh>
              <mesh position={[-0.012, 0.004, 0.0875]} material={built.lens}>
                <circleGeometry args={[0.028, 24]} />
              </mesh>
              <mesh position={[0.03, 0.02, 0.0612]} material={built.lens}>
                <circleGeometry args={[0.011, 16]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Antennas and strobe */}
        {[-1, 1].map((sx) => (
          <Strut key={sx} from={[sx * 0.18, -0.08, -0.36]} to={[sx * 0.24, -0.3, -0.44]} r={0.007} material={built.rubber} segments={8} />
        ))}
        <mesh position={[0, 0.095, 0.3]} material={built.strobe}>
          <sphereGeometry args={[0.018, 12, 10]} />
        </mesh>

        <instancedMesh ref={wash} args={[undefined, undefined, 24]} material={built.wash} frustumCulled={false}>
          <boxGeometry args={[0.004, 1, 0.004]} />
        </instancedMesh>
      </group>
    </group>
  );
}
