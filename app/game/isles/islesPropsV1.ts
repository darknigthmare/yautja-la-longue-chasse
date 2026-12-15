/** The Isles V1 · small props of the archipelago: parked cars, lamp posts, barrels, tents, boats, hay bales…
 * A prop is decoration on open ground: it never blocks a tile, so paths, people and animals ignore it.
 * Which prop stands on a tile is a pure function of the tile, its island, its zone and the road beside it
 * (docs/campagne/ISLES_MONDE_VIVANT_20261128.md, section 9; data in app/game/data/islesLivingWorldV1.json, key `props`). */

/** Every prop the scene can draw. The order is the storage index: append only. */
/** Rows of a car park (mark 5, ISLES-VIE-B): the bays span from the middle of row 0 to the middle of row 2, where the cars
 * stand on row 1; the last row is the aisle. Shared by the generator (where cars park) and the scene (the painted bays). */
export const ISLES_CAR_PARK_ROWS_V1 = 4;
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

/** Street and place furniture of ISLES-LIEUX-MOBILIER (islesLieuxMobilierV1.json): stored after the furniture of the
 * insides, so that the indexes of the older props do not move. */
export const ISLES_LIEUX_PROP_KINDS_V1 = ["manhole", "bike-rack", "recycling-bin", "metro-entrance", "lifeguard-tower", "ev-charger"] as const;

/** Perches of ISLES-VERTICALITE (islesVerticaliteV1.json): drawn on the anchor of a perch, never drawn by lot; `perch-part`
 * marks the other tiles of a footprint and draws nothing. Stored last, so no older index moves. */
export const ISLES_VERTICALITE_PROP_KINDS_V1 = ["water-tower", "tower-crane", "hunting-stand", "billboard", "perch-part",
  // ISLES-LOT-B: relay masts, wind turbines, pylons of power lines (with and without their cable), stored after the others.
  "relay-mast", "wind-turbine", "power-pylon", "power-pylon-end"] as const;

/** Furniture of the insides of buildings (islesBuiltInteriorsV1.json `p`, ISLES-VIE-B): drawn by the scene, never drawn
 * by lot outdoors, so outside the rulebook of the streets. */
export const ISLES_INTERIOR_PROP_KINDS_V1 = ["school-desk", "blackboard", "locker", "bed", "sofa", "dining-table", "kitchen-counter", "bathtub", "reception-desk", "office-desk",
  "cell-bars", "cell-bunk", "hospital-bed", "curtain", "trolley", "indoor-stall", "station-bench", "ticket-counter", "departure-board",
  "platform-edge", "fire-truck", "machine", "conveyor", "shelf", "checkout", "filing-cabinet", "wardrobe", "locker-bench"] as const;

/** Every prop a tile may carry, in the order of their storage index (world props first, then the furniture of the insides). */
export const ISLES_STORED_PROP_KINDS_V1: readonly string[] = [...ISLES_PROP_KINDS_V1, ...ISLES_INTERIOR_PROP_KINDS_V1, ...ISLES_LIEUX_PROP_KINDS_V1,
  ...ISLES_VERTICALITE_PROP_KINDS_V1];
export type IslesPropKindV1 = typeof ISLES_PROP_KINDS_V1[number] | typeof ISLES_LIEUX_PROP_KINDS_V1[number] | typeof ISLES_VERTICALITE_PROP_KINDS_V1[number];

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
/** Where a carriageway tile lies in its street: against a kerb, inside a junction, or in a middle lane. */
export type IslesLaneSpotV1 = "kerb" | "junction" | "mid";
/** How props are turned, from what stands around them (`islesPropFacingV1`). A prop in no list keeps its own turn. */
export interface IslesPropFacingRulesV1 {
  /** Tiles searched for a carriageway on each side, and for water. */
  roadReach: number; waterReach: number;
  /** Parallel to the carriageway, parked in the direction of the traffic of their side (vehicles), or simply along it (fences). */
  along: IslesPropKindV1[];
  /** Front turned to the carriageway: a bus shelter opens on the road, a bench looks at it, a lamp post leans over it. */
  toRoad: IslesPropKindV1[];
  /** Turned to the drivers who come up the near lane: traffic lights and road signs. */
  oncoming: IslesPropKindV1[];
  /** Front turned to the nearest water: deckchairs, boats hauled on the shore. */
  toWater: IslesPropKindV1[];
  /** All turned the same way, in degrees: graves in their rows, solar panels to the sun. */
  fixed: Record<string, number>;
}

