import * as T from 'three';
import {Morph, COAT, RIG, bump, type Rig, type V} from './exoMorph';
import {gene, type Snare} from './exoLineages';

const mixed = (a: string | T.Color, b: string | T.Color, k: number) => new T.Color(a).lerp(new T.Color(b), k);
const frac = (n: number) => n - Math.floor(n);
const golden = 2.399963;

/** A plant that hunts, in metres, rooted at 0, its front towards -z.
 * Its lobes, whips and stem answer `gait.w` (opening), `mood.x` (agitation) and `gait.z` (lunge). */
export function snareBody(l: Snare, detail = 1) {
  const m = new Morph(detail), g = (key: string, lo = 0, hi = 1) => lo + (hi - lo) * gene(l, key), int = (key: string, lo: number, hi: number) => Math.floor(g(key, lo, hi + .999)), many = (n: number, least = 3) => Math.max(least, Math.round(n * Math.min(1, .3 + .7 * detail)));
  const looks = [new T.Color('#a02a26'), new T.Color('#d8d2bc'), null, null, null, null, null, new T.Color('#c4802c'), new T.Color('#6a7f9c'), new T.Color('#77736d'), new T.Color('#22405a'), null, null];
  const skin = looks[l.look] ? mixed(l.hues[0], looks[l.look]!, .5) : mixed(l.hues[0], '#5a5a44', .12), second = new T.Color(l.hues[1]), lure = new T.Color(l.hues[2]), gum = mixed('#8c2f3c', l.hues[2], g('gum', .05, .3)), fang = new T.Color(l.look === 3 ? 0x1b1716 : 0xd9cba6), leaf = mixed(second, '#3f5230', .35), bark = mixed('#5a4636', l.hues[1], .25);
  const armoured = l.look === 2, coat = armoured ? COAT.shell : COAT.skin, wet = l.look === 12 ? .12 : 0;
  const skirt = (n: number, long: number, wide: number) => { for (let i = 0; i < many(n, 5); i++) { const a = i * golden; m.leaf([Math.sin(a) * .1, .02, Math.cos(a) * .1], [Math.sin(a), .55 + .5 * frac(i * .618), Math.cos(a)], [0, 1, 0], long * (.7 + .5 * frac(i * .377)), wide, {paint: (t: number) => mixed(leaf, second, .2 + .6 * t), rows: 7, fall: 1.5, fold: .35, wave: .22, rig: {kind: RIG.sway, phase: a, power: .22}, ao: .42}); } };
  const roots = (n: number, reach: number, r: number) => { for (let i = 0; i < many(n, 4); i++) { const a = i / many(n, 4) * 6.283 + .3, k = .75 + .5 * frac(i * .618); m.tube([[Math.sin(a) * .06, .12, Math.cos(a) * .06], [Math.sin(a) * reach * .4 * k, .13, Math.cos(a) * reach * .4 * k], [Math.sin(a + .3) * reach * .75 * k, .03, Math.cos(a + .3) * reach * .75 * k], [Math.sin(a + .15) * reach * k, -.06, Math.cos(a + .15) * reach * k]], [[0, r], [.5, r * .6], [1, r * .2]], {sides: 7, steps: 12, paint: bark, coat: COAT.bark}); } };
  /** Two or three jaws of flesh around one throat. */
  const maw = (at: V, size: number, lobes: number, turn = 0, tilt = 0) => {
    for (let i = 0; i < lobes; i++) {
      const phi = i / lobes * 6.283 + turn, o = new T.Vector3(Math.sin(phi), 0, -Math.cos(phi)), side = new T.Vector3(-o.z, 0, o.x), rig: Rig = {kind: RIG.lobe, at, phase: phi, power: .95, weight: () => 1}, wide = size * (lobes === 2 ? .82 : .62), long = size * 1.15, rows = Math.max(4, Math.round(12 * detail)), cols = Math.max(4, Math.round(10 * detail));
      // Cupped petal: a skin outside, gum inside, teeth along the rim.
      const put = (u: number, v: number, thick: number): V => { const w = wide * Math.sin(Math.PI * (.16 + .74 * u)) ** .75 * v, y = u * long, belly = size * (.34 * Math.sin(Math.PI * Math.min(1, u * .95)) * (1 - .55 * v * v)) - thick; return [at[0] + side.x * w + o.x * (belly + .05 * size), at[1] + y + tilt * u, at[2] + side.z * w + o.z * (belly + .05 * size)]; };
      for (let j = 0; j < cols; j++) { const v0 = j / cols * 2 - 1, v1 = (j + 1) / cols * 2 - 1, line = (thick: number) => Array.from({length: rows + 1}, (_, q) => { const a = put(q / rows, (v0 + v1) / 2, thick); return a; });
        // One rib of flesh per column gives the lobe its thickness and its folds.
        m.tube(line(0), [[0, wide / cols * .7, size * .045], [.5, wide / cols * 1.12, size * .05], [1, wide / cols * .34, size * .03]], {sides: 7, steps: rows, up: [o.x, 0, o.z], coat, paint: (t, a) => Math.cos(a) > .1 ? mixed(skin, second, .3 * t) : gum.clone().lerp(lure, .2 * t), hollow: (_, a) => Math.cos(a) > .1 ? .82 : .6, glow: (_, a) => Math.cos(a) > .1 ? 0 : .07 + wet, rig}); }
      const teeth = many(lobes === 2 ? 13 : 9, 5); for (let j = 0; j < teeth; j++) { const s = j / (teeth - 1) * 2 - 1, u = 1 - .72 * Math.abs(s) ** 1.6, v = Math.sign(s) * Math.min(1, Math.abs(s) * 1.7), p = put(u, v * .96, 0), k = size * g('teeth', .16, .32) * (.75 + .5 * frac(j * .618)); m.spike(p, [p[0] - o.x * k * .75, p[1] + k * .8 * u, p[2] - o.z * k * .75], size * .024, {paint: fang, bend: [o.x * k * .1, k * .12, o.z * k * .1], rig, sides: 5}); }
      if (detail > .4) for (let j = 0; j < 9; j++) { const p = put(.2 + .6 * frac(j * .618), 1.3 * (frac(j * .377) - .5), size * .05); m.ball(p, [size * .03, size * .035, size * .03], {sides: 6, steps: 4, paint: lure, coat: COAT.flesh, glow: .5, rig}); }
    }
    m.ball([at[0], at[1] + size * .02, at[2]], [size * .36, size * .2, size * .36], {sides: 14, steps: 8, paint: gum, coat: COAT.flesh, glow: .1, rig: {kind: RIG.lobe, at, power: 0, weight: () => 1}});
  };

  switch (l.plan) {
    case 'gueule': {
      const h = g('h', .5, .95), lobes = l.look === 6 ? 3 : int('lobes', 2, 3), size = g('size', .55, .78); skirt(11, .95, .15); roots(6, .8, .07);
      m.tube([[0, -.03, .1], [0, h * .5, .2], [0, h, 0]], [[0, .15], [.4, .1], [1, .19]], {sides: 13, steps: 12, up: [0, 0, 1], paint: skin, coat, shape: (t, a) => 1 + .05 * Math.cos(a * 7) + .03 * Math.sin(t * 40), rig: {kind: RIG.sway, power: 0}});
      maw([0, h, 0], size, lobes, lobes === 2 ? 0 : Math.PI, 0);
      break;
    }
    case 'fouet': {
      const n = int('whips', 6, 11), long = g('long', 1.7, 2.5), suckers = g('suckers') > .4; roots(7, .9, .08);
      m.ball([0, .22, 0], [.4, .36, .4], {sides: 22, steps: 14, paint: skin, coat, shape: d => 1 + .1 * Math.cos(Math.atan2(d.x, d.z) * n), hollow: t => 1 - .4 * t}); m.ball([0, .5, 0], [.17, .09, .17], {sides: 12, steps: 6, paint: gum, coat: COAT.flesh, glow: .3});
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283, k = .8 + .4 * frac(i * .618), d: V = [Math.sin(a), 0, Math.cos(a)], rig: Rig = {kind: RIG.sway, phase: a * 2, power: 1.5}, curl = .35 + .3 * frac(i * .377);
        const path: V[] = [[d[0] * .2, .3, d[2] * .2], [d[0] * .36, long * .34 * k, d[2] * .36], [d[0] * .5, long * .68 * k, d[2] * .5], [d[0] * (.72 + curl * .4), long * .9 * k, d[2] * (.72 + curl * .4)], [d[0] * (.98 + curl * .3), long * .78 * k, d[2] * (.98 + curl * .3)], [d[0] * (.94 + curl * .2), long * .62 * k, d[2] * (.94 + curl * .2)]];
        m.tube(path, [[0, .085], [.4, .05], [.85, .024], [1, .036]], {sides: 9, steps: 26, up: [d[0], 0, d[2]], paint: (t, q) => Math.cos(q) < -.2 ? gum.clone().lerp(skin, .4) : mixed(skin, second, t), coat, rig, glow: t => .12 * t ** 4});
        const c = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v))), v = new T.Vector3(); for (let j = 0; j < many(suckers ? 13 : 10, 4); j++) { const t = .25 + .72 * j / 13; c.getPoint(t, v); const at: V = v.toArray() as V, r = .05 * (1 - .6 * t), w: Rig = {...rig, weight: () => t}; if (suckers) m.ball([at[0] - d[0] * r, at[1], at[2] - d[2] * r], [r * .5, r * .7, r * .5], {sides: 6, steps: 4, paint: lure, coat: COAT.flesh, glow: .2, rig: w}); else m.spike(at, [at[0] + d[0] * .12, at[1] + .05, at[2] + d[2] * .12], .014, {paint: fang, rig: w, sides: 4}); }
      }
      break;
    }
    case 'canon': {
      const n = int('barrels', 1, 4), rings = int('rings', 4, 9); skirt(9, .75, .13); roots(5, .7, .07);
      for (let i = 0; i < n; i++) {
        const a = i * golden, k = i ? .45 + .25 * frac(i * .618) : 1, x = i ? Math.sin(a) * .42 : 0, z = i ? Math.cos(a) * .42 : .08, h = 1.15 * k, rig: Rig = {kind: RIG.sway, phase: a, power: .35};
        m.tube([[x, -.04, z], [x, h * .4, z + .06 * k], [x, h * .8, z], [x, h * 1.06, z - .2 * k]], [[0, .16 * k], [.3, .33 * k], [.55, .38 * k], [.82, .2 * k], [1, .27 * k]], {sides: 20, steps: 22, up: [0, 0, 1], paint: (t: number) => mixed(skin, second, .6 * bump(frac(t * rings), .5, .22)), coat, shape: (t, q) => 1 + .06 * Math.sin(t * rings * 6.28) + .04 * Math.cos(q * 6), hollow: t => .6 + .4 * t, rig});
        m.ball([x, h * 1.065, z - .21 * k], [.22 * k, .05 * k, .2 * k], {sides: 16, steps: 6, paint: mixed(gum, '#120508', .5), coat: COAT.flesh, glow: .22, rig: {...rig, weight: () => 1}});
        for (let j = 0; j < many(11, 5); j++) { const b = j / many(11, 5) * 6.283; m.leaf([x + Math.sin(b) * .25 * k, h * 1.06 + Math.cos(b) * .06 * k, z - .2 * k - Math.cos(b) * .22 * k], [Math.sin(b), .8, -Math.cos(b) - .4], [0, 1, 0], .22 * k, .05 * k, {paint: (t: number) => mixed(skin, lure, t), rows: 4, fall: .6, rig: {...rig, weight: () => 1}, glow: .08}); }
        if (detail > .4) for (let j = 0; j < 12; j++) { const b = j * golden, t = .25 + .4 * frac(j * .618), r = .37 * k; m.ball([x + Math.sin(b) * r, h * t, z + .05 * k + Math.cos(b) * r], [.05 * k, .06 * k, .05 * k], {sides: 7, steps: 5, paint: lure, coat: COAT.flesh, glow: .45, rig: {...rig, weight: () => t}}); }
      }
      break;
    }
    case 'marcheuse': {
      const n = int('legs', 5, 8), h = g('h', .72, 1.05);
      for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.283, x = Math.sin(a), z = -Math.cos(a), at: V = [x * .2, h, z * .2], rig: Rig = {kind: RIG.leg, at, phase: i * Math.PI + i * .5, power: .32}, k = .9 + .25 * frac(i * .618); m.tube([at, [x * .55 * k, h * 1.12, z * .55 * k], [x * .92 * k, h * .55, z * .92 * k], [x * 1.12 * k, -.02, z * 1.12 * k]], [[0, .11], [.35, .075], [.7, .05], [1, .018]], {sides: 9, steps: 18, paint: bark, coat: COAT.bark, rig}); for (let j = 0; j < 3; j++) m.tube([[x * .92 * k, h * .5, z * .92 * k], [x * (1.05 + .1 * j) * k, h * .22, (z * (1.05 + .1 * j) + .1 * (j - 1)) * k], [x * (1.15 + .13 * j) * k, 0, (z * (1.15 + .13 * j) + .18 * (j - 1)) * k]], [[0, .026], [1, .007]], {sides: 5, steps: 6, paint: bark, coat: COAT.bark, rig: {...rig, weight: t => .6 + .4 * t}}); }
      m.ball([0, h + .06, .02], [.36, .3, .38], {sides: 20, steps: 13, paint: (t: number) => mixed(skin, bark, .8 * t), coat, shape: d => 1 + .08 * Math.cos(Math.atan2(d.x, d.z) * 6), hollow: t => 1 - .45 * t});
      maw([0, h + .24, -.06], g('size', .4, .56), l.look === 6 ? 3 : 2, 0, 0);
      for (let i = 0; i < many(12, 5); i++) { const a = i * golden; m.leaf([Math.sin(a) * .28, h + .12, Math.cos(a) * .28], [Math.sin(a), .7, Math.cos(a)], [0, 1, 0], .4, .06, {paint: mixed(leaf, second, frac(i * .618)), rows: 5, fall: 1.4, rig: {kind: RIG.still}, ao: .5}); }
      break;
    }
    case 'etrangleuse': {
      const n = int('coils', 5, 8), reach = g('reach', 1.3, 1.9);
      m.ball([0, .12, 0], [.46, .34, .46], {sides: 24, steps: 14, paint: skin, coat, shape: d => 1 + .13 * Math.cos(Math.atan2(d.x, d.z) * n) * (1 - Math.max(0, d.y) ** 2), hollow: t => 1 - .4 * t}); maw([0, .34, 0], .36, 3, Math.PI);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283, path: V[] = [], turns = .55 + .35 * frac(i * .618); for (let j = 0; j <= 7; j++) { const t = j / 7, b = a + t * turns * 2.1, q = .3 + (reach - .3) * t; path.push([Math.sin(b) * q, .16 * Math.sin(t * 9 + i) ** 2 * (1 - t * .5) + .07, Math.cos(b) * q]); }
        path.push([path[7][0] * .96, .3, path[7][2] * .96], [path[7][0] * .86, .4, path[7][2] * .86], [path[7][0] * .82, .3, path[7][2] * .82]);
        m.tube(path, [[0, .1], [.5, .062], [.85, .03], [1, .014]], {sides: 9, steps: 34, paint: (t: number) => mixed(skin, second, .5 + .5 * Math.sin(t * 30)), coat: armoured ? COAT.shell : COAT.bark, rig: {kind: RIG.sway, phase: a, power: .35}});
        for (let j = 0; j < many(9, 4); j++) { const p = path[Math.min(8, j)], b = j * golden; if (j % 2) m.spike(p, [p[0] + Math.sin(b) * .07, p[1] + .14, p[2] + Math.cos(b) * .07], .018, {paint: fang, sides: 4, rig: {kind: RIG.sway, phase: a, power: .35, weight: () => j / 9}}); else m.leaf(p, [Math.sin(b), .9, Math.cos(b)], [0, 1, 0], .28, .055, {paint: leaf, rows: 4, fall: 1.1, rig: {kind: RIG.sway, phase: a, power: .35, weight: () => j / 9}}); }
      }
      break;
    }
    case 'urne': {
      const n = int('urns', 1, 3), fat = g('fat', .8, 1.2); skirt(8, .7, .12); roots(5, .7, .06);
      for (let i = 0; i < n; i++) {
        const a = i * golden + .5, k = i ? .5 + .2 * frac(i * .618) : 1, x = i ? Math.sin(a) * .5 : 0, z = i ? Math.cos(a) * .5 : 0, h = 1.3 * k, w = .3 * k * fat, ribs = int('ribs', 5, 9);
        const R: [number, number][] = [[.05, 0], [w * .7, .08 * h], [w * 1.12, .3 * h], [w, .55 * h], [w * .66, .8 * h], [w * .74, .92 * h], [w * 1.06, h], [w * 1.02, 1.03 * h], [w * .6, .93 * h], [w * .52, .72 * h], [.01, .6 * h]];
        m.turned([x, 0, z], R, {sides: 24, paint: (t, q) => t > .72 ? gum.clone().lerp(lure, .3) : mixed(skin, second, .55 * (.5 + .5 * Math.cos(q * ribs)) * t + .1), coat, glow: t => t > .8 ? .35 : .03, shape: (t, q) => 1 + (t < .7 ? .05 * Math.cos(q * ribs) : 0) + .12 * bump(t, .64, .1) * Math.max(0, Math.cos(q)) ** 2, hollow: t => t > .8 ? .6 : .6 + .4 * t, rig: {kind: RIG.lobe, at: [x, 0, z], power: 0, weight: t => Math.min(1, t * 1.6)}});
        m.leaf([x, h * .98, z + w * .85], [0, .85, -.62], [0, 1, .4], .62 * k, .27 * k, {paint: (t: number) => mixed(skin, lure, .2 + .5 * t), rows: 7, fall: .9, fold: -.35, wave: .1, coat: COAT.blade, rig: {kind: RIG.lobe, at: [x, h * .98, z + w * .85], phase: Math.PI, power: .6, weight: () => 1}, ao: .7});
        for (let j = 0; j < many(12, 6); j++) { const b = j / many(12, 6) * 6.283; m.spike([x + Math.sin(b) * w * 1.02, h * 1.01, z - Math.cos(b) * w * 1.02], [x + Math.sin(b) * w * .72, h * .88, z - Math.cos(b) * w * .72], .014 * k, {paint: fang, bend: [0, .03, 0], sides: 4, rig: {kind: RIG.lobe, at: [x, 0, z], power: 0, weight: () => 1}}); }
      }
      break;
    }
    case 'herisson': {
      const quills = many(int('quills', 60, 96), 22), r = g('r', .4, .58); roots(7, .85, .08); skirt(7, .62, .12);
      m.ball([0, r * .95, 0], [r, r * .98, r], {sides: 26, steps: 18, paint: (t: number) => mixed(skin, second, .5 * Math.sin(t * 20) ** 2), coat, shape: d => 1 + .05 * Math.cos(Math.atan2(d.x, d.z) * 11), hollow: t => .95 - .4 * t});
      for (let i = 0; i < quills; i++) { const y = 1 - 1.35 * (i + .5) / quills, q = Math.sqrt(1 - y * y), a = i * golden, k = g('long', .34, .62) * (.7 + .5 * frac(i * .618)), d: V = [q * Math.sin(a), y, q * Math.cos(a)]; m.spike([d[0] * r * .96, r * .95 + d[1] * r * .94, d[2] * r * .96], [d[0] * (r + k), r * .95 + d[1] * (r + k), d[2] * (r + k)], .017, {paint: (t: number) => t > .7 ? lure : fang, sides: 4, glow: i % 5 ? 0 : .1, rig: {kind: RIG.sway, phase: a, power: .12, weight: t => .3 + .7 * t}}); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; m.leaf([Math.sin(a) * .05, r * 1.9, Math.cos(a) * .05], [Math.sin(a), 1, Math.cos(a)], [0, 1, 0], .26, .07, {paint: lure, rows: 4, fall: .9, glow: .12}); }
      break;
    }
    case 'leurre': {
      const h = g('h', 1.5, 2.3), size = g('size', .5, .72), lamps = int('lamps', 1, 3); roots(6, .85, .08); skirt(9, .8, .15);
      maw([0, .12, 0], size, l.look === 6 ? 3 : int('lobes', 2, 3), 0);
      for (let i = 0; i < lamps; i++) {
        const e = i - (lamps - 1) / 2, k = 1 - .16 * i, rig: Rig = {kind: RIG.sway, phase: i * 2, power: .7}, tip: V = [e * .5, h * .78 * k, -.52 - .1 * i];
        m.tube([[e * .1, .1, .34], [e * .24, h * .62 * k, .46], [e * .4, h * k, .02], [e * .5, h * .95 * k, -.36], tip], [[0, .065], [.5, .036], [1, .012]], {sides: 9, steps: 24, up: [0, 0, 1], paint: (t: number) => mixed(skin, second, t), coat, rig});
        m.ball([tip[0], tip[1] - .11, tip[2]], [.105, .14, .105], {sides: 14, steps: 10, paint: lure, coat: COAT.flesh, glow: 1.7, rig: {...rig, weight: () => 1}, shape: d => 1 + .05 * Math.cos(Math.atan2(d.x, d.z) * 5)});
        for (let j = 0; j < 5; j++) { const b = j * 1.257; m.leaf([tip[0], tip[1] + .02, tip[2]], [Math.sin(b), -.2, Math.cos(b)], [0, 1, 0], .2, .05, {paint: skin, rows: 4, fall: 1.2, rig: {...rig, weight: () => 1}}); }
      }
      break;
    }
  }
  return m.done();
}
