import * as T from 'three';
import {noise, upright} from './ExoCampView';
import type {ExoChart} from './ExoGround';
import {dress, type LivingPools} from './ExoLife';
import {stance, type MonsterFx} from './ExoMonsterFx';
import {beastBuild} from './exoBeasts';
import {craterOf, eventTuning} from './exoEvents';
import type {EventScene, Walker} from './exoEventSession';
import {bodyPose, planOf} from './exoMonsters';
import {spatialHash, type ExoPoint} from './exoTerrain';
import type {Visibility} from './Visibility';

const TRAILS = 64, PITS = 22, PLUMES = 10, WAVES = 12, FAR = 5200, {flightS, speedMps, iron, crater} = eventTuning.meteors;
const {clamp, smoothstep, lerp} = T.MathUtils;
const soft = {transparent: true, depthWrite: false} as const;
const flat = `varying vec2 at;varying vec4 mood;attribute vec4 trait;void main(){at=uv;mood=trait;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`;
/** A broken lip of earth, thrown outwards, and the bowl it closes. */
function lip() {
  const g = new T.PlaneGeometry(1, 1, 40, 9), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) * 2 * Math.PI, t = p.getY(i) + .5, n = .5 + .5 * Math.sin(a * 5 + 1.3) * Math.sin(a * 3 + .4), r = lerp(.2, 1.75, t);
    // Low in the middle, a sharp crest, then a slope that dies in the grass.
    const y = t < .5 ? lerp(-.02, .34 + .13 * n, smoothstep(t, .12, .5)) : (.34 + .13 * n) * (1 - smoothstep(t, .5, 1)) - .05 * t;
    const k = 1 + .09 * Math.sin(a * 7 + t * 5) * t;
    p.setXYZ(i, Math.sin(a) * r * k, y, Math.cos(a) * r * k);
  }
  // Seen from above: the ring turns the other way than a plane does.
  const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  g.computeVertexNormals();
  // One seam where the ring closes: both edges share their light.
  const n = g.attributes.normal; for (let r = 0; r < 10; r++) { const a = r * 41, b = a + 40, q = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); }
  return g;
}
/** Pitted iron: thumbprints pressed into a molten lump. */
function lump() {
  const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const pit = Math.sin(v.x * 6.1 + 1) * Math.sin(v.y * 5.3 + 2) * Math.sin(v.z * 6.7), wide = 1 + .16 * Math.sin(v.x * 2.1 + v.z * 1.7);
    v.multiplyScalar(wide - .17 * Math.max(0, pit) - .06 * Math.abs(Math.sin(v.y * 11 + v.x * 7)));
    p.setXYZ(i, v.x * 1.15, v.y * .8, v.z);
  }
  g.computeVertexNormals(); return g;
}
const pool = (g: T.BufferGeometry, m: T.Material, n: number) => {
  const mesh = new T.InstancedMesh(g, m, n);
  g.setAttribute('trait', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4));
  mesh.count = 0; mesh.frustumCulled = false; return mesh;
};
export type EventFrame = {time: number; dt: number; chart: ExoChart; at: (p: ExoPoint) => T.Vector3; /** A bearing of the hunter, turned to the axes of the map. */ yaw: (bearing: number) => number; camera: T.PerspectiveCamera; night: number; cover: number; masked: boolean; still: boolean; fx: MonsterFx; /** Colour of the ground of this place. */ soil: T.Color};
const ash = new T.Color(0x2c2622);

