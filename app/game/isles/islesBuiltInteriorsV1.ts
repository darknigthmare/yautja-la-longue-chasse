/**
 * The Isles V1 · the inside of EVERY building (answer 33 of the "life" work of 13 December 2026: all buildings can be
 * visited). Data: app/game/data/islesBuiltInteriorsV1.json, one type of interior per type of volume of
 * islesBuiltVolumesV1.json.
 *
 * The generator draws, from the building and its seed, a plan made of the painted rectangles of
 * islesUndergroundInteriorsV1.ts (`IslesInteriorOpV1`), so the place it returns is an ordinary place of kind "interior":
 * the existing generator of tiles, the entrances and the way back work as they are. As there, the view has no ceiling:
 * the levels of a building lie side by side, each at its own height, joined by stairs in steps of `stepRise` metres.
 *
 * One level: a stairwell strip on its west and east sides, an open band (corridor, hall, nave, gallery) across it, and
 * bands of rooms on the north and south sides, each room closed by partitions with a door on the open band. On the
 * ground floor the south room in the middle is the lobby, open on the band; the way in is there.
 * Pure and deterministic. Interior tiles are larger than life (`scale`) so that rooms can be walked at 2 m a tile.
 */
import {islesUndergroundInteriorsTileV1, type IslesInteriorOpV1} from "./islesUndergroundInteriorsV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";
import {islesBuiltRandomV1, islesBuiltSeedV1, type IslesBuiltBuildingV1} from "./islesBuiltVolumesV1";

/** Plans of a level: rooms on both sides of the open band, a hall with service rooms at the back, rooms on one side. */
export type IslesBuiltPlanV1 = "corridor" | "hall" | "row";

/** A piece of furniture of a room or of a hall. */
export interface IslesBuiltFurnitureV1 {
  /** "road": a piece one walks through (bars drawn over a floor), the others are solid up to `h`. */
  n: string; k: "crate" | "pillar" | "wall" | "road";
  /** Height above the floor, in metres. */
  h: number;
  at: "centre" | "back" | "front"; every: [number, number];
  /** Hall furniture only: share of the depth of the hall it holds, from the back wall. */
  band?: [number, number];
  /** The piece drawn on its tiles (a shape of islesSceneV1.ts PROP_SHAPES) instead of a plain block (ISLES-VIE-B). */
  p?: string;
  /** Where it looks: toward the back wall, toward the door, or (the default) into the room from its wall; in a hall,
   * a fixed turn in degrees (0: south). */
  face?: "back" | "door" | "in" | number;
  /** First tile kept in the `every` step, from the north-west corner of its rectangle. */
  off?: [number, number];
}

/** One type of interior. */
export interface IslesBuiltInteriorTypeV1 {
  plan: IslesBuiltPlanV1; hall: string; ground: string[]; upper: string[]; basement: string[];
  upperPlan?: IslesBuiltPlanV1; hallName?: string; hallFurniture?: string; lobby?: string; repeat?: string;
  /** Depth of the open band in tiles (corridor and row plans). */
  open?: number;
  roomTiles?: [number, number];
  /** Levels visited above the ground whatever the floors of the volume (a lighthouse, a watchtower). */
  levels?: number;
  /** Least size in tiles of a level, above the common `minTiles` (ISLES-VIE-B: a house of one room and a hall). */
  minTiles?: [number, number];
}

/** The data file. */
export interface IslesBuiltInteriorRulesV1 {
  tileMeters: number; scale: number; minTiles: [number, number]; maxTiles: [number, number];
  levelMeters: number; stepRise: number; stepLimit: number; partitionMeters: number; wallMeters: number;
  stripTiles: number; stairWidthTiles: number; marginTiles: number; maxRowTiles: number;
  roomTiles: [number, number]; roomDepthTiles: number; hallBackTiles: number; corridorTiles: number; lobby: string;
  walkable: string[];
  furniture: Record<string, IslesBuiltFurnitureV1[]>; halls: Record<string, IslesBuiltFurnitureV1[]>;
  types: Record<string, IslesBuiltInteriorTypeV1>;
}

/** A rectangle of tiles, bounds included: [u0, v0, u1, v1]. */
export type IslesBuiltTileRectV1 = [number, number, number, number];

