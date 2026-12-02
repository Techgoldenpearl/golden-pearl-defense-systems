"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { M, finGeometry } from "../materials";
import { SkinPainter } from "./skin";

/**
 * Canard-controlled short-range interceptor, nose along +Y. Shown in powered
 * flight: boost, cruise with the seeker searching, then a hard terminal turn.
 */

const R = 0.13; // body radius
const TAIL = -1.3;
const NOZZLE = -1.42;
const CYCLE = 13;
const PUFFS = 40;
const STREAKS = 8;

/* ------------------------------------------------------------------ */
/* Skin                                                                */
/* ------------------------------------------------------------------ */

function skinTextures() {
  const PPU = 940;
  const p = new SkinPainter(768, 2764, PPU, "#878b93", "rgb(128,118,80)");

  // Sections, tail to nose
  p.band(0, 0.08, "#2b2d33", "rgb(128,110,150)"); // control section, bare anodised
  p.band(0.66, 0.7, "#24262b", "rgb(128,90,170)"); // fuze ring
  p.band(0.7, 0.86, "#9a9ea6"); // guidance, lighter paint
  p.band(0.86, 1, "#26282e", "rgb(128,95,170)"); // seeker housing
  p.brush(700);

  // Colour-code bands: brown for the motor, yellow for the warhead
  p.band(0.118, 0.136, "#6b4423");
  p.band(0.535, 0.553, "#d1a91c");
  p.band(0.977, 0.986, "#c39a34", "rgb(132,84,235)");
  p.band(0.842, 0.848, "#c39a34", "rgb(132,84,235)");

  [0.08, 0.52, 0.66, 0.7, 0.86].forEach((v) => p.joint(v));
  p.screwRing(0.092, 8, 7);
  p.screwRing(0.508, 8, 7);
  p.screwRing(0.712, 8, 6.5);
  p.screwRing(0.872, 6, 6.5);
  p.screwRing(0.04, 4, 7, 0);

  // Proximity fuze windows
  for (let i = 0; i < 6; i++) p.patch((i + 0.3) / 6, (i + 0.7) / 6, 0.668, 0.692, "#07080a", "rgb(110,25,140)");

  // Motor igniter access and umbilical
  p.frame(0.44, 0.56, 0.2, 0.26, 3.5);
  p.screw(0.455, 0.23, 5.5);
  p.screw(0.545, 0.23, 5.5);
  p.patch(0.47, 0.53, 0.775, 0.8, "#101114", "rgb(110,70,200)");

  // Stencils on both flanks
  for (const u of [0.25, 0.75]) {
    p.text("GOLDEN PEARL", u, 0.33, 0.05, { along: true });
    p.text("GP-02  INTERCEPTOR", u, 0.6, 0.034, { along: true });
    p.text("ROCKET MOTOR", u, 0.17, 0.022, { along: true });
    p.text("GUIDANCE", u, 0.775, 0.022, { along: true });
    p.text("LOT GP-26-11  S/N 0142", u + 0.11, 0.43, 0.017, { along: true });
    p.text("▲", u, 0.83, 0.03);
  }
  p.text("LIFT", 0.0 + 0.04, 0.3, 0.02, { along: true });
  p.text("LIFT", 0.0 + 0.04, 0.6, 0.02, { along: true });
  p.text("⚠ HANDLE WITH CARE", 0.5, 0.36, 0.018, { along: true, col: "#7a1a14" });

  return p.textures();
}

/* ------------------------------------------------------------------ */
/* Kit                                                                 */
/* ------------------------------------------------------------------ */

const lathe = (pts: [number, number][], seg = 48) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

