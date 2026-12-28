import * as T from 'three';
import {Panels} from './Panels';
import {forged, softBox, softRod} from './ExoMatter';
import {hinged, SHAFTS, telescopic, wristStages, type Leaf} from './yautjaMechanics';

/** Weapons of the hunter. `u` runs from the grip towards the point (drawn towards -z), `v` upwards, `w` sideways.
 * The cutting edge faces down unless both sides cut. Metres, at the size of a hunter. */
export type UV = readonly [u: number, v: number];
export type UVW = readonly [u: number, v: number, w: number];
export const tone = {
  steel: 0x7d8791, dark: 0x3d444c, black: 0x24282d, pale: 0xb9c2c8, silver: 0xa9b1b5, bronze: 0x8a5a38, copper: 0x9a5a3a, gold: 0xa8843c,
  bone: 0xb8a37c, ivory: 0xcdbf9d, horn: 0x8f7650, wrap: 0x2c2521, hide: 0xa38a63, leather: 0x4b3124, wood: 0x33302c, redwood: 0x6b2a22,
  red: 0xff3a24, orange: 0xff8a3c, blue: 0x3c66ff, ice: 0xe6f6ff, green: 0x9dff7a, acid: 0xb6ff3a, turquoise: 0x3f9aa6,
};
const TAU = Math.PI * 2;
const at = ([u, v]: UV, w = 0): [number, number, number] => [w, v, -u];
/** Same outline seen from the other side of the axis. */
export const flip = (pts: readonly UV[]): UV[] => pts.map(([u, v]) => [u, -v]);
export const scaled = (pts: readonly UV[], k: number, du = 0, dv = 0, kv = k): UV[] => pts.map(([u, v]) => [u * k + du, v * kv + dv]);
/** Bends a straight outline: the point rises or falls by `rise` along `span`. */
const bent = (pts: readonly UV[], rise: number, from: number, span: number): UV[] => pts.map(([u, v]) => {
  const t = Math.max(0, u - from) / span; return [u - Math.abs(rise) * .25 * t * t, v + rise * t * t];
});

/** Rounds the gentle turns of an outline and keeps its points and notches sharp. */
function eased(pts: readonly UV[], steps = 4): UV[] {
  const n = pts.length, dir = (a: UV, b: UV) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const soft = pts.map((p, i) => { const a = dir(pts[(i + n - 1) % n], p), b = dir(p, pts[(i + 1) % n]); return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < .36; });
  const out: UV[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n], a = soft[i], b = soft[(i + 1) % n];
    out.push(p1);
    if (!a && !b) continue;
    // Tangents never longer than the piece they bend, so that a long side beside a short one does not swell.
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), pull = (from: UV, to: UV) => { const d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; return [(to[0] - from[0]) / d * len, (to[1] - from[1]) / d * len]; };
    const m1 = a ? pull(p0, p2) : pull(p1, p2), m2 = b ? pull(p1, p3) : pull(p1, p2);
    for (let k = 1; k < steps; k++) { const t = k / steps, t2 = t * t, t3 = t2 * t, h = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, -2 * t3 + 3 * t2, t3 - t2]; out.push([h[0] * p1[0] + h[1] * m1[0] + h[2] * p2[0] + h[3] * m2[0], h[0] * p1[1] + h[1] * m1[1] + h[2] * p2[1] + h[3] * m2[1]]); }
  }
  return out;
}

export class Smith extends Panels {
  /** Sharp boxes come out with softened edges. */
  override add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, lit = false) {
    super.add(!lit && shape instanceof T.BoxGeometry ? softBox(shape) : shape, color, x, y, z, lit);
  }
  /** Flat steel cut to an outline, ground along its edges: the bevel is brighter than the flat. */
  blade(outline: readonly UV[], o: {color?: number; edge?: number; thick?: number; bevel?: number; w?: number; holes?: readonly (readonly UV[])[]} = {}) {
    const {color = tone.steel, edge = tone.pale, thick = .012, bevel = .006, w = 0} = o;
    let rim = eased(outline);
    if (T.ShapeUtils.area(rim.map(([u, v]) => new T.Vector2(u, v))) < 0) rim = [...rim].reverse();
    const n = rim.length, land = thick * .08, top = thick / 2, verts: number[] = [], colors: number[] = [];
    const flat = new T.Color(color), ground = new T.Color(edge);
    // The ground part never takes more than its share of a narrow point: both sides meet cleanly at the tip.
    const inner = rim.map((p, k): UV => {
      const a = rim[(k + n - 1) % n], b = rim[(k + 1) % n], na = [a[1] - p[1], p[0] - a[0]], nb = [p[1] - b[1], b[0] - p[0]], la = Math.hypot(na[0], na[1]) || 1, lb = Math.hypot(nb[0], nb[1]) || 1;
      let x = na[0] / la + nb[0] / lb, y = na[1] / la + nb[1] / lb; const l = Math.hypot(x, y);
      if (l < .05) { const m = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1; x = (a[0] - p[0]) / m + (b[0] - p[0]) / lb; y = (a[1] - p[1]) / m + (b[1] - p[1]) / lb; const q = Math.hypot(x, y) || 1; x /= q; y /= q; } else { x /= l; y /= l; }
      let room = Infinity;
      for (let q = 0; q < n; q++) {
        if (q === k || (q + 1) % n === k) continue;
        const c = rim[q], d = rim[(q + 1) % n], ex = d[0] - c[0], ey = d[1] - c[1], det = ex * y - ey * x;
        if (Math.abs(det) < 1e-12) continue;
        const cx = c[0] - p[0], cy = c[1] - p[1], far = (ex * cy - ey * cx) / det, along = (x * cy - y * cx) / det;
        if (far > 1e-6 && along >= 0 && along <= 1) room = Math.min(room, far);
      }
      const deep = Math.min(bevel * Math.min(1.8, 2 / Math.max(.6, l)), room * .4);
      return [p[0] + x * deep, p[1] + y * deep];
    });
    const put = (c: T.Color, ...pts: [UV, number][]) => { for (const [[u, v], d] of pts) { verts.push(w + d, v, -u); colors.push(c.r, c.g, c.b); } };
    const quad = (c: T.Color, a: UV, b: UV, da: number, a2: UV, b2: UV, db: number) => put(c, [a, da], [b, da], [b2, db], [a, da], [b2, db], [a2, db]);
    for (let k = 0; k < n; k++) { const q = (k + 1) % n; quad(ground, rim[k], rim[q], -land, rim[k], rim[q], land); quad(ground, rim[k], rim[q], land, inner[k], inner[q], top); quad(ground, inner[k], inner[q], -top, rim[k], rim[q], -land); }
    const holes = (o.holes ?? []).map(h => T.ShapeUtils.area(h.map(([u, v]) => new T.Vector2(u, v))) > 0 ? [...h].reverse() : [...h]), all = [inner, ...holes].flat();
    for (const h of holes) h.forEach((p, k) => quad(ground, p, h[(k + 1) % h.length], -top, p, h[(k + 1) % h.length], top));
    const flats = T.ShapeUtils.triangulateShape(inner.map(([u, v]) => new T.Vector2(u, v)), holes.map(h => h.map(([u, v]) => new T.Vector2(u, v))));
    for (const [a, b, c] of flats) { put(flat, [all[a], top], [all[b], top], [all[c], top]); put(flat, [all[a], -top], [all[c], -top], [all[b], -top]); }
    const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(verts, 3)).setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    this.add(geo, color, 0, 0, 0);
  }
  /** Light held in the shape of a blade: hot heart, coloured rim. */
  flame(outline: readonly UV[], rim: number, heart: number, w = 0, thick = .02) {
    for (const [color, k, t] of [[rim, 0, thick], [heart, .014, thick * 1.5]] as const) {
      const geo = new T.ExtrudeGeometry(new T.Shape(eased(outline).map(([u, v]) => new T.Vector2(u, v))), {depth: t * .4, bevelEnabled: true, bevelSegments: 1, bevelThickness: t * .3, bevelSize: k + .005, bevelOffset: -k - .005});
      geo.translate(0, 0, -t * .2);
      geo.applyMatrix4(new T.Matrix4().set(0, 0, 1, w, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1));
      this.add(geo, color, 0, 0, 0, true);
    }
  }
  tube(a: UVW, b: UVW, r0: number, r1: number, color: number, sides = 14, lit = false) {
    const p = new T.Vector3(...at([a[0], a[1]], a[2])), q = new T.Vector3(...at([b[0], b[1]], b[2])), span = q.clone().sub(p);
    const geo = lit ? new T.CylinderGeometry(r1, r0, span.length(), sides) : softRod(r1, r0, span.length(), sides);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), span.normalize()));
    const m = p.add(q).multiplyScalar(.5);
    this.add(geo, color, m.x, m.y, m.z, lit);
  }
  rod(u0: number, u1: number, r: number, color: number, r1 = r, sides = 14) { this.tube([u0, 0, 0], [u1, 0, 0], r, r1, color, sides); }
  ring(u: number, r: number, t: number, color: number, v = 0) { this.add(new T.TorusGeometry(r, t, 7, 22), color, 0, v, -u); }
  /** Rounded curve of varying girth: horns, claws, tails, carved grips. */
  horn(path: readonly UVW[], radii: readonly number[], color: number, sides = 9, flat = 1, lit = false, fine = 5) {
    const curve = new T.CatmullRomCurve3(path.map(([u, v, w]) => new T.Vector3(...at([u, v], w))), false, 'catmullrom', .5);
    const steps = (path.length - 1) * fine, spots: number[] = [], index: number[] = [], frames = curve.computeFrenetFrames(steps);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, c = curve.getPointAt(t), k = t * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(k)), r = T.MathUtils.lerp(radii[j], radii[j + 1], k - j);
      const side = new T.Vector3(1, 0, 0), up = frames.tangents[i].clone().cross(side).normalize();
      if (up.lengthSq() < .1) up.copy(frames.normals[i]);
      for (let s = 0; s <= sides; s++) { const a = s / sides * TAU, p = c.clone().addScaledVector(side, Math.cos(a) * r * flat).addScaledVector(up, Math.sin(a) * r); spots.push(p.x, p.y, p.z); }
      if (i < steps) for (let s = 0; s < sides; s++) { const p = i * (sides + 1) + s, q = p + sides + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
    }
    const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(spots, 3)); geo.setIndex(index); geo.computeVertexNormals();
    // The winding follows the direction of travel: turn it so that light falls on the outside.
    const n = geo.attributes.normal, p = geo.attributes.position, mid = curve.getPointAt(0);
    if ((p.getX(0) - mid.x) * n.getX(0) + (p.getY(0) - mid.y) * n.getY(0) + (p.getZ(0) - mid.z) * n.getZ(0) < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; geo.setIndex(index); geo.computeVertexNormals(); }
    this.add(geo, color, 0, 0, 0, lit);
  }
  /** Strips wound round a grip, slightly slanted, each a little apart from the last. */
  wrap(a: UVW, b: UVW, r: number, color: number, turns: number, r1 = r) {
    this.tube(a, b, r * .97, r1 * .97, color);
    const p = new T.Vector3(...at([a[0], a[1]], a[2])), q = new T.Vector3(...at([b[0], b[1]], b[2])), step = p.distanceTo(q) / turns;
    const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), q.clone().sub(p).normalize());
    for (let i = 0; i < turns; i++) {
      const t = (i + .5) / turns, c = p.clone().lerp(q, t), lift = Math.min(.0036, step * .3), geo = new T.TorusGeometry(T.MathUtils.lerp(r, r1, t) * .975, lift, 6, 18);
      geo.scale(1, 1, step * .56 / lift).rotateX(i % 2 ? .13 : .2).applyQuaternion(turn); this.add(geo, color, c.x, c.y, c.z);
    }
  }
  /** Crossed lacing: two thongs climbing in opposite ways. */
  lace(u0: number, u1: number, r: number, color: number, turns: number) {
    for (const s of [-1, 1]) {
      const pts = Array.from({length: turns * 10 + 1}, (_, i) => { const t = i / (turns * 10), a = s * t * turns * Math.PI; return new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, -T.MathUtils.lerp(u0, u1, t)); });
      this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), turns * 14, r * .16, 5), color, 0, 0, 0);
    }
  }
  /** Small lit slit on the side of the weapon, both faces. */
  slit(u: number, v: number, w: number, long: number, turn = 0, color = tone.red, high = .009) {
    for (const s of [-1, 1]) this.add(new T.BoxGeometry(.005, high, long).rotateX(turn), color, s * w, v, -u, true);
  }
  disc(u: number, v: number, r: number, half: number, color: number, sides = 28, r1 = r) { this.add(softRod(r1, r, half * 2, sides).rotateZ(Math.PI / 2), color, 0, v, -u); }
  /** Four-sided point with a fold on each face, as the telescopic spears end. */
  point(u: number, way: number, long: number, wide: number, color: number, barbs = 0, barb = tone.bronze, v = 0, w = 0) {
    const rows = [[0, .42], [.3, 1], [.62, .55], [1, .02]] as const;
    const ring = ([t, k]: readonly [number, number]) => Array.from({length: 8}, (_, i): [number, number, number] => { const a = i / 8 * TAU, r = wide * k * (i % 2 ? .52 : 1); return [w + Math.cos(a) * r, v + Math.sin(a) * r, -(u + way * t * long)]; });
    this.loft(color, (way > 0 ? [...rows].reverse() : rows).map(ring));
    if (barbs) finned(this, u + way * long * .12, way, wide * .6, long * .55, barb, barbs, v, w);
  }
  /** Pours what was made here into another work, turned and moved as told. */
  pour(into: Smith, how: T.Matrix4) { for (const child of this.build('part').children as T.Mesh[]) { into.add(child.geometry.applyMatrix4(how), 0, 0, 0, 0, (child.material as T.Material).type === 'MeshBasicMaterial'); (child.material as T.Material).dispose(); } }
  private readonly leaves: {s: Smith; pivot: UVW; turn: number; lift: number}[] = [];
  /** A piece that turns on a pin at `pivot`: it is drawn open, and folds by `turn`, a little to one side. */
  leaf(pivot: UVW, turn: number, lift = 0) { const s = new Smith(); this.leaves.push({s, pivot, turn, lift}); return s; }
  finish(name: string, rough = .36, metal = .34, wear = .55): T.Object3D {
    const root = forged(this.build(name, {roughness: rough, metalness: metal}), wear);
    const moving = this.leaves.map(({s, pivot, turn, lift}): Leaf => { const group = s.finish('leaf', rough, metal, wear), [x, y, z] = at([pivot[0], pivot[1]], pivot[2]); for (const m of group.children) (m as T.Mesh).geometry.translate(-x, -y, -z); group.position.set(x, y, z); root.add(group); return {group, turn, lift}; });
    if (moving.length) hinged(root, moving);
    return root;
  }
}

