import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {both, Sculpture, type Volume} from './sculpt';
import {paint} from './yautjaBody';
import {growLocks, type Bar, type LockLook, type Locks} from './yautjaLocks';

/** Skull, face, mandibles and locks. Space of the neck joint: the skull sits about .15 above it, the face looks at -z. */
export type Crown = 'classic' | 'plated' | 'spined' | 'gaunt' | 'broad';
export type Jaws = 'classic' | 'gaunt' | 'tusked' | 'low';
export type {LockLook} from './yautjaLocks';
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI} = Math, clamp = T.MathUtils.clamp, smooth = T.MathUtils.smoothstep;
const RED = 1, HORN = 3, PINK = 4;

/** How the flesh around the mouth hangs, by kind of jaw. Heights of its low corner, half widths, depth of the mouth. */
const CHEEK = {
  // Broad sails from the eyes down past the chin, one on each side.
  classic: {out: .082, low: -.05, fat: .023, mouth: [.056, .056, .036], at: .016},
  // Long, gaunt, open from the nose to the throat: two ropes of flesh hold the jaws.
  gaunt: {out: .066, low: -.062, fat: .013, mouth: [.046, .066, .042], at: .004},
  // Straight curtains hanging beside a small mouth.
  tusked: {out: .07, low: -.072, fat: .021, mouth: [.037, .058, .034], at: .004},
  low: {out: .066, low: -.05, fat: .016, mouth: [.044, .052, .036], at: .012},
} as const;
function skull(crown: Crown, jaws: Jaws): Volume[] {
  const gaunt = crown === 'gaunt', broad = crown === 'broad', wide = gaunt ? .88 : broad ? 1.06 : 1, c = CHEEK[jaws], tall = gaunt ? .018 : 0;
  const list: Volume[] = [
    {from: [0, -.04, .02], to: [0, .1, .0], r0: .082, r1: .09, k: .02},
    // High dome, wider than the face, that slides back into the locks.
    {at: [0, .19, .03], r: [.13 * wide, .134 + tall, .146], turn: [.28, 0, 0], k: .03}, {at: [0, .222, -.018], r: [.108 * wide, .105, .09], turn: [.35, 0, 0], k: .05},
    // Snout without a nose, then what holds the jaws.
    {at: [0, .165, -.07], r: [.09 * wide, .075, .05], turn: [.25, 0, 0], k: .04}, {at: [0, .1, -.1], r: [.044, .034, .042], k: .03}, {at: [0, .02, -.045], r: [.056, .066, .066], k: .04},
    ...both([
      // The brow is two long lobes that meet in a furrow and end in two knuckles over the eyes.
      ...(broad ? [] : [{at: [.043 * wide, .232 + tall * .6, -.052], r: [.05 * wide, .098, .056], turn: [.46, 0, 0], k: .02}, {at: [.016, .148, -.138], r: [.0145, .017, .013], k: .016}] as Volume[]),
      {from: [.016, .136, -.143], to: [.098 * wide, .172, -.092], r0: .0105, r1: .018, k: .018},
      // Cheekbone, then the sail.
      {at: [.078 * wide, .1, -.07], r: [.03, .034, .046], k: .028}, {at: [c.out - .006, .03, -.076], r: [c.fat, .064, .05], turn: [0, 0, .1], k: .026}, {at: [c.out - .016, c.low + .022, -.082], r: [c.fat * .95, .036, .04], k: .022},
    ]),
    // The mouth: a wet hollow behind the four jaws, with a smaller mouth inside it.
    {at: [0, c.at, -.134], r: c.mouth, k: .012, cut: true, tag: RED},
    {at: [0, .056, -.112], r: [.032, .02, .026], k: .012, tag: PINK}, {at: [0, -.016, -.098], r: [.026, .022, .026], k: .012, tag: PINK}, {at: [0, c.low + .01, -.082], r: [.04, .02, .034], k: .018},
    {at: [0, .022, -.128], r: [.017, .019, .034], k: .008, cut: true, tag: RED},
    // Upper lip: a bar of flesh from one high jaw to the other.
    ...(jaws === 'tusked' ? [{from: [-.034, .086, -.136], to: [.034, .086, -.136], r0: .0085, r1: .0085, k: .014}] as Volume[] : both([{from: [0, .088, -.143], to: [.048, .094, -.146], r0: .0085, r1: .0095, k: .012}, {from: [.048, .094, -.146], to: [c.out, .086, -.122], r0: .0095, r1: .0125, k: .014}])),
    ...both([
      // Lips of the sails.
      {from: [c.out + .003, .08, -.118], to: [c.out - .002, .018, -.13], r0: .0075, r1: .0065, k: .014}, {from: [c.out - .002, .018, -.13], to: [c.out - .016, c.low + .004, -.118], r0: .0065, r1: .009, k: .014},
      // Eyes sunk under the brow.
      {at: [.047, .115, -.14], r: [.0265, .0135, .03], turn: [0, 0, .36], k: .01, cut: true, tag: HORN}, {from: [.026, .1, -.134], to: [.066, .104, -.112], r0: .0045, r1: .006, k: .008},
      // The rim of the crown, where the locks begin.
      ...(broad ? [] : [{from: [.102 * wide, .118, -.04], to: [.134 * wide, .225, .004], r0: .018, r1: .023, k: .02}, {from: [.134 * wide, .225, .004], to: [.072, .326 + tall, .02], r0: .023, r1: .02, k: .02}, {from: [.072, .326 + tall, .02], to: [0, .342 + tall, .028], r0: .019, r1: .016, k: .04}] as Volume[]),
    ]),
  ];
  if (broad) list.push(...both([{from: [.06, .19, -.1], to: [.125, .235, -.02], r0: .02, r1: .026, k: .04}, {at: [.05, .225, -.06], r: [.05, .06, .04], turn: [.4, 0, 0], k: .03}]), {at: [0, .255, -.02], r: [.112, .055, .09], turn: [.4, 0, 0], k: .04});
  // A second rim of knuckles inside the first.
  if (crown === 'plated') {
    for (let i = 0; i < 17; i++) { const t = i / 16, a = -.42 + t * 1.9; list.push(...both([{at: [.1 * Math.cos(a) + .004, .2 + .128 * Math.sin(a), -.098 + .1 * t ** 1.5 + .012 * Math.sin(t * 3)], r: [.0125, .0088, .014], turn: [0, 0, a], k: .004}])); }
  }
  return list;
}
/** The part of the skull a mask leaves in sight: no brow, no jaw. */
const covered = (wide: number): Volume[] => [{from: [0, -.04, .02], to: [0, .1, .0], r0: .076, r1: .084, k: .02}, {at: [0, .185, .038], r: [.122 * wide, .124, .134], turn: [.28, 0, 0], k: .03}, {at: [0, .04, -.02], r: [.056, .06, .06], k: .04}, ...both([{from: [.112 * wide, .15, .04], to: [.118 * wide, .23, .045], r0: .016, r1: .018, k: .03}, {from: [.118 * wide, .23, .045], to: [.05, .316, .045], r0: .018, r1: .014, k: .03}])];
type Jaw = {name: string; root: T.Vector3; /** Flesh, then tusk. */ arm: T.Vector3[]; tusk: T.Vector3[]; r: number; axis: T.Vector3};
function mandibles(kind: Jaws): Jaw[] {
  const list: Jaw[] = [], up = kind === 'gaunt' ? .8 : 1;
  const c = CHEEK[kind], x = c.out, y = c.low;
  for (const s of [-1, 1]) {
    if (kind !== 'low') list.push({name: 'mandible-high' + s, root: V(s * (x - .004), .086, -.122), r: .0118 * up, axis: V(.25, -s, 0),
      ...(kind === 'tusked' ? {arm: [V(0, 0, 0), V(-s * .018, .004, -.022), V(-s * .036, -.002, -.034)], tusk: [V(-s * .034, -.001, -.032), V(-s * .042, -.03, -.044), V(-s * .05, -.066, -.04)]}
        : {arm: [V(0, 0, 0), V(s * .008, -.004, -.026), V(-s * .004, -.013, -.044)], tusk: [V(-s * .003, -.012, -.042), V(-s * .026, -.024, -.057), V(-s * .056, -.046, -.054)]})});
    list.push({name: 'mandible-low' + s, root: V(s * (x - .014), y + .006, -.112), r: .0145 * up, axis: V(-.35, -s, 0),
      ...(kind === 'low' ? {arm: [V(0, 0, 0), V(s * .012, -.014, -.024), V(s * .008, -.012, -.05)], tusk: [V(s * .008, -.012, -.048), V(-s * .004, .018, -.068), V(-s * .026, .06, -.066)]}
        : kind === 'tusked' ? {arm: [V(0, 0, 0), V(-s * .004, -.012, -.024), V(-s * .016, .002, -.042)], tusk: [V(-s * .015, .001, -.04), V(-s * .024, .03, -.052), V(-s * .032, .068, -.044)]}
          : {arm: [V(0, 0, 0), V(s * .002, -.009, -.026), V(-s * .013, .004, -.045), V(-s * .024, .02, -.05)], tusk: [V(-s * .023, .019, -.049), V(-s * .038, .046, -.056), V(-s * .052, .084, -.05)]})});
  }
  return list;
}
/** Rounded stones side by side, 0 between them to 1 on top. */
function bump(x: number, y: number, z: number, many: number) {
  const h = (a: number, b: number, c: number) => { const q = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return q - Math.floor(q); };
  x *= many; y *= many; z *= many; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let best = 9;
  for (let a = i - 1; a < i + 2; a++) for (let b = j - 1; b < j + 2; b++) for (let c = k - 1; c < k + 2; c++) { const u = a + .15 + .7 * h(a, b, c) - x, v = b + .15 + .7 * h(b, c, a) - y, w = c + .15 + .7 * h(c, a, b) - z, d = u * u + v * v + w * w; if (d < best) best = d; }
  return Math.max(0, 1 - best * 1.35);
}
/** A tapered tube along a curve, its skin attributes included. */
function strand(points: T.Vector3[], radius: (t: number) => number, segments: number, sides: number) {
  const curve = new T.CatmullRomCurve3(points), g = new T.TubeGeometry(curve, segments, 1, sides), p = g.getAttribute('position'), c = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= segments; i++) { curve.getPointAt(i / segments, c); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(radius(i / segments)).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
const dyed = (g: T.BufferGeometry, c: T.Color) => { const n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
export {strand, dyed};

const known = new Map<string, {clay: Sculpture; skin: T.BufferGeometry; /** The same face for the far side of a clearing. */ under: T.BufferGeometry; teeth: T.BufferGeometry; spines: T.BufferGeometry; arms: Record<string, {flesh: T.BufferGeometry; tusk: T.BufferGeometry}>}>();
export const hasHead=(crown:Crown,jaws:Jaws)=>known.has(crown+jaws);
export function installHead(crown:Crown,jaws:Jaws,volumes:Omit<ReturnType<typeof headShapes>,'clay'>){
  if(!hasHead(crown,jaws))known.set(crown+jaws,{clay:new Sculpture().add(skull(crown,jaws)),...volumes});
}
export function headShapes(crown: Crown, jaws: Jaws) {
  const id = crown + jaws, had = known.get(id); if (had) return had;
  const clay = new Sculpture().add(skull(crown, jaws)), jawbones = mandibles(jaws), c = CHEEK[jaws], wide = crown === 'gaunt' ? .88 : crown === 'broad' ? 1.06 : 1, coarse = crown === 'spined' || crown === 'broad' ? 1.35 : 1;
  const rimmed = (x: number, y: number, z: number) => smooth(y, .085, .13) * Math.max(smooth(z, -.07, .0), smooth(Math.abs(x), .084 * wide, .122 * wide));
  // The furrow of the brow; on the plated ones, seams that part it like a shell.
  const furrow = (side: number, y: number, z: number) => { const front = smooth(y, .15, .19) * (1 - smooth(z, -.05, .02)), mid = (1 - smooth(side, .0015, .0085)) * (crown === 'broad' ? .35 : 1), q = (y - .16 + .22 * side) / .036, seam = crown === 'plated' ? (1 - smooth(Math.abs(q - Math.round(q)) * .036, .0008, .005)) * smooth(side, .004, .012) * .8 : 0; return front * Math.max(mid, seam); };
  const relief = (x: number, y: number, z: number) => {
    const side = Math.abs(x), rim = rimmed(x, y, z) * (1 - smooth(z, .05, .09)); let d = 0;
    // Warts, close as gravel, over the whole rim and down the temples.
    if (rim > 0) d -= .0052 * coarse * rim * bump(x, y, z, 66 / coarse);
    // Long furrows of thought on the brow.
    if (y > .15 && rim < 1) d += .00075 * (1 - rim) * Math.sin(y * 430 + 26 * side + 5 * Math.sin(side * 60)) * (1 - smooth(z, -.04, .02));
    if (y > .15) d += .0042 * furrow(side, y, z);
    // The sails fold around the roots of the jaws, as cloth does around a nail.
    if (y < .1 && z < -.02 && side > .03) { const q = Math.hypot(side - c.out + .006, y - .078, z + .11), w = Math.hypot(side - c.out + .02, y - c.low, z + .1); d += (.00045 + .0009 * bump(x, y, z, 27)) * Math.sin(Math.min(q, w * 1.15) * 590 + 7 * side * 20 + 2.2 * Math.sin(y * 90)) * smooth(side, .03, .05) * smooth(-z, .02, .06) * (1 - smooth(y, .075, .1)); }
    // Rings of the neck.
    if (y < .06) d += .0021 * Math.sin(y * 400 + 1.2 * Math.sin(side * 40)) * (1 - smooth(y, .01, .06)) * smooth(z, -.07, -.03);
    return d;
  };
  const box = new T.Box3(V(-.17, -.1, -.19), V(.17, .38, .2)), cover = new Sculpture().add(covered(crown === 'gaunt' ? .9 : 1)), under = paint(cover.skin(.0078, box, (x, y, z) => { const rim = smooth(y, .085, .13) * smooth(z, -.06, -.02) * (1 - smooth(z, .05, .09)); return rim > 0 ? -.005 * rim * bump(x, y, z, 66) : 0; }), p => ({tone: clamp(.3 + 5 * p.z + .5 * smooth(p.y, .085, .13), .3, 1), mesh: 0, limb: V(p.x, p.y + 9, p.z)}), cover);
  const face = () => {
    const g = paint(clay.skin(.0052, box, relief), (p, n) => {
      clay.sample(p.x, p.y, p.z);
      // Pale mask of a face, a dark crown, freckles that thicken where they meet.
      const x = Math.abs(p.x), rim = rimmed(p.x, p.y, p.z), eye = Math.hypot((x - .047) * .8, (p.y - .114) * 1.3, (p.z + .125) * .5), back = smooth(p.z, -.075, .02), brow = smooth(x, .05 * wide, .1 * wide) * smooth(p.y, .13, .2), throat = smooth(-p.y, -.03, .03) * smooth(p.z, -.075, -.03), inside = clay.tag === RED ? 1 : clay.tag === PINK ? .42 : 0;
      // The lining of the sails is wet and red too.
      const lining = p.y < .082 && p.z < -.075 ? .5 * smooth(-n.x * Math.sign(p.x), .25, .8) * (1 - smooth(x, .066, .08)) : 0;
      return {tone: clay.tag === HORN ? 1 : clamp(.05 + .95 * rim + .55 * back * (p.y > .06 ? 1 : .6) + .3 * brow + .5 * (1 - smooth(eye, .016, .034)) + .6 * throat + (crown === 'plated' ? .6 : .3) * furrow(x, p.y, p.z), 0, 1), mesh: 0, limb: V(p.x, p.y + 9, p.z), red: Math.max(inside, lining)};
    }, clay);
    // Which jaw pulls this bit of skin: the sails stretch when the mouth opens.
    const p = g.getAttribute('position'), n = p.count, index = new Uint8Array(n * 4), weight = new Float32Array(n * 4), v = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(p, i); let first = 0, second = 0, w1 = 0, w2 = 0;
      jawbones.forEach((j, k) => { if (v.x * j.root.x < 0 || v.y > .108) return; const far = Math.hypot(v.x - j.root.x, v.y - j.root.y, (v.z - j.root.z) * .8), w = .9 * (1 - smooth(far, .012, j.name.includes('low') ? .062 : .04)) * smooth(-v.z, .055, .1); if (w > w1) { w2 = w1; second = first; w1 = w; first = k + 1; } else if (w > w2) { w2 = w; second = k + 1; } });
      const sum = Math.max(1, w1 + w2); index.set([0, first, second, 0], i * 4); weight.set([1 - (w1 + w2) / sum, w1 / sum, w2 / sum, 0], i * 4);
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(index, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4)); return g;
  };
  const skin = face();
  const teeth: T.BufferGeometry[] = [], spines: T.BufferGeometry[] = [], ivory = new T.Color(0xcbb98d), root = new T.Color(0x7c5a35);
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5, long = i === 1 || i === 4 ? .019 : i === 2 || i === 3 ? .012 : .01; teeth.push(dyed(new T.ConeGeometry(.0042, long, 7, 3).rotateX(PI).translate(a * .0235, .044 - long * .3, -.1335 + .012 * a * a), ivory)); }
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5, long = i === 1 || i === 4 ? .017 : .01; teeth.push(dyed(new T.ConeGeometry(.0038, long, 7, 3).translate(a * .02, -.001 + long * .3, -.119 + .01 * a * a), ivory)); }
  // Small spines along the rim.
  if (crown !== 'broad') for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
    const t = i / 14, a = -.3 + t * 1.75, dir = V(s * Math.cos(a), Math.sin(a), .12 - .1 * t).normalize(), from = V(0, .17, .0), r = clay.cast(from, dir), at = from.addScaledVector(dir, r - .003), big = crown === 'spined' || crown === 'plated' ? 1.7 : 1, g = new T.ConeGeometry(.0042 * big, (.02 + .012 * Math.sin(i * 2.7) ** 2) * big, 5);
    g.translate(0, .008, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().add(V(0, -.25, -.55)).normalize())).translate(at.x, at.y, at.z); spines.push(dyed(g, crown === 'spined' || crown === 'plated' ? ivory : root));
  }
  if (crown === 'broad') for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = .15 + i * .15, dir = V(s * Math.cos(a), Math.sin(a), .25).normalize(), from = V(0, .17, .0), at = from.clone().addScaledVector(dir, clay.cast(from, dir) - .004), g = new T.ConeGeometry(.007, .034, 6).translate(0, .012, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(s * .5, .5, .75).normalize())).translate(at.x, at.y, at.z); spines.push(dyed(g, root)); }
  const arms: Record<string, {flesh: T.BufferGeometry; tusk: T.BufferGeometry}> = {};
  for (const j of jawbones) arms[j.name] = {
    flesh: paint(strand([j.arm[0].clone().multiplyScalar(-.3).add(V(0, 0, .012)), ...j.arm], t => j.r * (1.2 - .5 * t) * (1 + .05 * Math.sin(t * 40)), 18, 12), (p, n) => ({tone: .1 + .16 * smooth(n.y, 0, 1), mesh: 0, limb: V(p.x + j.root.x, p.y + j.root.y + 9, p.z + j.root.z), red: .3 * smooth(n.z, .1, .8)})),
    tusk: strand(j.tusk, t => j.r * .66 * (1 - t) ** .7 + .0007, 16, 10)};
  for (const a of Object.values(arms)) { const p = a.tusk.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) ivory.clone().lerp(root, clamp(1 - i / p.count * 1.7, 0, 1) * .8).toArray(c, i * 3); a.tusk.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const one = (l: T.BufferGeometry[]) => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g).map(g => { g.deleteAttribute('uv'); return g; }))!, made = {clay, skin, under, teeth: one(teeth), spines: one(spines), arms}; known.set(id, made); return made;
}

