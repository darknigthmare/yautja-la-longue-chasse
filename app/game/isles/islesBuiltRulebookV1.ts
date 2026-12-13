/**
 * The Isles V1 · one rulebook per object (answer 32 of the "life" work of 13 December 2026). Every object set down in
 * the world — lamp post, bus stop, traffic light, bench, bin, fence, sign, hydrant, parked car… — has rules taken from
 * real life: the ground it stands on, the way it faces, its line and its step along a street, its distance to its
 * neighbours, to a junction, to a door. Data: app/game/data/islesBuiltRulebookV1.json.
 *
 * `islesBuiltValidateV1` checks a set of placements against the rulebook and returns what is wrong, in French. It
 * covers the faults seen in the game: a lamp post touching its neighbour, one lamp post in two missing along an oblique
 * road, three playgrounds side by side in a park, a motel with too few doors. `islesBuiltLineV1`, `islesBuiltBusStopV1`
 * and `islesBuiltSettleV1` place or sort objects so that the rules hold.
 *
 * Frame: metres, x east, z south; the front of an object is its local +z and `yaw` turns it to (sin yaw, cos yaw), as
 * in islesPropsV1.ts. Roads are polylines of any direction: nothing here depends on the tiles. Traffic keeps to the
 * right. Pure and deterministic.
 */
import {islesBuiltDoorIssuesV1, islesBuiltFootprintsV1, islesBuiltRectHasV1, islesBuiltRectsOverlapV1, islesBuiltToLocalV1, islesBuiltToWorldV1,
  type IslesBuiltBuildingV1, type IslesBuiltRectV1, type IslesBuiltVolumeRulesV1} from "./islesBuiltVolumesV1";

/** How an object faces: the carriageway, along it, the drivers who come up the near lane, or one fixed bearing. */
export type IslesBuiltFacingV1 = "toRoad" | "along" | "oncoming" | "fixed";

/** The rules of one object (see the note of the data file). */
export interface IslesBuiltObjectRuleV1 {
  label: string; radius: number; clearance: number; support: string[]; why: string;
  size?: [number, number];
  facing?: IslesBuiltFacingV1; fixedDeg?: number; facingRequired?: boolean; facingReach?: number;
  kerb?: [number, number]; kerbOptional?: boolean;
  rhythm?: {step: number; tolerance: number}; rhythmOptional?: boolean;
  align?: number; sameMin?: number; away?: Record<string, number>;
  junction?: {min?: number; max?: number};
  needs?: {kind: string; within: number}[]; near?: string[];
  doorClear?: number; flush?: boolean; priority?: number;
}

/** Limits of one object in one kind of place: one per `perSquareMeters` of the place, and its own least distance. */
export interface IslesBuiltPlaceLimitV1 { perSquareMeters?: number; sameMin?: number }

/** The data file. */
export interface IslesBuiltRulebookV1 {
  defaults: {radius: number; clearance: number; facingToleranceDeg: number; roadReach: number; doorClear: number; priority: number; buildingClear: number; junctionMergeMeters: number};
  supports: string[];
  objects: Record<string, IslesBuiltObjectRuleV1>;
  places: Record<string, Record<string, IslesBuiltPlaceLimitV1>>;
}

/** One object set down: its kind, the centre of its foot, its turn, the ground it stands on and the place it belongs to. */
export interface IslesBuiltPlacementV1 { kind: string; x: number; z: number; yaw: number; support?: string; place?: string }

/** A road: the line of its axis, the width of its carriageway, and whether it is lit (a lit road has its line of lamp posts). */
export interface IslesBuiltRoadV1 { id: string; points: [number, number][]; width: number; lit?: boolean }

/** A place (a park, a school yard): a disc, enough to count what stands in it. */
export interface IslesBuiltPlaceAreaV1 { id: string; kind: string; x: number; z: number; radius: number }

/** What stands around the placements. Junctions are found from the roads when they are not given. */
export interface IslesBuiltContextV1 {
  roads?: IslesBuiltRoadV1[]; junctions?: {x: number; z: number}[]; places?: IslesBuiltPlaceAreaV1[];
  buildings?: IslesBuiltBuildingV1[];
  /** Rules of the volumes, to check the doors of the buildings. */
  volumes?: IslesBuiltVolumeRulesV1;
}

/** Names of the rules the validator checks. */
export type IslesBuiltRuleIdV1 = "unknown" | "support" | "clearance" | "spacing" | "away" | "facing" | "kerb" | "junction" | "needs"
  | "door" | "building" | "rhythm" | "align" | "place" | "doors";

