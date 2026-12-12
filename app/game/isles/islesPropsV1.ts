/** The Isles V1 · small props of the archipelago: parked cars, lamp posts, barrels, tents, boats, hay bales…
 * A prop is decoration on open ground: it never blocks a tile, so paths, people and animals ignore it.
 * Which prop stands on a tile is a pure function of the tile, its island, its zone and the road beside it
 * (docs/campagne/ISLES_MONDE_VIVANT_20261128.md, section 9; data in app/game/data/islesLivingWorldV1.json, key `props`). */

/** Every prop the scene can draw. The order is the storage index: append only. */
export const ISLES_PROP_KINDS_V1 = ["car", "wreck-car", "barrel", "lamp", "bench", "sign", "tent", "boat", "logs", "hay", "fence", "rock-pile",
  "termite", "grave", "bin", "container", "pallet", "trap", "umbrella", "post",
  // Street furniture and vehicles of the towns.
  "traffic-light", "hydrant", "street-tree", "bus-stop", "mailbox", "bike", "planter", "dumpster", "cone", "barrier", "kiosk", "fountain", "statue",
  "van", "truck", "bus", "motorbike", "taxi",
  // Places: school, sport, farm, coast, camp, industry, antiquity, cold.
  "school-bus", "flagpole", "playground", "goal", "picnic-table", "tractor", "scarecrow", "trough", "well", "cart", "beehive",
  "buoy", "net-rack", "canoe", "deckchair", "campfire", "crate-stack", "stump", "fallen-log", "boulder", "bones",
  "antenna", "generator", "sandbags", "tank", "solar-panel", "tire-stack", "amphora", "column", "trellis", "market-stall", "drying-rack", "snowmobile",
  "forklift", "cable-reel", "pipe-stack", "flower-bed", "hedge", "bollard"] as const;
export type IslesPropKindV1 = typeof ISLES_PROP_KINDS_V1[number];

/** Props of one island: those of its zones, those of its wild land, and those along its roads. */
export interface IslesPropSetV1 {
  zone: IslesPropKindV1[]; wild?: IslesPropKindV1[]; wildDensity?: number; road?: IslesPropKindV1[];
  /** The island keeps to its own lists: no props of the kinds of place, no traffic lights (an abandoned island). */
  ownOnly?: boolean;
}

/** Props of one kind of place (a school, a harbour, a farm…), whatever the island: on its open ground (`zone`), along its
 * roads and on its streets (`road`), and on its pavements (`walk`). A list left out falls back on the island. */
export interface IslesPlacePropSetV1 { zone?: IslesPropKindV1[]; road?: IslesPropKindV1[]; walk?: IslesPropKindV1[] }

/** Paint of a street tile of a town grid: the pavement along the buildings, a pedestrian crossing, the corner of a junction. */
export type IslesPaveV1 = "walk" | "crossing" | "corner";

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
  /** Props by kind of place; they are drawn `placeShare` of the time, the island set the rest of the time. */
  stamps?: Record<string, IslesPlacePropSetV1>;
  placeShare?: number;
  /** Pavements: share of their tiles that carry street furniture, the furniture of a place without a `walk` list, and the
   * kinds of place whose junctions have traffic lights (a lamp post stands at the others). */
  walk?: {density: number; props: IslesPropKindV1[]; signalStamps: string[]};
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
  /** What the street tile is in its grid, when it is not the carriageway. */
  pave?: IslesPaveV1;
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

/** Every prop a tile of this island and this kind of place may carry (tests and tools). */
export function islesPropsAllowedV1(rules: IslesPropRulesV1, islandId: string, stamp: string | null): Set<IslesPropKindV1> {
  const set = rules.islands[islandId], place = stamp && !set?.ownOnly ? rules.stamps?.[stamp] : undefined;
  return new Set<IslesPropKindV1>([...(set?.zone ?? []), ...(set?.road ?? []), ...(set?.wild ?? []), ...(place?.zone ?? []), ...(place?.road ?? []),
    ...(place?.walk ?? []), ...(stamp && !set?.ownOnly ? [...(rules.walk?.props ?? []), "traffic-light" as const] : []), "lamp"]);
}

/** Props set at a steady step, not drawn: they keep their place whatever stands beside them. */
const FIXED_PROPS: ReadonlySet<IslesPropKindV1> = new Set<IslesPropKindV1>(["lamp", "traffic-light"]);
/** Props longer than two tiles: they need two clear tiles around them, the others one. */
const LONG_PROPS: ReadonlySet<IslesPropKindV1> = new Set<IslesPropKindV1>(["bus", "school-bus", "truck", "container", "boat", "pipe-stack", "canoe", "fallen-log"]);

