"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { Effects, Precompile, StudioLights, usePrecompiled } from "./Rig";
import { M, finGeometry } from "./materials";
import { flameMaterial } from "./flame";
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
/* The pearl's helpers                                                 */
/* ------------------------------------------------------------------ */

const PEARL_R = 0.95;


function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* The interceptor drone and the missile inside the pearl              */
/* ------------------------------------------------------------------ */

const NAV_RED = new THREE.Color("#ff2a1f");
const NAV_GREEN = new THREE.Color("#2cff6a");
const NOZZLE_HOT = new THREE.Color("#ffb060");
const UP = new THREE.Vector3(0, 1, 0);
const ORIGIN = new THREE.Vector3();

/** A body of revolution laid along +Z (nose forward), from a profile of [radius, position along the axis]. */
function latheZ(pts: [number, number][], seg = 28) {
  const g = new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
  g.rotateX(Math.PI / 2);
  return g;
}

/** A fin with its chord along the body (tip swept back toward -Z) and its span along +Y. */
function finZ(root: number, tip: number, span: number, sweep: number, t: number) {
  const g = finGeometry(root, tip, span, sweep, t);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Materials and shapes shared by both craft, made once and disposed once. */
function useCraftKit() {
  const kit = useMemo(() => {
    const mat = {
      shell: new THREE.MeshStandardMaterial({ color: "#4a4e59", metalness: 0.6, roughness: 0.38 }),
      dark: new THREE.MeshStandardMaterial({ color: "#1d1f25", metalness: 0.7, roughness: 0.4 }),
      arm: new THREE.MeshStandardMaterial({ color: "#8a8f9c", metalness: 0.85, roughness: 0.3 }),
      skin: new THREE.MeshStandardMaterial({ color: "#c9ccd2", metalness: 0.55, roughness: 0.32 }),
      trim: new THREE.MeshStandardMaterial({ color: "#e2b24a", metalness: 1, roughness: 0.25, emissive: "#6b4a10", emissiveIntensity: 0.6 }),
      blade: new THREE.MeshBasicMaterial({ color: "#f1eee4", transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
      disc: new THREE.MeshBasicMaterial({ color: "#ffe9b8", transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
      lens: new THREE.MeshStandardMaterial({ color: "#0b0d14", metalness: 1, roughness: 0.08 }),
      seeker: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff6a3c").multiplyScalar(2.4), toneMapped: false }),
      red: new THREE.MeshBasicMaterial({ toneMapped: false }),
      green: new THREE.MeshBasicMaterial({ toneMapped: false }),
      strobe: new THREE.MeshBasicMaterial({ toneMapped: false }),
      nozzle: new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }),
      flameOuter: flameMaterial("#ffb24a", "#ff4a12", 3),
      flameCore: flameMaterial("#fff3d2", "#ffc257", 4),
      smoke: new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uDpr: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aAge; uniform float uDpr; varying float vAge;
          void main(){
            vAge = aAge;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = (3.5 + aAge * 14.0) * uDpr * (16.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          varying float vAge;
          void main(){
            float d = length(gl_PointCoord - 0.5) * 2.0;
            if (d > 1.0) discard;
            // Hot and orange at the nozzle, cooling to a faint gold haze behind
            vec3 col = mix(vec3(1.0, 0.62, 0.25), vec3(0.75, 0.6, 0.38), smoothstep(0.0, 0.4, vAge));
            float a = pow(1.0 - d, 2.0) * pow(1.0 - vAge, 1.4) * 0.9;
            gl_FragColor = vec4(col * a * 1.6, a);
          }`,
      }),
    };
    const geo = {
      // Interceptor drone: a bullet fuselage with a seeker in the nose
      droneBody: latheZ([
        [0, -0.5],
        [0.06, -0.48],
        [0.095, -0.4],
        [0.11, -0.22],
        [0.11, 0.16],
        [0.1, 0.3],
        [0.075, 0.42],
        [0.04, 0.5],
        [0, 0.53],
      ]),
      droneFin: finZ(0.17, 0.07, 0.11, 0.09, 0.01),
      // Missile: long slim body, a dark seeker nose and a nozzle at the tail
      missileBody: latheZ([
        [0.05, -0.62],
        [0.066, -0.58],
        [0.07, -0.52],
        [0.07, 0.4],
      ]),
      missileNose: latheZ([
        [0.07, 0.4],
        [0.064, 0.48],
        [0.05, 0.56],
        [0.03, 0.62],
        [0.012, 0.655],
        [0, 0.66],
      ]),
      canard: finZ(0.08, 0.035, 0.06, 0.04, 0.008),
      tailFin: finZ(0.2, 0.08, 0.13, 0.12, 0.01),
      // The plume, nozzle at y = 0 and tip at y = -1, turned to trail along -Z
      flameOuter: (() => {
        const g = new THREE.LatheGeometry(
          [
            [0, -1],
            [0.05, -0.8],
            [0.105, -0.45],
            [0.13, -0.16],
            [0.092, 0],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          24,
        );
        g.rotateX(Math.PI / 2);
        return g;
      })(),
      flameCore: (() => {
        const g = new THREE.LatheGeometry(
          [
            [0, -1],
            [0.03, -0.7],
            [0.058, -0.3],
            [0.062, 0],
          ].map(([r, y]) => new THREE.Vector2(r, y)),
          18,
        );
        g.rotateX(Math.PI / 2);
        return g;
      })(),
    };
    return { mat, geo };
  }, []);

  useEffect(
    () => () => {
      Object.values(kit.mat).forEach((m) => m.dispose());
      Object.values(kit.geo).forEach((g) => g.dispose());
    },
    [kit],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const { mat } = kit;
    const blink = Math.sin(t * 5) > 0.2 ? 1 : 0.15;
    mat.red.color.copy(NAV_RED).multiplyScalar(0.3 + blink * 3.2);
    mat.green.color.copy(NAV_GREEN).multiplyScalar(0.3 + blink * 3.2);
    const sp = t % 1.3;
    mat.strobe.color.setScalar(sp < 0.06 || (sp > 0.16 && sp < 0.22) ? 7 : 0.12);
    mat.seeker.color.setRGB(1, 0.42, 0.24).multiplyScalar(1.6 + Math.sin(t * 6) * 0.8);
    mat.nozzle.color.copy(NOZZLE_HOT).multiplyScalar(3.4 + Math.sin(t * 41) * 0.4);
    mat.flameOuter.uniforms.uTime.value = t;
    mat.flameCore.uniforms.uTime.value = t;
    mat.smoke.uniforms.uDpr.value = s.gl.getPixelRatio();
  });

  return kit;
}

type CraftKit = ReturnType<typeof useCraftKit>;
type Flight = (t: number, out: THREE.Vector3) => THREE.Vector3;

/**
 * Flies `root` along `flight`, nose first (+Z), and banks the inner `body` into the turns. Positions are in the
 * pearl's own space, so the nose is turned with a rotation built here rather than Object3D.lookAt (which aims at a
 * point in world space).
 */
function useFlight(flight: Flight, bank: number) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const s = useMemo(
    () => ({ prev: new THREE.Vector3(), vel: new THREE.Vector3(), lastVel: new THREE.Vector3(), acc: new THREE.Vector3(), aim: new THREE.Matrix4(), q: new THREE.Quaternion(), qi: new THREE.Quaternion(), started: false }),
    [],
  );
  useFrame((st, dt) => {
    const g = root.current;
    if (!g || dt <= 0) return;
    s.prev.copy(g.position);
    flight(st.clock.elapsedTime, g.position);
    s.lastVel.copy(s.vel);
    s.vel.copy(g.position).sub(s.prev).divideScalar(dt);
    if (s.vel.lengthSq() < 1e-6) return;
    // Nose along the flight path
    s.aim.lookAt(s.vel, ORIGIN, UP);
    s.q.setFromRotationMatrix(s.aim);
    if (!s.started) {
      g.quaternion.copy(s.q);
      s.started = true;
      return;
    }
    g.quaternion.slerp(s.q, 1 - Math.exp(-dt * 9));
    // Bank: the sideways pull of the turn, seen from the craft
    s.acc.copy(s.vel).sub(s.lastVel).divideScalar(dt).applyQuaternion(s.qi.copy(g.quaternion).invert());
    if (body.current) body.current.rotation.z = THREE.MathUtils.damp(body.current.rotation.z, THREE.MathUtils.clamp(-s.acc.x * bank, -0.75, 0.75), 4, dt);
  });
  return [root, body] as const;
}

const ARM_ANGLES = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);

/**
 * The interceptor drone: a bullet body flying nose first, four arms set in an X round it, a motor pod with a
 * spinning propeller at the end of each, small tail fins and a glowing seeker in the nose.
 */
function MiniInterceptor({ kit, flight, scale }: { kit: CraftKit; flight: Flight; scale: number }) {
  const [root, body] = useFlight(flight, 0.22);
  const props = useRef<(THREE.Group | null)[]>([]);
  const { mat, geo } = kit;
  useFrame((_, dt) => {
    props.current.forEach((p, i) => {
      if (p) p.rotation.z += dt * 62 * (i % 2 ? -1 : 1);
    });
  });
  return (
    <group ref={root} scale={scale}>
      <group ref={body}>
        <mesh geometry={geo.droneBody} material={mat.shell} />
        {/* Gold identification band and a darker tail section */}
        <mesh position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]} material={mat.trim}>
          <cylinderGeometry args={[0.1115, 0.1115, 0.035, 28, 1, true]} />
        </mesh>
        <mesh position={[0, 0, -0.3]} rotation={[Math.PI / 2, 0, 0]} material={mat.dark}>
          <cylinderGeometry args={[0.105, 0.112, 0.12, 28, 1, true]} />
        </mesh>
        {/* Seeker behind a dark window in the nose */}
        <mesh position={[0, 0, 0.47]} material={mat.lens}>
          <sphereGeometry args={[0.052, 18, 12]} />
        </mesh>
        <mesh position={[0, 0, 0.505]} material={mat.seeker}>
          <sphereGeometry args={[0.018, 10, 8]} />
        </mesh>
        {/* Arms, motor pods and propellers */}
        {ARM_ANGLES.map((a, i) => (
          <group key={a} rotation={[0, 0, a]}>
            <mesh position={[0.3, 0, 0.04]} material={mat.arm}>
              <boxGeometry args={[0.4, 0.032, 0.075]} />
            </mesh>
            <group position={[0.5, 0, 0.04]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={mat.dark}>
                <cylinderGeometry args={[0.042, 0.05, 0.17, 16]} />
              </mesh>
              <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={mat.trim}>
                <cylinderGeometry args={[0.046, 0.046, 0.03, 16]} />
              </mesh>
              <mesh position={[0, 0, -0.095]} material={i < 2 ? mat.red : mat.green}>
                <sphereGeometry args={[0.02, 8, 6]} />
              </mesh>
              <group
                ref={(el) => {
                  props.current[i] = el;
                }}
                position={[0, 0, 0.11]}
              >
                {[0, Math.PI / 2].map((b) => (
                  <mesh key={b} rotation={[0, 0, b]} material={mat.blade}>
                    <boxGeometry args={[0.36, 0.036, 0.006]} />
                  </mesh>
                ))}
                <mesh material={mat.disc}>
                  <circleGeometry args={[0.18, 28]} />
                </mesh>
              </group>
            </group>
          </group>
        ))}
        {/* Tail fins between the arms */}
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, 0, (k * Math.PI) / 2]}>
            <mesh geometry={geo.droneFin} position={[0, 0.1, -0.36]} material={mat.dark} />
          </group>
        ))}
        <mesh position={[0, 0, -0.5]} material={mat.strobe}>
          <sphereGeometry args={[0.02, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
}

const PUFFS = 46;
const NOZZLE_Z = -0.62;

/**
 * The missile: slim body with a dark seeker nose, canards and tail fins, a flickering flame from the nozzle and a
 * glowing trail of exhaust left along its path.
 */
function MiniMissile({ kit, flight, scale }: { kit: CraftKit; flight: Flight; scale: number }) {
  const [root, body] = useFlight(flight, 0.16);
  const plume = useRef<THREE.Group>(null);
  const { mat, geo } = kit;
  const trail = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
    const age = new Float32Array(PUFFS);
    for (let i = 0; i < PUFFS; i++) age[i] = i / (PUFFS - 1);
    g.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    return { geo: g, nozzle: new THREE.Vector3(), filled: false, acc: 0 };
  }, []);
  useEffect(() => () => trail.geo.dispose(), [trail]);

  useFrame((st, dt) => {
    const g = root.current;
    if (!g) return;
    const t = st.clock.elapsedTime;
    const flutter = 1 + Math.sin(t * 39) * 0.05 + Math.sin(t * 23) * 0.04;
    plume.current?.scale.set(0.6, 0.6, 0.85 * flutter);
    // The trail: the newest puff at the nozzle, older ones left behind along the path. Sampled at a steady rate so
    // its length does not depend on the frame rate.
    g.updateMatrix();
    trail.nozzle.set(0, 0, NOZZLE_Z).applyMatrix4(g.matrix);
    const pos = trail.geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    if (!trail.filled) {
      for (let i = 0; i < PUFFS; i++) arr.set([trail.nozzle.x, trail.nozzle.y, trail.nozzle.z], i * 3);
      trail.filled = true;
    }
    trail.acc += dt;
    if (trail.acc >= 1 / 60) {
      trail.acc %= 1 / 60;
      arr.copyWithin(3, 0, (PUFFS - 1) * 3);
    }
    arr[0] = trail.nozzle.x;
    arr[1] = trail.nozzle.y;
    arr[2] = trail.nozzle.z;
    pos.needsUpdate = true;
  });

  return (
    <>
      <points geometry={trail.geo} material={mat.smoke} frustumCulled={false} />
      <group ref={root} scale={scale}>
        <group ref={body}>
          <mesh geometry={geo.missileBody} material={mat.skin} />
          <mesh geometry={geo.missileNose} material={mat.dark} />
          {/* Gold colour bands */}
          {[0.3, -0.38].map((z) => (
            <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} material={mat.trim}>
              <cylinderGeometry args={[0.0712, 0.0712, 0.03, 24, 1, true]} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.6]} material={mat.seeker}>
            <sphereGeometry args={[0.014, 8, 6]} />
          </mesh>
          {/* Canards up front, fins at the tail */}
          {[0, 1, 2, 3].map((k) => (
            <group key={k} rotation={[0, 0, (k * Math.PI) / 2 + Math.PI / 4]}>
              <mesh geometry={geo.canard} position={[0, 0.066, 0.26]} material={mat.arm} />
              <mesh geometry={geo.tailFin} position={[0, 0.066, -0.42]} material={mat.dark} />
            </group>
          ))}
          {/* Nozzle, glowing inside, and the plume */}
          <mesh position={[0, 0, NOZZLE_Z + 0.02]} rotation={[Math.PI / 2, 0, 0]} material={mat.dark}>
            <cylinderGeometry args={[0.05, 0.056, 0.05, 20, 1, true]} />
          </mesh>
          <mesh position={[0, 0, NOZZLE_Z + 0.01]} material={mat.nozzle}>
            <circleGeometry args={[0.045, 20]} />
          </mesh>
          <group ref={plume} position={[0, 0, NOZZLE_Z]}>
            <mesh geometry={geo.flameOuter} material={mat.flameOuter} />
            <mesh geometry={geo.flameCore} material={mat.flameCore} scale={[1, 1, 0.6]} />
          </group>
        </group>
      </group>
    </>
  );
}

/**
 * The interceptor drone flies a figure of eight in the upper half of the pearl; below it the missile runs a fast,
 * tilted loop the other way, trailing its exhaust.
 */
function CraftInside() {
  const kit = useCraftKit();
  const eight: Flight = (t, out) => out.set(Math.sin(t * 0.7) * 0.34, 0.2 + Math.sin(t * 1.1 + 0.6) * 0.08, Math.sin(t * 1.4) * 0.22);
  const loop: Flight = (t, out) => {
    const a = -t * 1.05 + 2.2;
    return out.set(Math.cos(a) * 0.46, -0.2 + Math.sin(a * 2) * 0.06 + Math.cos(a) * 0.08, Math.sin(a) * 0.34);
  };
  return (
    <>
      <MiniInterceptor kit={kit} flight={eight} scale={0.44} />
      <MiniMissile kit={kit} flight={loop} scale={0.37} />
    </>
  );
}

/** The pearl: a glass gold shell with a faint pearly shimmer, over a dark hollow. */
function usePearlMaterials() {
  const mats = useMemo(() => {
    // The shell: gold glass, thin enough to see the craft inside through, still catching the studio lights
    const body = new THREE.MeshPhysicalMaterial({
      color: "#e2b24a",
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      iridescence: 0.14,
      iridescenceIOR: 1.3,
      iridescenceThicknessRange: [260, 420],
      envMapIntensity: 0.7,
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
    // The hollow inside: dark and glossy, so the craft stand out
    const hollow = new THREE.MeshStandardMaterial({ color: "#120d05", metalness: 0.6, roughness: 0.35, side: THREE.BackSide });
    return { body, aura, rim, hollow };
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

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (pearl.current) pearl.current.position.y = PEARL.y + Math.sin(t * 0.8) * 0.08;
    if (body.current) body.current.rotation.y = t * 0.07;
    if (reticle.current) reticle.current.rotation.z = t * 0.12;
    if (outer.current) outer.current.rotation.z = -t * 0.2;
    // A slow breath through the aura and the light it throws on the floor
    const breath = 0.85 + Math.sin(t * 1.1) * 0.15;
    mats.aura.uniforms.uBreath.value = breath;
    mats.rim.uniforms.uBreath.value = 0.8 + breath * 0.2;
    if (glow.current) glow.current.intensity = 11 + breath * 4;
  });

  return (
    <group ref={pearl} position={PEARL} scale={wide ? 1.22 : 1}>
      <mesh material={mats.hollow}>
        <sphereGeometry args={[PEARL_R * 0.985, 64, 48]} />
      </mesh>
      <pointLight color="#ffd27a" intensity={7} distance={2.8} position={[0, 0.6, 0.3]} />
      <pointLight color="#ffffff" intensity={3} distance={2.2} position={[-0.4, -0.3, 0.7]} />
      <CraftInside />
      <mesh ref={body} material={mats.body} renderOrder={2}>
        <sphereGeometry args={[PEARL_R, 128, 96]} />
      </mesh>
      <mesh material={mats.rim} renderOrder={4}>
        <sphereGeometry args={[PEARL_R * 1.012, 96, 64]} />
      </mesh>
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
  const scrolled = useRef(0);

  // How far down the first screen the page is. Kept from the scroll event: asking the window on every frame makes
  // the browser finish its layout first, each frame.
  useEffect(() => {
    const read = () => {
      scrolled.current = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.2);
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  // Shift the frame so the pearl sits beside the headline on wide screens and above it on narrow ones.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const wide = size.width >= 1024;
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.26 : 0, wide ? 0 : size.height * 0.37, size.width, size.height);
    return () => cam.clearViewOffset();
  }, [camera, size]);

  useFrame((s, dt) => {
    const t = s.clock.elapsedTime;
    const scroll = scrolled.current;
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
  const [ready, onReady] = usePrecompiled();
  const small = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div ref={ref} className="h-full w-full">
      <Canvas
        dpr={[1, 1.6]}
        frameloop={inView && ready ? "always" : "never"}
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
        <Precompile onReady={onReady} name="hero" />
      </Canvas>
    </div>
  );
}