/** One fault: the rule broken, the object (index in the placements, −1 for a road, a place or a building), and a sentence. */
export interface IslesBuiltIssueV1 { rule: IslesBuiltRuleIdV1; kind: string; index: number; other?: number; x: number; z: number; message: string }

/** Where a point is against a road: nearest point of its axis, distance to the axis and to the edge of the carriageway
 * (negative on it), distance along the road from its start, direction of the road there and side (+1 or −1). */
export interface IslesBuiltRoadSpotV1 { road: IslesBuiltRoadV1; x: number; z: number; axis: number; edge: number; along: number; dir: [number, number]; side: 1 | -1 }

const metres = (value: number): string => (Math.round(value * 10) / 10).toString().replace(".", ",") + " m";
const far = (a: {x: number; z: number}, b: {x: number; z: number}): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Length of a road along its axis, in metres. */
export function islesBuiltRoadLengthV1(road: IslesBuiltRoadV1): number {
  let length = 0;
  for (let i = 1; i < road.points.length; i++) length += Math.hypot(road.points[i][0] - road.points[i - 1][0], road.points[i][1] - road.points[i - 1][1]);
  return length;
}

/** Where the point (x, z) is against a road; null for a road of less than two points. */
export function islesBuiltRoadSpotV1(road: IslesBuiltRoadV1, x: number, z: number): IslesBuiltRoadSpotV1 | null {
  let best: IslesBuiltRoadSpotV1 | null = null, before = 0;
  for (let i = 1; i < road.points.length; i++) {
    const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i], length = Math.hypot(bx - ax, bz - az);
    if (length < 1e-9) continue;
    const dx = (bx - ax) / length, dz = (bz - az) / length, t = Math.max(0, Math.min(length, (x - ax) * dx + (z - az) * dz));
    const px = ax + dx * t, pz = az + dz * t, axis = Math.hypot(x - px, z - pz);
    if (!best || axis < best.axis) best = {road, x: px, z: pz, axis, edge: axis - road.width / 2, along: before + t, dir: [dx, dz], side: dx * (z - az) - dz * (x - ax) >= 0 ? 1 : -1};
    before += length;
  }
  return best;
}

/** The point of a road at `along` metres from its start, moved `offset` metres off its axis on one side, with the direction there. */
export function islesBuiltRoadPointV1(road: IslesBuiltRoadV1, along: number, side: 1 | -1 = 1, offset = 0): {x: number; z: number; dir: [number, number]} {
  let left = Math.max(0, along), last: {x: number; z: number; dir: [number, number]} = {x: road.points[0][0], z: road.points[0][1], dir: [1, 0]};
  for (let i = 1; i < road.points.length; i++) {
    const [ax, az] = road.points[i - 1], [bx, bz] = road.points[i], length = Math.hypot(bx - ax, bz - az);
    if (length < 1e-9) continue;
    const dx = (bx - ax) / length, dz = (bz - az) / length, t = Math.min(left, length);
    // The side +1 is the one where dir × (point − axis) is positive: its normal is (−dz, dx).
    last = {x: ax + dx * t - dz * side * offset, z: az + dz * t + dx * side * offset, dir: [dx, dz]};
    if (left <= length) return last;
    left -= length;
  }
  return last;
}

/** Turn of an object that follows a facing rule at a spot beside a road (radians). */
export function islesBuiltFacingYawV1(facing: IslesBuiltFacingV1, spot: IslesBuiltRoadSpotV1, x: number, z: number, fixedDeg = 0): number {
  if (facing === "fixed") return fixedDeg * Math.PI / 180;
  const reach = Math.hypot(spot.x - x, spot.z - z) || 1, tx = (spot.x - x) / reach, tz = (spot.z - z) / reach;
  if (facing === "toRoad") return Math.atan2(tx, tz);
  // Along: the road on the left, as a car pulled over on its own side (traffic keeps to the right; with y up the right of
  // the front (sin, cos) is (-cos, sin), ISLES-VIE-B). Oncoming: the front looks back at those drivers.
  return facing === "along" ? Math.atan2(-tz, tx) : Math.atan2(tz, -tx);
}

