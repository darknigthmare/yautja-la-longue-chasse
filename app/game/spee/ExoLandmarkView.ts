import * as T from 'three';
import {COAT, Morph, RIG, back, bump, type Profile, type V} from './exoMorph';
import type {LivingPools} from './ExoLife';
import {hex, identityOf, blend} from './exoIdentity';
import {caps, landmarkTuning, landmarksNear, pillars, stones, thorns, type Landmark, type LandmarkKind} from './exoLandmarks';
import type {ExoChart} from './ExoGround';
import type {ExoWorld} from './exoBestiary';
import type {ExoSurface} from './exoSurface';
import type {Visibility} from './Visibility';
import type {StarNode} from './starCatalog';

/** The same solid, for what must be measured rather than seen. */
export const landmarkShape = (kind: LandmarkKind, form: number) => landmarkBody(kind, form, {rock: '#777777', live: '#777777', glow: '#777777'}, 1);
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
    case 'geode': {
      // A vault of rock, split on its front: outside a hill, inside a sky of crystal.
      const gate = .5 + .06 * form, rise = 1.18 + .1 * form, open = (y: number, a: number) => Math.abs(a) < gate * Math.sqrt(Math.max(0, 1 - (y / 1.35) ** 2));
      // Heaped blocks, each resting on its neighbours: no course of bricks, no seam.
      for (let i = 0; i < 118; i++) {
        const y = (i + .5) / 118, a = i * 2.39996 % (2 * Math.PI) - Math.PI, c = Math.sqrt(1 - y * y), h = y * 2.3 * rise; if (open(h, a)) continue;
        const k = .5 + .2 * ((i * .618) % 1), out = 2.32 + .16 * ((i * .377) % 1);
        m.ball([Math.sin(a) * c * out, h - .1, -Math.cos(a) * c * out], [k, k * (.8 + .3 * ((i * .27) % 1)), k], {sides: 11, steps: 7, coat: COAT.shell, paint: (t: number, b: number) => mix(rock, live, .16 + .22 * t + .1 * ridge(b * 3 + i)).multiplyScalar(.66 + .34 * t), shape: v => 1 + .2 * ridge(v.x * 2.3 + i) + .16 * ridge(v.y * 3.1 + v.z * 2.2 + i * 1.7), hollow: () => .8});
      }
      for (let i = 0; i < 74; i++) {
        const y = .06 + .88 * ((i * .618) % 1), a = i * 2.39996 % (2 * Math.PI) - Math.PI, e = y * Math.PI / 2; if (open(y * 2.3 * rise, a)) continue;
        const r = 1.98, x: V = [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r * rise - .1, -Math.cos(a) * Math.cos(e) * r], l = (.3 + .62 * ((i * .377) % 1) ** 2) * (i % 9 ? 1 : 1.7), d: V = [-x[0] / r + .3 * Math.sin(i), -x[1] / r * .8 + .24 * Math.cos(i * 1.7), -x[2] / r + .3 * Math.cos(i)], w = .05 + .075 * l;
        m.tube([x, [x[0] + d[0] * l * .74, x[1] + d[1] * l * .74, x[2] + d[2] * l * .74], [x[0] + d[0] * l, x[1] + d[1] * l, x[2] + d[2] * l]], [[0, w * .9], [.74, w], [1, .008]], {sides: 6, steps: 3, paint: (t: number) => mix(live, glow, .4 + .6 * t), coat: COAT.shell, glow: t => .22 + .5 * t, hollow: () => .95});
      }
      // Clusters stand on the floor against the wall; the middle stays free.
      for (let i = 0; i < 26; i++) { const a = .75 + i / 25 * (2 * Math.PI - 1.5), d = 1.72 - .3 * ((i * .618) % 1), h = .22 + .85 * ((i * .377) % 1) ** 1.6, x = Math.sin(a) * d, z = -Math.cos(a) * d; m.tube([[x, -.15, z], [x * (1 - .1 * h), h * .75, z * (1 - .1 * h)], [x * (1 - .14 * h), h, z * (1 - .14 * h)]], [[0, .07 + .05 * h], [.75, .07 + .06 * h], [1, .01]], {sides: 6, steps: 3, paint: (t: number) => mix(live, glow, .3 + .6 * t), coat: COAT.shell, glow: t => .14 + .42 * t}); }
      for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, d = .3 + .14 * i; m.ball([s * (1.15 + .1 * i % .4), .02, -2.2 - d * .4], [.26 - .012 * i, .2, .24], {sides: 9, steps: 6, paint: stone(i, .3), coat: COAT.shell, shape: v => 1 + .18 * ridge(v.x * 3 + i)}); }
      break;
    }
    case 'ilots': {
      // One wide isle, two satellites: each a turf plate over a hanging keel of rock.
      const isles: [number, number, number, number][] = [[0, 3.6 + .3 * form, 0, 1.35], [1.9, 2.7 + .4 * form, .8, .6], [-1.5, 4.7 - .3 * form, -1, .72]];
      isles.forEach(([x, y, z, r], i) => {
        m.tube([[x, y, z], [x + .06 * r, y - r * .5, z], [x - .1 * r, y - r * 1.15, z + .08 * r], [x, y - r * 1.75, z]], [[0, r * .98], [.12, r * .94], [.42, r * .56], [.72, r * .3], [1, .03]], {sides: 26, steps: 22, up: [0, 0, 1], paint: stone(i * 3 + form, .16), coat: COAT.shell, shape: (t, a) => 1 + .16 * ridge(a * 2 + i + t * 3) + .1 * ridge(a * 5 + t * 11), hollow: (t, a) => .42 + .4 * (1 - t) + .16 * ridge(a * 4)});
        m.ball([x, y + .02 * r, z], [r * 1.03, r * .17, r * 1.03], {sides: 26, steps: 9, paint: (t: number, a: number) => mix(live, rock, .12 + .2 * ridge(a * 3 + t * 5)), coat: COAT.foliage, shape: v => 1 + .1 * Math.sin(Math.atan2(v.x, v.z) * 3 + i) + .06 * Math.sin(Math.atan2(v.x, v.z) * 7)});
        for (let j = 0; j < (i ? 4 : 11); j++) {
          const a = j * 2.4 + i, d = r * .72 * Math.sqrt((j + .4) / (i ? 4 : 11)), h = r * (.34 + .3 * ((j * .618) % 1)), p: V = [x + Math.sin(a) * d, y + .1 * r, z + Math.cos(a) * d];
          m.tube([p, [p[0] + .03, p[1] + h * .6, p[2]]], [[0, .05 * r], [1, .025 * r]], {sides: 6, steps: 2, paint: mix('#54422f', rock, .2), coat: COAT.bark});
          for (let k = 0; k < 3; k++) m.ball([p[0] + .1 * r * Math.sin(k * 2.1 + j), p[1] + h * (.72 + .16 * k), p[2] + .1 * r * Math.cos(k * 2.1 + j)], [h * .42, h * .26, h * .42], {sides: 11, steps: 7, paint: mix(live, '#2f4a24', .2 + .1 * k), coat: COAT.foliage, soft: .6, shape: v => 1 + .2 * Math.sin(v.x * 7 + j) * Math.cos(v.z * 6 + k)});
        }
        // Roots and lianas hang under the rim.
        for (let j = 0; j < (i ? 7 : 16); j++) { const a = j * 2.4 + i * 2, d = r * (.6 + .3 * ((j * .618) % 1)), l = r * (.7 + 1.3 * ((j * .377) % 1)), q: V = [x + Math.sin(a) * d, y - .12 * r, z + Math.cos(a) * d]; m.tube([q, [q[0] * .98, q[1] - l * .5, q[2] * .98], [q[0], q[1] - l, q[2]]], [[0, .022 * r], [1, .007 * r]], {sides: 4, steps: 7, paint: j % 3 ? mix(live, rock, .3) : mix(live, glow, .5), coat: COAT.bark, glow: j % 3 ? 0 : t => .5 * t, rig: {kind: RIG.sway, phase: j, power: .22}}); }
      });
      // The scar they left on the ground.
      for (let i = 0; i < 7; i++) { const a = i * 2.4, d = i ? .5 + .16 * i : 0, s = i ? .12 + .05 * (i % 3) : .34; m.ball([Math.sin(a) * d, s * .3, Math.cos(a) * d], [s * 1.2, s, s], {sides: 10, steps: 7, paint: stone(i), coat: COAT.shell, shape: v => 1 + .2 * ridge(v.x * 2.4 + i) + .1 * ridge(v.z * 3 + v.y * 2)}); }
      break;
    }
    case 'tronc': {
      const wood = mix(rock, '#8a7a72', .3), ring = (t: number, a: number) => wood.clone().multiplyScalar(.7 + .24 * ridge(a * 7 + t * 3) + .12 * Math.sin(t * 60)), grain = (k: number) => (t: number, a: number) => 1 + k * (.13 * Math.cos(a * 8 + t * 5) + .07 * ridge(a * 13 + t * 4));
      if (form === 2) { m.tube([[-2.1, .34, .15], [-.4, .42, 0], [1.9, .3, .1]], [[0, .5], [.5, .44], [.96, .4], [1, .3]], {sides: 26, steps: 22, up: [0, 1, 0], paint: ring, coat: COAT.shell, shape: grain(1)}); for (const x of [-1, .1, 1.1]) m.tube([[x, .6, 0], [x + .3, 1.1, -.2 + .3 * x], [x + .7, 1.5, -.5 + .4 * x]], [[0, .16], [1, .05]], {sides: 9, steps: 8, paint: ring, coat: COAT.shell, shape: grain(.7)}); }
      else {
        const tall = 3.3 + 1.1 * form;
        m.tube([[0, -.6, 0], [.05, tall * .4, .05], [-.08, tall * .8, 0], [.02, tall, .05]], [[0, 1.02], [.14, .62], [.5, .44], [.93, .36], [1, .27]], {sides: 28, steps: 30, up: [0, 0, 1], paint: ring, coat: COAT.shell, shape: (t, a) => grain(1)(t, a) + (t > .9 ? .2 * ridge(a * 4) : 0) + .4 * Math.max(0, .2 - t) * 3 * Math.cos(a * 6), hollow: (t, a) => .66 + .3 * Math.cos(a * 8 + t * 5) ** 2});
        for (let i = 0; i < 6; i++) { const a = i * 2.4 + form, y = tall * (.42 + .085 * i), l = 1.35 - .12 * i, s = Math.sin(a), c = Math.cos(a); m.tube([[s * .2, y, c * .2], [s * l * .6, y + .3, c * l * .6], [s * l, y + .75, c * l], [s * l * 1.2, y + .85 + .2 * (i % 2), c * l * 1.2]], [[0, .19], [.6, .1], [1, .035]], {sides: 9, steps: 12, paint: ring, coat: COAT.shell, shape: grain(.7)}); if (i % 2) m.tube([[s * l * .62, y + .32, c * l * .62], [s * l * .7 + c * .4, y + .8, c * l * .7 - s * .4]], [[0, .07], [1, .02]], {sides: 7, steps: 6, paint: ring, coat: COAT.shell}); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + form, s = Math.sin(a), c = Math.cos(a); m.tube([[s * .4, .5, c * .4], [s, .1, c], [s * 1.6, -.16, c * 1.6]], [[0, .2], [.5, .15], [1, .04]], {sides: 9, steps: 8, paint: ring, coat: COAT.shell, shape: grain(.6)}); }
      }
      // What the bark became.
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1 + .13 * i; m.ball([Math.sin(a) * d, .02, Math.cos(a) * d], [.2, .1, .15], {sides: 8, steps: 5, paint: mix(wood.getStyle(), glow, i % 3 ? .1 : .4), coat: COAT.shell, shape: v => 1 + .2 * ridge(v.x * 4 + i)}); }
      break;
    }
    case 'coquille': {
      // A logarithmic spiral, half buried, its mouth open to the wind.
      const turns = 2.72 + .04 * form, path: V[] = [], n = 40, grow = (t: number) => .14 * Math.exp(.8 * t * turns), tilt = .16 + .1 * form;
      for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * 2 * Math.PI, r = grow(t); path.push([Math.cos(a) * r, 1.24 + Math.sin(a) * r, .12 * (1 - t) + tilt * Math.sin(a) * r]); }
      m.tube(path, Array.from({length: 9}, (_, i): [number, number, number] => { const t = i / 8, r = grow(t) * .5; return [t, r * .9, r]; }), {sides: 24, steps: 120, up: [0, 0, 1], coat: COAT.shell, paint: (t: number, a: number) => mix(live, '#efe6dc', .45 + .2 * Math.sin(t * 170) + .15 * Math.cos(a * 2)).multiplyScalar(.8 + .2 * Math.cos(a)), shape: t => 1 + .07 * Math.max(0, Math.sin(t * 170)) + .16 * Math.max(0, t - .96) / .04, hollow: (t, a) => .62 + .3 * back(a)});
      // The dark of the empty chamber.
      const end = path[n], last = path[n - 1], r = grow(1) * .5, step = [end[0] - last[0], end[1] - last[1], end[2] - last[2]].map(v => v * .16 / Math.hypot(end[0] - last[0], end[1] - last[1], end[2] - last[2]));
      m.tube([[end[0] - step[0], end[1] - step[1], end[2] - step[2]], [end[0] + step[0] * .5, end[1] + step[1] * .5, end[2] + step[2] * .5]], [[0, r * .84, r * .94], [1, r * .84, r * .94]], {sides: 22, steps: 2, up: [0, 0, 1], paint: mix(glow, '#0c0a10', .9), coat: COAT.flesh, hollow: () => .3});
      for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.3 + .1 * i; m.ball([Math.sin(a) * d, -.02, Math.cos(a) * d], [.26, .1, .2], {sides: 9, steps: 5, paint: mix(live, '#e8dcd0', .5), coat: COAT.shell}); }
      break;
    }
    case 'ronces':
      thorns(form).forEach(([x0, z0, x1, z1, h, r], j) => {
        const mid: V = [(x0 + x1) / 2 + .3 * Math.sin(j + form), h, (z0 + z1) / 2 + .3 * Math.cos(j)], path: V[] = [[x0, -.4, z0], [x0 * .92, h * .55, z0 * .9], mid, [x1 * .9, h * .5, x1 ? z1 * .92 : z1], [x1, -.4, z1]], line = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v)), false, 'centripetal');
        const bark = (t: number, a: number) => mix(live, rock, .3 + .22 * ridge(a * 3 + t * 9)).multiplyScalar(.66 + .3 * Math.cos(a) ** 2);
        m.tube(path, [[0, r * 1.6], [.18, r], [.5, r * .72], [.82, r], [1, r * 1.5]], {sides: 16, steps: 46, up: [0, 0, 1], paint: bark, coat: COAT.bark, shape: (t, a) => 1 + .12 * Math.cos(a * 5 + t * 34) + .05 * ridge(t * 40), hollow: (t, a) => .66 + .34 * Math.cos(a * 5 + t * 34) ** 2});
        for (let i = 0; i < 20; i++) { const t = .06 + .88 * i / 19, p = line.getPoint(t), a = i * 2.4, q = line.getTangent(t), d = new T.Vector3(Math.sin(a), Math.cos(a), Math.sin(a * 1.7)).cross(q).normalize(), l = r * (1.5 + 1.1 * ((i * .618) % 1)); m.spike([p.x + d.x * r * .6, p.y + d.y * r * .6, p.z + d.z * r * .6], [p.x + d.x * (r + l) + q.x * l * .4, p.y + d.y * (r + l) + q.y * l * .4, p.z + d.z * (r + l) + q.z * l * .4], r * .3, {paint: mix('#d8c49a', glow, .25), sides: 6}); }
        for (let i = 0; i < 7; i++) { const p = line.getPoint(.24 + .08 * i), a = i * 2.4; m.ball([p.x + Math.sin(a) * r, p.y + r * .6, p.z + Math.cos(a) * r], [r * .5, r * .42, r * .5], {sides: 9, steps: 6, paint: new T.Color(glow), coat: COAT.flesh, glow: .35, shape: v => 1 + .2 * Math.cos(Math.atan2(v.x, v.z) * 5)}); }
      });
      break;
    case 'lanternes': {
      // A weeping giant: threads of light fall from every bough, down to a hunter's height.
      const tall = 3.9 + .45 * form, wood = mix('#6a6070', rock, .3);
      m.tube([[0, -.6, 0], [.12, tall * .3, .06], [-.1, tall * .66, -.05], [.04, tall, 0]], [[0, .98], [.14, .52], [.5, .32], [1, .18]], {sides: 20, steps: 24, up: [0, 0, 1], paint: wood, coat: COAT.bark, glow: (t, a) => .3 * Math.max(0, Math.cos(a * 4 + t * 14)) ** 12, shape: (t, a) => 1 + (.34 * Math.max(0, 1 - t * 4.5) + .1) * Math.cos(a * 5 + form + t * 6)});
      for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + form, s = Math.sin(a), c = Math.cos(a); m.tube([[s * .4, .6, c * .4], [s * .95, .14, c * .95], [s * 1.7, -.12, c * 1.7]], [[0, .14, .2], [.5, .1, .13], [1, .03]], {sides: 7, steps: 8, paint: wood, coat: COAT.bark}); }
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + form, y = tall * (.66 + .034 * i), d = 2.15 - .11 * i, s = Math.sin(a), c = Math.cos(a), tip: V = [s * d, y - .1, c * d], line = new T.CatmullRomCurve3([new T.Vector3(0, y - .4, 0), new T.Vector3(s * d * .5, y + .42, c * d * .5), new T.Vector3(...tip)]);
        m.tube([[0, y - .4, 0], [s * d * .5, y + .42, c * d * .5], tip], [[0, .13], [.6, .06], [1, .02]], {sides: 6, steps: 9, paint: wood, coat: COAT.bark});
        for (let j = 0; j < 9; j++) {
          const p = line.getPoint(.3 + .085 * j), l = (y - .55) * (.35 + .5 * ((i * .377 + j * .618) % 1)), x = p.x + .12 * Math.sin(j * 2.4), z = p.z + .12 * Math.cos(j * 2.4), light = mix(glow, live, .25 * ((j * .37) % 1));
          m.tube([[x, p.y, z], [x + .02, p.y - l * .5, z], [x, p.y - l, z]], [[0, .012], [.9, .008], [1, .022]], {sides: 4, steps: 9, paint: light, coat: COAT.flesh, glow: t => .3 + .7 * t, rig: {kind: RIG.sway, phase: i + j * .4, power: .24}});
        }
        m.ball([s * d * .55, y + .4, c * d * .55], [.62, .2, .62], {sides: 13, steps: 8, paint: mix(live, glow, .18), coat: COAT.foliage, soft: .6, shape: v => 1 + .24 * Math.sin(v.x * 7 + i) * Math.cos(v.z * 6), rig: {kind: RIG.sway, phase: i, power: .05, weight: () => 1}});
      }
      break;
    }
    case 'anneau': {
      // Pierced by the wind, polished on its inner side.
      const path: V[] = Array.from({length: 17}, (_, i): V => { const a = -Math.PI / 2 + .16 + i / 16 * (2 * Math.PI - .32); return [Math.cos(a) * 1.75, 1.72 + Math.sin(a) * (1.85 + .16 * form), .12 * Math.sin(a * 2 + form)]; });
      m.tube(path, [[0, .5, .62], [.2, .4, .42], [.5, .26 + .05 * form, .3], [.8, .4, .46], [1, .52, .6]], {sides: 22, steps: 70, up: [0, 0, 1], paint: stone(form * 5 + 2, .2), coat: COAT.shell, shape: (t, a) => worn(form * 3 + 1, .8)(t * 2, a), hollow: (t, a) => .74 + .7 * (worn(form * 3 + 1)(t * 2, a) - 1)});
      m.ball([0, -.1, 0], [1.1, .42, .8], {sides: 20, steps: 10, paint: stone(3, .3), coat: COAT.shell, shape: v => 1 + .14 * ridge(v.x * 3) + .1 * ridge(v.z * 5 + v.y)});
      for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 1.3 + .12 * i; m.ball([Math.sin(a) * d, .03, Math.cos(a) * d], [.22, .13, .18], {sides: 9, steps: 5, paint: stone(i), coat: COAT.shell, shape: v => 1 + .2 * ridge(v.x * 3 + i)}); }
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
  /** Rock, growth and light take the colours of the world. */
  private dressed(body: StarNode): Hues {
    if (this.owner !== body.id) { const base = landmarkTuning.biomes[body.biome as keyof typeof landmarkTuning.biomes] ?? landmarkTuning.biomes.ruins, [soil, crest, , leaf, bloom] = identityOf(body).tones[1], own = (a: string, b: number, k: number) => hex(blend(parseInt(a.slice(1), 16), b, k)); this.owner = body.id; this.hues = {rock: own(base.rock, blend(soil, crest, .55), .72), live: own(base.live, leaf, .75), glow: own(base.glow, bloom, .85)}; }
    return this.hues!;
  }
  private owner = '';
  private hues?: Hues;
  update(world: ExoWorld, e: ExoSurface, body: StarNode, chart: ExoChart, visibility: Visibility, lean: boolean) {
    const look = this.dressed(body);
    this.drawn = 0;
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
