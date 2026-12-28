import * as T from 'three';

/** Drops, mist and dust thrown up by a hull that hovers, a stride or a hoof. The card moves them; the page only gives birth. */
export type Puff = 'drop' | 'mist' | 'dust';
export const sprayTuning = {
  most: 2400,
  /** Life in seconds, size at birth in metres, growth per second, share of gravity, drag per second, opacity. */
  drop: {life: 1.1, size: .035, grow: .02, fall: 1, drag: .35, veil: .85},
  mist: {life: 2.6, size: .6, grow: 1.7, fall: .05, drag: 1.5, veil: .34},
  dust: {life: 2.9, size: .3, grow: 1.05, fall: .02, drag: 1.7, veil: .24},
} as const;
const order: Puff[] = ['drop', 'mist', 'dust'], list = (key: 'life' | 'size' | 'grow' | 'fall' | 'drag' | 'veil') => `vec3(${order.map(k => sprayTuning[k][key].toFixed(3)).join(',')})`;

export class Spray {
  readonly root: T.Points;
  private readonly from: T.BufferAttribute; private readonly way: T.BufferAttribute; private readonly tint: T.BufferAttribute;
  private next = 0; private last = -9; private clock = 0; private seed = 1;
  private readonly u = {clock: {value: 0}, high: {value: 800}, lit: {value: new T.Color()}, sunDir: {value: new T.Vector3(0, 1, 0)}, sun: {value: new T.Color()}};
  private readonly most: number;
  constructor(most: number = sprayTuning.most) {
    this.most = most;
    const g = new T.BufferGeometry(), make = (size: number) => { const a = new T.BufferAttribute(new Float32Array(most * size), size); a.setUsage(T.DynamicDrawUsage); return a; };
    this.from = make(4); this.way = make(4); this.tint = make(3); (this.from.array as Float32Array).fill(-99);
    g.setAttribute('position', make(3)); g.setAttribute('from', this.from); g.setAttribute('way', this.way); g.setAttribute('tint', this.tint);
    this.root = new T.Points(g, new T.ShaderMaterial({uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `
      attribute vec4 from,way;attribute vec3 tint;uniform float clock,high;uniform vec3 lit,sun,sunDir;varying vec4 tone;varying float grain;
      float pick(vec3 v,float k){return k<.5?v.x:k<1.5?v.y:v.z;}
      void main(){
        float kind=floor(way.w),vary=fract(way.w),age=clock-from.w,life=pick(${list('life')},kind)*(.6+.8*vary),k=age/life;
        if(age<0.||k>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;tone=vec4(0.);grain=0.;return;}
        float drag=pick(${list('drag')},kind),run=(1.-exp(-drag*age))/drag;
        vec3 p=from.xyz+way.xyz*run;p.y-=4.905*pick(${list('fall')},kind)*age*age;
        vec4 seen=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*seen;
        float size=pick(${list('size')},kind)*(.6+.9*vary)+pick(${list('grow')},kind)*age;
        gl_PointSize=clamp(size*high*projectionMatrix[1][1]/-seen.z,1.,220.);
        // Seen towards the sun, water and dust send its light on.
        vec3 eye=normalize((modelMatrix*vec4(p,1.)).xyz-cameraPosition);float ahead=pow(max(0.,dot(eye,sunDir)),kind<.5?40.:7.);
        tone=vec4(tint*(lit+sun*(.35+1.5*ahead)),pick(${list('veil')},kind)*smoothstep(0.,.08,k)*pow(1.-k,1.4)*smoothstep(.3,1.6,-seen.z)*smoothstep(1.,.8,max(abs(gl_Position.x),abs(gl_Position.y))/gl_Position.w));grain=kind<.5?0.:1.;
      }`, fragmentShader: `
      varying vec4 tone;varying float grain;
      void main(){float d=length(gl_PointCoord-.5)*2.,soft=mix(smoothstep(1.,.55,d),pow(max(0.,1.-d*d),1.6),grain);if(soft*tone.a<.004)discard;gl_FragColor=vec4(tone.rgb,soft*tone.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
    this.root.name = 'Embruns'; this.root.frustumCulled = false; this.root.renderOrder = 400; this.root.visible = false;
  }
  private roll() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  /** `n` grains around a place, thrown at `speed` outwards and `rise` upwards; `ring`: how far from the place they start. */
  puff(kind: Puff, x: number, y: number, z: number, n: number, o: {ring?: number; speed?: number; rise?: number; push?: T.Vector3; tint: T.Color}) {
    for (let i = 0; i < n; i++) {
      const at = this.next++ % this.most, a = this.roll() * Math.PI * 2, r = (o.ring ?? .1) * Math.sqrt(.25 + .75 * this.roll()), s = (o.speed ?? 1) * (.45 + .8 * this.roll());
      this.from.setXYZW(at, x + Math.cos(a) * r, y + .03, z + Math.sin(a) * r, this.clock - this.roll() * .03);
      this.way.setXYZW(at, Math.cos(a) * s + (o.push?.x ?? 0), (o.rise ?? .5) * (.4 + .9 * this.roll()), Math.sin(a) * s + (o.push?.z ?? 0), order.indexOf(kind) + this.roll() * .99);
      this.tint.setXYZ(at, o.tint.r, o.tint.g, o.tint.b);
    }
    if (n) { this.last = this.clock; for (const a of [this.from, this.way, this.tint]) a.needsUpdate = true; }
  }
  /** How many grains a source of `rate` per second gives in this frame. */
  share(rate: number, dt: number) { const n = rate * Math.min(dt, .1), whole = Math.floor(n); return whole + (this.roll() < n - whole ? 1 : 0); }
  /** What hovers at `height` over ground or water: a ring blown outwards, then falling rain. */
  wash(x: number, y: number, z: number, height: number, reach: number, water: boolean, tint: T.Color, dt: number) {
    const force = T.MathUtils.clamp(1 - height / reach, 0, 1); if (force <= 0) return;
    const wide = 2.5 + height * .35;
    this.puff(water ? 'mist' : 'dust', x, y, z, this.share(320 * force, dt), {ring: wide, speed: 7 * force + 2, rise: 1.6 * force, tint});
    if (water) this.puff('drop', x, y, z, this.share(520 * force, dt), {ring: wide * .8, speed: 5 * force + 1, rise: 5 * force, tint});
  }
  /** Keeps the clock and the light; `high`: height of the picture in pixels. */
  step(dt: number, high: number, ambient: T.Color, sky: number, key: T.DirectionalLight) {
    this.clock += dt; this.u.clock.value = this.clock; this.u.high.value = high / 2;
    this.u.lit.value.copy(ambient).multiplyScalar(sky * .3); this.u.sun.value.copy(key.color).multiplyScalar(key.intensity * .22);
    this.u.sunDir.value.copy(key.position).sub(key.target.position).normalize(); this.root.visible = this.clock - this.last < 4;
  }
  dispose() { this.root.removeFromParent(); this.root.geometry.dispose(); (this.root.material as T.Material).dispose(); }
}
