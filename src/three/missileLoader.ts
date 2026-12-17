import * as THREE from "three";
import { flameMaterial } from "./flame";
import { finGeometry, gridGeometry } from "./materials";

/**
 * The missile on the loading screen between pages (see components/RouteLoader).
 *
 * It is drawn when the connection is slow, often on a modest phone, so it is made to start at once: plain three.js,
 * one small texture, simple lights, no environment map and no post-processing. The glow around the motor is a sprite.
 * The detailed missile of the product pages is models/InterceptorMissile.
 */

const R = 0.15;
const TAIL = -1.5;
const PUFFS = 70;
const STREAKS = 34;
const CELL = 1.4; // spacing of the ground grid
const INK = "#070708";
/** What has to fit across the screen: the missile and the bright part of its flame. */
const SPAN = 5.4;

function bodyTexture() {
  const el = document.createElement("canvas");
  el.width = 512;
  el.height = 1024;
  const g = el.getContext("2d")!;
  // v runs from the tail (bottom of the canvas) to the nose (top)
  const band = (from: number, to: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(0, (1 - to) * 1024, 512, (to - from) * 1024);
  };
  band(0, 1, "#c9ccd2");
  band(0, 0.09, "#2b2d33");
  band(0.13, 0.15, "#d4a437");
  band(0.6, 0.625, "#d4a437");
  band(0.7, 0.72, "#2b2d33");
  band(0.84, 1, "#23252b");
  band(0.835, 0.845, "#d4a437");
  g.fillStyle = "rgba(20,21,26,0.5)";
  [0.28, 0.45, 0.66].forEach((v) => g.fillRect(0, (1 - v) * 1024, 512, 2));
  g.fillStyle = "#1b1c21";
  g.font = "700 50px Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const u of [0.17, 0.5, 0.83]) {
    g.save();
    g.translate(u * 512, (1 - 0.375) * 1024);
    g.rotate(-Math.PI / 2);
    // The skin is wrapped tighter than it is tall: narrow the letters so they come out in proportion.
    g.scale(0.62, 1);
    g.fillText("GOLDEN PEARL", 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function softDot() {
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const g = el.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.5)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(el);
}

const smokeMaterial = (map: THREE.Texture) =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: map }, uScale: { value: 600 } },
    vertexShader: /* glsl */ `
      attribute float aSize; attribute float aLife;
      uniform float uScale; varying float vLife;
      void main(){
        vLife = aLife;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; varying float vLife;
      void main(){
        // Lit by the flame when fresh, cooling to grey
        vec3 col = mix(vec3(1.0, 0.62, 0.26), vec3(0.34, 0.33, 0.33), smoothstep(0.0, 0.4, vLife));
        float a = min(1.0, vLife * 8.0) * pow(1.0 - vLife, 1.5) * 0.34;
        gl_FragColor = vec4(col, texture2D(uMap, gl_PointCoord).a * a);
      }
    `,
  });

const lathe = (pts: [number, number][], seg = 40) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );

const std = (color: string, metalness: number, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness, roughness });

export type MissileLoader = {
  /** The page has arrived: the missile lights up and leaves the screen. */
  launch: () => void;
  dispose: () => void;
};