/** Share of the tiles able to hold a long prop that do hold one when the draw gives it: the neighbours of such a tile stay empty. */
const LONG_SLOT_SHARE = 0.5;
/** No tile within `reach` has a lower draw than this one. */
function lowestAroundV1(tx: number, tz: number, seed: number, reach: number): boolean {
  const own = hash(tx, tz, seed + 811);
  for (let dz = -reach; dz <= reach; dz++) for (let dx = -reach; dx <= reach; dx++) if ((dx || dz) && hash(tx + dx, tz + dz, seed + 811) < own) return false;
  return true;
}
/** A tile where a long prop may stand: the lowest draw two tiles around, one time in two. */
const longSlotV1 = (tx: number, tz: number, seed: number): boolean => hash(tx, tz, seed + 977) < LONG_SLOT_SHARE && lowestAroundV1(tx, tz, seed, 2);

/** Prop standing on a tile of open ground, or null. Never on a road itself, so that roads stay clear; in a town grid the
 * carriageway takes parked vehicles only, the pavement its furniture, and the corners of the junctions their signals.
 * Drawn props keep their distance (a bus is 10 m long, a tile 2 m): never two on neighbouring tiles, and nothing within
 * two tiles of a long one. A long prop stands only on a long slot, and a small one gives way to any slot two tiles away. */
export function islesPropAtV1(rules: IslesPropRulesV1, ctx: IslesPropContextV1): IslesPropKindV1 | null {
  const prop = propDrawV1(rules, ctx);
  if (!prop || FIXED_PROPS.has(prop)) return prop;
  const {tx, tz, seed} = ctx;
  if (LONG_PROPS.has(prop)) return longSlotV1(tx, tz, seed) ? prop : null;
  if (!lowestAroundV1(tx, tz, seed, 1)) return null;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === 2 && longSlotV1(tx + dx, tz + dz, seed)) return null;
  return prop;
}

function propDrawV1(rules: IslesPropRulesV1, ctx: IslesPropContextV1): IslesPropKindV1 | null {
  const set = rules.islands[ctx.islandId];
  if (!set || ctx.roadEdge <= 0) return null;
  const {tx, tz, seed} = ctx, r = hash(tx, tz, seed + 811), choice = hash(tz, tx, seed + 823);
  const place = ctx.stamp && !set.ownOnly ? rules.stamps?.[ctx.stamp] : undefined, share = rules.placeShare ?? 0.75;
  /** The list of the place most of the time, the list of the island otherwise: a school of Hollowpine is a school first. */
  const from = (own: IslesPropKindV1[] | undefined, island: IslesPropKindV1[] | undefined) =>
    own?.length && (!island?.length || hash(tx + 17, tz - 5, seed + 829) < share) ? own : island ?? [];
  const lit = !!ctx.stamp && rules.litStamps.includes(ctx.stamp);
  if (ctx.street) {
    if (!ctx.stamp) return null;
    // A crossing is paint: nothing stands on it.
    if (ctx.pave === "crossing") return null;
    if (ctx.pave === "corner") return !set.ownOnly && rules.walk?.signalStamps.includes(ctx.stamp) ? "traffic-light" : lit ? "lamp" : null;
    if (ctx.pave === "walk" && rules.walk) {
      if (lit && (tx + tz) % rules.lampEvery === 0) return "lamp";
      const list = set.ownOnly ? set.road ?? [] : place?.walk?.length ? place.walk : rules.walk.props;
      return list.length && r < rules.walk.density ? pick(list, choice) : null;
    }
    const road = from(place?.road, set.road);
    if (!road.length) return null;
    if (!rules.walk && lit && (tx + tz) % rules.lampEvery === 0 && (tx * 3 + tz) % 5 === 0) return "lamp";
    return r < (rules.roadDensity[ctx.stamp] ?? rules.roadDensity.default ?? 0) * STREET_SHARE ? pick(road, choice) : null;
  }
  if (ctx.stamp) {
    // Along the roads of a settlement: lamp posts at a steady step on lit streets, then parked cars and street furniture.
    if (ctx.roadEdge <= 1.5) {
      if (lit && (tx + tz) % rules.lampEvery === 0) return "lamp";
      if (r < (rules.roadDensity[ctx.stamp] ?? rules.roadDensity.default ?? 0)) return pick(from(place?.road, set.road ?? set.zone), choice);
      return null;
    }
    return r < (rules.zoneDensity[ctx.stamp] ?? rules.zoneDensity.default ?? 0) ? pick(from(place?.zone, set.zone), choice) : null;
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
