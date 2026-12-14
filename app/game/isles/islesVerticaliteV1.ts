/**
 * The Isles V1 · useful verticality (story ISLES-VERTICALITE, 14 December 2026). Data: app/game/data/islesVerticaliteV1.json.
 *
 * Low roofs (up to `climbMaxHeight` above the hunter), trees and relief terraces were already columns the hunter climbs.
 * This module adds what a stalking hunter lacked:
 * - perches standing in the places where they really stand (a water tower at a farm or a town, a tower crane on a works or
 *   a quay, a hunting stand at a lodge, a billboard by a mall), never in a place of children. A perch is a set of `crate`
 *   columns (solid, climbable, drawn by their prop instead of a crate) at a real height: movement, collision and lines of
 *   sight read it like any other column;
 * - holds: a lattice structure (`treillis`) is climbed to its top from the ground, beyond the usual climb;
 * - the look upwards: somebody who suspects nothing seldom looks up, so a perched hunter is seen from less far.
 * Pure and deterministic.
 */
import type {IslesTileKindV1} from "./islesMapV1";

/** A part of a drawn prop, as the scene reads it. */
export interface IslesVerticalitePartV1 { shape: "box" | "cylinder" | "cone" | "rock"; size: [number, number, number]; colors: string[]; at?: [number, number, number] }
/** One kind of perch. */
export interface IslesVerticaliteStructureV1 {
  label: string;
  /** Prop drawn on the anchor tile (the middle of the footprint). */
  prop: string;
  /** Footprint: a square of `2 r + 1` tiles around the anchor. */
  rayonTuiles: number;
  /** Height of the top the hunter stands on, above its ground (metres). */
  hauteur: number;
  /** Real bounds of the height and where they come from. */
  reel: {min: number; max: number; why: string};
  /** Kinds of place where it stands. */
  stamps: string[];
  /** One perch at most per cell of this many tiles, in `part` of the cells. */
  celluleTuiles: number; part: number;
  /** Grounds it may stand on (a yard of `road`, never a carriageway). */
  sols: string[];
  /** A lattice gives holds all the way up: climbed from the ground to the top whatever the usual climb. */
  treillis: boolean;
  /** What the drawing raises above the top where the hunter stands, when more than a rail or a cab (a billboard's panel). */
  dessinAuDessus?: {metres: number; why: string};
  parts: IslesVerticalitePartV1[];
}
/** The data file. */
export interface IslesVerticaliteV1 {
  version: number; tileMeters: number;
  /** Prop of the other tiles of a footprint: draws nothing, so no crate is drawn there. */
  marqueur: string;
  structures: Record<string, IslesVerticaliteStructureV1>;
  interdits: {stamps: string[]; why: string};
  perche: {minAuDessusMetres: number; rayonTuiles: number};
  regardHaut: IslesVerticaliteRegardV1;
}
/** How people look upwards (see `islesVerticaliteRegardFactorV1`). */
export interface IslesVerticaliteRegardV1 { minEcartMetres: number; minAngleDeg: number; calme: number; alerte: number }

/** A tile as the generator knows it before any perch. `free`: open flat ground, no carriageway, no pavement, nothing built. */
export interface IslesVerticaliteGroundV1 { kind: IslesTileKindV1; height: number; base: number; ground: IslesTileKindV1; free: boolean }
/** A tile of a perch. */
export interface IslesVerticaliteTileV1 { kind: IslesTileKindV1; height: number; base: number; ground: IslesTileKindV1; prop: string; perch: string }

