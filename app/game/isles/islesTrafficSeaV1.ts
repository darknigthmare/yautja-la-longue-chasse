/** The Isles V1 · life at sea (app/game/data/islesTrafficV1.json, key `sea`): fishing, freight, pleasure and tour boats,
 * coast guard and smugglers. As in islesTransportV1.ts nothing is simulated frame by frame: the place of every boat is a
 * function of the game time, of the weather and of the tide, so the host and the guests see the same sea without any state.
 *  - fishing: out before dawn with the tide, hours of work on the fishing ground, back to sell; in port when the sea is rough,
 *    and back before the squall the forecast announces;
 *  - freight: day and night between two ports (or a port and the open sea), waiting in the roadstead for the tide that
 *    carries its draught, slowed by fog, held in port by a storm;
 *  - pleasure and tours: by daylight and fair weather only, to an anchorage and back before the evening;
 *  - coast guard: patrols by sectors, day and night; its radar sees less in fog; it chases what it detects, boards it when it
 *    catches it and brings it back to its port;
 *  - smugglers: by night, more often in poor visibility, no lights, from the open sea to a cove and back; they flee when seen.
 * Times are game hours (as islesWeatherV1.ts); a day is 24 hours and starts at 0 h. Positions are world metres, yaw is
 * `atan2(dx, dz)`. The `env` given must be the same deterministic functions for the life of a sea (plans are remembered). */

/** Tide rules: a high water every `periodHours`, a range that swells at spring tide and shrinks at neap tide. */
export interface IslesTideRulesV1 { periodHours: number; meanRangeMeters: number; springNeapDays: number; springFactor: number; neapFactor: number; slackHours: number }
/** The tide at one instant: height of water above the lowest low water (m), the range of this tide, and its phase. */
export interface IslesTideV1 { height: number; range: number; rising: boolean; phase: "pleine mer" | "basse mer" | "montante" | "descendante" }
export interface IslesSeaBoatTypeV1 { label: string; model: string; family: string; length: number; width: number; height: number; speed: number; workSpeed: number; draft: number }
/** How a family of boats lives (see the data file for the meaning of each family's own values). */
export interface IslesSeaFamilyV1 {
  maxSeaState: number; minVisibility?: number; needsTide: boolean; night: boolean; restDays: number[]; weatherSpeed: number[];
  departHours?: [number, number]; workHours?: [number, number]; sortieChance?: number;
  everyHours?: number; berthHours?: number; fogSpeed?: number; fogBelowVisibility?: number;
  tourEveryHours?: number; tourHours?: [number, number]; tourStopHours?: number;
  patrolEveryHours?: number; stationHours?: number; sectors?: number; radarMeters?: number; catchMeters?: number; boardingSeconds?: number; maxChaseSeconds?: number;
  dropHours?: number; runChance?: number; badWeatherChance?: number; badWeatherBelowVisibility?: number;
}
/** A group of boats of the same type and home. `home` and `to` are zone ids, `sea:<rig>`, or "large" (the open sea). */
export interface IslesSeaFleetV1 { id: string; boat: string; count: number; home: string; to?: string; tour?: boolean; offshoreMeters?: number; spreadDegrees?: number }
/** The `sea` section of islesTrafficV1.json. */
export interface IslesSeaRulesV1 {
  tide: IslesTideRulesV1; seaStates: Record<string, {state: number; visibility: number} | string>; weatherBlockHours: number;
  underKeelMeters: number; tideWaitHours: number; forecastMarginHours: number; roadsteadMeters: number; workRadiusMeters: number; daylightHours: [number, number]; chaseStepSeconds: number;
  route: {cellMeters: number; quayReachMeters: number; marginMeters: number; maxCells: number};
  boats: Record<string, IslesSeaBoatTypeV1>; families: Record<string, IslesSeaFamilyV1>; ports: Record<string, {kind: string; depth: number} | string>; fleet: IslesSeaFleetV1[];
}
/** What the world tells the sea: the weather type at a time and a place, and optionally its own tide (metres above the lowest low water). */
export interface IslesSeaEnvV1 { weatherAt(hours: number, at: {x: number; z: number}): string; tideAt?(hours: number): number }
/** Whether a hull floats at a world point. */
export type IslesSeaFloatsV1 = (x: number, z: number) => boolean;
/** A way over the water: points with the distance sailed from the first. */
export type IslesSeaPathV1 = {x: number; z: number; s: number}[];
/** A port, a jetty or a cove: its quay on the water, the land behind it, and its sounding at the lowest low water. */
export interface IslesSeaPortV1 { id: string; label: string; kind: string; depth: number; x: number; z: number; landX: number; landZ: number }
/** One boat of the fleet with its ways: each starts at its home (the open sea for a smuggler) and ends at its far point. */
export interface IslesSeaCraftV1 { id: string; group: string; index: number; count: number; type: string; spec: IslesSeaBoatTypeV1; family: string; home: string; to: string | null; tour: boolean; routes: IslesSeaPathV1[] }
/** What a boat does for a while: it sails from `s0` to `s1` along a way, or stays at `s0` (turning in circles when `turns` is set). */
export interface IslesSeaLegV1 { t0: number; t1: number; activity: string; route: IslesSeaPathV1; s0: number; s1: number; turns: number; port: string | null }
/** A line of the log of the sea: a departure, an arrival, a detection… Texts are for the player. */
export interface IslesSeaEventV1 { at: number; boat: string; type: string; port: string | null; text: string }
/** One outing of a boat, from casting off to mooring. */
export interface IslesSeaPlanV1 { start: number; end: number; legs: IslesSeaLegV1[]; log: IslesSeaEventV1[] }
/** The sea as built once: ports, boats and their ways. `memo` and `cells` are private caches. */
export interface IslesSeaV1 { rules: IslesSeaRulesV1; seed: number; ports: Record<string, IslesSeaPortV1>; crafts: IslesSeaCraftV1[]; floats: IslesSeaFloatsV1 | null;
  memo: Map<string, unknown>; cells: Map<number, boolean> }