/** Junctions of a set of roads: where two axes cross, and where the end of a road meets another road. */
export function islesBuiltJunctionsV1(roads: IslesBuiltRoadV1[], merge: number): {x: number; z: number}[] {
  const found: {x: number; z: number}[] = [];
  const add = (x: number, z: number) => { if (!found.some(p => Math.hypot(p.x - x, p.z - z) <= merge)) found.push({x, z}); };
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
    const a = roads[i], b = roads[j];
    for (let m = 1; m < a.points.length; m++) for (let n = 1; n < b.points.length; n++) {
      const [x1, z1] = a.points[m - 1], [x2, z2] = a.points[m], [x3, z3] = b.points[n - 1], [x4, z4] = b.points[n];
      const den = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3);
      if (Math.abs(den) < 1e-9) continue;
      const t = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / den, s = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / den;
      if (t >= 0 && t <= 1 && s >= 0 && s <= 1) add(x1 + (x2 - x1) * t, z1 + (z2 - z1) * t);
    }
    for (const [from, to] of [[a, b], [b, a]]) for (const end of [from.points[0], from.points[from.points.length - 1]]) {
      const spot = islesBuiltRoadSpotV1(to, end[0], end[1]);
      if (spot && spot.axis <= to.width / 2 + merge) add(spot.x, spot.z);
    }
  }
  return found;
}

/** Footprint of a placed object: a turned rectangle when its rule has a `size`, a disc otherwise. */
function footprint(rules: IslesBuiltRulebookV1, p: IslesBuiltPlacementV1): {rect: IslesBuiltRectV1 | null; r: number} {
  const rule = rules.objects[p.kind], size = rule?.size;
  return size ? {rect: {x: p.x, z: p.z, w: size[0], d: size[1], yaw: p.yaw}, r: Math.min(size[0], size[1]) / 2} : {rect: null, r: rule?.radius ?? rules.defaults.radius};
}

function pointToSegment(px: number, pz: number, a: {x: number; z: number}, b: {x: number; z: number}): number {
  const dx = b.x - a.x, dz = b.z - a.z, len = dx * dx + dz * dz, t = len ? Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / len)) : 0;
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
}
const cornersOf = (r: IslesBuiltRectV1) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sz]) => islesBuiltToWorldV1(r.x, r.z, r.yaw, sx * r.w / 2, sz * r.d / 2));
function pointToRect(rect: IslesBuiltRectV1, x: number, z: number): number {
  const {lx, lz} = islesBuiltToLocalV1(rect.x, rect.z, rect.yaw, x, z);
  return Math.hypot(Math.max(Math.abs(lx) - rect.w / 2, 0), Math.max(Math.abs(lz) - rect.d / 2, 0));
}

/** Free gap between the footprints of two placed objects, in metres; negative when they overlap. */
export function islesBuiltGapV1(rules: IslesBuiltRulebookV1, a: IslesBuiltPlacementV1, b: IslesBuiltPlacementV1): number {
  const fa = footprint(rules, a), fb = footprint(rules, b);
  if (!fa.rect && !fb.rect) return far(a, b) - fa.r - fb.r;
  if (fa.rect && fb.rect) {
    if (islesBuiltRectsOverlapV1(fa.rect, fb.rect)) return -1;
    const ca = cornersOf(fa.rect), cb = cornersOf(fb.rect);
    let least = Infinity;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      least = Math.min(least, pointToSegment(ca[i].x, ca[i].z, cb[j], cb[(j + 1) % 4]), pointToSegment(cb[j].x, cb[j].z, ca[i], ca[(i + 1) % 4]));
    }
    return least;
  }
  const rect = (fa.rect ?? fb.rect)!, round = fa.rect ? b : a, r = fa.rect ? fb.r : fa.r, gap = pointToRect(rect, round.x, round.z);
  return gap === 0 ? -1 : gap - r;
}

/** The fault two neighbours make together, or null: too close to each other, or to a kind they must keep away from. */
function pairFault(rules: IslesBuiltRulebookV1, a: IslesBuiltPlacementV1, b: IslesBuiltPlacementV1, sameMin: number | undefined): {rule: "spacing" | "away" | "clearance"; least: number; found: number} | null {
  const ra = rules.objects[a.kind], rb = rules.objects[b.kind];
  if (!ra || !rb) return null;
  const centres = far(a, b);
  if (a.kind === b.kind && sameMin !== undefined && centres < sameMin) return {rule: "spacing", least: sameMin, found: centres};
  const apart = Math.max(ra.away?.[b.kind] ?? 0, rb.away?.[a.kind] ?? 0);
  if (apart && centres < apart) return {rule: "away", least: apart, found: centres};
  if (ra.flush || rb.flush || ra.near?.includes(b.kind) || rb.near?.includes(a.kind)) return null;
  const least = Math.max(ra.clearance, rb.clearance), gap = islesBuiltGapV1(rules, a, b);
  return gap < least - 1e-9 ? {rule: "clearance", least, found: gap} : null;
}