/** A room of the plan. `door` is the tile of its door, null for the open band and the lobby. */
export interface IslesBuiltRoomV1 { name: string; kind: string; level: number; r: IslesBuiltTileRectV1; door: [number, number] | null }
/** A level of the plan: −1 the basement, 0 the ground floor. */
export interface IslesBuiltLevelV1 { level: number; label: string; height: number; r: IslesBuiltTileRectV1; plan: IslesBuiltPlanV1 }
/** A flight of stairs between two levels. */
export interface IslesBuiltStairsV1 { r: IslesBuiltTileRectV1; from: number; to: number; dir: "e" | "s" }

/** The plan of the inside of a building. */
export interface IslesBuiltInteriorV1 {
  type: string; size: [number, number]; spawn: [number, number];
  levels: IslesBuiltLevelV1[]; rooms: IslesBuiltRoomV1[]; stairs: IslesBuiltStairsV1[];
  /** Painted rectangles, ready for `layout.ops` of a place of kind "interior". */
  ops: IslesInteriorOpV1[];
  /** Height of the closing walls, in metres. */
  wall: number;
  /** Upper floors left out because the plan would not fit its slot. */
  capped: number;
}

/** What the caller knows of the place of a building: its id, where it is, its door on the surface. */
export interface IslesBuiltInteriorSiteV1 { id: string; label?: string; island: string; zone: string; offset: [number, number]; entranceLabel?: string }

const clamp = (value: number, least: number, most: number): number => Math.max(least, Math.min(most, value));
const levelLabel = (level: number): string => level < 0 ? "sous-sol" : level === 0 ? "rez-de-chaussée" : level === 1 ? "1er étage" : level + "e étage";

/** Order of a list drawn by the seed (Fisher–Yates). */
function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/** Widths of the rooms of a band of `available` tiles: rooms of about `wanted` tiles, one partition tile between two. */
function roomWidths(available: number, wanted: number): number[] {
  const n = Math.max(1, Math.floor((available + 1) / (wanted + 1))), free = available - (n - 1), base = Math.floor(free / n);
  return Array.from({length: n}, (_, i) => base + (i < free - base * n ? 1 : 0));
}

/** Size in tiles of a level of the inside of a building: its body, larger than life, within the bounds of the data. */
export function islesBuiltInteriorTilesV1(rules: IslesBuiltInteriorRulesV1, building: Pick<IslesBuiltBuildingV1, "width" | "depth"> & {type?: string}): [number, number] {
  // A type may ask for more room than its volume gives (a house holds a living room, a kitchen and a bathroom).
  const least = (building.type && rules.types[building.type]?.minTiles) || rules.minTiles;
  return [clamp(Math.round(building.width / rules.tileMeters * rules.scale), least[0], rules.maxTiles[0]),
    clamp(Math.round(building.depth / rules.tileMeters * rules.scale), least[1], rules.maxTiles[1])];
}

/** The painted rectangle of a piece of furniture: a block of its height, or its drawn piece standing on the floor
 * (`f`) and turned to `y` radians. `toBack` is the turn that looks at the back wall of its room. */
function furnitureOp(item: IslesBuiltFurnitureV1, r: [number, number, number, number], floor: number, toBack: number): IslesInteriorOpV1 {
  const [ou, ov] = item.off ?? [0, 0], rect: [number, number, number, number] = [r[0] + ou, r[1] + ov, r[2], r[3]];
  const op: IslesInteriorOpV1 = {n: item.n, k: item.k, r: rect, h: item.k === "road" ? floor : floor + item.h, every: item.every};
  if (!item.p) return op;
  const face = item.face ?? (item.at === "centre" ? "back" : "in");
  const yaw = typeof face === "number" ? face * Math.PI / 180 : face === "back" ? toBack : toBack + Math.PI;
  return {...op, p: item.p, f: floor, y: Math.round(yaw * 1000) / 1000};
}