export type Head = {root: T.Group; jaws: {group: T.Object3D; axis: T.Vector3; high: boolean}[]; locks: Locks | null; clay: Sculpture; /** What a mask hides, and what is left under it. */ bare: T.Group; under: T.Mesh; eyes: T.Mesh;};
/** One head with everything that moves on it. */
export function headOf(o: {crown: Crown; jaws: Jaws; locks: LockLook; eyes: string; /** One tusk was broken. */ chipped?: boolean}, hide: T.Material, bone: T.Material, /** Names the body whose volumes these are. */ key: string, bars: readonly Bar[]): Head {
  const h = headShapes(o.crown, o.jaws), root = new T.Group(), jaws: Head['jaws'] = []; root.name = 'face';
  const bare = new T.Group(), under = new T.Mesh(h.under, hide); bare.name = 'bare'; under.name = 'under'; under.visible = false; bare.add(new T.Mesh(h.teeth, bone), new T.Mesh(h.spines, bone)); root.add(bare, under);
  const still = new T.Bone(), pulls: T.Bone[] = [still]; bare.add(still);
  for (const j of mandibles(o.jaws)) { const g = new T.Bone(); pulls.push(g); g.name = j.name; g.position.copy(j.root); g.add(new T.Mesh(h.arms[j.name].flesh, hide), new T.Mesh(h.arms[j.name].tusk, bone)); if (o.chipped && j.name === 'mandible-low-1') { g.children[1].scale.setScalar(.62); g.children[1].position.copy(j.tusk[0]).multiplyScalar(.38); } bare.add(g); jaws.push({group: g, axis: j.axis.clone().normalize(), high: j.name.includes('high')}); }
  const strings = new T.Skeleton(pulls, pulls.map(b => new T.Matrix4().makeTranslation(-b.position.x, -b.position.y, -b.position.z))), skin = new T.SkinnedMesh(h.skin, hide); skin.name = 'skull'; skin.bind(strings, new T.Matrix4()); skin.boundingSphere = new T.Sphere(V(0, .13, 0), .3); bare.add(skin);
  const balls: T.BufferGeometry[] = [], iris = new T.Color(o.eyes), black = new T.Color(0x050303);
  for (const s of [-1, 1]) { const c = V(s * .044, .113, -.108), look = V(s * .22, -.05, -1).normalize(), g = new T.SphereGeometry(.0118, 14, 10), p = g.getAttribute('position'), a = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { const k = v.fromBufferAttribute(p, i).normalize().dot(look); (k > .965 ? black : k > .78 ? iris : new T.Color(0x120a08)).toArray(a, i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); balls.push(g.translate(c.x, c.y, c.z)); }
  const eyes = new T.Mesh(mergeGeometries(balls)!, new T.MeshStandardMaterial({vertexColors: true, roughness: .12, emissive: iris, emissiveIntensity: .16})); eyes.name = 'eyes'; bare.add(eyes);
  return {root, jaws, locks: growLocks(key, o.locks, h.clay, bars, root), clay: h.clay, bare, under, eyes};
}

/** Opens the four mandibles: 0 at rest, 1 for a roar. */
export function gape(head: Head, open: number, tremble = 0) {
  for (const {group, axis, high} of head.jaws) group.quaternion.setFromAxisAngle(axis, (high ? .85 : .95) * open + tremble * (high ? .05 : -.05));
}
/** Puts the mask on or takes the face out into the light. */
export function cover(head: Head, on: boolean) { head.bare.visible = !on; head.under.visible = on; }
