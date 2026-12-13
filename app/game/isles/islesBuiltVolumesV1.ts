/**
 * The Isles V1 · buildings as real volumes (answers 7 and 8 of the "life" work of 13 December 2026: no more stepped
 * roofs; oriented volumes, varied shapes and roofs). Data: app/game/data/islesBuiltVolumesV1.json.
 *
 * A building is a list of solids in metres: boxes for the body, the wings and the towers, and one roof solid per block
 * (two slopes, four slopes, shed, dome) or a slab with its parapet (flat roof, terrace). Nothing here is a tile and
 * nothing needs three.js: the scene turns each solid into a mesh with `islesBuiltSolidMeshV1`, the rules of movement read
 * `islesBuiltHeightAtV1`, and the tile grid keeps its walls with `islesBuiltTilesV1`.
 *
 * Frame: x east, y up, z south. A building has its street front on its local +z; `yaw` (radians, any angle) turns the
 * local +z to (sin yaw, cos yaw), as the props of islesPropsV1.ts and the `rotation.y` of the scene.
 * Pure and deterministic: the same type, site and seed give the same building.
 */

/** Kinds of roof a block can carry. */
export type IslesBuiltRoofV1 = "flat" | "gable" | "hip" | "shed" | "terrace" | "dome";
/** Shapes of solid: a box, a prism with two slopes (ridge along its local x), four slopes, one slope (high at its local −z), half an ellipsoid. */
export type IslesBuiltShapeV1 = "box" | "gable" | "hip" | "shed" | "dome";
/** What a solid is in its building: walls, a roof, a parapet, the stair cabin of a terrace. */
export type IslesBuiltRoleV1 = "body" | "roof" | "parapet" | "cabin";

/** One solid: centre of its base (x, y, z), size along its local x (w), up (h) and along its local z (d), and its turn. */
export interface IslesBuiltSolidV1 {
  shape: IslesBuiltShapeV1; role: IslesBuiltRoleV1;
  /** Name of the part it belongs to ("corps", "aile", "clocher"…), for the scene and the reader. */
  part: string;
  x: number; y: number; z: number; w: number; h: number; d: number; yaw: number;
}

/** A range [least, most] drawn by the seed. */
export type IslesBuiltRangeV1 = [number, number];

/** A volume added to the body of a type of building (see the note of the data file). */
export interface IslesBuiltPartRuleV1 {
  part: string; chance: number; width: IslesBuiltRangeV1; depth: IslesBuiltRangeV1;
  floors?: IslesBuiltRangeV1; height?: IslesBuiltRangeV1;
  at: [number, number]; on: "ground" | "roof";
  /** Metres between its base and the ground (or the slab of the body): a canopy, a platform on posts. */
  lift?: number;
  roofs: Partial<Record<IslesBuiltRoofV1, number>>; pitch?: IslesBuiltRangeV1;
}

/** Doors a type of building must have, as in life. */
export interface IslesBuiltDoorRuleV1 {
  /** Least number of doors on the street front. */
  min: number;
  /** One more door per this many metres of front. */
  everyMeters?: number;
  /** One door per unit of this width and per floor (the rooms of a motel open on the outside). */
  unitMeters?: number;
  /** Doors on the back (service, yard). */
  back?: number;
}

/** One type of building. */
export interface IslesBuiltTypeV1 {
  label: string; width: IslesBuiltRangeV1; depth: IslesBuiltRangeV1; floors: IslesBuiltRangeV1; floorMeters?: number;
  roofs: Partial<Record<IslesBuiltRoofV1, number>>; pitch: IslesBuiltRangeV1;
  parts?: IslesBuiltPartRuleV1[]; doors: IslesBuiltDoorRuleV1;
  /** Chance of a basement (0 to 1). */
  basement: number;
}

/** The data file. */
export interface IslesBuiltVolumeRulesV1 {
  roofKinds: IslesBuiltRoofV1[];
  defaults: {
    floorMeters: number; slabMeters: number; flatParapetMeters: number; terraceParapetMeters: number; parapetThickness: number;
    terraceCabin: {width: number; depth: number; height: number};
    domeSegments: number; domeRings: number;
    door: {width: number; height: number; edgeMeters: number};
  };
  types: Record<string, IslesBuiltTypeV1>;
}

/** Where a building stands: centre of its body, ground level, turn, seed; any drawn value may be forced. */
export interface IslesBuiltSiteV1 {
  x: number; z: number; y?: number; yaw: number; seed: number;
  width?: number; depth?: number; floors?: number; roof?: IslesBuiltRoofV1;
}

