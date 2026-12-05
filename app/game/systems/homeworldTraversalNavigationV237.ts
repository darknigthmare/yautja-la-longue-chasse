/** V237 · Mode-aware guidance over the versioned physical road network.
 * V236 is intentionally unchanged: old recorded journeys retain their planner.
 */
import { OPEN_WORLD_V231, type TerrainPointV231 } from './homeworldTerrainV231';
import {
  roadNetworkRoutesV237, roadNetworkAccessV237, roadNetworkCollisionV237, sampleRoadTerrainV237,
  type RoadNetworkRouteV237, type RoadNetworkKindV237, type RoadNetworkModeV237,
} from './homeworldRoadNetworkV237';
import type {
  TraversalRouteV236, TraversalRouteKindV236, TraversalRoutePointV236, TraversalRouteProgressV236,
} from './homeworldTraversalNavigationV236';

export interface TraversalRoutePointV237 extends TraversalRoutePointV236 {
  roadId: string | null;
  roadKind: RoadNetworkKindV237 | null;
}
export interface TraversalRouteV237 extends Omit<TraversalRouteV236, 'status' | 'points' | 'next'> {
  version: 237;
  mode: RoadNetworkModeV237;
  status: TraversalRouteV236['status'] | 'denied';
  points: readonly TraversalRoutePointV237[];
  next: TraversalRoutePointV237 | null;
}
export interface TraversalRouteProgressV237 extends TraversalRouteProgressV236 { version: 237; mode: RoadNetworkModeV237 }
interface Segment { a: TerrainPointV231; b: TerrainPointV231; route: RoadNetworkRouteV237; splits: number[] }
interface Edge { a: number; b: number; distance: number; route: RoadNetworkRouteV237 | null; base: number }
interface Graph { points: TerrainPointV231[]; edges: Edge[]; adjacent: number[][] }
interface Budget { samples: number; exhausted: boolean }
const EPS = .001;
const MAX_SAMPLES = 48000;
const MAX_CONNECTOR_LENGTH = 2600;
const MAX_CONNECTOR_CANDIDATES = 16;
const MAX_PATH_ATTEMPTS = 16;
const MAX_GRAPH_NODES = 2048;
const ARRIVAL_DISTANCE = 36;
const ROUTE_CORRIDOR = 96;
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: TerrainPointV231, b: TerrainPointV231, t: number): TerrainPointV231 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const cross = (a: TerrainPointV231, b: TerrainPointV231) => a.x * b.y - a.y * b.x;
const insideWorld = (p: TerrainPointV231, radius: number) => Number.isFinite(p.x) && Number.isFinite(p.y)
  && p.x >= radius && p.y >= radius && p.x <= OPEN_WORLD_V231.width - radius && p.y <= OPEN_WORLD_V231.height - radius;
function projection(p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return { point: lerp(a, b, t), t };
}
function pointKind(route: RoadNetworkRouteV237 | null): TraversalRouteKindV236 {
  if (!route) return 'connector';
  if (route.role === 'site-access') return 'site';
  if (route.role === 'sector-access') return 'approach';
  return route.kind === 'vehicle-road' ? 'road' : 'trail';
}
let cachedGraph: Graph | null = null;
/** Only the three fixed modes and two supported radii can allocate a profile. */
const clearance = new Map<string, Map<number, boolean>>();
const profileKey = (mode: RoadNetworkModeV237, radius: 10 | 20) => mode + ':' + radius;
function addEdge(graph: Graph, a: number, b: number, route: RoadNetworkRouteV237 | null, base = -1): number {
  const id = graph.edges.length;
  graph.edges.push({ a, b, distance: distance(graph.points[a], graph.points[b]), route, base });
  graph.adjacent[a].push(id); graph.adjacent[b].push(id); return id;
}
function graphV237(): Graph {
  if (cachedGraph) return cachedGraph;
  const raw: Segment[] = [];
  for (const route of roadNetworkRoutesV237()) for (let i = 1; i < route.points.length; i++)
    raw.push({ a: route.points[i - 1], b: route.points[i], route, splits: [0, 1] });
  for (let i = 0; i < raw.length; i++) for (let j = i + 1; j < raw.length; j++) {
    const a = raw[i], b = raw[j], av = { x: a.b.x - a.a.x, y: a.b.y - a.a.y }, bv = { x: b.b.x - b.a.x, y: b.b.y - b.a.y };
    const offset = { x: b.a.x - a.a.x, y: b.a.y - a.a.y }, denominator = cross(av, bv);
    if (Math.abs(denominator) > 1e-8) {
      const t = cross(offset, bv) / denominator, u = cross(offset, av) / denominator;
      if (t >= -1e-8 && t <= 1 + 1e-8 && u >= -1e-8 && u <= 1 + 1e-8) {
        a.splits.push(Math.max(0, Math.min(1, t))); b.splits.push(Math.max(0, Math.min(1, u)));
      }
    } else {
      for (const p of [a.a, a.b]) { const q = projection(p, b.a, b.b); if (distance(p, q.point) < EPS) b.splits.push(q.t); }
      for (const p of [b.a, b.b]) { const q = projection(p, a.a, a.b); if (distance(p, q.point) < EPS) a.splits.push(q.t); }
    }
  }
  const graph: Graph = { points: [], edges: [], adjacent: [] }, nodes = new Map<string, number>(), pairs = new Set<string>();
  const node = (p: TerrainPointV231) => {
    const key = Math.round(p.x * 1000) + ':' + Math.round(p.y * 1000), old = nodes.get(key);
    if (old !== undefined) return old;
    const id = graph.points.length;
    if (id >= MAX_GRAPH_NODES) throw new Error('V237 route graph exceeds its bounded topology.');
    graph.points.push({ x: p.x, y: p.y }); graph.adjacent.push([]); nodes.set(key, id); return id;
  };
  for (const segment of raw) {
    const parts = segment.splits.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 1e-8);
    for (let i = 1; i < parts.length; i++) {
      const a = node(lerp(segment.a, segment.b, parts[i - 1])), b = node(lerp(segment.a, segment.b, parts[i]));
      if (a === b) continue;
      // Parallel edges with different access classes must not overwrite one
      // another merely because their geometry meets at the same two nodes.
      const key = Math.min(a, b) + ':' + Math.max(a, b) + ':' + segment.route.id;
      if (pairs.has(key)) continue; pairs.add(key);
      const id = addEdge(graph, a, b, segment.route); graph.edges[id].base = id;
    }
  }
  cachedGraph = graph; return graph;
}

