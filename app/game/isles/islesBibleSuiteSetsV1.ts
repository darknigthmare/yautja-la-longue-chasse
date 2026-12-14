/**
 * The Isles · Bible suite 2, decor of the trial sets (ISLES-BIBLE-SUITE-2). Three courses of I-AN-44 lost their relief for
 * want of a generated set; their solid volumes now come from the generator (the `wheel` shape of islesBibleWorldZonesV1, the
 * upper cable line of the lookout feature and the stadium roof and masts of islesArchipelagoFeaturesV1). This module draws
 * what a world of columns cannot hold: the rim, spokes, nacelles and legs of the wheel of Ashgrove, the cable between the
 * pylons of Mount Hollow, the floodlight heads of the stadium of the Twins. Data: app/game/data/islesBibleSuiteSetsV1.json.
 *
 * Pure and deterministic: `islesSuiteSetPiecesV1` builds the pieces once (the world does not move), `islesSuiteSetNearV1`
 * keeps those within the draw distance, without allocating per frame beyond the output list.
 */

/** A Ferris wheel in the plane x–y of its zone (along x), hub `hub` metres above the ground read at `groundAt`. */
export interface IslesSuiteWheelSetV1 {
  id: string; zone: string; at: [number, number]; groundAt: [number, number]; radius: number; hub: number; spokes: number;
  /** Half spread of the legs on the ground, [along x, along z], metres. */
  legSpread: [number, number]; color: string; nacelleColor: string; beam: number;
}

/** A cable hung from the tops of its points (surface under each point + `above`), sagging `sag` metres at mid-span. */
export interface IslesSuiteCableSetV1 {
  id: string; zone: string; points: [number, number][]; above: number; sag: number; spanMeters: number; color: string; armColor: string; armLength: number;
}

/** Floodlight heads on top of masts. */
export interface IslesSuiteMastSetV1 { id: string; zone: string; points: [number, number][]; headSize: [number, number, number]; color: string }

/** The data file. */
export interface IslesSuiteSetsRulesV1 { drawMeters: number; wheels: IslesSuiteWheelSetV1[]; cables: IslesSuiteCableSetV1[]; masts: IslesSuiteMastSetV1[] }

/** One drawn box: centre in world metres, turn on the ground (atan2 of x over z), rise, size [length, width, height]. */
export interface IslesSuiteSetPieceV1 { id: string; x: number; y: number; z: number; facing: number; pitch: number; size: [number, number, number]; color: string }

type V3 = {x: number; y: number; z: number};

/** A beam from `a` to `b`, `thick` metres square, as the cable spans of islesStoryCableCarV2 are drawn (also the crossbeams
 * of the pylons of K1, islesStoryCableRouteV2). */
export function islesSuiteBeamV1(id: string, a: V3, b: V3, thick: number, color: string): IslesSuiteSetPieceV1 {
  const ground = Math.hypot(b.x - a.x, b.z - a.z);
  return {id, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, facing: ground > 1e-6 ? Math.atan2(b.x - a.x, b.z - a.z) : Math.PI / 2,
    pitch: Math.atan2(b.y - a.y, ground), size: [Math.hypot(ground, b.y - a.y), thick, thick], color};
}

/**
 * Every piece of every set, in world metres. `zoneAt` gives a zone anchor (null: the set is skipped), `surfaceAt` the height
 * of the surface at a point (top of a column included).
 */
export function islesSuiteSetPiecesV1(rules: IslesSuiteSetsRulesV1, zoneAt: (zoneId: string) => {x: number; z: number} | null,
  surfaceAt: (x: number, z: number) => number): IslesSuiteSetPieceV1[] {
  const out: IslesSuiteSetPieceV1[] = [];
  for (const w of rules.wheels) {
    const c = zoneAt(w.zone);
    if (!c) continue;
    const cx = c.x + w.at[0], cz = c.z + w.at[1], ground = surfaceAt(c.x + w.groundAt[0], c.z + w.groundAt[1]), hub: V3 = {x: cx, y: ground + w.hub, z: cz};
    const rim = (i: number): V3 => { const a = i / w.spokes * Math.PI * 2; return {x: cx + w.radius * Math.cos(a), y: hub.y + w.radius * Math.sin(a), z: cz}; };
    for (let i = 0; i < w.spokes; i++) {
      const p = rim(i), q = rim(i + 1);
      out.push(islesSuiteBeamV1(w.id + "#rim" + i, p, q, w.beam, w.color), islesSuiteBeamV1(w.id + "#spoke" + i, hub, p, w.beam * 0.6, w.color));
      out.push({id: w.id + "#nacelle" + i, x: p.x, y: p.y - 1.1, z: p.z, facing: 0, pitch: 0, size: [2, 1.6, 1.6], color: w.nacelleColor});
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      out.push(islesSuiteBeamV1(w.id + "#leg" + sx + sz, hub, {x: cx + sx * w.legSpread[0], y: ground, z: cz + sz * w.legSpread[1]}, w.beam * 1.4, w.color));
  }
  for (const k of rules.cables) {
    const c = zoneAt(k.zone);
    if (!c) continue;
    const tops = k.points.map(([dx, dz]) => ({x: c.x + dx, z: c.z + dz, y: surfaceAt(c.x + dx, c.z + dz) + k.above}));
    tops.forEach((t, i) => {
      const next = tops[i + 1] ?? tops[i - 1], facing = Math.atan2(next.x - t.x, next.z - t.z) + Math.PI / 2;
      out.push({id: k.id + "#arm" + i, x: t.x, y: t.y - 0.3, z: t.z, facing, pitch: 0, size: [k.armLength, 0.3, 0.3], color: k.armColor});
    });
    for (let i = 1; i < tops.length; i++) {
      const a = tops[i - 1], b = tops[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / k.spanMeters));
      const at = (t: number): V3 => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t - k.sag * 4 * t * (1 - t)});
      for (let j = 0; j < n; j++) out.push(islesSuiteBeamV1(k.id + "#" + i + ":" + j, at(j / n), at((j + 1) / n), 0.14, k.color));
    }
  }
  for (const m of rules.masts) {
    const c = zoneAt(m.zone);
    if (!c) continue;
    m.points.forEach(([dx, dz], i) => {
      const x = c.x + dx, z = c.z + dz, top = surfaceAt(x, z);
      // The head faces the middle of the points (the pitch).
      const mx = c.x + m.points.reduce((s, p) => s + p[0], 0) / m.points.length, mz = c.z + m.points.reduce((s, p) => s + p[1], 0) / m.points.length;
      out.push({id: m.id + "#" + i, x, y: top + m.headSize[1] / 2, z, facing: Math.atan2(mx - x, mz - z) + Math.PI / 2, pitch: 0, size: m.headSize, color: m.color});
    });
  }
  return out;
}

/** Appends to `out` the pieces within `radius` metres of `near` on the ground (a bounded scan of a few hundred pieces). */
export function islesSuiteSetNearV1<T>(pieces: readonly IslesSuiteSetPieceV1[], near: {x: number; z: number}, radius: number, out: T[],
  make: (piece: IslesSuiteSetPieceV1) => T): void {
  const r2 = radius * radius;
  for (const p of pieces) { const dx = p.x - near.x, dz = p.z - near.z; if (dx * dx + dz * dz <= r2) out.push(make(p)); }
}
