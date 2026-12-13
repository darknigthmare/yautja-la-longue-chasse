/** The Isles V1 · road traffic on an abstract road graph (app/game/data/islesTrafficV1.json, key `road`).
 * Private cars, vans, taxis, motorbikes and lorries drive on the lanes of a graph of streets: a node is a junction, a segment
 * is a street between two junctions, and each segment gives one lane in each direction (traffic keeps to the right).
 * The rules are those of a real street:
 *  - traffic lights with two phases, an amber sized on the approach speed and an all-red clearance; the lights of one street
 *    are offset by their position, so a whole street turns green in a wave;
 *  - give way signs, priority to the right, left turns that wait for oncoming traffic, and nobody enters a junction it cannot leave;
 *  - a pedestrian engaged on a crossing has priority: a vehicle stops at the line before it;
 *  - a safe distance: a vehicle never drives faster than the speed from which it can stop behind what is ahead of it;
 *  - parking in real places (kerbside parallel parking, bays, car parks), with a manoeuvre that blocks the lane;
 *  - accidents: report on the spot, or call, emergency vehicle by the road, intervention, tow; the lane stays cut, a queue forms,
 *    drivers honk and those who come choose another street.
 * Pure and deterministic: the random generator is the seed kept in the state, the time is the sum of the steps given.
 * Positions are world metres; yaw follows islesMovementV1 (`atan2(dx, dz)`), and the right of a heading is the one of
 * islesTransportV1 (`x + cos(yaw)`, `z - sin(yaw)`), times `keepSide`. The map is read by islesTrafficMapV1.ts. */

/** How a junction is ruled: lights, give way (the segments that are not `major` yield), priority to the right, or nothing
 * (a bend, a dead end, a gate of the area). */
export type IslesTrafficControlV1 = "feux" | "cedez" | "droite" | "libre";
/** Colour of a light for one approach. */
export type IslesTrafficLightV1 = "vert" | "orange" | "rouge";
/** How a vehicle stands in its place. */
export type IslesTrafficPlaceKindV1 = "créneau" | "épi" | "bataille" | "parking";

/** One vehicle type of the data file (metres, m/s²); `share` is its weight in the traffic, 0 for service vehicles. */
export interface IslesTrafficVehicleTypeV1 { label: string; model: string; length: number; width: number; height: number; speedFactor: number; accel: number; brake: number; share: number }

/** The `road` section of islesTrafficV1.json. */
export interface IslesTrafficRoadRulesV1 {
  /** Longest step of the simulation (s): a longer step is cut, at most `maxSubsteps` times. */
  stepSeconds: number; maxSubsteps: number;
  /** 1: the right of the heading as islesTransportV1 gives it; -1 mirrors every lane, kerb and priority. */
  keepSide: number;
  /** Bumper to bumper distance kept when stopped. */
  minGapMeters: number;
  defaultSpeedKmh: number; defaultWidthMeters: number;
  types: Record<string, IslesTrafficVehicleTypeV1>;
  signals: {cycleSeconds: number; amberSeconds: number; allRedSeconds: number; amberMarginSeconds: number; comfortBrake: number; waveSpeed: number; walkClearSeconds: number; headSetbackMeters: number};
  junction: {setbackMarginMeters: number; deadEndSetbackMeters: number; gapAcceptSeconds: number; creepSpeed: number; deadlockSeconds: number; lookMarginMeters: number;
    turnShares: Record<string, number>; indicatorMeters: number};
  crossings: {halfDepthMeters: number; stopBeforeMeters: number; kerbMarginMeters: number};
  parking: {seekChance: number; initialOccupancy: number; dwellSeconds: [number, number]; manoeuvreSeconds: Record<string, number>; noParkingNearCrossingMeters: number;
    noParkingNearJunctionMeters: number; noParkingNearBusStopMeters: number; placeLengthMeters: number; kerbInsetMeters: number; pullOutGapSeconds: number};
  accidents: {perVehicleHour: number; seriousShare: number; rearEndMeters: number; constatSeconds: number; callSeconds: number; maxResponseSeconds: number; arrivalMeters: number;
    interventionSeconds: number; towSeconds: number; jamVehicles: number; honkSeconds: number};
  weather: Record<string, {speed: number; grip: number} | string>;
  density: {perLaneKm: number[]; maxVehicles: number};
  external: {brake: number; marginMeters: number; lateralMeters: number};
}

/** A junction, a bend or an end of street. A `gate` is where the area ends: vehicles come in and go out there.
 * `service: "secours"` marks where emergency vehicles leave from (a fire station, a hospital); failing that they come by a gate. */
export interface IslesTrafficNodeSourceV1 { id: string; x: number; z: number; control?: IslesTrafficControlV1; gate?: boolean; service?: string }
/** A parking place or a bus stop on a segment: `at` metres from node `a`, on the kerb of the lane that runs `ab` (a to b) or `ba`.
 * A place of `capacity` above 1 is the entrance of a car park. */
export interface IslesTrafficPlaceSourceV1 { at: number; side: "ab" | "ba"; kind?: IslesTrafficPlaceKindV1; capacity?: number }
export interface IslesTrafficBusStopSourceV1 { id: string; at: number; side: "ab" | "ba" }
/** A street between two nodes. `width` is the whole carriageway (m), `speedLimit` is in km/h, `crossings` are the pedestrian
 * crossings (metres from `a`), `street` names the street the segment belongs to (for the map and the signs). */
export interface IslesTrafficSegmentSourceV1 { id: string; a: string; b: string; street?: string; width?: number; speedLimit?: number; major?: boolean; oneWay?: boolean;
  /** The kerb lanes are kept for parking: traffic drives in the middle. */
  kerbParking?: boolean;
  crossings?: number[]; places?: IslesTrafficPlaceSourceV1[]; busStops?: IslesTrafficBusStopSourceV1[] }
/** A road graph as the map adapter or a level designer gives it. */
export interface IslesTrafficGraphSourceV1 { nodes: IslesTrafficNodeSourceV1[]; segments: IslesTrafficSegmentSourceV1[] }

/** A pedestrian crossing seen from one lane: `at` is its middle along the lane, `line` where a vehicle stops before it. */
export interface IslesTrafficCrossingV1 { id: string; at: number; line: number }
/** One lane: a direction of a segment. `s` runs from 0 at node `from` to `length` at node `to`; a vehicle stops at `stopLine`
 * before the junction, and the first `entry` metres are inside the junction it comes from. */
export interface IslesTrafficEdgeV1 {
  index: number; id: string; segment: string; street: string; from: number; to: number;
  ax: number; az: number; dx: number; dz: number; length: number;
  /** Speed limit (m/s), width of the whole carriageway, distance from the middle of the street to the middle of the lane. */
  speed: number; width: number; offset: number;
  setback: number; entry: number; stopLine: number;
  /** Phase of the lights the lane belongs to at its end: 0 for a north-south lane, 1 for an east-west one. */
  group: 0 | 1;
  major: boolean; reverse: number;
  crossings: IslesTrafficCrossingV1[]; places: number[]; busStops: {id: string; at: number}[];
}
export interface IslesTrafficNodeV1 { index: number; id: string; x: number; z: number; control: IslesTrafficControlV1; gate: boolean; service: string | null;
  ins: number[]; outs: number[]; setback: number;
  /** Lights: seconds of green and amber of each phase, and the offset of the cycle (the green wave). */
  green: number; amber: number; offset: number }