/* --- Spears --------------------------------------------------------------------------------------- */
/** Collar where a stage comes out: flat fins lying back against the shaft. */
function finned(s: Smith, u: number, way: number, r: number, long: number, color: number, n = 4, v = 0, w = 0) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + .4, c = Math.cos(a), d = Math.sin(a), at = (t: number, k: number): [number, number, number] => [w + c * r * k, v + d * r * k, -(u + way * t * long)];
    const side = (t: number, k: number, w: number): [number, number, number] => { const [x, y, z] = at(t, k); return [x - d * w, y + c * w, z]; };
    const rows = [[1, .55, .001], [.55, .92, .5], [.1, 1.2, .44], [-.24, 1.42, .02]] as const;
    s.loft(color, (way > 0 ? rows : [...rows].reverse()).map(([t, k, w]) => [side(t, k + .22, 0), side(t, k, r * w), side(t, k - .34, 0), side(t, k, -r * w)]));
  }
}
function bronzeSpear(s: Smith) {
  // A thick sleeve of bark, a window of glyphs at one end, a scaly skin in the middle. Fluted stages come out of it.
  s.rod(-.34, .34, .034, tone.leather, .034, 18);
  for (let i = 0; i < 60; i++) {
    const a = i * 1.0472 + (i % 7) * .31, u = -.33 + (i * .618 % 1) * .54, r = .034 + .003 * (i % 3), twist = .25 * Math.sin(i * 1.7);
    if (u > -.18 && u < .1 || u > .08 && Math.abs(Math.cos(a)) > .5) continue; // Clear of the skin and of the window.
    s.horn([0, .33, .7, 1].map((t): UVW => [u + t * (.08 + .05 * (i % 2)), Math.sin(a + twist * t) * r, Math.cos(a + twist * t) * r]), [.002, .0085, .0065, .002], [tone.leather, 0x6e4636, tone.leather, tone.bronze][i % 4], 6);
  }
  // Skin cut in tongues, with its scales.
  s.rod(-.085, .1, .0385, 0xb9b28a, .0385, 20); s.ring(-.09, .038, .0055, tone.leather);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; s.horn([[.09, Math.sin(a) * .037, Math.cos(a) * .037], [.115, Math.sin(a) * .038, Math.cos(a) * .038], [.142, Math.sin(a + .15) * .036, Math.cos(a + .15) * .036]], [.013, .0105, .004], 0xb9b28a, 7, .7); }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const a = (i + (j % 2) * .5) / 12 * TAU, u = -.075 + j * .0195; s.add(new T.SphereGeometry(1, 6, 4).scale(.0092, .0026, .0088).rotateZ(a - Math.PI / 2), i * j % 5 ? 0xb9b28a : tone.bone, Math.cos(a) * .0385, Math.sin(a) * .0385, -u); }
  for (const w of [-1, 1]) {
    s.box(tone.black, w * .03, 0, -.235, .014, .036, .115); for (const v of [-.022, .022]) s.box(tone.bronze, w * .034, v, -.235, .012, .007, .132);
    for (let i = 0; i < 4; i++) s.box(tone.bronze, w * .035, 0, -.18 - i * .0375, .011, .04, .006);
    for (let i = 0; i < 3; i++) for (const [du, dv, turn] of [[0, .006, 0], [.007, -.006, .9]]) s.add(new T.BoxGeometry(.003, .003, .012).rotateX(turn), tone.red, w * .0378, dv, -(.199 + i * .0375 + du), true);
  }
  for (const way of [1, -1]) {
    const reach = way > 0 ? 1 : .72;
    for (const [from, to, r] of [[.33, .62, .0205], [.6, .9, .0145], [.88, 1.12, .009]]) {
      const a = way * from * (from > .34 ? reach : 1), b = way * to * reach;
      s.rod(a, b, r * .84, 0x6e4636, r * .8, 10); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; s.tube([a, Math.sin(t) * r * .74, Math.cos(t) * r * .74], [b, Math.sin(t) * r * .7, Math.cos(t) * r * .7], r * .3, r * .28, tone.copper, 6); }
    }
    for (const [u, r] of [[.62, .021], [.9, .0155]]) finned(s, way * u * reach, way, r, .1, tone.bronze);
    finned(s, way * .35, way, .03, .1, tone.bronze, 6);
    s.point(way * 1.1 * reach, way, .17, .021, tone.bronze); finned(s, way * 1.14 * reach, way, .0135, .08, tone.copper);
    s.ring(way * .335, .034, .007, tone.leather);
  }
}
function silverSpear(s: Smith) {
  s.rod(-.7, .7, .015, tone.silver); s.rod(-.24, .24, .024, tone.dark);
  for (const u of [-.24, -.12, .12, .24]) { s.rod(u - .028, u + .028, .029, tone.ivory, .029, 12); s.ring(u - .03, .027, .004, tone.steel); s.ring(u + .03, .027, .004, tone.steel); }
  for (let i = 0; i < 7; i++) s.ring(-.09 + i * .03, .0245, .003, tone.black);
  for (const way of [1, -1]) {
    s.rod(way * .7, way * 1.02, .0105, tone.silver); s.rod(way * .62, way * .72, .02, tone.ivory, .016); s.point(way * .7, way, .1, .019, tone.silver, 3, tone.pale);
    s.point(way * 1, way, way > 0 ? .24 : .15, .027, tone.pale, 4, tone.silver);
  }
}
function quarterStaff(s: Smith) {
  s.rod(-.95, .95, .016, tone.steel); s.wrap([-.16, 0, 0], [.16, 0, 0], .021, tone.bone, 9);
  for (const u of [-.55, -.2, .2, .55]) { s.ring(u, .02, .006, tone.dark); s.rod(u - .02, u + .02, .021, tone.silver); }
  s.point(.93, 1, .24, .03, tone.pale, 4, tone.steel); s.point(.8, 1, .12, .026, tone.steel, 4, tone.steel); s.point(-.93, -1, .14, .024, tone.pale, 2, tone.steel);
}
const exileTip: UV[] = [[0, .016], [.06, .03], [.12, .022], [.2, .03], [.29, .03], [.38, .012], [.44, -.022], [.37, -.02], [.28, -.024], [.18, -.03], [.1, -.012], [.05, -.02], [0, -.016]];
function exileSpear(s: Smith) {
  s.rod(-1.02, .95, .0135, tone.black);
  // Carved ochre shaft held between two slanted cuffs.
  s.rod(-.135, .135, .0245, 0x9c6f35, .0235, 18);
  for (let i = 0; i < 15; i++) { const a = i * 1.3 + (i % 4) * .5, u = -.105 + (i * .618 % 1) * .21, r = .0245; s.horn([[u - .012, Math.sin(a) * r, Math.cos(a) * r], [u, Math.sin(a + .5) * r, Math.cos(a + .5) * r], [u + .014, Math.sin(a + .1) * r, Math.cos(a + .1) * r]], [.0009, .0016, .0008], tone.wrap, 4); }
  for (const c of [-1, 1]) {
    for (let i = 0; i < 3; i++) s.add(new T.TorusGeometry(.0255 - i * .0008, .006, 6, 20).rotateX(.42), i % 2 ? tone.black : tone.dark, 0, 0, -c * (.128 + i * .011));
    // Clustered housing with its red window, two shoulders of black horn, and lugs.
    const m = c * .215;
    s.rod(m - .045, m + .045, .0265, tone.dark, .024, 8); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; s.tube([m - .05, Math.sin(a) * .024, Math.cos(a) * .024], [m + .05, Math.sin(a) * .024, Math.cos(a) * .024], .006, .005, tone.black, 7); }
    for (const v of [-1, 1]) { s.horn([[m - c * .075, v * .016, 0], [m - c * .02, v * .043, 0], [m + c * .05, v * .04, 0], [m + c * .115, v * .017, 0]], [.004, .0135, .009, .001], tone.black, 8, .7); s.horn([[m - c * .05, v * .03, .008], [m, v * .05, .008], [m + c * .045, v * .047, .006]], [.002, .005, .001], tone.steel, 6); }
    s.slit(m, 0, .0268, .04, 0, tone.red, .007);
  }
  for (const u of [.4, .56, .72, .86, -.42, -.58, -.76]) { s.rod(u - .03, u + .03, .0185, tone.dark, .0145, 8); s.ring(u - .032, .0165, .003, tone.steel); for (const v of [-1, 1]) s.horn([[u - .03, v * .01, 0], [u + .012, v * .026, v * .004], [u + .055, v * .013, 0]], [.003, .0065, .001], tone.steel, 6, .7); }
  s.blade(scaled(exileTip, 1, .93), {color: tone.dark, thick: .017}); s.horn([[.9, .012, 0], [.97, .036, 0], [1.05, .05, 0]], [.01, .008, .001], tone.black, 7, .6);
  // Foot: a barbed spade.
  s.rod(-1.06, -.98, .022, tone.dark, .017, 8); for (const v of [-1, 1]) s.horn([[-1.05, v * .012, 0], [-1.05, v * .042, 0], [-.965, v * .058, 0]], [.012, .01, .001], tone.black, 7, .6);
  s.blade([[-1.04, .02], [-1.09, .034], [-1.19, 0], [-1.09, -.034], [-1.04, -.02]], {color: tone.dark, edge: tone.silver, thick: .022, bevel: .013});
}
const leafTip: UV[] = [[0, .012], [.05, .03], [.13, .043], [.2, .034], [.27, .02], [.36, 0], [.25, -.026], [.15, -.034], [.06, -.024], [0, -.012]];
function darkSpear(s: Smith) {
  s.rod(-.86, .82, .0155, tone.dark); s.rod(-.36, .36, .026, tone.wrap, .029, 10);
  for (const v of [-1, 1]) s.horn([[-.34, v * .024, .012], [0, v * .03, 0], [.42, v * .022, -.01]], [.006, .008, .003], tone.leather, 6);
  for (let i = 0; i < 6; i++) s.ring(-.3 + i * .115, .0275, .0035, tone.black);
  s.blade(scaled(leafTip, 1, .8), {color: tone.steel, thick: .024, bevel: .012}); s.point(.72, 1, .16, .026, tone.dark, 3, tone.steel);
  s.horn([[.36, .02, 0], [.5, .032, 0], [.64, .014, 0]], [.012, .01, .002], tone.steel, 7); s.point(-.84, -1, .22, .017, tone.steel);
}
/** Three points on a drawn-out shaft: a silver barbed one in the middle, two dark hooked ones that lean back towards it. */
function trident(s: Smith) {
  // Two bright rails over a black core, thinner at each stage, held by housings with a red lamp.
  for (const [a, b, r] of [[-.2, .76, .0135], [-.62, -.16, .0115], [-1.02, -.58, .0085]]) {
    s.rod(a, b, r, tone.black, r, 10);
    for (const w of [-1, 1]) for (const v of [-1, 1]) s.tube([a, v * r * .62, w * r * .72], [b, v * r * .62, w * r * .72], r * .34, r * .34, tone.silver, 6);
  }
  for (const [u, r] of [[.3, .026], [-.18, .025], [-.6, .021]]) {
    s.rod(u - .055, u + .055, r, tone.dark, r * .86, 9); s.ring(u - .055, r * .92, .0045, tone.black); s.ring(u + .055, r * .82, .0045, tone.black);
    for (const v of [-1, 1]) s.horn([[u - .1, v * r * .6, 0], [u - .02, v * r * 1.32, 0], [u + .05, v * r * 1.2, 0], [u + .12, v * r * .6, 0]], [.003, .0085, .007, .001], tone.black, 7, .8);
    s.slit(u, .004, r * 1.0, .03, .5, tone.red, .009); s.slit(u, -.006, r * 1.0, .02, -.6, tone.red, .006);
  }
  s.wrap([-.1, 0, 0], [.2, 0, 0], .0175, tone.wrap, 15);
  // The cross: a knotted head with fins thrown back over the shaft.
  s.horn([[.6, 0, 0], [.67, 0, 0], [.745, 0, 0], [.82, 0, 0]], [.015, .027, .036, .02], tone.dark, 12, .85); finned(s, .7, -1, .027, .1, tone.black, 5); s.ring(.765, .034, .005, tone.steel);
  const half: UV[] = [[.76, .02], [.8, .034], [.808, .019], [.835, .018], [.868, .036], [.874, .018], [.9, .017], [.932, .033], [.938, .016], [.985, .015], [1.035, .046], [1.045, .03], [1.075, .031], [1.092, .037], [1.1, .024], [1.225, 0]];
  s.blade([...half, ...flip(half).reverse().slice(1)], {color: tone.silver, edge: 0xe4eaec, thick: .021, bevel: .014, holes: [[[.985, 0], [1.03, -.006], [1.075, 0], [1.03, .006]]]});
  const side: UV[] = [[.742, .018], [.748, .062], [.722, .098], [.676, .118], [.622, .139], [.676, .166], [.732, .181], [.79, .18], [.838, .162], [.872, .176], [.876, .153], [.925, .148], [.957, .163], [.96, .14], [1.01, .133], [1.036, .146], [1.042, .124], [1.1, .112], [1.165, .078],
    [1.09, .096], [1.03, .108], [1.004, .098], [.992, .115], [.94, .122], [.91, .11], [.9, .126], [.85, .128], [.812, .124], [.794, .108], [.79, .088], [.838, .068], [.796, .058], [.79, .02]];
  for (const v of [1, -1]) {
    s.blade(v > 0 ? side : flip(side), {color: 0x3a3735, edge: 0x6a645d, thick: .026, bevel: .009});
    // Swollen like a knuckle where it turns.
    s.horn([[.765, v * .02, 0], [.758, v * .085, 0], [.75, v * .136, 0], [.8, v * .153, 0], [.88, v * .142, 0]], [.02, .018, .023, .019, .004], 0x4a4038, 11, .95); s.horn([[.74, v * .13, 0], [.68, v * .137, 0], [.625, v * .138, 0]], [.015, .009, .001], 0x5b4c40, 8, .9);
  }
  // A small claw closes the butt.
  s.rod(-1.05, -1.0, .014, tone.dark, .012, 9); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; s.horn([[-1.02, Math.sin(a) * .012, Math.cos(a) * .012], [-1.075, Math.sin(a) * .027, Math.cos(a) * .027], [-1.145, Math.sin(a) * .007, Math.cos(a) * .007]], [.006, .0065, .0006], tone.steel, 7); }
}

