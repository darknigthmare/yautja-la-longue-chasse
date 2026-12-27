import * as T from 'three';

/** What the surface shader does with a point of the body. */
export const COAT = {skin: 0, horn: 1, crest: 2, foliage: 3, blade: 4, bark: 5, shell: 6, cloth: 7, flesh: 8, stone: 9, metal: 10, /** Metal that is looked after: stained, never rusted. */ alloy: 10.25, glass: 11} as const;
/** How a point moves. Read by `LIVE_GLSL`, once per vertex, on the graphics card. */
export const RIG = {still: 0, leg: 1, tail: 2, head: 3, jaw: 4, wing: 5, sway: 6, lobe: 7, arm: 8, wave: 9} as const;
/** kind, phase, weight along the part (0 at its root), strength. `at` is its joint. */
export type Rig = {kind: number; at?: V; phase?: number; power?: number; weight?: (t: number) => number};
export type V = [number, number, number];
type Paint = T.Color | ((t: number, a: number) => T.Color);
type Shape = {sides?: number; steps?: number; up?: V; paint: Paint; coat?: number; glow?: number | ((t: number, a: number) => number);
  shape?: (t: number, a: number) => number; hollow?: (t: number, a: number) => number; rig?: Rig};
export type Profile = readonly (readonly [number, number, number?])[];

export const bump = (x: number, c: number, w: number) => Math.exp(-((x - c) ** 2) / (w * w));
export const back = (a: number) => .5 + .5 * Math.cos(a);
export const flank = (a: number) => Math.abs(Math.sin(a));
const smooth = (t: number) => t * t * (3 - 2 * t);
const vec = (v: V) => new T.Vector3(...v);

/** Radii read from a list of [place, half width, half height], eased between two rows. */
export function radii(rows: Profile) {
  return (t: number): [number, number] => {
    let j = 0; while (j < rows.length - 2 && t > rows[j + 1][0]) j++;
    const a = rows[j], b = rows[j + 1], k = smooth(Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))));
    return [a[1] + (b[1] - a[1]) * k, (a[2] ?? a[1]) + ((b[2] ?? b[1]) - (a[2] ?? a[1])) * k];
  };
}

/** Sculpts one being into a single mesh: its surface, its colours and its skeleton in the vertices. */
export class Morph {
  /** Base of the neck: the pivot that every head shares. */
  nape: [number, number] = [0, 0];
  private readonly p: number[] = [];
  private readonly c: number[] = [];
  private readonly live: number[] = [];
  private readonly rig: number[] = [];
  private readonly joint: number[] = [];
  private readonly index: number[] = [];
  /** Vertices whose normal leaves a centre, so that a crown is lit as one volume. */
  private readonly soft: [number, T.Vector3, number][] = [];
  readonly detail: number;
  constructor(detail = 1) { this.detail = detail; }
  /** Far away, claws, teeth and scales are smaller than a pixel. */
  private get far() { return this.detail < .3; }
  private n(count: number, least: number) { return Math.max(least, Math.round(count * this.detail)); }

  private put(v: T.Vector3, color: T.Color, ao: number, coat: number, glow: number, rig: Rig | undefined, t: number) {
    this.p.push(v.x, v.y, v.z); this.c.push(color.r, color.g, color.b); this.live.push(ao, coat, glow, 0);
    const at = rig?.at ?? [0, 0, 0];
    this.rig.push(rig?.kind ?? 0, rig?.phase ?? 0, rig ? rig.weight ? rig.weight(t) : t : 0, rig?.power ?? 1);
    this.joint.push(at[0], at[1], at[2], 0);
    return this.p.length / 3 - 1;
  }

