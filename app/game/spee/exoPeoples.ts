import * as T from 'three';
import {Morph, COAT, RIG, back, bump, type Rig, type V} from './exoMorph';
import {gene, type People} from './exoLineages';

const mixed = (a: string, b: string, k: number) => new T.Color(a).lerp(new T.Color(b), k);
/** A standing adult of a settled people, about 1.9 m, facing -z. Dressed, and never prey. */
export function peopleBody(l: People, detail = 1) {
  const m = new Morph(detail), g = (key: string, lo: number, hi: number) => lo + (hi - lo) * gene(l, key), build = [.84, .94, 1.2][l.stature], tall = [1, 1.13, .9][l.stature];
  const skin = new T.Color(l.hues[0]).lerp(new T.Color(0xb8a48c), .18), cloth = mixed(l.hues[1], '#6b5138', .45), dark = cloth.clone().multiplyScalar(.55), bone = new T.Color(0xc4b18e), metal = mixed('#8d7a55', l.hues[2], .16), accent = new T.Color(l.hues[2]), black = new T.Color(0x120e0d);
  const hip = .98 * tall, chest = 1.42 * tall, neck = 1.6 * tall, head = 1.76 * tall, wide = .2 * build;
  const still: Rig | undefined = undefined, rigid = (r: Rig): Rig => ({...r, weight: () => 1});
  // Trunk: pelvis, waist, ribs, shoulders.
  m.tube([[0, hip - .1, .01], [0, hip + .12, 0], [0, chest - .12, -.015], [0, chest + .1, .01], [0, neck, .015]],
    [[0, wide * .5, .08], [.12, wide * .92, .125 * build], [.36, wide * .72, .1 * build], [.66, wide * 1.12, .14 * build], [.84, wide * .98, .115 * build], [1, .062, .066]],
    {sides: 18, steps: 20, up: [0, 0, 1], paint: skin, rig: still, shape: (t, a) => 1 + .05 * bump(t, .64, .1) * Math.max(0, -Math.cos(a)) * Math.abs(Math.cos(a * 2)), hollow: (t, a) => .74 + .22 * back(a) - .12 * bump(t, .36, .1)});
  // Legs.
  // A long garment hangs clear of the knees.
  const loose = l.garment === 0 || l.garment === 2 || l.garment === 5;
  // City dress covers the legs too: a fitted suit, or the plates of a guard.
  const fitted = l.garment > 5, sleeve = fitted ? dark.clone().lerp(cloth, l.garment === 7 ? .35 : .7) : skin;
  for (const e of [-1, 1]) {
    const at: V = [e * wide * .5, hip - .02, 0], rig: Rig = {kind: RIG.leg, at, phase: e > 0 ? Math.PI : 0, power: l.garment === 1 || l.garment === 4 ? .85 : l.garment === 3 ? .5 : fitted ? .8 : .3}, x = e * wide * .56, r = .082 * build;
    const path: V[] = l.digitigrade ? [at, [x, hip * .58, loose ? -.05 : -.15], [x, hip * .27, loose ? .09 : .13], [x, .07, -.02]] : [at, [x, hip * .52, -.025], [x, hip * .25, .025], [x, .06, .02]];
    m.tube(path, [[0, r * 1.1], [.2, r * 1.12], [.46, r * .72], [.58, r * .78], [.85, r * .46], [1, r * .56]], {sides: 11, steps: 15, up: [0, 0, -1], paint: sleeve, coat: fitted ? COAT.cloth : COAT.skin, hollow: t => .84 - .2 * t, rig});
    m.ball([x, .045, -.05], [r * .72, .045, r * 1.6], {sides: 9, steps: 6, paint: l.garment === 1 || l.garment === 3 || fitted ? dark : skin, coat: l.garment === 1 || l.garment === 3 || fitted ? COAT.cloth : COAT.skin, hollow: () => .66, rig: rigid(rig)});
    for (let i = -1; i < 2; i++) m.spike([x + i * .035, .04, -.13], [x + i * .055, .012, -.215], .02, {paint: bone, rig: rigid(rig), sides: 5});
    if (fitted) m.tube([[x * 1.02 + e * r * .8, hip * .9, 0], [x + e * r * .75, hip * .5, -.02], [x + e * r * .5, hip * .16, .02]], [[0, .008], [1, .006]], {sides: 4, steps: 8, paint: accent, coat: COAT.flesh, glow: 1.2, rig});
    else if (l.garment !== 4) for (let i = 0; i < 4; i++) m.tube([[x, hip * (.33 - .045 * i) - .012, .1 * (l.digitigrade ? 1 : .1) - .004 * i], [x, hip * (.33 - .045 * i) + .012, .1 * (l.digitigrade ? 1 : .1)]], [[0, r * .72], [1, r * .74]], {sides: 9, steps: 2, paint: i % 2 ? dark : cloth, coat: COAT.cloth, rig: {...rig, weight: () => .68}});
  }
  // Arms. A second pair sits lower, slighter.
  let hand: V = [0, 0, 0], grip: Rig = {kind: RIG.arm};
  for (let k = 0; k < l.arms / 2; k++) for (const e of [-1, 1]) {
    const y = chest + .06 - .2 * k, q = 1 - .16 * k, at: V = [e * wide * (1.02 - .1 * k), y, .01], rig: Rig = {kind: RIG.arm, at, phase: (e > 0 ? 0 : Math.PI) + k * .8, power: .7 - .3 * k}, r = .054 * build * q;
    const end: V = [e * (wide * 1.28 + .05), y - .6 * tall * q, -.14 - .12 * k];
    m.tube([at, [e * (wide * 1.24 + .03), y - .27 * tall * q, .045], end], [[0, r * 1.25], [.2, r * 1.2], [.46, r * .74], [.62, r * .86], [1, r * .48]], {sides: 10, steps: 12, up: [0, 0, -1], paint: sleeve, coat: fitted ? COAT.cloth : COAT.skin, hollow: t => .86 - .14 * t, rig});
    for (let i = 0; i < 4; i++) {
      const s = (i - 1.5) * .02, far: V = [end[0] + s * 1.5, end[1] - .1, end[2] - .035];
      m.tube([[end[0] + s * .7, end[1] + .015, end[2]], [end[0] + s * 1.5, end[1] - .055, end[2] - .02], far], [[0, .015], [.6, .012], [1, .006]], {sides: 5, steps: 3, paint: skin, rig: rigid(rig)});
    }
    if (!k && e > 0) { hand = end; grip = rigid(rig); }
    if (!k) for (const u of [.3, .74]) m.ball([e * (wide * (1.02 + .24 * u) + .035 * u), y - .6 * tall * u * q, .02 - .12 * u], [r * 1.12, .026, r * 1.12], {sides: 9, steps: 4, paint: u < .5 ? metal : dark, coat: COAT.shell, rig: {...rig, weight: () => u}});
  }
  garment(); face(); crest(); tool();
  return m.done();

  function garment() {
    const k = l.garment, sway: Rig = {kind: RIG.sway, phase: 1, power: .22}, hem = (from: number, to: number, w: number, flare: number, folds = 9, open = 0) =>
      m.tube([[0, from, .005], [0, (from + to) / 2, .01], [0, to, .015]], [[0, w, w * .7], [.3, w * (1.04 + flare * .3), w * (1.1 + flare * .3)], [1, w * (1.04 + flare), w * (1.24 + flare * .8)]], {
        sides: 26, steps: 12, up: [0, 0, 1], paint: (t, a) => t > .9 ? metal : open && Math.cos(a) < -.9 ? dark : cloth, coat: COAT.cloth, rig: {...sway, weight: t => t},
        shape: (t, a) => 1 + .075 * t * Math.cos(a * folds + 1.3), hollow: (t, a) => .62 + .38 * (.5 + .5 * Math.cos(a * folds + 1.3)) * t + .3 * (1 - t)});
    const shirt = (from: number, to: number, grow: number, color: T.Color, coat: number = COAT.cloth) => m.tube([[0, from, 0], [0, (from + to) / 2, -.012], [0, to, .008]],
      [[0, wide * .84 * grow, .118 * build * grow], [.5, wide * 1.1 * grow, .148 * build * grow], [.85, wide * 1.06 * grow, .13 * build * grow], [1, wide * .5, .085]], {sides: 20, steps: 10, up: [0, 0, 1], paint: color, coat, hollow: (_, a) => .72 + .28 * back(a)});
    const belt = (y: number, w = 1) => { m.tube([[0, y - .025, 0], [0, y + .025, 0]], [[0, wide * w, .135 * build * w], [1, wide * w, .135 * build * w]], {sides: 20, steps: 2, up: [0, 0, 1], paint: dark, coat: COAT.cloth}); m.ball([0, y, -.14 * build * w], [.04, .034, .018], {sides: 8, steps: 5, paint: metal, coat: COAT.shell}); };
    if (k === 0) { shirt(hip + .08, chest + .14, 1.06, cloth); hem(hip + .16, .3 * tall, wide * .98, .5); belt(hip + .15, 1.02); }
    if (k === 1) { for (const e of [-1, 1]) m.tube([[e * wide * .8, chest + .12, .04], [e * wide * .1, chest - .06, -.15 * build], [-e * wide * .75, hip + .12, -.06]], [[0, .034, .012], [1, .034, .012]], {sides: 6, steps: 9, up: [0, 0, -1], paint: dark, coat: COAT.cloth}); belt(hip + .1); hem(hip + .1, .66 * tall, wide * .95, .22, 6); m.ball([0, chest - .05, -.155 * build], [.05, .05, .018], {sides: 10, steps: 5, paint: metal, coat: COAT.shell, glow: .15}); }
    if (k === 2) {
      shirt(hip + .02, chest + .16, 1.14, cloth); hem(hip + .1, .14 * tall, wide * 1.12, .42, 7, 1);
      m.tube([[0, chest + .02, .06], [0, neck + .02, .1], [0, head + .02, .1], [0, head + .2, .03]], [[0, wide * 1.12, .16], [.35, .13, .13], [.7, .165, .15], [1, .02, .03]], {sides: 16, steps: 10, up: [0, 0, 1], paint: cloth, coat: COAT.cloth, shape: (t, a) => 1 - .62 * Math.max(0, -Math.cos(a)) ** 2 * bump(t, .72, .3), rig: undefined});
    }
    if (k === 3) { shirt(hip + .06, chest + .12, 1.05, dark); hem(hip + .12, .58 * tall, wide * .96, .3, 8); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .46 + (r % 2) * .2, w = wide * (1.12 - .05 * Math.abs(r - 1.5)), y = chest + .06 - r * .078; m.ball([Math.sin(a) * w, y, -Math.cos(a) * .145 * build], [.045, .052, .016], {sides: 7, steps: 4, paint: r % 2 ? metal : bone, coat: COAT.shell}); } belt(hip + .12); }
    if (k === 4) { belt(hip + .06); hem(hip + .06, .6 * tall, wide * .96, .16, 5); m.leaf([0, hip + .05, -.14 * build], [0, -1, -.05], [0, 0, -1], .56 * tall, .11, {paint: (t: number) => t > .85 ? metal : cloth, coat: COAT.cloth, fall: 0, fold: .05, wide: () => 1, rows: 6, both: true, rig: {...sway, power: .3}}); for (const e of [-1, 1]) m.tube([[e * wide * .75, chest + .13, .02], [e * wide * .5, chest - .1, -.15 * build], [e * wide * .55, hip + .08, -.11]], [[0, .028, .01], [1, .028, .01]], {sides: 6, steps: 8, up: [0, 0, -1], paint: dark, coat: COAT.cloth}); }
    if (k === 6) {
      shirt(hip - .04, chest + .14, 1.05, cloth); belt(hip + .1, 1);
      for (const e of [-1, 1]) m.tube([[e * wide * .3, chest + .13, -.05], [e * wide * .72, chest - .06, -.15 * build], [e * wide * .5, hip + .1, -.135 * build]], [[0, .008], [1, .008]], {sides: 4, steps: 9, paint: accent, coat: COAT.flesh, glow: 1.3});
      m.tube([[0, chest + .12, .03], [0, neck + .02, .02]], [[0, wide * .62, .12], [1, .085, .085]], {sides: 16, steps: 4, up: [0, 0, 1], paint: dark, coat: COAT.shell}); hem(hip + .1, .7 * tall, wide * .9, .3, 5, 1);
    }
    if (k === 7) {
      const plate = cloth.clone().lerp(new T.Color(0x9aa0a8), .5), rigHead: Rig = {kind: RIG.head, weight: () => 1};
      shirt(hip - .02, chest + .15, 1.16, dark, COAT.shell); belt(hip + .09, 1.1);
      m.ball([0, chest - .04, -.075], [wide * .98, .19, .13 * build], {sides: 16, steps: 10, paint: plate, coat: COAT.shell}); m.ball([0, chest - .03, .15], [wide * .7, .22, .1], {sides: 12, steps: 8, paint: dark, coat: COAT.shell});
      m.ball([0, chest - .02, -.075 - .13 * build], [.05, .012, .012], {sides: 8, steps: 4, paint: accent, coat: COAT.flesh, glow: 1.6});
      for (const e of [-1, 1]) { m.ball([e * wide * 1.12, chest + .1, .01], [.105 * build, .075, .115], {sides: 12, steps: 8, paint: plate, coat: COAT.shell}); m.ball([e * wide * .56, hip * .52, -.06], [.07, .085, .05], {sides: 9, steps: 6, paint: plate, coat: COAT.shell}); }
      // A closed helmet: one band of light instead of a face.
      m.ball([0, head + .035, -.012], [.142, .178, .158], {sides: 20, steps: 14, paint: plate, coat: COAT.shell, rig: rigHead, shape: d => 1 - .1 * Math.max(0, -d.y) + .07 * bump(d.y, .35, .2) * Math.max(0, -d.z)});
      m.tube([[-.115, head + .045, -.1], [0, head + .035, -.182], [.115, head + .045, -.1]], [[0, .014, .02], [.5, .016, .026], [1, .014, .02]], {sides: 6, steps: 9, up: [0, 1, 0], paint: accent, coat: COAT.flesh, glow: 1.7, rig: rigHead});
    }
    if (k === 5) { hem(chest + .06, .34 * tall, wide * 1.1, .36, 10); m.tube([[-wide * 1.0, chest + .02, .1], [-wide * .3, chest + .05, -.15 * build], [wide * .75, chest + .16, -.02], [wide * .6, chest + .02, .14]], [[0, .06, .03], [.5, .085, .035], [1, .05, .03]], {sides: 9, steps: 14, up: [0, 0, -1], paint: cloth.clone().lerp(accent, .2), coat: COAT.cloth, shape: (_, a) => 1 + .2 * Math.cos(a * 5)}); m.ball([wide * .72, chest + .15, -.06], [.045, .045, .03], {sides: 9, steps: 5, paint: metal, coat: COAT.shell}); }
  }
  function face() {
    m.nape = [neck - .02, .02];
    const rig: Rig = {kind: RIG.head, weight: () => 1}, k = l.head, y = head, s = g('skull', .92, 1.1) * (l.stature === 2 ? 1.06 : 1), at = (x: number, dy: number, z: number): V => [x * s, y + dy * s, -z * s];
    m.tube([[0, neck - .05, .02], [0, neck + .06, .005], [0, y - .04, -.005]], [[0, .072 * build], [1, .056]], {sides: 11, steps: 6, up: [0, 0, 1], paint: skin, rig: {...rig, weight: t => t}, hollow: () => .66});
    const skull = (w: number, h: number, d: number, dy = 0, z = 0, shape?: (d: T.Vector3) => number) => m.ball(at(0, .03 + dy, z), [w * s, h * s, d * s], {sides: 20, steps: 15, paint: skin, shape, rig, hollow: t => .96 - .26 * t});
    // Brow, sockets, cheeks: the same rule reads every face.
    const form = (brow: number, socket: number, jaw: number) => (d: T.Vector3) => 1 + brow * bump(d.y, .28, .16) * Math.max(0, -d.z) - socket * bump(d.y, .06, .15) * bump(Math.abs(d.x), .42, .2) * Math.max(0, -d.z) - jaw * Math.max(0, -d.y - .15) * (.6 + .4 * Math.abs(d.x));
    const ey = .035, er = .021; let ex = .052, ez = .098;
    if (k === 0) skull(.098, .152, .112, .03, 0, form(.08, .16, .3));
    if (k === 1) { skull(.09, .11, .115, .01, .01, form(.1, .16, .3)); m.tube([at(0, .05, .03), at(0, .13, -.09), at(0, .15, -.24)], [[0, .092 * s, .085 * s], [.5, .078 * s, .07 * s], [1, .012 * s]], {sides: 14, steps: 9, paint: skin, rig, shape: (_, a) => 1 + .08 * Math.cos(a * 5)}); }
    if (k === 2) { skull(.104, .118, .112, .02, 0, form(.12, .14, .2)); m.ball(at(0, -.025, .105), [.056 * s, .042 * s, .052 * s], {sides: 11, steps: 8, paint: skin, rig}); for (const e of [-1, 1]) m.ball(at(e * .022, -.008, .15), [.009, .007, .007], {sides: 5, steps: 4, paint: black, coat: COAT.flesh, rig}); }
    if (k === 3) { skull(.1, .125, .11, .02, 0, form(.1, .17, .34)); for (let i = 0; i < 7; i++) { const x = (i - 3) * .021; m.tube([at(x, -.045, .09), at(x * 1.3, -.12, .125), at(x * 1.1, -.2 - .03 * (i % 2), .095)], [[0, .012], [1, .004]], {sides: 6, steps: 7, paint: (t: number) => skin.clone().lerp(accent, .5 * t), rig}); } }
    if (k === 4) { skull(.1, .12, .11, 0, 0, form(.06, .16, .36)); for (const e of [-1, 1]) m.ball(at(e * .092, .06, -.02), [.052 * s, .072 * s, .075 * s], {sides: 11, steps: 8, paint: skin, rig}); }
    if (k === 5) { skull(.092, .12, .11, .02, 0, form(.08, .15, .22)); m.tube([at(0, .01, .085), at(0, -.005, .15), at(0, -.05, .185)], [[0, .046 * s, .044 * s], [.5, .03 * s, .032 * s], [1, .004]], {sides: 9, steps: 7, paint: bone, coat: COAT.horn, rig}); ex = .058; }
    if (k === 6) { skull(.088, .108, .108, .02, 0, form(.08, .16, .2)); m.tube([at(0, 0, .07), at(0, -.02, .14), at(0, -.045, .205)], [[0, .056 * s, .05 * s], [.6, .036 * s, .032 * s], [1, .014 * s]], {sides: 11, steps: 8, paint: skin, rig}); m.ball(at(0, -.036, .21), [.013, .01, .009], {sides: 6, steps: 4, paint: black, coat: COAT.flesh, rig}); for (const e of [-1, 1]) m.leaf(at(e * .072, .08, -.01), [e * .8, .8, -.1], [0, 0, -1], .17 * s, .04 * s, {paint: skin, coat: COAT.skin, rig, fall: .1, rows: 4, both: true}); }
    if (k === 7) { skull(.112, .128, .098, .015, 0, form(.04, .12, .24)); ex = .06; ez = .09; }
    for (let i = 0; i < (k === 7 ? 2 : 1); i++) for (const e of [-1, 1]) {
      const p = at(e * (ex - .018 * i), ey + .045 * i, ez + .004 * i), r = er * s * (1 - .25 * i);
      m.ball(p, [r * 1.2, r, r * .8], {sides: 9, steps: 7, paint: accent.clone().lerp(black, .35), coat: COAT.flesh, glow: .3, rig});
      m.ball([p[0], p[1], p[2] - r * .55], [r * .3, r * .66, r * .4], {sides: 6, steps: 5, paint: black, coat: COAT.flesh, rig});
      m.ball([p[0], p[1] + r * .72, p[2] + r * .1], [r * 1.45, r * .5, r * .95], {sides: 8, steps: 4, paint: skin, rig});
    }
    if (k < 5 && k !== 3) m.tube([at(-.034, -.066, .087), at(0, -.063, .102), at(.034, -.066, .087)], [[0, .003], [.5, .006], [1, .003]], {sides: 5, steps: 5, paint: black, rig});
  }
  function crest() {
    if (l.garment === 2 || l.garment === 7) return;
    const rig: Rig = {kind: RIG.head, weight: () => 1}, y = head, top = .15 + (l.head === 0 ? .03 : 0), blend = (t: number) => skin.clone().lerp(accent, .62 * t);
    if (l.crest === 0) for (let i = 0; i < 7; i++) { const a = (i / 6) * 2 - .55; m.spike([0, y + .03 + Math.cos(a) * top * .8, Math.sin(a) * .1], [0, y + .03 + Math.cos(a) * (top + .1), Math.sin(a) * .2 + .02], .026, {paint: blend(.4), coat: COAT.horn, rig}); }
    if (l.crest === 1) for (let i = 0; i < 18; i++) { const a = (i / 17 - .5) * 4.1, long = .3 + .16 * ((i * .618) % 1); m.tube([[Math.sin(a) * .088, y + .09 + .02 * Math.cos(a), Math.cos(a) * .07], [Math.sin(a) * .135, y - .02, .06 + Math.cos(a) * .09], [Math.sin(a) * .15, y - long, .08 + Math.cos(a) * .07]], [[0, .015], [.8, .012], [1, .005]], {sides: 6, steps: 7, paint: (t: number) => t > .82 ? metal : skin.clone().multiplyScalar(.55), rig}); }
    if (l.crest === 2) for (const e of [-1, 1]) { const a: V = [e * .06, y + .12, 0], b: V = [e * .22, y + .4, .06]; m.spike(a, b, .024, {paint: bone, bend: [e * .06, -.02, .03], rig}); for (let i = 0; i < 3; i++) { const u = .35 + .22 * i; m.spike([a[0] + (b[0] - a[0]) * u + e * .03, a[1] + (b[1] - a[1]) * u, .02], [a[0] + (b[0] - a[0]) * u + e * (.02 + .09 * (i % 2)), a[1] + (b[1] - a[1]) * u + .13, -.05 + .05 * i], .012, {paint: bone, rig}); } }
    if (l.crest === 3) for (let i = 0; i < 3; i++) for (const e of i ? [-1, 1] : [0]) m.leaf([e * .08, y + (e ? .04 : .13), .02], [e, e ? .35 : .6, .8], [e ? 0 : 1, e ? .3 : 0, e ? -1 : 0], .22 + .05 * i, .06, {paint: blend, coat: COAT.crest, rig, fall: .1, rows: 5, wave: .2, both: true, ao: .7});
    if (l.crest === 4) for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const a = (i - 2) * .5, b = r * .55 - .1; m.ball([Math.sin(a) * .082 * (1 - .1 * r), y + .035 + Math.cos(b) * Math.cos(a) * top * .84, Math.sin(b) * .1], [.032, .018, .036], {sides: 7, steps: 4, paint: bone.clone().lerp(skin, .4), coat: COAT.shell, rig}); }
  }
  function tool() {
    const [x, y, z] = hand, rig = grip, wood = new T.Color(0x5a4330);
    if (l.tool === 0) { m.tube([[x + .02, .04, z - .02], [x + .01, y + .3, z - .03], [x - .01, 1.86 * tall, z - .02]], [[0, .016], [.7, .019], [1, .022]], {sides: 7, steps: 9, up: [0, 0, 1], paint: wood, coat: COAT.bark}); m.ball([x - .01, 1.89 * tall, z - .02], [.05, .06, .05], {sides: 8, steps: 6, paint: accent, coat: COAT.flesh, glow: .35}); }
    if (l.tool === 1) { m.tube([[x, y - .06, z - .05], [x, y - .06, z - .3]], [[0, .015], [1, .015]], {sides: 6, steps: 2, paint: wood, coat: COAT.bark, rig}); m.spike([x, y - .06, z - .29], [x, y - .26, z - .42], .035, {paint: metal, bend: [0, .02, -.14], coat: COAT.shell, rig}); }
    if (l.tool === 2) m.turned([x + .02, y - .34, z], [[.02, 0], [.1, .01], [.13, .1], [.145, .2], [.13, .2], [.1, .05]], {sides: 14, paint: (t, a) => Math.sin(a * 14) * Math.sin(t * 24) > 0 ? wood : dark, coat: COAT.cloth, rig});
    if (l.tool === 4) { m.tube([[x, y - .05, z], [x, y - .2, z]], [[0, .004], [1, .004]], {sides: 4, steps: 2, paint: metal, coat: COAT.shell, rig}); m.ball([x, y - .27, z], [.055, .075, .055], {sides: 9, steps: 7, paint: new T.Color(0xffc56a), coat: COAT.flesh, glow: 1.5, rig}); for (const e of [-1, 1]) m.ball([x, y - .27 + e * .075, z], [.045, .014, .045], {sides: 8, steps: 3, paint: metal, coat: COAT.shell, rig}); }
    // A pulse rifle, held low; a blade of light for those who fight close.
    if (l.tool === 6) { m.tube([[x - .02, y - .03, z + .2], [x - .03, y - .02, z - .12], [x - .04, y, z - .62]], [[0, .035, .06], [.4, .045, .065], [1, .018, .022]], {sides: 7, steps: 8, paint: dark, coat: COAT.shell, rig}); m.ball([x - .03, y + .05, z - .12], [.02, .03, .1], {sides: 7, steps: 5, paint: metal, coat: COAT.shell, rig}); m.ball([x - .04, y, z - .63], [.018, .018, .03], {sides: 7, steps: 4, paint: accent, coat: COAT.flesh, glow: 1.6, rig}); }
    if (l.tool === 7) { m.tube([[x, y - .05, z + .06], [x, y - .05, z - .14]], [[0, .022], [1, .024]], {sides: 7, steps: 3, paint: dark, coat: COAT.shell, rig}); m.tube([[x, y - .05, z - .14], [x, y + .06, z - .7], [x, y + .22, z - 1.12]], [[0, .012, .034], [.7, .01, .03], [1, .002, .004]], {sides: 6, steps: 9, paint: accent, coat: COAT.flesh, glow: 1.4, rig}); }
    if (l.tool === 5) m.tube([[x + .02, .04, z - .02], [x, 1.3, z - .03], [x - .04, 2.45 * tall, z + .02]], [[0, .014], [1, .011]], {sides: 6, steps: 7, up: [0, 0, 1], paint: wood, coat: COAT.bark});
  }
}