/* --- Glaives -------------------------------------------------------------------------------------- */
function hookGlaive(s: Smith) {
  s.rod(-1.08, 1.08, .0145, tone.dark); s.rod(-.2, .2, .021, tone.black); for (let i = 0; i < 12; i++) s.ring(-.18 + i * .033, .0215, .003, tone.dark);
  const anchor = (u: number, way: number, wide: number, r: number) => {
    for (const v of [-1, 1]) s.horn([[u, 0, 0], [u + way * wide * .3, v * wide * .55, 0], [u - way * wide * .1, v * wide * .98, 0], [u - way * wide * .62, v * wide * 1.02, 0]], [r * 1.2, r * 1.3, r * .9, .001], tone.steel, 8, .55);
    s.rod(u - .03, u + .03, r * 1.5, tone.pale, r * 1.5, 10);
  };
  anchor(1.08, 1, .13, .013); anchor(.66, 1, .062, .008); anchor(-.66, -1, .062, .008); anchor(-1.08, -1, .13, .013);
  s.point(1.09, 1, .05, .014, tone.pale); s.point(-1.09, -1, .05, .014, tone.pale);
}
const staffBlade: UV[] = [[0, -.018], [.0, .018], [.12, .022], [.2, .05], [.19, .02], [.36, .026], [.45, .062], [.43, .026], [.56, .032], [.65, .07], [.62, .034], [.72, .03], [.86, -.022], [.72, -.03], [.4, -.03], [.18, -.026]];
function bladeGlaive(s: Smith) {
  s.rod(-.36, .36, .021, tone.black); for (let i = 0; i < 16; i++) s.ring(-.3 + i * .04, .0215, .003, tone.dark);
  for (const u of [-.36, .36]) { s.rod(u - .03, u + .03, .026, tone.steel); s.ring(u, .027, .004, tone.pale); }
  s.blade(scaled(staffBlade, 1, .36), {color: tone.steel, thick: .018, bevel: .01});
  s.blade(scaled(staffBlade, -.88, -.36, 0, -.88), {color: tone.steel, thick: .018, bevel: .01});
}
function skullGlaive(s: Smith) {
  // Knotted cane, a small skull above the grip, thorns tied along it.
  for (let i = 0; i < 17; i++) { const u = -1.06 + i * .13, r = .014 + (i % 3) * .001; s.rod(u, u + .128, r, i % 2 ? tone.horn : tone.bone, r * .93, 9); s.ring(u, .0155, .0045, tone.wrap); }
  s.wrap([-.3, 0, 0], [.06, 0, 0], .019, tone.wrap, 12); for (const u of [-.32, .08]) s.rod(u - .025, u + .025, .022, tone.steel);
  const face = .02, h = .24;
  s.add(new T.SphereGeometry(.036, 18, 14).scale(1.12, 1, .92), tone.ivory, face - .004, .016, -h); s.add(new T.SphereGeometry(.024, 12, 9).scale(1, .8, .96), tone.ivory, face + .016, -.006, -h);
  s.add(new T.BoxGeometry(.022, .02, .032), tone.bone, face + .015, -.031, -h); s.add(new T.BoxGeometry(.012, .008, .052), tone.ivory, face + .028, .02, -h);
  for (const d of [-1, 1]) { s.add(new T.SphereGeometry(.0092, 10, 8), tone.black, face + .0325, .008, -h + d * .0125); s.horn([[h + d * .026, .002, face + .01], [h + d * .02, -.012, face + .026]], [.005, .004], tone.ivory, 6); }
  s.add(new T.ConeGeometry(.0045, .012, 5), tone.black, face + .0385, -.005, -h); for (let i = 0; i < 6; i++) s.box(tone.black, face + .0265, -.0275, -h + (i - 2.5) * .0045, .0015, .0125, .0011); s.box(tone.black, face + .0268, -.028, -h, .0014, .0014, .028);
  const thorn = (u: number, a: number, way: number, long: number) => s.horn([[u, 0, 0], [u + way * long * .5, Math.sin(a) * .045, Math.cos(a) * .045], [u + way * long, Math.sin(a) * .075, Math.cos(a) * .075]], [.009, .0075, .001], tone.ivory, 6);
  for (const [u, a, way, long] of [[.62, 1.2, 1, .13], [.62, 4.3, 1, .12], [.86, 2, -1, .11], [-.7, 1.4, 1, .12], [-.7, 4.4, 1, .12], [-.74, 2.8, -1, .1], [-.74, 6, -1, .1]]) { thorn(u, a, way, long); s.wrap([u - .02, 0, 0], [u + .02, 0, 0], .018, tone.leather, 2); }
  s.blade([[1.1, .012], [1.16, .032], [1.28, .022], [1.4, -.008], [1.26, -.022], [1.14, -.026], [1.1, -.012]], {color: tone.ivory, edge: tone.pale, thick: .016}); s.point(-1.04, -1, .2, .018, tone.ivory);
}
const fangEnd: UV[] = [[0, .02], [.05, .055], [.13, .072], [.12, .044], [.22, .06], [.36, .042], [.5, -.01], [.38, -.03], [.18, -.04], [.02, -.03]];
function fangGlaive(s: Smith) {
  s.rod(-.78, .78, .019, tone.horn, .019, 9); s.wrap([-.17, 0, 0], [.17, 0, 0], .023, tone.wrap, 11);
  for (const way of [1, -1]) {
    s.lace(way * .2, way * .76, .0215, tone.wrap, 5); s.ring(way * .19, .025, .007, tone.steel);
    s.blade(scaled(fangEnd, way, way * .76, 0, way), {color: tone.bone, edge: tone.ivory, thick: .024, bevel: .014});
    for (let i = 0; i < 6; i++) { const u = way * (.27 + i * .085), long = .05 + .03 * (i / 5); s.horn([[u, way * .014, 0], [u + way * .006, way * (.02 + long * .6), 0], [u + way * .024, way * (.02 + long), 0]], [.0085, .006, .0008], tone.ivory, 7); }
  }
}
const starBlade: UV[] = [[0, .016], [.1, .05], [.2, .058], [.36, .03], [.5, 0], [.36, -.03], [.2, -.058], [.1, -.05], [0, -.016]];
function plasmaGlaive(s: Smith) {
  s.rod(-.86, .86, .0155, tone.dark); s.wrap([-.2, 0, 0], [.2, 0, 0], .021, tone.wrap, 12);
  for (const way of [1, -1]) {
    s.rod(way * .74, way * .92, .021, tone.steel, .034, 10); s.ring(way * .92, .034, .007, tone.pale); s.ring(way * .74, .023, .005, tone.bronze);
    for (const v of [-1, 1]) s.horn([[way * .88, v * .03, 0], [way * 1, v * .075, 0], [way * 1.12, v * .062, 0]], [.01, .009, .001], tone.steel, 7);
    s.flame(scaled(starBlade, way, way * .92, 0, way), 0x7fd8ff, tone.ice);
  }
}
function plasmaScythe(s: Smith) {
  s.rod(-.82, .84, .019, tone.black, .022); s.wrap([-.18, 0, 0], [.2, 0, 0], .024, tone.wrap, 12);
  // Fluted rear end, then the steel drum that holds the blade square to the shaft.
  s.rod(-.98, -.82, .044, tone.dark, .024, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.tube([-.99, Math.sin(a) * .036, Math.cos(a) * .036], [-.84, Math.sin(a) * .024, Math.cos(a) * .024], .008, .006, tone.leather, 6); }
  s.rod(.8, .96, .04, tone.dark, .056); s.rod(.95, 1.16, .066, tone.silver, .062, 20); s.rod(1.15, 1.18, .05, tone.steel, .05, 20);
  for (const u of [.955, 1.03, 1.15]) s.ring(u, .066, .006, tone.pale);
  for (const w of [-1, 1]) for (const v of [-.02, .02]) s.box(tone.black, w * .062, v, -1.09, .01, .02, .06);
  s.tube([1.055, -.04, 0], [1.055, -.09, 0], .05, .062, tone.steel, 14);
  s.flame([[1.13, -.08], [1.135, -.2], [1.09, -.34], [1, -.47], [.85, -.6], [.91, -.44], [.95, -.3], [.975, -.18], [.98, -.08]], tone.blue, 0xeaf0ff, 0, .034);
}