/** The plan of the inside of a building: its levels (basement, ground floor, upper floors), rooms, doors, stairs and furniture. */
export function islesBuiltInteriorV1(rules: IslesBuiltInteriorRulesV1, building: IslesBuiltBuildingV1): IslesBuiltInteriorV1 {
  const type = rules.types[building.type];
  if (!type) throw new Error("islesBuiltInteriorV1: aucun intérieur pour le type « " + building.type + " »");
  const [W, D] = islesBuiltInteriorTilesV1(rules, building), m = rules.marginTiles, strip = rules.stripTiles;
  const G = Math.ceil(rules.levelMeters / rules.stepRise) + 1;
  const numbers: number[] = [];
  if (building.basement) numbers.push(-1);
  for (let level = 0; level < Math.max(1, type.levels ?? building.floors); level++) numbers.push(level);
  const perRow = Math.max(1, Math.floor((rules.maxRowTiles - 2 * m + G) / (W + G))), maxRows = Math.max(1, Math.floor((rules.maxRowTiles - 2 * m + G) / (D + G)));
  const kept = numbers.slice(0, perRow * maxRows), cols = Math.min(kept.length, perRow), rows = Math.ceil(kept.length / cols);
  const size: [number, number] = [2 * m + cols * W + (cols - 1) * G, 2 * m + rows * D + (rows - 1) * G];
  const ops: IslesInteriorOpV1[] = [], rooms: IslesBuiltRoomV1[] = [], levels: IslesBuiltLevelV1[] = [], stairs: IslesBuiltStairsV1[] = [];
  let spawn: [number, number] = [m, m];

  kept.forEach((level, index) => {
    const row = Math.floor(index / cols), inRow = index % cols, col = row % 2 === 0 ? inRow : cols - 1 - inRow;
    const u0 = m + col * (W + G), v0 = m + row * (D + G), u1 = u0 + W - 1, v1 = v0 + D - 1, H = level * rules.levelMeters;
    const random = islesBuiltRandomV1(islesBuiltSeedV1(building.seed, 100 + level));
    const programme = level < 0 ? type.basement : level === 0 ? type.ground : type.upper;
    let plan: IslesBuiltPlanV1 = level === 0 ? type.plan : level < 0 ? (programme.length >= 2 ? "corridor" : "hall")
      : type.upperPlan ?? (type.plan === "hall" && programme.length ? "corridor" : type.plan);
    // Depth of the bands of rooms; a plan too shallow for two bands keeps one, then none.
    const open = type.open ?? rules.corridorTiles, least = rules.roomDepthTiles;
    let north = 0, south = 0;
    if (!programme.length && !type.repeat) plan = "hall";
    else if (plan === "corridor" && D >= open + 2 * (least + 1)) { north = Math.floor((D - open - 2) / 2); south = D - open - 2 - north; }
    else if (plan !== "hall" && D >= open + least + 1) { plan = "row"; north = D - open - 1; }
    else { plan = "hall"; if (D >= rules.hallBackTiles + 1 + least) north = rules.hallBackTiles; }
    const ov0 = north ? v0 + north + 1 : v0, ov1 = south ? v1 - south - 1 : v1;
    const hallKey = plan === "hall" || (type.open ?? 0) > rules.corridorTiles ? type.hallFurniture ?? type.hall : "couloir";
    const hallName = plan === "hall" || level === 0 ? type.hallName ?? type.hall : "couloir";
    levels.push({level, label: levelLabel(level), height: H, r: [u0, v0, u1, v1], plan});
    ops.push({n: levelLabel(level) + " · " + hallName, k: "road", r: [u0, v0, u1, v1], h: H});
    rooms.push({name: hallName, kind: hallKey, level, r: [u0, ov0, u1, ov1], door: null});

    // Rooms of the bands: the programme once in a drawn order, then the repeated room (or the programme again).
    const a0 = u0 + strip + 1, a1 = u1 - strip - 1, wanted = type.roomTiles ?? rules.roomTiles;
    const order = shuffled(programme.filter(kind => kind !== type.repeat || programme.length === 1), random);
    // The first room of a row keeps its place: the reception of a motel is at the head of its rooms.
    if (plan === "row" && order.includes(programme[0]) && order[0] !== programme[0]) { order.splice(order.indexOf(programme[0]), 1); order.unshift(programme[0]); }
    let given = 0;
    const kindOf = (): string => { const kind = given < order.length ? order[given] : type.repeat ?? programme[given % programme.length]; given++; return kind; };
    const wall = H + rules.partitionMeters, counts = new Map<string, number>();
    const band = (b0: number, b1: number, wallRow: number, side: "n" | "s"): void => {
      ops.push({n: "cloison de la bande " + (side === "n" ? "nord" : "sud"), k: "wall", r: [a0 - 1, wallRow, a1 + 1, wallRow], h: wall});
      ops.push({n: "cloison de la cage", k: "wall", r: [a0 - 1, Math.min(b0, wallRow), a0 - 1, Math.max(b1, wallRow)], h: wall});
      ops.push({n: "cloison de la cage", k: "wall", r: [a1 + 1, Math.min(b0, wallRow), a1 + 1, Math.max(b1, wallRow)], h: wall});
      const widths = roomWidths(a1 - a0 + 1, wanted[0] + Math.floor(random() * (wanted[1] - wanted[0] + 1)));
      const middle = Math.floor((u0 + u1) / 2);
      let u = a0;
      widths.forEach((width, i) => {
        const r0 = u, r1 = u + width - 1, lobby = side === "s" && level === 0 && (middle >= r0 && middle <= r1 + 1 || (i === widths.length - 1 && middle > r1));
        if (i < widths.length - 1) ops.push({n: "cloison", k: "wall", r: [r1 + 1, b0, r1 + 1, b1], h: wall});
        u = r1 + 2;
        if (lobby && !rooms.some(room => room.level === 0 && room.kind === "lobby")) {
          const name = type.lobby ?? rules.lobby;
          ops.push({n: name, k: "road", r: [r0, wallRow, r1, wallRow], h: H});
          rooms.push({name, kind: "lobby", level, r: [r0, b0, r1, b1], door: null});
          spawn = [Math.floor((r0 + r1) / 2), v1];
          return;
        }
        const kind = kindOf(), seen = (counts.get(kind) ?? 0) + 1, door: [number, number] = [Math.floor((r0 + r1) / 2), wallRow];
        counts.set(kind, seen);
        ops.push({n: "porte · " + kind, k: "road", r: [door[0], wallRow, door[0], wallRow], h: H});
        rooms.push({name: kind + " " + seen, kind, level, r: [r0, b0, r1, b1], door});
        const back = side === "n" ? b0 : b1;
        // Turn that looks at the back wall: north (+π) for a room of the north band, south (0) for one of the south band.
        const toBack = side === "n" ? Math.PI : 0, front = side === "n" ? b1 : b0;
        for (const item of rules.furniture[kind] ?? rules.furniture["*"] ?? []) {
          if (item.at === "back" && b1 - b0 >= 1) ops.push(furnitureOp(item, [r0, back, r1, back], H, toBack));
          else if (item.at === "centre" && r1 - r0 >= 2 && b1 - b0 >= 2) ops.push(furnitureOp(item, [r0 + 1, b0 + 1, r1 - 1, b1 - 1], H, toBack));
          // Along the wall of the door (the bars of a cell), its door tile left open.
          else if (item.at === "front" && b1 - b0 >= 2) {
            if (door[0] > r0) ops.push(furnitureOp(item, [r0, front, door[0] - 1, front], H, toBack));
            if (door[0] < r1) ops.push(furnitureOp(item, [door[0] + 1, front, r1, front], H, toBack));
          }
        }
      });
    };
    if (north) band(v0, v0 + north - 1, v0 + north, "n");
    if (south) band(v1 - south + 1, v1, v1 - south, "s");
    if (level === 0 && !rooms.some(room => room.level === 0 && room.kind === "lobby")) spawn = [Math.floor((u0 + u1) / 2), ov1];
    // Furniture of the open band, a tile away from its walls, its doors and its stairs.
    const f0 = ov0 + 1, f1 = ov1 - 1;
    for (const item of rules.halls[hallKey] ?? []) {
      const share = item.band ?? [0, 1], b0 = f0 + Math.round((f1 - f0) * share[0]), b1 = f0 + Math.round((f1 - f0) * share[1]);
      if (f1 >= f0 && a1 - 1 >= a0 + 1 && b1 >= b0) ops.push(furnitureOp(item, [a0 + 1, b0, a1 - 1, b1], H, Math.PI));
    }
  });

  // Stairs between one level and the next: along a row from stairwell to stairwell, down the west stairwell between rows.
  for (let index = 0; index + 1 < levels.length; index++) {
    const a = levels[index], b = levels[index + 1], width = rules.stairWidthTiles;
    if (a.r[1] === b.r[1]) {
      const west = a.r[0] < b.r[0] ? a : b, east = west === a ? b : a;
      const r: IslesBuiltTileRectV1 = [west.r[2] + 1, west.r[1], east.r[0] - 1, west.r[1] + width - 1];
      ops.push({n: "escalier · " + a.label + " – " + b.label, k: "road", r, h: west.height, to: east.height, dir: "e"});
      stairs.push({r, from: a.level, to: b.level, dir: "e"});
    } else {
      const r: IslesBuiltTileRectV1 = [a.r[0], a.r[3] + 1, a.r[0] + width - 1, b.r[1] - 1];
      ops.push({n: "escalier · " + a.label + " – " + b.label, k: "road", r, h: a.height, to: b.height, dir: "s"});
      stairs.push({r, from: a.level, to: b.level, dir: "s"});
    }
  }
  const top = Math.max(...levels.map(level => level.height));
  return {type: building.type, size, spawn, levels, rooms, stairs, ops, wall: top + rules.wallMeters, capped: numbers.length - kept.length};
}

