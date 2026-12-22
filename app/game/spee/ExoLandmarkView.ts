import * as T from 'three';
import {COAT, Morph, RIG, bump, type Profile, type V} from './exoMorph';
import type {LivingPools} from './ExoLife';
import {caps, landmarkTuning, landmarksNear, pillars, stones, type Landmark, type LandmarkKind} from './exoLandmarks';
import type {ExoChart} from './ExoGround';
import type {ExoWorld} from './exoBestiary';
import type {ExoSurface} from './exoSurface';
import type {Visibility} from './Visibility';

type Hues = {rock: string; live: string; glow: string};
const mix = (a: string, b: string, k: number) => new T.Color(a).lerp(new T.Color(b), k);
/** Weathering of a rock face: beds that stand out, gullies, a rough outline. */
const ridge = (x: number) => 1 - 2 * Math.abs(Math.sin(x)), ledge = (x: number) => Math.tanh(3 * Math.sin(x));
const worn = (seed: number, k = 1) => (t: number, a: number) => 1 + k * (.15 * ridge(a * 1.5 + t * 6 + seed) + .1 * ridge(a * 2.5 - t * 13 + seed * 2) + .05 * ridge(a * 5.5 + t * 29 + seed) + .055 * ledge(t * 46 + seed + .7 * Math.sin(a)));