function clearSegment(a: TerrainPointV231, b: TerrainPointV231, mode: RoadNetworkModeV237, radius: 10 | 20, budget: Budget): boolean {
  if (!insideWorld(a, radius) || !insideWorld(b, radius)) return false;
  const count = Math.max(1, Math.ceil(distance(a, b) / 4));
  if (budget.samples + count + 1 > MAX_SAMPLES) { budget.exhausted = true; return false; }
  let previous = a;
  for (let i = 0; i <= count; i++) {
    budget.samples++;
    const point = lerp(a, b, i / count);
    if (roadNetworkCollisionV237(point, radius, mode, previous) || roadNetworkCollisionV237(previous, radius, mode, point)
      || sampleRoadTerrainV237(point).damage > 0) return false;
    previous = point;
  }
  return true;
}
function edgeClear(edge: Edge, mode: RoadNetworkModeV237, radius: 10 | 20, budget: Budget): boolean {
  if (edge.base < 0) return true;
  const key = profileKey(mode, radius);
  let profile = clearance.get(key); if (!profile) { profile = new Map(); clearance.set(key, profile); }
  const known = profile.get(edge.base); if (known !== undefined) return known;
  const source = graphV237(), base = source.edges[edge.base], a = source.points[base.a], b = source.points[base.b];
  let clear: boolean;
  if (base.route?.constructed) {
    // Each base edge lies in one convex authored corridor. The shared physics
    // still checks the entire access sweep, including crossed restricted bands.
    if (budget.samples >= MAX_SAMPLES) { budget.exhausted = true; return false; }
    budget.samples++;
    clear = !roadNetworkCollisionV237(b, radius, mode, a) && !roadNetworkCollisionV237(a, radius, mode, b);
  } else clear = clearSegment(a, b, mode, radius, budget);
  if (!budget.exhausted) profile.set(edge.base, clear);
  return clear;
}
function appendPoint(graph: Graph, point: TerrainPointV231): number {
  const node = graph.points.length; graph.points.push({ x: point.x, y: point.y }); graph.adjacent.push([]); return node;
}
interface Attachment { node: number; edge: number; point: TerrainPointV231 }
function attach(graph: Graph, point: TerrainPointV231, mode: RoadNetworkModeV237, radius: 10 | 20, budget: Budget): { node: number; linked: boolean; projections: Attachment[] } {
  const source = graphV237(), exact = source.points.findIndex(p => distance(p, point) < EPS);
  if (exact >= 0) return { node: exact, linked: true, projections: [] };
  const node = appendPoint(graph, point), projections: Attachment[] = [];
  const candidates = source.edges.map((edge, id) => ({ id, edge, ...projection(point, source.points[edge.a], source.points[edge.b]) }))
    .map(candidate => ({ ...candidate, distance: distance(point, candidate.point) }))
    .filter(candidate => candidate.edge.route?.allowedModes.includes(mode) && candidate.distance <= MAX_CONNECTOR_LENGTH)
    .sort((a, b) => a.distance - b.distance || a.id - b.id).slice(0, MAX_CONNECTOR_CANDIDATES);
  for (const candidate of candidates) {
    if (budget.exhausted) break;
    if (projections.some(q => distance(q.point, candidate.point) < EPS)) continue;
    if (!clearSegment(point, candidate.point, mode, radius, budget)) continue;
    const at = candidate.t < 1e-8 ? candidate.edge.a : candidate.t > 1 - 1e-8 ? candidate.edge.b : appendPoint(graph, candidate.point);
    addEdge(graph, node, at, null);
    if (at !== candidate.edge.a) addEdge(graph, at, candidate.edge.a, candidate.edge.route, candidate.id);
    if (at !== candidate.edge.b) addEdge(graph, at, candidate.edge.b, candidate.edge.route, candidate.id);
    projections.push({ node: at, edge: candidate.id, point: candidate.point });
  }
  return { node, linked: projections.length > 0, projections };
}
function shortestPath(graph: Graph, start: number, finish: number, mode: RoadNetworkModeV237, blocked: ReadonlySet<number>): { nodes: number[]; edges: number[] } | null {
  const costs = new Float64Array(graph.points.length).fill(Infinity), previous = new Int32Array(graph.points.length).fill(-1);
  const previousEdge = new Int32Array(graph.points.length).fill(-1), closed = new Uint8Array(graph.points.length), frontier = new Set<number>([start]);
  costs[start] = 0;
  while (frontier.size) {
    let node = -1, score = Infinity;
    for (const candidate of frontier) { const estimate = costs[candidate] + distance(graph.points[candidate], graph.points[finish]); if (estimate < score) { score = estimate; node = candidate; } }
    if (node < 0) return null;
    frontier.delete(node);
    if (node === finish) {
      const nodes = [node], edges: number[] = [];
      while (node !== start) { edges.push(previousEdge[node]); node = previous[node]; if (node < 0) return null; nodes.push(node); }
      return { nodes: nodes.reverse(), edges: edges.reverse() };
    }
    closed[node] = 1;
    for (const id of graph.adjacent[node]) {
      const edge = graph.edges[id];
      if ((edge.route && !edge.route.allowedModes.includes(mode)) || (edge.base >= 0 && blocked.has(edge.base))) continue;
      const other = edge.a === node ? edge.b : edge.a; if (closed[other]) continue;
      const cost = costs[node] + edge.distance;
      if (cost < costs[other]) { costs[other] = cost; previous[other] = node; previousEdge[other] = id; frontier.add(other); }
    }
  }
  return null;
}

