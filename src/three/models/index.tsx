"use client";

import { useRef, type ComponentType } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import InterceptorDrone from "./InterceptorDrone";
import InterceptorMissile from "./InterceptorMissile";
import GpsModule from "./GpsModule";
import FlightController, { FlightControllerF405, FlightControllerX } from "./FlightController";
import DroneFactory from "./DroneFactory";
import Esc from "./Esc";
import Quadcopter from "./Quadcopter";
import Vtol from "./Vtol";
import Elrs from "./Elrs";
import ThrustBench from "./ThrustBench";
import TestRig from "./TestRig";
import FlightArena from "./FlightArena";
import SoftwareCores from "./SoftwareCores";
import Motor from "./Motor";
import Pdb from "./Pdb";

type Entry = {
  Model: ComponentType;
  /** "spin" turns continuously; "sway" rocks side to side (for boards and dioramas with a clear front). */
  motion: "spin" | "sway";
  /** Tilt toward the camera, applied outside the turn so the top face stays in view. */
  tilt: number;
  /** Normalises footprint so every model fills the stage about equally. */
  scale: number;
};

/** Keyed by product slug (see src/data/site.ts). */
export const MODELS: Record<string, Entry> = {
  motor: { Model: Motor, motion: "sway", tilt: 0.42, scale: 1 },
  pdb: { Model: Pdb, motion: "sway", tilt: 0.82, scale: 1 },
  elrs: { Model: Elrs, motion: "sway", tilt: 0.7, scale: 1 },
  "thrust-bench": { Model: ThrustBench, motion: "sway", tilt: 0.3, scale: 1 },
  "test-rig": { Model: TestRig, motion: "sway", tilt: 0.3, scale: 1 },
  "indoor-flight-test": { Model: FlightArena, motion: "sway", tilt: 0.42, scale: 1 },
  software: { Model: SoftwareCores, motion: "sway", tilt: 0.05, scale: 1 },
  vtol: { Model: Vtol, motion: "spin", tilt: 0.3, scale: 1 },
  quadcopter: { Model: Quadcopter, motion: "spin", tilt: 0.28, scale: 1 },
  "interceptor-drone": { Model: InterceptorDrone, motion: "spin", tilt: 0, scale: 1 },
  "interceptor-missile": { Model: InterceptorMissile, motion: "spin", tilt: 0, scale: 1 },
  gps: { Model: GpsModule, motion: "spin", tilt: 0.42, scale: 0.86 },
  "flight-controller": { Model: FlightController, motion: "sway", tilt: 0.85, scale: 1 },
  "flight-controller-f405": { Model: FlightControllerF405, motion: "sway", tilt: 0.85, scale: 1 },
  "flight-controller-x": { Model: FlightControllerX, motion: "sway", tilt: 0.85, scale: 1 },
  "drone-factory": { Model: DroneFactory, motion: "sway", tilt: 0.52, scale: 0.68 },
  esc: { Model: Esc, motion: "sway", tilt: 0.8, scale: 1 },
};

/** What stands in for a catalogue product that has no live model: nothing is drawn. */
const NO_MODEL: Entry = { Model: () => null, motion: "sway", tilt: 0, scale: 1 };

/** A model on display: tilted to camera, turning slowly, gently bobbing. */
export function Displayed({ slug, speed = 0.35 }: { slug: string; speed?: number }) {
  const turn = useRef<THREE.Group>(null);
  const { Model, motion, tilt, scale } = MODELS[slug] ?? NO_MODEL;

  useFrame((s) => {
    if (!turn.current) return;
    const t = s.clock.elapsedTime;
    turn.current.rotation.y = motion === "spin" ? t * speed : Math.sin(t * 0.4) * 0.5;
    turn.current.position.y = Math.sin(t * 0.9) * 0.05;
  });

  return (
    <group rotation={[tilt, 0, 0]} scale={scale}>
      <group ref={turn}>
        <Model />
      </group>
    </group>
  );
}