/* --- Blades of the hand --------------------------------------------------------------------------- */
function elderSword(s: Smith) {
  const L = 1.02, blade = scaled([[.25, .016], [.55, .024], [.8, .03], [.842, -.001], [.862, .004], [.874, .023], [.884, .011], [.892, .027], [.94, .022], [1, .027], [.95, -.003], [.89, -.028], [.79, -.036], [.53, -.028], [.47, -.02], [.43, -.012], [.412, -.024], [.375, -.01], [.34, -.007], [.25, -.013]], L, -.13);
  s.blade(blade, {color: tone.dark, edge: 0x98a3b4, thick: .013, bevel: .0085});
  s.wrap([-.12, 0, 0], [.14, .004, 0], .024, tone.hide, 9, .021); s.add(new T.SphereGeometry(.028, 12, 9), tone.hide, 0, -.004, .125); s.horn([[.1, .02, 0], [.15, .014, .01], [.17, -.012, 0]], [.012, .012, .008], tone.hide, 7);
}
function longSword(s: Smith) {
  const flat: UV[] = [[.3, .017], [.33, .03], [.6, .02], [.8, .024], [.9, .026], [.94, .03], [1, 0], [.95, -.008], [.915, -.01], [.895, -.02], [.86, -.021], [.835, -.012], [.76, -.026], [.7, -.032], [.67, -.033], [.645, -.02], [.55, -.026], [.49, -.034], [.455, -.033], [.43, -.019], [.36, -.02], [.3, -.015]];
  const curve = (p: readonly UV[]) => bent(scaled(p, 1.28, -.2), .11, .1, .98);
  s.blade(curve(flat), {color: tone.black, edge: 0xb7bfd2, thick: .015, bevel: .0095});
  // Living guard with three lit slits, then a carved grip and its spike.
  s.horn([[.1, -.006, 0], [.16, .012, 0], [.25, .006, 0]], [.02, .036, .012], tone.dark, 12, .72); s.horn([[.12, .03, 0], [.19, .042, 0], [.27, .026, 0]], [.006, .01, .001], tone.steel, 7); s.horn([[.12, -.028, 0], [.2, -.04, 0], [.27, -.028, 0]], [.006, .009, .001], tone.steel, 7);
  s.slit(.15, .017, .0255, .022, .5); s.slit(.185, -.004, .0245, .022, -.4); s.slit(.125, -.012, .02, .014, .2);
  s.wrap([-.17, .006, 0], [.11, 0, 0], .0185, tone.wrap, 13); s.point(-.17, -1, .09, .017, tone.steel);
}
function foldSword(s: Smith) {
  s.blade([[.14, .026], [.98, .026], [1.02, .012], [1.0, -.024], [.14, -.026]], {color: tone.steel, thick: .013, bevel: .007});
  // Fuller and the overlap of its two halves.
  for (const w of [-1, 1]) { s.box(tone.dark, w * .0065, .009, -.55, .002, .01, .76); s.box(tone.dark, w * .0066, 0, -.56, .002, .05, .004); }
  s.rod(.1, .16, .03, tone.steel, .026, 8); s.box(tone.dark, 0, 0, -.115, .034, .09, .024); s.wrap([-.13, 0, 0], [.1, 0, 0], .021, tone.redwood, 9); s.rod(-.17, -.13, .024, tone.steel, .028, 8);
}
function notchSword(s: Smith) {
  const outline = bent([[.1, .02], [.3, .026], [.42, .03], [.45, .05], [.49, .034], [.53, .055], [.57, .038], [.61, .06], [.65, .042], [.69, .062], [.73, .045], [.82, .03], [.93, -.02], [.83, -.052], [.68, -.066], [.5, -.056], [.3, -.036], [.1, -.02]], .07, .3, .65);
  s.blade(outline, {color: 0xa8895f, edge: tone.pale, thick: .013, bevel: .014, holes: [scaled(Array.from({length: 14}, (_, i): UV => [Math.cos(-i / 14 * TAU), Math.sin(-i / 14 * TAU)]), .009, .7, .012)]});
  s.horn([[-.14, -.02, 0], [-.05, .004, 0], [.12, 0, 0]], [.02, .021, .024], tone.leather, 10, .7); s.horn([[-.13, -.02, 0], [-.18, -.045, 0]], [.02, .012], tone.leather, 9, .7); s.ring(.11, .024, .006, tone.steel);
}
/** No round guard: dark red strands grow out of the grip and hold the root of a long bright blade. */
function katana(s: Smith) {
  const arc = (pts: readonly UV[]) => bent(pts, .075, .2, 1.15);
  s.blade(arc([[.2, .024], [.7, .0245], [1.2, .023], [1.285, .02], [1.36, .004], [1.29, -.016], [1.2, -.021], [.7, -.024], [.2, -.024]]), {color: 0xaab4ba, edge: 0xf0f5f7, thick: .013, bevel: .011});
  // The temper line, and the fine joints across it.
  for (const w of [-1, 1]) {
    for (let i = 0; i < 15; i++) { const [[u, v]] = arc([[.5 + i * .052, -.0085 + .0022 * Math.sin(i * 2.1)]]); s.add(new T.BoxGeometry(.0012, .0022, .056).rotateX(.075 / 1.15 + .05 * Math.cos(i * 2.1)), tone.steel, w * .0064, v, -u); }
    for (const at of [.62, .84, 1.06]) { const [[u, v]] = arc([[at, -.001]]); s.add(new T.BoxGeometry(.0012, .036, .002).rotateX(.35), tone.steel, w * .0064, v, -u); }
  }
  const root = 0x571c1b;
  s.horn([[.1, 0, 0], [.2, .004, 0], [.34, .004, 0], [.42, .004, 0]], [.021, .034, .027, .009], root, 12, .6);
  for (const w of [-1, 1]) for (const [v0, v1, far, tint] of [[.026, .036, .5, root], [.012, .02, .44, tone.black], [-.002, .0, .47, root], [-.016, -.02, .4, tone.black], [-.026, -.034, .45, root]] as const)
    s.horn([[.06, v0 * .7, w * .014], [.16, v0 * 1.35, w * .023], [.3, v1, w * .019], [far, v1 * .75 + .008, w * .0075]], [.006, .0088, .0066, .0008], tint, 7);
  s.horn([[.33, .034, 0], [.4, .047, 0], [.485, .043, 0]], [.006, .0075, .0008], tone.gold, 7, .8); s.horn([[.35, -.028, 0], [.41, -.034, 0], [.475, -.026, 0]], [.005, .006, .0008], tone.gold, 7, .8);
  s.wrap([-.22, 0, 0], [.09, 0, 0], .019, tone.redwood, 15, .0205);
  s.rod(-.26, -.215, .0215, tone.redwood, .023, 10); s.ring(-.262, .02, .0045, tone.gold); s.point(-.262, -1, .085, .018, tone.gold);
}
/** One of the two temple sabres: ivory collar with its lamp, fluted plates, lights along the back, a broad rising point. */
function templeSabre(s: Smith) {
  const steel = 0x596067;
  s.blade([[.06, .036], [.2, .035], [.24, .041], [.3, .037], [.4, .044], [.56, .056], [.61, .074], [.68, .072], [.79, .074], [.92, .082], [.82, .012], [.73, -.03], [.63, -.056], [.53, -.058], [.475, -.03], [.4, -.022], [.27, -.028], [.06, -.034]], {color: steel, edge: 0xa7b0b7, thick: .014, bevel: .0085});
  // Plates laid one on the next, each fluted like a fan; a red light where two of them meet.
  for (const [u0, u1] of [[.12, .2], [.2, .3], [.3, .415], [.415, .56]]) for (const w of [-1, 1]) {
    s.blade([[u0, .03], [u1 - .012, .034 + (u1 - .3) * .05], [u1, .012], [u1 - .02, -.016], [u0, -.024]], {color: 0x474d54, edge: tone.silver, thick: .004, bevel: .003, w: w * .0072});
    for (let i = 0; i < 7; i++) { const t = i / 6, long = (u1 - u0) * .62; s.add(new T.BoxGeometry(.0014, .0018, long).rotateX((t - .5) * .42), tone.pale, w * .0096, -.014 + t * .036, -(u0 + .016 + long / 2)); }
  }
  for (const [u, v] of [[.2, .036], [.3, .038], [.415, .045], [.565, .06]]) { s.add(new T.BoxGeometry(.0205, .02, .013).rotateX(.75), tone.black, 0, v - .004, -u); s.slit(u, v - .002, .0108, .018, .75, tone.red, .0055); s.add(new T.BoxGeometry(.011, .004, .017).rotateX(.75), tone.red, 0, v + .006, -u - .004, true); }
  // Carved collar: a wing lies along the back, two lips close on the root of the blade.
  s.horn([[-.01, 0, 0], [.035, .004, 0], [.085, 0, 0]], [.026, .046, .034], tone.ivory, 14, .62);
  s.horn([[.03, .036, 0], [.09, .06, 0], [.15, .058, 0], [.205, .044, 0]], [.012, .0155, .01, .001], tone.ivory, 9, .8); s.horn([[.02, .04, 0], [.055, .078, 0], [.1, .088, 0]], [.01, .009, .001], tone.bone, 8, .7);
  s.horn([[.03, -.034, 0], [.08, -.05, 0], [.13, -.036, 0]], [.012, .0125, .001], tone.ivory, 9, .8);
  for (const w of [-1, 1]) { s.add(new T.TorusGeometry(.0165, .004, 7, 22).rotateY(Math.PI / 2), tone.bone, w * .029, .002, -.04); s.add(new T.SphereGeometry(.0125, 12, 8).scale(.5, 1, 1), tone.red, w * .029, .002, -.04, true); s.horn([[.0, .018, w * .022], [.045, .032, w * .026], [.1, .022, w * .016]], [.003, .005, .001], tone.bone, 6); }
  s.wrap([-.165, 0, 0], [-.005, 0, 0], .0205, 0x5a3328, 8); s.rod(-.2, -.16, .025, tone.ivory, .023, 9); for (const w of [-1, 1]) s.add(new T.SphereGeometry(.009, 10, 7).scale(.5, 1, 1), tone.red, w * .0235, 0, .18, true);
}
/** The whole cutting side burns red, from the point down to the round notch before the guard. */
function emberBlade(s: Smith) {
  const k = 1.22, put = (pts: readonly UV[]): UV[] => scaled(pts, k, .1);
  const cut: UV[] = [[.737, .19], [.69, .118], [.62, .058], [.55, .024], [.49, .0045], [.43, -.012], [.37, -.024], [.345, -.026], [.326, -.006], [.24, -.012], [.16, -.022], [.09, -.036], [.05, -.047], [.052, -.03], [.045, -.012], [.026, -.004], [.006, -.012]];
  s.blade(put([[0, .034], [.16, .036], [.36, .062], [.5, .1], [.533, .121], [.555, .113], [.62, .137], ...cut, [0, -.02]]), {color: 0x646a70, edge: 0xdfe5e8, thick: .015, bevel: .012});
  // White hot in the middle of a red line.
  const line = put(cut.slice(0, 16));
  for (const [r, c, wide] of [[.0072, tone.red, 1], [.0026, 0xffc4b0, 3]] as const) s.add(new T.TubeGeometry(new T.CatmullRomCurve3(line.map(([u, v]) => new T.Vector3(0, v, -u)), false, 'catmullrom', .35), 90, r, 7).scale(wide, 1, 1), c, 0, 0, 0, true);
  const [[ku, kv]] = put([[.345, -.02]]); s.disc(ku, kv, .015, .0135, tone.steel, 16); s.disc(ku, kv, .007, .0155, tone.dark, 12);
  // Long scars in the flat, worn bone along the back, and the double spur of the guard.
  for (const w of [-1, 1]) {
    for (const [a, b] of [[[.24, .022], [.5, .082]], [[.27, .012], [.47, .054]], [[.33, .012], [.43, .03]]] as [UV, UV][]) { const [[u0, v0], [u1, v1]] = put([a, b]); s.tube([u0, v0, w * .0078], [u1, v1, w * .0072], .0016, .0008, tone.black, 5); }
    for (const [u, v, long, r, up] of [[.1, .022, .13, .014, .02], [.125, .044, .14, .013, .004], [.19, .03, .1, .0095, .018], [.225, .052, .09, .009, .002], [.15, .006, .07, .007, -.004]] as const) s.horn([[u - .02, v - .004, w * .006], [u + long * .3, v + up * .8, w * .011], [u + long * .65, v + up, w * .0095], [u + long, v + up * .7, w * .006]], [.004, r, r * .7, .001], u > .18 ? tone.bone : tone.ivory, 8, .75);
  }
  s.horn([[.07, .035, 0], [.13, .056, 0], [.2, .057, 0], [.33, .05, 0]], [.014, .016, .012, .001], tone.ivory, 9, .8);
  s.horn([[.04, .03, 0], [.075, .012, 0], [.085, -.03, 0], [.05, -.08, 0]], [.012, .024, .02, .012], tone.dark, 11, .75);
  for (const w of [-1, 1]) s.horn([[.066, -.06, w * .006], [.05, -.11, w * .011], [.03, -.16, w * .013], [.018, -.205, w * .012]], [.011, .0095, .0065, .0006], tone.silver, 8, .7);
  s.wrap([-.19, 0, 0], [.055, .004, 0], .0205, tone.ivory, 10, .0225); s.horn([[-.18, 0, 0], [-.215, -.004, 0], [-.25, -.022, 0]], [.022, .025, .006], tone.dark, 10);
}
function boneSickle(s: Smith) {
  // Ringed horn growing out of the grip and closing on itself.
  const path: UVW[] = [[.2, .02, 0], [.36, .08, 0], [.52, .095, 0], [.66, .06, 0], [.755, -.03, 0], [.76, -.12, 0], [.7, -.2, 0]], girth = [.036, .034, .031, .028, .022, .013, .001];
  s.horn(path, girth, tone.horn, 12, .5);
  const curve = new T.CatmullRomCurve3(path.map(([u, v, w]) => new T.Vector3(...at([u, v], w))), false, 'catmullrom', .5);
  for (let i = 0; i < 40; i++) { const t = .02 + i * .0215, c = curve.getPointAt(t), k = t * 6, j = Math.floor(k), r = T.MathUtils.lerp(girth[j], girth[j + 1], k - j), geo = new T.TorusGeometry(r, .0036, 5, 16).scale(.52, 1, 1); geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), curve.getTangentAt(t))); s.add(geo, i % 2 ? tone.bone : tone.horn, c.x, c.y, c.z); }
  s.wrap([-.16, -.05, 0], [.22, .025, 0], .023, tone.wrap, 15, .028); s.ring(.05, .026, .005, tone.leather, .001); s.add(new T.SphereGeometry(.026, 11, 8), tone.leather, 0, -.052, .17);
}
function handScythe(s: Smith) {
  // Held across: the grip stands upright in the fist, both points run ahead of it.
  const k = .0016, up: UV[] = [[25, 60], [-22, 98], [35, 133], [125, 160], [215, 163], [295, 151], [360, 131], [275, 136], [175, 133], [105, 118], [55, 88]], low: UV[] = [[18, -57], [-10, -112], [55, -135], [125, -142], [195, -128], [125, -124], [75, -107], [40, -82]];
  s.blade(scaled(up, k), {color: tone.silver, thick: .016, bevel: .012}); s.blade(scaled(low, k), {color: tone.silver, thick: .016, bevel: .012});
  for (const [u, v, turn] of [[150, 148, .3], [250, 150, .1], [70, -122, -.4]]) for (const w of [-1, 1]) s.add(new T.BoxGeometry(.002, .036, .003).rotateX(turn), tone.dark, w * .0078, v * k, -u * k);
  s.wrap([-.005, -.105, 0], [.005, .115, 0], .022, tone.black, 9); s.horn([[-.02, .1, 0], [-.05, .07, 0], [-.045, .03, 0]], [.012, .009, .001], tone.steel, 7);
}

