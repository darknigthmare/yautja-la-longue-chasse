/**
 * V236 · Guidage sur les chaussées et les accès de la Traversée libre.
 * This is a route aid, not autopilot. It never mutates the world or its rewards.
 * The small authored graph is cached; clearance is checked lazily against the
 * same terrain AND scattered obstacles as player movement. Unknown connectors
 * never become a purportedly walkable straight line across the landscape.
 */
import { openCollisionV225 } from './homeworldOpenWorldV225';
import { explorationSitesV232 } from './homeworldExplorationV232';
import {
  OPEN_WORLD_V231, sampleTerrainV231, terrainRoutesV231, type TerrainPointV231,
} from './homeworldTerrainV231';

export type TraversalRouteStatusV236 = 'ready' | 'arrived' | 'off-network' | 'unreachable' | 'invalid';
export type TraversalRouteKindV236 = 'road' | 'trail' | 'approach' | 'site' | 'connector';
export interface TraversalRoutePointV236 extends TerrainPointV231 {
  /** Instruction for the segment ending at this point. */
  label: string;
  kind: TraversalRouteKindV236;
}
export interface TraversalRouteV236 {
  status: TraversalRouteStatusV236;
  points: readonly TraversalRoutePointV236[];
  target: TerrainPointV231;
  targetId: string | null;
  radius: 10 | 20;
  distance: number;
  next: TraversalRoutePointV236 | null;
  nextLabel: string;
  message: string;
}
export interface TraversalRouteProgressV236 {
  status: 'ready' | 'arrived' | 'off-network';
  distance: number;
  next: TraversalRoutePointV236 | null;
  nextLabel: string;
  deviation: number;
  segmentIndex: number;
}
interface Segment {
  a: TerrainPointV231; b: TerrainPointV231;
  kind: Exclude<TraversalRouteKindV236, 'connector'>; label: string; splits: number[];
}
interface Edge { a: number; b: number; distance: number; kind: TraversalRouteKindV236; label: string; base: number }
interface Graph { points: TerrainPointV231[]; edges: Edge[]; adjacent: number[][] }
interface Budget { samples: number; exhausted: boolean }
const EPS = .001;
const MAX_SAMPLES = 32000;
const MAX_CONNECTOR_LENGTH = 2600;
const MAX_CONNECTOR_CANDIDATES = 16;
const MAX_PATH_ATTEMPTS = 12;
const MAX_GRAPH_NODES = 1024;
const ARRIVAL_DISTANCE = 36;
const ROUTE_CORRIDOR = 96;
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: TerrainPointV231, b: TerrainPointV231, t: number): TerrainPointV231 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const projection = (p: TerrainPointV231, a: TerrainPointV231, b: TerrainPointV231) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return { point: lerp(a, b, t), t };
};
const insideWorld = (p: TerrainPointV231, radius: number) => Number.isFinite(p.x) && Number.isFinite(p.y)
  && p.x >= radius && p.y >= radius && p.x <= OPEN_WORLD_V231.width - radius && p.y <= OPEN_WORLD_V231.height - radius;
const cross = (a: TerrainPointV231, b: TerrainPointV231) => a.x * b.y - a.y * b.x;
let cachedGraph: Graph | null = null;
/** Fixed world version, only the two actual player radii. No growing query cache. */
const clearance = new Map<10 | 20, Map<number, boolean>>();

function addEdge(graph: Graph, a: number, b: number, kind: TraversalRouteKindV236, label: string, base = -1): number {
  const id = graph.edges.length;
  graph.edges.push({ a, b, distance: distance(graph.points[a], graph.points[b]), kind, label, base });
  graph.adjacent[a].push(id); graph.adjacent[b].push(id);
  return id;
}
function graphV236(): Graph {
  if (cachedGraph) return cachedGraph;
  const raw: Segment[] = [];
  for (const route of terrainRoutesV231()) for (let k = 1; k < route.points.length; k++) {
    raw.push({ a: route.points[k - 1], b: route.points[k], kind: route.kind, splits: [0, 1],
      label: route.kind === 'road' ? 'Suivre la route du clan' : route.kind === 'trail'
        ? 'Suivre la liaison de frontière' : 'Rejoindre l’accès du secteur' });
  }
  for (const site of explorationSitesV232()) for (let k = 1; k < site.approach.length; k++) {
    raw.push({ a: site.approach[k - 1], b: site.approach[k], kind: 'site', splits: [0, 1], label: 'Accès par la rampe · ' + site.label });
  }
  // Split both lines at true junctions, including projected approach endpoints
  // along a long road. Merely connecting route endpoints would miss 80 spurs.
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
    if (id >= MAX_GRAPH_NODES) throw new Error('Traversal route graph exceeds its bounded topology.');
    graph.points.push({ ...p }); graph.adjacent.push([]); nodes.set(key, id); return id;
  };
  for (const segment of raw) {
    const parts = segment.splits.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 1e-8);
    for (let i = 1; i < parts.length; i++) {
      const a = node(lerp(segment.a, segment.b, parts[i - 1])), b = node(lerp(segment.a, segment.b, parts[i]));
      if (a === b) continue;
      const key = Math.min(a, b) + ':' + Math.max(a, b); if (pairs.has(key)) continue; pairs.add(key);
      const id = addEdge(graph, a, b, segment.kind, segment.label); graph.edges[id].base = id;
    }
  }
  cachedGraph = graph; return graph;
}