/** Recalculate on target/mode changes or deviation, never every render frame. */
export function planTraversalRouteV237(origin: TerrainPointV231, target: TerrainPointV231,
  options: { mode: RoadNetworkModeV237; radius?: 10 | 20; targetId?: string }): TraversalRouteV237 {
  const mode = options.mode, radius: 10 | 20 = options.radius === 10 ? 10 : options.radius === 20 ? 20 : mode === 'foot' ? 10 : 20;
  const budget: Budget = { samples: 0, exhausted: false };
  const result = (status: TraversalRouteV237['status'], points: readonly TraversalRoutePointV237[], message: string): TraversalRouteV237 => ({
    version: 237, mode, status, points, target: { x: target.x, y: target.y }, targetId: options.targetId ?? null, radius,
    distance: points.reduce((sum, p, i) => sum + (i ? distance(points[i - 1], p) : 0), 0),
    next: points[1] ?? null, nextLabel: points[1]?.label ?? '', message,
  });
  if (mode !== 'foot' && mode !== 'mount' && mode !== 'vehicle') return result('invalid', [], 'Mode de déplacement non reconnu.');
  if (!insideWorld(origin, radius) || !insideWorld(target, radius)) return result('invalid', [], 'Ce repère se trouve hors de la zone praticable.');
  const targetAccess = roadNetworkAccessV237(target, mode, radius), originAccess = roadNetworkAccessV237(origin, mode, radius);
  if (targetAccess.blocked) return result('denied', [], targetAccess.reason ?? 'Ce passage ne convient pas à ton mode de déplacement.');
  if (originAccess.blocked) return result('denied', [], originAccess.reason ?? 'Rejoins un passage compatible avec ton mode de déplacement.');
  if (roadNetworkCollisionV237(origin, radius, mode) || sampleRoadTerrainV237(origin).damage > 0)
    return result('off-network', [], 'Rejoins un sol praticable pour établir un itinéraire.');
  if (roadNetworkCollisionV237(target, radius, mode) || sampleRoadTerrainV237(target).damage > 0)
    return result('unreachable', [], 'Le repère se trouve sur un obstacle ou un sol dangereux.');
  const direct = distance(origin, target);
  if (direct <= 900 && clearSegment(origin, target, mode, radius, budget)) return result(direct <= ARRIVAL_DISTANCE ? 'arrived' : 'ready', [
    { x: origin.x, y: origin.y, label: '', kind: 'connector', roadId: null, roadKind: null },
    { x: target.x, y: target.y, label: 'Rejoindre le repère', kind: 'connector', roadId: null, roadKind: null },
  ], direct <= ARRIVAL_DISTANCE ? 'Tu es au repère.' : 'Accès direct vérifié pour ton mode de déplacement.');
  const source = graphV237(), graph: Graph = { points: source.points.slice(), edges: source.edges.slice(), adjacent: source.adjacent.map(edges => edges.slice()) };
  const start = attach(graph, origin, mode, radius, budget), finish = attach(graph, target, mode, radius, budget);
  if (!start.linked || !finish.linked || budget.exhausted)
    return result('off-network', [], 'Aucun raccord praticable vérifié ici. Rejoins une voie compatible ou l’accès du secteur.');
  for (const a of start.projections) for (const b of finish.projections) if (a.edge === b.edge && a.node !== b.node) {
    const edge = source.edges[a.edge]; addEdge(graph, a.node, b.node, edge.route, a.edge);
  }
  const blocked = new Set<number>();
  for (const [id, clear] of clearance.get(profileKey(mode, radius)) ?? []) if (!clear) blocked.add(id);
  for (let attempt = 0; attempt < MAX_PATH_ATTEMPTS; attempt++) {
    const path = shortestPath(graph, start.node, finish.node, mode, blocked); if (!path) break;
    let clear = true;
    for (const id of path.edges) if (!edgeClear(graph.edges[id], mode, radius, budget)) { clear = false; blocked.add(graph.edges[id].base); break; }
    if (budget.exhausted) break;
    if (!clear) continue;
    const points = path.nodes.map((node, i): TraversalRoutePointV237 => {
      const route = i ? graph.edges[path.edges[i - 1]].route : null;
      return { ...graph.points[node], label: i ? route?.label ?? 'Rejoindre la voie' : '', kind: pointKind(route), roadId: route?.id ?? null, roadKind: route?.kind ?? null };
    });
    return result('ready', points, 'Itinéraire vérifié pour ' + (mode === 'foot' ? 'le chasseur à pied.' : mode === 'mount' ? 'la monture.' : 'le véhicule.'));
  }
  return result('unreachable', [], 'Aucun itinéraire continu vérifié pour ce mode de déplacement.');
}