/* --- Heavy ---------------------------------------------------------------------------------------- */
const axeHead: UV[] = [[.93, -.035], [1.04, -.03], [1.1, -.055], [1.22, -.1], [1.37, -.17], [1.41, -.24], [1.33, -.315], [1.2, -.335], [1.06, -.31], [.94, -.25], [.86, -.14], [.895, -.17], [.93, -.185], [.95, -.175], [.965, -.2], [1.02, -.205], [1.05, -.16], [1.01, -.12], [.95, -.1]];
function greatAxe(s: Smith) {
  s.wrap([-.28, 0, 0], [-.06, 0, 0], .021, tone.wrap, 9); s.rod(-.06, .8, .02, tone.wood, .023, 9); for (let i = 0; i < 9; i++) { const a = i * 2.4; s.horn([[-.02 + i * .08, Math.sin(a) * .019, Math.cos(a) * .019], [.05 + i * .08, Math.sin(a + .4) * .023, Math.cos(a + .4) * .023], [.12 + i * .08, Math.sin(a + .8) * .02, Math.cos(a + .8) * .02]], [.002, .005, .002], tone.steel, 5); }
  s.wrap([.72, 0, 0], [.8, 0, 0], .026, tone.wrap, 4);
  // Clawed foot and its ring.
  s.horn([[-.27, 0, 0], [-.4, .006, 0], [-.54, -.012, 0]], [.026, .034, .026], tone.steel, 10, .7); s.horn([[-.3, .02, 0], [-.42, .05, 0], [-.52, .042, 0]], [.004, .014, .003], tone.pale, 7); s.horn([[-.52, -.02, 0], [-.57, -.06, 0], [-.54, -.11, 0]], [.018, .012, .001], tone.steel, 8, .7); s.add(new T.TorusGeometry(.026, .004, 6, 20).rotateY(Math.PI / 2), tone.dark, 0, .03, .575);
  // Living collar, hub with three lit slits, crescent, upper horn, ring on the back.
  s.horn([[.76, .004, 0], [.86, .02, 0], [1, .006, 0], [1.12, 0, 0]], [.026, .046, .038, .03], tone.steel, 10, .72); s.horn([[.78, -.02, 0], [.88, -.05, 0], [.97, -.04, 0]], [.01, .015, .003], tone.pale, 7);
  s.disc(1.15, 0, .088, .034, tone.dark, 30, .088); s.disc(1.15, 0, .07, .038, tone.steel, 30); s.disc(1.15, 0, .05, .041, tone.dark, 30); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .4; s.slit(1.15 + Math.cos(a) * .046, Math.sin(a) * .046, .042, .034, a, tone.red, .01); }
  // The iron turns on its hub: folded, it lies back along the shaft.
  const iron = s.leaf([1.15, 0, 0], -2.7, .03); iron.blade(axeHead, {color: tone.dark, edge: tone.pale, thick: .024, bevel: .018});
  for (const w of [-1, 1]) for (const [u, v, r] of [[1.17, -.22, .035], [1.27, -.23, .026], [1.08, -.24, .024]]) iron.add(new T.TorusGeometry(r, .0022, 4, 20, 5).rotateY(Math.PI / 2), tone.steel, w * .012, v, -u);
  s.blade([[1.17, .04], [1.24, .02], [1.3, -.02], [1.37, -.12], [1.42, -.2], [1.41, -.1], [1.36, .03], [1.38, .12], [1.33, .16], [1.34, .1], [1.29, .06], [1.24, .085], [1.18, .095]], {color: tone.dark, edge: tone.steel, thick: .026, bevel: .01});
  s.horn([[1.2, .08, 0], [1.13, .15, 0], [1.03, .13, 0], [1.02, .055, 0]], [.012, .013, .012, .009], tone.steel, 8, .7);
}
function warHook(s: Smith) {
  // Carved wood over steel rails, claw at the foot.
  s.horn([[-.3, 0, 0], [-.05, .006, 0], [.2, .012, 0], [.42, .03, 0], [.52, .02, 0]], [.026, .023, .026, .036, .03], tone.leather, 10, .8);
  for (const w of [-1, 1]) { s.tube([-.3, -.026, w * .014], [.12, -.02, w * .016], .007, .007, tone.pale, 8); s.tube([.1, -.022, w * .017], [.5, -.014, w * .02], .008, .009, tone.steel, 8); for (let i = 0; i < 4; i++) s.horn([[-.24 + i * .17, .02, w * .012], [-.16 + i * .17, .008, w * .024], [-.07 + i * .17, .02, w * .014]], [.002, .0045, .002], tone.wrap, 5); }
  s.horn([[-.26, .02, 0], [-.35, .01, 0], [-.41, -.012, 0], [-.43, -.055, 0]], [.026, .023, .015, .001], tone.steel, 8, .8);
  // Head: layered plates, long upper beak turned back, lower claw.
  s.blade([[.46, .05], [.55, .075], [.63, .062], [.73, .08], [.86, .09], [.96, .06], [1, .01], [.985, -.05], [.93, -.075], [.86, -.045], [.72, -.03], [.55, -.045], [.46, -.03]], {color: tone.dark, edge: tone.steel, thick: .084, bevel: .02});
  s.blade([[.98, .05], [.95, .1], [.87, .135], [.77, .165], [.66, .172], [.58, .15], [.66, .148], [.72, .13], [.79, .09], [.88, .075]], {color: tone.black, edge: tone.steel, thick: .05, bevel: .014});
  s.horn([[.95, .03, 0], [.985, .0, 0], [.975, -.05, 0]], [.03, .034, .02], tone.pale, 9, 1.3);
  s.horn([[.95, -.05, 0], [.935, -.13, 0], [.88, -.2, 0], [.8, -.235, 0]], [.026, .022, .015, .001], tone.steel, 9, .6); s.horn([[.8, -.05, 0], [.66, -.075, 0], [.55, -.055, 0]], [.018, .017, .004], tone.dark, 8);
  for (const w of [-1, 1]) for (let i = 0; i < 3; i++) s.add(new T.TorusGeometry(.024 + i * .013, .002, 4, 16, 3.4).rotateY(Math.PI / 2).rotateX(.6), tone.steel, w * .0425, .035, -.72);
  s.slit(.87, .025, .0425, .05, .1, tone.red, .011); s.slit(.76, -.004, .0425, .012, 0, tone.red, .012); s.slit(.42, .015, .031, .02, .2, tone.red, .006);
}
function warClub(s: Smith) {
  s.horn([[-.27, 0, 0], [0, .003, 0], [.24, 0, 0]], [.023, .024, .031], tone.wrap, 11); for (let i = 0; i < 12; i++) { const a = i * 2.4, u = -.24 + i * .037; s.horn([[u, Math.sin(a) * .023, Math.cos(a) * .023], [u + .03, Math.sin(a + .5) * .028, Math.cos(a + .5) * .028], [u + .08, Math.sin(a + .7) * .024, Math.cos(a + .7) * .024]], [.002, .0055, .002], tone.wood, 5); }
  for (const [u, r] of [[.25, .036], [.3, .04], [.35, .044]]) { s.rod(u - .018, u + .022, r, tone.steel, r * .94, 18); s.ring(u - .016, r, .005, tone.pale); }
  // Ornate foot with its hook.
  s.horn([[-.25, 0, 0], [-.34, .003, 0], [-.42, -.004, 0]], [.026, .034, .028], tone.silver, 10, .75); s.horn([[-.27, .02, 0], [-.35, .044, 0], [-.42, .034, 0]], [.004, .011, .002], tone.pale, 7); s.horn([[-.41, .01, 0], [-.46, -.012, 0], [-.49, .022, 0]], [.017, .012, .001], tone.steel, 8, .7);
  // Head: a flattened mass of overlapping plates, cut slantwise.
  s.horn([[.34, 0, 0], [.46, .004, 0], [.6, .006, 0], [.74, .004, 0], [.82, .002, 0]], [.044, .068, .087, .094, .08], 0x5a6169, 16, .62);
  for (const w of [-1, 1]) {
    s.horn([[.35, .02, w * .026], [.5, .056, w * .034], [.66, .05, w * .048], [.81, .07, w * .03]], [.008, .026, .036, .012], tone.pale, 9, .55);
    s.horn([[.36, -.012, w * .026], [.5, .0, w * .042], [.66, -.03, w * .05], [.82, -.022, w * .034]], [.008, .02, .032, .012], tone.dark, 9, .5);
    s.horn([[.4, -.034, w * .02], [.56, -.056, w * .034], [.76, -.06, w * .034]], [.006, .02, .008], tone.silver, 8, .5);
  }
  s.horn([[.8, .085, 0], [.845, .03, 0], [.84, -.04, 0], [.8, -.075, 0]], [.014, .019, .018, .01], tone.pale, 9, 1.9);
  s.blade([[.27, -.045], [.33, -.062], [.45, -.085], [.6, -.098], [.8, -.092], [.86, -.105], [.8, -.13], [.66, -.152], [.5, -.142], [.36, -.105], [.25, -.055]], {color: tone.silver, edge: 0xdfe6ea, thick: .018, bevel: .013});
}
const hammerFace: UV[] = [[.4, .03], [.38, .075], [.4, .115], [.45, .135], [.49, .13], [.505, .105], [.55, .1], [.59, .13], [.6, .18], [.63, .185], [.7, .172], [.76, .135], [.79, .085], [.79, .045], [.74, .035], [.7, .045], [.66, .07], [.56, .07], [.5, .055], [.47, .03]];
function runeHammer(s: Smith) {
  s.rod(-.36, .42, .03, tone.wood, .033, 9); for (let i = 0; i < 14; i++) { const a = i * 2.4, u = -.33 + (i * .618 % 1) * .6; s.horn([[u, Math.sin(a) * .03, Math.cos(a) * .03], [u + .06, Math.sin(a + .1) * .0335, Math.cos(a + .1) * .0335], [u + .14, Math.sin(a) * .03, Math.cos(a) * .03]], [.002, .005, .002], tone.black, 5); }
  s.lace(-.05, .3, .0345, tone.redwood, 5); s.wrap([-.3, 0, 0], [-.24, 0, 0], .035, tone.redwood, 2); s.wrap([-.18, 0, 0], [-.12, 0, 0], .035, tone.redwood, 2);
  s.horn([[-.34, 0, 0], [-.4, -.004, 0]], [.034, .026], tone.dark, 9); s.add(new T.TorusGeometry(.033, .0055, 7, 24).rotateY(Math.PI / 2), tone.steel, 0, 0, .435);
  // Two engraved striking faces on either side of an open cage.
  for (const side of [hammerFace, flip(hammerFace).reverse()]) {
    const v = side === hammerFace ? 1 : -1;
    s.blade(side, {color: 0x5a6066, edge: 0x8b9298, thick: .16, bevel: .012});
    for (const w of [-1, 1]) {
      for (const [u, h] of [[.42, .1], [.45, .06], [.62, .16], [.72, .14], [.76, .08], [.64, .1]]) s.add(new T.SphereGeometry(.0062, 7, 5), tone.pale, w * .08, v * h, -u);
      // Eight-armed sign.
      for (let i = 0; i < 4; i++) s.add(new T.BoxGeometry(.003, .003, .06).rotateX(i * Math.PI / 4), tone.black, w * .0805, v * .122, -.69);
      s.add(new T.BoxGeometry(.003, .003, .03), tone.black, w * .0805, v * .118, -.43); s.add(new T.BoxGeometry(.003, .022, .003), tone.black, w * .0805, v * .118, -.43);
    }
  }
  s.rod(.38, .5, .052, tone.dark, .044, 8); for (const w of [-1, 1]) { s.tube([.46, 0, w * .055], [.72, 0, w * .055], .012, .01, tone.dark, 8); for (const v of [-1, 1]) s.horn([[.5, v * .02, w * .04], [.6, v * .05, w * .05], [.71, v * .02, w * .06]], [.007, .009, .006], tone.bronze, 6); }
  s.disc(.73, 0, .074, .075, tone.dark, 26); s.disc(.73, 0, .058, .08, tone.steel, 26); s.disc(.73, 0, .042, .083, tone.black, 26);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI; s.slit(.73 + Math.cos(a) * .044, Math.sin(a) * .044, .0845, .034, a, tone.red, .011); }
  s.horn([[.77, .075, 0], [.825, .03, 0], [.825, -.03, 0], [.77, -.075, 0]], [.012, .018, .018, .012], tone.steel, 8, 3.2);
}
function maul(s: Smith) {
  // The handle stands square to the blade; the rear is twice as long as the front.
  const front: UV[] = [[0, .03], [.09, .05], [.12, .1], [.17, .062], [.3, .034], [.46, -.03], [.3, -.03], [.12, -.04], [0, -.045]];
  const back: UV[] = [[0, -.045], [-.12, -.055], [-.22, -.075], [-.26, -.13], [-.31, -.085], [-.46, -.09], [-.54, -.14], [-.57, -.09], [-.75, -.06], [-.93, .02], [-.72, .01], [-.5, -.012], [-.38, -.01], [-.33, .03], [-.26, .006], [-.12, .02], [0, .03]];
  s.blade([...front, ...back.slice(1, -1)], {color: tone.steel, thick: .026, bevel: .016});
  for (const w of [-1, 1]) { s.horn([[-.6, -.045, w * .012], [-.3, -.035, w * .017], [.05, -.004, w * .016], [.28, .006, w * .011]], [.003, .011, .013, .003], tone.dark, 7, .6); s.disc(0, -.004, .034, .02, tone.dark, 20); }
  s.wrap([0, .02, 0], [-.01, .17, 0], .0205, tone.wrap, 8); s.tube([0, 0, 0], [0, .03, 0], .03, .025, tone.steel, 12); s.add(new T.SphereGeometry(.026, 12, 9), tone.steel, 0, .18, .01);
}

