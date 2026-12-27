import * as T from 'three';
import {METAL, STONE, bone, bronze, tusk} from './cityBodies';
import {COAT, Morph, type V} from './exoMorph';
import {beastSkull} from './exoReserveBodies';
import {colour as c, mix} from './exoStone';
import {warMatter} from './WarField';

/** The place where prizes are cleaned, in metres: a slab worn by hands, vials, a roll of tools, the prizes of others on the wall. */
const {sin, cos, PI, abs, max} = Math, TAU = PI * 2;
/** Matter of small things: the grain of the war field, thirty times finer, with metal that shines. */
export const benchMatter = () => warMatter({grain: 34, bump: .055, rough: .82, sculpted: true, shine: true});
const wood = (t: number, a = 0) => mix('#24170f', '#6b4a32', .5 + .3 * sin(t * 37 + a * 3) + .2 * sin(a * 9 + t * 5));
const iron = (k: number) => mix('#2a2625', '#5d544d', .5 + .4 * sin(k * 3.7));
const old = (t: number, a: number) => mix('#5a4a35', '#c4b28d', .5 + .3 * sin(t * 11 + a * 2) + .2 * sin(t * 43 + a));
const cord = (t: number) => mix('#2d1c12', '#6e4a2f', .5 + .5 * sin(t * 90));
const steel = (t: number) => mix('#6c7274', '#c2c8c6', .35 + .5 * t + .1 * sin(t * 70));

