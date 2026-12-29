import * as T from 'three';
import {COAT, Morph, type V} from './exoMorph';
import {colour as c, mix} from './exoStone';
import type {ReserveWork} from './exoReserve';

/** The hall where the clans keep those who once killed a hunter, in metres. References: stills of the 2025 animated film (green
 * coffins with a cut-corner window ribbed in copper, tubes of pale light on both sides of the sleeper, frost on the glass, dark
 * stacks stepped like towers, the wide window of a limbed beast, the red room where they wake). Sizes and plan are ours: see the doc. */
const olive = (seed: number, dark = 0) => (t: number, a: number) => mix('#39443b', '#76856c', .45 + .3 * Math.sin(t * 5 + a * 2 + seed) + .16 * Math.sin(t * 17 + seed * 3)).multiplyScalar(1 - dark);
const black = (t: number, a: number) => mix('#1a211f', '#38423f', .5 + .5 * Math.sin(t * 9 + a * 4)), copper = (t: number, a: number) => mix('#3d281a', '#8a5a36', .5 + .5 * Math.sin(t * 13 + a * 5));
const pale = c('#dcefc6'), red = c('#ff2a18');
/** Boxes of this hall are of metal that is looked after. */
const kept = (m: Morph) => { const box = m.box.bind(m); m.box = (centre, half, o) => box(centre, half, {coat: COAT.alloy, ...o}); return m; };
/** One bay of a rack: its width, the height of its tier, and the window of its pod. */
export const POD = {wide: 2.5, tall: 4.6, bays: 4, deep: 1.2, low: .95, high: 2.55, half: .78, floor: .3};
const hash = (x: number, y: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const cloud = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p: number, q: number) => hash(i + p, j + q, s); return (h(0, 0) * (1 - a) + h(1, 0) * a) * (1 - b) + (h(0, 1) * (1 - a) + h(1, 1) * a) * b; };
const frost = (x: number, y: number, s: number) => cloud(x * 3, y * 3, s) * .5 + cloud(x * 7, y * 7, s + 5) * .3 + cloud(x * 15, y * 15, s + 9) * .2;
/** One who sleeps, from the ribs up: the ice in front hides the rest. `y`: the middle of the window. */
function sleeper(m: Morph, x: number, y: number, z: number, seed: number, near: boolean) {
  const r = (i: number) => hash(seed, i, 2), k = .92 + .16 * r(1), up = y + .1 + .16 * r(2), tilt = (r(3) - .5) * .3, broad = .19 + .05 * r(4), old = r(5), n = near ? 1 : .55, q = (v: number) => Math.max(5, Math.round(v * n));
  const tan = mix('#5b3d2e', '#c79c80', r(6)), skin = (t: number, a: number) => tan.clone().multiplyScalar(.86 + .1 * Math.sin(t * 9 + a * 2) + .05 * Math.sin(a * 7)), cloth = mix('#2b3432', '#8a8f83', r(7)), worn = (t: number, a: number) => cloth.clone().multiplyScalar(.82 + .16 * Math.sin(a * 6 + t * 22)), hair = mix('#120e0b', old > .7 ? '#9b968c' : '#5b412b', r(8)), from = m.mark;
  // The face: skull, cheeks, jaw; then nose, brow, shut lids, lips and ears.
  m.tube([[0, -.115, .03], [0, -.06, .02], [0, .02, 0], [0, .09, -.012], [0, .135, -.02]], [[0, .03, .035], [.14, .055, .062], [.45, .073, .09], [.78, .077, .098], [1, .02, .03]], {sides: q(22), steps: q(24), up: [0, 0, 1], paint: skin, coat: COAT.skin});
  if (near) {
    m.tube([[0, .036, .083], [0, .005, .1], [0, -.022, .112], [0, -.034, .092]], [[0, .008, .008], [.6, .013, .011], [.85, .018, .012], [1, .01, .006]], {sides: 9, steps: 12, up: [0, 0, 1], paint: skin, coat: COAT.skin});
    m.tube([[-.026, -.058, .087], [0, -.056, .097], [.026, -.058, .087]], [[0, .003], [.5, .008, .007], [1, .003]], {sides: 8, steps: 10, paint: tan.clone().lerp(c('#6e2f2a'), .4), coat: COAT.skin});
    for (const s of [-1, 1]) { m.ball([s * .031, .022, .079], [.015, .009, .01], {sides: 10, steps: 7, paint: tan.clone().multiplyScalar(.72), coat: COAT.skin}); m.tube([[s * .012, .042, .092], [s * .034, .047, .086], [s * .056, .036, .066]], [[0, .004], [.5, .006], [1, .002]], {sides: 6, steps: 8, paint: hair, coat: COAT.cloth}); m.ball([s * .078, .005, -.005], [.009, .03, .018], {sides: 9, steps: 7, paint: skin, coat: COAT.skin}); }
  }
  if (r(9) > .22) m.tube([[0, .03, -.045], [0, .1, -.034], [0, .15, -.022]], [[0, .076, .07], [.5, .085, .088], [.85, .06, .07], [1, .015, .02]], {sides: q(20), steps: q(14), up: [0, 0, 1], paint: (t, a) => hair.clone().multiplyScalar(.75 + .3 * Math.sin(a * 22 + t * 5)), coat: COAT.cloth, shape: (t, a) => 1 + .05 * Math.sin(a * 17)});
  if (r(10) > .72) for (const s of [-1, 1]) m.tube([[s * .07, .08, -.03], [s * .092, -.03, -.02], [s * .08, -.17, .02]], [[0, .02], [.5, .034, .028], [1, .012]], {sides: q(10), steps: q(12), paint: hair, coat: COAT.cloth});
  else if (old > .45) m.tube([[-.066, -.02, .02], [-.045, -.085, .058], [0, -.112, .072], [.045, -.085, .058], [.066, -.02, .02]], [[0, .01], [.5, .024, .02], [1, .01]], {sides: q(9), steps: q(16), paint: hair, coat: COAT.cloth});
  m.lay(from, new T.Matrix4().makeRotationFromEuler(new T.Euler(.16 + .2 * r(11), (r(12) - .5) * .5, tilt)).setPosition(0, 0, 0));
  m.tube([[0, -.06, -.02], [0, -.13, -.025], [0, -.2, -.03]], [[0, .046, .048], [.6, .05, .052], [1, .075, .06]], {sides: q(14), steps: q(8), up: [0, 0, 1], paint: skin, coat: COAT.skin});
  m.tube([[0, -.15, -.03], [0, -.2, -.03], [0, -.32, -.02], [0, -.56, -.02], [0, -.95, -.02]], [[0, .06, .05], [.09, broad * .75, .085], [.2, broad, .115], [.5, broad * .84, .12], [1, broad * .8, .11]], {sides: q(24), steps: q(26), up: [0, 0, 1], paint: worn, coat: COAT.cloth});
  for (const s of [-1, 1]) m.tube([[s * broad * .78, -.225, -.03], [s * (broad + .02), -.31, -.03], [s * (broad + .035), -.55, -.02], [s * (broad + .01), -.86, .03]], [[0, .05, .055], [.2, .06, .062], [.6, .048, .05], [1, .04]], {sides: q(13), steps: q(18), paint: worn, coat: COAT.cloth});
  m.lay(from, new T.Matrix4().makeScale(k, k, k).setPosition(x, up, z));
}
/** Thin raised lines that turn at right angles over a wall, all in the plane z. */
function circuit(m: Morph, x0: number, y0: number, w: number, h: number, z: number, roll: () => number, count: number, paint: Parameters<Morph['box']>[2]['paint'], lit = 0) {
  if(m.detail < .3)return;
  count=Math.ceil(count*m.detail);
  for (let i = 0; i < count; i++) {
    let x = x0 + (roll() - .5) * w, y = y0 + roll() * h; const up = roll() > .3;
    for (let k = 0; k < 3; k++) {
      const tall = (k % 2 === 0) === up, l = (tall ? h * .3 : w * .16) * (.3 + roll()), s = roll() > .5 ? 1 : -1, x1 = tall ? x : Math.max(x0 - w / 2, Math.min(x0 + w / 2, x + s * l)), y1 = tall ? Math.max(y0, Math.min(y0 + h, y + s * l)) : y;
      m.box([(x + x1) / 2, (y + y1) / 2, z], [Math.abs(x1 - x) / 2 + .025, Math.abs(y1 - y) / 2 + .025, .03], {paint: lit && i % lit === 0 ? pale : paint, glow: lit && i % lit === 0 ? .5 : 0}); x = x1; y = y1;
    }
  }
}
/** A frame with cut corners, ribbed in copper: the mark of every pod. `cut`: what the corners take away. */
function frame(m: Morph, x: number, y: number, z: number, half: number, tall: number, cut: number, thick: number) {
  const q = cut * .72;
  for (const s of [-1, 1]) {
    m.box([x, y + s * tall, z], [half - cut * .8, thick, .07], {paint: copper}); m.box([x + s * half, y, z], [thick, tall - cut * .8, .07], {paint: copper});
    for (const v of [-1, 1]) m.box([x + s * (half - cut / 2), y + v * (tall - cut / 2), z], [q, thick, .08], {paint: copper, turn: [0, 0, -s * v * Math.PI / 4]});
  }
}
/** One upright coffin in its bay. `z`: its face. `open`: the inside is left free for a body. */
function pod(m: Morph, x: number, y: number, z: number, seed: number, near: boolean, open: boolean) {
  const paint = olive(seed), {low, high, half, tall, deep} = POD, mid = (low + high) / 2, wide = 1.07, back = z - deep;
  if (m.detail < .3 || (!near && m.detail < .8)) {
    // At a distance the frosted back, a silhouette and the two pillars read as
    // one window. The recess of a door which can open is still a real recess.
    const prism = (a: V, b: V, tint: Parameters<Morph['box']>[2]['paint'], glow=0) => m.box(a,b,{paint:tint,glow,worn:0});
    if(!open)prism([x,y+low/2,z-deep/2],[wide,low/2,deep/2],paint);
    prism([x,y+(high+tall)*.5,z-deep/2],[wide,(tall-high)*.5-.06,deep/2],paint);
    for(const s of [-1,1]){
      prism([x+s*(half+wide)*.5,y+mid,z-deep/2],[(wide-half)*.5,(high-low)*.5,deep/2],paint);
      prism([x+s*.61,y+mid,back+.16],[.07,(high-low)*.5,.06],pale,.85);
    }
    prism([x,y+mid,back+.07],[half,(high-low)*.5,.05],mix('#35504b','#729089',hash(x,y,seed)),.29);
    if(!open){
      prism([x,y+mid-.3,z-.64],[.25,.44,.12],olive(seed+1,.4));
      prism([x,y+mid+.23,z-.6],[.12,.15,.12],mix('#8d665a','#d2a580',hash(y,x,seed)));
    }
    return;
  }
  if(!open)m.box([x, y + low / 2 + .06, z - deep / 2], [wide, low / 2 - .06, deep / 2], {paint}); m.box([x, y + (high + tall) / 2 - .1, z - deep / 2], [wide, (tall - high) / 2 - .1, deep / 2], {paint, taper: .9});
  for (const s of [-1, 1]) {
    m.box([x + s * (half + wide) / 2, y + mid, z - deep / 2], [(wide - half) / 2, (high - low) / 2 + .03, deep / 2], {paint});
    m.box([x + s * .6, y + mid, back + .16], [.07, (high - low) / 2, .05], {paint: pale, glow: .95, coat: COAT.glass, ao: 1});
    for (const v of [-1, 1]) m.box([x + s * (half + .02), y + mid + v * ((high - low) / 2 + .02), z - .1], [.2, .2, .09], {paint, turn: [0, 0, Math.PI / 4]});
  }
  frame(m, x, y + mid, z + .02, half, (high - low) / 2, .26, .035);
  m.box([x, y + mid, back + .03], [half, (high - low) / 2, .04], {paint: olive(seed + 2, .2), glow: .12});
  // Ice on the back wall; the pane itself belongs to the hall, which can see through it.
  m.sheet((u, v) => [x + (u - .5) * 2 * half, y + high - v * (high - low), back + .09], near ? 20 : 8, near ? 20 : 8, {paint: (u, v) => mix('#33524c', '#8fb0aa', Math.max(0, Math.min(1, frost(u * 1.5 + seed, v * 1.5, seed) * 1.6 - .3))), coat: COAT.glass, glow: .3, ao: 1});
  if (!open) sleeper(m, x, y + mid, z - .62, seed, near && m.detail > .75);
  // The ribs that run from the window to both ends, the slits of the foot, the seams of the lid.
  m.box([x, y + high + .5, z + .03], [.1, .42, .05], {paint: copper, taper: .3}); for (const s of [-1, 1]) m.box([x + s * .3, y + high + .34, z + .02], [.05, .32, .04], {paint: copper, turn: [0, 0, s * .7]});
  if (near&&!open) for (const s of [-1, 0, 1]) { m.box([x + s * .42, y + .3, z + .01], [.13, .035, .03], {paint: black}); m.box([x + s * .42, y + .42, z + .01], [.13, .035, .03], {paint: black}); }
  m.box([x, y + 3.75, z - .03], [wide * .9, .02, .05], {paint: black});
}
function pods(m: Morph, w: ReserveWork, roll: () => number, seed: number) {
  const W = w.w! / 2, D = w.d! / 2, tall = w.h!, rows = Math.floor(tall / POD.tall);
  m.box([0, tall / 2 - .75, -POD.deep / 2], [W, tall / 2 + .75, D - POD.deep / 2], {paint: black, coat: COAT.alloy});
  for (let i = 0; i <= POD.bays; i++) { const x = -W + i * POD.wide; m.box([x, tall / 2, D - .35], [.16, tall / 2, .5], {paint: olive(i, .45)}); m.box([x, tall / 2, D + .16], [.05, tall / 2, .04], {paint: copper}); }
  for (let j = 0; j < rows; j++) {
    m.box([0, j * POD.tall + .02, D - .3], [W, .1, .55], {paint: black});
    for (let i = 0; i < POD.bays; i++) pod(m, -W + (i + .5) * POD.wide, j * POD.tall, D, seed * 9 + j * 4 + i, j === 0, j === 0 && !!((w.form ?? 0) >> i & 1));
  }
  m.box([0, tall - .1, 0], [W + .1, .25, D + .2], {paint: black}); circuit(m, 0, 1, w.w! * .95, tall - 2, -D - .02, roll, 14, olive(seed, .3));
}
/** A stack seen from outside: storeys that draw back one after the other, and a few lights nobody reads. */
function spire(m: Morph, w: ReserveWork, roll: () => number) {
  const n = 6, W = w.w! / 2, D = w.d! / 2, tall = w.h!; let y = -1.5;
  for (let i = 0; i < n; i++) { const h = (tall + 1.5) * (i ? .13 : .35), k = 1 - i * .13, z = D * (1 - k) * (i % 2 ? .4 : -.4); m.box([0, y + h / 2 - .3, z], [W * k, h / 2 + .3, D * k], {paint: olive(i * 2, .55)}); m.box([0, y + h, z], [W * k + .12, .16, D * k + .12], {paint: black}); if(m.detail>=.3)for (const s of [-1, 1]) { for (let q = 0; q < 4; q++) m.box([(q - 1.5) * W * k * .5, y + h / 2, z + s * (D * k + .04)], [.16, h * .47, .09], {paint: black}); circuit(m, 0, Math.max(0, y) + .3, W * k * 1.8, h - .6, z + s * (D * k + .01), roll, i ? 4 : 9, olive(i, .35), i % 3 ? 0 : 5); m.box([s * (W * k + .01), y + h / 2, z], [.05, h * .46, D * k * .1], {paint: olive(i, .3)}); } y += h; }
}
/** The wide window at the end of the aisle, and what fills it. */
function vault(m: Morph, w: ReserveWork, roll: () => number) {
  const W = w.w! / 2, D = w.d! / 2, tall = w.h!, x1 = W - 1.5, y0 = 1.5, y1 = 7.7, mid = (y0 + y1) / 2, half = (y1 - y0) / 2, back = -D + .5;
  m.box([0, tall / 2 - .7, -D + .2], [W, tall / 2 + .7, .22], {paint: black}); m.box([0, y0 / 2 - .7, 0], [W, y0 / 2 + .7, D], {paint: olive(1, .3)}); m.box([0, (y1 + tall) / 2, 0], [W, (tall - y1) / 2, D], {paint: olive(2, .4)});
  for (const s of [-1, 1]) { m.box([s * (x1 + W) / 2, mid, 0], [(W - x1) / 2, half + .1, D], {paint: olive(3, .3)}); for (const v of [-1, 1]) m.box([s * x1, mid + v * half, D - .3], [.95, .95, .26], {paint: olive(4, .3), turn: [0, 0, Math.PI / 4]}); }
  frame(m, 0, mid, D + .05, x1, half, 1.3, .13); circuit(m, 0, y1 + 1.2, w.w! * .9, tall - y1 - 2, D + .02, roll, 26, olive(6)); circuit(m, 0, .1, w.w! * .9, 1.1, D + .02, roll, 12, copper);
  m.box([0, mid, back], [x1, half, .05], {paint: olive(5, .1), glow: .22}); circuit(m, 0, y0 + .2, x1 * 1.9, y1 - y0 - .4, back + .09, roll, 34, olive(9), 4);
  for (const x of [-.86, -.42, .42, .86]) m.box([x * x1, mid, back + .12], [.09, half, .05], {paint: pale, glow: .8, coat: COAT.glass, ao: 1});
  // The animal itself is mobile. One skeleton follows it all the way to the ring.
}
/** Held by its own limbs, spread from one edge of the window to the other: a lean trunk, a crown of spines, a dark red face. */
export function captiveBeast(m: Morph, [x0, y0, z0]: V, wide: number, tall: number, seed: number,
  limb:(root:V,knee:V,tip:V,side:number,index:number)=>Morph) {
  const hide = (t: number, a: number) => mix('#150b11', '#5a2f3b', .36 + .3 * Math.sin(a * 5 + t * 14) + .2 * Math.sin(t * 61 + a * 3) + .16 * Math.sin(a * 13 - t * 33)), raw = (t: number, a: number) => mix('#4d1820', '#a8434a', .5 + .5 * Math.sin(t * 9 + a * 3)), nail = (t: number) => mix('#2a1d1a', '#9b8672', t), on = (x: number, y: number, z: number): V => [x0 + x, y0 + y, z0 + z];
  const folds = (n: number, k: number) => (t: number, a: number) => 1 + k * Math.sin(t * n + Math.sin(a * 2) * 1.4) + k * .6 * Math.sin(a * 9 + t * 21 + seed);
  m.tube([on(0, -2.5, -.35), on(0, -1.9, .05), on(0, -.9, .1), on(0, -.1, .06), on(0, .4, .16)], [[0, .05, .05], [.14, .24, .2], [.38, .5, .36], [.62, .66, .44], [.82, .5, .36], [1, .3, .28]], {sides: 34, steps: 80, up: [0, 0, 1], paint: hide, coat: COAT.skin, shape: folds(58, .035)});
  // Ribs under the skin, plates along the belly, open flesh between them.
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = -.1 - i * .24, w = .6 - i * .055; m.tube([on(s * .06, y - .06, .5 - i * .03), on(s * w * .6, y, .42 - i * .03), on(s * w, y + .1, .1)], [[0, .02], [.5, .045, .035], [1, .02]], {sides: 9, steps: 14, paint: hide, coat: COAT.crest}); }
  for (let i = 0; i < 7; i++) m.ball(on(0, .12 - i * .23, .47 - .012 * i * i * .5), [.09 - .008 * i, .085, .05], {sides: 12, steps: 8, paint: raw, coat: COAT.flesh});
  // The head: long, sunken, eyes in two rows, the jaw split; above it the spines stand like a crown.
  m.tube([on(0, .28, .2), on(0, .62, .42), on(0, 1.05, .5), on(0, 1.42, .3)], [[0, .24, .2], [.28, .32, .28], [.62, .42, .36], [.86, .3, .28], [1, .08, .08]], {sides: 32, steps: 46, up: [0, 0, 1], paint: (t, a) => hide(t, a).lerp(raw(t, a), t < .4 ? .45 : .12), coat: COAT.skin, shape: (t, a) => folds(40, .03)(t, a) - .17 * Math.exp(-(((t - .52) / .09) ** 2)) * Math.max(0, Math.cos(a * 2))});
  for (const s of [-1, 1]) {
    for (const [ex, ey, ez, er] of [[.17, .94, .83, .062], [.29, 1.06, .7, .045], [.11, 1.14, .8, .032]]) { m.ball(on(s * ex, ey, ez), [er * 1.35, er * 1.2, er], {sides: 14, steps: 9, paint: hide, coat: COAT.skin}); m.ball(on(s * ex, ey - .005, ez + er * .55), [er, er * .72, er * .75], {sides: 14, steps: 9, paint: (t) => t > .5 ? c('#e0772c') : c('#2a0d06'), coat: COAT.glass, glow: .35}); }
    m.tube([on(s * .26, .66, .55), on(s * .38, .4, .72), on(s * .27, .12, .84), on(s * .1, .02, .86)], [[0, .1, .09], [.4, .085, .07], [.8, .05, .045], [1, .012]], {sides: 14, steps: 24, paint: hide, coat: COAT.skin, shape: folds(30, .05)});
    for (let i = 0; i < 5; i++) { const t = i / 4; m.spike(on(s * (.35 - .2 * t), .36 - .32 * t, .76 + .1 * t), on(s * (.2 - .16 * t), .38 - .3 * t, .84 + .1 * t), .02, {paint: nail, coat: COAT.horn, sides: 7}); }
    for (let i = 0; i < 4; i++) m.spike(on(s * (.04 + .055 * i), .64 + .012 * i, .74 - .02 * i), on(s * (.035 + .05 * i), .47 + .03 * i, .8 - .02 * i), .018, {paint: c('#cdb79c'), coat: COAT.horn, sides: 7});
  }
  m.ball(on(0, .56, .6), [.17, .15, .13], {sides: 16, steps: 10, paint: c('#2b0a0e'), coat: COAT.flesh});
  for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 3, l = (i % 2 ? .62 : .95) * (.75 + .35 * Math.cos(a)); m.spike(on(Math.sin(a) * .34, 1.12 + .24 * Math.cos(a), .3), on(Math.sin(a) * (.34 + l), 1.2 + (.24 + l) * Math.cos(a) * .92, .04), .055, {paint: (t: number) => mix('#24121a', '#8d6f63', t), coat: COAT.horn, sides: 8, bend: [0, .1, 0]}); }
  // Eight limbs to the frame: jointed, barbed; each forks, and a torn skin is left in the forks.
  const ends: [number, number, number][] = [[.9, .74, .2], [.94, .2, -.02], [.92, -.34, -.4], [.62, -.84, -.85]];
  for (const s of [-1, 1]) ends.forEach(([ex, ey, from], i) => {
    const root = on(s * .42, from, .05), knee = on(s * wide * [.36, .43, .4, .34][i], from + [1.15, .55, -.15, -.75][i], .55), tip = on(s * wide * ex, ey * tall * .92, -.25), mid = on((knee[0] - x0 + tip[0] - x0) / 2, (knee[1] - y0 + tip[1] - y0) / 2 + (i < 2 ? .28 : -.22), .2), end = on(s * wide * ex * .93, ey * tall * .92 + [-1, -.85, .8, .6][i], -.3), split: V = [knee[0] + (mid[0] - knee[0]) * .35, knee[1] + (mid[1] - knee[1]) * .35, knee[2] - .06];
    const m=limb(root,knee,tip,s,i);
    m.tube([root, [(root[0] + knee[0]) / 2, (root[1] + knee[1]) / 2 + .12, .4 + z0], knee, mid, tip], [[0, .2, .18], [.18, .15, .13], [.4, .09, .085], [.5, .15, .135], [.6, .095, .085], [.92, .045], [1, .075, .04]], {sides: 18, steps: 84, paint: hide, coat: COAT.skin, shape: folds(74, .055)});
    m.tube([split, [(split[0] + end[0]) / 2, (split[1] + end[1]) / 2 - .1, .12 + z0], end], [[0, .075], [.5, .05], [.92, .032], [1, .06, .03]], {sides: 13, steps: 40, paint: hide, coat: COAT.skin, shape: folds(46, .06)});
    for (let k = 0; k < 7; k++) { const t = k / 7, p = [0, 1, 2].map(n => t < .5 ? root[n] + (knee[n] - root[n]) * t * 2 : knee[n] + (mid[n] - knee[n]) * (t - .5) * 2) as V; m.spike([p[0], p[1] + .08, p[2] + .03], [p[0] + s * .1, p[1] + .3, p[2] + .1], .028, {paint: nail, coat: COAT.horn, sides: 6}); }
    for (const q of [tip, end]) for (let k = -1; k <= 1; k++) m.spike(q, [q[0] + s * .22, q[1] + k * .2, q[2] + .16], .038, {paint: nail, coat: COAT.horn, sides: 7, bend: [0, k * .05, .05]});
    m.sheet((u, v) => { const a = .06 + v * (.4 + .12 * Math.sin(u * 9 + seed)), b = [0, 1, 2].map(n => split[n] + (mid[n] - split[n]) * a * 1.6), q = [0, 1, 2].map(n => split[n] + (end[n] - split[n]) * a); return [b[0] + (q[0] - b[0]) * u, b[1] + (q[1] - b[1]) * u, b[2] + (q[2] - b[2]) * u - .1 * Math.sin(u * Math.PI)]; }, 12, 14, {paint: (u, v) => raw(u * 3, v * 5).multiplyScalar(.3), coat: COAT.flesh});
  });
}
/** A wall of the room where they wake: dark plates, angular relief, slanted strips of red light. `form` 1: an arched door, its red air behind. */
function panel(m: Morph, w: ReserveWork, roll: () => number) {
  const W = w.w! / 2, D = w.d! / 2, tall = w.h!, door = w.form === 1, x = door ? -W * .42 : 0;
  m.box([0, tall / 2 - .6, 0], [W, tall / 2 + .6, D], {paint: black}); circuit(m, 0, .3, w.w! * .94, tall - .8, D + .02, roll, Math.round(W * 5), olive(3, .5)); circuit(m, 0, .3, w.w! * .94, tall - .8, -D - .02, roll, Math.round(W * 3), olive(3, .5));
  for (let i = 0; i < 4; i++) { const u = (door ? .2 : -.55) * W + i * W * .3 % (W * .8), y = 1.5 + i * tall * .19; m.box([u, y, D + .05], [Math.min(1.1, W * .26), .035, .03], {paint: red, glow: 1, coat: COAT.glass, ao: 1, turn: [0, 0, .16]}); }
  if (!door) return;
  const half = 1.25, high = 3.5; m.sheet((u, v) => { const px = (u - .5) * 2 * half, top = high + .75 * Math.sqrt(1 - (px / half) ** 2 * .98); return [x + px, .05 + v * top, D + .1]; }, 14, 18, {paint: (u, v) => mix('#4a0d07', '#ff5a34', Math.min(1, .25 + .6 * v + .25 * Math.sin(u * Math.PI))), coat: COAT.glass, glow: .7, ao: 1});
  const arch = (r: number, z: number, t: number) => m.tube([[x - half - r, 0, z], [x - half - r, high * .8, z], [x - half * .72, high + .72 + r, z], [x + half * .72, high + .72 + r, z], [x + half + r, high * .8, z], [x + half + r, 0, z]], [[0, t, .2], [1, t, .2]], {sides: 10, steps: 40, up: [0, 0, 1], paint: black, coat: COAT.alloy}); arch(.12, D + .1, .16); arch(.36, D + .04, .12);
}
/** The pod they wake in: a hull of thin plates that hangs over the floor, its lid thrown back behind the head. The collar waits on its edge. */
function cradle(m: Morph, w: ReserveWork, roll: () => number) {
  const L = w.w! / 2, D = w.d! / 2, y = w.h!, paint = olive(4, .15);
  for (let i = 0; i < 5; i++) { const k = 1 - .075 * (4 - i) ** 1.4, v = y - .62 + i * .13; m.plate([[-L * k, -D * k * .55], [-L * k * .8, -D * k], [L * k * .86, -D * k], [L * k, -D * k * .5], [L * k, D * k * .5], [L * k * .86, D * k], [-L * k * .8, D * k], [-L * k, D * k * .55]], .115, {paint: i % 2 ? paint : black, at: [0, v, 0], turn: [Math.PI / 2, 0, 0]}); }
  for (const s of [-1, 1]) { m.box([0, y + .1, s * (D - .12)], [L * .86, .13, .1], {paint}); m.box([L * .3, y + .03, s * (D + .01)], [.5, .02, .03], {paint: pale, glow: .8}); for (let i = 0; i < 9; i++) m.box([-L * .7 + i * L * .17, y - .28, s * (D - .02)], [.07, .05, .05], {paint: copper}); }
  m.box([-L * .86, y + .1, 0], [.1, .13, D * .8], {paint}); m.box([0, y + .03, 0], [L * .8, .05, D * .8], {paint: c('#3a4644'), coat: COAT.cloth}); m.box([L * .62, y + .12, 0], [.24, .07, .3], {paint: c('#4d5a56'), coat: COAT.cloth});
  // The lid, open at the head, with its cut window.
  const from = m.mark; m.box([0, .1, 0], [1.05, .06, D * .95], {paint}); m.box([-.5, .15, 0], [.34, .03, D * .62], {paint: c('#7fa09a'), coat: COAT.glass, glow: .25}); for (const s of [-1, 1]) { m.box([0, .02, s * D * .95], [1.05, .14, .06], {paint: olive(5)}); m.box([-.5, .17, s * D * .62], [.36, .025, .04], {paint: copper}); m.box([-.5 + s * .36, .17, 0], [.03, .025, D * .62], {paint: copper}); }
  m.lay(from, new T.Matrix4().makeRotationZ(.95).setPosition(L * .98 + .3, y + .95, 0));
  collar(m, [-L * .55, y + .3, D - .1]); m.turned([0, .02, 0], [[1.25, 0], [1.3, .1], [.9, .16], [.02, .16]], {sides: 30, paint: black, coat: COAT.alloy}); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + roll() * .1; m.box([Math.sin(a) * 1.08, .15, Math.cos(a) * 1.08], [.06, .02, .06], {paint: red, glow: .9}); }
}
/** The band that every waking captive wears: thin and dark, one red light at the throat. */
export function collar(m: Morph, [x, y, z]: V) {
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m.box([x + Math.sin(a) * .085, y, z + Math.cos(a) * .085], [.019, .017, .006], {paint: black, turn: [0, a, 0]}); }
  m.box([x, y, z + .095], [.024, .022, .01], {paint: copper}); m.box([x, y, z + .106], [.012, .01, .004], {paint: red, glow: 1, coat: COAT.glass, ao: 1});
}
/** A pod on its way to the stacks, lying on its rails, its sleeper seen from the side. */
function coffin(m: Morph, w: ReserveWork) {
  const L = w.w! / 2, D = w.d! / 2, top = w.h!, low = .42, paint = olive(7, -.15), end = (x0: number, x1: number, a: number, b: number) => m.plate([[x0, low], [x1, low], [x1 + b, top], [x0 + a, top]], w.d!, {paint, bevel: .08, ao: .8});
  m.box([0, .2, 0], [L * 1.12, .2, D * .92], {paint: black}); for (const s of [-1, 1]) { for (const v of [.1, .22, .32]) m.box([0, v, s * D * .95], [L * 1.14, .018, .04], {paint: olive(2, .2)}); for (let i = 0; i < 14; i++) m.box([-L + (i + (i % 7) * .22) * L * .13, .22, s * (D * .97 + .03)], [.03, .055, .02], {paint: olive(1), turn: [0, 0, .3]}); }
  end(-L, .1, .5, -.36); end(1.72, L, -.18, -.5); m.box([.9, low + .1, 0], [.85, .1, D], {paint}); for (const s of [-1, 1]) for (const i of [0, 1]) m.box([.52 + i * .78, low + .3, s * (D - .03)], [.34, .1, .02], {paint: c('#9fbdb6'), glow: .5, coat: COAT.glass});
  // Copper ribs along both lips of the window; then head and chest under the ice.
  for (const s of [-1, 1]) { m.box([-.08, (low + top) / 2, s * (D + .02)], [.075, (top - low) / 2 + .1, .03], {paint: copper, turn: [0, 0, .34]}); m.box([1.63, (low + top) / 2, s * (D + .02)], [.075, (top - low) / 2, .03], {paint: copper, turn: [0, 0, .16]}); }
  m.box([-.26, top + .01, 0], [.08, .03, D], {paint: copper}); m.box([1.54, top + .01, 0], [.08, .03, D], {paint: copper});
  m.ball([1.12, low + .48, 0], [.125, .1, .085], {sides: 16, steps: 12, paint: c('#8a7a6d'), coat: COAT.skin}); m.tube([[1, low + .4, 0], [.76, low + .4, 0], [.3, low + .4, 0], [-.1, low + .36, 0]], [[0, .06, .06], [.18, .22, .12], [.6, .2, .13], [1, .17, .1]], {sides: 16, steps: 18, up: [0, 1, 0], paint: c('#7c8a88'), coat: COAT.cloth});
  m.sheet((u, v) => [-.12 + u * 1.68, top - .06 + .03 * Math.sin(u * 9 + v * 4), (v - .5) * 1.9 * D], 18, 10, {paint: (u, v) => frost(u * 2, v, 4) > .47 ? c('#a9c6c4') : c('#53706b'), coat: COAT.glass, glow: .35, ao: 1});
}
/** The roof of the hall: one heavy slab of beams, and the seams where the day comes through. */
function lid(m: Morph, w: ReserveWork) {
  const W = w.w! / 2, D = w.d! / 2, n = Math.round(w.w! / 5.5), run = w.w! / n;
  for (let i = 0; i < n; i++) { const x = -W + (i + .5) * run; m.box([x, .6, 0], [run / 2 - .1, .4, D], {paint: black}); m.box([x - run / 2, .1, 0], [.4, .9, D], {paint: olive(i, .5)}); m.box([x - run / 2, -.82, 0], [.12, .05, D * .9], {paint: i % 2 ? copper : olive(i, .2)}); m.box([x, .17, 0], [.06, .04, D * .5], {paint: pale, glow: .9, coat: COAT.glass}); }
  m.box([W, .1, 0], [.4, .9, D], {paint: olive(3, .5)});
}
/** Its floor: worn plates on their joints, a grate down the middle with cold light under it. */
function deck(m: Morph, w: ReserveWork, seed: number) {
  const W = w.w! / 2, D = w.d! / 2, step = 2.6, nx = Math.round(w.w! / step), nz = Math.round(w.d! / step), y = w.h!;
  m.box([0, y - .3, 0], [W, .27, D], {paint: black});
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const k = hash(i, j, seed); m.box([-W + (i + .5) * w.w! / nx, y - .02 + .008 * k, -D + (j + .5) * w.d! / nz], [w.w! / nx / 2 - .035, .025, w.d! / nz / 2 - .035], {paint: olive(k * 9, .45 + .3 * k)}); }
  if (w.form !== 1) return;
  for (const s of [-1, 1]) { m.box([0, y + .012, s * 1.75], [W, .02, .05], {paint: copper}); m.box([0, y + .014, s * 1.9], [W, .016, .03], {paint: pale, glow: .55, coat: COAT.glass}); }
}
const HALL = new Set<string>(['pods', 'spire', 'vault', 'panel', 'cradle', 'coffin', 'lid', 'deck']);
/** The works of the hall. False when this one belongs to someone else. */
export function captiveWork(m: Morph, w: ReserveWork, roll: () => number, seed: number) {
  if (HALL.has(w.kind)) kept(m);
  switch (w.kind) {
    case 'pods': pods(m, w, roll, seed); return true;
    case 'spire': spire(m, w, roll); return true;
    case 'vault': vault(m, w, roll); return true;
    case 'panel': panel(m, w, roll); return true;
    case 'cradle': cradle(m, w, roll); return true;
    case 'coffin': coffin(m, w); return true;
    case 'lid': lid(m, w); return true;
    case 'deck': deck(m, w, seed); return true;
    default: return false;
  }
}