/** Small steps on ramps/connectors preserve the 18-unit vertical step contract.
 * On an authored road, 24-unit sampling is below the minimum obstacle diameter;
 * its whole centerline is also cleared by the same world geometry.
 */
function clearSegment(a: TerrainPointV231, b: TerrainPointV231, radius: 10 | 20, step: number, budget: Budget): boolean {
  if (!insideWorld(a, radius) || !insideWorld(b, radius)) return false;
  const count = Math.max(1, Math.ceil(distance(a, b) / step));
  if (budget.samples + count + 1 > MAX_SAMPLES) { budget.exhausted = true; return false; }
  let previous = a;
  for (let i = 0; i <= count; i++) {
    budget.samples++;
    const p = lerp(a, b, i / count);
    if (openCollisionV225(p, radius, 231, previous) || openCollisionV225(previous, radius, 231, p) || sampleTerrainV231(p).damage > 0) return false;
    previous = p;
  }
  return true;
}
function edgeClear(edge: Edge, radius: 10 | 20, budget: Budget): boolean {
  if (edge.base < 0) return true; // Query connectors were individually checked before attachment.
  let profile = clearance.get(radius); if (!profile) { profile = new Map(); clearance.set(radius, profile); }
  const known = profile.get(edge.base); if (known !== undefined) return known;
  const source = graphV236(), base = source.edges[edge.base];
  const clear = clearSegment(source.points[base.a], source.points[base.b], radius, base.kind === 'site' ? 4 : 24, budget);
  if (!budget.exhausted) profile.set(edge.base, clear);
  return clear;
}
function appendPoint(graph: Graph, p: TerrainPointV231): number {
  const id = graph.points.length; graph.points.push({ x: p.x, y: p.y }); graph.adjacent.push([]); return id;
}
interface Attachment { node: number; edge: number; point: TerrainPointV231 }
function attach(graph: Graph, p: TerrainPointV231, radius: 10 | 20, budget: Budget): { node: number; linked: boolean; projections: Attachment[] } {
  const source = graphV236();
  const exact = source.points.findIndex(q => distance(p, q) < EPS);
  if (exact >= 0) return { node: exact, linked: true, projections: [] };
  const origin = appendPoint(graph, p), projections: Attachment[] = [];
  const candidates = source.edges.map((edge, id) => ({ id, edge, ...projection(p, source.points[edge.a], source.points[edge.b]) }))
    .map(candidate => ({ ...candidate, distance: distance(p, candidate.point) }))
    .filter(candidate => candidate.distance <= MAX_CONNECTOR_LENGTH).sort((a, b) => a.distance - b.distance || a.id - b.id).slice(0, MAX_CONNECTOR_CANDIDATES);
  for (const candidate of candidates) {
    if (budget.exhausted) break;
    if (projections.some(q => distance(q.point, candidate.point) < EPS)) continue;
    if (!clearSegment(p, candidate.point, radius, 4, budget)) continue;
    const at = candidate.t < 1e-8 ? candidate.edge.a : candidate.t > 1 - 1e-8 ? candidate.edge.b : appendPoint(graph, candidate.point);
    addEdge(graph, origin, at, 'connector', 'Rejoindre la chaussée');
    if (at !== candidate.edge.a) addEdge(graph, at, candidate.edge.a, candidate.edge.kind, candidate.edge.label, candidate.id);
    if (at !== candidate.edge.b) addEdge(graph, at, candidate.edge.b, candidate.edge.kind, candidate.edge.label, candidate.id);
    projections.push({ node: at, edge: candidate.id, point: candidate.point });
  }
  return { node: origin, linked: projections.length > 0, projections };
}
function shortestPath(graph: Graph, start: number, finish: number, blocked: ReadonlySet<number>): { nodes: number[]; edges: number[] } | null {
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
      const edge = graph.edges[id]; if (edge.base >= 0 && blocked.has(edge.base)) continue;
      const other = edge.a === node ? edge.b : edge.a; if (closed[other]) continue;
      const cost = costs[node] + edge.distance;
      if (cost < costs[other]) { costs[other] = cost; previous[other] = node; previousEdge[other] = id; frontier.add(other); }
    }
  }
  return null;
}