/* --- Daggers -------------------------------------------------------------------------------------- */
function riteDagger(s: Smith) {
  // Two parallel prongs; five barbs lean back along each outer side.
  const half: UV[] = [[.17, .008], [.32, .008], [.33, .014], [.62, .011], [.62, .015], [.5, .03], [.475, .042], [.468, .042], [.48, .031], [.477, .024], [.462, .026], [.43, .046], [.41, .05], [.4, .049], [.424, .036], [.422, .026], [.408, .027], [.375, .05], [.355, .054], [.345, .053], [.37, .037], [.366, .027], [.35, .028], [.315, .053], [.29, .058], [.28, .057], [.306, .042], [.303, .029], [.285, .03], [.24, .058], [.19, .058], [.175, .055], [.228, .045], [.236, .038], [.232, .03], [.17, .034]];
  for (const pts of [half, flip(half).reverse()]) s.blade(pts, {color: tone.pale, edge: 0xe8eef0, thick: .013, bevel: .0035});
  s.horn([[-.13, 0, 0], [-.05, .002, 0], [.05, 0, 0], [.12, 0, 0], [.19, 0, 0]], [.017, .02, .021, .029, .02], tone.silver, 12, .72);
  for (const v of [-1, 1]) { s.horn([[.06, v * .018, 0], [.1, v * .036, 0], [.155, v * .032, 0], [.19, v * .018, 0]], [.004, .009, .008, .002], tone.bronze, 7); s.add(new T.SphereGeometry(.009, 9, 7), tone.turquoise, 0, v * .03, -.085); }
  for (const u of [-.09, -.03, .03]) s.ring(u, .0205, .0035, tone.steel); s.rod(-.155, -.125, .017, tone.turquoise, .019, 12);
  s.horn([[-.14, 0, 0], [-.19, .008, 0], [-.22, .036, 0], [-.215, .064, 0]], [.013, .01, .006, .0008], tone.gold, 8);
}
function resinDagger(s: Smith) {
  const holes = [[.2, .012, .012], [.245, -.008, .009], [.285, .008, .0085], [.33, -.003, .0065], [.375, .004, .005]].map(([u, v, r]) => Array.from({length: 12}, (_, i): UV => [u + Math.cos(-i / 12 * TAU) * r * 1.25, v + Math.sin(-i / 12 * TAU) * r]));
  s.blade([[.1, .022], [.14, .016], [.17, .03], [.22, .034], [.26, .024], [.3, .03], [.36, .022], [.4, .028], [.5, .016], [.62, 0], [.5, -.014], [.41, -.024], [.36, -.018], [.31, -.026], [.25, -.022], [.21, -.032], [.16, -.026], [.13, -.014], [.1, -.02]], {color: 0x41513c, edge: 0x7e8a5c, thick: .015, bevel: .006, holes});
  // Folded wings as a guard, three horns as a pommel.
  for (const v of [-1, 1]) { s.horn([[.09, v * .015, 0], [.11, v * .07, 0], [.13, v * .1, 0], [.17, v * .122, 0], [.24, v * .112, 0]], [.014, .013, .016, .01, .001], 0x5d3223, 9, .6); s.horn([[.12, v * .09, 0], [.19, v * .094, 0]], [.011, .001], 0x5d3223, 7, .6); s.horn([[.1, v * .06, 0], [.155, v * .066, 0]], [.01, .001], 0x41513c, 7, .6); }
  s.wrap([-.08, 0, 0], [.08, 0, 0], .0165, tone.wrap, 9); s.add(new T.SphereGeometry(.024, 12, 9), 0x5d3223, 0, 0, .095); for (const v of [-1, 0, 1]) s.horn([[-.1, v * .015, 0], [-.14, v * .045, 0], [-.17 + Math.abs(v) * .015, v * .048, 0]], [.012, .009, .001], 0x5d3223, 7); s.add(new T.SphereGeometry(.007, 8, 6), tone.green, .014, 0, -.09, true);
}
function clawKnife(s: Smith) {
  const k = .56, pts: UV[] = [[.3, .032], [.38, .022], [.47, .056], [.56, .049], [.58, .076], [.68, .049], [.73, .05], [.728, .068], [.7, .09], [.79, .06], [.89, .005], [.985, -.087], [1, -.114], [.96, -.092], [.9, -.072], [.85, -.055], [.75, -.034], [.665, -.04], [.67, -.02], [.63, -.006], [.6, -.003], [.565, -.01], [.55, -.022], [.548, -.053], [.51, -.045], [.48, -.026], [.3, -.03]];
  const hole = (u: number, v: number, a: number, b: number) => Array.from({length: 14}, (_, i): UV => [(u + Math.cos(-i / 14 * TAU) * a) * k - .09, (v + Math.sin(-i / 14 * TAU) * b) * k]);
  s.blade(scaled(pts, k, -.09), {color: tone.black, edge: 0x8d97a6, thick: .01, bevel: .006, holes: [hole(.7, .012, .035, .017), hole(.8, .018, .028, .013)]});
  // Checkered plates, three rivets, ridges under the thumb, hooked heel.
  const plate: UV[] = [[-.09, .008], [-.08, .017], [.03, .027], [.085, .026], [.09, -.022], [.02, -.03], [-.05, -.034], [-.085, -.02]];
  for (const w of [-1, 1]) { s.blade(plate, {color: tone.wrap, edge: tone.black, thick: .012, bevel: .005, w: w * .009}); for (const u of [-.055, .005, .06]) s.add(new T.CylinderGeometry(.0042, .0042, .004, 10).rotateZ(Math.PI / 2), tone.dark, w * .0155, -.004, -u); }
  for (let i = 0; i < 6; i++) s.box(tone.black, 0, .0275 - i * .0012, -.075 + i * .012, .024, .004, .005); s.horn([[-.08, 0, 0], [-.105, .004, 0], [-.115, .02, 0]], [.012, .008, .001], tone.dark, 7);
}

/* --- What bends ----------------------------------------------------------------------------------- */
export type Lash = {count: number; step: number; coil: number; from: UVW};
/** Chain of plates that a curve carries. `set(k)`: 0 coiled at the fist, 1 thrown straight ahead. */
function chain(root: T.Group, link: T.Object3D, tip: T.Object3D | null, {count, step, coil, from}: Lash) {
  const parts: T.Object3D[] = [], base = link.children.filter((o): o is T.Mesh => o instanceof T.Mesh), o = new T.Object3D();
  const flocks = base.map(mesh => { const m = new T.InstancedMesh(mesh.geometry, mesh.material, count); m.frustumCulled = false; root.add(m); parts.push(m); return m; });
  if (tip) root.add(tip);
  const set = (k: number, time = 0) => {
    let u = from[0], v = from[1], a = -.35 * (1 - k);
    for (let i = 0; i < count; i++) {
      const t = i / count, size = 1 - .55 * t;
      // It unrolls from the fist: the straight part grows, the loops run out to the end, then a wave follows them.
      const loop = k >= 1 ? 0 : T.MathUtils.smoothstep(t, k * 1.25 - .25, k * 1.25), span = 1 - .6 * loop;
      a += -coil * loop + Math.sin(time * 14 - i * .42) * .055 * k * (1 - k * .6) * (.4 + t);
      const hop = step * size * span;
      o.position.set(from[2] + (1 - k) * (i * .0016 - .02), v, -u); o.rotation.set(a, 0, 0); o.scale.set(size, size, size * span); o.updateMatrix();
      for (const m of flocks) m.setMatrixAt(i, o.matrix);
      u += Math.cos(a) * hop; v += Math.sin(a) * hop;
    }
    for (const m of flocks) m.instanceMatrix.needsUpdate = true;
    if (tip) { tip.position.set(from[2] + (1 - k) * (count * .0016 - .02), v, -u); tip.rotation.set(a, 0, 0); }
  };
  root.userData.lash = set; set(0);
}
function vertebra(color: number, dark: number, lit?: number) {
  const s = new Smith();
  s.horn([[-.01, 0, 0], [.08, .002, 0], [.158, 0, 0]], [.022, .027, .02], dark, 7, 1, false, 2);
  s.horn([[.0, .012, 0], [.08, .036, 0], [.17, .06, 0]], [.018, .017, .001], color, 6, .7, false, 2);
  for (const w of [-1, 1]) s.horn([[.0, 0, w * .012], [.08, .003, w * .036], [.175, .008, w * .058]], [.017, .015, .001], color, 6, 1, false, 2);
  s.horn([[.01, -.014, 0], [.12, -.036, 0]], [.014, .001], color, 5, 1, false, 2);
  if (lit) s.add(new T.TorusGeometry(.0265, .0045, 5, 10), lit, 0, 0, -.135, true);
  return s.finish('link', .3, .32, .5);
}
function whipGrip(s: Smith, color: number) {
  // Red carved grip with its hook on one side and a jewelled steel foot.
  s.horn([[-.15, -.012, 0], [-.05, .004, 0], [.06, 0, 0], [.14, .004, 0]], [.02, .0175, .019, .023], color, 11); for (const u of [-.1, -.03, .04]) s.ring(u, .0195, .003, tone.leather);
  s.horn([[.1, .012, 0], [.12, .05, 0], [.09, .088, 0], [.03, .1, 0]], [.013, .013, .009, .001], tone.silver, 8); s.rod(.13, .18, .026, tone.dark, .022, 10); s.ring(.13, .026, .005, tone.steel); s.add(new T.SphereGeometry(.0085, 8, 6), tone.gold, .016, .02, -.09);
  s.horn([[-.14, -.01, 0], [-.18, -.02, 0], [-.21, -.055, 0]], [.022, .026, .017], tone.steel, 10, .8); s.horn([[-.2, -.05, 0], [-.215, .0, 0], [-.2, .045, 0]], [.012, .009, .001], tone.silver, 7); for (const w of [-1, 1]) s.add(new T.SphereGeometry(.01, 9, 7), 0x2f63b8, w * .018, -.03, .19);
}
function tail(color: number) { const s = new Smith(); s.horn([[0, 0, 0], [.09, .008, 0], [.18, -.006, 0], [.27, -.045, 0]], [.012, .021, .015, .001], color, 9, .5); return s.finish('tip', .28, .34, .4); }
function whip(kind: string) {
  const root = new T.Group(), s = new Smith();
  if (kind === 'chain-whip') {
    // No grip: the links leave a slotted housing on the forearm.
    s.horn([[-.2, 0, 0], [-.05, .022, 0], [.1, .016, 0], [.22, .002, 0]], [.018, .036, .03, .012], tone.dark, 10, 1.05); for (let i = 0; i < 4; i++) s.box(tone.black, 0, .049 - i * .005, .09 - i * .075, .026, .016, .04); for (const w of [-1, 1]) s.horn([[-.22, 0, w * .03], [-.02, .012, w * .045], [.2, 0, w * .022]], [.005, .013, .002], tone.steel, 7);
    const l = new Smith(); l.blade([[-.01, .008], [.04, .024], [.05, .042], [.062, .022], [.1, .01], [.115, 0], [.1, -.01], [.062, -.022], [.05, -.042], [.04, -.024], [-.01, -.008]], {color: tone.dark, edge: tone.pale, thick: .016, bevel: .005});
    root.add(s.finish('grip')); chain(root, l.finish('link'), tail(tone.steel), {count: 48, step: .118, coil: .27, from: [.2, .006, 0]});
  } else if (kind === 'grass-whip') {
    s.wrap([-.12, 0, 0], [.12, 0, 0], .0185, tone.hide, 11); s.ring(-.12, .02, .006, tone.leather); s.rod(.11, .16, .02, tone.leather, .012); const l = new Smith();
    l.horn([[-.01, 0, 0], [.16, 0, 0]], [.009, .0085], 0x4c5a2c, 6, 1, false, 1); l.blade([[.0, .004], [.03, .012], [.09, .034], [.07, .01], [.12, 0], [.05, -.008], [.075, -.028], [.02, -.01], [0, -.004]], {color: 0x6d7a3a, edge: 0xc3c98a, thick: .006, bevel: .003});
    const t = new Smith(); t.horn([[0, 0, 0], [.1, 0, 0], [.2, 0, 0]], [.008, .014, .001], tone.bone, 8); for (let i = 0; i < 7; i++) { const a = i * 2.4; t.horn([[.03 + i * .018, 0, 0], [.02 + i * .018, Math.sin(a) * .04, Math.cos(a) * .04]], [.007, .0008], tone.ivory, 5); }
    root.add(s.finish('grip', .7, .05)); chain(root, l.finish('link', .6, .05), t.finish('tip', .5, .05), {count: 44, step: .16, coil: .32, from: [.15, 0, 0]});
  } else {
    const acid = kind === 'acid-whip', bolt = kind === 'energy-whip'; whipGrip(s, bolt ? tone.dark : acid ? tone.leather : tone.redwood); root.add(s.finish('grip'));
    const link = bolt ? (() => { const l = new Smith(); l.horn([[0, 0, 0], [.155, 0, 0]], [.02, .018], tone.green, 7, 1, true, 2); l.add(new T.TorusGeometry(.024, .008, 6, 12), 0xf1ffe2, 0, 0, -.05, true); return l.finish('link'); })() : vertebra(acid ? 0x8d2c22 : tone.steel, acid ? 0x3c1512 : tone.black, acid ? tone.acid : undefined);
    const t = tail(acid ? tone.black : tone.steel); if (acid) { const drop = new Smith(); drop.horn([[.02, -.004, 0], [.14, -.004, 0], [.25, -.04, 0]], [.004, .009, .001], tone.acid, 7, 1.4, true); t.add(drop.finish('acid')); }
    chain(root, link, bolt ? null : t, {count: 60, step: .15, coil: bolt ? .29 : .31, from: [.17, .004, 0]});
  }
  return root;
}
function cutClamp() {
  // Coiled as a disc in the hand, a toothed chain once thrown; the hooked wheel stays at the front.
  const root = new T.Group(), grip = new Smith(), l = new Smith(), head = new Smith();
  grip.horn([[-.05, 0, 0], [.02, .012, 0], [.06, .004, 0]], [.014, .02, .016], tone.dark, 9); for (const v of [-1, 1]) grip.horn([[-.03, v * .01, 0], [-.08, v * .03, 0], [-.11, v * .02, 0]], [.01, .007, .001], tone.steel, 7);
  l.blade([[-.006, .018], [.018, .03], [.056, .028], [.066, .012], [.064, -.012], [.05, -.03], [.02, -.026], [-.006, -.012]], {color: tone.dark, edge: tone.silver, thick: .034, bevel: .008}); for (const w of [-1, 1]) { l.add(new T.CylinderGeometry(.009, .009, .008, 12).rotateZ(Math.PI / 2), tone.steel, w * .018, 0, -.03); l.add(new T.CylinderGeometry(.004, .004, .01, 9).rotateZ(Math.PI / 2), tone.bronze, w * .018, 0, -.03); }
  head.disc(.05, 0, .056, .024, tone.dark, 24); head.disc(.05, 0, .034, .028, tone.steel, 22); head.disc(.05, 0, .016, .031, tone.black, 18);
  head.blade([[.05, .056], [.1, .05], [.145, .012], [.155, -.04], [.13, -.1], [.085, -.14], [.1, -.09], [.095, -.05], [.06, -.03]], {color: tone.black, edge: tone.pale, thick: .024, bevel: .009}); for (const u of [0, .04]) head.horn([[u, .05, 0], [u - .02, .085, 0], [u + .01, .11, 0]], [.01, .007, .001], tone.steel, 7);
  root.add(grip.finish('grip')); chain(root, l.finish('link'), head.finish('hook'), {count: 46, step: .062, coil: .4, from: [.05, .004, 0]});
  return root;
}