/** Exhaust flame: bright where you look through its middle, fading at the edges and toward the tip. */
function flameMaterial(hot: string, cool: string, diamonds: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 1 },
      uHot: { value: new THREE.Color(hot) },
      uCool: { value: new THREE.Color(cool) },
      uDiamonds: { value: diamonds },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uPower; uniform float uDiamonds; uniform vec3 uHot; uniform vec3 uCool;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        // Clamp before every pow(): interpolation can undershoot zero at the flame tip, and
        // pow() of a negative is NaN, which the bloom pass then spreads over the whole frame.
        float along = clamp(vUv.y, 0.0, 1.0);                  // 1 at the nozzle, 0 at the tip
        float nl    = length(vN);
        float core  = nl > 1e-5 ? pow(abs(dot(vN / nl, normalize(vV))), 1.6) : 1.0;
        float flick = 0.86 + 0.14 * sin(uTime * 47.0 + along * 26.0) * sin(uTime * 31.0);
        // Shock diamonds: evenly spaced bright cells in the first stretch of the plume
        float cells = pow(max(0.0, 0.5 + 0.5 * cos((1.0 - along) * uDiamonds * 6.2831853)), 5.0) * smoothstep(0.35, 0.95, along);
        vec3 col = mix(uCool, uHot, pow(along, 1.5)) * (1.0 + cells * 2.2);
        float a = core * pow(along, 1.25) * flick * uPower;
        gl_FragColor = vec4(col * 2.4, a);
      }
    `,
  });
}

function buildKit() {
  const skin = skinTextures();

  // Body profile sampled evenly along its length so the artwork is not stretched.
  const curve = new THREE.SplineCurve(
    (
      [
        [0.112, TAIL],
        [0.128, -1.22],
        [R, -1.1],
        [R, -0.5],
        [R, 0.3],
        [R, 1.15],
        [0.126, 1.3],
        [0.112, 1.45],
        [0.095, 1.56],
        [0.085, 1.62],
      ] as [number, number][]
    ).map(([r, y]) => new THREE.Vector2(r, y)),
  );

  // Soft round sprite for smoke
  const puffTex = (() => {
    const el = document.createElement("canvas");
    el.width = el.height = 64;
    const g = el.getContext("2d")!;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.45)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(el);
  })();

  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3));
  smokeGeo.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(PUFFS), 1));
  smokeGeo.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(PUFFS), 1));
  smokeGeo.setAttribute("aAge", new THREE.BufferAttribute(new Float32Array(PUFFS), 1));
  const smokeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: puffTex }, uScale: { value: 600 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aAlpha; attribute float aAge;
      uniform float uScale; varying float vAlpha; varying float vAge;
      void main(){
        vAlpha = aAlpha; vAge = aAge;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying float vAlpha; varying float vAge;
      void main(){
        float m = texture2D(uMap, gl_PointCoord).a;
        // Lit orange by the flame when fresh, cooling to grey
        vec3 col = mix(vec3(1.0, 0.56, 0.22), vec3(0.42, 0.42, 0.45), smoothstep(0.0, 0.35, vAge));
        gl_FragColor = vec4(col, m * vAlpha);
      }
    `,
  });

  const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
  const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

  return {
    geo: {
      body: new THREE.LatheGeometry(curve.getSpacedPoints(110), 64),
      dome: lathe([
        [0.085, 1.62],
        [0.081, 1.66],
        [0.064, 1.7],
        [0.036, 1.724],
        [0, 1.732],
      ]),
      // Nozzle: outer shroud and the hot expansion cone inside it
      shroud: lathe(
        [
          [0.098, NOZZLE],
          [0.112, TAIL],
        ],
        40,
      ),
      bell: lathe(
        [
          [0.094, NOZZLE + 0.004],
          [0.07, -1.34],
          [0.045, -1.27],
        ],
        40,
      ),
      // Flame envelopes, nozzle at y = 0 and tip at y = -1
      flameOuter: lathe(
        [
          [0, -1],
          [0.05, -0.8],
          [0.105, -0.45],
          [0.13, -0.16],
          [0.092, 0],
        ],
        32,
      ),
      flameCore: lathe(
        [
          [0, -1],
          [0.03, -0.7],
          [0.058, -0.3],
          [0.062, 0],
        ],
        24,
      ),
      canard: finGeometry(0.17, 0.055, 0.15, 0.1, 0.012),
      fin: finGeometry(0.42, 0.15, 0.25, 0.26, 0.016),
      smoke: smokeGeo,
    },
    mat: {
      skin: phys({ map: skin.map, bumpMap: skin.data, bumpScale: 1.5, roughnessMap: skin.data, metalnessMap: skin.data, roughness: 1, metalness: 1, clearcoat: 0.2, clearcoatRoughness: 0.45 }),
      fin: std({ color: "#3a3d45", roughness: 0.4, metalness: 0.85 }),
      canard: std({ color: "#8f939b", roughness: 0.42, metalness: 0.6 }),
      steel: std({ color: "#9da0a8", roughness: 0.32, metalness: 1 }),
      dark: std({ color: "#1d1e24", roughness: 0.32, metalness: 0.9, side: THREE.DoubleSide }),
      dome: phys({ color: "#e4ebf5", transparent: true, opacity: 0.26, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.4, depthWrite: false }),
      lens: phys({ color: "#150c33", roughness: 0.05, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.5 }),
      bell: new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide }),
      flameOuter: flameMaterial("#ffb24a", "#ff4a12", 4),
      flameCore: flameMaterial("#fff3d2", "#ffc257", 5),
      smoke: smokeMat,
      streak: new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe6ad").multiplyScalar(1.5), transparent: true, opacity: 0.11, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
    },
    textures: [skin.map, skin.data, puffTex],
  };
}

