import * as T from 'three';

/** How the weapons of a hunter open and shut: rigid stages that slide out of one another, and leaves that turn on a hinge.
 * Nothing is stretched. What is still inside its sheath is simply not drawn.
 * Lengths `u` run along the weapon, from the fist (0) towards the point (positive) or towards the butt (negative). */
export type Stage = readonly [from: number, kept: number];
export type Stages = {ahead: readonly Stage[]; behind?: readonly Stage[]; /** Each stage waits for the one before it. */ steps?: boolean; /** Two blades part from each other as they come out. */ spread?: number; /** A curved blade slides along its own curve. */ curved?: boolean};

/** Shares the triangles of a piece between bands along z, cut clean at each border. `cuts` rise; there is one band more than cuts. */
export function banded(source: T.BufferGeometry, cuts: readonly number[]): T.BufferGeometry[] {
  const geo = source.index ? source.toNonIndexed() : source, names = Object.keys(geo.attributes), attrs = names.map(n => geo.getAttribute(n)), sizes = attrs.map(a => a.itemSize), width = sizes.reduce((a, b) => a + b, 0), z = sizes.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0) + 2;
  const out: number[][] = Array.from({length: cuts.length + 1}, () => []), count = attrs[0].count;
  const read = (i: number) => { const v: number[] = []; attrs.forEach((a, k) => { for (let c = 0; c < sizes[k]; c++) v.push(a.getComponent(i, c)); }); return v; }, band = (h: number) => { let b = 0; while (b < cuts.length && h >= cuts[b]) b++; return b; };
  /** Keeps the side of a polygon above (or below) a height. */
  const trim = (p: number[][], h: number, above: boolean) => { const kept: number[][] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], ia = above ? a[z] >= h : a[z] <= h, ib = above ? b[z] >= h : b[z] <= h; if (ia) kept.push(a); if (ia !== ib) { const t = (h - a[z]) / (b[z] - a[z]); kept.push(a.map((v, c) => v + (b[c] - v) * t)); } }); return kept; };
  for (let i = 0; i < count; i += 3) {
    const tri = [read(i), read(i + 1), read(i + 2)], low = Math.min(tri[0][z], tri[1][z], tri[2][z]), high = Math.max(tri[0][z], tri[1][z], tri[2][z]), a = band(low), b = band(high);
    if (a === b) { out[a].push(...tri[0], ...tri[1], ...tri[2]); continue; }
    for (let k = a; k <= b; k++) { let p = tri; if (k > 0) p = trim(p, cuts[k - 1], true); if (k < cuts.length && p.length) p = trim(p, cuts[k], false); for (let j = 1; j + 1 < p.length; j++) out[k].push(...p[0], ...p[j], ...p[j + 1]); }
  }
  return out.map(data => { const g = new T.BufferGeometry(), n = data.length / width; let from = 0; names.forEach((name, k) => { const array = new Float32Array(n * sizes[k]); for (let i = 0; i < n; i++) for (let c = 0; c < sizes[k]; c++) array[i * sizes[k] + c] = data[i * width + from + c]; g.setAttribute(name, new T.BufferAttribute(array, sizes[k])); from += sizes[k]; }); return g; });
}
const joined = (list: T.BufferGeometry[]) => { const g = new T.BufferGeometry(); for (const name of Object.keys(list[0].attributes)) { const size = list[0].getAttribute(name).itemSize, all = new Float32Array(list.reduce((n, a) => n + a.getAttribute(name).array.length, 0)); let at = 0; for (const a of list) { all.set(a.getAttribute(name).array, at); at += a.getAttribute(name).array.length; } g.setAttribute(name, new T.BufferAttribute(all, size)); } return g; };

