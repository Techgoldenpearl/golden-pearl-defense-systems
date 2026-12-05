"use client";

import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { Effects, Precompile, StudioLights, usePrecompiled } from "./Rig";
import { M, gridGeometry, roundedRect } from "./materials";
import Esc from "./models/Esc";
import FlightController from "./models/FlightController";
import GpsModule from "./models/GpsModule";
import InterceptorDrone from "./models/InterceptorDrone";
import InterceptorMissile from "./models/InterceptorMissile";
import DroneFactory from "./models/DroneFactory";
import { useInView } from "@/lib/useInView";

/**
 * The product stack as real hardware: five glass decks, bottom to top, each
 * carrying the actual model for that layer. Decks separate as the section
 * scrolls in, then the camera tours them one by one.
 */

const PLATE = 2.5;
const GAP_CLOSED = 0.55;
const GAP_OPEN = 1.5;
const OVERVIEW = 3.2; // seconds on the full stack before the tour starts
const DWELL = 3.0; // seconds on each layer

type Layer = { id: string; title: string; node: ReactNode };

/** Bottom to top. */
const LAYERS: Layer[] = [
  {
    id: "L1",
    title: "POWER",
    node: (
      <group position={[0, 0.16, 0]} scale={0.92}>
        <Esc bare />
      </group>
    ),
  },
  {
    id: "L2",
    title: "CONTROL",
    node: (
      <group position={[0, 0.2, 0]} scale={0.74}>
        <FlightController />
      </group>
    ),
  },
  {
    id: "L3",
    title: "NAVIGATION",
    node: (
      <group position={[0, 0.04, 0]} scale={0.8}>
        <GpsModule bare />
      </group>
    ),
  },
  {
    id: "L4",
    title: "EFFECTORS",
    node: (
      <>
        <group position={[-0.7, 0.8, 0.15]} scale={0.38}>
          <InterceptorDrone />
        </group>
        {/* Turned so its exhaust trails away from the drone */}
        <group position={[0.72, 0.74, -0.2]} rotation={[0, Math.PI / 2, 0]} scale={0.36}>
          <InterceptorMissile />
        </group>
      </>
    ),
  },
  {
    id: "L5",
    title: "PRODUCTION",
    node: (
      <group position={[0, 0.25, 0]} scale={0.47}>
        <DroneFactory />
      </group>
    ),
  },
];

const N = LAYERS.length;