/** A door on a wall: foot of its middle, the way it opens to (outward turn), its side and its floor. */
export interface IslesBuiltDoorV1 {
  x: number; y: number; z: number; yaw: number; side: "front" | "back"; floor: number; width: number; height: number;
}

/** A built building. */
export interface IslesBuiltBuildingV1 {
  type: string; label: string; seed: number;
  x: number; y: number; z: number; yaw: number;
  /** Size of the body: street front, depth, floors, height of a floor, height of its walls. */
  width: number; depth: number; floors: number; floorMeters: number; height: number;
  /** Highest point of the building above its ground. */
  top: number;
  roof: IslesBuiltRoofV1; basement: boolean;
  solids: IslesBuiltSolidV1[]; doors: IslesBuiltDoorV1[];
}

/** A rectangle on the ground, turned: centre, size along its local x and z, turn. */
export interface IslesBuiltRectV1 { x: number; z: number; w: number; d: number; yaw: number }

/** A seeded generator of numbers in [0, 1): the same seed gives the same sequence (mulberry32). */
export function islesBuiltRandomV1(seed: number): () => number {
  let state = (seed | 0) ^ 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed for a child of `seed` (a building of a place, a floor of a building): stable and well mixed. */
export function islesBuiltSeedV1(seed: number, index: number): number {
  let h = (Math.imul(seed | 0, 374761393) + Math.imul((index | 0) + 1, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) | 0;
}

const span = (range: IslesBuiltRangeV1, r: number): number => range[0] + (range[1] - range[0]) * r;
const count = (range: IslesBuiltRangeV1, r: number): number => Math.min(range[1], range[0] + Math.floor((range[1] - range[0] + 1) * r));
const round = (value: number): number => Math.round(value * 100) / 100;

/** One key of a table of weights, drawn by `r`; keys are read in the order of the data. */
export function islesBuiltWeightedV1<K extends string>(weights: Partial<Record<K, number>>, r: number): K {
  const keys = Object.keys(weights) as K[];
  const total = keys.reduce((sum, key) => sum + (weights[key] ?? 0), 0);
  let left = r * total;
  for (const key of keys) { left -= weights[key] ?? 0; if (left < 0) return key; }
  return keys[keys.length - 1];
}

/** World point of a local point (lx along the front, lz toward the street) of a frame centred on (x, z) and turned by yaw. */
export function islesBuiltToWorldV1(x: number, z: number, yaw: number, lx: number, lz: number): {x: number; z: number} {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return {x: x + lx * c + lz * s, z: z - lx * s + lz * c};
}

/** Local point of a world point in a frame centred on (x, z) and turned by yaw. */
export function islesBuiltToLocalV1(x: number, z: number, yaw: number, wx: number, wz: number): {lx: number; lz: number} {
  const c = Math.cos(yaw), s = Math.sin(yaw), dx = wx - x, dz = wz - z;
  return {lx: dx * c - dz * s, lz: dx * s + dz * c};
}

/** Solids of the roof of a block w × d whose slab is at `top`, centred on the local point (lx, lz) of the building. */
function roofSolids(rules: IslesBuiltVolumeRulesV1, site: {x: number; z: number; yaw: number}, roof: IslesBuiltRoofV1, part: string,
  lx: number, lz: number, top: number, w: number, d: number, pitch: number): IslesBuiltSolidV1[] {
  const def = rules.defaults, at = (ox: number, oz: number) => islesBuiltToWorldV1(site.x, site.z, site.yaw, lx + ox, lz + oz);
  const centre = at(0, 0), slope = Math.max(pitch, 0.05);
  const solid = (shape: IslesBuiltShapeV1, role: IslesBuiltRoleV1, p: {x: number; z: number}, sw: number, sh: number, sd: number, turn = 0): IslesBuiltSolidV1 =>
    ({shape, role, part, x: round(p.x), y: round(top), z: round(p.z), w: round(sw), h: round(sh), d: round(sd), yaw: site.yaw + turn});
  if (roof === "gable" || roof === "hip") {
    // The ridge runs along the longer side: the solid is turned a quarter when the block is deeper than wide.
    return w >= d ? [solid(roof, "roof", centre, w, slope * d / 2, d)] : [solid(roof, "roof", centre, d, slope * w / 2, w, Math.PI / 2)];
  }
  if (roof === "shed") return [solid("shed", "roof", centre, w, slope * d, d)];
  if (roof === "dome") return [solid("dome", "roof", centre, w, slope * Math.min(w, d) / 2, d)];
  // Flat roof or terrace: a parapet around the slab, and on a terrace the cabin of the stairs.
  const t = def.parapetThickness, high = roof === "terrace" ? def.terraceParapetMeters : def.flatParapetMeters, out: IslesBuiltSolidV1[] = [];
  if (Math.min(w, d) < t * 6) return out;
  for (const side of [1, -1]) {
    out.push(solid("box", "parapet", at(0, side * (d - t) / 2), w, high, t));
    out.push(solid("box", "parapet", at(side * (w - t) / 2, 0), t, high, d - 2 * t));
  }
  const cabin = def.terraceCabin;
  if (roof === "terrace" && w >= cabin.width + 4 * t + 2 && d >= cabin.depth + 4 * t + 2) {
    out.push(solid("box", "cabin", at(-(w / 2 - t - 1 - cabin.width / 2), -(d / 2 - t - 1 - cabin.depth / 2)), cabin.width, cabin.height, cabin.depth));
  }
  return out;
}

/** Stretches of the front (or back) of the body left free by the parts standing on the ground against it: [from, to] along
 * local x. A part lower than a door (steps, a loading dock) hides nothing: the door opens on it. */
function freeFront(building: Pick<IslesBuiltBuildingV1, "x" | "z" | "yaw" | "y" | "width" | "depth">, solids: IslesBuiltSolidV1[], side: 1 | -1, edge: number, doorHeight: number): [number, number][] {
  let free: [number, number][] = [[-building.width / 2 + edge, building.width / 2 - edge]];
  const lz = side * (building.depth / 2 + 0.5);
  for (const solid of solids) {
    if (solid.role !== "body" || solid.part === "corps" || solid.y - building.y >= doorHeight || solid.y - building.y + solid.h < doorHeight) continue;
    // Corners of the part in the frame of the building: it hides the door places it covers half a metre out of the wall.
    const corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => {
      const world = islesBuiltToWorldV1(solid.x, solid.z, solid.yaw, sx * solid.w / 2, sz * solid.d / 2);
      return islesBuiltToLocalV1(building.x, building.z, building.yaw, world.x, world.z);
    });
    const zs = corners.map(c => c.lz), xs = corners.map(c => c.lx);
    if (Math.min(...zs) > lz || Math.max(...zs) < lz) continue;
    const from = Math.min(...xs) - edge / 2, to = Math.max(...xs) + edge / 2;
    free = free.flatMap(([a, b]): [number, number][] => to <= a || from >= b ? [[a, b]] : [[a, Math.min(b, from)], [Math.max(a, to), b]]).filter(([a, b]) => b - a > 1e-6);
  }
  return free;
}

/** Local x of `n` doors spread evenly over the free stretches of a wall. */
function spread(free: [number, number][], n: number): number[] {
  const total = free.reduce((sum, [a, b]) => sum + b - a, 0), out: number[] = [];
  for (let k = 0; k < n && total > 0; k++) {
    let left = (k + 0.5) * total / n;
    for (const [a, b] of free) { if (left <= b - a) { out.push(a + left); break; } left -= b - a; }
  }
  return out;
}

/** Doors the rule asks of a body of this size: on the front and on the back. `front` and `back` are the lengths of
 * wall left free by the wings; a back wall wholly taken by a wing has no door, as in life. */
export function islesBuiltDoorsNeededV1(rule: IslesBuiltDoorRuleV1, front: number, floors: number, back = Infinity): {front: number; back: number} {
  const byLength = rule.everyMeters ? Math.ceil(front / rule.everyMeters) : 0;
  const byUnit = rule.unitMeters ? Math.floor(front / rule.unitMeters) * floors : 0;
  const wanted = rule.back ?? 0;
  // Never more doors than the free wall can hold, two metres a door; and always one.
  const fits = Math.max(1, Math.floor(front / 2) * (rule.unitMeters ? floors : 1));
  return {front: Math.min(Math.max(rule.min, byLength, byUnit), fits), back: back < wanted * 2 ? Math.floor(back / 2) : wanted};
}

/** A building of a type on a site: its body, its drawn parts, the roof of each block and its doors. */
export function islesBuiltBuildingV1(rules: IslesBuiltVolumeRulesV1, type: string, site: IslesBuiltSiteV1): IslesBuiltBuildingV1 {
  const rule = rules.types[type];
  if (!rule) throw new Error("islesBuiltBuildingV1: type de bâtiment inconnu « " + type + " »");
  const random = islesBuiltRandomV1(site.seed), def = rules.defaults, ground = site.y ?? 0;
  const width = round(site.width ?? span(rule.width, random())), depth = round(site.depth ?? span(rule.depth, random()));
  const floors = site.floors ?? count(rule.floors, random()), floorMeters = rule.floorMeters ?? def.floorMeters;
  const roof = site.roof ?? islesBuiltWeightedV1(rule.roofs, random()), pitch = span(rule.pitch, random());
  const height = round(floors * floorMeters);
  const frame = {x: site.x, z: site.z, yaw: site.yaw};
  const solids: IslesBuiltSolidV1[] = [{shape: "box", role: "body", part: "corps", x: round(site.x), y: ground, z: round(site.z), w: width, h: height, d: depth, yaw: site.yaw}];
  solids.push(...roofSolids(rules, frame, roof, "corps", 0, 0, ground + height, width, depth, pitch));
  for (const part of rule.parts ?? []) {
    // Every draw is taken whether the part is kept or not, so that one part does not shift the others.
    const keep = random() < part.chance, w = span(part.width, random()), d = span(part.depth, random()), tall = random(), kind = random(), slope = random();
    if (!keep) continue;
    const h = part.height ? span(part.height, tall) : count(part.floors ?? [1, 1], tall) * floorMeters;
    const lx = part.at[0] * width, lz = part.at[1] * depth, base = (part.on === "roof" ? ground + height : ground) + (part.lift ?? 0);
    const centre = islesBuiltToWorldV1(site.x, site.z, site.yaw, lx, lz);
    solids.push({shape: "box", role: "body", part: part.part, x: round(centre.x), y: round(base), z: round(centre.z), w: round(w), h: round(h), d: round(d), yaw: site.yaw});
    solids.push(...roofSolids(rules, frame, islesBuiltWeightedV1(part.roofs, kind), part.part, lx, lz, base + h, round(w), round(d), span(part.pitch ?? rule.pitch, slope)));
  }
  const basement = random() < rule.basement;
  const building: IslesBuiltBuildingV1 = {type, label: rule.label, seed: site.seed, x: round(site.x), y: ground, z: round(site.z), yaw: site.yaw,
    width, depth, floors, floorMeters, height, top: 0, roof, basement, solids, doors: []};
  building.top = round(Math.max(...solids.map(solid => solid.y + solid.h)) - ground);
  // Doors: on the stretches of wall no wing hides, spread evenly; one per unit and per floor where the rule says so.
  const door = def.door, front = freeFront(building, solids, 1, door.edgeMeters, door.height), back = freeFront(building, solids, -1, door.edgeMeters, door.height);
  const frontLength = front.reduce((sum, [a, b]) => sum + b - a, 0);
  const needed = islesBuiltDoorsNeededV1(rule.doors, frontLength, floors, back.reduce((sum, [a, b]) => sum + b - a, 0));
  const perFloor = rule.doors.unitMeters ? floors : 1, each = Math.ceil(needed.front / perFloor);
  const place = (lx: number, side: 1 | -1, floor: number): IslesBuiltDoorV1 => {
    const p = islesBuiltToWorldV1(site.x, site.z, site.yaw, lx, side * depth / 2);
    return {x: round(p.x), y: round(ground + floor * floorMeters), z: round(p.z), yaw: site.yaw + (side === 1 ? 0 : Math.PI), side: side === 1 ? "front" : "back", floor, width: door.width, height: door.height};
  };
  for (let floor = 0; floor < perFloor; floor++) for (const lx of spread(front, each)) building.doors.push(place(lx, 1, floor));
  for (const lx of spread(back, needed.back)) building.doors.push(place(lx, -1, 0));
  return building;
}

/** Height of the top of a solid over the world point (x, z), or null when the point is not under it. */
export function islesBuiltSolidTopV1(solid: IslesBuiltSolidV1, x: number, z: number): number | null {
  const {lx, lz} = islesBuiltToLocalV1(solid.x, solid.z, solid.yaw, x, z), hw = solid.w / 2, hd = solid.d / 2;
  if (Math.abs(lx) > hw || Math.abs(lz) > hd) return null;
  switch (solid.shape) {
    case "box": return solid.y + solid.h;
    case "gable": return solid.y + solid.h * (1 - Math.abs(lz) / hd);
    case "hip": return solid.y + solid.h * Math.max(0, Math.min(1 - Math.abs(lz) / hd, (hw - Math.abs(lx)) / hd));
    case "shed": return solid.y + solid.h * (0.5 - lz / solid.d);
    default: {
      const q = 1 - (lx / hw) ** 2 - (lz / hd) ** 2;
      return q < 0 ? null : solid.y + solid.h * Math.sqrt(q);
    }
  }
}

/** Height of the highest surface of a building over the world point (x, z): its roof, a wing, a parapet; null outside it. */
export function islesBuiltHeightAtV1(building: IslesBuiltBuildingV1, x: number, z: number): number | null {
  let best: number | null = null;
  for (const solid of building.solids) {
    const top = islesBuiltSolidTopV1(solid, x, z);
    if (top !== null && (best === null || top > best)) best = top;
  }
  return best;
}

/** Rectangles the building holds on the ground: its body and every part that stands on it (not the canopies on posts). */
export function islesBuiltFootprintsV1(building: IslesBuiltBuildingV1): (IslesBuiltRectV1 & {h: number; part: string})[] {
  return building.solids.filter(solid => solid.role === "body" && solid.y === building.y)
    .map(solid => ({x: solid.x, z: solid.z, w: solid.w, d: solid.d, yaw: solid.yaw, h: solid.h, part: solid.part}));
}

/** Whether two turned rectangles come closer than `gap` metres (separating axes; `gap` widens the first). */
export function islesBuiltRectsOverlapV1(a: IslesBuiltRectV1, b: IslesBuiltRectV1, gap = 0): boolean {
  const corners = (r: IslesBuiltRectV1, grow: number) => [[1, 1], [1, -1], [-1, -1], [-1, 1]]
    .map(([sx, sz]) => islesBuiltToWorldV1(r.x, r.z, r.yaw, sx * (r.w / 2 + grow), sz * (r.d / 2 + grow)));
  const ca = corners(a, gap), cb = corners(b, 0);
  for (const r of [a, b]) for (const turn of [r.yaw, r.yaw + Math.PI / 2]) {
    const ax = Math.sin(turn), az = Math.cos(turn);
    const pa = ca.map(p => p.x * ax + p.z * az), pb = cb.map(p => p.x * ax + p.z * az);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false;
  }
  return true;
}

/** Whether the world point (x, z) is inside a turned rectangle widened by `grow` metres. */
export function islesBuiltRectHasV1(rect: IslesBuiltRectV1, x: number, z: number, grow = 0): boolean {
  const {lx, lz} = islesBuiltToLocalV1(rect.x, rect.z, rect.yaw, x, z);
  return Math.abs(lx) <= rect.w / 2 + grow && Math.abs(lz) <= rect.d / 2 + grow;
}

/** Tiles whose centre the building holds on the ground, with the height of the wall there: what the tile grid keeps as
 * `building` for the rules of movement, while the scene draws the solids. */
export function islesBuiltTilesV1(building: IslesBuiltBuildingV1, tileMeters: number): {tx: number; tz: number; height: number}[] {
  const tiles = new Map<string, {tx: number; tz: number; height: number}>();
  for (const rect of islesBuiltFootprintsV1(building)) {
    const reach = Math.hypot(rect.w, rect.d) / 2;
    for (let tz = Math.floor((rect.z - reach) / tileMeters); tz <= Math.floor((rect.z + reach) / tileMeters); tz++) {
      for (let tx = Math.floor((rect.x - reach) / tileMeters); tx <= Math.floor((rect.x + reach) / tileMeters); tx++) {
        if (!islesBuiltRectHasV1(rect, (tx + 0.5) * tileMeters, (tz + 0.5) * tileMeters)) continue;
        const key = tx + ":" + tz, known = tiles.get(key), height = building.y + rect.h;
        if (!known || known.height < height) tiles.set(key, {tx, tz, height});
      }
    }
  }
  return [...tiles.values()];
}

/** Mesh of a solid in world metres: flat arrays of positions (x, y, z) and of triangle indices, faces turned outward
 * (counter-clockwise seen from outside). The scene feeds them to a buffer geometry as they are. */
export function islesBuiltSolidMeshV1(solid: IslesBuiltSolidV1, dome: {segments: number; rings: number} = {segments: 12, rings: 4}): {positions: number[]; indices: number[]} {
  const hw = solid.w / 2, hd = solid.d / 2, h = solid.h, local: [number, number, number][] = [], faces: number[][] = [];
  if (solid.shape === "dome") {
    const S = Math.max(3, dome.segments), R = Math.max(1, dome.rings);
    for (let k = 0; k < R; k++) for (let j = 0; j < S; j++) {
      const phi = k / R * Math.PI / 2, theta = j / S * Math.PI * 2;
      local.push([hw * Math.cos(phi) * Math.cos(theta), h * Math.sin(phi), hd * Math.cos(phi) * Math.sin(theta)]);
    }
    const apex = local.push([0, h, 0]) - 1, centre = local.push([0, 0, 0]) - 1, at = (k: number, j: number) => k * S + j % S;
    for (let j = 0; j < S; j++) {
      for (let k = 0; k < R - 1; k++) faces.push([at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)]);
      faces.push([at(R - 1, j), apex, at(R - 1, j + 1)]);
      faces.push([centre, at(0, j), at(0, j + 1)]);
    }
  } else {
    local.push([-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]);
    if (solid.shape === "box") {
      local.push([-hw, h, -hd], [hw, h, -hd], [hw, h, hd], [-hw, h, hd]);
      faces.push([0, 1, 2, 3], [4, 7, 6, 5], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]);
    } else {
      // Two top points: the ends of the ridge (two and four slopes) or of the high edge (shed).
      const reach = solid.shape === "hip" ? Math.max(0, hw - hd) : hw, back = solid.shape === "shed" ? -hd : 0;
      local.push([-reach, h, back], [reach, h, back]);
      faces.push([0, 1, 2, 3], [3, 2, 5, 4], [1, 0, 4, 5], [0, 3, 4], [2, 1, 5]);
    }
  }
  const positions: number[] = [], indices: number[] = [];
  for (const [lx, ly, lz] of local) {
    const p = islesBuiltToWorldV1(solid.x, solid.z, solid.yaw, lx, lz);
    positions.push(p.x, solid.y + ly, p.z);
  }
  for (const face of faces) for (let i = 1; i < face.length - 1; i++) indices.push(face[0], face[i], face[i + 1]);
  return {positions, indices};
}

