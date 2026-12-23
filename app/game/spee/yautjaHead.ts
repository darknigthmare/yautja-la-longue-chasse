import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {both, Sculpture, type Volume} from './sculpt';
import {paint} from './yautjaBody';

/** Skull, face, mandibles and locks. Space of the neck joint: the skull sits about .15 above it, the face looks at -z. */
export type Crown = 'classic' | 'plated' | 'spined' | 'gaunt' | 'broad';
export type Jaws = 'classic' | 'gaunt' | 'tusked' | 'low';
export type LockLook = {/** Where they grow: around the rim, from the top, long and thin, or none. */ from: 'rim' | 'top' | 'veil' | 'none'; color: string; ring?: string; rings?: number; long?: number; thick?: number; count?: number; /** One lock in three takes this colour. */ streak?: string};
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), {PI} = Math, clamp = T.MathUtils.clamp, smooth = T.MathUtils.smoothstep;
const RED = 1, HORN = 3;

function skull(crown: Crown, jaws: Jaws): Volume[] {
  const gaunt = crown === 'gaunt', broad = crown === 'broad', wide = gaunt ? .88 : broad ? 1.06 : 1;
  const list: Volume[] = [
    {from: [0, -.04, .02], to: [0, .1, .0], r0: .082, r1: .09, k: .02},
    // High dome, wider than the face, that slides back into the locks.
    {at: [0, .19, .03], r: [.13 * wide, gaunt ? .152 : .134, .146], turn: [.28, 0, 0], k: .03}, {at: [0, .222, -.022], r: [.108 * wide, .105, .092], turn: [.35, 0, 0], k: .05},
    {at: [0, .165, -.075], r: [.088 * wide, .075, .05], turn: [.25, 0, 0], k: .04},
    // The middle of the brow: a keel between two furrows.
    {from: [0, .15, -.128], to: [0, .285, -.075], r0: .012, r1: .02, k: .03},
    // Snout without a nose, then the arch that holds the small teeth.
    {at: [0, .098, -.102], r: [.042, .036, .046], k: .03}, {at: [0, .074, -.128], r: [.037, .017, .028], k: .02}, {at: [0, .02, -.045], r: [.05, .06, .062], k: .04}, {at: [0, -.03, -.074], r: [.033, .02, .042], k: .025},
    // Open throat.
    {at: [0, .026, -.136], r: [.032, .038, .042], k: .012, cut: true, tag: RED},
    ...both([
      {from: [.013, .121, -.143], to: [.1 * wide, .17, -.09], r0: .0165, r1: .02, k: .018}, {at: [.043, .112, -.132], r: [.027, .0125, .026], turn: [0, 0, .42], k: .012, cut: true, tag: HORN},
      {at: [.072 * wide, .1, -.066], r: [.034, .036, .046], k: .03}, {at: [.05, .03, -.056], r: [.03, .062, .044], turn: [0, 0, .22], k: .03}, {from: [.02, .098, -.132], to: [.064, .07, -.1], r0: .01, r1: .015, k: .014}, {at: [.026, -.012, -.098], r: [.012, .022, .024], k: .018},
      // The rim of the crown, where the locks begin.
      ...(broad ? [] : [{from: [.104 * wide, .125, -.035], to: [.132 * wide, .225, .008], r0: .017, r1: .02, k: .025}, {from: [.132 * wide, .225, .008], to: [.07, .322, .022], r0: .02, r1: .017, k: .025}, {from: [.07, .322, .022], to: [0, .336, .03], r0: .014, r1: .012, k: .06}] as Volume[]),
    ]),
  ];
  if (gaunt) list.push(...both([{at: [.05, .06, -.105], r: [.012, .045, .014], turn: [0, 0, .1], k: .02}, {at: [.062, .045, -.085], r: [.018, .032, .02], k: .025, cut: true}]), {from: [0, .1, -.13], to: [0, .045, -.14], r0: .011, r1: .014, k: .02}, {at: [0, -.035, -.09], r: [.034, .03, .04], k: .03});
  if (broad) list.push(...both([{from: [.06, .19, -.1], to: [.125, .235, -.02], r0: .02, r1: .026, k: .04}, {at: [.082, .0, -.055], r: [.028, .085, .05], k: .03}]), {at: [0, .255, -.02], r: [.112, .055, .09], turn: [.4, 0, 0], k: .04}, {at: [0, -.05, -.06], r: [.05, .03, .05], k: .04});
  if (jaws === 'low') list.push({at: [0, .02, -.13], r: [.046, .046, .04], k: .016, cut: true, tag: RED});
  // Ribbed plates that climb the brow, one behind the other.
  if (crown === 'plated') for (let i = 0; i < 6; i++) { const y = .168 + i * .028, z = -.15 + i * .0085 + i * i * .0026; list.push(...both([{from: [.016, y, z], to: [.05 + .004 * i, y + .014, z + .028], r0: .0105, r1: .009, k: .006}])); }
  return list;
}
/** The part of the skull a mask leaves in sight: no brow, no jaw. */
const covered = (wide: number): Volume[] => [{from: [0, -.04, .02], to: [0, .1, .0], r0: .076, r1: .084, k: .02}, {at: [0, .185, .038], r: [.122 * wide, .124, .134], turn: [.28, 0, 0], k: .03}, {at: [0, .04, -.02], r: [.056, .06, .06], k: .04}, ...both([{from: [.112 * wide, .15, .04], to: [.118 * wide, .23, .045], r0: .016, r1: .018, k: .03}, {from: [.118 * wide, .23, .045], to: [.05, .316, .045], r0: .018, r1: .014, k: .03}])];
type Jaw = {name: string; root: T.Vector3; /** Flesh, then tusk. */ arm: T.Vector3[]; tusk: T.Vector3[]; r: number; axis: T.Vector3};
function mandibles(kind: Jaws): Jaw[] {
  const list: Jaw[] = [], up = kind === 'gaunt' ? .8 : 1;
  for (const s of [-1, 1]) {
    if (kind !== 'low') list.push({name: 'mandible-high' + s, root: V(s * .06, .078, -.108), r: .0155 * up, axis: V(.25, -s, 0),
      ...(kind === 'tusked' ? {arm: [V(0, 0, 0), V(s * .012, -.002, -.028), V(-s * .004, -.004, -.046)], tusk: [V(-s * .004, -.004, -.044), V(-s * .018, -.035, -.058), V(-s * .032, -.082, -.052)]}
        : {arm: [V(0, 0, 0), V(s * .016, -.006, -.026), V(s * .004, -.014, -.046)], tusk: [V(s * .004, -.013, -.044), V(-s * .016, -.026, -.054), V(-s * .036, -.05, -.05)]})});
    list.push({name: 'mandible-low' + s, root: V(s * .054, -.004, -.08), r: .02 * up, axis: V(-.35, -s, 0),
      ...(kind === 'low' ? {arm: [V(0, 0, 0), V(s * .03, -.03, -.03), V(s * .034, -.04, -.062)], tusk: [V(s * .034, -.04, -.06), V(s * .026, -.012, -.088), V(s * .004, .03, -.092)]}
        : kind === 'tusked' ? {arm: [V(0, 0, 0), V(s * .008, -.05, -.02), V(-s * .006, -.066, -.044)], tusk: [V(-s * .006, -.066, -.042), V(-s * .022, -.04, -.062), V(-s * .036, .002, -.058)]}
          : {arm: [V(0, 0, 0), V(s * .016, -.034, -.022), V(s * .002, -.046, -.05)], tusk: [V(s * .002, -.046, -.048), V(-s * .016, -.026, -.066), V(-s * .034, .008, -.062)]})});
  }
  return list;
}
/** A tapered tube along a curve, its skin attributes included. */
function strand(points: T.Vector3[], radius: (t: number) => number, segments: number, sides: number) {
  const curve = new T.CatmullRomCurve3(points), g = new T.TubeGeometry(curve, segments, 1, sides), p = g.getAttribute('position'), c = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= segments; i++) { curve.getPointAt(i / segments, c); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(radius(i / segments)).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); g.deleteAttribute('uv'); return g;
}
const dyed = (g: T.BufferGeometry, c: T.Color) => { const n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
export {strand, dyed};

const known = new Map<string, {clay: Sculpture; skin: T.BufferGeometry; under: T.BufferGeometry; teeth: T.BufferGeometry; spines: T.BufferGeometry; arms: Record<string, {flesh: T.BufferGeometry; tusk: T.BufferGeometry}>}>();
export function headShapes(crown: Crown, jaws: Jaws) {
  const id = crown + jaws, had = known.get(id); if (had) return had;
  const clay = new Sculpture().add(skull(crown, jaws)), folds = (x: number, y: number, z: number) => z < .03 && y > .14 ? .0011 * Math.sin(y * 520 + 9 * Math.abs(x) * 30 * (1 + 4 * Math.abs(x))) * smooth(y, .14, .18) * (1 - smooth(z, -.03, .03)) : 0;
  const cover = new Sculpture().add(covered(crown === 'gaunt' ? .9 : 1)), under = paint(cover.skin(.009, new T.Box3(V(-.17, -.1, -.19), V(.17, .35, .2))), p => ({tone: clamp(.3 + 5 * p.z, .3, 1), mesh: 0, limb: V(p.x, p.y + 9, p.z)}));
  const skin = paint(clay.skin(.0072, new T.Box3(V(-.17, -.1, -.19), V(.17, .35, .2)), folds), (p, n) => {
    clay.sample(p.x, p.y, p.z);
    // Pale mask of a face, a dark saddle over the crown, speckles where they meet.
    const back = smooth(p.z, -.09, .05), top = smooth(p.y, .24, .33);
    return {tone: clay.tag === HORN ? 1 : clamp(.1 + .85 * back + .3 * top * (1 - smooth(Math.abs(p.x), .02, .06)) + .1 * n.z + .5 * smooth(Math.abs(p.x), .06, .115) + .4 * (1 - smooth(Math.hypot(Math.abs(p.x) - .043, p.y - .112), .02, .045)), 0, 1), mesh: 0, limb: V(p.x, p.y + 9, p.z), red: clay.tag === RED ? 1 : .55 * (1 - smooth(Math.hypot(p.x * .9, p.y - .03, (p.z + .125) * .6), .034, .058))};
  });
  const teeth: T.BufferGeometry[] = [], spines: T.BufferGeometry[] = [], ivory = new T.Color(0xcbb98d), root = new T.Color(0x7c5a35);
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5, long = i === 1 || i === 4 ? .026 : .016, g = new T.ConeGeometry(.0052, long, 6).rotateX(PI).translate(a * .027, .066 - long * .42, -.149 + .016 * a * a); teeth.push(dyed(g, ivory)); }
  for (let i = 0; i < 6; i++) { const a = (i - 2.5) / 2.5, long = i === 1 || i === 4 ? .02 : .013; teeth.push(dyed(new T.ConeGeometry(.0046, long, 6).translate(a * .022, -.016 + long * .4, -.112 + .012 * a * a), ivory)); }
  // Small spines along the rim.
  if (crown !== 'broad') for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
    const t = i / 14, a = -.3 + t * 1.75, dir = V(s * Math.cos(a), Math.sin(a), .12 - .1 * t).normalize(), from = V(0, .17, .0), r = clay.cast(from, dir), at = from.addScaledVector(dir, r - .003), big = crown === 'spined' || crown === 'plated' ? 1.7 : 1, g = new T.ConeGeometry(.0042 * big, (.02 + .012 * Math.sin(i * 2.7) ** 2) * big, 5);
    g.translate(0, .008, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().add(V(0, -.25, -.55)).normalize())).translate(at.x, at.y, at.z); spines.push(dyed(g, crown === 'spined' || crown === 'plated' ? ivory : root));
  }
  if (crown === 'broad') for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = .15 + i * .15, dir = V(s * Math.cos(a), Math.sin(a), .25).normalize(), from = V(0, .17, .0), at = from.clone().addScaledVector(dir, clay.cast(from, dir) - .004), g = new T.ConeGeometry(.007, .034, 6).translate(0, .012, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(s * .5, .5, .75).normalize())).translate(at.x, at.y, at.z); spines.push(dyed(g, root)); }
  const arms: Record<string, {flesh: T.BufferGeometry; tusk: T.BufferGeometry}> = {};
  for (const j of mandibles(jaws)) arms[j.name] = {
    flesh: paint(strand([j.arm[0].clone().multiplyScalar(-.3).add(V(0, 0, .012)), ...j.arm], t => j.r * (1.25 - .45 * t) * (1 + .12 * Math.sin(t * 26)), 14, 10), (p, n) => ({tone: .12 + .2 * smooth(n.y, 0, 1), mesh: 0, limb: V(p.x + j.root.x, p.y + j.root.y + 9, p.z + j.root.z), red: .45 * smooth(n.z, .1, .8)})),
    tusk: strand(j.tusk, t => j.r * .62 * (1 - t) ** .75 + .0008, 12, 8)};
  for (const a of Object.values(arms)) { const p = a.tusk.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) ivory.clone().lerp(root, clamp(1 - i / p.count * 1.7, 0, 1) * .8).toArray(c, i * 3); a.tusk.setAttribute('color', new T.BufferAttribute(c, 3)); }
  const one = (l: T.BufferGeometry[]) => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g).map(g => { g.deleteAttribute('uv'); return g; }))!, made = {clay, skin, under, teeth: one(teeth), spines: one(spines), arms}; known.set(id, made); return made;
}