/** The `props` section of the living-world data. */
export interface IslesPropRulesV1 {
  /** Least distance between two props of a kind, in tiles (from islesBuiltRulebookV1: a hydrant every 60 m, a bus
   * shelter every 150 m…): such a prop stands only in the middle window of its cells, so two never come closer. */
  spacingTiles?: Record<string, number>;
  /** Zones where a fence has a reason to stand (a garden, a field, a works, a car park, a fenced site): elsewhere,
   * and on any pavement, the fence drawn is left out (ISLES-VIE-B: fences strewn along the façades of Grayhaven). */
  fenceStamps?: string[];
  /** Places whose open paved yard is a marked car park (ISLES-VIE-B): bays painted, vehicles parked in it. */
  carParkStamps?: string[];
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
  /** Places closed to traffic (a park, a churchyard, an ancient theatre): their own lists only, never the cars of the island. */
  closedPlaces?: string[];
  /** Pavements: share of their tiles that carry street furniture, the furniture of a place without a `walk` list, and the
   * kinds of place whose junctions have traffic lights (a lamp post stands at the others). */
  walk?: {density: number; props: IslesPropKindV1[]; signalStamps: string[]; kerbOnly?: IslesPropKindV1[]};
  facing?: IslesPropFacingRulesV1;
  /** Furniture of the wild band around a zone (islesLieuxMobilierV1.ts, `islesLieuxLisierePropV1`). */
  fringe?: {bandTiles: number; density: number; byStamp: Record<string, IslesPropKindV1[]>; fallback: IslesPropKindV1[]};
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
  /** Place of a carriageway tile in its street, when the grid knows it: vehicles park against the kerbs only. */
  spot?: IslesLaneSpotV1;
  /** The pavement tile runs along the kerb: lamp posts, bus shelters, hydrants and street trees stand there, not against the walls. */
  kerbside?: boolean;
  /** Along a road of the network: distance from its start in tiles, and the side of the tile (-1 or 1). */
  roadAlong?: number; roadSide?: number;
  /** Pavement along a kerb of a town grid: tiles from the corner of the block, and 1 or -1 for the kerb whose lamp posts
   * are moved by half a step (an avenue staggers its two lines, a street sets them face to face). */
  kerbAlong?: number; kerbSide?: number;
  /** Kind of the tile: a car is parked on a road or a car park, never on sand, grass or mud (ISLES-VIE-B: Calder Beach). */
  ground?: string;
}

/** A prop that keeps `least` tiles from any other of its kind stands only in the middle window of cells of 1.5 × `least`
 * tiles: two windows of neighbouring cells are `least` tiles apart at the closest. */
function spacedV1(least: number | undefined, tx: number, tz: number): boolean {
  if (!least || least < 2) return true;
  const cell = Math.ceil(least * 1.5), from = Math.floor((cell - (cell - least)) / 2), to = from + (cell - least);
  const lx = ((tx % cell) + cell) % cell, lz = ((tz % cell) + cell) % cell;
  return lx >= from && lx < to && lz >= from && lz < to;
}

/** What may stand on a carriageway: vehicles, parked or abandoned, and the cones and barriers of works. */
const ON_CARRIAGEWAY: ReadonlySet<string> = new Set(["car", "wreck-car", "van", "truck", "bus", "school-bus", "taxi", "motorbike", "tractor", "cart", "forklift", "snowmobile", "cone", "barrier"]);

/** First lamp post of a kerb, in tiles from the corner of its block (out of the turn of the junction). */
const LAMP_FROM_CORNER = 4;
/** A lamp post on this tile of a kerb line: every `step` tiles from its first one. */
const laneLampV1 = (along: number, step: number): boolean => along >= 0 && along % step === 0;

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
/** Window of a lamp post along and across its road, in tiles: under 1/√2, so that it never holds two tiles. */
const LAMP_WINDOW = 0.7;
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
/** Vehicles that only stand on a paved tile (a road, a car park, a yard). */
const PAVED_ONLY = new Set<string>(["car", "taxi", "van", "truck", "bus", "school-bus", "motorbike"]);