/** Shooting stars, falling stones, the craters they leave and the smoke above them. */
export class ExoEventView {
  readonly root = new T.Group();
  private readonly trails = pool(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    ...soft, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: flat,
    // y runs from the tail (0) to the head (1). mood: warmth, power, seed, age of the head.
    fragmentShader: `varying vec2 at;varying vec4 mood;${noise}
      void main(){float x=abs(at.x-.5)*2.,y=at.y,w=mix(.06,1.,pow(y,1.6));
        float grain=mix(1.,.45+1.1*soft(vec2(y*38.+mood.z*90.,mood.z*17.)),mood.x);
        float body=pow(max(0.,1.-x/w),1.7)*pow(y,2.2)*grain,head=exp(-24.*((1.-y)*(1.-y)*22.+x*x*.8));
        vec3 tail=mix(vec3(.42,.86,1.),vec3(1.,.42,.12),mood.x),core=mix(vec3(.9,1.,1.),vec3(1.,.9,.66),mood.x);
        gl_FragColor=vec4((mix(tail,core,smoothstep(.72,1.,y))*body+core*head*1.6)*mood.y,1.);}`,
  }), TRAILS);
  private readonly wake = pool(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    ...soft, side: T.DoubleSide, uniforms: {tone: {value: new T.Color()}}, vertexShader: flat,
    fragmentShader: `varying vec2 at;varying vec4 mood;uniform vec3 tone;${noise}
      void main(){float x=abs(at.x-.5)*2.,y=at.y,n=soft(vec2(at.x*4.+mood.z*20.,y*26.-mood.w*.25))*.6+soft(vec2(at.x*9.,y*70.+mood.z*30.))*.4;
        float k=smoothstep(1.,.15,x+(n-.5)*1.1)*smoothstep(0.,.3,y)*(.35+.9*n);gl_FragColor=vec4(tone*(.7+.5*n),k*mood.y);}`,
  }), 8);
  private readonly lips = new T.InstancedMesh(lip(), new T.MeshLambertMaterial(), PITS);
  private readonly stones = new T.InstancedMesh(lump(), new T.MeshStandardMaterial({color: 0xffffff, roughness: .5, metalness: .55}), PITS);
  private readonly burns = pool(new T.PlaneGeometry(2, 2, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    ...soft, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: flat,
    fragmentShader: `varying vec2 at;varying vec4 mood;${noise}
      void main(){vec2 p=at*2.-1.;float r=length(p),a=atan(p.y,p.x);if(r>1.)discard;
        float n=soft(p*4.+mood.z*30.)*.5+soft(p*11.+9.)*.3+soft(p*34.)*.2,ray=soft(vec2(a*5.+mood.z*40.,3.))*.6+soft(vec2(a*13.,r*2.+mood.z*9.))*.4;
        float k=1.-smoothstep(.16,.98,r+(n-.5)*.4-(ray-.5)*.75);
        float ember=mood.x*smoothstep(.62,.84,soft(p*38.)*.6+soft(p*15.+4.)*.4)*(1.-smoothstep(.1,.46,r));
        gl_FragColor=vec4(mix(vec3(.02,.018,.017)+.04*n,vec3(1.8,.4,.05),ember),k*.94);}`,
  }), PITS);
  private readonly plumes: T.InstancedMesh;
  private readonly time = {value: 0};
  private readonly waves = pool(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    ...soft, depthTest: true, side: T.DoubleSide, vertexShader: flat,
    fragmentShader: `varying vec2 at;varying vec4 mood;void main(){float r=length(at*2.-1.),k=smoothstep(.62,.93,r)*(1.-smoothstep(.93,1.,r));gl_FragColor=vec4(mix(vec3(.86,.78,.66),vec3(1.,.7,.35),mood.x),k*mood.y);}`,
  }), WAVES);
  private readonly blast = pool(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    ...soft, blending: T.AdditiveBlending, vertexShader: `varying vec2 at;varying vec4 mood;attribute vec4 trait;void main(){at=uv*2.-1.;mood=trait;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(instanceMatrix[0].xyz);c.z+=2.;gl_Position=projectionMatrix*c;}`,
    fragmentShader: `varying vec2 at;varying vec4 mood;${noise}
      void main(){float r=length(at),a=atan(at.y,at.x),ray=.62+.75*soft(vec2(a*4.+mood.z*30.,mood.z*7.));float k=pow(max(0.,1.-r/ray),2.2)+exp(-r*r*26.)*1.8*mood.x+.35*pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(mix(vec3(1.,.34,.07),vec3(1.,.93,.74),clamp(k*mood.x,0.,1.))*k*mood.y,1.);}`,
  }), WAVES);
  readonly lamp = new T.PointLight(0xffa050, 0, 90, 1.6);
  private readonly o = new T.Object3D();
  private readonly tint = new T.Color();
  private readonly seen = new Map<string, number>();
  /** How hard the ground shakes under the hunter, 0 to 1. */
  tremor = 0;

  constructor() {
    this.plumes = pool(new T.PlaneGeometry(1, 1, 1, 14).translate(0, .5, 0), new T.ShaderMaterial({
      ...soft, side: T.DoubleSide, uniforms: {time: this.time, tone: {value: new T.Color()}},
      vertexShader: `varying vec2 at;varying vec4 mood;attribute vec4 trait;
        void main(){at=uv;mood=trait;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,position.y,0.,1.);c.x+=(position.x*(.35+.9*position.y)+.22*position.y*position.y)*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*c;}`,
      fragmentShader: `varying vec2 at;varying vec4 mood;uniform float time;uniform vec3 tone;${noise}
        void main(){float y=at.y,x=(at.x-.5)*2.+(soft(vec2(y*4.-time*.2,mood.z*9.))-.5)*.8*y;
          float n=soft(vec2(x*2.4+mood.z*20.,y*6.-time*.5))*.6+soft(vec2(x*6.,y*15.-time*.9))*.4;
          float k=smoothstep(1.,.2,abs(x)+(.5-n)*.9)*smoothstep(0.,.08,y)*pow(1.-y,1.3)*(.3+n);
          k*=smoothstep(.5,.3,abs(at.x-.5));
          gl_FragColor=vec4(mix(tone*(.6+.6*n),vec3(1.4,.42,.08),mood.x*smoothstep(.16,0.,y)*n),k*mood.y);}`,
    }), PLUMES);
    for (const m of [this.lips, this.stones]) { m.count = 0; m.frustumCulled = false; m.setColorAt(0, new T.Color(1, 1, 1)); }
    this.lips.receiveShadow = this.stones.castShadow = this.lips.castShadow = true;
    this.root.add(this.burns, this.lips, this.stones, this.wake, this.plumes, this.waves, this.blast, this.trails, this.lamp);
  }
  private put(mesh: T.InstancedMesh, trait?: [number, number, number, number], color?: number | T.Color) {
    const i = mesh.count; if (i >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(i, this.o.matrix); mesh.count++;
    if (trait) (mesh.geometry.attributes.trait as T.InstancedBufferAttribute).setXYZW(i, ...trait);
    if (color !== undefined) mesh.setColorAt(i, this.tint.set(color));
  }
  /** A ribbon from `tail` to `head` that always shows its face. */
  private ribbon(mesh: T.InstancedMesh, head: T.Vector3, tail: T.Vector3, wide: number, eye: T.Vector3, trait: [number, number, number, number]) {
    const along = head.clone().sub(tail), mid = head.clone().add(tail).multiplyScalar(.5), side = along.clone().cross(eye.clone().sub(mid));
    if (side.lengthSq() < 1e-6) return;
    side.normalize().multiplyScalar(wide);
    this.o.matrix.makeBasis(side, along, side.clone().cross(along).normalize()).setPosition(mid);
    this.put(mesh, trait);
  }
  update(scene: EventScene | null | undefined, f: EventFrame | null) {
    const all = [this.trails, this.wake, this.lips, this.stones, this.burns, this.plumes, this.waves, this.blast];
    for (const m of all) m.count = 0;
    this.lamp.intensity = 0; this.tremor = 0;
    this.root.visible = !!scene && !!f;
    if (!scene || !f) return;
    const {camera, chart, at} = f, eye = camera.position, clear = 1 - smoothstep(f.cover, .35, .95), {time} = scene;
    this.time.value = time % 600;
    // The sky of this world, seen from the map: up is y, north is -z.
    const {radiant} = scene;
    let from: T.Vector3 | undefined;
    if (radiant) {
      const yaw = f.yaw(radiant.bearing), c = Math.cos(radiant.high);
      from = new T.Vector3(Math.sin(yaw) * c, Math.sin(radiant.high), -Math.cos(yaw) * c);
      const light = clear * clamp(f.night * 1.15, 0, 1) * (f.masked ? .55 : 1);
      if (light > .02) for (let i = 0; i < 46; i++) {
        // Each lane of the sky draws a new star every few seconds.
        const every = 2.6 + 3.4 * spatialHash(i, 1, 2, 77), beat = time / every + i * .37, n = Math.floor(beat), age = (beat - n) * every, h = (k: number) => spatialHash(n % 99991, i, k, 911), life = .6 + .9 * h(1);
        if (age > life) continue;
        const a = 2 * Math.PI * h(2), away = .25 + 1.05 * h(3), k = age / life;
        const right = new T.Vector3(0, 1, 0).cross(from).normalize(), over = from.clone().cross(right), out = right.multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a));
        const dir = (w: number) => from!.clone().multiplyScalar(Math.cos(w)).addScaledVector(out, Math.sin(w)), long = (.16 + .3 * h(4)) * (.5 + away);
        const head = dir(away + long * k), tail = dir(away + long * Math.max(0, k - .75));
        if (head.y < .03) continue;
        const bright = light * Math.sin(Math.PI * Math.min(1, k * 1.1)) * (.8 + 1.6 * h(5) ** 2);
        this.ribbon(this.trails, head.multiplyScalar(FAR).add(eye), tail.multiplyScalar(FAR).add(eye), FAR * (.0042 + .0062 * h(5) ** 2), eye, [.12 * h(6), bright, h(7), 0]);
      }
    }
    const day = 1 - f.night;
    (this.wake.material as T.ShaderMaterial).uniforms.tone.value.setScalar(.05 + .5 * day);
    (this.plumes.material as T.ShaderMaterial).uniforms.tone.value.setRGB(.035 + .24 * day, .034 + .225 * day, .035 + .21 * day);
    const near = [...scene.strikes].map(s => ({s, p: at(s)})).filter(v => v.p.distanceTo(eye) < 420 || v.s.age < 9).sort((a, b) => a.p.distanceToSquared(eye) - b.p.distanceToSquared(eye));
    for (const {s, p} of near) {
      const far = p.distanceTo(eye), wide = craterOf(s), fly = from ?? new T.Vector3(.4, .82, .4).normalize();
      if (s.age < 0) {
        const head = p.clone().addScaledVector(fly, -s.age * speedMps), k = 1 + s.age / flightS, grow = smoothstep(k, 0, .3);
        const seen = head.distanceTo(eye), least = seen * .011;
        this.ribbon(this.trails, head, head.clone().addScaledVector(fly, (190 + 260 * s.size) * grow + 1), Math.max(least, 3.4 + 5 * s.size), eye, [1, (1.1 + 1.6 * k) * grow, s.seed, s.age]);
        // Falling towards the eye, it is a star that swells, not a streak.
        this.o.position.copy(head); this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(seen * (.035 + .075 * k * k) * (.7 + .4 * s.size)); this.o.updateMatrix();
        this.put(this.blast, [.55 + .45 * k, 1.5 * grow * (.93 + .07 * Math.sin(time * 41 + s.seed * 9)), s.seed, 0]);
        if (seen < 900) { const w = 220 * s.size * k * k; if (w > this.lamp.intensity) { this.lamp.intensity = w; this.lamp.position.copy(head).lerp(eye, .35); this.lamp.color.setHex(0xffb070); } }
        if (s.age > -2.4) this.ribbon(this.wake, head.clone().addScaledVector(fly, 130), head.clone().addScaledVector(fly, 1500), 9 + 7 * s.size, eye, [0, .3 * grow, s.seed, s.age]);
        continue;
      }
      if (s.age < 8) {
        const fade = 1 - s.age / 8;
        this.ribbon(this.wake, p.clone().addScaledVector(fly, 1500), p.clone().addScaledVector(fly, 6), 10 + 7 * s.size + s.age * 2.4, eye, [0, .34 * fade * fade, s.seed, s.age]);
      }
      if (s.age < .5) {
        const k = 1 - s.age / .5;
        this.o.position.copy(p).setY(p.y + wide * .4); this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(wide * (3 + 6 * (1 - k * k))); this.o.updateMatrix();
        this.put(this.blast, [k, 2.4 * k, s.seed, 0]);
        const w = 900 * s.size * k; if (w > this.lamp.intensity) { this.lamp.intensity = w; this.lamp.position.copy(p).setY(p.y + 3); this.lamp.color.setHex(0xffa24a); }
      }
      if (s.age < 1.1) {
        const k = s.age / 1.1; this.o.position.copy(p).setY(p.y + .35); this.o.rotation.set(0, s.seed * 6, 0); this.o.scale.setScalar(2 + 15 * s.size * Math.sqrt(k)); this.o.updateMatrix();
        this.put(this.waves, [1 - k, .5 * (1 - k) ** 1.4, 0, 0]);
      }
      if (!f.still) this.tremor = Math.max(this.tremor, clamp(1 - s.age / .9, 0, 1) * clamp(1 - far / (70 + 90 * s.size), 0, 1));
      if (!this.seen.has(s.id)) { this.seen.set(s.id, s.time); if (s.age < 1 && far < 130) {
        // The ground itself is thrown up, in its own colour.
        const dust = f.soil.clone().multiplyScalar(.75).lerp(ash, .25).getHex(); f.fx.thump(p, .5);
        for (let i = 0; i < 16; i++) { const a = i * 2.4, r = wide * (.3 + .7 * (i % 5) / 4); f.fx.puff(p.clone().add(new T.Vector3(Math.sin(a) * r, .2 + .5 * (i % 3), Math.cos(a) * r)), (.5 + .3 * (i % 4)) * (.6 + .5 * s.size), dust, 1.4); }
      } }
      if (far > 260) continue;
      const cold = smoothstep(s.age, iron.coolS * .4, iron.coolS * 5), old = 1 - smoothstep(s.age, crater.lastS - 60, crater.lastS);
      // The lip lies on the slope that received it.
      const up = new T.Vector3(chart.surface(p.x - 1.5, p.z) - chart.surface(p.x + 1.5, p.z), 3, chart.surface(p.x, p.z - 1.5) - chart.surface(p.x, p.z + 1.5)).normalize();
      this.o.position.copy(p); this.o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), s.seed * 6.28)); this.o.scale.set(wide, wide * (.55 + .45 * old), wide); this.o.updateMatrix();
      this.put(this.lips, undefined, f.soil.clone().multiplyScalar(.5 + .16 * s.seed).lerp(ash, .3));
      this.o.position.addScaledVector(up, .05); this.o.scale.setScalar(wide * 2.9); this.o.updateMatrix(); this.put(this.burns, [(1 - cold) * 1.1, old, s.seed, 0]);
      if (s.iron) {
        const r = .2 + .16 * s.size, heat = 1 - cold, beat = .86 + .14 * Math.sin(time * 2.1 + s.seed * 9);
        this.o.position.copy(p).addScaledVector(up, r * .62); this.o.rotation.set(s.seed * 5, s.seed * 17, s.seed * 3); this.o.scale.setScalar(r); this.o.updateMatrix();
        this.put(this.stones, undefined, this.tint.setRGB(.3 + 3.4 * heat * beat, .29 + .9 * heat ** 1.5 * beat, .3 + .12 * heat ** 3).clone());
        if (heat > .05) { const w = 9 * heat * s.size; if (w > this.lamp.intensity && far < 40) { this.lamp.intensity = w; this.lamp.position.copy(p).setY(p.y + 1); this.lamp.color.setHex(0xff6a26); } }
      }
      const smoke = Math.exp(-s.age / 85);
      if (smoke > .06) { this.o.position.copy(p).setY(p.y + .1); this.o.rotation.set(0, 0, 0); this.o.scale.set(wide * (1.1 + .8 * smoke), (5 + 13 * s.size) * (.45 + .55 * smoothstep(s.age, 0, 5)), 1); this.o.updateMatrix(); this.put(this.plumes, [1 - smoothstep(s.age, 0, 9), .9 * smoke, s.seed, 0]); }
    }
    if (this.seen.size > 300) this.seen.clear();
    for (const m of all) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; const t = m.geometry.attributes.trait as T.InstancedBufferAttribute | undefined; if (t) t.needsUpdate = true; }
  }
  dispose() { this.lamp.dispose(); }
}

