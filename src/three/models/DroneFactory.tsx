"use client";

import { createContext, useContext, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M, gridGeometry } from "../materials";

const LINE = 3.0; // conveyor length
const UNITS = 5;
const HALF = 2.15; // scan travel, either side of centre
const SCAN_PERIOD = 5.2; // seconds per sweep

/* ------------------------------------------------------------------ */
/* X-ray materials                                                     */
/* ------------------------------------------------------------------ */

type Shared = {
  uTime: { value: number };
  uScan: { value: number };
  uRootInv: { value: THREE.Matrix4 };
};

/**
 * See-through "X-ray" surface: faces are nearly invisible, silhouettes glow,
 * and everything flares as the scan plane passes through it.
 */
function xrayMaterial(shared: Shared, o: { color: string; base: number; rim: number; power: number; band: number; trail: number }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      ...shared,
      uColor: { value: new THREE.Color(o.color) },
      uBase: { value: o.base },
      uRim: { value: o.rim },
      uPower: { value: o.power },
      uBand: { value: o.band },
      uTrail: { value: o.trail },
    },
    vertexShader: /* glsl */ `
      uniform mat4 uRootInv;
      varying vec3 vN; varying vec3 vV; varying vec3 vLocal;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.0);
        vLocal = (uRootInv * world).xyz;           // position in the factory's own frame
        vec4 mv = viewMatrix * world;
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uBase; uniform float uRim; uniform float uPower;
      uniform float uTime; uniform float uScan; uniform float uBand; uniform float uTrail;
      varying vec3 vN; varying vec3 vV; varying vec3 vLocal;
      void main(){
        // max(): a dot product a hair over 1 would make pow() return NaN, which bloom then smears over the whole frame.
        float fres  = pow(max(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0), uPower);
        float d     = vLocal.x - uScan;
        float band  = 1.0 - smoothstep(0.0, 0.09, abs(d));                 // the scan front
        float trail = (1.0 - smoothstep(0.0, 1.5, -d)) * step(d, 0.0);     // afterglow behind it
        float lines = 0.8 + 0.2 * sin(vLocal.y * 150.0 - uTime * 5.0);     // fine scanlines
        float a     = uBase + fres * uRim + band * uBand + trail * uTrail;
        vec3 col    = uColor * (0.55 + fres * 1.5 + trail * 0.6) + vec3(1.0, 0.95, 0.8) * band * uBand * 2.4;
        gl_FragColor = vec4(col * lines, a);
      }
    `,
  });
}

type Mats = { shell: THREE.ShaderMaterial; core: THREE.ShaderMaterial; hot: THREE.ShaderMaterial; edge: THREE.LineBasicMaterial; edgeDim: THREE.LineBasicMaterial };
const Xray = createContext<Mats | null>(null);
const useXray = () => useContext(Xray)!;

