/** Rain, snow, ash and sand around the eye (story ISLES-RENDU-B): one draw call, a box of streaks that follows the hunter and
 * wraps around him, so a drop keeps its place in the world. Depth tested: a wall or a trunk hides what falls behind it. */
import {Color, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3} from "three";
import type {IslesDaylightFallV1} from "./islesDaylightV1";

/** Streaks of a downpour, and the box they fill around the eye (metres). */
export const ISLES_FPS_FALL_V1 = {streaks: 2600, box: [22, 14, 22]} as const;

/** The mesh is hidden until `update` receives something that falls. The caller owns its geometry and material. */
export function createIslesFpsFallV1() {
  const plane = new PlaneGeometry(1, 1), geometry = new InstancedBufferGeometry(), {streaks, box} = ISLES_FPS_FALL_V1;
  geometry.index = plane.index; geometry.setAttribute("position", plane.getAttribute("position"));
  const seeds = new Float32Array(streaks * 4);
  for (let i = 0; i < seeds.length; i++) { const wave = Math.sin(i * 12.9898 + 4.1) * 43758.5453; seeds[i] = wave - Math.floor(wave); }
  geometry.setAttribute("seed", new InstancedBufferAttribute(seeds, 4));
  const uniforms = {uEye: {value: new Vector3()}, uBox: {value: new Vector3(...box)}, uRun: {value: new Vector3()}, uWay: {value: new Vector3(0, -1, 0)},
    uSize: {value: new Vector2()}, uSway: {value: new Vector2()}, uTint: {value: new Color()}, uAlpha: {value: 0}};
  const material = new ShaderMaterial({uniforms, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: `
    attribute vec4 seed; uniform vec3 uEye, uBox, uRun, uWay; uniform vec2 uSize, uSway; varying vec2 vAt; varying float vFade;
    void main() {
      vec3 at = seed.xyz * uBox + uRun * (.8 + .4 * seed.w);
      at.x += uSway.x * sin(uSway.y + seed.w * 40.); at.z += uSway.x * cos(uSway.y * .8 + seed.w * 71.);
      vec3 near = mod(at - uEye, uBox) - uBox * .5;
      vec3 across = normalize(cross(uWay, near) + vec3(1e-4, 0., 0.));
      vAt = position.xy * 2.;
      vFade = smoothstep(.5, .3, max(abs(near.x) / uBox.x, abs(near.z) / uBox.z)) * smoothstep(.5, 1.6, length(near));
      // A far streak never gets thinner than a pixel or so: it would flicker.
      float wide = max(uSize.x, length(near) * .0011);
      vec3 world = uEye + near + across * position.x * wide + uWay * position.y * uSize.y * (.7 + .6 * seed.w);
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
    }`, fragmentShader: `
    uniform vec3 uTint; uniform float uAlpha; varying vec2 vAt; varying float vFade;
    void main() {
      float soft = (1. - vAt.x * vAt.x) * (1. - vAt.y * vAt.y);
      gl_FragColor = vec4(uTint, uAlpha * vFade * soft);
      #include <tonemapping_fragment>
        #include <colorspace_fragment>
    }`});
  const mesh = new Mesh(geometry, material); mesh.name = "isles-fps-fall"; mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 4;
  mesh.raycast = () => {};
  const run = new Vector3();
  /** `wind`: metres per second. `share`: 0 to 1, how far the weather has set in. */
  function update(fall: IslesDaylightFallV1 | undefined, eye: {x: number; y: number; z: number}, share: number, wind: number, seconds: number, dt: number, night: number) {
    const count = fall ? Math.round(streaks * fall.amount * Math.min(1, share)) : 0;
    mesh.visible = count > 0; geometry.instanceCount = count;
    if (!fall || !count) return;
    const x = wind * fall.drift * .94, z = wind * fall.drift * .34;
    run.x = (run.x + x * dt) % (box[0] * 5); run.y = (run.y - fall.speed * dt) % (box[1] * 5); run.z = (run.z + z * dt) % (box[2] * 5);
    uniforms.uRun.value.copy(run); uniforms.uEye.value.set(eye.x, eye.y, eye.z); uniforms.uWay.value.set(x, -fall.speed, z).normalize();
    uniforms.uSize.value.set(fall.width, fall.length); uniforms.uSway.value.set(fall.sway, seconds * 1.7);
    uniforms.uTint.value.set(fall.color).multiplyScalar(1 - .72 * night); uniforms.uAlpha.value = fall.alpha;
  }
  return {mesh, update};
}