/** What the guards of the hall wear, in the space of the neck joint: the skull of a long-crested beast, spines along its crown, one tusk
 * that curves under the jaw. `part` 'pad': the polished round plate of a shoulder and its spike, in the space of that joint. */
export function guardGear(part: 'helm' | 'pad', side: 1 | -1 = 1) {
  const m = new Morph(1), bone = (t: number, a: number) => mix('#6b6048', '#c9bd98', .55 + .28 * Math.sin(a * 3 + t * 6) + .17 * Math.sin(t * 31 + a * 7)), hole = c('#0b0908');
  if (part === 'pad') {
    m.ball([side * .035, .02, 0], [.135, .125, .15], {sides: 28, steps: 18, paint: (t, a) => mix('#141614', '#5b625c', .4 + .3 * Math.sin(a * 2) + .2 * t), coat: COAT.alloy});
    m.turned([side * .03, -.05, 0], [[.142, 0], [.152, .012], [.146, .03]], {sides: 28, paint: bone, coat: COAT.horn});
    for (const z of [-.1, 0, .1]) m.spike([side * .12, -.06, z], [side * .23, -.13, z * 1.3], .02, {paint: bone, coat: COAT.horn, bend: [0, .03, 0]}); return m.done();
  }
  // One long skull worn over the face: the beak under the eyes, the brow, then the crest that rises and runs back.
  const path: V[] = [[0, -.045, -.315], [0, .055, -.262], [0, .175, -.165], [0, .29, -.01], [0, .385, .17], [0, .45, .34]], keel = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  m.tube(path, [[0, .022, .02], [.12, .056, .045], [.3, .1, .07], [.46, .15, .1], [.66, .142, .075], [.86, .096, .042], [1, .03, .015]], {sides: 44, steps: 80, up: [0, 0, 1], paint: (t, a) => bone(t, a).multiplyScalar(1 - .5 * Math.exp(-(((t - .33) / .035) ** 2))), coat: COAT.horn,
    shape: (t, a) => 1 + .02 * Math.sin(t * 60 + Math.sin(a * 3)) + .1 * Math.exp(-((Math.min(keel(a), Math.PI - keel(a)) / .16) ** 2)) + .07 * Math.exp(-(((keel(a) - .95) / .2) ** 2)) * t - .1 * Math.exp(-(((t - .33) / .05) ** 2))});
  m.tube([[0, .09, .03], [0, .19, .06], [0, .27, .1]], [[0, .15, .15], [.6, .15, .16], [1, .1, .1]], {sides: 24, steps: 12, up: [0, 0, 1], paint: (t, a) => bone(t, a).multiplyScalar(.6), coat: COAT.horn});
  for (const s of [-1, 1]) {
    // The orbit: a deep hole, its raised rim, a coal of light; then nostril, cheek arch, jaw, teeth.
    m.ball([s * .078, .2, -.208], [.041, .034, .022], {sides: 18, steps: 12, paint: hole, coat: COAT.cloth}); m.ball([s * .08, .197, -.229], [.009, .006, .005], {sides: 9, steps: 6, paint: c('#ffb347'), coat: COAT.glass, glow: .9});
    m.tube(Array.from({length: 13}, (_, i): V => { const a = i / 12 * Math.PI * 2; return [s * (.08 + .046 * Math.sin(a)), .2 + .036 * Math.cos(a), -.222 + .018 * Math.cos(a) + .022 * Math.max(0, Math.sin(a))]; }), [[0, .012], [.5, .009], [1, .012]], {sides: 9, steps: 36, paint: bone, coat: COAT.horn});
    m.spike([s * .055, .245, -.215], [s * .15, .285, -.15], .02, {paint: bone, coat: COAT.horn, sides: 9, bend: [0, .02, -.02]}); m.ball([s * .022, .04, -.31], [.012, .02, .012], {sides: 10, steps: 7, paint: hole, coat: COAT.cloth});
    m.tube([[s * .115, .15, -.15], [s * .15, .07, -.09], [s * .145, -.03, -.05]], [[0, .028, .02], [.5, .036, .024], [1, .03, .022]], {sides: 13, steps: 18, paint: bone, coat: COAT.horn});
    m.tube([[s * .145, -.03, -.05], [s * .125, -.085, -.13], [s * .045, -.105, -.25]], [[0, .034, .026], [.5, .034, .02], [1, .012, .01]], {sides: 13, steps: 20, paint: bone, coat: COAT.horn});
    for (let i = 0; i < 7; i++) { const t = i / 6, x = s * (.02 + .075 * t), z = -.305 + .13 * t, y = -.03 + .062 * t; m.spike([x, y, z], [x * .97, y - .05 + .012 * (i % 2), z - .006], .0095, {paint: c('#e3d9ba'), coat: COAT.horn, sides: 7}); if (i < 5) m.spike([s * (.045 + .02 * i), -.095, -.24 + .032 * i], [s * (.043 + .02 * i), -.058, -.245 + .032 * i], .008, {paint: c('#d9cfae'), coat: COAT.horn, sides: 6}); }
    m.tube([[s * .15, -.02, -.07], [s * .215, -.12, -.12], [s * .225, -.24, -.23], [s * .18, -.29, -.35]], [[0, .028], [.45, .023], [1, .003]], {sides: 12, steps: 30, paint: (t, a) => bone(t, a).multiplyScalar(1.1), coat: COAT.horn});
    // Short horns along the rim of the crest.
    for (let i = 0; i < 5; i++) { const t = i / 4; m.spike([s * (.14 - .06 * t), .3 + .13 * t, .03 + .26 * t], [s * (.21 - .06 * t), .33 + .16 * t, .09 + .3 * t], .017, {paint: bone, coat: COAT.horn, sides: 8, bend: [0, .02, 0]}); }
  }
  for (let i = 0; i < 7; i++) { const t = i / 6, l = .1 + .1 * Math.sin(Math.PI * (.25 + .6 * t)); m.spike([0, .385 + .1 * t, .08 + .25 * t], [0, .385 + .1 * t + l, .13 + .33 * t], .02, {paint: bone, coat: COAT.horn, sides: 9, bend: [0, 0, -.03]}); }
  return m.done();
}