/** A parking place with its world position: where the middle of the parked vehicle stands, and its heading. */
export interface IslesTrafficPlaceV1 { index: number; id: string; edge: number; at: number; kind: IslesTrafficPlaceKindV1; capacity: number; x: number; z: number; yaw: number }
/** A crossing of the graph, for the people: its middle, the heading of the street and its half sizes along and across the street. */
export interface IslesTrafficCrossingZoneV1 { id: string; x: number; z: number; dx: number; dz: number; halfAlong: number; halfAcross: number }
/** The compiled graph. Plain data, plus a private memo of the movements that cross each other in a junction. */
export interface IslesTrafficGraphV1 { nodes: IslesTrafficNodeV1[]; edges: IslesTrafficEdgeV1[]; places: IslesTrafficPlaceV1[]; crossings: IslesTrafficCrossingZoneV1[];
  /** Total length of the lanes (km), and how many places of the source broke a parking rule and were left out. */
  laneKm: number; droppedPlaces: number; side: number; conflicts: Map<number, boolean> }

/** A vehicle on a lane. `s` is its front bumper along the lane `edge`. */
export interface IslesTrafficVehicleV1 {
  id: string; type: string; length: number; edge: number; s: number; v: number;
  /** The lane it takes at the next junction (-1: it leaves the area), and the lane it came from (-1 once clear of the junction). */
  next: number; from: number;
  /** Seconds stopped at a stop line, and seconds stopped anywhere. */
  wait: number; idle: number;
  /** Why it is held at its stop line: 0 nothing, 1 a red light, a busy junction or no room beyond, 2 it gives way. */
  hold: 0 | 1 | 2;
  /** Index of the parking place it drives to, or -1; seconds of manoeuvre left. */
  target: number; busy: number;
  /** Id of the accident it is part of (as a wreck or as the emergency vehicle on the spot). */
  crash: string | null;
  siren: boolean;
  /** Lanes still to take, for a vehicle that goes somewhere (an emergency vehicle). */
  route: number[] | null;
  honked: boolean; hard: boolean; braking: boolean;
}
export interface IslesTrafficParkedV1 { id: string; type: string; until: number }
export type IslesTrafficAccidentPhaseV1 = "constat" | "appel" | "secours-en-route" | "intervention" | "depannage";
export interface IslesTrafficAccidentV1 { id: string; edge: number; at: number; x: number; z: number; vehicles: string[]; serious: boolean; phase: IslesTrafficAccidentPhaseV1;
  /** Game time (s) at which the phase ends. */
  until: number; responder: string | null; jam: boolean }
/** The whole traffic at one instant. Serialisable as it is. */
export interface IslesTrafficStateV1 { time: number; seed: number; serial: number; vehicles: IslesTrafficVehicleV1[]; parked: Record<string, IslesTrafficParkedV1[]>; accidents: IslesTrafficAccidentV1[] }

/** What happened during a step, for the sound, the people around and the interface. Texts are for the player. */
export type IslesTrafficEventV1 =
  | {type: "accident"; id: string; x: number; z: number; serious: boolean; vehicles: string[]; text: string}
  | {type: "appel-secours" | "secours-en-route" | "secours-sur-place" | "depannage" | "voie-degagee"; id: string; x: number; z: number; text: string}
  | {type: "bouchon"; id: string; x: number; z: number; vehicles: number; text: string}
  | {type: "klaxon" | "freinage-urgence" | "stationne" | "depart"; vehicle: string; x: number; z: number};

/** A vehicle the traffic does not drive (a bus or a lorry of the timetable): an obstacle on its lane. */
export interface IslesTrafficExternalV1 { id: string; x: number; z: number; yaw: number; length: number; speed: number }
/** What the world gives to a step. `weather` is a weather type id; `target` the number of vehicles wanted on the lanes. */
export interface IslesTrafficInputV1 { pedestrians?: readonly {x: number; z: number}[]; obstacles?: readonly IslesTrafficExternalV1[]; weather?: string; target?: number }

/** A vehicle as the scene draws it (the shape of a transport vehicle: `lineId` and `kind` let it carry a crew). */
export interface IslesTrafficViewV1 { id: string; lineId: string; kind: string; type: string; x: number; y: number; z: number; yaw: number; speed: number; length: number; width: number; height: number;
  braking: boolean; indicator: "gauche" | "droite" | null; hazard: boolean; siren: boolean; parked: boolean }
/** One light head: at the stop line, on the kerb to the right of its lane, facing the traffic that comes. `walk` is the
 * pedestrian light of the crossing of that arm. */
export interface IslesTrafficSignalHeadV1 { node: string; edge: string; x: number; z: number; yaw: number; light: IslesTrafficLightV1; walk: boolean }