/** One dwelling of a people, door towards -z. Four ways to build, dressed in their own colours. */
export function peopleHome(l: People, detail = 1) {
  const m = new Morph(detail), earth = mixed('#8a7658', l.hues[0], .3), cloth = mixed(l.hues[1], '#7a6248', .5), black = new T.Color(0x0d0a09), wood = new T.Color(0x4f3d2d), glow = new T.Color(0xffb35a), accent = mixed(l.hues[2], l.hues[1], .4);
  const door = (y: number, z: number, w: number, h: number) => { m.ball([0, y, z], [w, h, .16], {sides: 14, steps: 10, paint: black, coat: COAT.cloth}); m.tube(Array.from({length: 7}, (_, i) => { const a = (i / 6 - .5) * 3.5; return [Math.sin(a) * w * 1.08, y + Math.cos(a) * h * 1.06, z - .07] as V; }), [[0, .07], [1, .07]], {sides: 7, steps: 16, up: [0, 0, 1], paint: accent, coat: COAT.shell}); m.ball([w * 1.35, y + h * .75, z - .12], [.09, .12, .09], {sides: 7, steps: 5, paint: glow, coat: COAT.flesh, glow: 1.3}); };
  if (l.home === 0) {
    m.ball([0, .1, 0], [2.3, 2.1, 2.3], {sides: 34, steps: 22, paint: earth, coat: COAT.bark, shape: d => 1 + .05 * Math.cos(Math.atan2(d.x, d.z) * 9) * (1 - d.y ** 2) + .03 * Math.sin(d.y * 26)});
    m.turned([0, 2.05, 0], [[.5, 0], [.42, .3], [.5, .42], [.36, .42], [.3, .1]], {sides: 14, paint: earth, coat: COAT.bark}); door(.75, -2.18, .5, .85);
    for (let i = 0; i < 9; i++) { const a = i * .698 + .5; if (Math.abs(a - Math.PI) > .5 || i > 6) m.spike([Math.sin(a) * 1.9, 1.15, -Math.cos(a) * 1.9 * -1], [Math.sin(a) * 2.35, 1.5, Math.cos(a) * 2.35], .055, {paint: wood, coat: COAT.bark}); }
  } else if (l.home === 1) {
    for (let k = 0; k < 4; k++) { const z = -1.7 + 1.15 * k, r = 1.75 - .16 * k; m.tube(Array.from({length: 9}, (_, i) => { const a = (i / 8 - .5) * 3.1; return [Math.sin(a) * r, Math.cos(a) * r * 1.22, z + .12 * Math.cos(a)] as V; }), [[0, .07], [.5, .055], [1, .07]], {sides: 7, steps: 20, up: [0, 0, 1], paint: wood, coat: COAT.bark}); }
    m.tube([[0, .7, -1.62], [0, .72, 0], [0, .6, 1.8], [0, .4, 2.25]], [[0, 1.68, 1.42], [.5, 1.58, 1.34], [.85, 1.3, 1.05], [1, .3, .3]], {sides: 30, steps: 24, paint: (t) => Math.abs(((t * 5) % 1) - .5) < .07 ? accent : cloth, coat: COAT.cloth, shape: t => 1 - .05 * Math.abs(Math.sin(t * Math.PI * 3.4))}); door(.7, -1.64, .55, .8);
  } else if (l.home === 2) {
    m.turned([0, 0, 0], [[1.5, 0], [1.42, .5], [1.12, 1.5], [1.02, 2.4], [1.28, 3.1], [1.24, 3.5], [.8, 4.3], [.26, 5.3], [.02, 5.9]], {sides: 26, paint: (t: number) => t > .62 ? accent.clone().lerp(earth, .5) : earth, coat: COAT.shell, shape: (t, a) => 1 + .06 * Math.cos(a * 7 + t * 4)}); door(.85, -1.42, .42, .9);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; m.ball([Math.sin(a) * 1.13, 2.9, -Math.cos(a) * 1.13], [.13, .24, .13], {sides: 8, steps: 6, paint: glow, coat: COAT.flesh, glow: .7}); }
  } else {
    m.ball([0, .5, .1], [1.85, 1.7, 2.7], {sides: 30, steps: 20, paint: earth.clone().lerp(cloth, .3), coat: COAT.shell, shape: d => (1 + .16 * Math.max(0, 1 - Math.abs(d.x) * 4) * Math.max(0, d.y)) * (1 + .03 * Math.cos(d.z * 24)) * (1 - .22 * Math.max(0, d.z))}); door(.75, -2.5, .5, .78);
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) m.spike([e * 1.62, .8, -1.5 + i * .95], [e * 2.15, 0, -1.6 + i * 1.05], .08, {paint: wood, coat: COAT.bark});
  }
  // What lies around a lived-in house.
  for (let i = 0; i < 3; i++) m.turned([1.9 + .42 * i, 0, -1.7 + .3 * (i % 2)], [[.12, 0], [.2, .12], [.21, .28], [.12, .42], [.15, .48], [.1, .47]], {sides: 11, paint: i === 1 ? accent : earth, coat: COAT.shell});
  for (const e of [-1, 1]) m.tube([[-2.35 + e * .5, 0, -1.6], [-2.35 + e * .5, 1.25, -1.6]], [[0, .04], [1, .035]], {sides: 6, steps: 2, up: [0, 0, 1], paint: wood, coat: COAT.bark});
  m.tube([[-2.9, 1.2, -1.6], [-1.8, 1.2, -1.6]], [[0, .03], [1, .03]], {sides: 6, steps: 2, paint: wood, coat: COAT.bark});
  for (let i = 0; i < 3; i++) m.leaf([-2.65 + .3 * i, 1.19, -1.6], [0, -1, 0], [0, 0, -1], .75 - .12 * i, .12, {paint: i % 2 ? cloth : accent, coat: COAT.cloth, rig: {kind: RIG.sway, phase: i, power: .3}, fall: 0, fold: .05, wide: () => 1, rows: 4, both: true});
  return m.done();
}
