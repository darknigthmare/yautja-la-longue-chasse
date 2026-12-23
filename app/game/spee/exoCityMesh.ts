import * as T from 'three';
import {spatialHash} from './exoRelief';
import {cityTuning, type City, type Part} from './exoCityPlan';

/** What the city shader does with a face. Every face carries its own metres, so windows never stretch. */
export const FACE = {wall: 0, roof: 1, neon: 2, front: 3, metal: 4, street: 5, sign: 6, garden: 7} as const;
type V = [number, number, number];
const {blockM: BLOCK, pitchM: PITCH, plazaM} = cityTuning;

/** Faces in metres, seen from outside. `face` = across, up, kind, seed. The plan's ahead is -z here. */
export class Mason {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly f: number[] = [];
  quad(a: V, b: V, c: V, d: V, kind: number, seed: number, uv: [number, number][], out?: V) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map(q => q / m);
    const turn = out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; if (turn) n = n.map(q => -q);
    const corners = [a, b, c, d];
    for (const i of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { this.p.push(...corners[i]); this.n.push(n[0], n[1], n[2]); this.f.push(uv[i][0], uv[i][1], kind, seed); }
  }
  /** A box, or a frustum when `lean` draws its top in. Its underside is left open. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, kind: number, seed: number, lean = 0, roof: number = kind, under = false) {
    const at = (sx: number, sz: number, up: number): V => [x + sx * (w - lean * up), y + h * up, z + sz * (d - lean * up)];
    for (const [ax, az, bx, bz, nx, nz, half] of [[-1, 1, 1, 1, 0, 1, w], [1, -1, -1, -1, 0, -1, w], [1, 1, 1, -1, 1, 0, d], [-1, -1, -1, 1, -1, 0, d]])
      this.quad(at(ax, az, 0), at(bx, bz, 0), at(bx, bz, 1), at(ax, az, 1), kind, seed, [[-half, y], [half, y], [half - lean, y + h], [lean - half, y + h]], [nx, .1, nz]);
    const top = (up: number, side: number) => this.quad(at(-1, 1, up), at(1, 1, up), at(1, -1, up), at(-1, -1, up), roof, seed, [[-w, d], [w, d], [w, -d], [-w, -d]], [0, side, 0]);
    top(1, 1); if (under) top(0, -1);
  }
  drum(x: number, y: number, z: number, r: number, h: number, kind: number, seed: number, lean = 0, roof: number = kind, sides = 28) {
    const at = (i: number, up: number): V => { const a = i / sides * 2 * Math.PI; return [x + Math.sin(a) * (r - lean * up), y + h * up, z + Math.cos(a) * (r - lean * up)]; };
    for (let i = 0; i < sides; i++) {
      const a = (i + .5) / sides * 2 * Math.PI, s = 2 * Math.PI * r / sides;
      this.quad(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), kind, seed, [[i * s, y], [(i + 1) * s, y], [(i + 1) * s, y + h], [i * s, y + h]], [Math.sin(a), .1, Math.cos(a)]);
      this.quad(at(i, 1), at(i + 1, 1), [x, y + h, z], [x, y + h, z], roof, seed, [[Math.sin(a) * r, Math.cos(a) * r], [Math.sin(a) * r, Math.cos(a) * r], [0, 0], [0, 0]], [0, 1, 0]);
    }
  }
  /** A thin beam between two points, for strips of light, masts and bridges. */
  beam(a: V, b: V, r: number, kind: number, seed: number) {
    const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), long = way.length(), side = new T.Vector3(way.y, -way.x, 0); way.normalize();
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize(); const up = new T.Vector3().crossVectors(side, way).normalize(); side.crossVectors(way, up);
    const at = (i: number, end: V): V => { const q = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(q) * r, s = Math.sin(q) * r; return [end[0] + side.x * c + up.x * s, end[1] + side.y * c + up.y * s, end[2] + side.z * c + up.z * s]; };
    for (let i = 0; i < 4; i++) { const q = (i + 1) * Math.PI / 2; this.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), kind, seed, [[0, 0], [2 * r, 0], [2 * r, long], [0, long]], [side.x * Math.cos(q) + up.x * Math.sin(q), side.y * Math.cos(q) + up.y * Math.sin(q), side.z * Math.cos(q) + up.z * Math.sin(q)]); }
  }
  get triangles() { return this.p.length / 9; }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('face', new T.Float32BufferAttribute(this.f, 4));
    g.computeBoundingSphere(); return g;
  }
}

