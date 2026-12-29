import * as T from 'three';
import {COAT, Morph, type V} from './exoMorph';
import {bank, colour as c, fold, layered, mix, type ReserveHues} from './exoStone';
import {captiveWork} from './captiveBodies';
import {pyramidWork} from './pyramidBodies';
import {reserveRoll, workWidth, type ReserveWork} from './exoReserve';

/** Bodies of the arena, in metres. References: the oval enclosure of a 2025 comic story (two storeys of arched stands,
 * fins of rock behind them, standing stones, a hanging cube of faces under an hourglass) and the desert ring of the 2025
 * animated film (tilted slabs, low sun, huge moon). Sizes, chains and seats are ours: see the doc of the lot. */
const TAU = Math.PI * 2, iron = c('#2a2724'), pit = c('#0d0a09');
const at = (r: number, a: number, y: number): V => [Math.sin(a) * r, y, -Math.cos(a) * r];

/** Everything built along a ring: stands, and the wall of bays behind them. */
function stands(m: Morph, w: ReserveWork, path: number[][], ground: (x: number, z: number) => number, h: ReserveHues) {
  const r = w.ring![2], a0 = w.from! * Math.PI / 180, a1 = w.to! * Math.PI / 180, half = workWidth(w) / 2, tall = w.h!, high = w.kind === 'rampart', first = r < 23, start = path[0], cx = start[0] - Math.sin(a0) * r, cz = start[1] + Math.cos(a0) * r;
  const stone = layered(h.rock, '#e0ad78'), base = ground(start[0], start[1]), on = (q: number, a: number, y: number): V => { const p = at(q, a, base + y); return [p[0] + cx, p[1], p[2] + cz]; };
  bank(m, path, half, ground, high ? 12 : 16, {paint: (t, a) => stone(t * 5, a).multiplyScalar(high ? .8 : 1), coat: COAT.stone, relief: (t, a) => .012 * Math.tanh(6 * Math.sin(t * (high ? 260 : 330))) + .018 * fold(t * 43 + a * 3)});
  const n = Math.round((a1 - a0) * r / (high ? 5.4 : first ? 2.9 : 2.2)), box = (q: number, a: number, y: number, half3: V, o: Parameters<Morph['box']>[2]) => m.box(on(q, a, y), half3, {coat: COAT.stone, worn: m.detail < .7 ? 0 : undefined, ...o, turn: [o.turn?.[0] ?? 0, -a, 0]});
  const inner = r - half, span = (a1 - a0) / n;
  for (let i = 0; i <= n; i++) {
    const a = a0 + span * i, mid = a + span / 2, last = i === n;
    if (m.detail < .3) {
      // The parapet, recesses and roof line remain legible across the pass.
      if (last || (!first && !high)) continue;
      const wide = inner * span / 2;
      if (first) {
        box(inner - .12, mid, tall * .36, [wide - .45, tall * .35, .1], {paint: pit});
        box(inner - .16, mid, tall, [wide, .12, .28], {paint:stone(i, 1)});
      } else {
        box(inner - .3, a, tall * .51, [.5, tall * .52, .55], {paint:stone(i,1),taper:.76});
        box(inner - .12, mid, 9.75, [wide - .55, 1.3, .22], {paint:c('#33150f'),glow:.08});
        box(inner - .9, mid, 11.7, [wide, .3, 1.35], {paint:stone(i * .9,0),turn:[.2,0,0]});
        m.spike(on(r+.6,a,tall-.4),on(r+1.1,a,tall+2.2+1.4*Math.abs(Math.sin(i*1.7))),.34,{paint:stone(i,.8),coat:COAT.stone,sides:7});
      }
      continue;
    }
    if (first) {
      // The wall of the ring: pilasters, round arches with a low red light behind their bars, and a worn coping.
      box(inner - .16, a, tall / 2 - .1, [.3, tall / 2 + .12, .22], {paint: stone(i, 1), taper: .86}); box(inner - .2, a, tall - .02, [.46, .13, .3], {paint: stone(i + 2, 0)});
      if (last) continue;
      const wide = inner * span / 2 - .5, spring = tall * .5;
      box(inner - .06, mid, spring / 2 + .1, [wide, spring / 2, .12], {paint: pit, coat: COAT.stone, ao: 1});
      for (let k = 0; k < 5; k++) { const v = (k + .5) / 5, hw = wide * Math.sqrt(1 - v * v); box(inner - .06, mid, spring + .1 + v * wide * .92, [hw, wide * .095, .12], {paint: pit, coat: COAT.stone, ao: 1}); }
      box(inner - .19, mid, .36, [wide * .8, .2, .012], {paint: c(h.glow), coat: COAT.horn, glow: .3, ao: 1});
      for (let k = 0; k < 9; k++) { const b = Math.PI * (k + .5) / 9, p = on(inner - .2, mid - Math.cos(b) * (wide + .13) / inner, spring + .1 + Math.sin(b) * (wide + .1)); m.box(p, [.13, .21, .13], {worn:m.detail < .7 ? 0 : undefined, paint: stone(k * .7 + i, .4), coat: COAT.stone, turn: [0, -mid, -(b - Math.PI / 2)]}); }
      for (let k = -2; k <= 2; k++) box(inner - .25, mid + k * wide * .36 / inner, spring * .72, [.035, spring * .72, .035], {paint: iron, coat: COAT.metal});
      box(inner - .2, mid, tall + .02, [inner * span / 2, .1, .26], {paint: stone(i * .4, 0)});
    } else if (high) {
      // Two storeys: small arches below, then wide leaning bays under a heavy roof.
      box(inner - .4, a, tall * .5, [.5, tall * .52, .5], {paint: stone(i, 1), taper: .72}); box(inner - .55, a, tall - .7, [.62, .5, 1.1], {paint: stone(i + 1, 0), turn: [.16, 0, 0]});
      if (last) continue;
      const wide = inner * span / 2 - .55;
      box(inner - .1, mid, 9.75, [wide, 1.3, .22], {paint: (t: number) => mix('#120b09', '#5a1c10', t * .5), coat: COAT.stone, glow: .12, ao: 1});
      box(inner - .5, mid, 8, [wide + .1, .22, .5], {paint: stone(i * .3, 0)}); box(inner - .95, mid, 11.7, [wide + .5, .3, 1.35], {paint: stone(i * .9, 0), turn: [.2, 0, 0]});
      box(inner - .9, mid, 8.46, [wide, .24, .07], {paint: stone(i * .6, .2)});
      for (const s of [-1, 1]) { const u = mid + s * wide * .5 / inner; for (let k = 0; k < 4; k++) { const v = k / 3.4; box(inner - .1, u, 5.4 + v * .5, [.55 * Math.sqrt(1 - v * v), .16, .22], {paint: pit, coat: COAT.stone, ao: 1}); } }
      // Outside: buttresses that lean on the wall, and slits between them.
      box(r + half + .5, a, tall * .42, [.75, tall * .44, 1], {paint: stone(i + 3, 1), taper: .6, turn: [.07, 0, 0]}); box(r + half + .1, mid, tall * .62, [.24, 1.5, .24], {paint: pit, coat: COAT.stone, ao: 1}); box(r + half + .15, mid, tall - .9, [inner * span / 2 + .3, .28, .4], {paint: stone(i * .8, 1)});
      m.spike(on(r + .6, a, tall - .4), on(r + 1.1, a, tall + 2.2 + 1.4 * Math.abs(Math.sin(i * 1.7))), .34, {paint: stone(i, .8), coat: COAT.stone, sides: 7, bend: [0, .4, 0]});
    } else {
      // Seats.
      if (last) continue;
      box(inner + .35, mid, tall + .03, [inner * span / 2 - .05, .05, .34], {paint: mix('#5a3b28', '#8d6444', .5 + .5 * Math.sin(i * 2.7)), coat: COAT.horn});
    }
  }
}
/** A shark fin of rock, taller than the wall, bent towards the ring. */
function fin(m: Morph, r: number, tall: number, h: ReserveHues, roll: () => number) {
  const stone = layered(h.rock, '#d79a63'), lean = tall * .24;
  m.tube([[0, -2, -r * .3], [0, tall * .3, -r * .1], [0, tall * .68, lean * .5], [0, tall, lean * 1.35]], [[0, r * .46, r * 1.05], [.28, r * .4, r * .98], [.6, r * .26, r * .66], [.86, r * .13, r * .32], [1, r * .02, r * .05]], {sides: 26, steps: 54, up: [0, 0, 1], coat: COAT.stone,
    paint: (t, a) => stone(t * 1.4, a * .4).multiplyScalar(.72 + .3 * Math.abs(Math.sin(a))), shape: (t, a) => 1 + .05 * fold(a * 3 + t * 6) + .045 * Math.tanh(5 * Math.sin(t * 21 + Math.sin(a) * 2)) - .16 * Math.max(0, Math.cos(a - Math.PI)) * Math.max(0, Math.sin(t * 9 + 1)) ** 8, hollow: (t, a) => .5 + .5 * Math.abs(Math.sin(a)) * (.7 + .3 * t)});
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = r * (.75 + .5 * roll()), s = r * (.1 + .17 * roll()); m.rock([Math.sin(a) * d, s * .3, Math.cos(a) * d], [s, s * .7, s * 1.1], {paint: stone(i, 1), coat: COAT.stone, seed: i}); }
}
/** A standing stone cut with the signs of those who won. */
function stele(m: Morph, r: number, tall: number, h: ReserveHues, seed: number) {
  const stone = layered('#6d5a48', '#b59370');
  m.tube([[0, -.8, 0], [.03, tall * .5, 0], [-.04, tall, .03]], [[0, r, r * .5], [.5, r * .92, r * .44], [.9, r * .8, r * .36], [1, r * .46, r * .2]], {sides: 26, steps: 30, up: [0, 0, -1], coat: COAT.stone, paint: stone, shape: (t, a) => (Math.abs(Math.sin(a)) ** 5 + Math.abs(Math.cos(a)) ** 5) ** -.2 * (1 + .03 * fold(a * 4 + t * 9 + seed) + .02 * Math.tanh(5 * Math.sin(t * 33)))});
  const roll = reserveRoll(seed * 31 + 7);
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(tall * 1.5); i++) for (let k = 0; k < 3; k++) if (roll() > .22) m.box([(k - 1) * r * .42, tall * (.24 + .62 * i / (tall * 1.5)), s * r * (.45 - .1 * i / (tall * 1.5))], [r * (.03 + .13 * roll()), r * (.03 + .06 * roll()), .03], {turn: [0, 0, (roll() - .5) * 1.9], paint: i ? pit : c(h.glow), glow: i ? 0 : .35, coat: COAT.horn});
}
/** The lodge of the elders: a dark ship-like prow over the ring, lit from inside. */
function tribune(m: Morph, w: ReserveWork, h: ReserveHues) {
  const W = w.w! / 2, D = w.d! / 2, tall = w.h!, plate = (t: number, a: number) => mix('#2b2624', '#5e5148', .5 + .5 * Math.sin(t * 7 + a * 3)), hot = c(h.glow);
  m.tube([[-W, tall / 2 - .6, 0], [0, tall / 2 - .6, 0], [W, tall / 2 - .6, 0]], [[0, D, tall / 2 + .6], [1, D, tall / 2 + .6]], {sides: 32, steps: 40, up: [0, 1, 0], paint: layered(h.rock, '#cf9a68'), coat: COAT.stone, shape: (t, a) => (Math.abs(Math.sin(a)) ** 12 + Math.abs(Math.cos(a)) ** 12) ** (-1 / 12) * (1 + .012 * Math.tanh(6 * Math.sin(t * 60)))});
  // Deck lip, three seats, a back wall with one long red window, and two horns that hold the roof.
  m.box([0, tall + .12, D - .5], [W + .3, .16, .8], {paint: plate}); for (let i = -6; i <= 6; i++) m.box([i * W / 6.4, tall * .62, D + .06], [.3, tall * .34, .1], {paint: plate(i, 1), taper: .8});
  m.box([0, tall * .62, D + .03], [W * .93, .55, .05], {paint: hot, glow: .5, coat: COAT.horn});
  for (const x of [-3.6, 0, 3.6]) { const k = x ? .82 : 1; m.box([x, tall + .55 * k, -.6], [.75 * k, .4 * k, .7 * k], {paint: plate(x, 2)}); m.tube([[x, tall + .3, -1.4], [x, tall + 2 * k, -1.6], [x, tall + 3.2 * k, -1.2]], [[0, .8 * k, .16], [.7, .7 * k, .14], [1, .2, .06]], {sides: 14, steps: 12, up: [0, 0, 1], paint: plate, coat: COAT.metal}); for (const s of [-1, 1]) m.spike([x + s * .7 * k, tall + 2 * k, -1.5], [x + s * 1.3 * k, tall + 3.6 * k, -1], .12, {paint: c('#c9b48c')}); }
  m.box([0, tall + 2.1, -D + .5], [W, 2.2, .35], {paint: plate}); m.box([0, tall + 2.7, -D + .9], [W * .78, .5, .06], {paint: hot, glow: .8, coat: COAT.horn});
  for (const s of [-1, 1]) { m.tube([[s * (W - .4), tall, -D + 1], [s * (W + .6), tall + 3.4, -D + 1.6], [s * (W - .6), tall + 6.4, D * .3]], [[0, .7], [.5, .5], [1, .06]], {sides: 12, steps: 20, paint: plate, coat: COAT.metal}); m.tube([[s * (W - 2.6), tall, -D + 1], [s * (W - 2), tall + 4, -D + 1.4], [s * (W - 3), tall + 7.6, D * .2]], [[0, .5], [.5, .36], [1, .05]], {sides: 10, steps: 18, paint: plate, coat: COAT.metal}); }
  m.tube([[-W, tall + 4.3, -D + .8], [0, tall + 5.2, -D + 1.6], [W, tall + 4.3, -D + .8]], [[0, 1.5, .22], [.5, 3.4, .3], [1, 1.5, .22]], {sides: 16, steps: 24, up: [0, 1, 0], paint: plate, coat: COAT.metal});
}
/** A slab of the desert, thrust out of the sand: a red lip, a long back, its under side in the dark. */
function tilt(m: Morph, w: ReserveWork, h: ReserveHues, roll: () => number) {
  const W = w.w! / 2, D = w.d! / 2, tall = w.h!, dun = !!w.form, stone = layered(dun ? '#4a3a2e' : h.rock, dun ? '#94795c' : '#cf8a50'), y = (u: number) => tall * (.06 + .94 * (u + 1) / 2);
  const pts: V[] = [], rows: [number, number, number][] = []; for (let i = 0; i <= 8; i++) { const u = -1 + i / 4, top = y(u), thick = Math.min(top + 1.4, tall * (.42 + .1 * Math.sin(i * 2))); pts.push([u * W, top - thick / 2, 0]); rows.push([i / 8, D * (i === 8 ? .82 : i ? 1 : .7), thick / 2]); }
  m.tube(pts, rows, {sides: 34, steps: 60, up: [0, 1, 0], coat: COAT.stone, paint: (t, a) => stone(t * 2, a).multiplyScalar(Math.cos(a) > 0 ? 1 : .5).lerp(c(dun ? '#6a4a35' : '#9a3f22'), t > .9 ? .5 : .12), shape: (t, a) => (Math.abs(Math.sin(a)) ** 7 + Math.abs(Math.cos(a)) ** 7) ** (-1 / 7) * (1 + .03 * fold(t * 9 + a * 2) + .025 * Math.tanh(6 * Math.sin(t * 38)) * (Math.cos(a) < .7 ? 1 : 0)), hollow: (_, a) => .35 + .65 * Math.max(0, .5 + .5 * Math.cos(a)) ** .5});
  // What it broke when it rose: the skirt that also closes the side under the lip.
  for (let i = 0; i < 26; i++) { const u = -.7 + 1.7 * roll(), s = i % 2 ? 1 : -1, k = tall * (.05 + .1 * roll()), end = i > 17; const x = end ? W * (.98 + .1 * roll()) : u * W, z = end ? (roll() * 2 - 1) * D : s * D * (.98 + .12 * roll()); m.rock([x, k * .5, z], [k * 1.5, k * (1 + .8 * Math.max(0, u)), k * 1.2], {paint: stone(i, 1), coat: COAT.stone, seed: i}); }
}
/** The works that only the arena knows. False when this one belongs to the reserves. */
export function arenaWork(m: Morph, w: ReserveWork, path: number[][], ground: (x: number, z: number) => number, h: ReserveHues, roll: () => number, seed: number) {
  switch (w.kind) {
    case 'tier': case 'rampart': stands(m, w, path, ground, h); return true;
    case 'tribune': tribune(m, w, h); return true;
    case 'blade': fin(m, w.r!, w.h!, h, roll); return true;
    case 'stele': stele(m, w.r!, w.h!, h, seed); return true;
    case 'tilt': tilt(m, w, h, roll); return true;
    case 'kerb': m.rock([0, .3, 0], [w.r! * 1.05, w.h! - .2, w.r!], {paint: layered('#6d5a48', '#b59370'), coat: COAT.stone, seed: seed}); return true;
    case 'pyramid': pyramidWork(m, w.form!); return true;
    default: return captiveWork(m, w, roll, seed);
  }
}