const HOT = new THREE.Color("#ffb060");
const QUARTERS = [0, 1, 2, 3].map((i) => (i * Math.PI) / 2 + Math.PI / 4);

export default function InterceptorMissile() {
  const kit = useMemo(buildKit, []);
  const { geo, mat } = kit;

  const root = useRef<THREE.Group>(null);
  const roll = useRef<THREE.Group>(null);
  const canards = useRef<(THREE.Group | null)[]>([]);
  const seeker = useRef<THREE.Group>(null);
  const flame = useRef<THREE.Group>(null);
  const core = useRef<THREE.Group>(null);
  const glow = useRef<THREE.PointLight>(null);
  const streaks = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);

  const puffs = useMemo(() => Array.from({ length: PUFFS }, (_, i) => ({ off: (i * 0.618) % 1, a: i * 2.4, wob: 0.6 + ((i * 0.37) % 1) })), []);
  const streakData = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, i) => ({
        a: (i / STREAKS) * Math.PI * 2 + Math.sin(i * 9.1) * 0.5,
        r: 0.7 + ((i * 0.618) % 1) * 0.9,
        speed: 7 + ((i * 0.37) % 1) * 5,
        len: 0.4 + ((i * 0.77) % 1) * 0.8,
        off: (i * 1.71) % 6,
      })),
    [],
  );

  useEffect(
    () => () => {
      Object.values(kit.geo).forEach((g) => g.dispose());
      Object.values(kit.mat).forEach((m) => m.dispose());
      kit.textures.forEach((t) => t.dispose());
    },
    [kit],
  );

  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const p = t % CYCLE;
    const sm = THREE.MathUtils.smoothstep;

    // Flight phases
    const boost = 1 - sm(p, 2.8, 4.4) + sm(p, 12.2, 13);
    const lock = sm(p, 5.2, 6.2) - sm(p, 12.3, 13);
    const terminal = sm(p, 8.4, 9.3) - sm(p, 11.4, 12.2);
    const thrust = 0.72 + 0.5 * boost;

    // Steering demand: gentle corrections in cruise, a hard weave at the end
    const pitch = Math.sin(t * 0.9) * 0.1 + terminal * Math.sin((p - 8.4) * 2.3) * 0.55;
    const yaw = Math.cos(t * 0.7) * 0.08 + terminal * Math.cos((p - 8.4) * 1.8) * 0.4;

    // Canards lead the turn; opposite surfaces move together
    canards.current.forEach((g, i) => {
      if (!g) return;
      const demand = i % 2 === 0 ? pitch : yaw;
      g.rotation.x = demand * 0.85 * (i < 2 ? 1 : -1);
    });

    // The airframe follows a moment later
    if (root.current) {
      const shake = (Math.sin(t * 73) + Math.sin(t * 47)) * 0.004 * boost;
      root.current.rotation.set(0.16 + Math.cos(t * 0.7 - 0.5) * 0.04 + terminal * Math.cos((p - 8.75) * 1.8) * 0.22, 0, -0.78 + Math.sin(t * 0.9 - 0.5) * 0.05 + terminal * Math.sin((p - 8.75) * 2.3) * 0.3);
      root.current.position.set(shake, shake * 0.7, 0);
    }
    if (roll.current) roll.current.rotation.y = Math.sin(t * 0.45) * 0.5 + terminal * 0.8 * Math.sin((p - 8.4) * 1.2);

    // Seeker: conical search until it finds the target, then it stares
    if (seeker.current) {
      const search = 1 - lock;
      seeker.current.rotation.x = Math.sin(t * 2.6) * 0.42 * search + pitch * 0.5 * lock;
      seeker.current.rotation.z = Math.cos(t * 2.6) * 0.42 * search + yaw * 0.5 * lock;
    }

    // Motor
    mat.flameOuter.uniforms.uTime.value = t;
    mat.flameCore.uniforms.uTime.value = t;
    mat.flameOuter.uniforms.uPower.value = 0.75 + 0.35 * boost;
    mat.flameCore.uniforms.uPower.value = 1;
    const flutter = 1 + Math.sin(t * 39) * 0.035 + Math.sin(t * 23) * 0.03;
    if (flame.current) flame.current.scale.set(0.9 + 0.35 * boost, (0.95 + 0.75 * boost) * flutter, 0.9 + 0.35 * boost);
    if (core.current) core.current.scale.set(1, (0.5 + 0.35 * boost) * flutter, 1);
    mat.bell.color.copy(HOT).multiplyScalar(2.2 + thrust * 2.2 + Math.sin(t * 41) * 0.4);
    if (glow.current) glow.current.intensity = (5 + 9 * boost) * flutter;

    // Smoke stream: fresh puffs leave the nozzle, swell and thin out behind
    const pos = geo.smoke.attributes.position as THREE.BufferAttribute;
    const size = geo.smoke.attributes.aSize as THREE.BufferAttribute;
    const alpha = geo.smoke.attributes.aAlpha as THREE.BufferAttribute;
    const age = geo.smoke.attributes.aAge as THREE.BufferAttribute;
    puffs.forEach((q, i) => {
      const life = (t * 0.85 + q.off) % 1;
      const spread = life * life * 0.28 * q.wob;
      pos.setXYZ(i, Math.cos(q.a + life * 2) * spread, NOZZLE - 0.55 - life * 2.6, Math.sin(q.a + life * 2) * spread);
      size.setX(i, 0.16 + life * 0.75);
      alpha.setX(i, Math.sin(Math.min(1, life * 6) * Math.PI * 0.5) * Math.pow(1 - life, 1.6) * (0.1 + 0.2 * boost));
      age.setX(i, life);
    });
    pos.needsUpdate = size.needsUpdate = alpha.needsUpdate = age.needsUpdate = true;
    const cam = s.camera as THREE.PerspectiveCamera;
    mat.smoke.uniforms.uScale.value = (s.size.height * s.viewport.dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));

    // Airflow
    const im = streaks.current;
    if (im) {
      streakData.forEach((d, i) => {
        scratch.position.set(Math.cos(d.a) * d.r, 2.6 - ((t * d.speed + d.off) % 6), Math.sin(d.a) * d.r);
        scratch.scale.set(1, d.len, 1);
        scratch.updateMatrix();
        im.setMatrixAt(i, scratch.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group scale={0.96}>
      <group ref={root}>
        <group position={[0, 0.42, 0]}>
          <group ref={roll}>
            {/* Airframe */}
            <mesh geometry={geo.body} material={mat.skin} />

            {/* Seeker head behind an infrared dome */}
            <mesh position={[0, 1.622, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.dark}>
              <circleGeometry args={[0.084, 32]} />
            </mesh>
            <group ref={seeker} position={[0, 1.645, 0]}>
              <mesh material={M.gold}>
                <sphereGeometry args={[0.052, 28, 20]} />
              </mesh>
              <mesh position={[0, 0.046, 0]} material={mat.dark}>
                <cylinderGeometry args={[0.03, 0.034, 0.02, 24]} />
              </mesh>
              <mesh position={[0, 0.0565, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.lens}>
                <circleGeometry args={[0.027, 24]} />
              </mesh>
            </group>
            <mesh geometry={geo.dome} material={mat.dome} />

            {/* Canards on their actuator shafts */}
            {QUARTERS.map((a, i) => (
              <group key={`c${i}`} rotation={[0, a, 0]}>
                <mesh position={[R + 0.004, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} material={mat.steel}>
                  <cylinderGeometry args={[0.02, 0.024, 0.012, 16]} />
                </mesh>
                <group
                  position={[R + 0.008, 0.95, 0]}
                  ref={(el) => {
                    canards.current[i] = el;
                  }}
                >
                  <mesh geometry={geo.canard} material={mat.canard} rotation={[0, 0, -Math.PI / 2]} />
                </group>
              </group>
            ))}

            {/* Tail fins */}
            {QUARTERS.map((a, i) => (
              <group key={`t${i}`} rotation={[0, a, 0]} position={[0, -1.02, 0]}>
                <mesh geometry={geo.fin} material={mat.fin} rotation={[0, 0, -Math.PI / 2]} position={[R - 0.012, 0, 0]} />
                <mesh position={[R + 0.004, -0.03, 0]} material={mat.steel}>
                  <boxGeometry args={[0.014, 0.4, 0.03]} />
                </mesh>
              </group>
            ))}

            {/* Cable raceway and launch shoes */}
            <mesh position={[0, -0.36, -(R + 0.008)]} material={mat.canard}>
              <boxGeometry args={[0.04, 1.36, 0.02]} />
            </mesh>
            {[-0.62, 0.42].map((y) => (
              <group key={y} position={[0, y, R + 0.012]}>
                <mesh material={mat.dark}>
                  <boxGeometry args={[0.03, 0.1, 0.03]} />
                </mesh>
                <mesh position={[0, 0, 0.018]} material={mat.steel}>
                  <boxGeometry args={[0.07, 0.085, 0.012]} />
                </mesh>
              </group>
            ))}

            {/* Nozzle */}
            <mesh geometry={geo.shroud} material={mat.dark} />
            <mesh geometry={geo.bell} material={mat.bell} />
            <mesh position={[0, TAIL, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.gold}>
              <torusGeometry args={[0.112, 0.005, 8, 48]} />
            </mesh>

            {/* Exhaust */}
            <group position={[0, NOZZLE, 0]}>
              <group ref={flame}>
                <mesh geometry={geo.flameOuter} material={mat.flameOuter} />
              </group>
              <group ref={core}>
                <mesh geometry={geo.flameCore} material={mat.flameCore} />
              </group>
              <pointLight ref={glow} color="#ff9a3c" intensity={8} distance={3.2} position={[0, -0.12, 0]} />
            </group>
          </group>

          <points geometry={geo.smoke} material={mat.smoke} frustumCulled={false} />
          <instancedMesh ref={streaks} args={[undefined, undefined, STREAKS]} material={mat.streak} frustumCulled={false}>
            <boxGeometry args={[0.003, 1, 0.003]} />
          </instancedMesh>
        </group>
      </group>
    </group>
  );
}
