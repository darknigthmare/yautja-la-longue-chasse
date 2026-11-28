/** The Isles V1 · small props of the archipelago: parked cars, lamp posts, barrels, tents, boats, hay bales…
 * A prop is decoration on open ground: it never blocks a tile, so paths, people and animals ignore it.
 * Which prop stands on a tile is a pure function of the tile, its island, its zone and the road beside it
 * (docs/campagne/ISLES_MONDE_VIVANT_20261128.md, section 9; data in app/game/data/islesLivingWorldV1.json, key `props`). */

/** Every prop the scene can draw. The order is the storage index: append only. */
export const ISLES_PROP_KINDS_V1 = ["car", "wreck-car", "barrel", "lamp", "bench", "sign", "tent", "boat", "logs", "hay", "fence", "rock-pile",
  "termite", "grave", "bin", "container", "pallet", "trap", "umbrella", "post"] as const;
export type IslesPropKindV1 = typeof ISLES_PROP_KINDS_V1[number];

/** Props of one island: those of its zones, those of its wild land, and those along its roads. */
export interface IslesPropSetV1 { zone: IslesPropKindV1[]; wild?: IslesPropKindV1[]; wildDensity?: number; road?: IslesPropKindV1[] }

/** The `props` section of the living-world data. */
export interface IslesPropRulesV1 {
  /** Share of the open tiles of a zone that carry a prop, by kind of zone (`default` for the others). */
  zoneDensity: Record<string, number>;
  /** Share of the tiles along a road that carry a roadside prop, by kind of zone (`default` for the others). */
  roadDensity: Record<string, number>;
  /** A lamp post every `lampEvery` tiles along the roads of lit zones. */
  lampEvery: number;
  litStamps: string[];
  islands: Record<string, IslesPropSetV1>;
}

/** What the generator knows about a tile when it asks for its prop. */
export interface IslesPropContextV1 {
  tx: number; tz: number; seed: number;
  /** Island (or islet) of the tile. */
  islandId: string;
  /** Kind of zone the tile belongs to, or null in the wild. */
  stamp: string | null;
  /** Distance in tiles from the edge of the nearest road: 0 or less on the road, 1 to 2 on its shoulder. */
  roadEdge: number;
  /** The tile is a street of a town grid: only street furniture stands there. */
  street?: boolean;
}

/** Tiles of open ground that may carry a prop. */
export const ISLES_PROP_GROUND_V1 = new Set<string>(["grass", "sand", "mud", "savanna", "snow", "jungle", "road", "rock"]);

function hash(x: number, z: number, seed: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(seed | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Share of the roadside density used on the streets of a grid, which are many more tiles than the shoulders of the roads. */
const STREET_SHARE = 0.15;
const pick = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/** Prop standing on a tile of open ground, or null. Never on a road itself, so that roads stay clear. */
export function islesPropAtV1(rules: IslesPropRulesV1, ctx: IslesPropContextV1): IslesPropKindV1 | null {
  const set = rules.islands[ctx.islandId];
  if (!set || ctx.roadEdge <= 0) return null;
  const {tx, tz, seed} = ctx, r = hash(tx, tz, seed + 811), choice = hash(tz, tx, seed + 823);
  if (ctx.street) {
    if (!ctx.stamp || !set.road?.length) return null;
    if (rules.litStamps.includes(ctx.stamp) && (tx + tz) % rules.lampEvery === 0 && (tx * 3 + tz) % 5 === 0) return "lamp";
    return r < (rules.roadDensity[ctx.stamp] ?? rules.roadDensity.default ?? 0) * STREET_SHARE ? pick(set.road, choice) : null;
  }
  if (ctx.stamp) {
    // Along the roads of a settlement: lamp posts at a steady step on lit streets, then parked cars and street furniture.
    if (ctx.roadEdge <= 1.5) {
      if (rules.litStamps.includes(ctx.stamp) && (tx + tz) % rules.lampEvery === 0) return "lamp";
      if (r < (rules.roadDensity[ctx.stamp] ?? rules.roadDensity.default ?? 0)) return pick(set.road ?? set.zone, choice);
      return null;
    }
    return r < (rules.zoneDensity[ctx.stamp] ?? rules.zoneDensity.default ?? 0) ? pick(set.zone, choice) : null;
  }
  // The wild: rare props, along the roads first (wrecks, signs), then scattered.
  const wild = set.wild ?? [], density = set.wildDensity ?? 0;
  if (!wild.length || !density) return null;
  return r < density * (ctx.roadEdge <= 3 ? 6 : 1) ? pick(wild, choice) : null;
}

/** Storage index of a prop (0 for none), for the zone cache of the streamed world. */
export function islesPropIndexV1(prop: IslesPropKindV1 | null): number {
  return prop ? ISLES_PROP_KINDS_V1.indexOf(prop) + 1 : 0;
}