/** Meshes of every solid of a building, in the order of its solids. */
export function islesBuiltMeshesV1(rules: IslesBuiltVolumeRulesV1, building: IslesBuiltBuildingV1): {solid: IslesBuiltSolidV1; positions: number[]; indices: number[]}[] {
  const dome = {segments: rules.defaults.domeSegments, rings: rules.defaults.domeRings};
  return building.solids.map(solid => ({solid, ...islesBuiltSolidMeshV1(solid, dome)}));
}

/** What is wrong with the doors of a building against the rule of its type, in French; empty when all is well.
 * Covers the known fault "a motel with too few doors": one door per room and per floor. */
export function islesBuiltDoorIssuesV1(rules: IslesBuiltVolumeRulesV1, building: IslesBuiltBuildingV1): string[] {
  const rule = rules.types[building.type], issues: string[] = [];
  if (!rule) return ["type de bâtiment inconnu : " + building.type];
  const door = rules.defaults.door;
  const length = (side: 1 | -1) => freeFront(building, building.solids, side, door.edgeMeters, door.height).reduce((sum, [a, b]) => sum + b - a, 0);
  const needed = islesBuiltDoorsNeededV1(rule.doors, length(1), building.floors, length(-1));
  const front = building.doors.filter(item => item.side === "front"), back = building.doors.filter(item => item.side === "back");
  if (front.length < needed.front) issues.push(building.label + " : " + front.length + " porte(s) sur rue pour " + needed.front + " attendue(s)");
  if (back.length < needed.back) issues.push(building.label + " : " + back.length + " porte(s) à l'arrière pour " + needed.back + " attendue(s)");
  if (!front.some(item => item.floor === 0)) issues.push(building.label + " : aucune porte au rez-de-chaussée sur rue");
  for (const item of building.doors) {
    const {lx, lz} = islesBuiltToLocalV1(building.x, building.z, building.yaw, item.x, item.z);
    if (Math.abs(lx) > building.width / 2 - item.width / 2 || Math.abs(Math.abs(lz) - building.depth / 2) > 0.05) issues.push(building.label + " : une porte n'est pas sur un mur du corps");
  }
  for (const list of [front, back]) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    if (list[i].floor === list[j].floor && Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z) < door.width) issues.push(building.label + " : deux portes se chevauchent");
  }
  return issues;
}