/** Six to forty metres tall once scaled; sculpted a few units high, like every other body. */
export function landmarkBody(kind: LandmarkKind, form: number, {rock, live, glow}: Hues, detail: number) {
  const m = new Morph(detail), stone = (seed: number, moss = .3) => (t: number, a: number) => mix(rock, live, moss * Math.max(0, Math.cos(a)) * (.5 + .5 * Math.sin(t * 17 + seed))).multiplyScalar(.82 + .22 * Math.sin(t * 31 + seed));
  const bone = new T.Color('#cfc3a6');
  /** Empty sockets, sunk into the side of the skull. */
  const orbit = (t: number, a: number) => { const b = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return 1 - Math.min(1, Math.max(0, (Math.hypot((t - .4) * 2.6, b - 1.15) - .2) / .14)); };
  const column = (path: V[], rows: Profile, seed: number, moss?: number) => m.tube(path, rows, {sides: 26, steps: 46, up: [0, 0, 1], paint: stone(seed, moss), coat: COAT.shell, shape: worn(seed), hollow: (t, a) => .7 + .9 * (worn(seed)(t, a) - 1) + .1 * Math.sin(t * 40 + a)});
  switch (kind) {
    case 'arche': {
      const tall = 3.1 + .35 * form;
      column([[-2.2, -1.1, .1], [-2, 1.2, 0], [-1.3, tall * .82, .1], [.1, tall, 0], [1.5, tall * .8, -.1], [2.2, 1.2, 0], [2.35, -1.1, .1]], [[0, 1.1, 1], [.18, .82, .74], [.36, .66, .56], [.52, .42, .5], [.68, .62, .54], [.84, .8, .76], [1, 1.15, 1]], form * 3 + 1);
      if (form === 2) column([[.1, -1, .1], [-.05, 1.2, .15], [.05, tall * .9, 0]], [[0, .8], [.4, .42], [.75, .36], [1, .5]], 9);
      // What fell from the vault lies under it.
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = .5 + .28 * i, s = .14 + .2 * ((i * .618) % 1); m.ball([Math.sin(a) * d, s * .3, Math.cos(a) * d * .8 + .4], [s * 1.3, s, s * 1.1], {sides: 11, steps: 8, paint: stone(i), coat: COAT.shell, shape: d => 1 + .2 * ridge(d.x * 2.4 + i) * Math.cos(d.y * 3) + .12 * ridge(d.z * 3 + d.y * 2 + i)}); }
      break;
    }
    case 'ossements': {
      m.tube([[0, .2, 3.6], [0, .34, 2.4], [0, .42, 0], [0, .5, -1.6], [0, .62, -2.4]], [[0, .05], [.3, .16], [.6, .24], [1, .2]], {sides: 9, steps: 44, paint: bone, coat: COAT.horn, shape: t => 1 + .28 * Math.max(0, Math.sin(t * 100))});
      for (let i = 0; i < 9; i++) {
        const z = -1.7 + .46 * i, k = (.72 + .34 * bump(i, 3, 3)) * (1 + .1 * form), broken = (i * 7 + form * 3) % 9;
        m.spike([0, .5, z], [0, .5 + .62 * k, z + .22], .1, {paint: bone});
        for (const s of [-1, 1]) {
          const path: V[] = [[s * .16, .46, z], [s * 1.25 * k, .75 * k, z - .04], [s * 1.62 * k, 1.75 * k, z + .1], [s * 1.12 * k, 2.72 * k, z + .22], [s * .34 * k, 3.02 * k, z + .3]];
          m.tube(broken === (s > 0 ? 1 : 4) ? path.slice(0, 3) : path, [[0, .15, .12], [.3, .12, .1], [.75, .085, .07], [1, .03]], {sides: 7, steps: 16, paint: (t: number) => bone.clone().multiplyScalar(1 - .28 * t), coat: COAT.horn, hollow: t => .7 + .3 * t});
        }
      }
      m.ball([0, .62, -3.1], [.56, .5, .92], {sides: 34, steps: 22, paint: (t: number, a: number) => bone.clone().multiplyScalar(1 - .86 * orbit(t, a)), coat: COAT.horn, shape: d => 1 - .2 * orbit(Math.acos(d.y) / Math.PI, Math.atan2(d.x, -d.z)) - .3 * bump(d.z, -.45, .3) * Math.abs(d.x) + .14 * bump(d.z, -1, .3) * (d.y < 0 ? 1 : 0)});
      for (const s of [-1, 1]) {
        m.spike([s * .3, .3, -3.7], [s * .22, -.12, -4.05], .09, {paint: bone, bend: [0, 0, -.12]});
        m.spike([s * .4, .95, -2.9], [s * (.9 + .2 * form), 1.5, -2.2], .14, {paint: bone, bend: [s * .16, .1, .1]});
      }
      for (let i = 0; i < 12; i++) { const a = i * 2.4; m.ball([Math.sin(a) * 1.4, .04, Math.cos(a) * 2.4], [.3, .12, .26], {sides: 7, steps: 4, paint: mix(rock, live, .5), coat: COAT.foliage}); }
      break;
    }
    case 'geant': {
      const tall = 5 + .5 * form, wood = mix('#54422f', rock, .25), leaf = mix(live, '#2f4a24', .35);
      m.tube([[0, -.6, 0], [.05, .9, .04], [-.06, tall * .55, -.05], [.08, tall * .86, 0]], [[0, 1.05], [.14, .66], [.34, .42], [.75, .32], [1, .16]], {sides: 22, steps: 22, up: [0, 0, 1], paint: wood, coat: COAT.bark, hollow: (t, a) => .7 + .3 * Math.cos(a * 7) ** 2,
        shape: (t, a) => 1 + (.42 * Math.max(0, 1 - t * 4.5) + .06) * Math.cos(a * 7 + form) + .05 * Math.sin(a * 3 + t * 12)});
      for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * Math.PI + form, s = Math.sin(a), c = Math.cos(a); m.tube([[s * .4, .8, c * .4], [s * .95, .2, c * .95], [s * 1.7, -.12, c * 1.7]], [[0, .1, .24], [.5, .1, .17], [1, .04]], {sides: 7, steps: 8, paint: wood, coat: COAT.bark}); }
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4 + form, y = tall * (.58 + .036 * i), d = (2 - .125 * i) * (.8 + .3 * ((i * .618) % 1)), q: V = [Math.sin(a) * d, y + .55, Math.cos(a) * d];
        m.tube([[0, y - .5, 0], [q[0] * .5, y + .05, q[2] * .5], q], [[0, .15], [.6, .08], [1, .03]], {sides: 6, steps: 7, paint: wood, coat: COAT.bark});
        for (let j = 0; j < 4; j++) {
          const b = j * 1.9 + i, s = (.8 - .08 * j) * (1 - .022 * i), at: V = [q[0] + Math.sin(b) * .42 * (j ? 1 : 0), q[1] + .12 * j, q[2] + Math.cos(b) * .42 * (j ? 1 : 0)];
          m.ball(at, [s, s * .52, s], {sides: 17, steps: 10, paint: leaf.clone().multiplyScalar(.86 + .28 * ((i * .37 + j * .21) % 1)), coat: COAT.foliage, soft: .62, shape: v => 1 + .24 * Math.sin(v.x * 7 + i) * Math.cos(v.z * 6 + j) + .16 * Math.sin(v.y * 9 + v.x * 11 + j) * Math.sin(v.z * 12 + i), hollow: t => 1 - .55 * t, rig: {kind: RIG.sway, phase: i + j, power: .05, weight: () => 1}});
        }
        if (i % 2) m.tube([[q[0] * .86, q[1] - .1, q[2] * .86], [q[0] * .9, q[1] - 1, q[2] * .9], [q[0] * .86, q[1] - 2.1 - .1 * i, q[2] * .86]], [[0, .018], [1, .008]], {sides: 4, steps: 9, paint: leaf, coat: COAT.bark, rig: {kind: RIG.sway, phase: i, power: .3}});
      }
      break;
    }
    case 'orgues':
      // Basalt cools in prisms: straight edges, one level per column.
      for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
        const x = .33 * (q + r / 2), z = .286 * r, d = Math.hypot(x, z); if (d > 1.32) continue;
        const i = q * 9 + r + 40, h = Math.max(.25, (3.4 + .4 * form) * (1 - (d / 1.6) ** 2) + .55 * (((i * .618) % 1) - .5) - .5 * x), lean = .05 * form;
        m.tube([[x, -.8, z], [x + lean * h, h, z]], [[0, .19], [.985, .185], [1, .16]], {sides: 6, steps: 5, up: [0, 0, 1], paint: (t: number) => mix(rock, live, .2 * t).multiplyScalar(.72 + .3 * ((i * .377) % 1)), coat: COAT.shell, hollow: t => .5 + .5 * t});
        m.ball([x + lean * h, h - .02, z], [.17, .05, .17], {sides: 6, steps: 4, paint: mix(rock, '#a39a90', .25), coat: COAT.shell});
      }
      break;
    case 'eclats':
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + form, d = i ? .28 + .12 * i : 0, h = (i ? 2.7 - .22 * i : 4) * (1 + .1 * form), out = .16 + .1 * (i ? 1 : 0), x = Math.sin(a) * d, z = Math.cos(a) * d, r = i ? .3 - .016 * i : .42;
        m.tube([[x, -.5, z], [x + Math.sin(a) * h * out, h, z + Math.cos(a) * h * out]], [[0, r * .85], [.3, r], [.74, r * .8], [1, .012]], {sides: 6, steps: 9, up: [0, 0, 1], paint: (t: number) => mix(live, glow, .5 * t).multiplyScalar(.7 + .5 * t), coat: COAT.shell, glow: (t, b) => .05 + .16 * t * Math.max(0, Math.cos(b * 3)), hollow: t => .55 + .45 * t});
      }
      for (let i = 0; i < 8; i++) { const a = i * 2.4 + 1; m.ball([Math.sin(a) * 1.3, .02, Math.cos(a) * 1.3], [.34, .24, .3], {sides: 8, steps: 5, paint: stone(i, .1), coat: COAT.shell, shape: v => 1 + .14 * Math.sin(v.x * 6 + i)}); }
      break;
    case 'chapeaux':
      caps(form).forEach(([x, z, h], i) => {
        const w = h * .44, r = .1 + .075 * h, tip: V = [x + .05 * h, h * .9, z - .04 * h], under = mix(glow, '#efe0d0', .45);
        m.tube([[x, -.5, z], [x - .04 * h, h * .4, z + .03 * h], tip], [[0, r * 1.5], [.2, r], [.8, r * .72], [1, r * 1.1]], {sides: 16, steps: 18, paint: (t: number) => mix('#d8c9b4', rock, .35 * (1 - t)), coat: COAT.flesh, shape: (t, a) => 1 + .05 * Math.cos(a * 9 + t * 5)});
        m.ball([tip[0], h * .9, tip[2]], [w, w * .52, w], {sides: 30, steps: 18, coat: COAT.flesh, paint: (t, a) => t > .53 ? under : mix(live, rock, .2 + .3 * Math.max(0, Math.sin(a * 11 + 3 * Math.sin(t * 9)))).multiplyScalar(.7 + .5 * t), glow: (t, a) => t > .53 ? .28 * (.6 + .4 * Math.cos(a * 40)) : .02, shape: v => (v.y < 0 ? 1 - .75 * Math.abs(v.y) : 1) + .05 * Math.sin(Math.atan2(v.x, v.z) * 5 + i) + .03 * Math.sin(Math.atan2(v.x, v.z) * 13), hollow: t => t > .53 ? .55 : 1 - .25 * t});
        // Threads hang from the rim and glow at their ends.
        for (let j = 0; j < 14; j++) { const a = j * 2.4 + i, d = w * (.9 - .05 * (j % 3)), l = h * (.14 + .2 * ((j * .618) % 1)), q: V = [tip[0] + Math.sin(a) * d, h * .88, tip[2] + Math.cos(a) * d]; m.tube([q, [q[0], q[1] - l * .5, q[2]], [q[0], q[1] - l, q[2]]], [[0, .012 * h], [.8, .006 * h], [1, .014 * h]], {sides: 5, steps: 6, paint: under, coat: COAT.flesh, glow: t => .2 + .7 * t, rig: {kind: RIG.sway, phase: j, power: .2}}); }
      });
      break;
    case 'stele':
      for (const {x, z, a, h, lean} of stones(form)) {
        const s = Math.sin(a), c = -Math.cos(a), top: V = [x - s * lean * h, h, z - c * lean * h];
        m.tube([[x, -.6, z], [(x + top[0]) / 2, h / 2, (z + top[2]) / 2], top], [[0, .36, .2], [.5, .33, .19], [.88, .27, .16], [1, .1, .08]], {sides: 14, steps: 20, up: [s, 0, c], paint: stone(a * 3, .4), coat: COAT.shell, shape: (t, b) => (1 / Math.max(.72, Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b))))) * (1 + .03 * Math.sin(t * 34 + b * 3))});
        // Signs cut on the inner face, still faintly lit.
        for (let j = 0; j < 4; j++) { const y = h * (.36 + .14 * j), k = y / h, p: V = [x - s * (lean * h * k + .205), y, z - c * (lean * h * k + .205)]; m.ball(p, [.03 + .05 * Math.abs(c) * (1 + j % 2), .05, .03 + .05 * Math.abs(s) * (1 + j % 2)], {sides: 6, steps: 4, paint: new T.Color(glow), coat: COAT.flesh, glow: .9}); }
      }
      m.ball([0, -.05, 0], [.95, .3, .95], {sides: 20, steps: 8, paint: stone(4, .5), coat: COAT.shell});
      break;
    case 'corail': {
      const branch = (from: V, dir: V, length: number, r: number, depth: number, seed: number): void => {
        const to: V = [from[0] + dir[0] * length, from[1] + dir[1] * length, from[2] + dir[2] * length];
        m.tube([from, [(from[0] + to[0]) / 2 + .08 * Math.sin(seed), (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + .08 * Math.cos(seed)], to], [[0, r], [.6, r * .8], [1, depth ? r * .72 : r * .9]], {sides: 10, steps: 9, paint: (t: number) => mix(live, glow, (3 - depth) * .16 + .14 * t), coat: COAT.flesh, glow: depth ? 0 : t => .3 * t, shape: (t, a) => 1 + .07 * Math.sin(t * 26 + a * 4)});
        if (!depth) { m.ball(to, [r * 1.15, r, r * 1.15], {sides: 8, steps: 5, paint: mix(live, glow, .7), coat: COAT.flesh, glow: .3}); return; }
        const n = depth > 2 ? 4 : 3;
        for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + seed * 1.7, k = .62 + .1 * Math.sin(seed + i), d: V = [dir[0] * .5 + Math.sin(a) * k, .8, dir[2] * .5 + Math.cos(a) * k], l = Math.hypot(...d); branch(to, [d[0] / l, d[1] / l, d[2] / l], length * .72, r * .64, depth - 1, seed + i * 2.1 + 1); }
      };
      branch([0, -.4, 0], [.06 * form, 1, .04], 1.7, .42, 3, form * 2 + 1);
      for (let i = 0; i < 7; i++) { const a = i * 2.4; const d = .9 + .13 * i; m.ball([Math.sin(a) * d, -.03, Math.cos(a) * d], [.5 - .03 * i, .13, .36 + .02 * i], {sides: 22, steps: 9, paint: mix(live, rock, .45 + .06 * i), coat: COAT.shell, shape: v => 1 + .12 * ridge(v.x * 9 + i) * Math.cos(v.z * 8) + .1 * Math.sin(Math.atan2(v.x, v.z) * 3 + i)}); }
      break;
    }
    case 'demoiselles':
      pillars(form).forEach(([x, z, h, r], i) => {
        column([[x, -.8, z], [x + .06, h * .45, z], [x - .05, h, z + .05]], [[0, r * 1.7], [.22, r * 1.15], [.5, r * .86], [.8, r * .6], [.9, r * .5], [1, r * .56]], i * 2 + form, .1);
        m.ball([x - .05, h + r * .42, z + .05], [r * 1.5, r * .62, r * 1.35], {sides: 14, steps: 9, paint: mix(rock, '#5a4334', .35), coat: COAT.shell, shape: v => 1 + .1 * Math.sin(v.x * 4 + i) * Math.cos(v.z * 5) + .05 * Math.sin(v.y * 14)});
      });
      break;
  }
  return m.done();
}