export function advanceTraversalRouteV237(route: TraversalRouteV237, origin: TerrainPointV231): TraversalRouteProgressV237 {
  const missing: TraversalRouteProgressV237 = { version: 237, mode: route.mode, status: 'off-network', distance: route.distance, next: null, nextLabel: '', deviation: Infinity, segmentIndex: -1 };
  if ((route.status !== 'ready' && route.status !== 'arrived') || route.points.length < 2 || !insideWorld(origin, route.radius)) return missing;
  let best = -1, deviation = Infinity, at: TerrainPointV231 = origin;
  for (let i = 1; i < route.points.length; i++) {
    const q = projection(origin, route.points[i - 1], route.points[i]), d = distance(origin, q.point);
    if (d <= deviation + EPS) { best = i; deviation = d; at = q.point; }
  }
  if (best < 0 || deviation > ROUTE_CORRIDOR) return { ...missing, deviation };
  if (!clearSegment(origin, at, route.mode, route.radius, { samples: 0, exhausted: false })) return { ...missing, deviation };
  let remaining = deviation + distance(at, route.points[best]);
  for (let i = best + 1; i < route.points.length; i++) remaining += distance(route.points[i - 1], route.points[i]);
  const arrived = remaining <= ARRIVAL_DISTANCE;
  return { version: 237, mode: route.mode, status: arrived ? 'arrived' : 'ready', distance: remaining, next: arrived ? null : route.points[best],
    nextLabel: arrived ? 'Tu es au repère.' : route.points[best].label, deviation, segmentIndex: best - 1 };
}

/** Small diagnostic, with fixed-size caches, for regression/performance checks. */
export function traversalNavigationStatsV237(): { nodes: number; edges: number; clearanceProfiles: number } {
  const graph = graphV237(); return { nodes: graph.points.length, edges: graph.edges.length, clearanceProfiles: clearance.size };
}