/** The place a placement belongs to: the one it names, else the first whose disc holds it. */
function placeOf(ctx: IslesBuiltContextV1, p: IslesBuiltPlacementV1): IslesBuiltPlaceAreaV1 | null {
  const places = ctx.places ?? [];
  return (p.place ? places.find(place => place.id === p.place) : places.find(place => far(place, p) <= place.radius)) ?? null;
}

/** Least distance between two objects of one kind: the limit of their common place when it has one, else the rule of the object. */
function sameMinOf(rules: IslesBuiltRulebookV1, kind: string, a: IslesBuiltPlaceAreaV1 | null, b: IslesBuiltPlaceAreaV1 | null): number | undefined {
  const own = a && b && a.id === b.id ? rules.places[a.kind]?.[kind]?.sameMin : undefined;
  return own ?? rules.objects[kind]?.sameMin;
}

/** Most objects of a kind a place may hold: one per `perSquareMeters` of its disc, never less than one; Infinity without a limit. */
export function islesBuiltPlaceMostV1(rules: IslesBuiltRulebookV1, place: IslesBuiltPlaceAreaV1, kind: string): number {
  const per = rules.places[place.kind]?.[kind]?.perSquareMeters;
  return per ? Math.max(1, Math.floor(Math.PI * place.radius * place.radius / per)) : Infinity;
}

/** Greatest distance at which a pair rule of the rulebook can bind two objects (for the neighbour search). */
function pairReach(rules: IslesBuiltRulebookV1): number {
  let reach = 0;
  for (const rule of Object.values(rules.objects)) {
    const half = rule.size ? Math.hypot(rule.size[0], rule.size[1]) / 2 : rule.radius;
    reach = Math.max(reach, 2 * half + rule.clearance, ...Object.values(rule.away ?? {}));
  }
  return reach;
}

/** Faults of one object on its own: unknown kind, ground, kerb, facing, junction, door, building. */
function ownIssues(rules: IslesBuiltRulebookV1, p: IslesBuiltPlacementV1, index: number, ctx: IslesBuiltContextV1, junctions: {x: number; z: number}[]): IslesBuiltIssueV1[] {
  const rule = rules.objects[p.kind], def = rules.defaults, out: IslesBuiltIssueV1[] = [];
  const issue = (id: IslesBuiltRuleIdV1, message: string) => out.push({rule: id, kind: p.kind, index, x: p.x, z: p.z, message});
  if (!rule) { issue("unknown", "objet sans cahier de règles : " + p.kind); return out; }
  if (p.support !== undefined && !rule.support.includes(p.support)) issue("support", rule.label + " posé sur « " + p.support + " » ; sols admis : " + rule.support.join(", "));
  const spots = (ctx.roads ?? []).map(road => islesBuiltRoadSpotV1(road, p.x, p.z)).filter((spot): spot is IslesBuiltRoadSpotV1 => spot !== null).sort((a, b) => a.edge - b.edge);
  const nearest = spots[0];
  if (rule.kerb && ctx.roads) {
    if (nearest && nearest.edge < rule.kerb[0] - 1e-9) issue("kerb", rule.label + " à " + metres(nearest.edge) + " du bord de la chaussée, " + metres(rule.kerb[0]) + " au moins");
    else if (!rule.kerbOptional && (!nearest || nearest.edge > rule.kerb[1] + 1e-9)) issue("kerb", rule.label + " trop loin de la chaussée (" + metres(rule.kerb[1]) + " au plus)");
  }
  if (rule.facing) {
    const cos = Math.cos(def.facingToleranceDeg * Math.PI / 180), front = [Math.sin(p.yaw), Math.cos(p.yaw)];
    const faces = (yaw: number) => front[0] * Math.sin(yaw) + front[1] * Math.cos(yaw);
    if (rule.facing === "fixed") {
      if (faces((rule.fixedDeg ?? 0) * Math.PI / 180) < cos) issue("facing", rule.label + " mal tourné : tous regardent vers " + (rule.fixedDeg ?? 0) + "°");
    } else if (ctx.roads) {
      const reach = Math.min(rule.facingReach ?? def.roadReach, rule.kerb ? Math.max(rule.kerb[1], 0) : Infinity, def.roadReach);
      const close = spots.filter(spot => spot.edge <= reach && spot.axis > 1e-6);
      // At a corner an object may follow either street.
      const good = close.some(spot => { const dot = faces(islesBuiltFacingYawV1(rule.facing!, spot, p.x, p.z)); return rule.facing === "along" ? Math.abs(dot) >= cos : dot >= cos; });
      const wanted = rule.facing === "toRoad" ? "doit faire face à la chaussée" : rule.facing === "along" ? "doit être parallèle à la chaussée" : "doit faire face aux conducteurs de la voie proche";
      if (close.length && !good) issue("facing", rule.label + " mal tourné : " + wanted);
      else if (!close.length && rule.facingRequired) issue("facing", rule.label + " sans chaussée devant lui");
    }
  }
  if (rule.junction && ctx.roads) {
    const least = junctions.reduce((min, j) => Math.min(min, far(j, p)), Infinity);
    if (rule.junction.min !== undefined && least < rule.junction.min) issue("junction", rule.label + " à " + metres(least) + " d'un carrefour, " + metres(rule.junction.min) + " au moins");
    if (rule.junction.max !== undefined && least > rule.junction.max) issue("junction", rule.label + " à " + (Number.isFinite(least) ? metres(least) : "aucune distance") + " d'un carrefour, " + metres(rule.junction.max) + " au plus");
  }
  const half = footprint(rules, p).r;
  for (const building of ctx.buildings ?? []) {
    if (far(building, p) > Math.hypot(building.width, building.depth) * 2 + 60) continue;
    if (!rule.flush && islesBuiltFootprintsV1(building).some(rect => islesBuiltRectHasV1(rect, p.x, p.z, def.buildingClear))) {
      issue("building", rule.label + " dans l'emprise du bâtiment « " + building.label + " »");
      continue;
    }
    const clear = rule.doorClear ?? def.doorClear;
    if (clear && !rule.flush && building.doors.some(door => door.floor === 0 && far(door, p) < clear + half)) issue("door", rule.label + " devant une porte de « " + building.label + " » (" + metres(clear) + " à dégager)");
  }
  return out;
}