/** A boat at one instant, in the shape of a transport vehicle (islesTransportV1 `IslesVehicleV1`), so the scene draws it, a
 * crew boards it and a hunter rides its deck. `lights` is false for a boat that runs dark; `horn` is the fog horn. */
export interface IslesSeaBoatV1 {
  id: string; lineId: string; kind: string; cls: "mer"; x: number; y: number; z: number; yaw: number; speed: number; stopped: boolean; stopId: string | null; nextStopId: string;
  length: number; width: number; height: number; reverse: boolean;
  family: string; boat: string; label: string; activity: string; lights: boolean; horn: boolean;
}

const TAU = Math.PI * 2;
const lerp = (range: [number, number] | undefined, k: number) => range ? range[0] + (range[1] - range[0]) * k : 0;
/** A number in [0, 1[ from integers, the same on every machine. */
function hash(seed: number, a: number, b: number, c: number): number {
  let h = (seed | 0) ^ Math.imul(a | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA77) ^ Math.imul(c | 0, 0xC2B2AE3D);
  h = Math.imul(h ^ (h >>> 15), 0x2C1B3C6D); h = Math.imul(h ^ (h >>> 12), 0x297A2D39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** The tide at a game time: a cosine of period 12 h 25 whose range follows the spring and neap cycle. Height 0 is the lowest low water. */
export function islesTideV1(rules: IslesTideRulesV1, hours: number): IslesTideV1 {
  const middle = (rules.springFactor + rules.neapFactor) / 2, swing = (rules.springFactor - rules.neapFactor) / 2;
  const range = rules.meanRangeMeters * (middle + swing * Math.cos(TAU * hours / (rules.springNeapDays * 24)));
  const turn = TAU * hours / rules.periodHours, local = ((hours % rules.periodHours) + rules.periodHours) % rules.periodHours, half = rules.periodHours / 2;
  const height = rules.meanRangeMeters * rules.springFactor / 2 + range / 2 * Math.cos(turn), rising = local > half;
  const phase = local < rules.slackHours || local > rules.periodHours - rules.slackHours ? "pleine mer" : Math.abs(local - half) < rules.slackHours ? "basse mer" : rising ? "montante" : "descendante";
  return {height, range, rising, phase};
}

/** State of the sea (0 calm to 3 storm) and visibility (share of the clear-weather range) under a weather type. */
export function islesSeaStateV1(rules: IslesSeaRulesV1, weather: string): {state: number; visibility: number} {
  const found = rules.seaStates[weather];
  return found && typeof found !== "string" ? found : {state: 0, visibility: 1};
}

const cellKey = (i: number, j: number) => (i + 20000) * 65536 + (j + 20000);
function cellFloats(sea: Pick<IslesSeaV1, "floats" | "cells" | "rules">, i: number, j: number): boolean {
  if (!sea.floats) return true;
  const key = cellKey(i, j);
  let known = sea.cells.get(key);
  if (known === undefined) {
    // A cell is water when its middle and four points around it float: a way never cuts the corner of a shore.
    const c = sea.rules.route.cellMeters, x = (i + 0.5) * c, z = (j + 0.5) * c, q = c * 0.4;
    known = sea.floats(x, z) && sea.floats(x - q, z - q) && sea.floats(x + q, z - q) && sea.floats(x - q, z + q) && sea.floats(x + q, z + q);
    sea.cells.set(key, known);
  }
  return known;
}
/** Whether a cell has two cells of water all around it. */
function wideWater(sea: Pick<IslesSeaV1, "floats" | "cells" | "rules">, i: number, j: number): boolean {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (!cellFloats(sea, i + a, j + b)) return false;
  return true;
}
/** The floating cell nearest to a point (`open`: with open water around it), within the reach of the data; null when none. */
function nearestWater(sea: Pick<IslesSeaV1, "floats" | "cells" | "rules">, x: number, z: number, open = false): {i: number; j: number} | null {
  const c = sea.rules.route.cellMeters, i0 = Math.floor(x / c), j0 = Math.floor(z / c), reach = Math.ceil(sea.rules.route.quayReachMeters / c);
  let best: {i: number; j: number} | null = null, bestD = Infinity;
  for (let r = 0; r <= reach && r <= bestD / c + 1; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
    if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !cellFloats(sea, i0 + di, j0 + dj)) continue;
    // Open water: two cells of sea all around (a pond, a canal or a basin is not where a sea boat moors).
    if (open && !wideWater(sea, i0 + di, j0 + dj)) continue;
    const d = Math.hypot((i0 + di + 0.5) * c - x, (j0 + dj + 0.5) * c - z);
    if (d < bestD) { bestD = d; best = {i: i0 + di, j: j0 + dj}; }
  }
  return best;
}
function toPath(points: {x: number; z: number}[]): IslesSeaPathV1 {
  let s = 0;
  return points.map((p, k) => { if (k > 0) s += Math.hypot(p.x - points[k - 1].x, p.z - points[k - 1].z); return {x: p.x, z: p.z, s}; });
}
/** Whether the straight line between two points stays afloat (sampled every half cell). */
function clearLine(sea: Pick<IslesSeaV1, "floats" | "cells" | "rules">, a: {x: number; z: number}, b: {x: number; z: number}): boolean {
  const c = sea.rules.route.cellMeters, steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (c / 2)));
  for (let k = 0; k <= steps; k++) if (!cellFloats(sea, Math.floor((a.x + (b.x - a.x) * k / steps) / c), Math.floor((a.z + (b.z - a.z) * k / steps) / c))) return false;
  return true;
}