const o = new T.Object3D(), tint = new T.Color();
const reach = [.34, .8];
/** One batch per kind, form and distance: only what the eye can see is sent to the card. */
export class LandmarkView {
  private around: Landmark[] = [];
  private at?: {lat: number; lon: number; key: string};
  private places = new Map<string, T.Vector3>();
  private chart?: ExoChart;
  drawn = 0;
  constructor(private readonly pools: LivingPools) {}
  near(world: ExoWorld, e: ExoSurface, chart: ExoChart) {
    const key = world.system + '/' + world.body, old = this.at, {radius} = chart.terrain;
    if (!old || old.key !== key || Math.hypot(old.lat - e.lat, (old.lon - e.lon) * Math.cos(e.lat * Math.PI / 180)) * Math.PI / 180 * radius > 90) {
      this.around = landmarksNear(world, e, landmarkTuning.drawM, chart.terrain).map(n => n.site); this.at = {lat: e.lat, lon: e.lon, key};
      this.places.clear();
    }
    if (this.chart !== chart) { this.chart = chart; this.places.clear(); }
    return this.around;
  }
  update(world: ExoWorld, e: ExoSurface, biome: string, chart: ExoChart, visibility: Visibility, lean: boolean) {
    const look = landmarkTuning.biomes[biome as keyof typeof landmarkTuning.biomes];
    this.drawn = 0;
    if (!look) return;
    for (const l of this.near(world, e, chart)) {
      let p = this.places.get(l.id);
      if (!p) { p = chart.position(l); p.y += l.floor - chart.terrain.sample(l); this.places.set(l.id, p); }
      const far = p.distanceTo(visibility.camera.position), wide = 4 * l.size;
      if (far > landmarkTuning.drawM || !visibility.sphereVisible(p.x, p.y + 2.4 * l.size, p.z, wide)) continue;
      const lod = visibility.lod(l, far / (l.size * (lean ? 60 : 100)), reach);
      o.position.copy(p); o.rotation.set(0, -chart.yaw(l, l.heading), 0); o.scale.setScalar(l.size); o.updateMatrix();
      this.pools.thing('repere/' + l.kind + l.form, Math.min(2, lod), 14, detail => landmarkBody(l.kind, l.form, look, detail), o.matrix, tint.setScalar(.9 + .2 * l.seed), look.live, l.size * .8, l.seed);
      this.drawn++;
    }
  }
}