/** The column, drawn with the bodies of the world: heads low, the young between the flanks, dust under the feet. */
export function drawHerd(pools: LivingPools, herd: NonNullable<EventScene['herd']>, f: {chart: ExoChart; visibility: Visibility; time: number; warm?: number; reach: readonly number[]; fx: MonsterFx; dust: (p: T.Vector3) => void; shade: (x: number, y: number, z: number, wide: number, long: number, yaw: number) => void}) {
  const {beast} = herd, b = beastBuild(beast), plan = planOf(beast), o = shared, eye = f.visibility.camera.position;
  for (const w of herd.walkers as Walker[]) {
    const p = f.chart.position(w), far = p.distanceTo(eye);
    if (far > 300 || !f.visibility.sphereVisible(p.x, p.y + 1, p.z, 3.5)) continue;
    const {me, tint} = dress(beast, w.seed, w.hurt > 0), a = f.chart.yaw(w, w.heading), fell = w.down === null ? 0 : smoothstep(f.time - w.down, 0, .7), run = w.pace > 3.4;
    const body = bodyPose(plan, {age: 0, niche: 'grazer', outcome: null, fled: run && !fell, activity: 'migrate', moving: !fell, stride: w.stride, lean: 0, flinch: w.hurt * 2, time: f.time, seed: w.seed});
    const crouch = body.crouch * b.hip * w.size;
    o.position.set(p.x, p.y + b.wide * .86 * fell * w.size, p.z); o.rotation.set(0, -a - body.yaw, 1.42 * fell - body.roll, 'YXZ'); o.scale.set(w.size * me.girth, w.size, w.size); o.updateMatrix();
    if (fell) o.matrix.multiply(sink.makeTranslation(0, -b.hip * fell, 0)); else stance(o.matrix, body, b);
    pools.add(beast, far < f.reach[0] ? 0 : far < f.reach[1] ? 1 : 2, o.matrix, tint, {stride: w.stride, walk: fell ? .3 * (1 - fell) : body.walk, crouch, seed: w.seed, pitch: body.head - .08, gape: body.gape, stir: body.stir, warn: run ? .3 : 0}, me.mark, w.size, f.warm);
    if (far < 70 && !fell) f.shade(p.x, p.y, p.z, b.wide * 1.8 * w.size, b.long * 1.4 * w.size, a);
    // One puff per footfall and never more than the pools can hold.
    if (far < 90 && !fell && Math.sin(w.stride) > .93 && (run || w.seed > .45)) f.dust(p);
  }
}
const shared = new T.Object3D(), sink = new T.Matrix4();