/** A box drawn as an X-ray volume with crisp outline edges. */
function XBox({
  args,
  position,
  rotation,
  kind = "core",
  edges = true,
}: {
  args: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  kind?: "shell" | "core" | "hot";
  edges?: boolean;
}) {
  const m = useXray();
  const [w, h, d] = args;
  const geo = useMemo(() => new THREE.BoxGeometry(w, h, d), [w, h, d]);
  const edge = useMemo(() => new THREE.EdgesGeometry(geo), [geo]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={m[kind]} />
      {edges && <lineSegments geometry={edge} material={kind === "shell" ? m.edgeDim : m.edge} />}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

function MiniDrone() {
  const m = useXray();
  return (
    <group scale={0.9}>
      <mesh rotation={[0, Math.PI / 4, 0]} material={m.hot}>
        <boxGeometry args={[0.34, 0.02, 0.035]} />
      </mesh>
      <mesh rotation={[0, -Math.PI / 4, 0]} material={m.hot}>
        <boxGeometry args={[0.34, 0.02, 0.035]} />
      </mesh>
      {/* Dense avionics core reads solid, like bone on a radiograph */}
      <mesh position={[0, 0.02, 0]} material={M.glowGold}>
        <boxGeometry args={[0.07, 0.03, 0.07]} />
      </mesh>
      {[45, 135, 225, 315].map((d) => {
        const a = (d * Math.PI) / 180;
        return (
          <mesh key={d} position={[Math.cos(a) * 0.16, 0.02, Math.sin(a) * 0.16]} material={m.hot}>
            <cylinderGeometry args={[0.03, 0.03, 0.04, 12]} />
          </mesh>
        );
      })}
    </group>
  );
}

function RobotArm({ x, z, phase }: { x: number; z: number; phase: number }) {
  const m = useXray();
  const yaw = useRef<THREE.Group>(null);
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const side = z > 0 ? -1 : 1;

  useFrame((s) => {
    const t = s.clock.elapsedTime * 1.3 + phase;
    if (yaw.current) yaw.current.rotation.y = Math.sin(t * 0.7) * 0.5;
    if (shoulder.current) shoulder.current.rotation.x = side * (0.55 + Math.sin(t) * 0.22);
    if (elbow.current) elbow.current.rotation.x = side * (1.25 + Math.cos(t) * 0.3);
  });

  return (
    <group position={[x, 0.04, z]}>
      <mesh position={[0, 0.05, 0]} material={m.core}>
        <cylinderGeometry args={[0.1, 0.12, 0.1, 20]} />
      </mesh>
      <group ref={yaw} position={[0, 0.1, 0]}>
        <mesh position={[0, 0.04, 0]} material={m.hot}>
          <sphereGeometry args={[0.065, 16, 12]} />
        </mesh>
        <group ref={shoulder} position={[0, 0.04, 0]}>
          <XBox args={[0.07, 0.4, 0.07]} position={[0, 0.2, 0]} kind="hot" />
          <group ref={elbow} position={[0, 0.4, 0]}>
            <mesh material={m.hot}>
              <sphereGeometry args={[0.055, 16, 12]} />
            </mesh>
            <XBox args={[0.055, 0.34, 0.055]} position={[0, 0.17, 0]} kind="hot" />
            <mesh position={[0, 0.35, 0]} material={M.glowHot}>
              <sphereGeometry args={[0.025, 10, 10]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/** Building envelope: walls plus a saw-tooth roof, drawn as a ghost so the line inside shows through. */
function Building() {
  const m = useXray();
  const W = 3.76;
  const D = 2.56;
  const H = 1.15;
  const BAYS = 3;
  const roof = useMemo(() => {
    const bay = W / BAYS;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(bay, 0);
    s.lineTo(0, 0.36);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false });
    g.translate(0, 0, -D / 2);
    return g;
  }, []);
  const roofEdge = useMemo(() => new THREE.EdgesGeometry(roof), [roof]);

  return (
    <group>
      <XBox args={[W, H, D]} position={[0, H / 2, 0]} kind="shell" />
      {Array.from({ length: BAYS }, (_, i) => (
        <group key={i} position={[-W / 2 + (i * W) / BAYS, H, 0]}>
          <mesh geometry={roof} material={m.shell} />
          <lineSegments geometry={roofEdge} material={m.edgeDim} />
        </group>
      ))}
      {/* Structural frames */}
      {[-1.25, 0, 1.25].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <XBox args={[0.04, H, 0.04]} position={[0, H / 2, -D / 2 + 0.04]} kind="shell" edges={false} />
          <XBox args={[0.04, H, 0.04]} position={[0, H / 2, D / 2 - 0.04]} kind="shell" edges={false} />
          <XBox args={[0.04, 0.04, D - 0.08]} position={[0, H - 0.02, 0]} kind="shell" edges={false} />
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Factory                                                             */
/* ------------------------------------------------------------------ */

/** Production line seen through its own walls, with an X-ray scan sweeping the building. */
export default function DroneFactory() {
  const root = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Group>(null);
  const units = useRef<(THREE.Group | null)[]>([]);
  const gate = useRef<(THREE.Mesh | null)[]>([]);

  const shared = useMemo<Shared>(() => ({ uTime: { value: 0 }, uScan: { value: -HALF }, uRootInv: { value: new THREE.Matrix4() } }), []);
  const mats = useMemo<Mats>(
    () => ({
      shell: xrayMaterial(shared, { color: "#c8962e", base: 0.01, rim: 0.16, power: 2.6, band: 0.18, trail: 0.02 }),
      core: xrayMaterial(shared, { color: "#e6b445", base: 0.04, rim: 0.45, power: 1.8, band: 0.7, trail: 0.1 }),
      hot: xrayMaterial(shared, { color: "#ffdf9a", base: 0.14, rim: 0.8, power: 1.4, band: 0.9, trail: 0.22 }),
      edge: new THREE.LineBasicMaterial({ color: "#f0c260", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }),
      edgeDim: new THREE.LineBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }),
    }),
    [shared],
  );
  const grid = useMemo(() => gridGeometry(3.6, 2.4, 18, 12), []);
  const beamMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  );
  const beamEdge = useMemo(() => new THREE.EdgesGeometry(new THREE.PlaneGeometry(2.56, 1.6)), []);

  useFrame((s) => {
    const t = s.clock.elapsedTime;

    // Scan front: eases across the building, then snaps back for the next pass.
    const p = (t / SCAN_PERIOD) % 1;
    const eased = p * p * (3 - 2 * p);
    const scan = -HALF + eased * HALF * 2;
    shared.uTime.value = t;
    shared.uScan.value = scan;
    if (root.current) shared.uRootInv.value.copy(root.current.matrixWorld).invert();
    if (beam.current) {
      beam.current.position.x = scan;
      // Fade in and out at the ends so the reset is not seen.
      const edge = Math.min(p, 1 - p) * 8;
      beam.current.scale.y = Math.min(1, edge);
      beamMat.opacity = 0.045 * Math.min(1, edge);
    }

    units.current.forEach((g, i) => {
      if (!g) return;
      const u = (t * 0.07 + i / UNITS) % 1;
      g.position.x = -LINE / 2 + u * LINE;
      g.rotation.y = u * Math.PI * 2;
      // Units rise off the belt at the end of the line: acceptance flight.
      const lift = THREE.MathUtils.smoothstep(u, 0.82, 1);
      g.position.y = 0.2 + lift * 0.6;
      g.scale.setScalar(1 - THREE.MathUtils.smoothstep(u, 0.94, 1));
    });
    gate.current.forEach((m, i) => {
      if (m) m.position.y = 0.3 + (Math.sin(t * 2 + i * 1.7) * 0.5 + 0.5) * 0.3;
    });
  });

  return (
    <Xray.Provider value={mats}>
      <group ref={root} rotation={[0, -0.6, 0]} position={[0, -0.45, 0]}>
        {/* Floor */}
        <XBox args={[3.6, 0.08, 2.4]} position={[0, -0.04, 0]} kind="core" />
        <lineSegments position={[0, 0.003, 0]} geometry={grid} material={M.gridLine} />

        <Building />

        {/* Conveyor */}
        <XBox args={[LINE + 0.2, 0.12, 0.46]} position={[0, 0.1, 0]} />
        {[-0.215, 0.215].map((z) => (
          <mesh key={z} position={[0, 0.17, z]} material={mats.hot}>
            <boxGeometry args={[LINE + 0.2, 0.02, 0.02]} />
          </mesh>
        ))}
        {/* Rollers, visible through the belt */}
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} position={[-LINE / 2 + (i + 0.5) * (LINE / 16), 0.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.core}>
            <cylinderGeometry args={[0.035, 0.035, 0.4, 10]} />
          </mesh>
        ))}

        {Array.from({ length: UNITS }, (_, i) => (
          <group
            key={i}
            ref={(el) => {
              units.current[i] = el;
            }}
            position={[0, 0.2, 0]}
          >
            <MiniDrone />
          </group>
        ))}

        {/* Robot cells */}
        <RobotArm x={-1.0} z={0.55} phase={0} />
        <RobotArm x={-0.2} z={-0.55} phase={1.6} />
        <RobotArm x={0.6} z={0.55} phase={3.1} />

        {/* Inspection gates */}
        {[-0.6, 1.05].map((x, i) => (
          <group key={x} position={[x, 0, 0]}>
            {[-0.34, 0.34].map((z) => (
              <XBox key={z} args={[0.06, 0.72, 0.06]} position={[0, 0.36, z]} />
            ))}
            <XBox args={[0.1, 0.06, 0.74]} position={[0, 0.72, 0]} />
            <mesh
              ref={(el) => {
                gate.current[i] = el;
              }}
              position={[0, 0.4, 0]}
              material={M.glowGold}
            >
              <boxGeometry args={[0.008, 0.008, 0.62]} />
            </mesh>
          </group>
        ))}

        {/* Parts racking along the back wall, contents showing through */}
        {[-1.3, -0.5, 0.3, 1.1].map((x) => (
          <group key={x} position={[x, 0, -0.98]}>
            <XBox args={[0.6, 0.6, 0.26]} position={[0, 0.3, 0]} />
            {[0.14, 0.3, 0.46].map((y) => (
              <group key={y}>
                {[-0.18, 0, 0.18].map((dx) => (
                  <mesh key={dx} position={[dx, y + 0.045, 0]} material={mats.hot}>
                    <boxGeometry args={[0.12, 0.07, 0.16]} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>
        ))}

        {/* Test and control station */}
        <group position={[1.45, 0, 0.75]}>
          <XBox args={[0.5, 0.3, 0.3]} position={[0, 0.15, 0]} />
          <XBox args={[0.46, 0.28, 0.02]} position={[0, 0.46, -0.08]} rotation={[-0.25, 0, 0]} kind="hot" />
        </group>

        {/* Launch pad at the end of the line */}
        <mesh position={[LINE / 2 + 0.02, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.glowGold}>
          <ringGeometry args={[0.2, 0.215, 40]} />
        </mesh>

        {/* The scan plane itself */}
        <group ref={beam} position={[-HALF, 0.8, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={beamMat}>
            <planeGeometry args={[2.56, 1.6]} />
          </mesh>
          <lineSegments geometry={beamEdge} material={mats.edge} />
          <mesh position={[0, -0.795, 0]} material={M.glowGold}>
            <boxGeometry args={[2.56, 0.012, 0.012]} />
          </mesh>
        </group>
      </group>
    </Xray.Provider>
  );
}