/* --- Fists ---------------------------------------------------------------------------------------- */
function punchGlove() {
  const root = new T.Group(), s = new Smith(), fist = new Smith();
  // Bridge of overlapping plates from the gauntlet to four bright knuckles. The ram slides.
  for (let i = 0; i < 4; i++) s.horn([[-.26 + i * .09, .05, 0], [-.2 + i * .09, .062 - i * .005, 0], [-.14 + i * .09, .048 - i * .004, 0]], [.03, .036, .028], i % 2 ? tone.black : tone.dark, 9, 1.35);
  for (const w of [-1, 1]) { s.tube([-.26, .055, w * .034], [.1, .03, w * .03], .008, .007, tone.pale, 8); s.tube([-.2, .07, w * .015], [.06, .044, w * .015], .006, .006, tone.steel, 8); }
  fist.horn([[-.02, .026, 0], [.05, .03, 0], [.1, .012, 0]], [.03, .035, .03], tone.dark, 10, 1.45);
  for (let i = 0; i < 4; i++) { const w = (i - 1.5) * .027; fist.blade([[.02, .05], [.08, .054], [.135, .02], [.175, -.006], [.13, -.012], [.1, .012], [.02, .03]], {color: tone.silver, edge: 0xe2e9ec, thick: .02, bevel: .006, w}); }
  const ram = fist.finish('ram', .3, .4); ram.name = 'ram'; root.add(s.finish('bridge'), ram);
  return root;
}
function shockGauntlet() {
  const root = new T.Group(), s = new Smith(), fist = new Smith();
  // A crossbow of a fist: rails, bow arms, lever, and a toothed drum that recoils.
  s.horn([[-.36, .01, 0], [-.18, .03, 0], [.02, .016, 0]], [.058, .072, .05], tone.steel, 13, .95); for (const w of [-1, 1]) { s.tube([-.2, .02, w * .05], [.16, .01, w * .046], .011, .011, tone.dark, 8); s.horn([[-.06, .03, w * .05], [-.02, .05, w * .11], [-.1, .055, w * .17]], [.014, .011, .003], tone.pale, 8); s.slit(-.16, .05, .064, .05, .3, tone.orange); }
  s.horn([[-.14, .08, .03], [-.05, .13, .045], [-.12, .16, .05]], [.009, .009, .004], tone.pale, 7);
  fist.rod(.0, .17, .064, tone.dark, .072, 12); fist.ring(.02, .067, .008, tone.steel); fist.ring(.15, .073, .009, tone.pale); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; fist.horn([[.02, Math.sin(a) * .066, Math.cos(a) * .066], [.12, Math.sin(a) * .08, Math.cos(a) * .08], [.215, Math.sin(a) * .066, Math.cos(a) * .066]], [.009, .014, .002], tone.silver, 7); }
  fist.rod(.165, .18, .05, tone.orange, .045, 16); fist.add(new T.TorusGeometry(.036, .005, 6, 24), tone.orange, 0, 0, -.19, true);
  const ram = fist.finish('ram', .32, .4); ram.name = 'ram'; root.add(s.finish('cradle'), ram);
  return root;
}

const forge: Record<string, [(s: Smith) => void, number?, number?, number?]> = {
  'bronze-spear': [bronzeSpear], 'silver-spear': [silverSpear, .28, .42], 'quarter-staff': [quarterStaff], 'exile-spear': [exileSpear], 'dark-spear': [darkSpear], trident: [trident, .3, .42],
  'hook-glaive': [hookGlaive], 'blade-glaive': [bladeGlaive], 'skull-glaive': [skullGlaive, .62, .06], 'fang-glaive': [fangGlaive, .6, .06], 'plasma-glaive': [plasmaGlaive], 'plasma-scythe': [plasmaScythe],
  'elder-sword': [elderSword], 'long-sword': [longSword], 'fold-sword': [foldSword], 'notch-sword': [notchSword], katana: [katana, .24, .46, .25], 'temple-sabres': [templeSabre], 'ember-blade': [emberBlade], 'bone-sickle': [boneSickle, .66, .04], 'hand-scythe': [handScythe],
  'great-axe': [greatAxe], 'war-hook': [warHook], 'war-club': [warClub], 'rune-hammer': [runeHammer], maul: [maul],
  'rite-dagger': [riteDagger, .26, .44], 'resin-dagger': [resinDagger, .55, .1], 'claw-knife': [clawKnife],
};
/** The held weapon, grip at the origin, point towards -z. `userData.lash(k)` throws what bends; the child `ram` slides. */
export function weaponModel(id: string): T.Group {
  if (id.endsWith('whip')) return named(whip(id), id);
  if (id === 'cut-clamp') return named(cutClamp(), id);
  if (id === 'punch-glove') return named(punchGlove(), id);
  if (id === 'shock-gauntlet') return named(shockGauntlet(), id);
  const [make, rough, metal, wear] = forge[id] ?? forge['bronze-spear'], s = new Smith();
  make(s);
  const made = s.finish(id, rough, metal, wear) as T.Group;
  // The origin is the fist: this handle stands above its blade.
  if (id === 'maul') for (const part of made.children) if (part instanceof T.Mesh) part.geometry.translate(0, -.1, 0);
  if (SHAFTS[id]) telescopic(made, SHAFTS[id]);
  return named(made, id);
}
const named = (g: T.Group, id: string) => { g.name = 'weapon-' + id; return g; };