/** A way over the water between two points, on the grid of the data (A*, eight directions), shortened where the straight
 * line stays at sea. Both ends are moved to the nearest water. Straight when the sea has no `floats`; null when no way exists. */
export function islesSeaRouteV1(sea: Pick<IslesSeaV1, "floats" | "cells" | "rules">, from: {x: number; z: number}, to: {x: number; z: number}): IslesSeaPathV1 | null {
  if (!sea.floats) return toPath([from, to]);
  const R = sea.rules.route, c = R.cellMeters, a = nearestWater(sea, from.x, from.z), b = nearestWater(sea, to.x, to.z);
  if (!a || !b) return null;
  const centre = (i: number, j: number) => ({x: (i + 0.5) * c, z: (j + 0.5) * c});
  if (clearLine(sea, centre(a.i, a.j), centre(b.i, b.j))) return toPath([centre(a.i, a.j), centre(b.i, b.j)]);
  const margin = Math.ceil(R.marginMeters / c), i0 = Math.min(a.i, b.i) - margin, i1 = Math.max(a.i, b.i) + margin, j0 = Math.min(a.j, b.j) - margin, j1 = Math.max(a.j, b.j) + margin;
  const wide = i1 - i0 + 1, index = (i: number, j: number) => (j - j0) * wide + (i - i0), size = wide * (j1 - j0 + 1);
  const cost = new Float64Array(size).fill(Infinity), via = new Int32Array(size).fill(-1), heap: number[] = [], rank = new Float64Array(size);
  const push = (n: number) => { heap.push(n); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (rank[heap[p]] <= rank[heap[k]]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], tail = heap.pop()!; if (heap.length) { heap[0] = tail; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k;
    if (l < heap.length && rank[heap[l]] < rank[heap[m]]) m = l; if (r < heap.length && rank[heap[r]] < rank[heap[m]]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const start = index(a.i, a.j), goal = index(b.i, b.j);
  cost[start] = 0; rank[start] = Math.hypot(b.i - a.i, b.j - a.j); push(start);
  let visited = 0, found = false;
  while (heap.length && visited++ < R.maxCells) {
    const n = pop();
    if (n === goal) { found = true; break; }
    const i = i0 + n % wide, j = j0 + Math.floor(n / wide);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const ni = i + di, nj = j + dj;
      if ((!di && !dj) || ni < i0 || ni > i1 || nj < j0 || nj > j1 || !cellFloats(sea, ni, nj)) continue;
      if (di && dj && (!cellFloats(sea, ni, j) || !cellFloats(sea, i, nj))) continue;
      const m = index(ni, nj), reach = cost[n] + Math.hypot(di, dj);
      if (reach < cost[m]) { cost[m] = reach; via[m] = n; rank[m] = reach + Math.hypot(b.i - ni, b.j - nj); push(m); }
    }
  }
  if (!found) return null;
  const cellsBack: {x: number; z: number}[] = [];
  for (let n = goal; n >= 0; n = via[n]) cellsBack.push(centre(i0 + n % wide, j0 + Math.floor(n / wide)));
  const line = cellsBack.reverse(), out = [line[0]];
  for (let k = 0; k < line.length - 1;) { let far = line.length - 1; while (far > k + 1 && !clearLine(sea, line[k], line[far])) far--; out.push(line[far]); k = far; }
  return toPath(out);
}

function pointOn(path: IslesSeaPathV1, s: number): {x: number; z: number; yaw: number} {
  const total = path[path.length - 1].s, at = Math.min(total, Math.max(0, s));
  let k = 1;
  while (k < path.length - 1 && path[k].s < at) k++;
  const a = path[k - 1], b = path[k] ?? a, span = b.s - a.s, u = span > 0 ? (at - a.s) / span : 0;
  return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, yaw: Math.atan2(b.x - a.x, b.z - a.z)};
}

/** Builds the sea: each port of the data gets a quay on the water beside its zone, each boat of the fleet its ways.
 * `place(id)` resolves a zone id or `sea:<rig>` to world metres (null when unknown: the boats that need it are left out).
 * `floats` tells water from land; without it quays are the anchors and the ways are straight (tests, abstract seas). */
export function createIslesSeaV1(rules: IslesSeaRulesV1, place: (id: string) => {x: number; z: number; label?: string} | null, seed: number, floats?: IslesSeaFloatsV1): IslesSeaV1 {
  const builder = createIslesSeaBuilderV1(rules, place, seed, floats);
  while (!builder.step(Infinity)) { /* the whole fleet at once */ }
  return builder.sea;
}

/** A sea built a part at a time (ISLES-VIE-PERF): the fleet is the same, in the same order, as createIslesSeaV1's; the
 * finding of the ways is only spread over several calls. `step(budgetMs, now)` lays out boats until the budget is spent
 * (at least one boat per call) and returns true once the fleet is complete; `sea` must not be read before. */
export interface IslesSeaBuilderV1 { readonly sea: IslesSeaV1; step(budgetMs: number, now?: () => number): boolean }

/** Starts the building of a sea (see createIslesSeaV1 for `place` and `floats`). */
export function createIslesSeaBuilderV1(rules: IslesSeaRulesV1, place: (id: string) => {x: number; z: number; label?: string} | null, seed: number, floats?: IslesSeaFloatsV1): IslesSeaBuilderV1 {
  const sea: IslesSeaV1 = {rules, seed, ports: {}, crafts: [], floats: floats ?? null, memo: new Map(), cells: new Map()}, c = rules.route.cellMeters;
  const portOf = (id: string): IslesSeaPortV1 | null => {
    if (sea.ports[id]) return sea.ports[id];
    const land = place(id);
    if (!land) return null;
    const data = rules.ports[id], cell = floats ? nearestWater(sea, land.x, land.z, true) ?? nearestWater(sea, land.x, land.z) : null;
    if (floats && !cell) return null;
    const quay = cell ? {x: (cell.i + 0.5) * c, z: (cell.j + 0.5) * c} : land;
    return sea.ports[id] = {id, label: land.label ?? id, kind: data && typeof data !== "string" ? data.kind : "mouillage", depth: data && typeof data !== "string" ? data.depth : Infinity,
      x: quay.x, z: quay.z, landX: land.x, landZ: land.z};
  };
  /** A point of open water `metres` off a port, `turn` radians away from the line that runs from the land to the quay. */
  const offshore = (port: IslesSeaPortV1, metres: number, turn: number, salt: number): {x: number; z: number} => {
    const dx = port.x - port.landX, dz = port.z - port.landZ, base = Math.hypot(dx, dz) > 1 ? Math.atan2(dx, dz) : hash(seed, salt, 7, 1) * TAU;
    for (let k = 0; k < 24; k++) {
      // Further tries turn a little more to each side and come closer in.
      const angle = base + turn + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, reach = metres * Math.pow(0.9, Math.floor(k / 6));
      const p = {x: port.x + Math.sin(angle) * reach, z: port.z + Math.cos(angle) * reach};
      if (!floats || (wideWater(sea, Math.floor(p.x / c), Math.floor(p.z / c)) && islesSeaRouteV1(sea, port, p))) return p;
    }
    return {x: port.x + Math.sin(base) * c, z: port.z + Math.cos(base) * c};
  };
  /** The boats of the fleet, one at a time, in the order of the data. */
  function* boats(): Generator<void, void, void> {
    for (const [g, group] of rules.fleet.entries()) {
      const spec = rules.boats[group.boat], family = spec && rules.families[spec.family];
      if (!spec || !family) throw new Error("Bateau ou famille inconnus : " + group.boat + " (" + group.id + ")");
      const smuggler = group.home === "large", anchor = portOf(smuggler ? group.to ?? "" : group.home), spread = (group.spreadDegrees ?? 0) * Math.PI / 180;
      if (!anchor) continue;
      for (let index = 0; index < group.count; index++) {
        const routes: IslesSeaPathV1[] = [], ways = spec.family === "garde-côtes" ? Math.max(1, family.sectors ?? 1) : 1;
        for (let w = 0; w < ways; w++) {
          const share = ways > 1 ? (w + 0.5) / ways : group.count > 1 ? (index + 0.5) / group.count : 0.5;
          const dest = !smuggler && group.to && group.to !== "large" ? portOf(group.to) : null;
          if (!smuggler && group.to && group.to !== "large" && !dest) continue;
          const far = dest ?? offshore(anchor, group.offshoreMeters ?? 2000, (share - 0.5) * spread, g * 31 + index);
          const way = smuggler ? islesSeaRouteV1(sea, far, anchor) : islesSeaRouteV1(sea, anchor, far);
          if (way && way[way.length - 1].s > 0) routes.push(way);
        }
        if (routes.length) sea.crafts.push({id: group.id + "#" + (index + 1), group: group.id, index, count: group.count, type: group.boat, spec, family: spec.family, home: group.home,
          to: group.to && group.to !== "large" ? group.to : null, tour: !!group.tour, routes});
        yield;
      }
    }
  }
  const pending = boats();
  let done = false;
  return {sea, step(budgetMs, now = () => performance.now()) {
    if (done) return true;
    const until = now() + budgetMs;
    do { if (pending.next().done) { done = true; break; } } while (now() < until);
    return done;
  }};
}

const stateAt = (sea: IslesSeaV1, env: IslesSeaEnvV1, t: number, at: {x: number; z: number}) => islesSeaStateV1(sea.rules, env.weatherAt(t, at));
function fair(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, t: number, at: {x: number; z: number}): boolean {
  const family = sea.rules.families[craft.family], now = stateAt(sea, env, t, at);
  return now.state <= family.maxSeaState && now.visibility >= (family.minVisibility ?? 0);
}
const tideOf = (sea: IslesSeaV1, env: IslesSeaEnvV1, t: number) => env.tideAt ? env.tideAt(t) : islesTideV1(sea.rules.tide, t).height;
/** Whether the water in a port carries a boat at a time (its draught plus the clearance under the keel). */
function carries(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, port: IslesSeaPortV1 | undefined, t: number): boolean {
  return !port || !sea.rules.families[craft.family].needsTide || port.depth + tideOf(sea, env, t) >= craft.spec.draft + sea.rules.underKeelMeters;
}
/** First time from `t` at which the port carries the boat; after the longest wait of the data the boat goes anyway. */
function afterTide(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, port: IslesSeaPortV1 | undefined, t: number): number {
  for (let wait = 0; wait < sea.rules.tideWaitHours; wait += 0.1) if (carries(sea, env, craft, port, t + wait)) return t + wait;
  return t + sea.rules.tideWaitHours;
}

/** Writes the legs of an outing one after the other. */
function writer(craft: IslesSeaCraftV1, route: IslesSeaPathV1, start: number) {
  const legs: IslesSeaLegV1[] = [], log: IslesSeaEventV1[] = [];
  let t = start;
  const note = (type: string, port: string | null, text: string) => log.push({at: t, boat: craft.id, type, port, text: craft.spec.label + " : " + text});
  return {
    now: () => t, note,
    sail(activity: string, s0: number, s1: number, speed: number) { const hours = Math.abs(s1 - s0) / speed / 3600; if (hours > 0) legs.push({t0: t, t1: t + hours, activity, route, s0, s1, turns: 0, port: null}); t += hours; },
    stay(activity: string, s: number, until: number, port: string | null, turns = 0) { if (until > t) { legs.push({t0: t, t1: until, activity, route, s0: s, s1: s, turns, port}); t = until; } },
    done: (): IslesSeaPlanV1 => ({start, end: t, legs, log}),
  };
}

/** An outing from the home port to the far point of a way and back: tide to leave, the way out, `work` hours there, the
 * way back, the roadstead until the tide lets the boat in. Null when the weather, the forecast, the tide or the night keep it in port. */
function outing(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, route: IslesSeaPathV1, nominal: number, work: number, working: string, circles: boolean): IslesSeaPlanV1 | null {
  const R = sea.rules, family = R.families[craft.family], home = sea.ports[craft.home], far = sea.ports[craft.to ?? ""], length = route[route.length - 1].s, day = Math.floor(nominal / 24) * 24;
  if (!fair(sea, env, craft, nominal, route[0])) return null;
  const now = stateAt(sea, env, nominal, route[0]);
  const speed = craft.spec.speed * (family.weatherSpeed[now.state] ?? 1) * (now.visibility < (family.fogBelowVisibility ?? 0) ? family.fogSpeed ?? 1 : 1);
  const leave = afterTide(sea, env, craft, home, nominal), road = length > 3 * R.roadsteadMeters ? R.roadsteadMeters : 0, way = length / speed / 3600;
  let until = leave + way + work;
  // The forecast: back in port before the first block of weather the family does not sail in.
  for (let block = (Math.floor(leave / R.weatherBlockHours) + 1) * R.weatherBlockHours; block < until + way; block += R.weatherBlockHours) {
    if (!fair(sea, env, craft, block, route[0])) { until = Math.min(until, block - way - R.forecastMarginHours); break; }
  }
  if (!family.night) until = Math.min(until, day + R.daylightHours[1] - way);
  if (until < leave + way + (work > 0 ? 0.2 : 0) || (!family.night && leave < day + R.daylightHours[0])) return null;
  const w = writer(craft, route, leave);
  w.note("depart", craft.home, "appareille");
  w.sail("en route", 0, far ? length - road : length, speed);
  if (far) { w.stay("en rade, attend la marée", length - road, afterTide(sea, env, craft, far, w.now()), null); w.sail("entre au port", length - road, length, speed); w.note("arrivee", far.id, "accoste"); }
  const spent = w.now() - (leave + way), turns = circles ? Math.max(1, Math.round((until - w.now()) * 3600 * craft.spec.workSpeed / (TAU * R.workRadiusMeters))) : 0;
  w.stay(working, length, until + Math.max(0, spent), far ? far.id : null, turns);
  if (far) { w.stay("à quai, attend la marée", length, afterTide(sea, env, craft, far, w.now()), far.id); w.note("depart", far.id, "appareille"); }
  w.sail("rentre", length, road, speed);
  w.stay("en rade, attend la marée", road, afterTide(sea, env, craft, home, w.now()), null);
  w.sail("entre au port", road, 0, speed);
  w.note("arrivee", craft.home, "accoste");
  return w.done();
}

/** Period and phase (hours) of the outings of a boat: one a day, one per freight rotation, per patrol or per tour. */
function rhythm(sea: IslesSeaV1, craft: IslesSeaCraftV1): {period: number; phase: number} {
  const family = sea.rules.families[craft.family], R = sea.rules;
  if (craft.family === "fret") {
    const every = family.everyHours ?? 8, length = craft.routes[0][craft.routes[0].length - 1].s, slow = Math.min(...family.weatherSpeed.slice(0, family.maxSeaState + 1), 1) * (family.fogSpeed ?? 1);
    const period = Math.ceil((2 * length / (craft.spec.speed * slow) / 3600 + 2 * (family.berthHours ?? 1) + (family.needsTide ? 4 * R.tideWaitHours : 0) + 2 * R.weatherBlockHours) / every) * every;
    return {period, phase: craft.index * period / craft.count};
  }
  if (craft.family === "garde-côtes") { const period = family.patrolEveryHours ?? 6; return {period, phase: hash(sea.seed, craft.index, craft.group.length, 3) * period}; }
  if (craft.tour) return {period: family.tourEveryHours ?? 2, phase: 0};
  return {period: 24, phase: 0};
}

/** The outing number `k` of a boat (see `rhythm`), or null when it stays in port (or, for a smuggler, does not come). Remembered. */
function planOf(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, k: number): IslesSeaPlanV1 | null {
  const key = craft.id + "|" + k, known = sea.memo.get(key);
  if (known !== undefined) return known as IslesSeaPlanV1 | null;
  if (sea.memo.size > 4000) sea.memo.clear();
  const R = sea.rules, family = R.families[craft.family], {period, phase} = rhythm(sea, craft), slot = k * period + phase, day = Math.floor(slot / 24);
  const roll = (salt: number) => hash(sea.seed, k, craft.index * 131 + craft.group.length * 7 + craft.group.charCodeAt(craft.group.length - 1), salt);
  let plan: IslesSeaPlanV1 | null = null;
  const rests = family.restDays.includes(((day % 7) + 7) % 7);
  if (rests) plan = null;
  else if (craft.family === "fret") {
    // A storm delays the departure by whole weather blocks, as long as the rotation still fits.
    for (let wait = 0; wait <= R.weatherBlockHours * 2 && !plan; wait += R.weatherBlockHours) plan = outing(sea, env, craft, craft.routes[0], slot + wait, family.berthHours ?? 1, craft.to ? "à quai, manutention" : "au large", false);
  } else if (craft.family === "garde-côtes") plan = outing(sea, env, craft, craft.routes[((k % craft.routes.length) + craft.routes.length) % craft.routes.length], slot, family.stationHours ?? 1, "en surveillance", true);
  else if (craft.tour) { const hour = slot - day * 24, hours = family.tourHours ?? [10, 18]; if (hour >= hours[0] && hour < hours[1]) plan = outing(sea, env, craft, craft.routes[0], slot, family.tourStopHours ?? 0.3, "escale de promenade", false); }
  else if (craft.family === "contrebande") {
    const route = craft.routes[0], length = route[route.length - 1].s, nominal = slot + lerp(family.departHours, roll(1)), cove = route[route.length - 1], now = stateAt(sea, env, nominal, cove);
    const chance = now.visibility < (family.badWeatherBelowVisibility ?? 0) ? family.badWeatherChance ?? 1 : family.runChance ?? 1;
    if (now.state <= family.maxSeaState && roll(2) < chance) {
      const speed = craft.spec.speed * (family.weatherSpeed[now.state] ?? 1), w = writer(craft, route, nominal);
      w.sail("approche, feux éteints", 0, length, speed);
      w.note("arrivee", craft.to, "touche la crique");
      w.stay("décharge dans la crique", length, w.now() + (family.dropHours ?? 0.25), craft.to);
      w.sail("regagne le large, feux éteints", length, 0, speed);
      plan = w.done();
    }
  } else if (roll(3) < (family.sortieChance ?? 1)) {
    const fishing = craft.family === "pêche";
    plan = outing(sea, env, craft, craft.routes[0], slot + lerp(family.departHours, roll(1)), lerp(family.workHours, roll(2)), fishing ? "en pêche" : "au mouillage", fishing);
  }
  sea.memo.set(key, plan);
  return plan;
}

/** The outing of a boat that is under way at a time, or null when it is in port (or away). */
function planAt(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, t: number): IslesSeaPlanV1 | null {
  const {period, phase} = rhythm(sea, craft), k = Math.floor((t - phase) / period);
  for (const n of [k - 1, k]) { const plan = planOf(sea, env, craft, n); if (plan && t >= plan.start && t < plan.end) return plan; }
  return null;
}

interface Fix { x: number; z: number; yaw: number; speed: number; activity: string; port: string | null }
/** Where an outing puts its boat at a time. */
function fixOf(sea: IslesSeaV1, plan: IslesSeaPlanV1, t: number): Fix {
  const leg = plan.legs.find(item => t < item.t1) ?? plan.legs[plan.legs.length - 1], u = Math.min(1, Math.max(0, (t - leg.t0) / (leg.t1 - leg.t0)));
  const at = pointOn(leg.route, leg.s0 + (leg.s1 - leg.s0) * u), hours = leg.t1 - leg.t0;
  if (leg.turns) {
    const r = sea.rules.workRadiusMeters, angle = TAU * leg.turns * u, cx = at.x + Math.cos(at.yaw) * r, cz = at.z - Math.sin(at.yaw) * r;
    return {x: cx - Math.cos(at.yaw + angle) * r, z: cz + Math.sin(at.yaw + angle) * r, yaw: at.yaw + angle, speed: TAU * r * leg.turns / (hours * 3600), activity: leg.activity, port: leg.port};
  }
  const moving = leg.s1 !== leg.s0;
  return {x: at.x, z: at.z, yaw: leg.s1 < leg.s0 ? at.yaw + Math.PI : at.yaw, speed: moving ? Math.abs(leg.s1 - leg.s0) / (hours * 3600) : 0, activity: leg.activity, port: leg.port};
}
/** Where a boat is by its own timetable (no chase): on its outing, or at its quay; null for a smuggler that is not there. */
function regular(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, t: number): Fix | null {
  const plan = planAt(sea, env, craft, t);
  if (plan) return fixOf(sea, plan, t);
  if (craft.home === "large") return null;
  const quay = pointOn(craft.routes[0], 0);
  return {x: quay.x, z: quay.z, yaw: quay.yaw, speed: 0, activity: "à quai", port: craft.home};
}

/** A chase: where the smuggler and the patrol boat are, sample after sample, from the detection to the end. */
interface Chase { at: number; guard: string; smuggler: string; runner: (Fix & {t: number})[]; hunter: (Fix & {t: number})[]; log: IslesSeaEventV1[] }

/** The chase a smuggler's run of day `k` ends in, or null when no patrol boat detects it. Remembered. */
function chaseOf(sea: IslesSeaV1, env: IslesSeaEnvV1, runner: IslesSeaCraftV1, k: number): Chase | null {
  const key = "chase|" + runner.id + "|" + k, known = sea.memo.get(key);
  if (known !== undefined) return known as Chase | null;
  const plan = planOf(sea, env, runner, k), guards = sea.crafts.filter(craft => craft.family === "garde-côtes"), R = sea.rules, step = R.chaseStepSeconds / 3600;
  let chase: Chase | null = null;
  sea.memo.set(key, null);
  if (plan && guards.length) {
    // A patrol boat already chasing an earlier smuggler is not free.
    const earlier = sea.crafts.filter(craft => craft.family === "contrebande" && sea.crafts.indexOf(craft) < sea.crafts.indexOf(runner)).flatMap(craft => [k - 1, k].map(n => chaseOf(sea, env, craft, n)));
    const busy = (id: string, t: number) => earlier.some(other => other && other.guard === id && t >= other.at && t <= other.hunter[other.hunter.length - 1].t);
    let guard: IslesSeaCraftV1 | null = null, at = 0, there: Fix | null = null;
    for (let t = plan.start; t < plan.end && !guard; t += step) {
      const me = fixOf(sea, plan, t), reachOf = (craft: IslesSeaCraftV1) => (R.families[craft.family].radarMeters ?? 0) * stateAt(sea, env, t, me).visibility;
      for (const craft of guards) {
        const fix = busy(craft.id, t) ? null : regular(sea, env, craft, t);
        if (fix && Math.hypot(fix.x - me.x, fix.z - me.z) <= reachOf(craft)) { guard = craft; at = t; there = fix; break; }
      }
    }
    if (guard && there) {
      const rules = R.families[guard.family], weather = stateAt(sea, env, at, there).state, route = runner.routes[0];
      const flee = runner.spec.workSpeed * (R.families[runner.family].weatherSpeed[weather] ?? 1), pursue = guard.spec.workSpeed * (rules.weatherSpeed[weather] ?? 1), c = R.route.cellMeters;
      const leg = plan.legs.find(item => at < item.t1) ?? plan.legs[plan.legs.length - 1];
      let s = leg.s0 + (leg.s1 - leg.s0) * Math.min(1, Math.max(0, (at - leg.t0) / (leg.t1 - leg.t0))), t = at, gx = there.x, gz = there.z, outcome = "";
      const runnerTrack: Chase["runner"] = [], hunterTrack: Chase["hunter"] = [], log: IslesSeaEventV1[] = [];
      const say = (when: number, boat: IslesSeaCraftV1, type: string, text: string) => log.push({at: when, boat: boat.id, type, port: null, text: boat.spec.label + " : " + text});
      say(at, guard, "detection", "écho radar suspect, prend en chasse");
      say(at, runner, "fuite", "repérée, fuit vers le large");
      while (!outcome) {
        const me = pointOn(route, s), dx = me.x - gx, dz = me.z - gz, gap = Math.hypot(dx, dz);
        runnerTrack.push({t, x: me.x, z: me.z, yaw: me.yaw + Math.PI, speed: flee, activity: "en fuite, feux éteints", port: null});
        hunterTrack.push({t, x: gx, z: gz, yaw: Math.atan2(dx, dz), speed: pursue, activity: "en poursuite", port: null});
        if (gap <= (rules.catchMeters ?? 40)) outcome = "pris";
        else if (s <= 0) outcome = "large";
        else if ((t - at) * 3600 >= (rules.maxChaseSeconds ?? 1800)) outcome = "temps";
        else {
          const move = Math.min(gap, pursue * R.chaseStepSeconds), nx = gx + dx / gap * move, nz = gz + dz / gap * move;
          if (sea.floats && !cellFloats(sea, Math.floor(nx / c), Math.floor(nz / c))) outcome = "terre";
          else { gx = nx; gz = nz; s = Math.max(0, s - flee * R.chaseStepSeconds); t += step; }
        }
      }
      const quay = pointOn(guard.routes[0], 0), last = runnerTrack[runnerTrack.length - 1], home = islesSeaRouteV1(sea, {x: gx, z: gz}, quay) ?? toPath([{x: gx, z: gz}, quay]);
      const caught = outcome === "pris";
      if (caught) {
        say(t, guard, "arraisonnement", "arraisonne la vedette");
        t += (rules.boardingSeconds ?? 600) / 3600;
        hunterTrack.push({...hunterTrack[hunterTrack.length - 1], t, speed: 0, activity: "arraisonnement"});
        runnerTrack.push({...last, t, speed: 0, activity: "arraisonnée"});
      } else say(t, guard, "perdu", outcome === "terre" ? "la côte lui barre la route, abandonne la poursuite" : "perd la vedette de vue");
      // Back to the quay; a seized boat is brought along, a boat that got away is gone at the end of its way.
      const speed = guard.spec.speed, begin = t;
      hunterTrack.push({...hunterTrack[hunterTrack.length - 1], t, speed, activity: caught ? "ramène la prise au port" : "rentre de poursuite"});
      if (caught) runnerTrack.push({...runnerTrack[runnerTrack.length - 1], t, speed, activity: "saisie, sous escorte"});
      for (let n = 1; n < home.length; n++) {
        const p = home[n], yaw = Math.atan2(p.x - home[n - 1].x, p.z - home[n - 1].z), when = begin + p.s / speed / 3600;
        hunterTrack[hunterTrack.length - 1].yaw = yaw;
        hunterTrack.push({t: when, x: p.x, z: p.z, yaw, speed, activity: caught ? "ramène la prise au port" : "rentre de poursuite", port: null});
        if (caught) { runnerTrack[runnerTrack.length - 1].yaw = yaw; runnerTrack.push({t: when, x: p.x, z: p.z + runner.spec.length, yaw, speed, activity: "saisie, sous escorte", port: null}); }
      }
      t = hunterTrack[hunterTrack.length - 1].t;
      if (caught) { say(t, runner, "saisie", "saisie, amarrée au quai des garde-côtes"); runnerTrack.push({...runnerTrack[runnerTrack.length - 1], t: t + 12, speed: 0, activity: "saisie à quai", port: guard.home}); }
      // The patrol boat stays at its quay until its timetable has it there too.
      let free = t;
      while (free < t + 12 && planAt(sea, env, guard, free)) free += 0.25;
      hunterTrack.push({t: free, x: quay.x, z: quay.z, yaw: quay.yaw, speed: 0, activity: "à quai", port: guard.home});
      chase = {at, guard: guard.id, smuggler: runner.id, runner: runnerTrack, hunter: hunterTrack, log};
    }
  }
  sea.memo.set(key, chase);
  return chase;
}
function onTrack(track: (Fix & {t: number})[], t: number): Fix {
  let n = 1;
  while (n < track.length - 1 && track[n].t < t) n++;
  const a = track[n - 1], b = track[n] ?? a, u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1, still = a.x === b.x && a.z === b.z;
  return {x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, yaw: a.yaw, speed: still ? 0 : a.speed, activity: still ? b.activity : a.activity, port: still ? b.port : null};
}
/** Every chase that may be going on around a time: the runs of the day and of the day before. */
function chasesAt(sea: IslesSeaV1, env: IslesSeaEnvV1, t: number): Chase[] {
  const day = Math.floor(t / 24), found: Chase[] = [];
  for (const craft of sea.crafts) if (craft.family === "contrebande") for (const k of [day - 1, day]) { const chase = chaseOf(sea, env, craft, k); if (chase) found.push(chase); }
  return found;
}
/** Where a boat is at a time, chases included; null when it is not on the sea. */
function fixAt(sea: IslesSeaV1, env: IslesSeaEnvV1, craft: IslesSeaCraftV1, t: number, chases: Chase[]): Fix | null {
  let mine: Chase | null = null;
  for (const chase of chases) {
    if (t < chase.at) continue;
    if (chase.guard === craft.id && t <= chase.hunter[chase.hunter.length - 1].t) return onTrack(chase.hunter, t);
    if (chase.smuggler === craft.id && (!mine || chase.at > mine.at)) mine = chase;
  }
  if (!mine) return regular(sea, env, craft, t);
  // A smuggler that was seen never finishes its run: it is on the track of the chase, then gone for the night.
  const end = mine.runner[mine.runner.length - 1].t;
  return t <= end ? onTrack(mine.runner, t) : t < end + 6 ? null : regular(sea, env, craft, t);
}

/** Every boat on the sea at a game time (hours), or only those within `around.radius` metres. A smuggler exists only during
 * its run; every other boat is at sea or at its quay. */
export function islesSeaBoatsAtV1(sea: IslesSeaV1, env: IslesSeaEnvV1, hours: number, around?: {x: number; z: number; radius: number}): IslesSeaBoatV1[] {
  const boats: IslesSeaBoatV1[] = [], chases = chasesAt(sea, env, hours), [dawn, dusk] = sea.rules.daylightHours, hour = ((hours % 24) + 24) % 24;
  for (const craft of sea.crafts) {
    const fix = fixAt(sea, env, craft, hours, chases);
    if (!fix || (around && Math.hypot(fix.x - around.x, fix.z - around.z) > around.radius)) continue;
    const now = stateAt(sea, env, hours, fix), spec = craft.spec, dark = hour < dawn || hour >= dusk;
    boats.push({id: craft.id, lineId: craft.group, kind: spec.model, cls: "mer", x: fix.x, y: 0, z: fix.z, yaw: Math.atan2(Math.sin(fix.yaw), Math.cos(fix.yaw)), speed: fix.speed, stopped: fix.speed === 0,
      stopId: fix.port, nextStopId: fix.port ?? craft.to ?? craft.home, length: spec.length, width: spec.width, height: spec.height, reverse: false,
      family: craft.family, boat: craft.type, label: spec.label, activity: fix.activity, lights: craft.family !== "contrebande" && (dark || now.visibility < 0.6),
      horn: craft.family !== "contrebande" && fix.speed > 0 && now.visibility < (sea.rules.families.fret?.fogBelowVisibility ?? 0.3)});
  }
  return boats;
}

/** The outing of a boat that is going on at a time (legs and log), for the harbour board and the tests; null in port. */
export function islesSeaPlanAtV1(sea: IslesSeaV1, env: IslesSeaEnvV1, boatId: string, hours: number): IslesSeaPlanV1 | null {
  const craft = sea.crafts.find(item => item.id === boatId);
  return craft ? planAt(sea, env, craft, hours) : null;
}

/** The log of the sea between two game times, in order: departures and arrivals (with their port), detections, chases,
 * boardings. A harbour board keeps the lines of its port; the radio and the interface read the rest. */
export function islesSeaLogV1(sea: IslesSeaV1, env: IslesSeaEnvV1, fromHours: number, toHours: number): IslesSeaEventV1[] {
  const lines: IslesSeaEventV1[] = [], seen = new Set<Chase>();
  for (const craft of sea.crafts) {
    const {period, phase} = rhythm(sea, craft);
    for (let k = Math.floor((fromHours - phase) / period) - 1; k * period + phase <= toHours; k++) {
      const plan = planOf(sea, env, craft, k), chase = craft.family === "contrebande" ? chaseOf(sea, env, craft, k) : null;
      // A run cut short by a chase keeps only what happened before the detection.
      for (const line of plan?.log ?? []) if (line.at >= fromHours && line.at < toHours && (!chase || line.at < chase.at)) lines.push(line);
      if (chase && !seen.has(chase)) { seen.add(chase); for (const line of chase.log) if (line.at >= fromHours && line.at < toHours) lines.push(line); }
    }
  }
  return lines.sort((a, b) => a.at - b.at || (a.boat < b.boat ? -1 : 1));
}