/** Every fault of a set of placements against the rulebook, in the order: objects one by one, pairs, companions, lines
 * along the roads, places, doors of the buildings. An empty list means the set follows every rule. */
export function islesBuiltValidateV1(rules: IslesBuiltRulebookV1, placements: IslesBuiltPlacementV1[], ctx: IslesBuiltContextV1 = {}): IslesBuiltIssueV1[] {
  const issues: IslesBuiltIssueV1[] = [], def = rules.defaults, roads = ctx.roads ?? [];
  const junctions = ctx.junctions ?? islesBuiltJunctionsV1(roads, def.junctionMergeMeters);
  placements.forEach((p, index) => issues.push(...ownIssues(rules, p, index, ctx, junctions)));
  const places = placements.map(p => placeOf(ctx, p));

  // Pairs: a grid for the neighbours within reach, and the list of each kind for the long distances between two of a kind.
  const reach = pairReach(rules), cell = Math.max(4, reach), grid = new Map<string, number[]>(), byKind = new Map<string, number[]>();
  placements.forEach((p, index) => {
    const key = Math.floor(p.x / cell) + ":" + Math.floor(p.z / cell);
    if (!grid.has(key)) grid.set(key, []);
    if (!byKind.has(p.kind)) byKind.set(p.kind, []);
    grid.get(key)!.push(index);
    byKind.get(p.kind)!.push(index);
  });
  const told = new Set<string>(), sides = new Map<number, IslesBuiltRoadSpotV1 | null>();
  /** The nearest road of a placement and its side, kept once found. */
  const sideSpot = (index: number): IslesBuiltRoadSpotV1 | null => {
    if (!sides.has(index)) sides.set(index, roads.map(road => islesBuiltRoadSpotV1(road, placements[index].x, placements[index].z))
      .filter((spot): spot is IslesBuiltRoadSpotV1 => spot !== null).sort((m, n) => m.edge - n.edge)[0] ?? null);
    return sides.get(index)!;
  };
  const pair = (i: number, j: number) => {
    const key = i + ":" + j;
    if (told.has(key)) return;
    told.add(key);
    const a = placements[i], b = placements[j];
    // Objects set in lines along the roads (lamp posts): the two kerbs of a street are two lines, never neighbours.
    if (a.kind === b.kind && rules.objects[a.kind]?.rhythm && roads.length) {
      const sa = sideSpot(i), sb = sideSpot(j);
      if (sa && sb && sa.road === sb.road && sa.side !== sb.side) return;
    }
    const fault = pairFault(rules, a, b, sameMinOf(rules, a.kind, places[i], places[j]));
    if (!fault) return;
    const la = rules.objects[a.kind].label, lb = rules.objects[b.kind].label;
    const message = fault.rule === "clearance"
      ? la + (fault.found < 0 ? " chevauche " : fault.found < 0.05 ? " touche " : " trop près de ") + lb + (fault.found >= 0.05 ? " (" + metres(fault.found) + " de vide" : " (vide") + " pour " + metres(fault.least) + ")"
      : fault.rule === "spacing" ? "deux " + la + " à " + metres(fault.found) + " l'un de l'autre, " + metres(fault.least) + " au moins"
        : la + " à " + metres(fault.found) + " de " + lb + ", " + metres(fault.least) + " au moins";
    issues.push({rule: fault.rule, kind: a.kind, index: i, other: j, x: a.x, z: a.z, message});
  };
  placements.forEach((p, i) => {
    const cx = Math.floor(p.x / cell), cz = Math.floor(p.z / cell);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (const j of grid.get((cx + dx) + ":" + (cz + dz)) ?? []) if (j > i) pair(i, j);
  });
  for (const list of byKind.values()) for (let m = 0; m < list.length; m++) for (let n = m + 1; n < list.length; n++) pair(list[m], list[n]);

  // Companions: a bus stop has its bench.
  placements.forEach((p, index) => {
    for (const need of rules.objects[p.kind]?.needs ?? []) {
      if (!(byKind.get(need.kind) ?? []).some(j => j !== index && far(placements[j], p) <= need.within)) {
        issues.push({rule: "needs", kind: p.kind, index, x: p.x, z: p.z, message: rules.objects[p.kind].label + " sans " + (rules.objects[need.kind]?.label ?? need.kind) + " à moins de " + metres(need.within)});
      }
    }
  });

  // Lines along the roads: a steady step with no gap (lamp posts of a lit road), and one line (same distance to the kerb).
  for (const [kind, rule] of Object.entries(rules.objects)) {
    if (!rule.rhythm && rule.align === undefined) continue;
    const reachOut = (rule.kerb?.[1] ?? def.roadReach) + 1, list = byKind.get(kind) ?? [];
    const spotOf = new Map<number, IslesBuiltRoadSpotV1>();
    for (const index of list) {
      const spot = roads.map(road => islesBuiltRoadSpotV1(road, placements[index].x, placements[index].z)).filter((s): s is IslesBuiltRoadSpotV1 => s !== null && s.edge <= reachOut).sort((a, b) => a.edge - b.edge)[0];
      if (spot) spotOf.set(index, spot);
    }
    for (const road of roads) {
      const own = list.filter(index => spotOf.get(index)?.road === road).sort((a, b) => spotOf.get(a)!.along - spotOf.get(b)!.along);
      if (rule.rhythm && (rule.rhythmOptional ? own.length >= 2 : road.lit === true)) {
        const length = islesBuiltRoadLengthV1(road), most = rule.rhythm.step * (1 + rule.rhythm.tolerance);
        const marks = [0, ...own.map(index => spotOf.get(index)!.along), length];
        if (!own.length) {
          if (length >= rule.rhythm.step) issues.push({rule: "rhythm", kind, index: -1, x: road.points[0][0], z: road.points[0][1], message: "route « " + road.id + " » : aucun " + rule.label + " sur " + metres(length)});
        } else for (let k = 1; k < marks.length; k++) {
          // The ends count for half a step: the first object stands within a step of the start of the road.
          const gap = marks[k] - marks[k - 1], inner = k > 1 && k < marks.length - 1;
          if (gap <= most) continue;
          const missing = Math.max(1, Math.round(gap / rule.rhythm.step) - (inner ? 1 : 0)), at = islesBuiltRoadPointV1(road, (marks[k] + marks[k - 1]) / 2);
          issues.push({rule: "rhythm", kind, index: -1, x: at.x, z: at.z,
            message: "route « " + road.id + " » : il manque " + missing + " " + rule.label + " entre " + metres(marks[k - 1]) + " et " + metres(marks[k]) + " (un tous les " + metres(rule.rhythm.step) + ")"});
        }
      }
      if (rule.align !== undefined) for (const side of [1, -1]) {
        const line = own.filter(index => spotOf.get(index)!.side === side), edges = line.map(index => spotOf.get(index)!.edge).sort((a, b) => a - b);
        const median = edges[Math.floor(edges.length / 2)];
        for (const index of line) {
          const off = Math.abs(spotOf.get(index)!.edge - median);
          if (line.length >= 3 && off > rule.align) issues.push({rule: "align", kind, index, x: placements[index].x, z: placements[index].z,
            message: rule.label + " hors de la ligne de la route « " + road.id + " » (" + metres(off) + " d'écart pour " + metres(rule.align) + ")"});
        }
      }
    }
  }

  // Places: no more of a kind than the place can hold.
  for (const place of ctx.places ?? []) for (const kind of Object.keys(rules.places[place.kind] ?? {})) {
    const count = (byKind.get(kind) ?? []).filter(index => places[index] === place).length, most = islesBuiltPlaceMostV1(rules, place, kind);
    if (count > most) issues.push({rule: "place", kind, index: -1, x: place.x, z: place.z,
      message: "lieu « " + place.id + " » : " + count + " " + (rules.objects[kind]?.label ?? kind) + " pour " + most + " au plus"});
  }
  // Doors of the buildings: enough of them for their type (a motel has one per room).
  if (ctx.volumes) for (const building of ctx.buildings ?? []) for (const message of islesBuiltDoorIssuesV1(ctx.volumes, building)) {
    issues.push({rule: "doors", kind: building.type, index: -1, x: building.x, z: building.z, message});
  }
  return issues;
}