const EPS = 1e-6;
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** One draw in [0, 1[ from a seed that the caller keeps and advances (mulberry32). */
function draw(box: {seed: number}): number {
  box.seed = (box.seed + 0x6D2B79F5) | 0;
  let t = box.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Compiles a source graph: two lanes per segment, the stop lines, the phases of the lights and the places that respect the
 * parking rules (none within 5 m of a crossing or of a junction, none at a bus stop). Throws on a segment whose nodes are missing. */
export function createIslesTrafficGraphV1(source: IslesTrafficGraphSourceV1, rules: IslesTrafficRoadRulesV1): IslesTrafficGraphV1 {
  const side = rules.keepSide < 0 ? -1 : 1, J = rules.junction, P = rules.parking, C = rules.crossings;
  const byId = new Map<string, number>();
  const nodes: IslesTrafficNodeV1[] = source.nodes.map((n, index) => { byId.set(n.id, index);
    return {index, id: n.id, x: n.x, z: n.z, control: "libre" as IslesTrafficControlV1, gate: !!n.gate, service: n.service ?? null, ins: [], outs: [], setback: 0, green: 0, amber: 0, offset: 0}; });
  const degree = nodes.map(() => 0), widest = nodes.map(() => 0);
  for (const seg of source.segments) {
    const a = byId.get(seg.a), b = byId.get(seg.b);
    if (a === undefined || b === undefined || a === b) throw new Error("Segment de rue sans ses deux carrefours : " + seg.id);
    const width = seg.width ?? rules.defaultWidthMeters;
    for (const n of [a, b]) { degree[n]++; widest[n] = Math.max(widest[n], width); }
  }
  nodes.forEach((node, i) => {
    node.setback = degree[i] >= 3 ? widest[i] / 2 + J.setbackMarginMeters : degree[i] === 2 ? widest[i] / 2 : J.deadEndSetbackMeters;
    node.control = degree[i] >= 3 ? source.nodes[i].control ?? "droite" : "libre";
  });
  const edges: IslesTrafficEdgeV1[] = [], places: IslesTrafficPlaceV1[] = [], crossings: IslesTrafficCrossingZoneV1[] = [];
  let droppedPlaces = 0, laneKm = 0;
  for (const seg of source.segments) {
    const a = nodes[byId.get(seg.a)!], b = nodes[byId.get(seg.b)!], length = Math.hypot(b.x - a.x, b.z - a.z);
    if (!(length > 0)) throw new Error("Segment de rue de longueur nulle : " + seg.id);
    const width = seg.width ?? rules.defaultWidthMeters, speed = (seg.speedLimit ?? rules.defaultSpeedKmh) / 3.6;
    const driven = seg.kerbParking ? Math.max(width / 2 - 2 * P.kerbInsetMeters, width / 4) : width / 2, offset = seg.oneWay ? 0 : driven / 2;
    const ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
    const marks = (seg.crossings ?? []).filter(at => at > 0 && at < length).sort((p, q) => p - q);
    marks.forEach((at, i) => crossings.push({id: seg.id + "#" + i, x: a.x + ux * at, z: a.z + uz * at, dx: ux, dz: uz, halfAlong: C.halfDepthMeters, halfAcross: width / 2 + C.kerbMarginMeters}));
    const first = edges.length;
    for (const dir of seg.oneWay ? ["ab"] as const : ["ab", "ba"] as const) {
      const from = dir === "ab" ? a : b, to = dir === "ab" ? b : a, dx = dir === "ab" ? ux : -ux, dz = dir === "ab" ? uz : -uz;
      const setback = Math.min(to.setback, length * 0.4), entry = Math.min(from.setback, length * 0.4), index = edges.length;
      const along = (at: number) => dir === "ab" ? at : length - at;
      const edge: IslesTrafficEdgeV1 = {index, id: seg.id + (dir === "ab" ? ">" : "<"), segment: seg.id, street: seg.street ?? seg.id, from: from.index, to: to.index,
        ax: from.x, az: from.z, dx, dz, length, speed, width, offset, setback, entry, stopLine: length - setback, group: Math.abs(dx) > Math.abs(dz) ? 1 : 0, major: !!seg.major, reverse: -1,
        crossings: marks.map((at, i) => ({id: seg.id + "#" + i, at: along(at), line: Math.max(0, along(at) - C.halfDepthMeters - C.stopBeforeMeters)})).sort((p, q) => p.at - q.at),
        places: [], busStops: (seg.busStops ?? []).filter(stop => stop.side === dir).map(stop => ({id: stop.id, at: along(stop.at)}))};
      edges.push(edge); from.outs.push(index); to.ins.push(index); laneKm += length / 1000;
      for (const place of seg.places ?? []) {
        if (place.side !== dir) continue;
        const at = along(place.at), kind = place.kind ?? ((place.capacity ?? 1) > 1 ? "parking" : "créneau");
        const bad = at < entry + P.noParkingNearJunctionMeters || at > edge.stopLine - P.noParkingNearJunctionMeters
          || edge.crossings.some(c => Math.abs(c.at - at) < C.halfDepthMeters + P.noParkingNearCrossingMeters)
          || edge.busStops.some(stop => Math.abs(stop.at - at) < P.noParkingNearBusStopMeters);
        if (bad) { droppedPlaces++; continue; }
        // The parked vehicle stands behind `at` (where the front bumper stops), against the kerb to the right of the lane.
        const kerb = width / 2 - P.kerbInsetMeters + (kind === "créneau" ? 0 : P.placeLengthMeters / 2), middle = at - (kind === "créneau" ? P.placeLengthMeters / 2 : 1);
        const heading = Math.atan2(dx, dz) - side * (kind === "épi" ? Math.PI / 4 : kind === "bataille" || kind === "parking" ? Math.PI / 2 : 0);
        edge.places.push(places.length);
        places.push({index: places.length, id: edge.id + "@" + Math.round(at * 10) / 10, edge: index, at, kind, capacity: Math.max(1, place.capacity ?? 1),
          x: from.x + dx * middle + side * dz * kerb, z: from.z + dz * middle - side * dx * kerb, yaw: heading});
      }
    }
    if (!seg.oneWay) { edges[first].reverse = first + 1; edges[first + 1].reverse = first; }
  }
  const S = rules.signals, half = S.cycleSeconds / 2;
  for (const node of nodes) {
    if (node.control !== "feux") continue;
    const fastest = node.ins.reduce((best, i) => Math.max(best, edges[i].speed), 0);
    node.amber = Math.max(S.amberSeconds, fastest / (2 * S.comfortBrake) + S.amberMarginSeconds);
    node.green = half - node.amber - S.allRedSeconds;
    if (!(node.green > 0)) throw new Error("Cycle de feux trop court au carrefour " + node.id);
    node.offset = mod((node.x + node.z) / S.waveSpeed, S.cycleSeconds);
  }
  return {nodes, edges, places, crossings, laneKm, droppedPlaces, side, conflicts: new Map()};
}

function lightOf(node: IslesTrafficNodeV1, group: number, time: number, rules: IslesTrafficRoadRulesV1): IslesTrafficLightV1 {
  const cycle = rules.signals.cycleSeconds, local = mod(time - node.offset - group * cycle / 2, cycle);
  return local < node.green ? "vert" : local < node.green + node.amber ? "orange" : "rouge";
}
/** Seconds until the light of a phase turns green again (0 when it is green). */
function untilGreen(node: IslesTrafficNodeV1, group: number, time: number, rules: IslesTrafficRoadRulesV1): number {
  const cycle = rules.signals.cycleSeconds, local = mod(time - node.offset - group * cycle / 2, cycle);
  return local < node.green ? 0 : cycle - local;
}

/** Colour of the light a lane faces at its end, at a game time (seconds). Green for a lane that ends without lights. */
export function islesTrafficLightV1(graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, edgeId: string, time: number): IslesTrafficLightV1 {
  const edge = graph.edges.find(item => item.id === edgeId);
  if (!edge) throw new Error("Voie inconnue : " + edgeId);
  const node = graph.nodes[edge.to];
  return node.control === "feux" ? lightOf(node, edge.group, time, rules) : "vert";
}

/** Every light head of the graph at a game time: where it stands, which way it faces and what it shows. The heads of a
 * street all stand at their stop line on the right kerb, so they line up along it. */
export function islesTrafficSignalsV1(graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, time: number): IslesTrafficSignalHeadV1[] {
  const heads: IslesTrafficSignalHeadV1[] = [];
  for (const node of graph.nodes) {
    if (node.control !== "feux") continue;
    for (const i of node.ins) {
      const e = graph.edges[i], kerb = e.width / 2 + rules.signals.headSetbackMeters, light = lightOf(node, e.group, time, rules);
      heads.push({node: node.id, edge: e.id, x: e.ax + e.dx * e.stopLine + graph.side * e.dz * kerb, z: e.az + e.dz * e.stopLine - graph.side * e.dx * kerb,
        yaw: Math.atan2(-e.dx, -e.dz), light, walk: light === "rouge" && untilGreen(node, e.group, time, rules) >= rules.signals.walkClearSeconds});
    }
  }
  return heads;
}

/** Vehicles wanted on the lanes of a graph at an hour of the day (0 to 24): the density of the hour times the lane length. */
export function islesTrafficTargetV1(graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, hour: number): number {
  const table = rules.density.perLaneKm, per = table[Math.floor(mod(hour, 24)) % table.length] ?? 0;
  return Math.min(rules.density.maxVehicles, Math.round(per * graph.laneKm));
}

const rightX = (g: IslesTrafficGraphV1, e: IslesTrafficEdgeV1) => g.side * e.dz, rightZ = (g: IslesTrafficGraphV1, e: IslesTrafficEdgeV1) => -g.side * e.dx;
/** Where a lane enters the junction at its end, and where it leaves the junction at its start. */
const entryPoint = (g: IslesTrafficGraphV1, e: IslesTrafficEdgeV1) => ({x: e.ax + e.dx * e.stopLine + rightX(g, e) * e.offset, z: e.az + e.dz * e.stopLine + rightZ(g, e) * e.offset});
const exitPoint = (g: IslesTrafficGraphV1, e: IslesTrafficEdgeV1) => ({x: e.ax + e.dx * e.entry + rightX(g, e) * e.offset, z: e.az + e.dz * e.entry + rightZ(g, e) * e.offset});

/** Whether two movements through a junction (lane in, lane out) cross or merge. Two vehicles of the same lane follow each other. */
function conflict(g: IslesTrafficGraphV1, in1: number, out1: number, in2: number, out2: number): boolean {
  if (in1 === in2) return false;
  if (out1 === out2) return true;
  const n = g.edges.length, key = ((in1 * n + out1) * n + in2) * n + out2, known = g.conflicts.get(key);
  if (known !== undefined) return known;
  const a = entryPoint(g, g.edges[in1]), b = exitPoint(g, g.edges[out1]), c = entryPoint(g, g.edges[in2]), d = exitPoint(g, g.edges[out2]);
  const turn = (p: {x: number; z: number}, q: {x: number; z: number}, r: {x: number; z: number}) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  const crosses = turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
  g.conflicts.set(key, crosses);
  return crosses;
}
/** -1 a left turn, 1 a right turn, 0 straight on, 2 a U-turn. */
function turnOf(g: IslesTrafficGraphV1, eIn: IslesTrafficEdgeV1, eOut: IslesTrafficEdgeV1): number {
  if (eOut.index === eIn.reverse) return 2;
  const across = eOut.dx * rightX(g, eIn) + eOut.dz * rightZ(g, eIn);
  return across < -0.5 ? -1 : across > 0.5 ? 1 : 0;
}
/** Who goes first among movements that cross: a major road before a road that gives way, and a left or U-turn after the rest. */
function rank(g: IslesTrafficGraphV1, node: IslesTrafficNodeV1, eIn: IslesTrafficEdgeV1, eOut: IslesTrafficEdgeV1): number {
  const turn = turnOf(g, eIn, eOut);
  return (node.control === "cedez" && eIn.major ? 2 : 1) - (turn === -1 ? 0.5 : turn === 2 ? 0.75 : 0);
}
/** Whether the lane `other` reaches the junction from the right of the lane `me`. */
const fromRight = (g: IslesTrafficGraphV1, me: IslesTrafficEdgeV1, other: IslesTrafficEdgeV1) => other.dx * rightX(g, me) + other.dz * rightZ(g, me) < -0.3;

/** The mutable copy a step works on. Lanes are sorted from the front vehicle to the last. */
interface Work {
  g: IslesTrafficGraphV1; rules: IslesTrafficRoadRulesV1; time: number; box: {seed: number}; serial: number;
  lanes: IslesTrafficVehicleV1[][]; parked: Record<string, IslesTrafficParkedV1[]>; accidents: IslesTrafficAccidentV1[]; events: IslesTrafficEventV1[];
  blocked: Set<number>; reserved: Map<number, number>; busyCrossings: Set<string>; walls: Map<number, number[]>;
  speed: number; grip: number; done: Set<IslesTrafficVehicleV1>;
}

function open(state: IslesTrafficStateV1, g: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, input: IslesTrafficInputV1): Work {
  const lanes: IslesTrafficVehicleV1[][] = g.edges.map(() => []), reserved = new Map<number, number>();
  for (const vehicle of state.vehicles) {
    if (!g.edges[vehicle.edge]) continue;
    lanes[vehicle.edge].push({...vehicle, route: vehicle.route ? vehicle.route.slice() : null});
    if (vehicle.target >= 0) reserved.set(vehicle.target, (reserved.get(vehicle.target) ?? 0) + 1);
  }
  for (const lane of lanes) lane.sort((a, b) => b.s - a.s);
  const parked: Record<string, IslesTrafficParkedV1[]> = {};
  for (const [id, list] of Object.entries(state.parked)) parked[id] = list.slice();
  const accidents = state.accidents.map(accident => ({...accident}));
  const weather = input.weather ? rules.weather[input.weather] : undefined, factors = weather && typeof weather !== "string" ? weather : {speed: 1, grip: 1};
  // Pedestrians engaged on a crossing: on the carriageway, within the painted band.
  const busyCrossings = new Set<string>();
  for (const zone of g.crossings) for (const p of input.pedestrians ?? []) {
    const px = p.x - zone.x, pz = p.z - zone.z;
    if (Math.abs(px * zone.dx + pz * zone.dz) <= zone.halfAlong && Math.abs(px * zone.dz - pz * zone.dx) <= zone.halfAcross) { busyCrossings.add(zone.id); break; }
  }
  // Timetable vehicles: a wall at their rear bumper on the lane they ride.
  const walls = new Map<number, number[]>();
  for (const obstacle of input.obstacles ?? []) {
    const found = locate(g, obstacle.x, obstacle.z, obstacle.yaw, rules.external.lateralMeters);
    if (found) { const list = walls.get(found.edge.index) ?? []; list.push(found.at - obstacle.length / 2); walls.set(found.edge.index, list); }
  }
  return {g, rules, time: state.time, box: {seed: state.seed}, serial: state.serial, lanes, parked, accidents, events: [], blocked: new Set(accidents.map(a => a.edge)), reserved,
    busyCrossings, walls, speed: factors.speed, grip: factors.grip, done: new Set()};
}

function close(w: Work): IslesTrafficStateV1 {
  return {time: w.time, seed: w.box.seed, serial: w.serial, vehicles: w.lanes.flat(), parked: w.parked, accidents: w.accidents};
}

/** The lane nearest to a world point whose heading agrees with `yaw` (when given), within `reach` metres of its middle line. */
function locate(g: IslesTrafficGraphV1, x: number, z: number, yaw: number | undefined, reach: number): {edge: IslesTrafficEdgeV1; at: number; across: number} | null {
  let best: {edge: IslesTrafficEdgeV1; at: number; across: number} | null = null;
  for (const e of g.edges) {
    if (yaw !== undefined && Math.sin(yaw) * e.dx + Math.cos(yaw) * e.dz < 0.5) continue;
    const px = x - e.ax, pz = z - e.az, at = px * e.dx + pz * e.dz;
    if (at < 0 || at > e.length) continue;
    const across = Math.abs(px * rightX(g, e) + pz * rightZ(g, e) - e.offset);
    if (across <= reach && (!best || across < best.across)) best = {edge: e, at, across};
  }
  return best;
}

/** The lane a world point is on, for a stop or a prop: its id, the distance along it and how far the point is from the middle
 * of the lane. `yaw` keeps the lanes that run that way. Null when no lane passes within `reach` metres. */
export function islesTrafficNearestLaneV1(graph: IslesTrafficGraphV1, x: number, z: number, reach: number, yaw?: number): {edge: string; at: number; across: number} | null {
  const found = locate(graph, x, z, yaw, reach);
  return found ? {edge: found.edge.id, at: found.at, across: found.across} : null;
}

/** The point of the kerb to the right of a lane, `at` metres along it: where a bus stop, a shelter or a waiting passenger stands
 * (a bus stops on the side of its own lane). */
export function islesTrafficKerbPointV1(graph: IslesTrafficGraphV1, edgeId: string, at: number): {x: number; z: number; yaw: number} {
  const e = graph.edges.find(item => item.id === edgeId);
  if (!e) throw new Error("Voie inconnue : " + edgeId);
  return {x: e.ax + e.dx * at + rightX(graph, e) * e.width / 2, z: e.az + e.dz * at + rightZ(graph, e) * e.width / 2, yaw: Math.atan2(e.dx, e.dz)};
}

/** Centre of a vehicle whose middle is `s` metres along a lane; inside a junction it follows the chord of its movement. */
function poseAt(g: IslesTrafficGraphV1, e: IslesTrafficEdgeV1, s: number, next: number, from: number): {x: number; z: number; yaw: number} {
  let a: IslesTrafficEdgeV1 | null = null, b: IslesTrafficEdgeV1 | null = null, u = 0;
  if (s > e.stopLine && next >= 0) { a = e; b = g.edges[next]; u = (s - e.stopLine) / (a.setback + b.entry); }
  else if (s < e.entry && from >= 0) { a = g.edges[from]; b = e; u = (a.setback + s) / (a.setback + b.entry); }
  if (!a || !b) return {x: e.ax + e.dx * s + rightX(g, e) * e.offset, z: e.az + e.dz * s + rightZ(g, e) * e.offset, yaw: Math.atan2(e.dx, e.dz)};
  const p = entryPoint(g, a), q = exitPoint(g, b), k = Math.min(1, Math.max(0, u));
  let hx = a.dx * (1 - k) + b.dx * k, hz = a.dz * (1 - k) + b.dz * k;
  if (Math.hypot(hx, hz) < 0.05) { hx = q.x - p.x; hz = q.z - p.z; }
  return {x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, yaw: Math.atan2(hx, hz)};
}
function centreOf(g: IslesTrafficGraphV1, vehicle: IslesTrafficVehicleV1): {x: number; z: number; yaw: number} {
  const e = g.edges[vehicle.edge], middle = vehicle.s - vehicle.length / 2;
  if (middle < 0 && vehicle.from >= 0) { const before = g.edges[vehicle.from]; return poseAt(g, before, before.length + middle, vehicle.edge, -1); }
  return poseAt(g, e, Math.max(0, middle), vehicle.next, vehicle.from);
}

/** The lane a vehicle takes after `edge`: its route when it has one, otherwise a turn drawn from the shares of the data,
 * never a street cut by an accident when another is open, and a U-turn only at a dead end. */
function pickNext(w: Work, edge: IslesTrafficEdgeV1, vehicle: IslesTrafficVehicleV1): number {
  const node = w.g.nodes[edge.to];
  if (vehicle.route && vehicle.route.length) return vehicle.route[0];
  if (node.gate) return -1;
  let options = node.outs.filter(o => o !== edge.reverse);
  if (!options.length) return edge.reverse;
  const free = options.filter(o => !w.blocked.has(o));
  // Every street ahead is cut: a U-turn, when the street allows it.
  if (free.length) options = free; else if (w.blocked.size && edge.reverse >= 0 && !w.blocked.has(edge.reverse)) return edge.reverse;
  const shares = w.rules.junction.turnShares, weights = options.map(o => { const turn = turnOf(w.g, edge, w.g.edges[o]); return Math.max(1e-3, shares[turn === 0 ? "tout-droit" : turn === 1 ? "droite" : "gauche"] ?? 1); });
  let roll = draw(w.box) * weights.reduce((sum, x) => sum + x, 0);
  for (let i = 0; i < options.length; i++) { roll -= weights[i]; if (roll < 0) return options[i]; }
  return options[options.length - 1];
}

const placeLoad = (w: Work, place: IslesTrafficPlaceV1) => (w.parked[place.id]?.length ?? 0) + (w.reserved.get(place.index) ?? 0);

/** On entering a lane, a driver may decide to park in a free place of it. */
function seekPlace(w: Work, edge: IslesTrafficEdgeV1, vehicle: IslesTrafficVehicleV1): void {
  if (vehicle.target >= 0 || vehicle.route || vehicle.siren || !edge.places.length || draw(w.box) >= w.rules.parking.seekChance) return;
  const free = edge.places.filter(i => w.g.places[i].at > vehicle.s + vehicle.length && placeLoad(w, w.g.places[i]) < w.g.places[i].capacity);
  if (!free.length) return;
  vehicle.target = free[Math.floor(draw(w.box) * free.length)];
  w.reserved.set(vehicle.target, (w.reserved.get(vehicle.target) ?? 0) + 1);
}
function release(w: Work, vehicle: IslesTrafficVehicleV1): void {
  if (vehicle.target < 0) return;
  w.reserved.set(vehicle.target, Math.max(0, (w.reserved.get(vehicle.target) ?? 1) - 1));
  vehicle.target = -1;
}

/** The speed from which a vehicle that brakes at `brake` stops within `gap` metres, the step it is about to drive included. */
const safeSpeed = (gap: number, brake: number, dt: number) => gap <= 0 ? 0 : -brake * dt + Math.sqrt(brake * brake * dt * dt + 2 * brake * gap);

/** Whether a vehicle must stop at the stop line of its lane: 0 it may go, 1 a red light, a junction in use or no room beyond, 2 it gives way. */
function heldAtLine(w: Work, e: IslesTrafficEdgeV1, vehicle: IslesTrafficVehicleV1, toLine: number, brake: number, dt: number): 0 | 1 | 2 {
  const g = w.g, node = g.nodes[e.to], J = w.rules.junction;
  if (node.gate) return 0;
  if (vehicle.next >= 0 && w.blocked.has(vehicle.next) && !vehicle.route) vehicle.next = pickNext(w, e, vehicle);
  if (vehicle.next < 0) return 1;
  const canStop = safeSpeed(toLine, brake, dt) >= vehicle.v - brake * dt - EPS;
  if (node.control === "feux") {
    const light = lightOf(node, e.group, w.time, w.rules);
    if (light === "rouge" || (light === "orange" && canStop)) return 1;
  }
  const out = g.edges[vehicle.next], laneOut = w.lanes[out.index], last = laneOut[laneOut.length - 1];
  // Nobody enters a junction it cannot leave: the way out is taken by a vehicle that stands or crawls there.
  if (last && last !== vehicle && last.v < J.creepSpeed && last.s - last.length - out.entry < vehicle.length + w.rules.minGapMeters) return 1;
  // Nor does it stop across the junction for a pedestrian engaged just beyond it.
  for (const c of out.crossings) if (w.busyCrossings.has(c.id) && c.line - out.entry < vehicle.length) return 1;
  for (const i of node.ins) {
    const other = g.edges[i];
    for (const u of w.lanes[i]) {
      if (u.s <= other.stopLine + EPS) break;
      if (u !== vehicle && u.next >= 0 && conflict(g, e.index, out.index, i, u.next)) return 1;
    }
  }
  for (const o of node.outs) {
    const lane = w.lanes[o], other = g.edges[o];
    for (let k = lane.length - 1; k >= 0; k--) {
      const u = lane[k];
      if (u.s - u.length >= other.entry) break;
      if (u !== vehicle && u.from >= 0 && g.edges[u.from].to === node.index && conflict(g, e.index, out.index, u.from, o)) return 1;
    }
  }
  // Too close to stop without braking hard: the others see it coming.
  if (!canStop) return 0;
  const mine = rank(g, node, e, out), stopped = vehicle.v < 0.1;
  for (const i of node.ins) {
    if (i === e.index) continue;
    const other = g.edges[i];
    if (node.control === "feux" && lightOf(node, other.group, w.time, w.rules) !== "vert") continue;
    const o = w.lanes[i].find(u => u.s <= other.stopLine + EPS);
    if (!o || o.crash || o.busy > 0 || o.next < 0 || o.hold === 1) continue;
    if (o.target >= 0 && g.places[o.target].edge === i) continue;
    if ((other.stopLine - o.s) / Math.max(o.v, J.creepSpeed) > J.gapAcceptSeconds || !conflict(g, e.index, out.index, i, o.next)) continue;
    const theirs = rank(g, node, other, g.edges[o.next]);
    let yields = theirs > mine || (theirs === mine && (fromRight(g, e, other) || (!fromRight(g, other, e) && o.id < vehicle.id)));
    // Everybody waits for somebody: the one who has waited longest goes.
    if (yields && stopped && o.v < 0.1 && vehicle.wait >= J.deadlockSeconds && (vehicle.wait > o.wait + EPS || (Math.abs(vehicle.wait - o.wait) <= EPS && vehicle.id < o.id))) yields = false;
    if (yields) return 2;
  }
  return 0;
}

function eventAt(w: Work, vehicle: IslesTrafficVehicleV1, type: "klaxon" | "freinage-urgence" | "stationne" | "depart"): void {
  const at = centreOf(w.g, vehicle);
  w.events.push({type, vehicle: vehicle.id, x: at.x, z: at.z});
}

/** One vehicle, one step: the fastest speed that still stops behind everything ahead of it. */
function drive(w: Work, vehicle: IslesTrafficVehicleV1, dt: number): void {
  const g = w.g, rules = w.rules, e = g.edges[vehicle.edge], lane = w.lanes[e.index], type = rules.types[vehicle.type];
  if (vehicle.crash) { vehicle.v = 0; vehicle.braking = false; return; }
  if (vehicle.busy > 0) {
    vehicle.v = 0; vehicle.busy -= dt;
    if (vehicle.busy <= 0 && vehicle.target >= 0) {
      const place = g.places[vehicle.target], [low, high] = rules.parking.dwellSeconds;
      eventAt(w, vehicle, "stationne");
      (w.parked[place.id] ??= []).push({id: vehicle.id, type: vehicle.type, until: w.time + low + draw(w.box) * (high - low)});
      release(w, vehicle);
      lane.splice(lane.indexOf(vehicle), 1);
    }
    return;
  }
  const brake = type.brake * w.grip, top = Math.min(e.speed, 1e3) * type.speedFactor * w.speed, i = lane.indexOf(vehicle), gapMin = rules.minGapMeters;
  let gap = Infinity;
  if (i > 0) gap = lane[i - 1].s - lane[i - 1].length - gapMin - vehicle.s;
  for (const rear of w.walls.get(e.index) ?? []) if (rear >= vehicle.s - vehicle.length) gap = Math.min(gap, rear - gapMin - vehicle.s);
  let held: 0 | 1 | 2 = 0;
  const toLine = e.stopLine - vehicle.s, before = toLine >= -EPS;
  if (before && toLine <= vehicle.v * dt + vehicle.v * vehicle.v / (2 * brake) + rules.junction.lookMarginMeters) held = heldAtLine(w, e, vehicle, Math.max(0, toLine), brake, dt);
  vehicle.hold = held;
  if (held) gap = Math.min(gap, Math.max(0, toLine));
  else if (vehicle.next >= 0) {
    const out = g.edges[vehicle.next], laneOut = w.lanes[out.index], last = laneOut[laneOut.length - 1];
    if (i === 0 && last && last !== vehicle) gap = Math.min(gap, e.length - vehicle.s + last.s - last.length - gapMin);
    for (const c of out.crossings) if (w.busyCrossings.has(c.id)) { gap = Math.min(gap, e.length - vehicle.s + c.line); break; }
    for (const rear of w.walls.get(out.index) ?? []) gap = Math.min(gap, e.length - vehicle.s + rear - gapMin);
  }
  // A pedestrian engaged on a crossing has priority over every vehicle that has not passed the line yet.
  for (const c of e.crossings) if (vehicle.s <= c.line + EPS && w.busyCrossings.has(c.id)) { gap = Math.min(gap, c.line - vehicle.s); break; }
  let toPlace = Infinity;
  if (vehicle.target >= 0) {
    const place = g.places[vehicle.target];
    if (place.edge !== e.index || place.at - vehicle.s < -1 || placeLoad(w, place) > place.capacity) release(w, vehicle);
    else { toPlace = place.at - vehicle.s; gap = Math.min(gap, Math.max(0, toPlace)); }
  }
  const speed = Math.max(0, Math.min(vehicle.v + type.accel * dt, top, safeSpeed(gap, brake, dt)));
  const slowed = (vehicle.v - speed) / dt;
  vehicle.braking = slowed > 0.3;
  if (slowed > 2 * brake && vehicle.v > 1 && !vehicle.hard) { vehicle.hard = true; eventAt(w, vehicle, "freinage-urgence"); }
  else if (slowed <= 0) vehicle.hard = false;
  vehicle.v = speed; vehicle.s += speed * dt;
  const still = speed < 0.1;
  vehicle.idle = still ? vehicle.idle + dt : 0;
  vehicle.wait = still && before && toLine < rules.junction.lookMarginMeters + 1 ? vehicle.wait + dt : 0;
  if (!still) vehicle.honked = false;
  else if (!vehicle.honked && vehicle.idle >= rules.accidents.honkSeconds && w.blocked.has(e.index)) { vehicle.honked = true; eventAt(w, vehicle, "klaxon"); }
  if (still && toPlace <= 0.6 && vehicle.target >= 0) vehicle.v = 0;
  if (still && toPlace <= 0.6 && vehicle.target >= 0) vehicle.busy = rules.parking.manoeuvreSeconds[g.places[vehicle.target].kind] ?? 0.1;
  if (vehicle.from >= 0 && vehicle.s - vehicle.length >= e.entry) vehicle.from = -1;
  if (vehicle.s < e.length) return;
  // The end of the lane: out of the area by a gate, or onto the next lane.
  lane.splice(lane.indexOf(vehicle), 1);
  release(w, vehicle);
  if (vehicle.next < 0) return;
  const out = g.edges[vehicle.next];
  vehicle.s -= e.length; vehicle.from = e.index; vehicle.edge = out.index; vehicle.wait = 0; vehicle.hold = 0;
  if (vehicle.route && vehicle.route[0] === out.index) vehicle.route.shift();
  vehicle.next = pickNext(w, out, vehicle);
  w.lanes[out.index].push(vehicle);
  seekPlace(w, out, vehicle);
}

/** Whether `length` metres of a lane are free behind the point `s`, with the room a follower needs to slow down. */
function roomAt(w: Work, e: IslesTrafficEdgeV1, s: number, length: number): boolean {
  const gapMin = w.rules.minGapMeters;
  for (const u of w.lanes[e.index]) {
    if (u.s > s) { if (u.s - u.length - gapMin < s) return false; }
    else if (s - length - u.s < u.v * w.rules.parking.pullOutGapSeconds + gapMin) return false;
  }
  return true;
}
function insert(w: Work, e: IslesTrafficEdgeV1, vehicle: IslesTrafficVehicleV1): void {
  const lane = w.lanes[e.index];
  let k = 0;
  while (k < lane.length && lane[k].s > vehicle.s) k++;
  lane.splice(k, 0, vehicle);
  w.done.add(vehicle);
}
function newVehicle(w: Work, id: string, typeId: string, e: IslesTrafficEdgeV1, s: number, v: number): IslesTrafficVehicleV1 {
  const vehicle: IslesTrafficVehicleV1 = {id, type: typeId, length: w.rules.types[typeId].length, edge: e.index, s, v, next: -1, from: -1, wait: 0, idle: 0, hold: 0, target: -1, busy: 0,
    crash: null, siren: false, route: null, honked: false, hard: false, braking: false};
  vehicle.next = pickNext(w, e, vehicle);
  return vehicle;
}
function pickType(w: Work): string {
  const entries = Object.entries(w.rules.types).filter(([, type]) => type.share > 0);
  let roll = draw(w.box) * entries.reduce((sum, [, type]) => sum + type.share, 0);
  for (const [id, type] of entries) { roll -= type.share; if (roll < 0) return id; }
  return entries[entries.length - 1][0];
}

/** Parked vehicles whose time is up pull out when the lane leaves them room. */
function pullOut(w: Work): void {
  for (const place of w.g.places) {
    const list = w.parked[place.id];
    if (!list?.length) continue;
    const k = list.findIndex(item => item.until <= w.time);
    if (k < 0) continue;
    const e = w.g.edges[place.edge], length = w.rules.types[list[k].type]?.length ?? 4.5;
    if (!roomAt(w, e, place.at, length)) continue;
    const vehicle = newVehicle(w, list[k].id, list[k].type, e, place.at, 0);
    list.splice(k, 1);
    if (!list.length) delete w.parked[place.id];
    insert(w, e, vehicle);
    eventAt(w, vehicle, "depart");
  }
}

/** Vehicles come in by the gates while fewer than `target` are on the lanes. */
function spawn(w: Work, target: number): void {
  const count = w.lanes.reduce((sum, lane) => sum + lane.length, 0);
  if (count >= target) return;
  const gates = w.g.nodes.filter(node => node.gate && node.outs.length);
  if (!gates.length) return;
  const gate = gates[Math.floor(draw(w.box) * gates.length)], e = w.g.edges[gate.outs[Math.floor(draw(w.box) * gate.outs.length)]], typeId = pickType(w);
  const length = w.rules.types[typeId].length, s = length + 0.1;
  if (!roomAt(w, e, s + 6, length + 6)) return;
  insert(w, e, newVehicle(w, "v" + (++w.serial), typeId, e, s, 0));
}

/** Shortest way by the lanes (in seconds at the speed limit) from the nearest emergency base, or failing that the nearest
 * gate, to the lane of an accident: the lanes to take, the accident lane last. Null when no way leads there. */
function emergencyRoute(w: Work, target: IslesTrafficEdgeV1): number[] | null {
  const g = w.g, bases = g.nodes.filter(node => node.service === "secours"), starts = bases.length ? bases : g.nodes.filter(node => node.gate);
  const cost = g.nodes.map(() => Infinity), via = g.nodes.map(() => -1), seen = g.nodes.map(() => false);
  for (const node of starts) cost[node.index] = 0;
  for (;;) {
    let at = -1;
    for (let i = 0; i < cost.length; i++) if (!seen[i] && cost[i] < Infinity && (at < 0 || cost[i] < cost[at])) at = i;
    if (at < 0 || at === target.from) break;
    seen[at] = true;
    for (const o of g.nodes[at].outs) {
      const e = g.edges[o], reach = cost[at] + e.length / e.speed;
      if (o !== target.index && !w.blocked.has(o) && reach < cost[e.to]) { cost[e.to] = reach; via[e.to] = o; }
    }
  }
  if (cost[target.from] === Infinity) return null;
  const route = [target.index];
  for (let node = target.from; via[node] >= 0 && route.length <= g.edges.length; node = g.edges[via[node]].from) route.unshift(via[node]);
  return route;
}

const ACCIDENT_TEXT: Record<string, string> = {
  "accident": "Accident de la circulation", "appel-secours": "Les secours sont appelés", "secours-en-route": "Les secours sont en route", "secours-sur-place": "Les secours sont sur place",
  "depannage": "La dépanneuse dégage la chaussée", "voie-degagee": "La voie est dégagée", "bouchon": "Un bouchon se forme",
};
function tell(w: Work, accident: IslesTrafficAccidentV1, type: "appel-secours" | "secours-en-route" | "secours-sur-place" | "depannage" | "voie-degagee"): void {
  w.events.push({type, id: accident.id, x: accident.x, z: accident.z, text: ACCIDENT_TEXT[type]});
}

/** Turns a vehicle, and the one that follows it too closely, into an accident. */
function crash(w: Work, vehicle: IslesTrafficVehicleV1, serious: boolean): void {
  if (vehicle.crash) return;
  const A = w.rules.accidents, e = w.g.edges[vehicle.edge], lane = w.lanes[e.index], follower = lane[lane.indexOf(vehicle) + 1], id = "a" + (++w.serial), at = centreOf(w.g, vehicle);
  const hit = [vehicle];
  if (follower && !follower.crash && !follower.siren && vehicle.s - vehicle.length - follower.s <= A.rearEndMeters) hit.push(follower);
  for (const one of hit) { one.crash = id; one.v = 0; one.busy = 0; one.route = null; release(w, one); }
  w.accidents.push({id, edge: e.index, at: vehicle.s, x: at.x, z: at.z, vehicles: hit.map(one => one.id), serious, phase: serious ? "appel" : "constat",
    until: w.time + (serious ? A.callSeconds : A.constatSeconds), responder: null, jam: false});
  w.blocked.add(e.index);
  w.events.push({type: "accident", id, x: at.x, z: at.z, serious, vehicles: hit.map(one => one.id), text: serious ? "Accident grave : la rue est coupée" : "Accrochage : constat sur la chaussée"});
  if (serious) tell(w, w.accidents[w.accidents.length - 1], "appel-secours");
}

/** The life of each accident: report, call, emergency vehicle on its way, intervention, tow, and the lane given back. */
function accidents(w: Work): void {
  const A = w.rules.accidents, g = w.g, all = () => w.lanes.flat();
  for (const accident of w.accidents.slice()) {
    const e = g.edges[accident.edge], lane = w.lanes[e.index];
    if (!accident.jam) {
      const queue = lane.filter(u => !u.crash && u.s < accident.at && u.v < 0.1).length;
      if (queue >= A.jamVehicles) { accident.jam = true; w.events.push({type: "bouchon", id: accident.id, x: accident.x, z: accident.z, vehicles: queue, text: ACCIDENT_TEXT.bouchon}); }
    }
    const responder = accident.responder ? all().find(u => u.id === accident.responder) : undefined;
    if (accident.phase === "appel" && w.time >= accident.until) {
      const route = emergencyRoute(w, e), start = route ? g.edges[route[0]] : null, length = w.rules.types.secours?.length ?? 6;
      if (route && start && w.rules.types.secours && roomAt(w, start, length + 0.1, length)) {
        const vehicle = newVehicle(w, "s" + (++w.serial), "secours", start, length + 0.1, 0);
        vehicle.siren = true; vehicle.route = route.slice(1); vehicle.next = vehicle.route.length ? vehicle.route[0] : pickNext(w, start, vehicle);
        insert(w, start, vehicle);
        accident.responder = vehicle.id;
      }
      accident.phase = "secours-en-route"; accident.until = w.time + A.maxResponseSeconds;
      tell(w, accident, "secours-en-route");
    } else if (accident.phase === "secours-en-route") {
      // On the spot: within reach behind the wrecks, or stopped in the queue of the accident lane (the crew ends on foot).
      const near = responder && responder.edge === e.index && (accident.at - responder.s <= A.arrivalMeters || responder.idle > 5);
      if (near || w.time >= accident.until) {
        if (responder && near) { responder.crash = accident.id; responder.v = 0; responder.route = null; }
        accident.phase = "intervention"; accident.until = w.time + A.interventionSeconds;
        tell(w, accident, "secours-sur-place");
      }
    } else if (accident.phase === "intervention" && w.time >= accident.until) {
      accident.phase = "depannage"; accident.until = w.time + A.towSeconds;
      tell(w, accident, "depannage");
    } else if ((accident.phase === "depannage" || accident.phase === "constat") && w.time >= accident.until) {
      // A report ends with both drivers leaving; a tow takes the wrecks away. The emergency vehicle drives off.
      for (const l of w.lanes) for (let k = l.length - 1; k >= 0; k--) {
        const u = l[k];
        if (u.crash !== accident.id) continue;
        if (accident.serious && u.id !== accident.responder) l.splice(k, 1);
        else { u.crash = null; u.siren = false; u.idle = 0; if (u.next < 0 || w.blocked.has(u.next)) u.next = pickNext(w, g.edges[u.edge], u); }
      }
      w.accidents.splice(w.accidents.indexOf(accident), 1);
      w.blocked = new Set(w.accidents.map(a => a.edge));
      tell(w, accident, "voie-degagee");
    }
  }
}

function substep(w: Work, dt: number, input: IslesTrafficInputV1): void {
  w.done.clear();
  accidents(w);
  pullOut(w);
  for (let index = 0; index < w.lanes.length; index++) {
    for (const vehicle of w.lanes[index].slice()) {
      if (w.done.has(vehicle)) continue;
      w.done.add(vehicle);
      drive(w, vehicle, dt);
    }
  }
  if (input.target !== undefined) spawn(w, input.target);
  const A = w.rules.accidents, moving = w.lanes.flat().filter(u => u.v > 1 && !u.crash && !u.siren && u.s < w.g.edges[u.edge].stopLine && u.from < 0);
  if (A.perVehicleHour > 0 && moving.length && draw(w.box) < A.perVehicleHour / 3600 * moving.length * dt) {
    crash(w, moving[Math.floor(draw(w.box) * moving.length)], draw(w.box) < A.seriousShare);
  }
  w.time += dt;
}

/** A traffic at `time` (game seconds): the places filled as the data says, and `vehicles` vehicles spread on the lanes, stopped. */
export function createIslesTrafficStateV1(graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, seed: number, options: {vehicles?: number; time?: number} = {}): IslesTrafficStateV1 {
  const w = open({time: options.time ?? 0, seed: seed | 0, serial: 0, vehicles: [], parked: {}, accidents: []}, graph, rules, {});
  const [low, high] = rules.parking.dwellSeconds;
  for (const place of graph.places) for (let k = 0; k < place.capacity; k++) {
    if (draw(w.box) >= rules.parking.initialOccupancy) continue;
    (w.parked[place.id] ??= []).push({id: "v" + (++w.serial), type: pickType(w), until: w.time + low + draw(w.box) * (high - low)});
  }
  const wanted = options.vehicles ?? 0, usable = graph.edges.filter(e => e.stopLine - e.entry > 12);
  for (let tries = 0, placed = 0; placed < wanted && tries < wanted * 20 && usable.length; tries++) {
    const e = usable[Math.floor(draw(w.box) * usable.length)], typeId = pickType(w), length = rules.types[typeId].length;
    const s = e.entry + length + draw(w.box) * Math.max(0, e.stopLine - e.entry - length);
    if (!roomAt(w, e, s + 4, length + 8)) continue;
    insert(w, e, newVehicle(w, "v" + (++w.serial), typeId, e, s, 0));
    placed++;
  }
  return close(w);
}

/** Advances the traffic by `dt` seconds (cut in steps of at most `stepSeconds`). Returns the new state and what happened.
 * The state given is left untouched. */
export function stepIslesTrafficV1(state: IslesTrafficStateV1, graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, dt: number, input: IslesTrafficInputV1 = {}):
  {state: IslesTrafficStateV1; events: IslesTrafficEventV1[]} {
  const w = open(state, graph, rules, input);
  let left = Math.min(Math.max(0, dt), rules.stepSeconds * rules.maxSubsteps);
  while (left > EPS) { const piece = Math.min(left, rules.stepSeconds); substep(w, piece, input); left -= piece; }
  return {state: close(w), events: w.events};
}

/** Causes an accident on a vehicle (a hunter's shot, a driver killed at the wheel): the vehicle stops where it is, the one that
 * follows it too closely is caught in it. `serious` calls the emergency services; otherwise the drivers fill in a report. */
export function islesTrafficCrashV1(state: IslesTrafficStateV1, graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, vehicleId: string, serious = true):
  {state: IslesTrafficStateV1; events: IslesTrafficEventV1[]} {
  const w = open(state, graph, rules, {}), vehicle = w.lanes.flat().find(u => u.id === vehicleId);
  if (vehicle) crash(w, vehicle, serious);
  return {state: close(w), events: w.events};
}

/** Whether a pedestrian may step onto a crossing now: no vehicle on it, and none so close that it could not stop at its line
 * by braking normally. `walk` is the pedestrian light when the crossing is at a junction with lights (null elsewhere). */
export function islesTrafficMayWalkV1(state: IslesTrafficStateV1, graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, crossingId: string, weather?: string): {free: boolean; walk: boolean | null} {
  const factors = weather ? rules.weather[weather] : undefined, grip = factors && typeof factors !== "string" ? factors.grip : 1, depth = rules.crossings.halfDepthMeters;
  let free = true, walk: boolean | null = null;
  for (const e of graph.edges) {
    const c = e.crossings.find(item => item.id === crossingId);
    if (!c) continue;
    const node = graph.nodes[e.to];
    // The pedestrian light of an arm follows the lane that leaves the junction over the crossing or reaches it.
    if (node.control === "feux" && e.stopLine - c.at < 3 * depth + 6) {
      const light = lightOf(node, e.group, state.time, rules) === "rouge" && untilGreen(node, e.group, state.time, rules) >= rules.signals.walkClearSeconds;
      walk = walk === null ? light : walk && light;
    }
    for (const u of state.vehicles) {
      const on = u.edge === e.index ? u.s : graph.edges[u.edge].to === e.from && u.next === e.index ? u.s - graph.edges[u.edge].length : null;
      if (on === null || on - u.length > c.at + depth) continue;
      const brake = (rules.types[u.type]?.brake ?? 3) * grip;
      if (on > c.line + EPS || u.v > safeSpeed(c.line - on, brake, rules.stepSeconds) + EPS) free = false;
    }
  }
  return {free, walk};
}

/** Which timetable vehicles (buses, lorries of islesTransportV1) must wait now: a red or amber light, an engaged crossing or
 * the back of a queue lies within their stopping distance. The answer feeds `islesVehicleDelaysStepV1` as "stop" reactions. */
export function islesTrafficHoldsV1(state: IslesTrafficStateV1, graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, vehicles: readonly IslesTrafficExternalV1[],
  pedestrians: readonly {x: number; z: number}[] = []): Record<string, "stop"> {
  const holds: Record<string, "stop"> = {}, X = rules.external, w = open(state, graph, rules, {pedestrians});
  for (const vehicle of vehicles) {
    const found = locate(graph, vehicle.x, vehicle.z, vehicle.yaw, X.lateralMeters);
    if (!found) continue;
    const e = found.edge, front = found.at + vehicle.length / 2, reach = vehicle.speed * vehicle.speed / (2 * X.brake) + X.marginMeters, node = graph.nodes[e.to];
    const within = (at: number) => at >= front - EPS && at - front <= reach;
    let stop = node.control === "feux" && lightOf(node, e.group, state.time, rules) !== "vert" && within(e.stopLine);
    stop ||= e.crossings.some(c => w.busyCrossings.has(c.id) && within(c.line));
    stop ||= w.lanes[e.index].some(u => u.v < 0.5 && within(u.s - u.length - rules.minGapMeters));
    if (stop) holds[vehicle.id] = "stop";
  }
  return holds;
}

/** Every vehicle to draw: those on the lanes (centre of the body, heading, lights) and those parked in their places.
 * `ground` gives the height of the street (0 without it). */
export function islesTrafficViewV1(state: IslesTrafficStateV1, graph: IslesTrafficGraphV1, rules: IslesTrafficRoadRulesV1, ground?: (x: number, z: number) => number): IslesTrafficViewV1[] {
  const views: IslesTrafficViewV1[] = [];
  const shape = (id: string, typeId: string, at: {x: number; z: number; yaw: number}, more: Pick<IslesTrafficViewV1, "speed" | "braking" | "indicator" | "hazard" | "siren" | "parked">): IslesTrafficViewV1 => {
    const type = rules.types[typeId];
    return {id, lineId: "trafic", kind: type?.model ?? typeId, type: typeId, x: at.x, y: ground ? ground(at.x, at.z) : 0, z: at.z, yaw: at.yaw, length: type?.length ?? 4.5, width: type?.width ?? 1.8, height: type?.height ?? 1.5, ...more};
  };
  for (const u of state.vehicles) {
    const e = graph.edges[u.edge];
    if (!e) continue;
    const turn = u.next >= 0 && e.stopLine - u.s < rules.junction.indicatorMeters ? turnOf(graph, e, graph.edges[u.next]) : 0;
    const parking = u.busy > 0 || (u.target >= 0 && graph.places[u.target].at - u.s < rules.junction.indicatorMeters);
    const left = turn === -1 || turn === 2, right = parking || turn === 1;
    views.push(shape(u.id, u.type, centreOf(graph, u), {speed: u.v, braking: u.braking, indicator: right ? (graph.side > 0 ? "droite" : "gauche") : left ? (graph.side > 0 ? "gauche" : "droite") : null,
      hazard: !!u.crash, siren: u.siren, parked: false}));
  }
  for (const place of graph.places) {
    const list = state.parked[place.id];
    // A car park shows the vehicle at its entrance only; the others are inside.
    if (list?.length) views.push(shape(list[0].id, list[0].type, place, {speed: 0, braking: false, indicator: null, hazard: false, siren: false, parked: true}));
  }
  return views;
}