/** The living world with the perches laid over it (a copy): the archipelago generator reads `verticalite`. */
export function islesVerticaliteLivingV1<T>(living: T, data: IslesVerticaliteV1): T {
  return {...living, verticalite: data} as T;
}

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul((seed + 15013) | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The anchor tile of the perch of kind `index` drawn in the cell that holds (`tx`, `tz`), or null when the cell has none. */
export function islesVerticaliteAnchorV1(spec: IslesVerticaliteStructureV1, index: number, tx: number, tz: number, seed: number): [number, number] | null {
  const c = spec.celluleTuiles, cx = Math.floor(tx / c), cz = Math.floor(tz / c), s = seed + (index + 1) * 977;
  if (hash(cx, cz, s) >= spec.part) return null;
  // The anchor stays inside the middle window of its cell: two perches never touch across a cell border.
  const m = spec.rayonTuiles + 2, span = Math.max(1, c - 2 * m);
  return [cx * c + m + Math.floor(hash(cz, cx, s + 1) * span), cz * c + m + Math.floor(hash(cx + 7, cz - 3, s + 2) * span)];
}

/**
 * The perch tile at (`tx`, `tz`), or null. `stampAt` names the kind of place of a tile (null in the wild) and `groundAt`
 * gives a tile as generated without perches; both are asked only for the tiles of a candidate footprint and its ring.
 * A perch stands only where its whole footprint and the ring around it are free flat ground of the same level, in a kind
 * of place it belongs to (never a forbidden one), so it always has a way up and a way down.
 */
export function islesVerticaliteTileV1(data: IslesVerticaliteV1 | undefined, tx: number, tz: number, seed: number,
  stampAt: (tx: number, tz: number) => string | null, groundAt: (tx: number, tz: number) => IslesVerticaliteGroundV1): IslesVerticaliteTileV1 | null {
  if (!data) return null;
  const banned = new Set(data.interdits.stamps);
  let index = -1;
  for (const [id, spec] of Object.entries(data.structures)) {
    index++;
    const anchor = islesVerticaliteAnchorV1(spec, index, tx, tz, seed);
    if (!anchor) continue;
    const [ax, az] = anchor, r = spec.rayonTuiles;
    if (Math.abs(tx - ax) > r || Math.abs(tz - az) > r) continue;
    const stamp = stampAt(ax, az);
    if (!stamp || banned.has(stamp) || !spec.stamps.includes(stamp)) continue;
    const centre = groundAt(ax, az);
    let ok = true;
    for (let dz = -r - 1; dz <= r + 1 && ok; dz++) for (let dx = -r - 1; dx <= r + 1 && ok; dx++) {
      const g = dx === 0 && dz === 0 ? centre : groundAt(ax + dx, az + dz), inside = Math.abs(dx) <= r && Math.abs(dz) <= r;
      if (!g.free || Math.abs(g.base - centre.base) > 0.01 || (inside && !spec.sols.includes(g.kind)) || stampAt(ax + dx, az + dz) !== stamp) ok = false;
    }
    if (!ok) continue;
    return {kind: "crate", height: centre.base + spec.hauteur, base: centre.base, ground: centre.ground,
      prop: tx === ax && tz === az ? spec.prop : data.marqueur, perch: id};
  }
  return null;
}

/** The drawn shape of every perch prop, and the marker that draws nothing (merged into the scene's prop shapes). */
export function islesVerticalitePropShapesV1(data: IslesVerticaliteV1): Record<string, {parts: IslesVerticalitePartV1[]}> {
  const shapes: Record<string, {parts: IslesVerticalitePartV1[]}> = {[data.marqueur]: {parts: []}};
  for (const spec of Object.values(data.structures)) shapes[spec.prop] = {parts: spec.parts};
  return shapes;
}

/** Reads the prop of a tile (a streamed world answers it; a stored map has none). */
export type IslesVerticalitePropAtV1 = (tx: number, tz: number) => string | undefined;

/** The perch whose footprint (or the ring around it) holds the point, with the top of its anchor, or null. */
export function islesVerticaliteNearV1(data: IslesVerticaliteV1, propAt: IslesVerticalitePropAtV1, heightAt: (tx: number, tz: number) => number,
  x: number, z: number): {id: string; spec: IslesVerticaliteStructureV1; top: number} | null {
  const t = data.tileMeters, cx = Math.floor(x / t), cz = Math.floor(z / t);
  const reach = Math.max(0, ...Object.values(data.structures).map(spec => spec.rayonTuiles)) + 1;
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) {
    const prop = propAt(cx + dx, cz + dz);
    if (!prop || prop === data.marqueur) continue;
    for (const [id, spec] of Object.entries(data.structures)) {
      if (spec.prop === prop && Math.abs(dx) <= spec.rayonTuiles + 1 && Math.abs(dz) <= spec.rayonTuiles + 1) return {id, spec, top: heightAt(cx + dx, cz + dz)};
    }
  }
  return null;
}

/**
 * The climb the hunter has here (metres above his feet): `base`, or, at the foot of a lattice perch, enough to reach its top.
 * The hook of movement: `climbMaxHeight` of the step is this value.
 */
export function islesVerticaliteClimbMaxV1(data: IslesVerticaliteV1, propAt: IslesVerticalitePropAtV1 | null, heightAt: (tx: number, tz: number) => number,
  actor: {x: number; y: number; z: number}, base: number): number {
  if (!propAt) return base;
  const near = islesVerticaliteNearV1(data, propAt, heightAt, actor.x, actor.z);
  return near && near.spec.treillis ? Math.max(base, near.top - actor.y + 0.5) : base;
}

/** Whether the hunter is perched (feet `minAuDessusMetres` above the lowest ground within `rayonTuiles`), and how high. */
export function islesVerticalitePercheV1(data: IslesVerticaliteV1, heightAt: (tx: number, tz: number) => number, actor: {x: number; y: number; z: number; grounded: boolean}):
  {perche: boolean; hauteur: number} {
  const t = data.tileMeters, cx = Math.floor(actor.x / t), cz = Math.floor(actor.z / t), r = data.perche.rayonTuiles;
  let low = Infinity;
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) low = Math.min(low, heightAt(cx + dx, cz + dz));
  const hauteur = Math.max(0, actor.y - Math.max(0, low));
  return {perche: actor.grounded && hauteur >= data.perche.minAuDessusMetres, hauteur};
}

/**
 * Factor on the distance a person sees the hunter from: 1, or less when the hunter stands `minEcartMetres` above the
 * person's eyes and at least `minAngleDeg` above their horizon (`calme` for somebody who suspects nothing, `alerte` for
 * somebody wary: on alert, fleeing or fighting).
 */
export function islesVerticaliteRegardFactorV1(rule: IslesVerticaliteRegardV1 | undefined, eyeY: number, targetY: number, distance: number, wary: boolean): number {
  if (!rule) return 1;
  const rise = targetY - eyeY;
  if (rise < rule.minEcartMetres) return 1;
  const angle = Math.atan2(rise, Math.max(0.01, distance)) * 180 / Math.PI;
  return angle >= rule.minAngleDeg ? (wary ? rule.alerte : rule.calme) : 1;
}