/** Bench, slab and all that does not move. `top`: level of the bench. */
export function benchBody(top: number) {
  const m = new Morph(1), low = top - .03;
  // The bench: three heavy planks of dark metal in a frame of bronze, on tusks.
  for (let i = 0; i < 3; i++) m.box([0, low - .05, -.285 + i * .285], [1.14, .05, .138], {paint: iron(i * 1.9), ...METAL, worn: .012});
  for (const s of [-1, 1]) {
    m.box([0, low - .055, s * .445], [1.19, .062, .03], {paint: bronze(s), ...METAL, worn: .01}); m.box([s * 1.17, low - .055, 0], [.035, .064, .44], {paint: bronze(s + 3), ...METAL, worn: .01});
    for (let i = 0; i < 15; i++) m.ball([-1.1 + i * .157, low - .055, s * .474], [.013, .013, .007], {paint: c('#b98a50'), sides: 10, steps: 5, coat: COAT.metal});
    for (const e of [-1, 1]) { tusk(m, [e * 1.0, 0, s * .34], [e * 1.12, .5, s * .4], [e * .92, low - .08, s * .33], .055, c('#6b573f')); m.turned([e * .925, low - .15, s * .33], [[.05, -.03], [.058, 0], [.05, .03]], {sides: 16, paint: bronze(e)}); }
  }
  // The slab: grey stone, chipped at the rim, stained, with a gutter that leads the blood to a hole.
  const chip = (a: number) => { let k = 1.08; for (let i = 0; i < 9; i++) { const d = cos(a - i * TAU / 9 - .16 * sin(i * 5)); if (d > .2) k = Math.min(k, (.95 + .045 * sin(i * 7)) / d); } return k + .005 * sin(a * 23) + .004 * sin(a * 41); }, stain = (r: number, a: number) => { const x = r * sin(a), z = r * cos(a); return .5 + .3 * sin(x * 17 + 2.2 * sin(z * 13)) + .2 * sin(z * 29 - x * 11); }, from = m.mark;
  const stone = (r: number, a: number) => mix('#4a4541', '#26221f', .5 + .25 * sin(r * sin(a) * 31 + 2) + .2 * sin(r * cos(a) * 43 + r * sin(a) * 19)).lerp(c('#1f0504'), .95 * T.MathUtils.smoothstep(stain(r, a), .42, .8) * (1 - r * 1.2));
  const ring = (r: number, y: number, k = 1) => ({r, y, k}), rows = [ring(0, .014), ring(.05, .0138), ring(.1, .0136), ring(.15, .0134), ring(.2, .013), ring(.25, .013), ring(.3, .013), ring(.34, .013), ring(.375, .012), ring(.385, .002, .4), ring(.4, .001, .35), ring(.412, .013), ring(.452, .0145), ring(.457, .013), ring(.467, .003), ring(.47, .0), ring(.472, -.04)].reverse();
  m.turned([0, 0, 0], rows.map(q => [q.r, q.y] as const), {sides: 144, coat: STONE.coat, paint: (t, a) => { const i = t * (rows.length - 1), k = rows[Math.floor(i)], n = rows[Math.min(rows.length - 1, Math.ceil(i))]; return stone(k.r + (n.r - k.r) * (i % 1), a).multiplyScalar(.5 + .5 * k.k); }, shape: (_, a) => chip(a)});
  m.lay(from, new T.Matrix4().makeScale(1.1, 1, .69).setPosition(0, top, .02));
  // Knife marks across it.
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .05 + .02 * i, x = r * cos(a) * 1.05, z = .02 + r * sin(a) * .66; m.box([x, top + .0132, z], [.018 + .016 * abs(sin(i * 3)), .0006, .0006], {paint: c('#857c72'), coat: COAT.stone, turn: [0, i * 1.7, 0]}); }
  // The roll of hide where the tools lie, its ties, and the coil of cord.
  m.box([.75, low + .008, -.13], [.24, .008, .115], {paint: mix('#4a2c1c', '#7d5234', .4), coat: COAT.cloth, worn: .006}); m.tube([[1.0, low + .025, -.245], [1.0, low + .025, -.015]], [[0, .026], [.5, .029], [1, .026]], {sides: 18, steps: 10, coat: COAT.cloth, paint: (t, a) => mix('#3b2316', '#754a2e', .5 + .4 * sin(a * 5 + t * 9))});
  for (let i = 0; i < 4; i++) { const x = .545 + i * .13; m.tube([[x, low + .018, -.2], [x + .03, low + .024, -.195], [x + .06, low + .018, -.2]], [[0, .004], [1, .004]], {sides: 6, steps: 6, paint: cord, coat: COAT.cloth}); for (const e of [-1, 1]) m.ball([.52 + i * .153, low + .017, -.13 + e * .1], [.006, .004, .006], {paint: c('#b98a50'), sides: 8, steps: 4, coat: COAT.metal}); }
  for (let i = 0; i < 5; i++) m.tube(Array.from({length: 25}, (_, k): V => { const a = k * TAU / 24; return [-.93 + (.052 - .005 * (i % 2)) * sin(a), low + .008 + i * .009, .17 + (.052 - .005 * (i % 2)) * cos(a)]; }), [[0, .0055], [1, .0055]], {sides: 7, steps: 40, paint: t => cord(t * 6 + i), coat: COAT.cloth}); m.tube([[-.88, low + .01, .19], [-.8, low + .006, .24], [-.75, low + .006, .2]], [[0, .005], [1, .004]], {sides: 7, steps: 14, paint: cord, coat: COAT.cloth});
  // A bowl of bronze with its paste, teeth put aside.
  m.turned([.74, low, .17], [[.03, 0], [.045, .004], [.075, .032], [.09, .066], [.094, .07], [.088, .068], [.07, .036], [.04, .012], [0, .01]], {sides: 48, paint: (t, a) => bronze(1 + .2 * sin(a * 13 + t * 40))}); m.turned([.74, low + .03, .17], [[.066, 0], [.04, .006], [0, .009]], {sides: 28, paint: c('#8a7b5c'), coat: COAT.skin});
  for (let i = 0; i < 7; i++) { const a = i * 2.1, x = .93 + .06 * sin(a), z = .2 + .05 * cos(a * 1.4); m.spike([x, low + .008, z], [x + .035 * cos(a), low + .007, z + .035 * sin(a)], .0075, {paint: bone, bend: [0, .004, .006], sides: 9}); }
  return m.done();
}
/** What stands behind the hunter: ribs of the hull, lit slits, and the wall of prizes. */
export function benchWall() {
  const m = new Morph(1), z = -1.95;
  m.box([0, 1.6, z - .16], [4.2, 2.2, .06], {paint: iron(2), ...METAL});
  for (let i = -4; i <= 4; i++) {
    const x = i * .74, q = i * .035; m.tube([[x - q, -.1, z + .2], [x, 1.2, z + .06], [x + q * 2, 2.6, z + .3], [x + q * 4, 3.4, z + .8]], [[0, .13, .16], [.4, .085, .1], [1, .12, .14]], {sides: 22, steps: 54, up: [0, 0, 1], coat: COAT.metal, paint: (t, a) => mix('#1d1b1a', '#4c443d', .5 + .3 * sin(t * 90) * max(0, cos(a)) + .2 * sin(a * 3)), shape: (t, a) => 1 + .09 * Math.tanh(3 * sin(t * 90)) * max(0, cos(a))});
    if (i < 4) { const u = x + .37; m.box([u, .74, z - .06], [.2, .022, .03], {paint: c('#ff8a34'), glow: .8, coat: COAT.horn}); m.box([u, .74, z - .075], [.25, .06, .035], {paint: bronze(i), ...METAL}); m.box([u, 1.02, z - .06], [.27, .16, .04], {paint: iron(i + 1), ...METAL, worn: .02}); m.box([u, 2.3, z - .06], [.25, .3, .04], {paint: iron(i + 5), ...METAL, worn: .02}); }
  }
  // Skulls of beasts and of tusked prey on their plates: none of them is a person.
  ([[-1.85, 1.62, .15], [-1.11, 1.5, .17], [1.11, 1.55, .16], [1.85, 1.46, .18], [-1.48, 1.98, .12], [1.48, 2.02, .13]] as const).forEach(([x, y, r], i) => {
    m.box([x, y, z + .01], [r * 1.02, r * 1.02, .025], {paint: bronze(i), ...METAL, turn: [0, 0, PI / 4], worn: .012}); m.tube([[x, y - r * 1.2, z + .05], [x, y - r * 1.75, z + .06]], [[0, .012], [1, .02]], {sides: 8, steps: 5, paint: c('#7b2018'), coat: COAT.cloth});
    const from = m.mark; beastSkull(m, [0, 0, 0], r, old); m.pose(from, x, y, z + r * .9, .32, PI + .1 * sin(i * 3));
  });
  return m.done();
}
/** A vial: thick glass drawn by hand, a liquid with something in it, a clawed collar and a stopper. */
export function vial(kind: number, high: number, tint: number) {
  const g = new T.Group(), r = .034 + .005 * (kind % 2), glass = new T.Mesh(new T.LatheGeometry([[.0, 0], [r * .92, .001], [r, .008], [r * 1.03, high * .4], [r * .98, high * .72], [r * .66, high * .86], [r * .62, high * .97], [r * .7, high]].map(([x, y]) => new T.Vector2(x, y)), 40), new T.MeshPhysicalMaterial({color: 0xdfe8e2, roughness: .06, transparent: true, opacity: .24, clearcoat: 1, side: T.DoubleSide, depthWrite: false}));
  const wet = new T.Mesh(new T.LatheGeometry([[0, .005], [r * .86, .006], [r * .93, .012], [r * .95, high * .4], [r * .93, high * .6], [0, high * .6]].map(([x, y]) => new T.Vector2(x, y)), 32), new T.MeshPhysicalMaterial({color: tint, roughness: .18, transparent: true, opacity: .86, emissive: tint, emissiveIntensity: .05, clearcoat: .6}));
  const m = new Morph(1); m.turned([0, high * .86, 0], [[r * .7, -.007], [r * .84, -.004], [r * .88, 0], [r * .84, .004], [r * .7, .007]], {sides: 28, paint: bronze(kind)}); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .4; tusk(m, [r * .84 * sin(a), high * .86, r * .84 * cos(a)], [r * 1.1 * sin(a), high * .72, r * 1.1 * cos(a)], [r * 1.02 * sin(a), high * .52, r * 1.02 * cos(a)], .0042, c('#a67a45'), COAT.metal); }
  m.turned([0, high, 0], [[r * .6, -.012], [r * .74, 0], [r * .8, .007], [r * .55, .016], [r * .2, .024], [0, .025]], {sides: 24, paint: wood(kind), coat: COAT.bark}); m.turned([0, .004, 0], [[r * .9, -.004], [r * 1.12, 0], [r * 1.12, .008], [r, .013]], {sides: 28, paint: bronze(kind + 2)});
  // A claw, an eye tooth, a curl of root.
  if (kind % 2) m.spike([-.012, .014, 0], [.014, high * .5, .004], .009, {paint: bone, bend: [.012, 0, .006], sides: 10}); else m.tube([[0, .012, 0], [.014, high * .2, .008], [-.012, high * .35, -.006], [.006, high * .54, .004]], [[0, .006], [1, .002]], {sides: 8, steps: 22, paint: c('#574433'), coat: COAT.bark});
  g.add(new T.Mesh(m.done(), benchMatter()), wet, glass); g.children.forEach((o, i) => { o.renderOrder = i; o.castShadow = i < 2; }); return g;
}
/** Scraper with a hooked edge, setting stylus, hammer. Tip down, 26 cm, bound with cord. */
export function benchTool(kind: number) {
  const m = new Morph(1);
  m.tube([[0, .002, 0], [.001, .06, .001], [0, .124, 0]], [[0, .0125], [.25, .0155], [.6, .0135], [.9, .017], [1, .011]], {sides: 16, steps: 30, up: [0, 0, 1], paint: wood, coat: COAT.bark, shape: (t, a) => 1 + .03 * sin(a * 4 + t * 7)}); for (let i = 0; i < 6; i++) m.turned([0, .03 + i * .0068, 0], [[.0148, -.0032], [.0172, 0], [.0148, .0032]], {sides: 16, paint: cord(i * .013), coat: COAT.cloth});
  m.turned([0, -.005, 0], [[.011, -.012], [.0175, -.007], [.0185, 0], [.0165, .006], [.012, .009]], {sides: 20, paint: bronze(kind)}); m.turned([0, .124, 0], [[.013, -.004], [.0165, .002], [.011, .009], [0, .012]], {sides: 16, paint: bronze(kind + 1)});
  if (kind === 0) { m.tube([[0, -.012, 0], [.014, -.05, 0], [.018, -.09, 0], [.003, -.126, 0]], [[0, .0032, .0085], [.3, .0027, .0135], [.75, .002, .011], [1, .0006, .0012]], {sides: 16, steps: 30, up: [1, 0, 0], paint: (t, a) => steel(abs(cos(a)) * .8 + .1 * sin(t * 60)), coat: COAT.metal}); }
  else if (kind === 1) { m.tube([[0, -.012, 0], [0, -.126, 0]], [[0, .0085], [.3, .006], [.34, .0078], [.4, .0055], [1, .0014]], {sides: 14, steps: 26, paint: steel, coat: COAT.metal, shape: (t, a) => 1 + .05 * sin(a * 6) * (1 - t)}); m.ball([0, -.127, 0], [.004, .004, .004], {paint: c('#ff8a3c'), glow: 1, sides: 10, steps: 8, coat: COAT.horn}); }
  else { m.tube([[-.041, -.03, 0], [.041, -.03, 0]], [[0, .021], [.1, .0235], [.3, .0185], [.7, .0185], [.88, .021], [1, .017]], {sides: 20, steps: 24, up: [0, 1, 0], paint: (t, a) => steel(.3 + .3 * sin(t * 9 + a * 3)), coat: COAT.metal, shape: (_, a) => 1 - .06 * abs(sin(a * 4))}); for (const x of [-.012, .012]) m.tube([[x, -.03, 0], [x + .0006, -.03, 0]], [[0, .0205], [1, .0205]], {sides: 20, steps: 2, up: [0, 1, 0], paint: bronze(x), coat: COAT.metal}); }
  const g = new T.Group(), o = new T.Mesh(m.done(), benchMatter()); o.castShadow = true; g.add(o); return g;
}
