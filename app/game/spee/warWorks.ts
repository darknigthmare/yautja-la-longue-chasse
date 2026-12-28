import {COAT, Morph} from './exoMorph';
import {METAL, STONE, basalt, bone, bronze, door, mass, sides, slit, tusk} from './cityBodies';
import {beastSkull} from './exoReserveBodies';
import {colour as c, mix} from './exoStone';

/** The stronghold of the rival clan, in the language of the first city: battered masonry, heavy slabs that overhang, bronze
 * teeth, blades of stone, great tusks at the gates. Levels, gates and thickness are those of the siege (`warSiege.json`). */
export type Rampart = {lanes: readonly number[]; half: number; z: number; high: number; thick: number; gap: number};
const {sin, cos, PI, abs} = Math, TAU = PI * 2;
const skullBone = (t: number, a: number) => mix('#5e5240', '#c9bb98', .5 + .35 * sin(t * 9 + a * 2) + .15 * sin(t * 31));
/** A beast's skull on its bronze plate, brow towards +z. */
function trophy(m: Morph, x: number, y: number, z: number, r: number) {
  const from = m.mark; beastSkull(m, [0, 0, 0], r, skullBone); m.pose(from, x, y, z + r * .95, .42, PI);
  m.box([x, y, z + .12], [r * 1.15, r * 1.25, .16], {paint: bronze(x), ...METAL, turn: [0, 0, PI / 4]});
}
/** A tower: battered shaft in two parts, balcony of bronze, one slanted slab over it. */
function tower(m: Morph, x: number, z: number, high: number, lean: number) {
  const r = 2.3, up = high + 5.4; mass(m, x, z, r + .35, r + .5, -.6, high * .52, 1, x, .35); m.box([x, (high * .5 + up) / 2, z], [r, (up - high * .5) / 2, r + .1], {paint: basalt(x + 2), ...STONE, taper: .86});
  for (const s of [-1, 1]) for (const e of [-1, 1]) m.box([x + s * r * .8, high * .62, z + e * r * .86], [.34, high * .66, .36], {paint: basalt(s + e * 2 + x), ...STONE, taper: .8});
  m.box([x, high + .9, z], [r * 1.32, .24, r * 1.36], {paint: basalt(x + 5), ...STONE}); m.box([x, high + 1.2, z], [r * 1.24, .07, r * 1.28], {paint: bronze(x), ...METAL});
  sides(r * 1.24, r * 1.28, 1.15, p => m.box([x + p.x, high + 1.75, z + p.z], [.07, .55, .07], {paint: bronze(p.x), ...METAL})); sides(r * 1.24, r * 1.28, 9, p => m.box([x + p.x, high + 2.3, z + p.z], p.nx ? [.08, .07, r * 1.3] : [r * 1.26, .07, .08], {paint: bronze(p.z), ...METAL}));
  sides(r * .88, r * .9, r * 1.05, p => slit(m, {...p, x: p.x + x, z: p.z + z}, high + 3.2, .9, 1, true)); slit(m, {x, z: z + r + .55, nx: 0, nz: 1}, high * .3, 1.2, 1, x % 3 > 0);
  m.box([x, up + .42, z], [r * 1.42, .36, r * 1.38], {paint: basalt(x + 1), ...STONE, turn: [0, 0, lean]}); m.box([x, up + .06, z], [r * 1.3, .08, r * 1.27], {paint: bronze(x + 1), ...METAL, turn: [0, 0, lean]});
  for (const e of [-1, 1]) tusk(m, [x + e * r * .9, up + .5, z + r * .9], [x + e * r * 1.35, up + 2, z + r * 1.1], [x + e * r * .7, up + 3.5, z + r * .6], .26, c('#7a5228'));
}
export function rampartBody({lanes, half, z, high, thick, gap}: Rampart) {
  const m = new Morph(1), d = thick / 2, face = z + d, edges = [-half, ...lanes.flatMap(x => [x - gap, x + gap]), half];
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i], b = edges[i + 1], x = (a + b) / 2, w = (b - a) / 2;
    // Three courses, each a hand further back; the walk on top stays level for the shooters.
    m.box([x, 1.5, z + .7], [w, 2.1, d + .75], {paint: basalt(i + 1), ...STONE, taper: .985}); m.box([x, 3.68, z + .62], [w, .16, d + .78], {paint: basalt(i + 3), ...STONE});
    for (let u = a, k = 0; u < b - .3; k++) { const l = Math.min(b - u, 2.1 + 1.5 * abs(sin(k * 4.7 + i * 2 + x))), low = 1.15 + .5 * abs(sin(k * 2.9 + i)); m.box([u + l / 2, low / 2 - .1, face + 1.5], [l / 2 - .035, low / 2 + .1, .2], {paint: basalt(k * 1.9 + i * 1.1), ...STONE, worn: .07}); m.box([u + l / 2 + (k % 2 ? .3 : -.3), (low + 3.42) / 2, face + 1.42], [l / 2 - .035, (3.42 - low) / 2 - .02, .16], {paint: basalt(k * 2.7 + i * .7 + 3), ...STONE, worn: .07}); u += l; }
    m.box([x, 5.4, z], [w, 1.75, d], {paint: basalt(i + 2), ...STONE}); m.box([x, 7.2, z + .06], [w, .1, d + .08], {paint: bronze(i), ...METAL});
    m.box([x, 8.75, z], [w, 1.5, d - .06], {paint: basalt(i + 4), ...STONE}); m.box([x, high - .4, z + .14], [w, .4, d + .5], {paint: basalt(i + 5.4), ...STONE}); m.box([x, high - .9, z + .08], [w, .08, d + .2], {paint: bronze(i + 2), ...METAL});
    const n = Math.max(1, Math.round(w * 2 / 5.4));
    for (let k = 0; k < n; k++) {
      const px = a + (k + .5) * (b - a) / n, step = (b - a) / n;
      // A blade of stone, its bronze edge, and between two blades a slit or a trophy.
      m.box([px - step / 2 + .3, high * .42, face + .5], [.36, high * .44, .72], {paint: basalt(k * 1.7 + i), ...STONE, taper: .72}); m.box([px - step / 2 + .3, high * .5, face + 1.02], [.09, high * .3, .06], {paint: bronze(k + i), ...METAL, taper: .7, turn: [-.03, 0, 0]});
      if (k % 3 === 1) trophy(m, px + .3, 9.1, face, .62); else slit(m, {x: px + 1.4, z: face - .02, nx: 0, nz: 1}, 9, .62, 1.1, (k + i) % 4 !== 0);
      for (const o of [-1.2, 0, 1.2]) m.box([px + o, 5.5, face + .04], [.5, 1.3, .08], {paint: basalt(k + o * 3 + i), ...STONE, worn: .05}); }
    // Teeth of bronze along the walk, and a row of long spines bent outwards.
    for (let t = a + 1; t < b - .4; t += 1.9) { m.box([t, high + .42, face + .42], [.5, .52, .2], {paint: bronze(t), ...METAL, taper: .5}); if (Math.round(t) % 2 === 0) m.spike([t + .9, high - .5, face + .5], [t + .9, high + .2, face + 2.1], .13, {paint: c('#4a3626'), coat: COAT.horn, bend: [0, -.35, .2]}); }
    m.box([x, high + .1, z - d + .3], [w, .16, .3], {paint: basalt(i + 6), ...STONE});
  }
  for (const x of lanes) {
    // The gate: jambs, a lintel of one stone, two tusks that cross it, the skull of a great beast over the way in.
    m.box([x, high - 1.15, z], [gap + .1, 1.15, d - .05], {paint: basalt(x), ...STONE}); m.box([x, 9.0, face + .1], [gap + 1.5, .72, .62], {paint: basalt(x + 3), ...STONE, taper: .95}); m.box([x, 8.34, face + .34], [gap + 1.1, .1, .5], {paint: bronze(x), ...METAL}); m.box([x, high + .1, face + .2], [gap + .6, .3, .7], {paint: basalt(x + 7), ...STONE});
    for (const s of [-1, 1]) {
      m.box([x + s * (gap + .62), 4.1, face + .2], [.66, 4.7, .6], {paint: basalt(x + s), ...STONE, taper: .84}); m.box([x + s * (gap + .02), 4, face + .5], [.08, 4.2, .1], {paint: bronze(x + s), ...METAL});
      tusk(m, [x + s * (gap + 1.5), -.3, face + 1.5], [x + s * (gap + 1.75), 6.4, face + 1.75], [x + s * 1.35, 11.2, face + .9], .52, c('#9c7f55')); m.turned([x + s * (gap + 1.55), 1.1, face + 1.55], [[.66, -.18], [.74, 0], [.66, .18]], {sides: 14, paint: bronze(s)});
      for (let i = 0; i < 4; i++) m.box([x + s * (1 + i * .95), 9.05, face + .74], [.3, .3, .06], {paint: bronze(i + x), ...METAL, turn: [0, 0, PI / 4]});
      tower(m, x + s * (gap + 3.9), z + .4, high, s * .16);
    }
    trophy(m, x, 10.5, face + .5, 1.15);
  }
  return m.done();
}
/** The keep: storeys set back like the great pyramid, crowned by horns. Its gate looks to +z. */
export function keepBody(half: number, high: number, deep: number, front: number) {
  const m = new Morph(1), z = front - deep / 2; let low = -1;
  ([[1, .8, .42, 0], [.7, .62, .76, 2.2], [.4, .4, 1.12, 4]] as const).forEach(([w, d, top, back], i) => {
    const W = half * w, D = deep / 2 * (i ? d : 1), H = high * top, mid = z - back, base = Math.max(0, low);
    for (let k = 0; k < 3; k++) { const y0 = k ? base + (H - base) * k / 3 : low, y1 = base + (H - base) * (k + 1) / 3, q = k * .28; m.box([0, (y0 + y1) / 2, mid], [W - q, (y1 - y0) / 2, D - q], {paint: basalt(i * 1.9 + k * .8), ...STONE, taper: .995}); m.box([0, y1 - .16, mid], [W - q + .2, .16, D - q + .2], {paint: basalt(i + k + 4), ...STONE}); }
    m.box([0, H + .05, mid], [W + .2, .22, D + .25], {paint: basalt(i + 2.4), ...STONE}); m.box([0, H - .42, mid], [W + .06, .08, D + .08], {paint: bronze(i), ...METAL});
    sides(W, D, 4.1, (p, k, side) => {
      if (side === 0) return; const gate = !i && side === 1 && abs(p.x) < 6; if (gate) return;
      if (k % 2) m.box([p.x + p.nx * .3, (base + H) / 2, mid + p.z + p.nz * .3], p.nx ? [.5, (H - base) * .48, .5] : [.5, (H - base) * .48, .5], {paint: basalt(k * 1.3 + i), ...STONE, taper: .7});
      else { slit(m, {...p, z: p.z + mid}, base + (H - base) * .46, (H - base) * .13, 1.3, (k + i) % 3 > 0); if (side === 1 && k % 4 === 0) slit(m, {...p, x: p.x + 1.1, z: p.z + mid}, base + (H - base) * .46, (H - base) * .08, 1.1, true); }
      if (side === 1) m.box([p.x, H + .62, mid + D - .1], [.8, .55, .3], {paint: bronze(k + i), ...METAL, taper: .5});
    });
    for (const s of [-1, 1]) { tusk(m, [s * W * .96, H, mid + D * .9], [s * (W + 1.6), H + 2.6, mid + D * .95], [s * W * .84, H + 5.4 - i * .4, mid + D * .6], .55, c('#7a5228')); if (!i) for (let k = 0; k < 3; k++) tusk(m, [s * (9 + k * 9.5), -.3, front + 1], [s * (9.4 + k * 9.5), H * .55, front + 1.7], [s * (8.2 + k * 9.5), H * 1.12, front - .2], .5 - .06 * k, bone.clone().multiplyScalar(.62)); }
    low = H;
  });
  // The mouth of the temple, turned to the field.
  const from = m.mark; door(m, -.3, 2.7, 7, 1.2); m.pose(from, 0, 0, front, 0, PI);
  for (const s of [-1, 1]) tusk(m, [s * 6, -.4, front + 1.7], [s * 6.3, 7.4, front + 2.1], [s * 1.6, 12.6, front + .5], .8, c('#9c7142')); trophy(m, 0, 10, front + .3, 1.5);
  for (let i = 0; i < 9; i++) { const u = i / 4 - 1; tusk(m, [u * half * .3, high * 1.12, z - 4], [u * half * .33, high * 1.12 + 2, z - 3.4], [u * half * .3, high * 1.12 + 4.4 - 2 * abs(u), z - 4.2], .4, c('#5d5347')); }
  return m.done();
}
/** The camp of the war party: hides drawn over great ribs, racks of spears, a hearth. */
export function campBody(tents: readonly (readonly number[])[], racks: readonly number[], fire: readonly [number, number]) {
  const m = new Morph(1), hide = (t: number, a: number) => mix('#33261b', '#7d6549', .46 + .26 * sin(t * 5 + a * 2.3) + .16 * sin(a * 9 - t * 7) + .1 * sin(t * 41)), wood = (t: number, a = 0) => mix('#2c1f16', '#6e5138', .5 + .35 * sin(t * 47 + a * 3) + .15 * sin(a * 7));
  tents.forEach(([x, z], n) => {
    // Eight ribs meet over the smoke hole; the hide sags between them and ends in rags.
    m.tube([[x, -.05, z], [x, 1.5, z], [x, 3.4, z], [x, 4.5, z]], [[0, 3.05], [.34, 2.5], [.76, 1.05], [1, .34]], {sides: 72, steps: 40, up: [0, 0, 1], coat: COAT.cloth, paint: hide, shape: (t, a) => 1 - .1 * (1 - t * .6) * abs(sin(a * 4)) ** .7 + .012 * sin(a * 23 + t * 30) + .02 * sin(t * 13 + a * 5 + n), hollow: (t, a) => .5 + .5 * (1 - abs(sin(a * 4))) * (1 - .4 * t)});
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8, X = (r: number) => x + sin(q) * r, Z = (r: number) => z + cos(q) * r; tusk(m, [X(3.12), -.3, Z(3.12)], [X(2.56), 2.4, Z(2.56)], [X(-.62), 6 + .3 * sin(i * 3), Z(-.62)], .13, c('#8d7a5b')); m.box([X(3.5), .12, Z(3.5)], [.05, .3, .05], {paint: wood(i), coat: COAT.bark, turn: [.4 * cos(q), 0, -.4 * sin(q)]}); m.tube([[X(3.5), .32, Z(3.5)], [X(3.0), 1.1, Z(3.0)]], [[0, .018], [1, .018]], {sides: 5, steps: 2, paint: c('#6b5a42')}); }
    for (const [y, r] of [[4.35, .42], [2.55, 2.1]]) m.turned([x, y, z], [[r * .98, -.06], [r * 1.05, 0], [r * .98, .06]], {sides: 32, paint: c('#5a4630'), coat: COAT.bark});
    // The way in looks at the wall, between two tusks, under the skull of a prey.
    m.tube([[x, -.1, z - 2.1], [x, -.1, z - 3.25]], [[0, 1.12, 2.4], [1, 1.02, 2.3]], {sides: 26, steps: 8, up: [0, 1, 0], coat: COAT.cloth, paint: hide}); m.box([x, .98, z - 3.24], [.62, .98, .03], {paint: c('#080605'), ao: 1});
    for (const s of [-1, 1]) { tusk(m, [x + s * 1.2, -.3, z - 3.4], [x + s * 1.35, 1.6, z - 3.6], [x + s * .34, 2.85, z - 3.4], .15, c('#a8926c')); m.leaf([x + s * .66, 2.0, z - 3.3], [s * .12, -1, -.03], [0, 0, -1], 1.9, .24, {paint: t => hide(t, s), coat: COAT.cloth, fall: 0, fold: .5, rows: 8, wave: .05, both: true, ao: .8}); }
    const from = m.mark; beastSkull(m, [0, 0, 0], .34, skullBone); m.pose(from, x, 2.62, z - 3.5, -.3, 0);
  });
  for (const x of racks) {
    for (const s of [-1, 1]) { m.tube([[x + s * 1.15, -.2, 9.7], [x + s * .98, 1.72, 9.2]], [[0, .07], [1, .055]], {sides: 9, steps: 8, paint: wood, coat: COAT.bark, shape: (t, a) => 1 + .08 * sin(t * 19 + a * 3)}); m.tube([[x + s * 1.1, -.2, 8.7], [x + s * .98, 1.72, 9.25]], [[0, .06], [1, .05]], {sides: 9, steps: 6, paint: wood, coat: COAT.bark}); m.turned([x + s * .99, 1.5, 9.24], [[.1, -.07], [.115, 0], [.1, .07]], {sides: 12, paint: c('#7a6547'), coat: COAT.bark}); }
    m.tube([[x - 1.3, 1.5, 9.24], [x + 1.3, 1.5, 9.24]], [[0, .05], [1, .05]], {sides: 9, steps: 10, paint: wood, coat: COAT.bark});
    for (let i = 0; i < 4; i++) { const u = x - .75 + i * .5; m.tube([[u, 0, 9.95], [u + .03 * sin(i * 3), 1.3, 9.42], [u, 2.55, 8.98]], [[0, .021], [.5, .024], [1, .019]], {sides: 10, steps: 20, paint: (t, a) => t > .4 && t < .56 ? mix('#2b1c14', '#5b3b28', .5 + .5 * sin(t * 260)) : wood(t * 1.4, a), coat: COAT.bark}); m.tube([[u, 2.5, 9.0], [u, 2.62, 8.95]], [[0, .032], [1, .026]], {sides: 10, steps: 3, paint: bronze(i), ...METAL}); for (const s of [1, -1]) m.leaf([u, 2.6, 8.96], [0, 1, -.36], [0, .36 * s, s], .44, .085, {paint: t => mix('#6f7373', '#c3c6c0', .25 + .6 * t), coat: COAT.metal, fall: 0, fold: -.12, rows: 6, ao: .95}); }
  }
  // Hearth: broken stones, charred logs, embers.
  const [fx, fz] = fire; for (let i = 0; i < 11; i++) { const a = i * TAU / 11, r = .23 + .06 * sin(i * 5); m.rock([fx + .92 * sin(a), r * .45, fz + .92 * cos(a)], [r * 1.2, r * .85, r], {paint: basalt(i * 1.3), ...STONE, seed: i * 7}); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; m.tube([[fx + .78 * sin(a), .08, fz + .78 * cos(a)], [fx - .1 * sin(a), .42, fz - .1 * cos(a)]], [[0, .08], [1, .06]], {sides: 10, steps: 8, paint: t => mix('#4a3322', '#0d0a08', Math.min(1, t * 2.2)), coat: COAT.bark, shape: (t, b) => 1 + .1 * sin(b * 5 + t * 17)}); }
  m.turned([fx, .02, fz], [[.62, 0], [.4, .1], [0, .14]], {sides: 18, paint: c('#ff5a18'), glow: .5, coat: COAT.stone}); return m.done();
}
/** What earlier assaults left: `form` picks a stone, a broken spear, a split shield, bones, a row of sharpened stakes or an outcrop. Lies on y = 0. */
export function debrisBody(form: number) {
  const m = new Morph(1);
  if (form < 3) return m.rock([0, .18, 0], [1, .74, .86], {paint: basalt(form * 2.1 + 1), ...STONE, seed: form * 17 + 3}).done();
  if (form === 3) { m.tube([[-.05, -.25, 0], [.12, .9, .1], [.34, 1.7, .22]], [[0, .035], [1, .03]], {sides: 8, steps: 8, paint: (t, a) => mix('#33241a', '#7a5a3c', .5 + .5 * sin(t * 40 + a * 3)), coat: COAT.bark}); for (let i = 0; i < 4; i++) m.spike([.33, 1.66, .21], [.38 + .05 * sin(i * 2), 1.86 + .05 * i, .24 + .05 * cos(i * 2)], .015, {paint: c('#8a6a48'), sides: 4}); m.tube([[.6, .03, -.3], [1.6, .05, .1]], [[0, .03], [1, .03]], {sides: 8, steps: 4, paint: c('#5c4230'), coat: COAT.bark}); m.leaf([1.55, .05, .08], [1, .02, .38], [0, 1, 0], .52, .12, {paint: mix('#5b5f5f', '#a4a7a2', .4), coat: COAT.metal, fold: .2, fall: 0, rows: 5, both: true}); return m.done(); }
  if (form === 4) { m.tube([[0, .05, 0], [0, .16, 0]], [[0, .62], [.3, .66], [.7, .6], [1, .18]], {sides: 28, steps: 10, up: [0, 0, 1], paint: (t, a) => mix('#3f2f22', '#86673f', .5 + .5 * sin(a * 6 + t * 5)), ...METAL, shape: (t, a) => 1 - .5 * Math.max(0, cos(a - .6)) ** 12}); m.turned([0, .2, 0], [[.2, -.05], [.16, .06], [.02, .12]], {sides: 16, paint: bronze(2)}); return m.done(); }
  // An outcrop: slabs of the same bed, split and tipped one way.
  if (form > 6) { const lean = .16 + .1 * form - .7; for (let i = 0; i < 9; i++) { const a = i * 2.4 + form, r = .28 * Math.sqrt(i), h = 1.25 - .1 * i + .3 * sin(i * 5 + form); m.box([r * sin(a) * 1.5, h * .5 - .5, r * cos(a)], [.4 + .16 * sin(i * 3 + form), h * .5 + .5, .3 + .12 * cos(i * 4 + form)], {paint: basalt(i * 1.3 + form), ...STONE, taper: .62 + .2 * abs(sin(i * 7)), turn: [lean * .6 + .1 * sin(i * 9), a * .3, lean + .14 * sin(i * 11)], worn: .06}); } for (let i = 0; i < 4; i++) m.rock([1.3 * sin(i * 1.7 + form), .05, 1.1 * cos(i * 1.7 + form)], [.34, .26, .3], {paint: basalt(i + form), ...STONE, seed: i + form * 9, fine: .7}); return m.done(); }
  if (form === 6) {
    const bark = (t: number, a: number) => t > .84 ? mix('#8a6a48', '#c0a076', .5 + .5 * sin(a * 9)) : mix('#241a13', '#5d4532', .5 + .3 * sin(t * 31 + a * 4) + .2 * sin(a * 11));
    m.tube([[-1.7, .5, 0], [0, .56, .02], [1.7, .48, 0]], [[0, .1], [1, .085]], {sides: 9, steps: 8, paint: bark, coat: COAT.bark, shape: (t, a) => 1 + .07 * sin(t * 23 + a * 3)});
    for (let i = 0; i < 6; i++) { const x = -1.35 + i * .54, s = i % 2 ? 1 : -1; m.tube([[x, -.2, -.62 * s], [x + .04 * s, .72, .14 * s], [x + .1 * sin(i * 3), 1.62 + .2 * sin(i * 5), .92 * s]], [[0, .085], [.8, .07], [1, .004]], {sides: 8, steps: 9, paint: bark, coat: COAT.bark, shape: (t, a) => 1 + .08 * sin(t * 17 + a * 2 + i)}); m.turned([x, .54, .02], [[.125, -.09], [.14, 0], [.125, .09]], {sides: 12, paint: c('#6f5a3e'), coat: COAT.cloth}); }
    return m.done();
  }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.tube([[s * .05, .1, i * .17], [s * .32, .34 - .02 * i, i * .17 + .03], [s * .36, -.05, i * .17 + .08]], [[0, .028], [1, .012]], {sides: 7, steps: 12, paint: skullBone, coat: COAT.horn}); m.tube([[0, .1, -.12], [0, .13, .4], [0, .06, .95]], [[0, .05], [1, .025]], {sides: 8, steps: 16, paint: skullBone, coat: COAT.horn, shape: t => 1 + .3 * sin(t * 60)}); return m.done();
}