const {clamp, smoothstep} = T.MathUtils, SLICES = 18;
/** Height and slope of a blade along its length: the parabola that passes nearest to its steel. */
function course(root: T.Object3D) {
  const m = new T.Matrix3(), v = new T.Vector3(), row = new T.Vector3(), sums = Array.from({length: 5}, () => 0);
  for (const o of root.children) if (o instanceof T.Mesh) { const p = o.geometry.getAttribute('position'); for (let i = 0; i < p.count; i++) { const u = -p.getZ(i); if (u < 0) continue; let q = 1; for (let n = 0; n < 5; n++) { sums[n] += q; q *= u; } const y = p.getY(i); v.add(row.set(y, y * u, y * u * u)); } }
  const [a, b, c, d, e] = sums; m.set(a, b, c, b, c, d, c, d, e).invert(); v.applyMatrix3(m);
  return (u: number) => [v.x + v.y * u + v.z * u * u, Math.atan(v.y + 2 * v.z * u)] as const;
}
/** Cuts a finished weapon into stages. Returns the setter: 0 shut, 1 open. */
export function telescopic(root: T.Object3D, {ahead, behind = [], steps = true, spread = 0, curved = false}: Stages) {
  type Part = {mesh: T.Mesh; stage: number; way: 1 | -1; edges: number[]; drawn: number[]};
  const parts: Part[] = [], core = [-(ahead[0]?.[0] ?? 1e3), behind[0]?.[0] ?? 1e3]; // z runs backwards
  const travel = (list: readonly Stage[]) => list.map(([from, kept]) => Math.max(0, kept - from));
  const line = curved ? course(root) : () => [0, 0] as const;
  for (const mesh of root.children.filter((c): c is T.Mesh => c instanceof T.Mesh)) {
    const [front, middle, back] = banded(mesh.geometry, core); mesh.geometry.dispose();
    for (const [way, geo, list] of [[1, front, ahead], [-1, back, behind]] as const) {
      if (!geo.getAttribute('position').count || !list.length) continue;
      geo.computeBoundingBox(); const end = way > 0 ? -geo.boundingBox!.min.z : geo.boundingBox!.max.z, from = list.map(s => s[0]);
      const stages = banded(geo, way > 0 ? from.slice(1).map(u => -u).reverse() : from.slice(1)); if (way > 0) stages.reverse(); geo.dispose();
      stages.forEach((g, stage) => {
        if (!g.getAttribute('position').count) { g.dispose(); return; }
        // Thin slices from the point inwards: the range drawn stops at the mouth of the sheath.
        const a = from[stage], b = Math.max(a + .01, from[stage + 1] ?? end), rims = Array.from({length: SLICES - 1}, (_, i) => a + (b - a) * (i + 1) / SLICES), slices = banded(g, way > 0 ? rims.map(u => -u).reverse() : rims); if (way < 0) slices.reverse(); g.dispose();
        const drawn: number[] = []; let n = 0; for (const s of slices) drawn.push(n += s.getAttribute('position').count);
        const piece = new T.Mesh(joined(slices), mesh.material); slices.forEach(s => s.dispose()); piece.geometry.computeBoundingSphere(); piece.name = 'stage'; piece.castShadow = mesh.castShadow; piece.receiveShadow = mesh.receiveShadow; root.add(piece);
        parts.push({mesh: piece, stage, way, edges: [...rims].reverse().concat(a), drawn});
      });
    }
    front.dispose(); back.dispose(); mesh.geometry = middle; middle.computeBoundingSphere(); mesh.visible = middle.getAttribute('position').count > 0;
  }
  const runs = {1: travel(ahead), [-1]: travel(behind)} as Record<1 | -1, number[]>;
  // Where the carrying stage ends, the carried one passes with the same height and the same slope.
  const place = (stages: readonly Stage[], list: readonly number[], way: 1 | -1, out: (i: number) => number) => {
    let turn = 0, y = 0, z = 0;
    return stages.map(([from], i) => {
      const inside = list[i] * (1 - out(i)), [h, slope] = line(from), [h1, slope1] = line(from + inside), bend = slope - slope1, c = Math.cos(bend), d = Math.sin(bend);
      // Point of the curve (y, z), turned about x, then carried by the stage before.
      const u1 = from + inside, ly = h - (h1 * c + way * u1 * d), lz = -way * from - (h1 * d - way * u1 * c), C = Math.cos(turn), D = Math.sin(turn);
      y += ly * C - lz * D; z += ly * D + lz * C; turn += bend; return {y, z, turn, inside};
    });
  };
  const set = (k: number) => {
    const out = (n: number) => (i: number) => steps && n > 1 ? smoothstep(k * (1 + .55 * (n - 1)) - i * .55, 0, 1) : smoothstep(k, 0, 1), at = {1: place(ahead, runs[1], 1, out(ahead.length)), [-1]: place(behind, runs[-1], -1, out(behind.length))} as Record<1 | -1, ReturnType<typeof place>>;
    for (const p of parts) {
      const {y, z, turn, inside} = at[p.way][p.stage], mouth = (p.way > 0 ? ahead : behind)[p.stage][0] + inside + 1e-4; let i = 0; while (i < p.edges.length - 1 && p.edges[i] > mouth) i++;
      p.mesh.position.set(0, y, z); p.mesh.rotation.x = turn; p.mesh.geometry.setDrawRange(0, p.drawn[i]); p.mesh.scale.x = 1 + spread * smoothstep(k, 0, 1);
    }
  };
  set(1); return root.userData.extend = set;
}