/** Call on destination changes or off-route movement, not from a render loop. */
export function planTraversalRouteV236(origin: TerrainPointV231, target: TerrainPointV231,
  options: { radius?: 10 | 20; targetId?: string } = {}): TraversalRouteV236 {
  const radius = options.radius === 10 ? 10 : 20, budget: Budget = { samples: 0, exhausted: false };
  const result = (status: TraversalRouteStatusV236, points: readonly TraversalRoutePointV236[], message: string): TraversalRouteV236 => ({
    status, points, target: { x: target.x, y: target.y }, targetId: options.targetId ?? null, radius,
    distance: points.reduce((sum, p, i) => sum + (i ? distance(points[i - 1], p) : 0), 0),
    next: points[1] ?? null, nextLabel: points[1]?.label ?? '', message,
  });
  if (!insideWorld(origin, radius) || !insideWorld(target, radius)) return result('invalid', [], 'Ce repère se trouve hors de la zone praticable.');
  if (openCollisionV225(origin, radius, 231) || sampleTerrainV231(origin).damage > 0)
    return result('off-network', [], 'Rejoins un sol praticable pour établir un itinéraire.');
  if (openCollisionV225(target, radius, 231) || sampleTerrainV231(target).damage > 0)
    return result('unreachable', [], 'Le repère se trouve sur un obstacle ou un sol dangereux.');
  const direct = distance(origin, target);
  if (direct <= 900 && clearSegment(origin, target, radius, 4, budget)) {
    return result(direct <= ARRIVAL_DISTANCE ? 'arrived' : 'ready', [
      { x: origin.x, y: origin.y, kind: 'connector', label: '' },
      { x: target.x, y: target.y, kind: 'connector', label: 'Rejoindre le repère' },
    ], direct <= ARRIVAL_DISTANCE ? 'Tu es au repère.' : 'Accès direct vérifié.');
  }
  const source = graphV236(), graph: Graph = { points: source.points.slice(), edges: source.edges.slice(), adjacent: source.adjacent.map(edges => edges.slice()) };
  const start = attach(graph, origin, radius, budget), finish = attach(graph, target, radius, budget);
  if (!start.linked || !finish.linked || budget.exhausted)
    return result('off-network', [], 'Aucun raccord praticable vérifié ici. Rejoins une chaussée ou l’accès du secteur.');
  for (const a of start.projections) for (const b of finish.projections) if (a.edge === b.edge && a.node !== b.node) {
    const edge = source.edges[a.edge]; addEdge(graph, a.node, b.node, edge.kind, edge.label, a.edge);
  }
  const blocked = new Set<number>();
  for (const [id, clear] of clearance.get(radius) ?? []) if (!clear) blocked.add(id);
  for (let attempt = 0; attempt < MAX_PATH_ATTEMPTS; attempt++) {
    const path = shortestPath(graph, start.node, finish.node, blocked); if (!path) break;
    let clear = true;
    for (const id of path.edges) if (!edgeClear(graph.edges[id], radius, budget)) {
      clear = false; blocked.add(graph.edges[id].base); break;
    }
    if (budget.exhausted) break;
    if (!clear) continue;
    const points = path.nodes.map((node, i): TraversalRoutePointV236 => ({ ...graph.points[node],
      label: i ? graph.edges[path.edges[i - 1]].label : '', kind: i ? graph.edges[path.edges[i - 1]].kind : 'connector' }));
    // Keep actual junctions and ramp corners. Do not straighten a checked route
    // across an unchecked cliff, even when it would look shorter on the atlas.
    return result('ready', points, 'Itinéraire par les passages vérifiés.');
  }
  return result('unreachable', [], 'Aucun itinéraire continu vérifié vers ce repère. Rejoins son accès depuis la chaussée.');
}

/** Cheap progress over a previously checked polyline. A local connector is
 * checked before choosing the next waypoint; leaving the corridor requests a
 * new plan rather than pointing across an obstacle. Does not rebuild the graph.
 */
export function advanceTraversalRouteV236(route: TraversalRouteV236, origin: TerrainPointV231): TraversalRouteProgressV236 {
  const missing: TraversalRouteProgressV236 = { status: 'off-network', distance: route.distance, next: null, nextLabel: '', deviation: Infinity, segmentIndex: -1 };
  if ((route.status !== 'ready' && route.status !== 'arrived') || route.points.length < 2 || !insideWorld(origin, route.radius)) return missing;
  let best = -1, deviation = Infinity, at: TerrainPointV231 = origin;
  for (let i = 1; i < route.points.length; i++) {
    const q = projection(origin, route.points[i - 1], route.points[i]), d = distance(origin, q.point);
    if (d <= deviation + EPS) { best = i; deviation = d; at = q.point; }
  }
  if (best < 0 || deviation > ROUTE_CORRIDOR) return { ...missing, deviation };
  const budget: Budget = { samples: 0, exhausted: false };
  if (!clearSegment(origin, at, route.radius, 4, budget)) return { ...missing, deviation };
  let remaining = deviation + distance(at, route.points[best]);
  for (let i = best + 1; i < route.points.length; i++) remaining += distance(route.points[i - 1], route.points[i]);
  const arrived = remaining <= ARRIVAL_DISTANCE;
  return { status: arrived ? 'arrived' : 'ready', distance: remaining, next: arrived ? null : route.points[best],
    nextLabel: arrived ? 'Tu es au repère.' : route.points[best].label, deviation, segmentIndex: best - 1 };
}
