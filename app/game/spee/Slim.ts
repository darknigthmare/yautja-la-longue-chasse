import * as T from 'three';

/** Lighter bodies for the models drawn one by one: hunters, hounds, mounts, ships, weapons.
 * Vertices closer to each other than a share of a pixel become one. A light body is only a new
 * index over the same vertices, so it costs little memory and keeps skin, colours and maps. */
export const slimTuning = {
  /** Size of a merged cell, in pixels of the screen. Measured: the picture moves less than when the camera slides by .3 pixel. */
  pixels: .75,
  /** Smaller meshes are left alone. */
  triangles: 700,
  /** A lighter body must save at least this share of the one before. */
  gain: .15,
  /** Frames between two readings of the scene, and vertices merged at most in one reading. */
  every: 6, budget: 90_000,
  /** Cells double from one level to the next. Metres of the model: 2^finest to 2^coarsest. */
  finest: -9, coarsest: 1,
} as const;
const t = slimTuning;

/** Level for a cell of `metres`, or null when the whole body is needed. Leaving a level takes a clear step. */
export function slimLevel(metres: number, before: number | null = null): number | null {
  if (!(metres > 0)) return null;
  const n = Math.log2(metres), pad = before === null ? 0 : .16, at = Math.floor(n);
  if (before !== null && n >= before - pad && n < before + 1 + pad) return before;
  return at < t.finest ? null : Math.min(t.coarsest, at);
}

/** Index of the body whose vertices are merged by cells of `cell`, with its groups. */
export function merged(g: T.BufferGeometry, cell: number): {index: Uint32Array | Uint16Array; groups: {start: number; count: number; materialIndex?: number}[]} {
  const p = g.getAttribute('position'), n = p.count, size = 1 << Math.ceil(Math.log2(Math.max(16, n * 2))), slots = new Int32Array(size).fill(-1), keep = new Uint32Array(n), cx = new Int32Array(n), cy = new Int32Array(n), cz = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const x = cx[i] = Math.floor(p.getX(i) / cell), y = cy[i] = Math.floor(p.getY(i) / cell), z = cz[i] = Math.floor(p.getZ(i) / cell);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & size - 1;
    for (;; h = h + 1 & size - 1) {
      const j = slots[h];
      if (j < 0) { slots[h] = i; keep[i] = i; break; }
      if (cx[j] === x && cy[j] === y && cz[j] === z) { keep[i] = j; break; }
    }
  }
  const from = g.index, total = from ? from.count : n, out = n > 65535 ? new Uint32Array(total) : new Uint16Array(total), parts = g.groups.length ? g.groups : [{start: 0, count: total}], groups = [];
  let k = 0;
  for (const part of parts) {
    const start = k, end = Math.min(total, part.start + part.count);
    for (let i = part.start; i + 2 < end; i += 3) {
      const a = keep[from ? from.getX(i) : i], b = keep[from ? from.getX(i + 1) : i + 1], c = keep[from ? from.getX(i + 2) : i + 2];
      if (a !== b && b !== c && a !== c) { out[k++] = a; out[k++] = b; out[k++] = c; }
    }
    groups.push({...part, start, count: k - start});
  }
  return {index: out.slice(0, k), groups: g.groups.length ? groups : []};
}

const count = (g: T.BufferGeometry) => (g.index ?? g.getAttribute('position')).count / 3;
type Family = {base: T.BufferGeometry; /** Vertices that move by hand are never merged. */ version: number; light: Map<number, T.BufferGeometry>};
const versionOf = (g: T.BufferGeometry) => { const p = g.getAttribute('position'); return p instanceof T.BufferAttribute ? p.usage === T.StaticDrawUsage ? p.version : -1 : -1; };
const families = new WeakMap<T.BufferGeometry, Family>();
function familyOf(g: T.BufferGeometry) {
  let f = families.get(g);
  if (!f) {
    const made: Family = f = {base: g, version: versionOf(g), light: new Map()}; families.set(g, f);
    g.addEventListener('dispose', () => { const all = [...made.light.values()]; made.light.clear(); for (const l of all) if (l !== g) l.dispose(); });
  }
  return f;
}
function lighter(f: Family, level: number) {
  const {base, light} = f, cut = merged(base, 2 ** level), g = new T.BufferGeometry();
  if (cut.index.length / 3 > count(base) * (1 - t.gain)) { light.set(level, base); return base; }
  for (const [name, a] of Object.entries(base.attributes)) g.setAttribute(name, a);
  g.morphAttributes = base.morphAttributes; g.morphTargetsRelative = base.morphTargetsRelative;
  g.setIndex(new T.BufferAttribute(cut.index, 1)); g.groups = cut.groups; g.name = base.name;
  g.boundingBox = base.boundingBox; g.boundingSphere = base.boundingSphere; g.userData = base.userData;
  // Whoever owns the mesh frees the body it finds there: the whole family goes with it.
  g.addEventListener('dispose', () => { if (light.get(level) === g) { light.delete(level); base.dispose(); } });
  families.set(g, f); light.set(level, g);
  return g;
}
const whole = (g: T.BufferGeometry) => g.drawRange.start === 0 && g.drawRange.count === Infinity && !!g.getAttribute('position') && g.userData.whole !== true;
const eye = new T.Vector3(), at = new T.Vector3();

export class Slim {
  readonly stats = {meshes: 0, full: 0, drawn: 0};
  private frame = 0;
  private readonly levels = new WeakMap<T.Mesh, number | null>();
  constructor(private readonly every: number = t.every) {}
  /** `tall`: height of the picture in pixels. Groups that hide are not read. */
  update(camera: T.PerspectiveCamera, tall: number, roots: readonly (T.Object3D | null | undefined)[]) {
    if (this.frame++ % this.every) return;
    const {stats} = this; let left = t.budget; stats.meshes = stats.full = stats.drawn = 0;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const pixel = 2 * Math.tan(T.MathUtils.degToRad(camera.fov) / 2) / camera.zoom / Math.max(1, tall) * t.pixels;
    for (const root of roots) root?.traverseVisible(o => {
      if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.BatchedMesh) return;
      const now = o.geometry as T.BufferGeometry, base = families.get(now)?.base ?? now, full = base.getAttribute('position') ? count(base) : 0;
      if (full < t.triangles || !whole(base)) return;
      if (!base.boundingSphere) base.computeBoundingSphere();
      const {center, radius} = base.boundingSphere!, scale = o.matrixWorld.getMaxScaleOnAxis(), far = at.copy(center).applyMatrix4(o.matrixWorld).distanceTo(eye) - radius * scale;
      const f = familyOf(base), still = f.version >= 0 && f.version === versionOf(base), level = still ? slimLevel(Math.max(0, far) * pixel / Math.max(1e-6, scale), this.levels.get(o) ?? null) : null;
      let next = level === null ? base : f.light.get(level);
      if (!next) {
        // One heavy body at a time: the others keep what they wear until the next reading.
        const cost = base.getAttribute('position').count;
        if (left < cost && left < t.budget) { stats.meshes++; stats.full += full; stats.drawn += count(now); return; }
        left -= cost; next = lighter(f, level!);
      }
      this.levels.set(o, level);
      if (next !== now) o.geometry = next;
      stats.meshes++; stats.full += full; stats.drawn += count(next);
    });
  }
}
