import * as T from 'three';
import {Morph, COAT, RIG, bump, type Profile, type Rig, type V} from './exoMorph';
import {gene, type Plant} from './exoLineages';

const mixed = (a: string | T.Color, b: string | T.Color, k: number) => new T.Color(a).lerp(new T.Color(b), k);
const frac = (n: number) => n - Math.floor(n);
const golden = 2.399963;

/** A plant about one unit tall, rooted at 0: the ground decides how large each one grows. */
export function plantBody(l: Plant, detail = 1) {
  const m = new Morph(detail), g = (key: string, lo = 0, hi = 1) => lo + (hi - lo) * gene(l, key), int = (key: string, lo: number, hi: number) => Math.floor(g(key, lo, hi + .999));
  const pale = l.look === 0, night = l.look === 11, twist = l.look === 6 ? .16 : g('lean', .01, .06), bloomy = l.look === 7 || night;
  const leaf = mixed(l.hues[0], pale ? '#d8d8c0' : '#4a5a3a', pale ? .38 : .12), second = mixed(l.hues[1], l.hues[0], .3), bloom = new T.Color(l.hues[2]), bark = mixed(mixed('#6b5644', l.hues[1], .22), '#d8d0c0', pale ? .3 : g('bark', 0, .22)), flesh = mixed(leaf, second, .5);
  const phase = g('phase', 0, 6), many = (n: number, least = 3) => Math.max(least, Math.round(n * Math.min(1, .16 + .84 * detail)));
  const stem = (path: V[], rows: Profile, paint: T.Color | ((t: number) => T.Color) = bark, coat: number = COAT.bark, sides = 9, rig?: Rig) =>
    m.tube(path, rows, {sides, steps: 5 + path.length * 3, up: [0, 0, 1], paint, coat, rig, hollow: t => .7 + .3 * t});
  const flower = (at: V, r: number, rig?: Rig, petals = 6) => {
    if (detail < .3) return;
    for (let i = 0; i < petals; i++) { const a = i / petals * 6.283 + at[0] * 9; m.leaf(at, [Math.sin(a), .55, Math.cos(a)], [0, 1, 0], r * 1.7, r * .42, {paint: (t: number) => bloom.clone().lerp(leaf, .35 * (1 - t)), rows: 3, fall: .5, rig: rig && {...rig, weight: () => 1}, ao: .8, glow: night ? .35 : .04}); }
    m.ball([at[0], at[1] + r * .2, at[2]], [r * .28, r * .24, r * .28], {sides: 6, steps: 4, paint: second, coat: COAT.flesh, glow: night ? .8 : .1, rig: rig && {...rig, weight: () => 1}});
  };
  /** A volume of leaves: every blade leans outwards, all share the light of the whole. */
  const crown = (at: V, [w, h, d]: V, n: number, long: number, wide: number, rig?: Rig, tint = 0) => {
    const count = many(n, 9), k = Math.sqrt(n / count);
    for (let i = 0; i < count; i++) {
      const y = 1 - 1.75 * (i + .5) / count, r = Math.sqrt(1 - y * y), a = i * golden + tint, q = .62 + .4 * frac(i * .754877), out: V = [r * Math.sin(a), y, r * Math.cos(a)];
      const p: V = [at[0] + out[0] * w * q, at[1] + out[1] * h * q, at[2] + out[2] * d * q], c = mixed(leaf, second, .55 * frac(i * .5698 + tint)).multiplyScalar(.62 + .5 * (q - .62) / .4 + .1 * y);
      m.leaf(p, [out[0] + .5 * (frac(i * .31) - .5), out[1] * .6 - .1, out[2] + .5 * (frac(i * .47) - .5)], out, long * k * (.75 + .5 * frac(i * .618)), wide * k, {paint: c, coat: COAT.foliage, rows: 3, fall: .55, fold: .24, soft: [at, .85], ao: .74, rig: {kind: RIG.sway, phase: a, power: .16, ...rig, weight: t => .5 + .5 * t}});
      if (bloomy && i % 9 === 4) flower([at[0] + out[0] * w * 1.04, at[1] + out[1] * h * 1.04, at[2] + out[2] * d * 1.04], .024, {kind: RIG.sway, power: .16});
    }
  };
  const roots = (r: number, n: number, reach: number) => { for (let i = 0; i < many(n); i++) { const a = i / many(n) * 6.283 + phase; stem([[Math.sin(a) * r * .4, r * 2.2, Math.cos(a) * r * .4], [Math.sin(a) * r * 1.4, r * .7, Math.cos(a) * r * 1.4], [Math.sin(a + .3) * reach, -.02, Math.cos(a + .3) * reach]], [[0, r * .7], [.5, r * .42], [1, r * .1]], bark, COAT.bark, 6); } };
  const lean = (h: number, k = 1): V => [Math.sin(phase + h * 2.4) * twist * h * k, h, Math.cos(phase * 1.3 + h * 2.1) * twist * h * k];
  const thorns = (r: (t: number) => number, top: number, n: number) => { if (l.look === 8 && detail > .3) for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * golden, p = lean(t * top); m.spike([p[0] + Math.sin(a) * r(t) * .8, p[1], p[2] + Math.cos(a) * r(t) * .8], [p[0] + Math.sin(a) * (r(t) + .055), p[1] + .02, p[2] + Math.cos(a) * (r(t) + .055)], .008, {paint: new T.Color(0xcbbb93), sides: 4}); } };
  /** Long arched frond with its leaflets, from the head of a trunk. */
  const frond = (at: V, a: number, rise: number, long: number, wide: number, drop: number, leaflets: number, rig: Rig) => {
    const dir = new T.Vector3(Math.sin(a), rise, Math.cos(a)).normalize(), p = new T.Vector3(...at), path: V[] = [at], n = 5;
    for (let i = 0; i < n; i++) { dir.y -= drop / n; dir.normalize(); p.addScaledVector(dir, long / n); path.push(p.toArray() as V); }
    stem(path, [[0, .011], [1, .003]], second, COAT.bark, 5, rig);
    const line = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v))), count = many(leaflets, 4), k = leaflets / count, v = new T.Vector3(), q = new T.Vector3();
    for (let i = 1; i <= count; i++) for (const e of [-1, 1]) {
      const t = i / (count + .4); line.getPoint(t, v); line.getTangent(t, q);
      const side = new T.Vector3(q.z, 0, -q.x).normalize().multiplyScalar(e), size = wide * Math.sin(Math.PI * (.14 + .8 * t)) ** .7;
      m.leaf(v.toArray() as V, side.multiplyScalar(1).addScaledVector(q, .55).toArray() as V, [0, 1, 0], size, size * .16 * k + .006, {paint: mixed(leaf, second, .5 * frac(i * .618)), rows: 3, fall: .5 + drop * .2, fold: .2, rig: {...rig, weight: () => t}, ao: .66});
    }
  };

  switch (l.plan) {
    case 'canopee': {
      const r = g('trunk', .034, .06), top = g('top', .5, .66), n = int('boughs', 3, 6);
      stem([lean(-.02), lean(.12), lean(.32), lean(top)], [[0, r * 1.7], [.12, r * 1.05], [.7, r * .8], [1, r * .5]]); roots(r, 5, r * 4.4); thorns(() => r, top, 16);
      crown([lean(top)[0], top + .2, lean(top)[2]], [g('w', .25, .36), g('h', .16, .26), g('w', .25, .36)], 120, .1, .032);
      for (let i = 0; i < n; i++) {
        const a = i * golden + phase, h = top * (.62 + .34 * i / n), from = lean(h), to: V = [from[0] + Math.sin(a) * .27, h + .16, from[2] + Math.cos(a) * .27];
        stem([from, [from[0] + Math.sin(a) * .13, h + .05, from[2] + Math.cos(a) * .13], to], [[0, r * .55], [1, r * .2]], bark, COAT.bark, 6);
        crown([to[0], to[1] + .05, to[2]], [.17, .115, .17], 54, .085, .028, undefined, i);
      }
      if (g('vines') > .5 && detail > .3) for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.sin(a) * .22, z = Math.cos(a) * .22; stem([[x, top + .16, z], [x * 1.1, top - .1, z * 1.1], [x * 1.06, top - .3 - .1 * frac(i * .6), z * 1.06]], [[0, .006], [1, .003]], leaf, COAT.foliage, 4, {kind: RIG.sway, phase: a, power: .5}); }
      break;
    }
    case 'parasol': {
      const r = g('trunk', .024, .042), top = g('top', .72, .88), n = int('arms', 5, 9), flat = g('flat', .03, .075);
      stem([lean(-.02, 2), lean(.3, 2), lean(top * .7, 2), lean(top, 2)], [[0, r * 1.6], [.15, r], [1, r * .7]]); roots(r, 4, r * 5); thorns(() => r, top, 14);
      const at = lean(top, 2);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, w = g('w', .34, .5) * (.8 + .3 * frac(i * .618)); stem([at, [at[0] + Math.sin(a) * w * .45, top + .055, at[2] + Math.cos(a) * w * .45], [at[0] + Math.sin(a) * w * .8, top + .09, at[2] + Math.cos(a) * w * .8]], [[0, r * .6], [1, r * .16]], bark, COAT.bark, 5); crown([at[0] + Math.sin(a) * w * .68, top + .1, at[2] + Math.cos(a) * w * .68], [.17, flat, .17], 46, .07, .02, undefined, i); }
      crown([at[0], top + .12, at[2]], [.22, flat * 1.2, .22], 50, .07, .02);
      break;
    }
    case 'fougere': {
      const r = g('trunk', .026, .044), top = g('top', .42, .7), n = int('fronds', 9, 15), at = lean(top, 1.6);
      stem([lean(-.02, 1.6), lean(top * .5, 1.6), at], [[0, r * 1.7], [.2, r], [1, r * 1.15]]);
      for (let i = 0; i < many(20, 4); i++) { const a = i * golden, p = lean(top * (.12 + .85 * i / 20), 1.6); m.spike([p[0], p[1], p[2]], [p[0] + Math.sin(a) * r * 2.1, p[1] - .035, p[2] + Math.cos(a) * r * 2.1], r * .4, {paint: bark, coat: COAT.bark, sides: 4}); }
      for (let i = 0; i < n; i++) frond(at, i * golden, g('rise', .55, 1.3) * (1 - .45 * i / n), g('long', .42, .6), g('leaf', .09, .15), g('drop', 1.1, 2), 16, {kind: RIG.sway, phase: i, power: .5});
      for (let i = 0; i < 3; i++) { const a = i * 2.1; m.tube([at, [at[0] + Math.sin(a) * .03, top + .1, at[2] + Math.cos(a) * .03], [at[0] + Math.sin(a) * .07, top + .15, at[2] + Math.cos(a) * .07], [at[0] + Math.sin(a) * .06, top + .11, at[2] + Math.cos(a) * .06]], [[0, .011], [1, .006]], {sides: 6, steps: 9, paint: second}); }
      break;
    }
    case 'chapeau': {
      const n = int('caps', 1, 4), domed = g('domed', .3, 1.1), gill = mixed(second, '#f0e4d0', .4), cap = mixed(leaf, bloom, g('tint', .05, .34));
      for (let i = 0; i < n; i++) {
        const k = i ? .34 + .3 * frac(i * .618) : 1, a = i * golden + phase, x = i ? Math.sin(a) * .16 : 0, z = i ? Math.cos(a) * .16 : 0, h = g('tall', .62, .86) * k, w = g('wide', .24, .4) * (i ? k * 1.15 : 1), r = g('foot', .04, .075) * (.4 + .6 * k), bend = twist * (i ? 2 : 1.4), top: V = [x + Math.sin(a) * bend, h, z + Math.cos(a) * bend];
        stem([[x, -.02, z], [x + Math.sin(a) * bend * .2, h * .4, z + Math.cos(a) * bend * .2], top], [[0, r * 1.6], [.25, r], [.8, r * .8], [1, r * 1.1]], mixed('#d8cbb4', second, .25), COAT.skin, 12);
        m.turned([top[0], h, top[2]], [[r, -.01], [w * .5, -.005], [w * .92, -.045 * domed], [w, -.04 * domed], [w * 1.01, .0], [w * .88, .07 * domed + .01], [w * .6, .15 * domed + .015], [w * .28, .195 * domed + .02], [.003, .21 * domed + .02]], {sides: 28, paint: (t: number) => t < .38 ? gill : cap.clone().lerp(leaf, Math.max(0, t - .5)), coat: COAT.skin, hollow: t => t < .38 ? .55 : .85 + .15 * t, glow: t => (night ? .45 : .06) * bump(t, .22, .14), shape: (t, b) => 1 + .05 * Math.sin(b * 3 + i) * bump(t, .45, .3) + (t < .36 ? .02 * Math.cos(b * 44) : 0)});
        if (g('ring') > .4) m.turned([x + Math.sin(a) * bend * .55, h * .68, z + Math.cos(a) * bend * .55], [[r * .8, .03], [r * 1.7, 0], [r * 2.1, -.03], [r * 1.5, -.005], [r * .8, .02]], {sides: 16, paint: gill, coat: COAT.skin, shape: (t, b) => 1 + .08 * Math.sin(b * 7) * t});
        if (detail > .3) for (let j = 0; j < 14; j++) { const b = j * golden, q = .3 + .6 * frac(j * .618), y = h + .02 + .19 * domed * (1 - q ** 2.1); m.ball([top[0] + Math.sin(b) * w * q, y, top[2] + Math.cos(b) * w * q], [.02 * k + .006, .008, .02 * k + .006], {sides: 7, steps: 4, paint: gill, coat: COAT.skin, glow: night ? .4 : 0}); }
      }
      break;
    }
    case 'colonne': {
      const n = int('arms', 0, 5), ribs = int('ribs', 6, 13), r = g('r', .06, .11), needle = new T.Color(0xd9caa0);
      const column = (path: V[], w: number) => {
        m.tube(path, [[0, w * .72], [.12, w], [.8, w * .94], [.94, w * .6], [1, w * .1]], {sides: ribs * 4, steps: 16, up: [0, 0, 1], paint: (t, a) => mixed(leaf, second, .4 * (.5 + .5 * Math.cos(a * ribs)) * t), coat: COAT.skin, shape: (_, a) => 1 + .15 * Math.cos(a * ribs), hollow: (_, a) => .62 + .38 * (.5 + .5 * Math.cos(a * ribs))});
        const c = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v))), v = new T.Vector3();
        const needles = many(40); if (detail > .3) for (let i = 0; i < needles; i++) { const t = .08 + .88 * i / needles, a = Math.round(frac(i * .618) * ribs) / ribs * 6.283; c.getPoint(t, v); m.spike([v.x + Math.sin(a) * w, v.y, v.z + Math.cos(a) * w], [v.x + Math.sin(a) * (w + .042), v.y + .014, v.z + Math.cos(a) * (w + .042)], .0045, {paint: needle, sides: 3}); }
      };
      const top = g('top', .74, 1.02); column([[0, -.02, 0], lean(top * .5), lean(top)], r);
      for (let i = 0; i < n; i++) { const a = i * golden + phase, h = top * (.26 + .4 * frac(i * .618)), up = h + g('up', .18, .36), w = r * .62; column([[Math.sin(a) * r * .5, h, Math.cos(a) * r * .5], [Math.sin(a) * (r + .1), h + .02, Math.cos(a) * (r + .1)], [Math.sin(a) * (r + .13), up, Math.cos(a) * (r + .13)]], w); if (bloomy) flower([Math.sin(a) * (r + .13), up, Math.cos(a) * (r + .13)], .04); }
      flower(lean(top), bloomy ? .07 : .035, undefined, 8);
      break;
    }
    case 'echasses': {
      const n = int('stilts', 5, 9), knot = g('knot', .3, .46), top = g('top', .62, .74), r = g('trunk', .032, .05);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + phase, w = .15 + .1 * frac(i * .618); stem([[Math.sin(a) * .02, knot + .05, Math.cos(a) * .02], [Math.sin(a) * w * .85, knot * .78, Math.cos(a) * w * .85], [Math.sin(a) * w * 1.25, knot * .3, Math.cos(a) * w * 1.25], [Math.sin(a) * w * 1.32, -.03, Math.cos(a) * w * 1.32]], [[0, r * .8], [.4, r * .48], [1, r * .34]], bark, COAT.bark, 7); }
      stem([[0, knot - .02, 0], lean(top * .85), lean(top)], [[0, r * 1.25], [1, r * .7]]);
      crown([lean(top)[0], top + .15, lean(top)[2]], [.3, .15, .3], 130, .11, .024); crown([lean(top)[0] + .12, top + .25, lean(top)[2] - .06], [.17, .1, .17], 50, .1, .024, undefined, 2);
      if (detail > .3) for (let i = 0; i < 7; i++) { const a = i * golden; stem([[Math.sin(a) * .2, top + .1, Math.cos(a) * .2], [Math.sin(a) * .21, top - .14 - .1 * frac(i * .4), Math.cos(a) * .21]], [[0, .005], [.8, .005], [1, .012]], second, COAT.bark, 5, {kind: RIG.sway, phase: a, power: .35}); }
      break;
    }
    case 'etages': {
      const n = int('tiers', 4, 7), r = g('trunk', .028, .044), w = g('w', .26, .4), dish = g('dish', -.03, .05);
      stem([lean(-.02), lean(.5), lean(.98)], [[0, r * 1.6], [.15, r], [1, r * .3]]); roots(r, 4, r * 4); thorns(() => r, .9, 14);
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1), h = .3 + .66 * t, at = lean(h), s = w * (1 - .66 * t) * (.9 + .2 * frac(i * .618));
        m.turned(at, [[r * .7, -.018], [s * .5, -.026], [s * .96, -.012 + dish], [s, .002 + dish], [s * .94, .014 + dish], [s * .5, .012], [r * .5, .026]], {sides: 26, paint: (q: number) => q < .4 ? second : leaf.clone().lerp(second, .3 * Math.sin(q * 9)), coat: COAT.foliage, hollow: q => q < .4 ? .55 : .9, shape: (q, a) => 1 + .1 * bump(q, .5, .3) * Math.sin(a * 5 + i * 2) + .05 * bump(q, .5, .3) * Math.sin(a * 13), rig: {kind: RIG.sway, phase: i, power: .06, weight: q => bump(q, .5, .25)}});
        if (bloomy) for (let j = 0; j < 5; j++) { const a = j * 1.257 + i; flower([at[0] + Math.sin(a) * s * .8, h + .015 + dish, at[2] + Math.cos(a) * s * .8], .022); }
      }
      break;
    }
    case 'aiguille': {
      const tiers = int('tiers', 7, 11), r = .026, w = g('w', .2, .3), cold = mixed(leaf, '#dfeaf0', .16);
      stem([lean(-.02), lean(.5, .5), lean(1.02, .5)], [[0, r * 1.5], [1, r * .2]]);
      for (let i = 0; i < tiers; i++) { const t = i / tiers, h = .16 + .8 * t, k = many(int('spokes', 7, 11), 5), s = w * (1 - .86 * t) + .025; for (let j = 0; j < k; j++) { const a = j / k * 6.283 + i * .7, p = lean(h, .5), drop = g('drop', -.4, .28); m.tube([[p[0], h, p[2]], [p[0] + Math.sin(a) * s * .55, h + drop * s * .3 + .012, p[2] + Math.cos(a) * s * .55], [p[0] + Math.sin(a) * s, h + drop * s, p[2] + Math.cos(a) * s]], [[0, .011, .02], [.35, .017, .031], [1, .002]], {sides: 5, steps: 4, up: [0, 1, 0], paint: (q: number) => cold.clone().lerp(second, .5 * q), coat: g('glass') > .5 ? COAT.flesh : COAT.foliage, glow: night ? .16 : .02, rig: {kind: RIG.sway, phase: a, power: .06}}); } }
      break;
    }
    case 'eventail': {
      const n = int('fans', 2, 5), fine = n > 3 ? 4 : int('fine', 4, 5);
      for (let i = 0; i < n; i++) {
        const a = i * golden + phase, turn = new T.Vector3(Math.sin(a), 0, Math.cos(a)), face = new T.Vector3(turn.z, 0, -turn.x), s = (i ? .55 + .35 * frac(i * .618) : 1) * .62, base: V = [Math.sin(a * 1.7) * .1 * (i ? 1 : 0), 0, Math.cos(a * 1.7) * .1 * (i ? 1 : 0)];
        const grow = (at: T.Vector3, ang: number, long: number, r: number, level: number) => {
          const to = at.clone().addScaledVector(face, Math.sin(ang) * long).add(new T.Vector3(0, Math.cos(ang) * long, 0)).addScaledVector(turn, .02 * Math.sin(ang * 7 + level));
          m.tube([at.toArray() as V, to.toArray() as V], [[0, r], [1, r * .72]], {sides: 6, steps: 2, up: [0, 0, 1], paint: () => leaf.clone().lerp(bloom, .13 * level), coat: COAT.skin, hollow: () => .66 + .06 * level, glow: night ? .06 * level : 0, rig: {kind: RIG.sway, phase: a, power: .14, weight: () => Math.min(1, to.y)}});
          if (level >= (detail > .6 ? fine : 3)) { m.ball(to.toArray() as V, [r * 1.25, r * 1.5, r * 1.25], {sides: 5, steps: 4, paint: bloom, coat: COAT.flesh, glow: night ? .6 : .06, rig: {kind: RIG.sway, phase: a, power: .14, weight: () => Math.min(1, to.y)}}); return; }
          const open = g('open', .26, .46); grow(to, ang - open * (.8 + .4 * frac(level * .7 + ang)), long * .8, r * .76, level + 1); grow(to, ang + open * (.8 + .4 * frac(level * .3 - ang)), long * .78, r * .72, level + 1);
        };
        grow(new T.Vector3(...base), 0, s * .28, .03 * (s / .6), 0);
      }
      break;
    }
    case 'orgue': {
      const n = many(int('pipes', 8, 17), 5), mouth = mixed(second, '#140a10', .72);
      for (let i = 0; i < n; i++) {
        const a = i * golden, q = Math.sqrt(i / n) * .2, k = 1 - .62 * (q / .2) ** 1.4 * g('fall', .5, 1), h = (.5 + .4 * k) * (.8 + .3 * frac(i * .618)), r = .034 * (.75 + .6 * frac(i * .377)), x = Math.sin(a) * q, z = Math.cos(a) * q, dx = Math.sin(a) * q * .7, dz = Math.cos(a) * q * .7, flare = g('flare', 1, 1.6);
        m.tube([[x, -.02, z], [x + dx * .3, h * .5, z + dz * .3], [x + dx, h, z + dz]], [[0, r * .8], [.4, r], [.86, r * .92], [1, r * flare]], {sides: 11, steps: 11, up: [0, 0, 1], paint: (t: number) => leaf.clone().lerp(bloom, .4 * t ** 4), coat: COAT.skin, shape: t => 1 + .05 * Math.sin(t * 46), hollow: t => .5 + .5 * t});
        m.ball([x + dx, h + .002, z + dz], [r * flare * .84, .006, r * flare * .84], {sides: 11, steps: 4, paint: mouth, coat: COAT.flesh, glow: night ? .5 : .05});
        if (detail > .3 && g('cilia') > .45) for (let j = 0; j < 7; j++) { const b = j * .898; m.leaf([x + dx + Math.sin(b) * r * flare * .9, h, z + dz + Math.cos(b) * r * flare * .9], [Math.sin(b) * .8, 1, Math.cos(b) * .8], [0, 0, 1], .06, .007, {paint: bloom, rows: 3, fall: .7, rig: {kind: RIG.sway, phase: b, power: .25}, glow: night ? .4 : 0}); }
      }
      break;
    }
    case 'spirale': {
      const n = int('croziers', 3, 7);
      for (let i = 0; i < n; i++) {
        const a = i * golden + phase, k = i ? .5 + .4 * frac(i * .618) : 1, d: V = [Math.sin(a), 0, Math.cos(a)], h = .72 * k, turns = g('turns', 1.5, 2.6), R = g('coil', .1, .17) * k, path: V[] = [[d[0] * .02, -.02, d[2] * .02], [d[0] * .05, h * .4, d[2] * .05], [d[0] * .06, h * .78, d[2] * .06]];
        for (let j = 0; j <= 16; j++) { const t = j / 16, b = t * turns * 6.283, q = R * (1 - .82 * t); path.push([d[0] * (.06 + R - Math.cos(b) * q), h + Math.sin(b) * q + .04 * k, d[2] * (.06 + R - Math.cos(b) * q)]); }
        const rig: Rig = {kind: RIG.sway, phase: a, power: .34, weight: t => Math.min(1, t * 1.7)};
        m.tube(path, [[0, .03 * k], [.3, .024 * k], [.8, .014 * k], [1, .008 * k]], {sides: 9, steps: 46, up: [d[2], 0, -d[0]], paint: (t: number) => leaf.clone().lerp(bloom, .6 * Math.max(0, t - .5)), coat: COAT.skin, glow: t => night ? .4 * t ** 3 : 0, rig});
        if (detail > .3) for (let j = 0; j < 16; j++) { const t = .1 + .4 * j / 16, y = h * t * 1.9; if (y < h) for (const e of [-1, 1]) m.leaf([d[0] * .05, y, d[2] * .05], [d[2] * e + d[0] * .3, .35, -d[0] * e + d[2] * .3], [0, 1, 0], .1 * k * (1 - .4 * t), .014, {paint: second, rows: 3, fall: .8, rig: {...rig, weight: () => t * .8}}); }
      }
      break;
    }
    case 'lanterne': {
      const n = int('stems', 3, 6), pods = int('pods', 1, 4), lit = night ? 1.4 : .55;
      for (let i = 0; i < n; i++) {
        const a = i * golden + phase, k = .65 + .35 * frac(i * .618), h = .88 * k, d = g('spread', .1, .24), rig: Rig = {kind: RIG.sway, phase: a, power: .5}, tip: V = [Math.sin(a) * (d + .15), h * .86, Math.cos(a) * (d + .15)];
        m.tube([[Math.sin(a) * .02, -.02, Math.cos(a) * .02], [Math.sin(a) * d * .4, h * .6, Math.cos(a) * d * .4], [Math.sin(a) * d, h, Math.cos(a) * d], tip], [[0, .014], [.6, .009], [1, .004]], {sides: 7, steps: 16, up: [0, 0, 1], paint: flesh, coat: COAT.bark, rig});
        for (let j = 0; j < pods; j++) { const u = 1 - .13 * j, x = Math.sin(a) * (d + .15) * u, z = Math.cos(a) * (d + .15) * u, y = h * (.86 + .05 * j) - .05, R = g('pod', .03, .056) * (1 - .14 * j), hang: Rig = {...rig, weight: () => u}; m.tube([[x, y + .055, z], [x, y + R, z]], [[0, .003], [1, .003]], {sides: 4, steps: 2, up: [0, 0, 1], paint: flesh, rig: hang}); m.ball([x, y - R * .3, z], [R, R * 1.35, R], {sides: 12, steps: 9, paint: bloom, coat: COAT.flesh, glow: lit, rig: hang, shape: q => 1 + .06 * Math.cos(Math.atan2(q.x, q.z) * 6)}); for (let q = 0; q < 5; q++) { const b = q * 1.257; m.leaf([x, y + R, z], [Math.sin(b), -.35, Math.cos(b)], [0, 1, 0], R * 1.7, R * .5, {paint: leaf, rows: 3, fall: 1, rig: hang}); } }
      }
      for (let i = 0; i < many(9); i++) { const a = i * golden; m.leaf([0, 0, 0], [Math.sin(a), 1.1, Math.cos(a)], [0, 1, 0], .3 + .1 * frac(i * .7), .036, {paint: mixed(leaf, second, frac(i * .618)), rows: 5, fall: 1.4, rig: {kind: RIG.sway, phase: a, power: .2}}); }
      break;
    }
    case 'plume': {
      const n = many(int('plumes', 5, 11), 4), puff = mixed(bloom, '#efe6d2', .5);
      for (let i = 0; i < many(26, 7); i++) { const a = i * golden; m.leaf([Math.sin(a) * .03, 0, Math.cos(a) * .03], [Math.sin(a), 2.1, Math.cos(a)], [Math.sin(a), 0, Math.cos(a)], .5 + .2 * frac(i * .377), .012, {paint: mixed(leaf, second, frac(i * .618)), rows: 6, fall: 1.7, fold: .4, rig: {kind: RIG.sway, phase: a, power: .3}, ao: .4}); }
      for (let i = 0; i < n; i++) {
        const a = i * golden + 1, h = .78 + .24 * frac(i * .618), d = .09 + .09 * frac(i * .377), rig: Rig = {kind: RIG.sway, phase: a, power: .6};
        m.tube([[Math.sin(a) * .02, 0, Math.cos(a) * .02], [Math.sin(a) * d * .5, h * .55, Math.cos(a) * d * .5], [Math.sin(a) * d, h, Math.cos(a) * d]], [[0, .007], [1, .003]], {sides: 5, steps: 8, up: [0, 0, 1], paint: flesh, rig});
        const hairs = many(26, 6); for (let j = 0; j < hairs; j++) { const u = j / hairs, b = j * golden, y = h * (.68 + .34 * u), q = d * (.68 + .34 * u); m.leaf([Math.sin(a) * q, y, Math.cos(a) * q], [Math.sin(b), 1.1, Math.cos(b)], [0, 1, 0], g('fluff', .07, .13) * Math.sin(Math.PI * (.2 + .72 * u)), .008 * Math.sqrt(26 / hairs), {paint: puff, coat: COAT.foliage, rows: 2, fall: .8, rig: {...rig, weight: () => .68 + .34 * u}, glow: night ? .22 : .02, ao: .8}); }
      }
      break;
    }
    case 'arche': {
      const n = int('arches', 2, 4), r = g('r', .022, .04);
      for (let i = 0; i < n; i++) {
        const a = i * 1.9 + phase, k = i ? .55 + .3 * frac(i * .618) : 1, w = .42 * k, h = g('h', .62, .92) * k, d: V = [Math.sin(a), 0, Math.cos(a)], path: V[] = Array.from({length: 9}, (_, j) => { const t = j / 8, b = Math.PI * t; return [d[0] * -Math.cos(b) * w + .04 * Math.sin(t * 9 + i), Math.sin(b) * h - .03, d[2] * -Math.cos(b) * w + .04 * Math.cos(t * 8)] as V; });
        m.tube(path, [[0, r * 1.3 * k], [.5, r * .7 * k], [1, r * 1.1 * k]], {sides: 9, steps: 26, up: [d[2], 0, -d[0]], paint: bark, coat: COAT.bark, hollow: () => .86});
        const c = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v))), v = new T.Vector3(), count = many(34, 9);
        for (let j = 0; j < count; j++) { const t = .08 + .84 * j / count, b = j * golden; c.getPoint(t, v); m.leaf(v.toArray() as V, [Math.sin(b), .3, Math.cos(b)], [0, 1, 0], .11 * Math.sqrt(34 / count), .032 * Math.sqrt(34 / count), {paint: mixed(leaf, second, frac(j * .618)), rows: 3, fall: .9, rig: {kind: RIG.sway, phase: b, power: .14}, ao: .7}); if (j % 5 === 2) { m.tube([v.toArray() as V, [v.x, v.y - .1 - .14 * frac(j * .7), v.z]], [[0, .003], [1, .003]], {sides: 4, steps: 3, up: [0, 0, 1], paint: flesh, rig: {kind: RIG.sway, phase: b, power: .3}}); if (bloomy || j % 10 === 2) m.ball([v.x, v.y - .11 - .14 * frac(j * .7), v.z], [.018, .026, .018], {sides: 7, steps: 5, paint: bloom, coat: COAT.flesh, glow: night ? 1 : .12, rig: {kind: RIG.sway, phase: b, power: .3}}); } }
      }
      break;
    }
    case 'bulbe': {
      const w = g('w', .26, .38), h = g('h', .3, .56), ribs = int('ribs', 5, 14), n = int('leaves', 7, 15);
      m.ball([0, h * .42, 0], [w, h * .56, w], {sides: 30, steps: 18, paint: (t: number) => mixed(leaf, bark, .2 + .6 * t), coat: COAT.skin, shape: d => 1 + .055 * Math.cos(Math.atan2(d.x, d.z) * ribs) * (1 - d.y ** 4) + .1 * Math.max(0, d.y) ** 3, hollow: t => .96 - .4 * t});
      for (let i = 0; i < many(n, 5); i++) { const a = i * golden, k = .7 + .5 * frac(i * .618); m.leaf([Math.sin(a) * .03, h * .94, Math.cos(a) * .03], [Math.sin(a), g('rise', .8, 2.2), Math.cos(a)], [0, 1, 0], g('long', .3, .55) * k, g('blade', .024, .06), {paint: (t: number) => mixed(leaf, second, t), rows: 6, fall: 1.7, fold: .3, wave: .25, rig: {kind: RIG.sway, phase: a, power: .35}, ao: .5}); }
      flower([0, h * .98, 0], .07, undefined, 9); thorns(() => w * .9, h * .8, 24);
      break;
    }
    case 'rosette': {
      const n = many(int('leaves', 18, 38), 9), fat = g('fat', 0, 1), long = g('long', .34, .56), blade = g('blade', .05, .1);
      for (let i = 0; i < n; i++) {
        const t = i / n, a = i * golden, rise = 2.6 - 2.45 * t, s = long * (.45 + .62 * t);
        if (fat > .5) { const d = new T.Vector3(Math.sin(a), rise * .55, Math.cos(a)).normalize(), to: V = [d.x * s, d.y * s + .02, d.z * s]; m.tube([[0, .02, 0], [to[0] * .5, to[1] * .42, to[2] * .5], to], [[0, blade * .5, .02], [.55, blade * .9, .034], [.9, blade * .4, .02], [1, .003]], {sides: 9, steps: 8, paint: (q: number) => leaf.clone().lerp(bloom, .5 * q ** 5), coat: COAT.skin, hollow: q => .5 + .45 * q}); if (detail > .5) m.spike(to, [to[0] * 1.09, to[1] + .012, to[2] * 1.09], .006, {paint: new T.Color(0x5a3020), sides: 4}); }
        else m.leaf([0, .02, 0], [Math.sin(a), rise, Math.cos(a)], [0, 1, 0], s, blade, {paint: (q: number) => mixed(leaf, second, .25 + .5 * Math.abs(q - .4)), rows: 7, fall: .9 + t, fold: .4, wave: g('wave', 0, .5), rig: {kind: RIG.sway, phase: a, power: .12}, ao: .4});
      }
      if (bloomy) { const p: V = [.02, .8, .01]; stem([[0, .02, 0], [.01, .4, 0], p], [[0, .014], [1, .007]], flesh, COAT.bark, 6); for (let i = 0; i < 12; i++) { const b = i * golden, y = .5 + .3 * i / 12; flower([Math.sin(b) * .03, y, Math.cos(b) * .03], .03, undefined, 5); } }
      break;
    }
    case 'coussin': {
      const n = int('domes', 3, 7);
      for (let i = 0; i < n; i++) {
        const a = i * golden + phase, d = i ? .17 + .12 * frac(i * .618) : 0, w = i ? .12 + .09 * frac(i * .377) : .23, at: V = [Math.sin(a) * d, 0, Math.cos(a) * d];
        m.ball(at, [w, w * g('dome', .55, .95), w], {sides: 24, steps: 14, paint: (t: number) => mixed(leaf, second, .5 * frac(t * 7 + i * .4)), coat: COAT.foliage, shape: q => 1 + .05 * Math.sin(q.x * 21 + i) * Math.sin(q.z * 19) + .03 * Math.sin(q.x * 43) * Math.sin(q.y * 41), hollow: t => 1 - .55 * t});
        if (detail > .3) for (let j = 0; j < (detail > .6 ? 16 : 5); j++) { const b = j * golden, y = .25 + .72 * frac(j * .618), r = Math.sqrt(1 - y * y), dome = g('dome', .55, .95), p: V = [at[0] + Math.sin(b) * r * w * 1.02, y * w * dome, at[2] + Math.cos(b) * r * w * 1.02]; if (bloomy || j % 3 === 0) flower(p, .017, undefined, 5); else m.leaf(p, [Math.sin(b) * r, y + .5, Math.cos(b) * r], [0, 1, 0], .05, .012, {paint: second, rows: 2, fall: .3}); }
      }
      break;
    }
    case 'corolle': {
      const layers = int('layers', 2, 4), petals = int('petals', 5, 9), h = g('h', .1, .34), w = g('w', .34, .5);
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + .4; m.leaf([0, .01, 0], [Math.sin(a), .5, Math.cos(a)], [0, 1, 0], .5, .1, {paint: mixed(leaf, second, frac(i * .618)), rows: 6, fall: 1, fold: .25, wave: .2, rig: {kind: RIG.sway, phase: a, power: .1}, ao: .5}); }
      stem([[0, -.02, 0], [0, h, 0]], [[0, .05], [1, .035]], flesh, COAT.skin, 10);
      for (let k = 0; k < layers; k++) for (let i = 0; i < petals; i++) { const a = (i + k * .5) / petals * 6.283, s = w * (1 - .2 * k); m.leaf([Math.sin(a) * .02, h, Math.cos(a) * .02], [Math.sin(a), .35 + .55 * k, Math.cos(a)], [0, 1, 0], s, s * 2.5 / petals, {paint: (t: number) => bloom.clone().lerp(leaf, .55 * (1 - t) ** 2).lerp(second, .25 * bump(t, .5, .2)), rows: 7, fall: .8 - .2 * k, fold: .3, wave: .18, rig: {kind: RIG.sway, phase: a, power: .12}, ao: .6, glow: night ? .2 : .02}); }
      m.ball([0, h + .03, 0], [.06, .055, .06], {sides: 12, steps: 8, paint: second, coat: COAT.flesh, glow: night ? .8 : .12, shape: d => 1 + .1 * Math.sin(d.x * 20) * Math.sin(d.z * 20)});
      for (let i = 0; i < many(12, 4); i++) { const a = i * golden; m.tube([[0, h + .04, 0], [Math.sin(a) * .05, h + .13, Math.cos(a) * .05], [Math.sin(a) * .1, h + .15, Math.cos(a) * .1]], [[0, .003], [.85, .003], [1, .009]], {sides: 5, steps: 5, paint: (t: number) => t > .8 ? bloom : leaf, rig: {kind: RIG.sway, phase: a, power: .12}, glow: t => t > .8 ? .4 : 0}); }
      break;
    }
  }
  if (l.look === 3 && detail > .5) for (let i = 0; i < 26; i++) { const a = i * golden, r = .05 + .12 * frac(i * .618); m.leaf([Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * .6, 1.3, Math.cos(a) * .6], [0, 1, 0], .1, .005, {paint: second, rows: 2, fall: .8}); }
  return m.done();
}
