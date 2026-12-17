import * as THREE from "three";

/** Exhaust flame: bright where you look through its middle, fading at the edges and toward the tip. */
export function flameMaterial(hot: string, cool: string, diamonds: number) {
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