export type Leaf = {group: T.Object3D; turn: number; lift: number};
/** Leaves on their hinges, one after the other: 0 folded over the hub, 1 locked open. */
export function hinged(root: T.Object3D, leaves: readonly Leaf[]) {
  const home = leaves.map(l => l.group.position.x), n = leaves.length;
  const set = (k: number) => leaves.forEach(({group, turn, lift}, i) => { const t = clamp(k * (1 + .06 * n) - .06 * i, 0, 1), shut = 1 - smoothstep(t, 0, 1); group.rotation.x = turn * shut; group.position.x = home[i] + lift * shut; });
  set(1); return root.userData.extend = set;
}
/** Opens or shuts whatever this weapon can: nothing happens to one that has no mechanism. */
export const extend = (g: T.Object3D | undefined, k: number) => { (g?.userData.extend as ((k: number) => void) | undefined)?.(k); };

/** Stages of the shafts, read on the models themselves: where each leaves the one before, and what never goes in. */
export const SHAFTS: Record<string, Stages> = {
  'bronze-spear': {ahead: [[.35, .62], [.62, .9], [.9, 1.04]], behind: [[.35, .446], [.446, .648], [.648, .75]]},
  'silver-spear': {ahead: [[.275, .62], [.62, .8], [.8, .98]], behind: [[.275, .62], [.62, .8], [.8, .98]]},
  'quarter-staff': {ahead: [[.225, .53], [.53, .78], [.78, .9]], behind: [[.225, .53], [.53, .9]]},
  'exile-spear': {ahead: [[.335, .525], [.525, .685], [.685, .88]], behind: [[.335, .545], [.545, .725], [.725, .95]]},
  'dark-spear': {ahead: [[.42, .62], [.62, .78]], behind: [[.37, .6], [.6, .82]]},
  trident: {ahead: [[.36, .55]], behind: [[.245, .53], [.66, .97]]},
  'hook-glaive': {ahead: [[.22, .6], [.7, .97]], behind: [[.22, .6], [.7, .97]]},
  'blade-glaive': {ahead: [[.392, 1.02]], behind: [[.392, 1.02]]},
  'skull-glaive': {ahead: [[.3, .56], [.78, 1.06]], behind: [[.346, .66], [.84, 1]]},
  'fang-glaive': {ahead: [[.2, .7]], behind: [[.2, .7]]},
  'fold-sword': {ahead: [[.162, .57], [.57, .99]]},
};
/** What still shows of the blades once they are home. Those of 1987 part as they come out; those of 2004 come out in several
 * times; the exile hides his whole; the long sabre of the arm never goes in entirely. */
export const wristStages = (id: string, long: number): Stages => {
  const tip = id === 'exile' ? 0 : id === 'scimitar' ? long * .55 : .075, end = long - tip;
  if (id === 'gatherer') return {curved: true, ahead: [[0, .19], [.19, .38], [.38, .57], [.57, end]]};
  if (id === 'serpent' || id === 'envoy') return {curved: true, ahead: [[0, long * .5], [long * .5, end]]};
  if (id === 'needle' || id === 'narwhal') return {curved: true, ahead: [[0, long * .36], [long * .36, long * .7], [long * .7, end]]};
  return {curved: true, ahead: [[0, end]], spread: id === 'serrated' ? .3 : 0};
};