/** Starts the scene inside `host`. `onFirstFrame` runs once there is a picture. Throws where WebGL is not available. */
export function startMissile(host: HTMLElement, onFirstFrame: () => void): MissileLoader {
  const gl = new THREE.WebGLRenderer({ antialias: true });
  gl.setClearColor(INK);
  gl.domElement.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(gl.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(INK, 8, 24);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  scene.add(new THREE.HemisphereLight("#dfe6f5", "#4a3510", 1.1));
  const key = new THREE.DirectionalLight("#fff1d6", 3.2);
  key.position.set(3, 6, 5);
  const rim = new THREE.DirectionalLight("#f0b84a", 2.6);
  rim.position.set(-5, -1, -4);
  scene.add(key, rim);

  /* ---------- Missile: built nose up, then laid along +X ---------- */

  const dot = softDot();
  const skin = new THREE.MeshStandardMaterial({ map: bodyTexture(), metalness: 0.25, roughness: 0.42 });
  const dark = std("#2d3038", 0.4, 0.45);
  const gold = std("#d4a437", 0.45, 0.35);
  const glass = std("#4a4e5a", 0.3, 0.16);

  // Sampled evenly along its length, so the artwork on it is not stretched
  const profile = new THREE.SplineCurve(
    (
      [
        [0.125, TAIL],
        [R, -1.36],
        [R, -0.5],
        [R, 0.5],
        [R, 1.0],
        [0.135, 1.25],
        [0.1, 1.48],
      ] as [number, number][]
    ).map(([r, y]) => new THREE.Vector2(r, y)),
  );

  const flight = new THREE.Group(); // where it is and how it banks
  const axis = new THREE.Group(); // nose up to nose right
  axis.rotation.z = -Math.PI / 2;
  const airframe = new THREE.Group(); // rolls
  scene.add(flight);
  flight.add(axis);
  axis.add(airframe);

  airframe.add(new THREE.Mesh(new THREE.LatheGeometry(profile.getSpacedPoints(60), 48), skin));
  airframe.add(
    new THREE.Mesh(
      lathe([
        [0.1, 1.48],
        [0.086, 1.56],
        [0.056, 1.64],
        [0.024, 1.685],
        [0, 1.695],
      ]),
      glass,
    ),
  );
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.008, 8, 40), gold);
  collar.position.y = 1.48;
  collar.rotation.x = Math.PI / 2;
  const nozzle = new THREE.Mesh(
    lathe([
      [0.112, TAIL - 0.14],
      [0.125, TAIL],
    ]),
    dark,
  );
  dark.side = THREE.DoubleSide;
  airframe.add(collar, nozzle);

  const fin = finGeometry(0.52, 0.2, 0.36, 0.32, 0.018);
  const canard = finGeometry(0.22, 0.08, 0.2, 0.12, 0.014);
  for (let i = 0; i < 4; i++) {
    const quarter = new THREE.Group();
    quarter.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    const tail = new THREE.Mesh(fin, dark);
    tail.position.set(R - 0.012, -1.14, 0);
    const front = new THREE.Mesh(canard, gold);
    front.position.set(R - 0.006, 0.86, 0);
    tail.rotation.z = front.rotation.z = -Math.PI / 2;
    quarter.add(tail, front);
    airframe.add(quarter);
  }

  /* ---------- Motor ---------- */

  const outer = flameMaterial("#ffb24a", "#ff4a12", 4);
  const inner = flameMaterial("#fff3d2", "#ffc257", 5);
  const motor = new THREE.Group();
  motor.position.y = TAIL - 0.13;
  const plume = new THREE.Mesh(
    lathe(
      [
        [0, -1],
        [0.055, -0.8],
        [0.115, -0.45],
        [0.145, -0.16],
        [0.104, 0],
      ],
      28,
    ),
    outer,
  );
  const core = new THREE.Mesh(
    lathe(
      [
        [0, -1],
        [0.034, -0.7],
        [0.066, -0.3],
        [0.07, 0],
      ],
      20,
    ),
    inner,
  );
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: "#ff9a3c", transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.position.y = -0.22;
  const light = new THREE.PointLight("#ff9a3c", 8, 3.5);
  light.position.y = -0.15;
  motor.add(plume, core, halo, light);
  axis.add(motor);

  /* ---------- Smoke, airflow and the ground going by ---------- */

  const smokeGeo = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3);
  const size = new THREE.BufferAttribute(new Float32Array(PUFFS), 1);
  const life = new THREE.BufferAttribute(new Float32Array(PUFFS), 1);
  smokeGeo.setAttribute("position", at).setAttribute("aSize", size).setAttribute("aLife", life);
  const smokeMat = smokeMaterial(dot);
  const smoke = new THREE.Points(smokeGeo, smokeMat);
  smoke.frustumCulled = false;
  axis.add(smoke);
  const puffs = Array.from({ length: PUFFS }, (_, i) => ({ off: (i * 0.618) % 1, a: i * 2.4, wob: 0.5 + ((i * 0.37) % 1) }));

  const streakMat = new THREE.MeshBasicMaterial({ color: "#f6d98a", transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.007, 0.007), streakMat, STREAKS);
  streaks.frustumCulled = false;
  scene.add(streaks);
  const lines = Array.from({ length: STREAKS }, (_, i) => ({
    y: -2.2 + ((i * 0.618) % 1) * 5.4,
    z: -5 + ((i * 0.37) % 1) * 6,
    speed: 9 + ((i * 0.77) % 1) * 9,
    len: 0.5 + ((i * 0.53) % 1) * 1.6,
    off: (i * 3.71) % 20,
  }));
  const place = new THREE.Object3D();

  const gridMat = new THREE.LineBasicMaterial({ color: "#d4a437", transparent: true, opacity: 0.34 });
  const ground = new THREE.LineSegments(gridGeometry(CELL * 36, CELL * 34, 36, 34), gridMat);
  ground.position.set(0, -2.5, 0);
  scene.add(ground);

  /* ---------- Size ---------- */

  const fit = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    // Far enough back for the whole missile on a narrow phone, never so close that it fills a wide screen.
    const across = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const d = THREE.MathUtils.clamp(SPAN / across, 9.5, 24);
    camera.position.set(0, 0.7, d);
    camera.lookAt(0, 0, 0);
    (scene.fog as THREE.Fog).near = d;
    (scene.fog as THREE.Fog).far = d + 16;
    camera.updateProjectionMatrix();
    smokeMat.uniforms.uScale.value = (h * gl.getPixelRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  };
  const sizes = new ResizeObserver(fit);
  sizes.observe(host);
  fit();

  /* ---------- Flight ---------- */

  const began = performance.now();
  let last = began;
  let leftAt = 0;
  let run = 0; // how far the ground has gone by; faster once launched
  let frame = 0;
  let drawn = false;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const t = (now - began) / 1000;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const gone = leftAt ? Math.max(0, (now - leftAt) / 1000) : 0;
    const boost = Math.min(1, gone * 4);
    run += dt * (1 + boost * 2.5);

    // In from the left, then holding station; out to the right when the page is here.
    const enter = 1 - Math.pow(1 - Math.min(1, t / 0.9), 4);
    const out = gone * gone * 46;
    flight.position.set(0.55 - (1 - enter) * 7 + Math.sin(t * 0.9) * 0.1 + out, 0.12 + Math.sin(t * 1.3) * 0.09 + out * 0.2, 0);
    const shake = Math.sin(t * 71) * 0.004 * (1 + boost * 3);
    flight.rotation.set(0, 0.34 + Math.sin(t * 0.6) * 0.1, 0.2 + Math.sin(t * 1.3 + 0.9) * 0.05 + shake);
    airframe.rotation.y = t * 0.55 + Math.sin(t * 0.8) * 0.4;

    outer.uniforms.uTime.value = inner.uniforms.uTime.value = t;
    const flutter = 1 + Math.sin(t * 39) * 0.05 + Math.sin(t * 23) * 0.04;
    plume.scale.set(1.1 + boost * 0.4, (1.25 + boost * 1.3) * flutter, 1.1 + boost * 0.4);
    core.scale.set(1, (0.7 + boost * 0.6) * flutter, 1);
    halo.scale.setScalar((2 + boost) * flutter);
    light.intensity = (7 + boost * 12) * flutter;

    puffs.forEach((p, i) => {
      const l = (run * 0.7 + p.off) % 1;
      const spread = l * l * 0.42 * p.wob;
      at.setXYZ(i, Math.cos(p.a + l * 2) * spread, TAIL - 0.75 - l * 5.2, Math.sin(p.a + l * 2) * spread);
      size.setX(i, 0.2 + l * 1.15);
      life.setX(i, l);
    });
    at.needsUpdate = size.needsUpdate = life.needsUpdate = true;

    lines.forEach((s, i) => {
      place.position.set(10 - ((run * s.speed + s.off) % 20), s.y, s.z);
      place.scale.set(s.len * (1 + boost * 2), 1, 1);
      place.updateMatrix();
      streaks.setMatrixAt(i, place.matrix);
    });
    streaks.instanceMatrix.needsUpdate = true;
    ground.position.x = -((run * 5.5) % CELL);

    gl.render(scene, camera);
    if (!drawn) {
      drawn = true;
      onFirstFrame();
    }
  };
  frame = requestAnimationFrame(draw);

  return {
    launch: () => {
      leftAt ||= performance.now();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      });
      skin.map?.dispose();
      dot.dispose();
      streaks.dispose();
      gl.dispose();
      // Browsers allow only a handful of WebGL contexts: give this one back now rather than when memory is collected.
      gl.forceContextLoss();
      gl.domElement.remove();
    },
  };
}