/** Four of the clan, side by side on one bench. `form`: who stands, who leans, who lifts a fist. */
export function crowdBody(form: number, detail: number) {
  const far = detail < .3, m = new Morph(detail), roll = reserveRoll(form * 97 + 5), hides = ['#6d5c3c', '#574f35', '#7c6a4c', '#4b4632', '#6e4d36'], suits = ['#4d4238', '#6b4d2c', '#3a3a38', '#7a6034', '#523126'];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.06 + .14 * (roll() - .5), up = roll() < .28, hide = c(hides[Math.floor(roll() * 5)]), suit = c(suits[Math.floor(roll() * 5)]), lock = c(roll() < .2 ? '#4a4640' : '#15110e'), lean = up ? .02 : .1 + .2 * roll(), hip = up ? .98 : .46, z = up ? -.2 : .12, turn = (roll() - .5) * .5, k = .94 + .14 * roll(), arm = roll();
    const s = (n: number) => n * k, neck: V = [x, hip + s(.74), z - lean], head: V = [x + turn * .1, hip + s(.98), z - lean - .08];
    const mask = roll() < .55, metal = c(['#8b8574', '#6f6a61', '#8a6a3c'][Math.floor(roll() * 3)]), [hx, hy, hz] = head;
    if(far){
      // Keep the pose and colours of each of the four seated or standing
      // spectators. Even the raised fist must not change sides with a new LOD.
      const limb=(from:V,to:V,r:number,paint:T.Color)=>m.tube([from,to],[[0,r],[1,r*.73]],{sides:5,steps:1,up:[1,0,0],paint});
      m.tube([[x,hip-.06,z],neck],[[0,.2,.16],[.73,.34,.19],[1,.28,.14]],{steps:12,sides:8,up:[0,0,1],paint:t=>t<.3?suit:hide});
      m.box([hx,hy,hz+.04],[.18,.21,.21],{paint:lock,taper:.68});
      m.box([hx,hy-.02,hz-.15],[.123,.173,.09],{paint:mask?metal:hide,taper:1.04});
      for(const side of [-1,1]){
        const fist=side>0&&arm>.72;
        limb([x+side*.28,hip+s(.65),z-lean],[x+side*(fist?.4:.33),hip+(fist?1.26:.04),z-lean-(fist?.18:up?.1:.34)],.11,suit);
        if(!up)limb([x+side*.13,hip,z],[x+side*.2,.49,z-.48],.132,hide);
        limb([x+side*.15,hip,z-(up?0:.46)],[x+side*.18,.04,z-(up?0:.49)],.122,suit);
      }
    }else{
    // Waist, deep chest, thick neck; then what each of them wears over it.
    m.tube([[x, hip - .1, z], [x, hip + s(.24), z - lean * .4], [x, hip + s(.5), z - lean * .8], neck, [head[0], head[1] - .04, head[2] + .05]], [[0, .17, .14], [.24, .15, .12], [.5, .25, .17], [.68, .27, .16], [.78, .12, .11], [1, .09, .1]], {sides: 11, steps: 10, up: [0, 0, -1], paint: hide, coat: COAT.skin});
    m.box([x, hip + s(.52), z - lean * .85 - .13], [.17, .12, .05], {paint: suit, coat: COAT.metal, taper: .8, turn: [-lean * .6, 0, 0]}); m.box([x, hip + .03, z - .02], [.19, .05, .16], {paint: suit, coat: COAT.horn}); m.leaf([x, hip + .04, z - .17], [0, up ? -1 : -.35, up ? -.1 : -1], [0, 0, -1], .4, .13, {paint: suit, coat: COAT.horn, both: true, fall: 0});
    // Crown, brow, bare face or metal mask, and the locks thrown back over the shoulders.
    m.ball([hx, hy + .05, hz + .04], [.155, .19, .2], {sides: 11, steps: 7, paint: (t: number) => mix('#3b3423', '#1e1a12', t).lerp(hide, .5), coat: COAT.skin});
    m.ball([hx, hy - .04, hz - .11], [.125, .17, .12], {sides: 10, steps: 7, paint: mask ? metal : (t: number) => t < .5 ? hide.clone().lerp(c('#c9ae84'), .45) : hide, coat: mask ? COAT.metal : COAT.skin, shape: v => 1 - .22 * Math.max(0, -v.y) * Math.abs(v.x)});
    m.box([hx, hy + .05, hz - .215], [.095, .02, .014], {paint: c('#0c0806'), coat: COAT.horn}); if (!mask) for (const q of [-1, 1]) m.spike([hx + q * .05, hy - .12, hz - .2], [hx + q * .035, hy - .23, hz - .23], .022, {paint: c('#d8c8a0')});
    for (let q = 0; q < 10; q++) { const a = -1.75 + q * .39 + Math.PI, u = Math.sin(a), v = -Math.cos(a), l = .42 + .12 * Math.sin(q * 5 + form); m.tube([[hx + u * .13, hy + .1, hz + .05 + v * .16], [hx + u * .21, hy - .04, hz + .06 + v * .25], [hx + u * .2, hy - l, hz + .08 + v * .22]], [[0, .027], [.8, .023], [1, .008]], {sides: 4, steps: 4, paint: lock, coat: COAT.horn}); }
    for (const side of [-1, 1]) {
      const sh: V = [x + side * .33, hip + s(.64), z - lean], fist = side > 0 && arm > .72, knee: V = up ? [x + side * .16, .5, z - .06] : [x + side * .2, .47, z - .5];
      m.ball([sh[0], sh[1] + .03, sh[2]], [.14, .11, .15], {sides: 9, steps: 5, paint: suit, coat: COAT.metal});
      const el: V = fist ? [sh[0] + side * .12, sh[1] + .26, sh[2] - .12] : [sh[0] + side * .1, sh[1] - .32, sh[2] - (up ? .04 : .12)], ha: V = fist ? [sh[0] + side * .04, sh[1] + .6, sh[2] - .18] : up ? [sh[0] + side * .06, sh[1] - .64, sh[2] - .1] : [knee[0] + side * .02, knee[1] + .1, knee[2] + .06];
      m.tube([sh, el, ha], [[0, .09], [.25, .085], [.48, .055], [.68, .078], [1, .042]], {sides: 7, steps: 7, paint: (t: number) => t > .55 && t < .9 ? suit : hide}); m.ball(ha, [.06, .07, .06], {sides: 7, steps: 4, paint: hide});
      m.tube([[x + side * .13, hip, z], knee, [knee[0], .06, up ? z : z - .46]], [[0, .14], [.3, .13], [.5, .085], [.7, .1], [1, .055]], {sides: 8, steps: 8, up: [1, 0, 0], paint: (t: number) => t > .6 ? suit : hide}); m.box([knee[0], .05, (up ? z : z - .46) - .07], [.07, .05, .15], {paint: suit, coat: COAT.horn});
    }
    }
    if (arm > .5 && arm < .6) { m.tube([[x + .46, 0, z - .4], [x + .46, 2.5, z - .4]], [[0, .018], [1, .016]], {sides: 5, steps: 1, paint: c('#6b6257'), coat: COAT.metal}); m.leaf([x + .46, 2.45, z - .4], [0, 1, 0], [0, 0, -1], .42, .06, {paint: c('#a7a49a'), coat: COAT.metal, both: true, fall: 0}); }
  }
  return m.done();
}
/** The hanging cube: a dark frame for six faces a side, hooks, and the cage of the hourglass over it. `S`: half its edge. */
export const CUBE = {half: 2.3, y: 9.6, glass: 2.9};
export function cubeBody(detail: number) {
  const m = new Morph(detail), S = CUBE.half, plate = (t: number, a: number) => mix('#1c1a19', '#4d4640', .5 + .5 * Math.sin(t * 8 + a * 3)), brass = (t: number, a: number) => mix('#5e4526', '#b98f4c', .5 + .5 * Math.sin(t * 9 + a * 2));
  m.box([0, 0, 0], [S - .1, S - .1, S - .1], {paint: pit, coat: COAT.metal});
  for (const y of [-1, 1]) { for (const s of [-1, 1]) { m.box([0, y * S, s * S], [S + .22, .2, .22], {paint: plate}); m.box([s * S, y * S, 0], [.22, .2, S + .22], {paint: plate}); } m.box([0, y * (S + .12), 0], [S * .94, .1, S * .94], {paint: plate(y, 1)}); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { m.box([x * S, 0, z * S], [.24, S, .24], {paint: plate}); m.spike([x * S, -S, z * S], [x * S * .82, -S - 1.3, z * S * .82], .2, {paint: c('#8f8a80'), coat: COAT.metal}); m.tube([[x * S, S + .1, z * S], [x * (S + .5), S + .7, z * (S + .5)]], [[0, .16], [1, .1]], {sides: 7, steps: 2, paint: brass, coat: COAT.metal}); }
  for (const [u, v] of [[0, 1], [1, 0]]) for (const s of [-1, 1]) { const put = (a: number, y: number, ha: number, hy: number) => m.box([(u ? s * (S - .02) : a), y, (v ? s * (S - .02) : a)], u ? [.1, hy, ha] : [ha, hy, .1], {paint: plate(a, y)}); for (const a of [-S / 3, S / 3]) put(a, 0, .06, S - .2); put(0, 0, S - .2, .06); }
  // Hourglass: two domed plates on four turned posts, on short feet, as the panel shows it.
  const y0 = S + .55, H = CUBE.glass; for (const [y, up] of [[y0, 1], [y0 + H, -1]] as const) m.turned([0, y, 0], up > 0 ? [[.02, -.16], [1.02, -.16], [1.08, -.02], [.94, .1], [.02, .12]] : [[.02, -.12], [.94, -.1], [1.08, .02], [.86, .2], [.44, .36], [.02, .4]], {sides: 30, paint: brass, coat: COAT.metal});
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4, x = Math.sin(a) * .88, z = Math.cos(a) * .88; m.turned([x, y0, z], [[.09, 0], [.12, .2], [.06, .4], [.06, H / 2 - .2], [.11, H / 2], [.06, H / 2 + .2], [.06, H - .4], [.12, H - .2], [.09, H]], {sides: 9, paint: brass, coat: COAT.metal}); m.spike([x, y0 - .1, z], [x * 1.25, S + .02, z * 1.25], .1, {paint: brass(i, 1), coat: COAT.metal}); }
  return m.done();
}
/** One chain from a hook of the cube to the top of the wall, with the sag of its own weight. */
export function chainBody(to: V, sag: number, detail: number) {
  const m = new Morph(detail), long = Math.hypot(...to), links = detail < .3 ? 0 : Math.round(long / .62), at = (t: number): V => [to[0] * t, to[1] * t - sag * 4 * t * (1 - t), to[2] * t];
  if (!links) return m.tube([0, .25, .5, .75, 1].map(at), [[0, .07], [1, .07]], {sides: 5, steps: 12, paint: iron, coat: COAT.metal}).done();
  const side = new T.Vector3(to[2], 0, -to[0]).normalize(), up = new T.Vector3();
  for (let i = 0; i < links; i++) {
    const a = new T.Vector3(...at(i / links)), b = new T.Vector3(...at((i + 1) / links)), mid = a.clone().lerp(b, .5), way = b.sub(a).normalize(), wide = i % 2 ? side : up.crossVectors(way, side).normalize();
    m.tube(Array.from({length: 9}, (_, k): V => { const q = k / 8 * TAU; const p = mid.clone().addScaledVector(way, Math.cos(q) * .42).addScaledVector(wide, Math.sin(q) * .17); return [p.x, p.y, p.z]; }), [[0, .055], [1, .055]], {sides: 5, steps: 9, paint: (t: number) => mix('#24201d', '#5d4d3c', t), coat: COAT.metal});
  }
  return m.done();
}
/** A disc of the floor: the grid that burns, and its kerb. */
export function grateBody(r: number, detail: number) {
  const m = new Morph(detail), bar = (t: number, a: number) => mix('#171412', '#3d3026', .5 + .5 * Math.sin(t * 13 + a));
  m.turned([0, 0, 0], [[r + .3, -.1], [r + .28, .05], [r, .06], [r - .05, .01]], {sides: 44, paint: bar, coat: COAT.stone}); m.turned([0, -.02, 0], [[r, .02], [.02, .02]], {sides: 40, paint: pit, coat: COAT.stone});
  for (let i = -6; i <= 6; i++) { const x = i * r / 6.6, l = Math.sqrt(r * r - x * x); m.box([x, .025, 0], [.07, .03, l], {paint: bar(i, 1)}); } for (const q of [.4, .78]) m.turned([0, 0, 0], [[r * q + .07, .03], [r * q + .05, .065], [r * q - .05, .065], [r * q - .07, .03]], {sides: 34, paint: bar, coat: COAT.stone});
  return m.done();
}
/** A fire bowl on a bent iron foot. */
export function bowlBody(detail: number) {
  const m = new Morph(detail), metal = (t: number, a: number) => mix('#241f1c', '#6a5138', .5 + .5 * Math.sin(t * 9 + a * 3));
  m.turned([0, 1.5, 0], [[.06, -.2], [.4, -.1], [.62, .16], [.66, .32], [.56, .32], [.4, .1], [.02, .06]], {sides: 18, paint: metal, coat: COAT.metal}); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; m.tube([at(.46, a, 1.6), at(.24, a, .9), at(.6, a, -.1)], [[0, .06], [.5, .05], [1, .08]], {sides: 6, steps: 9, paint: metal, coat: COAT.metal}); }
  for (let i = 0; i < 6; i++) m.ball([Math.sin(i * 2.4) * .26, 1.66, Math.cos(i * 2.4) * .26], [.17, .1, .15], {sides: 6, steps: 4, paint: mix('#1a1210', '#ff7a2c', .4), glow: .4, coat: COAT.horn}); return m.done();
}