export function islesPropAtV1(rules: IslesPropRulesV1, ctx: IslesPropContextV1): IslesPropKindV1 | null {
  const prop = propDrawV1(rules, ctx);
  if (prop && PAVED_ONLY.has(prop) && ctx.ground !== undefined && ctx.ground !== "road") return null;
  if (prop === "fence" && rules.fenceStamps && ctx.stamp !== null && (ctx.street || !rules.fenceStamps.includes(ctx.stamp))) return null;
  if (prop && !spacedV1(rules.spacingTiles?.[prop], ctx.tx, ctx.tz)) return null;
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
  const place = ctx.stamp && !set.ownOnly ? rules.stamps?.[ctx.stamp] : undefined, share = ctx.stamp && rules.closedPlaces?.includes(ctx.stamp) ? 1 : rules.placeShare ?? 0.75;
  /** The list of the place most of the time, the list of the island otherwise: a school of Hollowpine is a school first. */
  const from = (own: IslesPropKindV1[] | undefined, island: IslesPropKindV1[] | undefined) =>
    own?.length && (!island?.length || hash(tx + 17, tz - 5, seed + 829) < share) ? own : island ?? [];
  const lit = !!ctx.stamp && rules.litStamps.includes(ctx.stamp);
  if (ctx.street) {
    if (!ctx.stamp) return null;
    // A crossing is paint: nothing stands on it.
    if (ctx.pave === "crossing") return null;
    // A corner keeps its traffic light where there are lights, and nothing else: no lamp post in the turn of a junction.
    if (ctx.pave === "corner") return !set.ownOnly && rules.walk?.signalStamps.includes(ctx.stamp) ? "traffic-light" : null;
    if (ctx.pave === "walk" && rules.walk) {
      // Lamp posts in one line along the kerb, at a steady step.
      // Lamp posts in one line along the kerb, at a steady step from the corner of the block (ISLES-VIE-B: the step used to
      // follow the diagonals of the map, so it changed from one kerb to the other).
      if (lit && ctx.kerbside !== false && (ctx.kerbAlong === undefined ? (tx + tz) % rules.lampEvery === 0
        : laneLampV1(ctx.kerbAlong - LAMP_FROM_CORNER - (ctx.kerbSide === -1 ? Math.floor(rules.lampEvery / 2) : 0), rules.lampEvery))) return "lamp";
      // A pavement carries no vehicle, even on an island whose own list is that of its roads (ISLES-VIE-B: wrecks on the pavements).
      const list = (set.ownOnly ? set.road ?? [] : place?.walk?.length ? place.walk : rules.walk.props).filter(kind => !ON_CARRIAGEWAY.has(kind));
      if (!list.length || r >= rules.walk.density) return null;
      const chosen = pick(list, choice);
      // What serves the road stands at the kerb; a pavement tile against the wall keeps benches and planters.
      return ctx.kerbside === false && rules.walk.kerbOnly?.includes(chosen) ? null : chosen;
    }
    // Vehicles park against the kerb, never inside a junction or in a middle lane.
    // And never where a road of the network crosses the grid: its traffic keeps its way.
    if ((ctx.spot && ctx.spot !== "kerb") || ctx.roadEdge <= 2) return null;
    const road = from(place?.road, set.road);
    if (!road.length) return null;
    if (!rules.walk && lit && (tx + tz) % rules.lampEvery === 0 && (tx * 3 + tz) % 5 === 0) return "lamp";
    // On the carriageway itself only what drives or marks works: a sign, a bin or a fence of the list stands by the roads, not on them.
    const parked = road.filter(kind => ON_CARRIAGEWAY.has(kind));
    return parked.length && r < (rules.roadDensity[ctx.stamp] ?? rules.roadDensity.default ?? 0) * STREET_SHARE ? pick(parked, choice) : null;
  }
  if (ctx.stamp) {
    // Along the roads of a settlement: lamp posts at a steady step on lit streets, then parked cars and street furniture.
    if (ctx.roadEdge <= 1.5) {
      // Lamp posts: one line on one side of the road, at a steady step, on the first tile off the carriageway.
      if (lit && (ctx.roadAlong === undefined ? (tx + tz) % rules.lampEvery === 0
        : ctx.roadEdge > 0.3 && ctx.roadEdge <= 1 && (ctx.roadSide ?? 1) > 0 && ctx.roadAlong % rules.lampEvery < LAMP_WINDOW)) return "lamp";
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
export function islesPropIndexV1(prop: IslesPropKindV1 | string | null): number {
  return prop ? ISLES_STORED_PROP_KINDS_V1.indexOf(prop) + 1 : 0;
}

/** What the facing rules read of a tile. */
export interface IslesFacingTileV1 { kind: string; mark?: number }
/** Turn in radians that brings the front of a prop (drawn towards +z) to face the direction (dx, dz). */
const frontTo = (dx: number, dz: number): number => Math.atan2(dx, dz);
/** Turn in radians that brings the right-hand side of a prop to the direction (dx, dz). With y up and the front
 * (sin, cos), the right-hand side is (-cos, sin) (ISLES-VIE-B: checked on screen, it was the left before). */
const rightTo = (dx: number, dz: number): number => Math.atan2(dz, -dx);
const SIDES: readonly [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** What counts as a wall for the props that line up on buildings, and how far they look for one. */
const WALL_KINDS: ReadonlySet<string> = new Set(["building", "wall", "roof"]);
const WALL_REACH = 2;
const AROUND: readonly [number, number][] = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Turn of a prop on its tile, in radians, from what stands around it. Rules of the street, as in life:
 * a parked vehicle is parallel to the carriageway with the kerb on its right (traffic keeps to the right), a bus shelter,
 * a bench or a lamp post faces the carriageway, a traffic light faces the drivers it stops, a deckchair faces the water.
 * `turn` is the own draw of the tile (0 to 1), used when no rule applies: quarter turns for props that line up (`grid`),
 * any angle for the others. A carriageway is a road tile marked 2, 3 or 4 (islesArchipelagoGenV1.ts). */
export function islesPropFacingV1(rules: IslesPropFacingRulesV1 | undefined, sample: (tx: number, tz: number) => IslesFacingTileV1,
  tx: number, tz: number, prop: IslesPropKindV1, turn: number, grid: boolean): number {
  const own = grid ? Math.floor(turn * 4) % 4 * Math.PI / 2 : turn * Math.PI * 2;
  if (!rules) return own;
  if (rules.fixed[prop] !== undefined) return rules.fixed[prop] * Math.PI / 180;
  const lane = (x: number, z: number): boolean => { const t = sample(x, z); const mark = t.mark ?? 0; return t.kind === "road" && mark >= 2 && mark <= 4; };
  /** Distance to the first carriageway tile on one side, or 0 when there is none within reach. */
  const reachOf = (dx: number, dz: number): number => { for (let k = 1; k <= rules.roadReach; k++) if (lane(tx + dx * k, tz + dz * k)) return k; return 0; };
  const nearest = (): [number, number] | null => {
    let best: [number, number] | null = null, least = Infinity;
    for (const [dx, dz] of SIDES) { const k = reachOf(dx, dz); if (k && k < least) { least = k; best = [dx, dz]; } }
    return best;
  };
  /** Side of the nearest wall within two tiles, or null: off the streets, things line up on the buildings. */
  const wall = (): [number, number] | null => {
    for (let k = 1; k <= WALL_REACH; k++) for (const [dx, dz] of SIDES) if (WALL_KINDS.has(sample(tx + dx * k, tz + dz * k).kind)) return [dx, dz];
    return null;
  };
  if (rules.toWater.includes(prop)) {
    for (let k = 1; k <= rules.waterReach; k++) for (const [dx, dz] of AROUND) { const kind = sample(tx + dx * k, tz + dz * k).kind; if (kind === "water" || kind === "ford") return frontTo(dx, dz); }
    return own;
  }
  if (rules.along.includes(prop)) {
    if (lane(tx, tz)) {
      // On the carriageway: the kerb is the nearest side that is not carriageway; it goes on the right.
      let kerb: [number, number] | null = null, least = Infinity;
      for (const [dx, dz] of SIDES) { let k = 1; while (k <= rules.roadReach && lane(tx + dx * k, tz + dz * k)) k++; if (k <= rules.roadReach && k < least) { least = k; kerb = [dx, dz]; } }
      return kerb ? rightTo(kerb[0], kerb[1]) : own;
    }
    // Beside the road: parallel to it, the road on the left, as a car pulled over on its own side.
    const side = nearest();
    if (side) return rightTo(-side[0], -side[1]);
    // Off the streets: a skip, a container or a fence runs along the wall it stands against.
    const built = wall();
    return built ? rightTo(built[0], built[1]) : own;
  }
  if (rules.oncoming.includes(prop)) {
    const east = reachOf(1, 0), west = reachOf(-1, 0), south = reachOf(0, 1), north = reachOf(0, -1);
    const jx = east && (!west || east <= west) ? 1 : west ? -1 : 0, jz = south && (!north || south <= north) ? 1 : north ? -1 : 0;
    // At the corner of a junction: the light of the approach whose near right-hand corner this is.
    if (jx && jz) return jx === jz ? frontTo(0, -jz) : frontTo(-jx, 0);
    // Along one street: the drivers of the near lane have this kerb on their right; the panel looks back at them.
    if (jx || jz) return rightTo(-jx, -jz) + Math.PI;
    return own;
  }
  if (rules.toRoad.includes(prop)) {
    const side = nearest();
    if (side) return frontTo(side[0], side[1]);
    // Off the streets: a bench or a stall turns its back to the wall behind it.
    const built = wall();
    return built ? frontTo(-built[0], -built[1]) : own;
  }
  return own;
}