  /** A rounded volume along a smooth line. Angle 0 is its upper side. */
  tube(path: readonly V[], rows: Profile, o: Shape) {
    const line = path.length > 2 ? new T.CatmullRomCurve3(path.map(vec), false, 'centripetal') : new T.LineCurve3(vec(path[0]), vec(path[1]));
    const read = radii(rows), steps = this.n(o.steps ?? 12, path.length > 2 ? this.far ? 3 : 4 : this.far ? 1 : 2), sides = this.n(o.sides ?? 12, this.far ? 4 : 5), first = this.p.length / 3;
    const along = new T.Vector3(), up = vec(o.up ?? [0, 1, 0]), side = new T.Vector3(), at = new T.Vector3(), v = new T.Vector3();
    const {rig, coat = COAT.skin} = o, color = (t: number, a: number) => typeof o.paint === 'function' ? o.paint(t, a) : o.paint;
    const glow = (t: number, a: number) => typeof o.glow === 'function' ? o.glow(t, a) : o.glow ?? 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      line.getPoint(t, at); line.getTangent(Math.min(.999, Math.max(.001, t)), along);
      // The upper side is carried from ring to ring: a limb never twists.
      up.addScaledVector(along, -up.dot(along));
      if (up.lengthSq() < 1e-5) up.set(0, 0, -1).addScaledVector(along, along.z);
      up.normalize(); side.crossVectors(along, up).normalize();
      const [w, h] = read(t);
      for (let j = 0; j < sides; j++) {
        const a = j / sides * 2 * Math.PI, k = o.shape?.(t, a) ?? 1;
        v.copy(at).addScaledVector(side, Math.sin(a) * w * k).addScaledVector(up, Math.cos(a) * h * k);
        this.put(v, color(t, a), o.hollow?.(t, a) ?? .72 + .28 * back(a), coat, glow(t, a), rig, t);
        if (i) {
          const b = first + (i - 1) * sides + j, r = first + (i - 1) * sides + (j + 1) % sides;
          this.index.push(b, r, b + sides, r, r + sides, b + sides);
        }
      }
    }
    for (const end of [0, 1]) {
      line.getPoint(end, at);
      const pole = this.put(at, color(end, 0), .7, coat, glow(end, 0), rig, end), ring = first + end * steps * sides;
      for (let j = 0; j < sides; j++) this.index.push(pole, ...(end ? [ring + j, ring + (j + 1) % sides] : [ring + (j + 1) % sides, ring + j]));
    }
    return this;
  }
  /** Ball, egg, dome or boulder. `shape` pushes the surface along its own direction. */
  ball(centre: V, [w, h, d]: V, o: Omit<Shape, 'up' | 'shape' | 'steps'> & {steps?: number; shape?: (d: T.Vector3) => number; soft?: number}) {
    if (this.far && Math.max(w, h, d) < .05) return this;
    const rows = this.n(o.steps ?? 8, this.far ? 3 : 4), sides = this.n(o.sides ?? 12, this.far ? 5 : 6), first = this.p.length / 3, dir = new T.Vector3(), v = new T.Vector3(), mid = vec(centre);
    for (let i = 0; i <= rows; i++) for (let j = 0; j < sides; j++) {
      const b = i / rows * Math.PI, a = j / sides * 2 * Math.PI;
      dir.set(Math.sin(b) * Math.sin(a), Math.cos(b), -Math.sin(b) * Math.cos(a));
      const k = o.shape?.(dir) ?? 1, t = i / rows;
      v.set(centre[0] + dir.x * w * k, centre[1] + dir.y * h * k, centre[2] + dir.z * d * k);
      const id = this.put(v, typeof o.paint === 'function' ? o.paint(t, a) : o.paint, o.hollow?.(t, a) ?? .74 + .26 * dir.y, o.coat ?? COAT.skin,
        typeof o.glow === 'function' ? o.glow(t, a) : o.glow ?? 0, o.rig, o.rig?.weight ? t : 1);
      if (o.soft) this.soft.push([id, mid, o.soft]);
      if (i) {
        const q = first + (i - 1) * sides + j, r = first + (i - 1) * sides + (j + 1) % sides;
        if (i > 1) this.index.push(q, r, q + sides);
        if (i < rows) this.index.push(r, r + sides, q + sides); else this.index.push(q, r, q + sides);
      }
    }
    return this;
  }
  /** Horn, thorn, claw or tooth: a curved cone. */
  spike(from: V, to: V, r: number, o: {paint: Paint; bend?: V; coat?: number; rig?: Rig; sides?: number; glow?: number}) {
    if (this.far && r < .03) return this;
    const m: V = [0, 1, 2].map(i => (from[i] + to[i]) / 2 + (o.bend?.[i] ?? 0)) as V;
    return this.tube(o.bend ? [from, m, to] : [from, to], [[0, r], [.55, r * .62], [1, r * .06]],
      {sides: o.sides ?? 6, steps: o.bend ? 5 : 2, paint: o.paint, coat: o.coat ?? COAT.horn, rig: o.rig, glow: o.glow, hollow: t => .55 + .45 * t});
  }
  /** A blade with a rib, from `from` along a line that bends towards `fall`. Width follows `wide(t)`. */
  leaf(from: V, dir: V, normal: V, length: number, width: number, o: {paint: Paint; fall?: number; fold?: number; rows?: number; wide?: (t: number) => number;
    coat?: number; rig?: Rig; wave?: number; soft?: [V, number]; glow?: number; ao?: number; both?: boolean}) {
    const rows = this.n(o.rows ?? 6, 2), along = vec(dir).normalize(), up = vec(normal), side = new T.Vector3(), at = vec(from), v = new T.Vector3();
    const wide = o.wide ?? (t => Math.sin(Math.PI * (.08 + .92 * t)) ** .8), first = this.p.length / 3;
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      if (i) { along.addScaledVector(new T.Vector3(0, -1, 0), (o.fall ?? .5) / rows).normalize(); at.addScaledVector(along, length / rows); }
      up.addScaledVector(along, -up.dot(along)).normalize(); side.crossVectors(along, up);
      const w = Math.max(.004, wide(t)) * width;
      for (const s of [-1, 0, 1]) {
        v.copy(at).addScaledVector(side, s * w).addScaledVector(up, (s ? (o.fold ?? .3) * w : 0) + (o.wave ?? 0) * w * Math.sin(t * 17 + s * 2) * Math.abs(s));
        const id = this.put(v, typeof o.paint === 'function' ? o.paint(t, s) : o.paint, (o.ao ?? .55) + (1 - (o.ao ?? .55)) * t, o.coat ?? COAT.blade, o.glow ?? 0, o.rig, t);
        if (o.soft) this.soft.push([id, vec(o.soft[0]), o.soft[1]]);
      }
      if (i) for (let j = 0; j < 2; j++) {
        const a = first + 3 * (i - 1) + j, b = a + 1, c = a + 3, d = a + 4;
        this.index.push(a, b, d, a, d, c);
      }
    }
    if (o.both) {
      // A thin part of a closed body: its back is a surface of its own.
      const last = this.p.length / 3, shift = last - first;
      for (let i = first; i < last; i++) {
        this.p.push(...this.p.slice(3 * i, 3 * i + 3)); this.c.push(...this.c.slice(3 * i, 3 * i + 3));
        for (const list of [this.live, this.rig, this.joint]) list.push(...list.slice(4 * i, 4 * i + 4));
      }
      for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) {
        const a = first + shift + 3 * i + j, b = a + 1, c = a + 3, d = a + 4;
        this.index.push(a, d, b, a, c, d);
      }
    }
    return this;
  }
  /** A thin skin stretched over a grid, `at(u, v)` in 0..1: a membrane, a wing. Both of its faces are drawn. */
  sheet(at: (u: number, v: number) => V, across: number, down: number, o: {paint: (u: number, v: number) => T.Color; coat?: number; rig?: Rig; ao?: number; glow?: number}) {
    const nu = this.n(across, 4), nv = this.n(down, 2);
    for (const face of [0, 1]) {
      const first = this.p.length / 3;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = j / nv;
        this.put(vec(at(u, v)), o.paint(u, v), o.ao ?? .85, o.coat ?? COAT.crest, o.glow ?? 0, o.rig, u);
        if (i && j) { const d = first + i * (nv + 1) + j, c = d - 1, b = d - nv - 1, a = b - 1; this.index.push(...(face ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
      }
    }
    return this;
  }
  /** A broken stone: a ball cut by planes, so that it has true faces and worn edges. The same `seed` gives the same stone. */
  rock(centre: V, size: V, o: {paint: Paint; coat?: number; seed?: number; glow?: number; fine?: number}) {
    const cuts = Array.from({length: 13}, (_, i) => { const q = (n: number) => { const x = Math.sin(((o.seed ?? 0) + 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453; return x - Math.floor(x); }, y = 1 - 2 * (i + .5) / 13 + .22 * (q(1) - .5), a = i * 2.39996 + 1.3 * q(2), k = Math.sqrt(Math.max(0, 1 - y * y)); return {x: k * Math.sin(a), y, z: k * Math.cos(a), at: .72 + .26 * q(3)}; });
    return this.ball(centre, size, {sides: Math.round(18 * (o.fine ?? 1)), steps: Math.round(12 * (o.fine ?? 1)), paint: o.paint, coat: o.coat ?? 9, glow: o.glow, shape: v => { let k = 1.12; for (const c of cuts) { const d = v.x * c.x + v.y * c.y + v.z * c.z; if (d > .01) k = Math.min(k, c.at / d); } return k; }});
  }
  /** Where the next piece will start: hand it back to `lay` to move everything sculpted since. */
  get mark() { return this.p.length; }
  lay(from: number, matrix: T.Matrix4) { const v = new T.Vector3(); for (let i = from; i < this.p.length; i += 3) { v.set(this.p[i], this.p[i + 1], this.p[i + 2]).applyMatrix4(matrix); this.p[i] = v.x; this.p[i + 1] = v.y; this.p[i + 2] = v.z; } return this; }

  /** The same, for a piece made around the origin: turned about y by `yaw`, tipped by `pitch`, then set down at x, y, z. */
  pose(from: number, x: number, y: number, z: number, pitch: number, yaw: number) { return this.lay(from, new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, 0, 'XYZ')).setPosition(x, y, z)); }

  /** Hewn or welded block; `turn` is in radians: x, y, z. Near, its edges are worn round: they catch the light, and the same 24 points still carry it. */
  box(centre: V, half: V, o: {paint: Paint; coat?: number; turn?: V; glow?: number; ao?: number; taper?: number; worn?: number}) {
    if (this.far && Math.max(...half) < .12) return this;
    const thin = Math.min(...half), worn = this.far ? 0 : Math.min(thin * .34, o.worn ?? .05 + .012 * Math.max(...half)), start = this.p.length / 3;
    // Point of a face: axis 0..2, its side, then the two signs along the axes that follow.
    const id = (axis: number, d: number[]) => start + (axis * 2 + (d[axis] > 0 ? 0 : 1)) * 4 + [0, 1, 3, 2][(d[(axis + 1) % 3] > 0 ? 1 : 0) + (d[(axis + 2) % 3] > 0 ? 2 : 0)];
    const q = new T.Quaternion().setFromEuler(new T.Euler(...(o.turn ?? [0, 0, 0]), 'YXZ')), v = new T.Vector3();
    for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const u = (axis + 1) % 3, w = (axis + 2) % 3, first = this.p.length / 3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const d = [0, 0, 0]; d[axis] = sign; d[u] = a; d[w] = b; const k = d[1] > 0 ? o.taper ?? 1 : 1, side = (i: number) => d[i] * (half[i] - (i === axis ? 0 : worn));
        v.set(side(0) * k, side(1), side(2) * k).applyQuaternion(q); v.x += centre[0]; v.y += centre[1]; v.z += centre[2];
        this.put(v, typeof o.paint === 'function' ? o.paint((d[1] + 1) / 2, axis) : o.paint, (o.ao ?? .62) + (1 - (o.ao ?? .62)) * (d[1] + 1) / 2, o.coat ?? COAT.metal, o.glow ?? 0, undefined, 0);
      }
      this.index.push(...(sign > 0 ? [first, first + 1, first + 2, first, first + 2, first + 3] : [first, first + 2, first + 1, first, first + 3, first + 2]));
    }
    if (worn) for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const even = x * y > 0;
      for (let axis = 0; axis < 3; axis++) {
        // The edge along `axis`, between the faces of the two others.
        const u = (axis + 1) % 3, w = (axis + 2) % 3, a = [0, 0, 0], b = [0, 0, 0]; a[u] = b[u] = x; a[w] = b[w] = y; a[axis] = -1; b[axis] = 1;
        const [i, j, k, l] = [id(u, a), id(u, b), id(w, b), id(w, a)];
        this.index.push(...(even ? [i, k, j, i, l, k] : [i, j, k, i, k, l]));
      }
      for (const z of [-1, 1]) { const d = [x, y, z], [i, j, k] = [id(0, d), id(1, d), id(2, d)]; this.index.push(...(even === z > 0 ? [i, j, k] : [i, k, j])); }
    }
    return this;
  }
  /** Turned volume: cap, urn, bell. Rows are [radius, height] from the first edge to the last. */
  turned(centre: V, rows: readonly (readonly [number, number])[], o: Omit<Shape, 'up' | 'steps'>) {
    const sides = this.n(o.sides ?? 20, 7), first = this.p.length / 3, v = new T.Vector3();
    rows.forEach(([r, y], i) => {
      const t = i / (rows.length - 1);
      for (let j = 0; j < sides; j++) {
        const a = j / sides * 2 * Math.PI, k = o.shape?.(t, a) ?? 1;
        v.set(centre[0] + Math.sin(a) * r * k, centre[1] + y, centre[2] - Math.cos(a) * r * k);
        this.put(v, typeof o.paint === 'function' ? o.paint(t, a) : o.paint, o.hollow?.(t, a) ?? 1, o.coat ?? COAT.skin, typeof o.glow === 'function' ? o.glow(t, a) : o.glow ?? 0, o.rig, t);
        if (i) { const b = first + (i - 1) * sides + j, q = first + (i - 1) * sides + (j + 1) % sides; this.index.push(b, b + sides, q, q, b + sides, q + sides); }
      }
    });
    return this;
  }
  /** A plate cut to a drawn outline, its edges bevelled. The outline is in x and y; the plate stands on z = 0, half in front, half behind. */
  plate(outline: readonly (readonly [number, number])[], thick: number, o: {paint: Paint; coat?: number; bevel?: number; at?: V; turn?: V; glow?: number; ao?: number}) {
    if (this.far && thick < .05) return this;
    const bevel = this.far ? 0 : Math.min(thick * .3, o.bevel ?? .03), g = new T.ExtrudeGeometry(new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y))), {depth: thick - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1}).translate(0, 0, bevel - thick / 2);
    const p = g.getAttribute('position'), v = new T.Vector3(), low = Math.min(...outline.map(q => q[1])), high = Math.max(...outline.map(q => q[1])), m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...(o.turn ?? [0, 0, 0]), 'YXZ')).setPosition(...(o.at ?? [0, 0, 0]));
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = (v.y - low) / (high - low || 1); this.index.push(this.put(v.applyMatrix4(m), typeof o.paint === 'function' ? o.paint(t, 0) : o.paint, (o.ao ?? .7) + (1 - (o.ao ?? .7)) * t, o.coat ?? COAT.metal, o.glow ?? 0, undefined, 0)); }
    g.dispose(); return this;
  }
  get triangles() { return this.index.length / 3; }

  done() {
    const g = new T.BufferGeometry(), n = this.p.length / 3;
    for (let i = 0; i < n; i++) { this.joint[4 * i + 3] = this.nape[0]; this.live[4 * i + 3] = this.nape[1]; }
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('live', new T.Float32BufferAttribute(this.live, 4));
    g.setAttribute('rig', new T.Float32BufferAttribute(this.rig, 4));
    g.setAttribute('joint', new T.Float32BufferAttribute(this.joint, 4));
    g.setIndex(this.index); g.computeVertexNormals();
    const normal = g.getAttribute('normal'), a = new T.Vector3(), b = new T.Vector3();
    for (const [i, centre, k] of this.soft) {
      b.fromBufferAttribute(g.getAttribute('position') as T.BufferAttribute, i).sub(centre).normalize();
      a.fromBufferAttribute(normal as T.BufferAttribute, i).lerp(b, k).normalize();
      normal.setXYZ(i, a.x, a.y, a.z);
    }
    for (let i = 0; i < n; i++) if (!(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > .5)) normal.setXYZ(i, 0, 1, 0);
    return g;
  }
}