export type Head = {root: T.Group; jaws: {group: T.Group; axis: T.Vector3; high: boolean}[]; locks: T.Group[]; clay: Sculpture; /** What a mask hides, and what is left under it. */ bare: T.Group; under: T.Mesh; eyes: T.Mesh};
/** One head with everything that moves on it. */
export function headOf(o: {crown: Crown; jaws: Jaws; locks: LockLook; eyes: string; /** One tusk was broken. */ chipped?: boolean}, hide: T.Material, bone: T.Material): Head {
  const h = headShapes(o.crown, o.jaws), root = new T.Group(), jaws: Head['jaws'] = []; root.name = 'face';
  const bare = new T.Group(), under = new T.Mesh(h.under, hide); bare.name = 'bare'; under.name = 'under'; under.visible = false; bare.add(new T.Mesh(h.skin, hide), new T.Mesh(h.teeth, bone), new T.Mesh(h.spines, bone)); root.add(bare, under);
  for (const j of mandibles(o.jaws)) { const g = new T.Group(); g.name = j.name; g.position.copy(j.root); g.add(new T.Mesh(h.arms[j.name].flesh, hide), new T.Mesh(h.arms[j.name].tusk, bone)); if (o.chipped && j.name === 'mandible-low-1') { g.children[1].scale.setScalar(.62); g.children[1].position.copy(j.tusk[0]).multiplyScalar(.38); } bare.add(g); jaws.push({group: g, axis: j.axis.clone().normalize(), high: j.name.includes('high')}); }
  const balls: T.BufferGeometry[] = [], iris = new T.Color(o.eyes), black = new T.Color(0x050303);
  for (const s of [-1, 1]) { const c = V(s * .042, .111, -.111), look = V(s * .22, -.05, -1).normalize(), g = new T.SphereGeometry(.0118, 14, 10), p = g.getAttribute('position'), a = new Float32Array(p.count * 3), v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { const k = v.fromBufferAttribute(p, i).normalize().dot(look); (k > .965 ? black : k > .78 ? iris : new T.Color(0x120a08)).toArray(a, i * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); balls.push(g.translate(c.x, c.y, c.z)); }
  const eyes = new T.Mesh(mergeGeometries(balls)!, new T.MeshStandardMaterial({vertexColors: true, roughness: .12, emissive: iris, emissiveIntensity: .16})); eyes.name = 'eyes'; bare.add(eyes);
  return {root, jaws, locks: locksOf(o.locks, h.clay, root), clay: h.clay, bare, under, eyes};
}

/** Three curtains of locks, left, back and right, each free to lag behind the head. */
function locksOf(o: LockLook, clay: Sculpture, root: T.Group) {
  const sheaves: T.BufferGeometry[][] = [[], [], []], base = new T.Color(o.color), ring = new T.Color(o.ring ?? '#8a7348'), streak = new T.Color(o.streak ?? o.color), long = o.long ?? .5, thick = o.thick ?? .0135;
  if (o.from === 'none') return [];
  const put = (points: T.Vector3[], r: number, i: number, side: number) => {
    const c = o.streak && i % 3 === 1 ? streak : base, g = strand(points, t => r * (t < .06 ? .8 + 3 * t : 1.02 - .3 * t) * (t > .9 ? Math.sqrt(Math.max(.02, (1 - t) * 10)) : 1), 12, o.from === 'veil' ? 4 : 6);
    const p = g.getAttribute('position'), a = new Float32Array(p.count * 3), k = new T.Color(); for (let n = 0; n < p.count; n++) { k.copy(c).multiplyScalar(.82 + .3 * Math.sin(n * 1.7 + i) ** 2).toArray(a, n * 3); } g.setAttribute('color', new T.BufferAttribute(a, 3));
    sheaves[side].push(g);
    const curve = new T.CatmullRomCurve3(points);
    for (let q = 0; q < (o.rings ?? 2) && (i * 7 + q * 3) % 5 < 4; q++) { const t = .2 + .17 * q + .05 * ((i * 5 + q) % 3), at = curve.getPointAt(t), dir = curve.getTangentAt(t), band = new T.CylinderGeometry(r * 1.26, r * 1.26, .011 + .008 * ((i + q) % 2), 8, 1, true).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir)).translate(at.x, at.y, at.z); band.deleteAttribute('uv'); sheaves[side].push(dyed(band, ring)); }
  };
  const count = o.count ?? (o.from === 'veil' ? 72 : 38), centre = V(0, .17, .02);
  for (let i = 0; i < count; i++) {
    const row = i % 2, t = (Math.floor(i / 2) + .5 * row + .5) / (count / 2), a = (t * 2 - 1) * (o.from === 'top' ? 1.9 : 2.2), side = a < -.75 ? 0 : a > .75 ? 2 : 1, x = Math.sin(a), z = Math.cos(a);
    const rise = o.from === 'top' ? .95 : (row ? .62 : .12) * (.55 + .45 * Math.cos(a * .9)) + .12 * Math.abs(a) * .3, dir = V(x * Math.cos(rise), Math.sin(rise), z * Math.cos(rise)).normalize(), r = clay.cast(centre, dir), at = centre.clone().addScaledVector(dir, r - .012);
    const l = long * (.86 + .2 * ((i * 13 % 7) / 7)) * (row ? 1.05 : .92), out = V(x, 0, z), wave = .012 * Math.sin(i * 2.3), swell = o.from === 'veil' ? .018 : .045;
    // Out of the skull, over the rim, then straight down along the neck and the shoulders.
    put([at, at.clone().addScaledVector(dir, o.from === 'top' ? .03 : .02).addScaledVector(out, .012), at.clone().addScaledVector(dir, .02).addScaledVector(out, swell * .85 + (o.from === 'top' ? .035 : 0)).add(V(0, -l * .055, 0)), at.clone().addScaledVector(out, swell + (o.from === 'top' ? .055 * (1 + .3 * Math.abs(x)) : 0)).add(V(wave, -l * .22, 0)), at.clone().addScaledVector(out, swell * 1.35 + (o.from === 'top' ? .075 : 0)).add(V(-wave, -l * .6, 0)), at.clone().addScaledVector(out, swell * 1.5 + (o.from === 'top' ? .08 : 0)).add(V(wave, -l, (Math.abs(a) > 1.5 ? -.045 : .02)))], thick * (.88 + .24 * ((i * 11 % 5) / 5)), i, side);
  }
  const m = new T.MeshStandardMaterial({vertexColors: true, roughness: .55});
  return sheaves.filter(s => s.length).map((s, i) => { const g = new T.Group(); g.name = 'locks' + i; g.position.set(0, .2, .02); const q = mergeGeometries(s.map(x => { const y = x.index ? x.toNonIndexed() : x; return y; }))!; q.translate(0, -.2, -.02); g.add(new T.Mesh(q, m)); root.add(g); return g; });
}
/** Opens the four mandibles: 0 at rest, 1 for a roar. */
export function gape(head: Head, open: number, tremble = 0) {
  for (const {group, axis, high} of head.jaws) group.quaternion.setFromAxisAngle(axis, (high ? .85 : .95) * open + tremble * (high ? .05 : -.05));
}
/** Puts the mask on or takes the face out into the light. */
export function cover(head: Head, on: boolean) { head.bare.visible = !on; head.under.visible = on; }