/* --- Wrist blades --------------------------------------------------------------------------------- */
type Pair = {out: readonly UV[]; long: number; gap: number; droop: number; color: number; edge?: number; thick?: number; bevel?: number; tall?: number; holes?: readonly (readonly UV[])[]; more?: (s: Smith, w: number) => void};
const oval = (u: number, v: number, a: number, b: number) => Array.from({length: 14}, (_, i): UV => [u + Math.cos(-i / 14 * TAU) * a, v + Math.sin(-i / 14 * TAU) * b]);
const swirls = (s: Smith, w: number, tone0: number, spots: readonly (readonly [number, number, number])[]) => { for (const side of [-1, 1]) for (const [u, v, r] of spots) { s.add(new T.TorusGeometry(r, .0013, 4, 14, 5.2).rotateY(Math.PI / 2), tone0, w + side * .0042, v, -u); s.add(new T.TorusGeometry(r * .45, .0012, 4, 10, 4.5).rotateY(Math.PI / 2), tone0, w + side * .0042, v, -u); } };
const pairs: Record<string, Pair> = {
  serrated: {long: .5, gap: .023, droop: -.02, color: tone.steel, edge: 0xdde5ea, thick: .007, bevel: .004, out: [[0, .015], [.2, .015], [.22, .026], [.27, .013], [.36, .013], [.38, .024], [.43, .011], [.52, .011], [.54, .021], [.59, .009], [.68, .01], [.7, .018], [.75, .007], [.88, .006], [1, -.008], [.86, -.011], [.5, -.015], [0, -.015]]},
  city: {long: .46, gap: .027, droop: -.03, color: 0x6f9aa6, edge: 0xcfeaf0, thick: .009, bevel: .008, out: [[0, .02], [.3, .022], [.38, .05], [.42, .03], [.58, .032], [.66, .058], [.69, .032], [.82, .02], [1, -.014], [.84, -.022], [.66, -.03], [.62, -.05], [.56, -.028], [.36, -.026], [.31, -.042], [.26, -.02], [0, -.018]]},
  leaf: {long: .48, gap: .026, droop: -.05, color: 0x708790, edge: 0xc4d6da, thick: .009, bevel: .008, out: [[0, .018], [.25, .022], [.42, .05], [.47, .03], [.62, .034], [.72, .056], [.75, .03], [1, -.018], [.8, -.024], [.52, -.036], [.3, -.024], [0, -.016]]},
  serpent: {long: .68, gap: .03, droop: -.17, color: 0x9fb0b8, edge: 0xeef5f8, thick: .009, bevel: .008, out: [[0, .02], [.14, .02], [.19, .045], [.21, .02], [.33, .022], [.38, .048], [.4, .022], [.52, .026], [.57, .056], [.6, .024], [.7, .026], [.75, .052], [.78, .02], [.88, .014], [1, -.01], [.86, -.016], [.8, -.034], [.76, -.018], [.6, -.026], [.56, -.042], [.51, -.024], [.36, -.024], [.31, -.036], [.27, -.02], [0, -.018]], holes: [oval(.57, 0, .03, .008)]},
  cleaner: {long: .58, gap: .027, droop: -.08, color: 0x8b9698, edge: 0xdde4e4, thick: .009, bevel: .009, tall: 1.12, out: [[0, .024], [.12, .034], [.3, .04], [.36, .062], [.39, .038], [.5, .04], [.56, .064], [.59, .036], [.68, .034], [.74, .056], [.77, .028], [1, -.012], [.78, -.022], [.5, -.034], [.2, -.034], [0, -.024]], holes: [oval(.14, .002, .03, .012)]},
  'super-twin': {long: .6, gap: .026, droop: -.1, color: 0x3b464e, edge: 0x93a5b0, thick: .009, bevel: .008, out: [[0, .022], [.18, .026], [.22, .012], [.27, .012], [.31, .034], [.46, .03], [.51, .05], [.54, .028], [.7, .024], [.75, .042], [.78, .018], [1, -.016], [.76, -.026], [.4, -.032], [.3, -.03], [.27, -.014], [.22, -.014], [.17, -.028], [0, -.02]]},
  falcon: {long: .74, gap: 0, droop: -.2, color: 0x32383d, edge: 0x8f9ba2, thick: .014, bevel: .013, out: [[0, .024], [.2, .026], [.24, .044], [.27, .026], [.44, .03], [.48, .05], [.52, .03], [.72, .026], [1, -.006], [.86, -.03], [.68, -.044], [.6, -.036], [.56, -.046], [.4, -.038], [.36, -.028], [.2, -.03], [0, -.022]]},
  tracker: {long: .74, gap: 0, droop: -.2, color: 0x292c2f, edge: 0x7b858b, thick: .013, bevel: .01, out: [[0, .018], [.3, .02], [.34, .036], [.38, .02], [.58, .024], [.62, .038], [.66, .02], [1, -.006], [.84, -.024], [.62, -.03], [.55, -.022], [.5, -.032], [.3, -.026], [.24, -.018], [0, -.018]]},
  exile: {long: .56, gap: .04, droop: -.03, color: 0x7d8a86, edge: 0xc3cfca, thick: .008, bevel: .007, tall: 1.1, out: [[0, .032], [.78, .036], [.88, .026], [1, -.02], [.9, -.028], [.7, -.03], [0, -.03]], more: (s, w) => swirls(s, w, 0x3f4a47, [[.07, .002, .014], [.15, .002, .014], [.23, .002, .014], [.31, .002, .014], [.39, .002, .013], [.45, -.002, .009]])},
  samurai: {long: .56, gap: .024, droop: .015, color: 0x4b565c, edge: 0xbecbd2, thick: .008, bevel: .009, out: [[0, .018], [.86, .02], [1, -.014], [.84, -.02], [0, -.018]]},
  norse: {long: .54, gap: .03, droop: -.03, color: 0x4d5a5c, edge: 0xb3c1c0, thick: .01, bevel: .006, tall: 1.12, out: [[0, .026], [.12, .034], [.4, .034], [.66, .03], [.78, .044], [.82, .024], [1, -.016], [.8, -.024], [.55, -.036], [.25, -.034], [.12, -.042], [.08, -.024], [0, -.022]], more: (s, w) => swirls(s, w, 0x9fb0ae, [[.06, .002, .015], [.11, -.006, .012], [.16, .004, .014], [.22, -.004, .013], [.28, .004, .012], [.34, -.004, .01], [.39, .0, .007]])},
  wing: {long: .62, gap: 0, droop: -.09, color: 0x7f8a8c, edge: 0xc9d2d2, thick: .014, bevel: .012, tall: 1.2, out: [[0, .03], [.05, .07], [.1, .045], [.16, .074], [.22, .046], [.28, .07], [.34, .044], [.4, .062], [.46, .04], [.52, .054], [.58, .034], [.64, .046], [.7, .026], [1, -.014], [.7, -.034], [.35, -.046], [.1, -.05], [0, -.03]], more: s => { for (const side of [-1, 1]) for (let i = 0; i < 9; i++) s.add(new T.BoxGeometry(.0015, .003, .05).rotateX(-.5), 0x59646a, side * .0072, .02 - i * .001, -.06 - i * .04); for (let i = 0; i < 3; i++) s.horn([[.03 - i * .02, .03, 0], [.0 - i * .03, .09, 0], [.05 - i * .035, .15 - i * .015, 0]], [.007, .005, .0006], tone.wrap, 6); }},
  sun: {long: .6, gap: .024, droop: -.19, color: 0x2f3337, edge: 0x99a1a6, thick: .009, bevel: .01, out: [[0, .02], [.2, .03], [.5, .034], [.75, .026], [1, -.008], [.82, -.022], [.55, -.034], [.25, -.03], [0, -.018]], more: (s, w) => s.disc(.03, .0, .024, .01 + Math.abs(w) * 0, tone.gold, 20)},
  envoy: {long: .64, gap: .024, droop: -.17, color: 0x465058, edge: 0xa6b4bc, thick: .01, bevel: .009, out: [[0, .018], [.2, .02], [.23, .038], [.34, .03], [.36, .044], [.47, .034], [.49, .046], [.6, .034], [.63, .044], [.75, .028], [1, -.01], [.8, -.028], [.56, -.04], [.36, -.036], [.23, -.03], [.2, -.016], [0, -.016]]},
  elder: {long: .47, gap: .032, droop: -.03, color: 0x7d5138, edge: 0xc79a78, thick: .012, bevel: .01, out: [[0, .02], [.26, .02], [.3, .03], [.44, .012], [.5, .034], [.56, .044], [.7, .03], [1, -.01], [.7, -.032], [.55, -.04], [.48, -.026], [.4, -.01], [.28, -.024], [0, -.018]]},
  bionic: {long: .56, gap: 0, droop: -.16, color: 0x23272c, edge: 0x717c86, thick: .02, bevel: .013, tall: 1.2, out: [[0, .02], [.1, .06], [.06, .11], [.18, .075], [.3, .05], [.42, .054], [.47, .032], [.7, .024], [1, -.02], [.7, -.022], [.45, -.026], [.4, -.05], [.34, -.03], [.16, -.036], [0, -.026]]},
};
/** Blades of the wrist, root at the origin. The group `spread` holds them side by side. */
export function wristModel(id: string): T.Group {
  const s = new Smith();
  let rough = .3, metal = .42;
  if (id === 'tusk') {
    rough = .6; metal = .05;
    for (const w of [-1, 1]) { s.horn([[0, 0, w * .026], [.17, .012, w * .034], [.36, -.024, w * .032], [.52, -.11, w * .022]], [.017, .019, .013, .001], tone.bone, 10, .7); s.wrap([0, 0, w * .026], [.05, .003, w * .027], .02, tone.leather, 3); }
  } else if (id === 'needle') {
    for (const w of [-1, 1]) {
      const n = 11, place = (k: number) => k * .6 - .06 * k * k, side = (k: number) => w * (.03 - .004 * k);
      for (let i = 0; i < n; i++) {
        const k = i / n, next = (i + 1.25) / n, r = .0125 * (1 - k * .78), u = place(k), end = i === n - 1 ? .56 : place(next), slant = i % 2 ? .007 : -.007, v = -.02 * k * k;
        // Each segment widens towards its slanted lip, then lets the next one out.
        const ring = (at: number, h: number, lean: number): [number, number, number][] => Array.from({length: 8}, (_, q) => { const a = q / 8 * TAU, y = Math.sin(a) * h; return [side(k) + Math.cos(a) * h * .52, v + y, -(at + lean * y / h)]; });
        s.loft(i % 3 === 1 ? tone.steel : tone.silver, [ring(end, i === n - 1 ? .0004 : r * .62, 0), ring(u + .012, r * .92, slant), ring(u + .004, r * 1.12, slant), ring(u, r * .8, slant)]);
      }
    }
  } else if (id === 'gatherer') {
    // Two long claws, each made of four sheaths that come out of one another, split along their length; a chipped iron lies over the root.
    rough = .62; metal = .06;
    const fall = (u: number) => -.46 * Math.max(0, u - .05) ** 2.3;
    for (const w of [-1, 1]) {
      const long = w > 0 ? .8 : .73, side = (u: number) => w * (.021 - .008 * u);
      for (let i = 0; i < 4; i++) {
        const a = i * .24 * long, b = Math.min(long, a + .3 * long), r = .031 - .0052 * i, end = i === 3;
        s.horn([[a, fall(a), side(a)], [a + (b - a) * .12, fall(a + (b - a) * .12), side(a)], [(a + b) / 2, fall((a + b) / 2), side((a + b) / 2)], [b, fall(b), side(b)]], [r * .86, r, r * (end ? .62 : .9), end ? .0008 : r * .72], [0x82755d, 0x6f6550, 0x5d5748, 0x4a473d][i], 12, .56);
        for (const q of [-1, 1]) for (const v of [-.3, .32]) { const at = (t: number): UVW => { const u = a + (b - a) * t; return [u, fall(u) + v * r, side(u) + q * r * .5]; }; s.horn([at(.16), at(.45), at(end ? .6 : .82)], [.0012, .0034, .0008], 0x2b261e, 6, .5); }
      }
    }
    s.blade([[-.16, .03], [-.02, .034], [.12, .03], [.21, -.004], [.1, .006], [-.16, .012]], {color: 0x3f4a49, edge: 0x8d9a98, thick: .02, bevel: .009});
    for (const u of [-.1, -.03, .045]) s.wrap([u, .002, 0], [u + .038, .002, 0], .037, tone.wrap, 4);
    for (const [u, w] of [[-.13, -1], [-.06, 1], [.01, -1]] as const) { s.horn([[u, .02, w * .02], [u - .02, .062, w * .05], [u - .03, .1, w * .075]], [.0085, .0075, .0095], tone.ivory, 9); s.add(new T.SphereGeometry(.0115, 10, 8), tone.bone, w * .077, .103, -(u - .03)); }
  } else if (id === 'narwhal') {
    // One narrow spike in bands, four faces that turn a little from one to the next, hinged under a keeled guard.
    const n = 10, long = .92, face = (k: number, r: number, turn: number): [number, number, number][] => Array.from({length: 8}, (_, q) => { const a = q / 8 * TAU + turn, c = q % 2 ? .8 : 1; return [Math.cos(a) * r * c * .8, .004 - .035 * k * k + Math.sin(a) * r * c, -k * long]; });
    for (let i = 0; i < n; i++) { const k = i / n, next = Math.min(1, (i + 1.04) / n), r = .0225 * (1 - k * .86), last = i === n - 1; s.loft(i % 2 ? 0x8f9187 : 0xa8a699, [face(next, last ? .0004 : .0225 * (1 - next * .86) * .93, i * .16), face(k + .012, r, i * .16), face(k, r * .84, i * .16)]); if (i) s.ring(k * long, r * .86, .0024, 0x4d4a42, .004 - .035 * k * k); }
    for (const w of [-1, 1]) s.blade([[-.17, .02], [-.1, .052], [.0, .062], [.1, .04], [.13, .02], [.06, .024], [-.1, .02]], {color: 0x7d8589, edge: 0xc6ced1, thick: .012, bevel: .008, w: w * .021});
    s.horn([[-.17, .03, 0], [-.08, .066, 0], [.02, .07, 0], [.12, .036, 0]], [.006, .013, .013, .004], tone.gold, 9, .8); s.disc(0, .004, .026, .031, tone.dark, 20); s.disc(0, .004, .012, .034, tone.gold, 14);
  } else if (id === 'scimitar') {
    // One blade as long as a leg, with a spike under the wrist and a hollow near its root.
    s.blade(bent([[-.2, .03], [-.02, .042], [.06, .028], [.12, .045], [.2, .075], [.23, .05], [.42, .045], [.52, .066], [.55, .04], [.76, .028], [1.04, -.012], [.8, -.028], [.56, -.04], [.42, -.052], [.36, -.09], [.3, -.055], [.16, -.05], [.08, -.03], [0, -.055], [-.06, -.04], [-.2, -.03]], .05, .3, .74), {color: tone.steel, edge: 0xdce6ec, thick: .015, bevel: .014, holes: [oval(.2, .004, .06, .015), oval(-.07, .003, .05, .011)]});
    s.box(tone.dark, 0, 0, .06, .036, .05, .1);
  } else {
    const p = pairs[id] ?? pairs.serrated, {long, droop, tall = 1} = p;
    // Stretch to size, then let the blade fall towards its point.
    const shape = (pts: readonly UV[]) => bent(pts.map(([u, v]): UV => [u * long, v * tall]), droop, long * .15, long * .85);
    for (const w of p.gap ? [-p.gap, p.gap] : [0]) {
      s.blade(shape(p.out), {color: p.color, edge: p.edge, thick: p.thick, bevel: p.bevel, w, holes: p.holes?.map(shape)});
      s.box(tone.dark, w, 0, .02, .016, .034 * tall, .06); p.more?.(s, w);
    }
  }
  const root = s.finish('hunt-blades', rough, metal, .4) as T.Group; root.name = 'wrist-' + id;
  telescopic(root, wristStages(id, -new T.Box3().setFromObject(root).min.z));
  return root;
}