/** The inside of a building as a place of kind "interior", ready for the registry of islesUndergroundV1.ts. */
export function islesBuiltInteriorPlaceV1(rules: IslesBuiltInteriorRulesV1, building: IslesBuiltBuildingV1, site: IslesBuiltInteriorSiteV1): IslesUndergroundPlaceV1 {
  const plan = islesBuiltInteriorV1(rules, building);
  const label = site.label ?? building.label.charAt(0).toUpperCase() + building.label.slice(1);
  return {id: site.id, kind: "interior", label, island: site.island, zone: site.zone, size: plan.size, spawn: plan.spawn,
    entrances: [{zone: site.zone, offset: site.offset, label: site.entranceLabel ?? "Porte · " + building.label}],
    layout: {wall: plan.wall, built: building.type, levels: plan.levels.map(level => level.height), rooms: plan.rooms.map(room => room.name), ops: plan.ops}};
}

/** What cannot be reached on foot from the way in, in French; empty when every room, door and level can be visited.
 * The plan is read through the real generator of tiles (islesUndergroundInteriorsTileV1): a step of at most `stepLimit`
 * metres between two walkable tiles side by side. */
export function islesBuiltInteriorIssuesV1(rules: IslesBuiltInteriorRulesV1, plan: IslesBuiltInteriorV1): string[] {
  const place: IslesUndergroundPlaceV1 = {id: "plan", kind: "interior", label: "plan", island: "", zone: "", size: plan.size, spawn: plan.spawn, entrances: [],
    layout: {wall: plan.wall, ops: plan.ops}};
  const [w, h] = plan.size, walk = new Set(rules.walkable), seen = new Uint8Array(w * h), issues: string[] = [];
  const tile = (u: number, v: number) => islesUndergroundInteriorsTileV1(place, u, v, 0);
  const start = tile(plan.spawn[0], plan.spawn[1]);
  if (!start || !walk.has(start.kind)) return ["l'entrée n'est pas sur un sol praticable"];
  const queue: number[] = [plan.spawn[1] * w + plan.spawn[0]];
  seen[queue[0]] = 1;
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i] % w, v = Math.floor(queue[i] / w), here = tile(u, v)!;
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nu = u + du, nv = v + dv;
      if (nu < 0 || nv < 0 || nu >= w || nv >= h || seen[nv * w + nu]) continue;
      const next = tile(nu, nv);
      if (!next || !walk.has(next.kind) || Math.abs(next.height - here.height) > rules.stepLimit) continue;
      seen[nv * w + nu] = 1;
      queue.push(nv * w + nu);
    }
  }
  for (const room of plan.rooms) {
    const level = plan.levels.find(item => item.level === room.level)!;
    if (room.door && !seen[room.door[1] * w + room.door[0]]) { issues.push(level.label + " · " + room.name + " : porte inaccessible"); continue; }
    let reached = false;
    for (let v = room.r[1]; v <= room.r[3] && !reached; v++) for (let u = room.r[0]; u <= room.r[2] && !reached; u++) reached = seen[v * w + u] === 1;
    if (!reached) issues.push(level.label + " · " + room.name + " : pièce inaccessible");
  }
  return issues;
}