/** Objects of one kind in a line along a road, at the steady step of their rule, on one side or on both in turn, each
 * at its distance from the kerb and facing as its rule says. The step is measured along the axis of the road, whatever
 * its direction: an oblique road gets every one of its lamp posts. */
export function islesBuiltLineV1(rules: IslesBuiltRulebookV1, kind: string, road: IslesBuiltRoadV1, options: {side?: 1 | -1; alternate?: boolean; support?: string; place?: string} = {}): IslesBuiltPlacementV1[] {
  const rule = rules.objects[kind];
  if (!rule?.rhythm) throw new Error("islesBuiltLineV1: l'objet « " + kind + " » n'a pas de pas régulier");
  const length = islesBuiltRoadLengthV1(road), count = Math.max(1, Math.round(length / rule.rhythm.step)), step = length / count;
  const kerb = rule.kerb ?? [1, 1], offset = road.width / 2 + Math.max(kerb[0], Math.min(kerb[1], (kerb[0] + kerb[1]) / 2)), out: IslesBuiltPlacementV1[] = [];
  for (let k = 0; k < count; k++) {
    const side = (options.side ?? 1) * (options.alternate && k % 2 ? -1 : 1) as 1 | -1, along = (k + 0.5) * step;
    const at = islesBuiltRoadPointV1(road, along, side, offset), axis = islesBuiltRoadPointV1(road, along);
    const spot: IslesBuiltRoadSpotV1 = {road, x: axis.x, z: axis.z, axis: offset, edge: offset - road.width / 2, along, dir: at.dir, side};
    out.push({kind, x: at.x, z: at.z, yaw: rule.facing ? islesBuiltFacingYawV1(rule.facing, spot, at.x, at.z, rule.fixedDeg) : 0, support: options.support ?? rule.support[0], ...(options.place ? {place: options.place} : {})});
  }
  return out;
}

