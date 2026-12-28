import * as T from 'three';
import {fire} from './ArenaView';
import {noise} from './ExoCampView';
import {launcherModel} from './ExoLauncherModels';
import type {BannedFrame} from './ExoBannedView';
import {pyramid} from './exoPyramid';
import type {ReserveCountry} from './exoReserve';

/** [u, v, height, colour, power, reach]: where light comes from inside. The four nearest burn. */
const LAMPS = [
  [-22, 20, 4.2, 0x7fb6bd, 50, 20], [-29, 3, 3.2, 0xff6a24, 95, 20], [-9, 3, 3.2, 0xff6a24, 95, 20], [-19, 3, 9.5, 0x8fa6c4, 60, 22], [-28.6, -13, 3.3, 0xff8a3a, 46, 16], [28.6, -13, 3.3, 0xff8a3a, 46, 16],
  [-6, -10.7, 4.6, 0x5fd0d6, 36, 14], [8, -10.7, 4.6, 0x5fd0d6, 36, 14], [-9, -18.2, 4.6, 0x5fd0d6, 36, 14], [6, -18.2, 4.6, 0x5fd0d6, 36, 14], [19, 4, 7.5, 0x9fc6d8, 85, 20], [27, -3, 3.3, 0xff8a3a, 40, 14], [11, 6, 3.3, 0xff8a3a, 40, 14],
  [19, 22.5, 9, 0x4f8dff, 80, 24], [12, 27, 2.6, 0x6fa0ff, 34, 12], [0, -33, 5, 0xe9f2f6, 120, 20], [-9, -25, 6, 0xff2412, 120, 20], [9, -25, 6, 0xff2412, 80, 20],
] as const;
/** Every flame: on the arms of iron, behind the guardians, and at the top. */
const {highM, head} = pyramid, FLAMES = [
  [-28.95, -13, 2.95, .62], [28.95, -13, 2.95, .62], [10.3, -4.6, 2.95, .62], [27.7, -4.6, 2.95, .62], [10.3, 7.6, 2.95, .62], [27.7, 7.6, 2.95, .62],
  ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * (head - 1.1), b * (head - 1.1), highM + 1.9, 1.5]),
] as const;
const FAR = 78;
/** The light of the old pyramid: fires, the cold of the corridors, the blue shaft over those who were offered, the red of the Mother. */
export class PyramidView {
  readonly root = new T.Group();
  private readonly time = {value: 0};
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly lamps = Array.from({length: 4}, () => new T.PointLight(0xffffff, 0, 20, 1.6));
  private readonly flames = FLAMES.map(([, , , size], i) => { const m = new T.Mesh(this.quad, fire(this.time)); m.material.uniforms.size.value.set(size * .7, size); m.material.uniforms.seed.value = i * 1.3; m.frustumCulled = false; m.renderOrder = 3; return m; });
  private readonly shaft = new T.Mesh(new T.CylinderGeometry(1.5, 4.4, 11.6, 40, 1, true), new T.ShaderMaterial({uniforms: {time: this.time}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec2 at;varying vec3 n,e;void main(){at=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 at;varying vec3 n,e;uniform float time;${noise}
      void main(){float k=pow(abs(dot(normalize(n),normalize(e))),1.6),dust=.6+.4*soft(vec2(at.x*14.+time*.03,at.y*5.-time*.06));gl_FragColor=vec4(vec3(.12,.34,1.)*k*dust*(.02+.075*at.y)*smoothstep(1.5,9.,length(e)),1.);}`}));
  /** The three shoulder guns of the chest, made when someone first comes near. */
  private guns: T.Object3D[] = [];
  private readonly order = LAMPS.map((_, i) => i);
  constructor() { this.shaft.renderOrder = 3; this.shaft.frustumCulled = false; this.root.add(...this.lamps, ...this.flames, this.shaft); this.root.visible = false; }
  update(k: ReserveCountry, v: BannedFrame, still: boolean) {
    const {tomb} = k; this.root.visible = false; if (!tomb) return;
    const [x, z] = tomb.at, put = (o: T.Object3D, u: number, w: number, y: number) => { const p = v.at(k.point(x + u, z + w)); o.position.set(p.x, p.y + y, p.z); return o.position; };
    const eye = v.camera.position, mid = put(this.shaft, 19, 22.5, 6), far = mid.distanceTo(eye); if (far > FAR + 40) return;
    this.root.visible = true; this.time.value = still ? 3 : v.time; const fade = T.MathUtils.clamp((FAR + 20 - far) / 24, 0, 1);
    this.flames.forEach((m, i) => put(m, FLAMES[i][0], FLAMES[i][1], FLAMES[i][2]));
    const {at: [su, sv], w} = pyramid.sarcophagus, near = put(this.shaft, su, sv, .8).distanceTo(eye) < 34; put(this.shaft, 19, 22.5, 6);
    if (near && !this.guns.length) { this.guns = [0, 1, 2].map(() => { const g = launcherModel('temple-caster'); g.scale.setScalar(1.5); return g; }); this.root.add(...this.guns); }
    this.guns.forEach((g, i) => { g.visible = near; if (near) { put(g, su + (i - 1) * (w - .8) * .33, sv + .15, .78); g.rotation.set(0, Math.PI / 2 - v.yaw(k.point(x + su, z + sv), 0), 0); } });
    const where = LAMPS.map(l => { const p = v.at(k.point(x + l[0], z + l[1])); return new T.Vector3(p.x, p.y + l[2], p.z); });
    this.order.sort((a, b) => where[a].distanceTo(eye) - where[b].distanceTo(eye));
    this.lamps.forEach((lamp, i) => {
      const [, , , hue, power, reach] = LAMPS[this.order[i]], gap = where[this.order[i]].distanceTo(eye), next = where[this.order[4]].distanceTo(eye);
      lamp.position.copy(where[this.order[i]]); lamp.color.setHex(hue); lamp.distance = reach;
      // A lamp dies down before another takes its place, so that none of them jumps.
      lamp.intensity = power * fade * T.MathUtils.clamp((next - gap) / 2.5, 0, 1) * (hue > 0xff0000 && !still ? .9 + .1 * Math.sin(v.time * 9 + this.order[i] * 2) : 1);
    });
  }
  dispose() { for (const g of this.guns) g.traverse(o => { if (o instanceof T.Mesh && !o.userData.shared) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); this.quad.dispose(); for (const m of [...this.flames, this.shaft]) (m.material as T.Material).dispose(); this.shaft.geometry.dispose(); this.root.removeFromParent(); }
}