/** Every solid of a city in one mesh: exactly the volumes that a hunter climbs, then what dresses them. */
export function cityMesh(c: City) {
  const m = new Mason(), roll = (i: number, n: number) => spatialHash(i, n, 17, c.seed), look = cityTuning.styles[c.style], sharp = look.round < .5;
  c.lots.forEach((lot, i) => {
    const {x} = lot, z = -lot.z;
    if (lot.kind === 'jardin') { m.quad([x - 16, .05, z + 16], [x + 16, .05, z + 16], [x + 16, .05, z - 16], [x - 16, .05, z - 16], FACE.garden, lot.seed, [[-16, 16], [16, 16], [16, -16], [-16, -16]], [0, 1, 0]); return; }
    for (const p of lot.parts) solid(m, p, sharp);
    const base = lot.parts[0], top = lot.parts.reduce((a, b) => b.h > a.h ? b : a);
    // Doors in the middle of each side, under a lit canopy.
    if (!base.round) for (const [ux, uz, half] of [[0, 1, base.d], [0, -1, base.d], [1, 0, base.w], [-1, 0, base.w]]) {
      const q = half + .55; m.block(base.x + ux * q, 3.3, -base.z + uz * q, uz ? 2.6 : .9, .18, uz ? .9 : 2.6, FACE.metal, .3, 0, FACE.metal, true);
      m.block(base.x + ux * (q + .85), 3.24, -base.z + uz * (q + .85), uz ? 2.6 : .07, .3, uz ? .07 : 2.6, FACE.neon, roll(i, 3 + ux + 2 * uz), 0, FACE.neon, true);
    }
    if (lot.kind === 'quai') { m.drum(x, 4.5, z, 9, .06, FACE.neon, .5, 0, FACE.metal, 36); m.drum(x, 4.5, z, 8.6, .1, FACE.metal, .5, 0, FACE.roof, 36); }
    // Masts, with a slow light for the traffic.
    if (top.h > 40) { const tall = 6 + 12 * roll(i, 9); m.beam([top.x, top.h, -top.z], [top.x, top.h + tall, -top.z], .13, FACE.metal, .5); m.block(top.x, top.h + tall, -top.z, .3, .6, .3, FACE.neon, .99); }
    // Signs hang over the street, and boards cover whole facades.
    for (let k = 0; k < 4; k++) if (roll(i, 20 + k) < look.signs * .72) {
      const side = [[1, 0], [-1, 0], [0, 1], [0, -1]][k], along = (roll(i, 24 + k) - .5) * 20, tall = 5 + 13 * roll(i, 28 + k), low = 4.6 + 4 * roll(i, 32 + k), host = lot.parts.reduce((h, p) => p.from ? h : Math.max(h, p.h), 0), out = 16 + .2, wide = .75 + .5 * roll(i, 36 + k);
      if (low + tall > Math.max(host + 9, 14) || base.round || lot.kind === 'halle') continue;
      const px = x + side[0] * (out + wide) + (side[0] ? 0 : along), pz = z + side[1] * (out + wide) + (side[1] ? 0 : along);
      m.block(px, low, pz, side[0] ? wide : .14, tall, side[1] ? wide : .14, FACE.sign, roll(i, 40 + k), 0, FACE.metal, true);
    }
    const tower = lot.parts.find(p => p.from && p.h > 45);
    if (tower && !tower.round && roll(i, 50) < look.signs * .6) {
      const y = tower.from + 6 + roll(i, 51) * (tower.h - tower.from) * .45, h = 9 + 9 * roll(i, 52), w = tower.w * .74, s = roll(i, 53) < .5 ? 1 : -1, inset = tower.lean * y / tower.h;
      m.block(tower.x, y, -tower.z + s * (tower.d - inset + .15), w, h, .35, FACE.sign, roll(i, 54), 0, FACE.metal, true);
    }
    // Bridges from tower to tower, far over the traffic.
    const next = c.grid.get(Math.floor((lot.x + PITCH) / PITCH) + ',' + Math.floor(lot.z / PITCH)), b = next?.parts.find(p => p.from && p.h > 45);
    if (tower && b && roll(i, 60) < .42) { const y = 38 + 5 * roll(i, 61), za = (-tower.z - b.z) / 2; m.block((tower.x + b.x) / 2, y, za, (b.x - tower.x) / 2 - 4, 3, 1.7, FACE.wall, roll(i, 62), 0, FACE.metal, true); for (const e of [-1, 1]) m.block((tower.x + b.x) / 2, y - .12, za + e * 1.75, (b.x - tower.x) / 2 - 4, .14, .06, FACE.neon, roll(i, 63), 0, FACE.neon, true); }
    // Lamps on the corners of the pavement.
    for (const [ex, ez] of [[-1, -1], [1, 1]]) { const lx = x + ex * 17.6, lz = z + ez * 17.6; m.beam([lx, 0, lz], [lx, 5.4, lz], .08, FACE.metal, .4); m.beam([lx, 5.4, lz], [lx + ex * 1.8, 5.75, lz], .06, FACE.metal, .4); m.block(lx + ex * 1.5, 5.52, lz, .55, .09, .16, FACE.neon, .34, 0, FACE.metal, true); }
  });
  // Gates where the great avenues enter.
  for (const [ux, uz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const e of [-1, 1]) {
    const q = c.radius - 9, gx = ux * q + uz * e * 9.5, gz = uz * q + ux * e * 9.5;
    m.block(gx, 0, gz, 1.5, 17, 1.5, FACE.metal, .2, .7); m.beam([gx - uz * e * 1.3 - ux * .1, 1, gz - ux * e * 1.3 - uz * .1], [gx - uz * e * .85, 16.4, gz - ux * e * .85], .16, FACE.neon, .1); m.block(gx, 17, gz, .5, 1.2, .5, FACE.neon, .12);
  }
  for (const {x, z} of c.posts) { m.block(x, 0, -z, .42, 1.25, .3, FACE.metal, .2, .1); m.block(x, 1.2, -z, .62, 1.05, .1, FACE.sign, .77, 0, FACE.metal, true); m.block(x, 0, -z, .8, .05, .62, FACE.neon, .5); }
  m.drum(0, 0, 0, 4.2, .5, FACE.metal, .5, .5, FACE.roof, 32); m.drum(0, .5, 0, 3.2, .08, FACE.neon, .4, 0, FACE.neon, 32);
  return m.done();
}
function solid(m: Mason, p: Part, sharp: boolean) {
  const {x, h, from, seed} = p, z = -p.z, in0 = p.lean * from / h, lean = p.lean - in0, tall = h - from, face = from ? FACE.wall : FACE.front;
  if (p.round) {
    const r = Math.min(p.w, p.d);
    m.drum(x, from, z, r - in0, tall, face, seed, lean, FACE.roof);
    if (tall > 9) for (const u of tall > 40 ? [.34, .67, .995] : [.98]) m.drum(x, from + tall * u, z, r - in0 - lean * u + .14, .34, FACE.neon, seed, 0, FACE.neon);
    return;
  }
  m.block(x, from, z, p.w - in0, tall, p.d - in0, face, seed, lean, FACE.roof);
  // A low rim keeps the roof readable against the sky.
  const w = p.w - p.lean, d = p.d - p.lean;
  for (const e of [-1, 1]) { m.block(x, h, z + e * (d - .16), w, .42, .16, FACE.metal, seed); m.block(x + e * (w - .16), h, z, .16, .42, d, FACE.metal, seed); }
  if (tall > 22 && sharp) for (const [ex, ez] of seed < .5 ? [[-1, -1], [1, 1]] : [[-1, 1], [1, -1]])
    m.beam([x + ex * (p.w - in0), from, z + ez * (p.d - in0)], [x + ex * w, h, z + ez * d], .2, FACE.neon, seed);
}
/** The paved disc: streets, pavements and the great square are drawn by its shader. */
export function pavement(c: City) {
  const m = new Mason(), n = 64, rings = [0, 40, 110, 200, c.radius + 2];
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < n; i++) {
    const at = (q: number, k: number): V => [Math.sin(q / n * 2 * Math.PI) * rings[k], .03, Math.cos(q / n * 2 * Math.PI) * rings[k]], pts = [at(i, r), at(i + 1, r), at(i + 1, r - 1), at(i, r - 1)];
    m.quad(pts[0], pts[1], pts[2], pts[3], FACE.street, 0, pts.map(p => [p[0], p[2]]), [0, 1, 0]);
  }
  return m.done();
}
/** A hovering car, 4.6 m, nose towards -z. */
export function hoverCar() {
  const m = new Mason();
  m.block(0, -.35, 0, .95, .5, 2.3, FACE.metal, .1, .16, FACE.metal, true); m.block(0, .15, .25, .72, .5, 1.15, FACE.roof, .1, .3);
  m.block(0, -.42, 0, .7, .07, 1.9, FACE.neon, .5, 0, FACE.neon, true);
  for (const e of [-1, 1]) { m.block(e * .62, -.1, -2.3, .22, .1, .06, FACE.neon, .3, 0, FACE.neon, true); m.block(e * .6, -.08, 2.3, .26, .09, .06, FACE.neon, .97, 0, FACE.neon, true); }
  return m.done();
}
export {BLOCK, PITCH, plazaM};