/** A bus stop as in life at `along` metres of a road: the shelter open on the carriageway, its bench under it facing the
 * road, and its sign a few metres up the road, facing the drivers who come. */
export function islesBuiltBusStopV1(rules: IslesBuiltRulebookV1, road: IslesBuiltRoadV1, along: number, side: 1 | -1 = 1): IslesBuiltPlacementV1[] {
  const set = (kind: string, at: number, back: number): IslesBuiltPlacementV1 => {
    const rule = rules.objects[kind], kerb = rule.kerb ?? [1, 1], offset = road.width / 2 + Math.min(kerb[1], Math.max(kerb[0], back));
    const p = islesBuiltRoadPointV1(road, at, side, offset), axis = islesBuiltRoadPointV1(road, at);
    const spot: IslesBuiltRoadSpotV1 = {road, x: axis.x, z: axis.z, axis: offset, edge: offset - road.width / 2, along: at, dir: p.dir, side};
    return {kind, x: p.x, z: p.z, yaw: islesBuiltFacingYawV1(rule.facing ?? "toRoad", spot, p.x, p.z), support: rule.support[0]};
  };
  const shelter = rules.objects["bus-stop"], half = (shelter.size?.[0] ?? 4) / 2, back = ((shelter.kerb?.[0] ?? 1) + (shelter.kerb?.[1] ?? 3)) / 2;
  // Traffic keeps to the right: on the side +1 it runs toward the start of the road, so "up the road" is further along.
  return [set("bus-stop", along, back), set("bench", along, back + 0.2), set("sign", along + side * (half + 1), 0.6)];
}

/** Keeps of a set of placements those that can stand together: the objects are taken by priority (then in their order),
 * and one that would break a rule of distance with those already kept — neighbour too close, same kind too close,
 * building, door, too many in its place — is dropped. The lamp posts and the signals keep their place; the bench gives way. */