function labelTexture(id: string, title: string) {
  const el = document.createElement("canvas");
  el.width = 512;
  el.height = 160;
  const g = el.getContext("2d")!;
  g.textBaseline = "middle";
  g.fillStyle = "#f6d98a";
  g.font = '800 104px "Arial Narrow", Arial, sans-serif';
  g.fillText(id, 8, 84);
  g.fillStyle = "#ece8df";
  g.font = "600 40px Arial, sans-serif";
  g.fillText(title, 150, 62);
  g.fillStyle = "#c9a244";
  g.fillRect(150, 96, 300, 4);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type DeckKit = { edge: THREE.LineBasicMaterial; fill: THREE.MeshBasicMaterial; grid: THREE.LineBasicMaterial; label: THREE.MeshBasicMaterial; tex: THREE.Texture };

function Scene({ progress, hover, onHover, onAuto }: { progress: MutableRefObject<number>; hover: number | null; onHover: (i: number | null) => void; onAuto: (i: number | null) => void }) {
  const stack = useRef<THREE.Group>(null);
  const decks = useRef<(THREE.Group | null)[]>([]);
  const cargo = useRef<(THREE.Group | null)[]>([]);
  const posts = useRef<(THREE.Mesh | null)[]>([]);
  const sparks = useRef<(THREE.Mesh | null)[]>([]);

  const geo = useMemo(() => {
    const outline = new THREE.BufferGeometry().setFromPoints(
      roundedRect(PLATE, PLATE, 0.22)
        .getPoints(10)
        .map((p) => new THREE.Vector3(p.x, 0, p.y)),
    );
    const fill = new THREE.ShapeGeometry(roundedRect(PLATE, PLATE, 0.22), 10);
    fill.rotateX(-Math.PI / 2);
    return { outline, fill, grid: gridGeometry(PLATE - 0.3, PLATE - 0.3, 8, 8) };
  }, []);

  const kits = useMemo<DeckKit[]>(
    () =>
      LAYERS.map((l) => {
        const tex = labelTexture(l.id, l.title);
        return {
          edge: new THREE.LineBasicMaterial({ color: "#f0c260", transparent: true, toneMapped: false }),
          fill: new THREE.MeshBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.03, side: THREE.DoubleSide, depthWrite: false }),
          grid: new THREE.LineBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.1, depthWrite: false }),
          label: new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
          tex,
        };
      }),
    [],
  );

  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      kits.forEach((k) => {
        k.edge.dispose();
        k.fill.dispose();
        k.grid.dispose();
        k.label.dispose();
        k.tex.dispose();
      });
    },
    [geo, kits],
  );

  // Smoothed state carried between frames
  const st = useRef({ e: 0, tour: 0, auto: null as number | null, focus: Array(N).fill(0) as number[], camY: 0.3, camD: 16 });
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((s, dt) => {
    const d = Math.min(dt, 0.05);
    const t = s.clock.elapsedTime;
    const S = st.current;
    S.e = THREE.MathUtils.damp(S.e, progress.current, 4, d);

    // Guided tour: overview, then each layer in turn. A hovered layer overrides it.
    let auto: number | null = null;
    if (S.e > 0.93 && hover === null) {
      S.tour += d;
      const p = S.tour % (OVERVIEW + DWELL * N);
      auto = p < OVERVIEW ? null : Math.min(N - 1, Math.floor((p - OVERVIEW) / DWELL));
    } else if (hover !== null) {
      // Resume the tour from just after the layer the visitor was looking at.
      S.tour = OVERVIEW + DWELL * (hover + 1) - 0.4;
    }
    if (auto !== S.auto) {
      S.auto = auto;
      onAuto(auto);
    }
    const focus = hover ?? auto;

    const gap = THREE.MathUtils.lerp(GAP_CLOSED, GAP_OPEN, S.e);
    const pulse = (t * 0.5) % 1.35; // a wave of light climbing the stack
    let focusY = 0.35;

    for (let i = 0; i < N; i++) {
      S.focus[i] = THREE.MathUtils.damp(S.focus[i], focus === i ? 1 : 0, 5, d);
      // The focused deck gets breathing room: its neighbours part around it.
      let y = (i - (N - 1) / 2) * gap;
      for (let k = 0; k < N; k++) if (k !== i) y += Math.sign(i - k) * S.focus[k] * 0.22;
      const deck = decks.current[i];
      if (deck) deck.position.y = y + Math.sin(t * 0.8 + i * 1.3) * 0.02;
      if (focus === i) focusY = y + 0.45;

      const someFocus = focus !== null;
      const dim = someFocus ? 0.3 + 0.7 * S.focus[i] : 0.8;
      const flash = Math.exp(-Math.pow((pulse - i / (N - 1)) * 5, 2));
      const k = kits[i];
      k.edge.color.set("#f0c260").multiplyScalar(0.55 * dim + flash * 1.4 + S.focus[i] * 0.9);
      k.edge.opacity = Math.min(1, 0.35 * dim + flash * 0.5 + S.focus[i] * 0.5);
      k.fill.opacity = 0.02 + flash * 0.035 + S.focus[i] * 0.045;
      k.grid.opacity = 0.05 + S.focus[i] * 0.12 + flash * 0.06;
      k.label.opacity = 0.35 + 0.65 * (someFocus ? S.focus[i] : 0.7);

      const c = cargo.current[i];
      if (c) c.scale.setScalar(THREE.MathUtils.lerp(0.55, 1, S.e) * (1 + S.focus[i] * 0.08) * (someFocus ? 0.94 + 0.06 * S.focus[i] : 1));
    }

    // Corner posts and the sparks that ride them
    const bottom = decks.current[0]?.position.y ?? 0;
    const top = decks.current[N - 1]?.position.y ?? 0;
    posts.current.forEach((m) => {
      if (!m) return;
      m.position.y = (bottom + top) / 2;
      m.scale.y = Math.max(0.01, top - bottom);
    });
    sparks.current.forEach((m, i) => {
      if (!m) return;
      const k = (t * 0.5 + i * 0.25) % 1;
      m.position.y = bottom + (top - bottom) * k;
      m.scale.y = 0.6 + Math.sin(k * Math.PI) * 1.2;
    });

    if (stack.current) stack.current.rotation.y = t * 0.11 + 0.6;

    // Camera: back for the overview, in close on the focused deck
    S.camY = THREE.MathUtils.damp(S.camY, focus === null ? 0.2 : focusY, 2.6, d);
    S.camD = THREE.MathUtils.damp(S.camD, focus === null ? 15.2 : 8.2, 2.6, d);
    const pitch = 0.4;
    s.camera.position.set(0, S.camY + Math.sin(pitch) * S.camD, Math.cos(pitch) * S.camD);
    look.set(0, S.camY, 0);
    s.camera.lookAt(look);
  });

  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const c = PLATE / 2 - 0.08;

  return (
    <group ref={stack}>
      {LAYERS.map((l, i) => (
        <group
          key={l.id}
          ref={(el) => {
            decks.current[i] = el;
          }}
        >
          {/* Glass deck */}
          <lineLoop geometry={geo.outline} material={kits[i].edge} />
          <mesh geometry={geo.fill} material={kits[i].fill} />
          <lineSegments geometry={geo.grid} material={kits[i].grid} position={[0, 0.002, 0]} />
          <Billboard position={[-PLATE / 2 - 0.1, 0.26, PLATE / 2 + 0.1]}>
            <mesh material={kits[i].label}>
              <planeGeometry args={[0.92, 0.29]} />
            </mesh>
          </Billboard>

          {/* The hardware for this layer */}
          <group
            ref={(el) => {
              cargo.current[i] = el;
            }}
          >
            {l.node}
          </group>

          {/* Hover target */}
          <mesh
            position={[0, 0.45, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHover(i);
            }}
            onPointerOut={() => onHover(null)}
          >
            <boxGeometry args={[PLATE, 0.9, PLATE]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      ))}

      {corners.map(([sx, sz], i) => (
        <group key={i} position={[sx * c, 0, sz * c]}>
          <mesh
            ref={(el) => {
              posts.current[i] = el;
            }}
            material={M.line}
          >
            <boxGeometry args={[0.008, 1, 0.008]} />
          </mesh>
          <mesh
            ref={(el) => {
              sparks.current[i] = el;
            }}
            material={M.glowGold}
          >
            <boxGeometry args={[0.022, 0.16, 0.022]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function StackScene(props: { progress: MutableRefObject<number>; hover: number | null; onHover: (i: number | null) => void; onAuto: (i: number | null) => void }) {
  // Build the scene the first time it nears the viewport, then only render while it is on screen.
  const [mountRef, near] = useInView<HTMLDivElement>({ once: true, margin: "700px" });
  const [viewRef, inView] = useInView<HTMLDivElement>({ margin: "120px" });
  const [ready, onReady] = usePrecompiled();

  return (
    <div ref={mountRef} className="h-full w-full">
      <div ref={viewRef} className="h-full w-full">
        {near && (
          <Canvas dpr={[1, 1.6]} frameloop={inView && ready ? "always" : "never"} camera={{ position: [0, 6.6, 15], fov: 30, near: 0.1, far: 80 }} gl={{ antialias: false, powerPreference: "high-performance" }}>
            <color attach="background" args={["#0f1014"]} />
            <StudioLights />
            <Scene {...props} />
            <Effects bloom={0.8} vignette={0.5} />
            <Precompile onReady={onReady} />
          </Canvas>
        )}
      </div>
    </div>
  );
}