export function islesBuiltSettleV1(rules: IslesBuiltRulebookV1, placements: IslesBuiltPlacementV1[], ctx: IslesBuiltContextV1 = {}): {kept: IslesBuiltPlacementV1[]; dropped: {placement: IslesBuiltPlacementV1; rule: IslesBuiltRuleIdV1}[]} {
  const def = rules.defaults, order = placements.map((_, index) => index)
    .sort((a, b) => (rules.objects[placements[b].kind]?.priority ?? def.priority) - (rules.objects[placements[a].kind]?.priority ?? def.priority) || a - b);
  const keptIndex: number[] = [], dropped: {placement: IslesBuiltPlacementV1; rule: IslesBuiltRuleIdV1}[] = [], places = placements.map(p => placeOf(ctx, p));
  const hard = new Set<IslesBuiltRuleIdV1>(["unknown", "building", "door"]);
  for (const index of order) {
    const p = placements[index], own = ownIssues(rules, p, index, {buildings: ctx.buildings}, []).find(issue => hard.has(issue.rule));
    let rule: IslesBuiltRuleIdV1 | null = own ? own.rule : null;
    for (let k = 0; k < keptIndex.length && !rule; k++) {
      const other = keptIndex[k];
      rule = pairFault(rules, p, placements[other], sameMinOf(rules, p.kind, places[index], places[other]))?.rule ?? null;
    }
    const place = places[index];
    if (!rule && place && keptIndex.filter(other => places[other] === place && placements[other].kind === p.kind).length >= islesBuiltPlaceMostV1(rules, place, p.kind)) rule = "place";
    if (rule) dropped.push({placement: p, rule}); else keptIndex.push(index);
  }
  return {kept: keptIndex.sort((a, b) => a - b).map(index => placements[index]), dropped};
}

/** A prop of the tile grid (islesPropsV1.ts) as a placement: the centre of its tile, its turn and the ground under it. */
export function islesBuiltTilePlacementV1(kind: string, tx: number, tz: number, yaw: number, tileMeters: number, support?: string): IslesBuiltPlacementV1 {
  return {kind, x: (tx + 0.5) * tileMeters, z: (tz + 0.5) * tileMeters, yaw, ...(support ? {support} : {})};
}

/** The rulebook of one object as sentences in French: what the designer, the tests and the player's guide read. */
export function islesBuiltRuleTextV1(rules: IslesBuiltRulebookV1, kind: string): string[] {
  const rule = rules.objects[kind];
  if (!rule) return [];
  const lines = [rule.label.charAt(0).toUpperCase() + rule.label.slice(1) + " : " + rule.why + ".", "Sols admis : " + rule.support.join(", ") + "."];
  if (rule.facing) lines.push("Orientation : " + (rule.facing === "toRoad" ? "face à la chaussée" : rule.facing === "along" ? "parallèle à la chaussée" : rule.facing === "oncoming" ? "face aux conducteurs de la voie proche" : "vers " + (rule.fixedDeg ?? 0) + "°") + ".");
  if (rule.kerb) lines.push("Bord de chaussée : " + (rule.kerbOptional ? "à " + metres(rule.kerb[0]) + " au moins" : "entre " + metres(rule.kerb[0]) + " et " + metres(rule.kerb[1])) + ".");
  if (rule.rhythm) lines.push("Espacement régulier : un tous les " + metres(rule.rhythm.step) + " (à " + Math.round(rule.rhythm.tolerance * 100) + " % près)" + (rule.rhythmOptional ? "" : " sur toute route éclairée") + ".");
  if (rule.align !== undefined) lines.push("Alignement : sur une ligne, à " + metres(rule.align) + " près.");
  if (rule.sameMin !== undefined) lines.push("Distance à un objet du même type : " + metres(rule.sameMin) + " au moins.");
  lines.push("Vide autour : " + metres(rule.clearance) + (rule.near?.length ? " (sauf " + rule.near.map(k => rules.objects[k]?.label ?? k).join(", ") + ")" : "") + ".");
  for (const [other, least] of Object.entries(rule.away ?? {})) lines.push("À " + metres(least) + " au moins de : " + (rules.objects[other]?.label ?? other) + ".");
  if (rule.junction?.min !== undefined) lines.push("Carrefour : à " + metres(rule.junction.min) + " au moins.");
  if (rule.junction?.max !== undefined) lines.push("Carrefour : à " + metres(rule.junction.max) + " au plus.");
  for (const need of rule.needs ?? []) lines.push("Compagnon exigé : " + (rules.objects[need.kind]?.label ?? need.kind) + " à moins de " + metres(need.within) + ".");
  if (rule.doorClear) lines.push("Portes : " + metres(rule.doorClear) + " à dégager devant.");
  return lines;
}
