/**
 * V238 · Repère de retour vers le transport réellement stationné.
 * Pure UI helpers and a bounded local correction around the parked footprint.
 * No simulation mutation, renderer dependency, teleportation or topology change.
 */
import { mobilityDefinition } from './mobility/catalogue';
import { OPEN_WORLD_V231, type TerrainPointV231 } from './homeworldTerrainV231';
import { roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { advanceTraversalRouteV237, type TraversalRouteV237, type TraversalRoutePointV237,
  type TraversalRouteProgressV237 } from './homeworldTraversalNavigationV237';
import { PARKED_TRANSPORT_RADIUS_V238, parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';

/** Structural input keeps this helper independent of the simulation owner. */
export interface TransportGuidanceStateV238 {
  worldVersion?: number;
  roadNetworkVersion?: number;
  traversalMobilityVersion?: number;
  modelId: string;
  mode: 'foot' | 'vehicle' | 'mount';
  mobilityV238?: {
    parked: (TerrainPointV231 & { approach: TerrainPointV231 }) | null;
  };
}
export interface ParkedTransportWaypointV238 extends TerrainPointV231 {
  kind: 'parked-transport';
  key: string;
  label: string;
  transportId: string;
}
export const PARKED_TRANSPORT_MAP_HIT_RADIUS_V238 = .022;

/** A route remains compatible with the V237 atlas. This additional footprint
 * only guards its local progression while the original transport is parked. */
export interface TraversalTransportRouteV238 extends TraversalRouteV237 {
  parkingV238?: Readonly<TerrainPointV231>;
}

const validPoint = (point: TerrainPointV231 | null | undefined): point is TerrainPointV231 => !!point
  && Number.isFinite(point.x) && Number.isFinite(point.y)
  && point.x >= 0 && point.y >= 0 && point.x <= OPEN_WORLD_V231.width && point.y <= OPEN_WORLD_V231.height;

/** The actor returns to the recorded, locally reachable boarding approach,
 * never to an arbitrary transport centre or a fabricated exploration site.
 * Valid coordinates remain targetable even if a route cannot currently be
 * verified: the planner must explain that failure, not hide the parked asset.
 */
export function parkedTransportWaypointV238(state: TransportGuidanceStateV238): ParkedTransportWaypointV238 | null {
  if (state.worldVersion !== 231 || state.roadNetworkVersion !== 237 || state.traversalMobilityVersion !== 238 || state.mode !== 'foot') return null;
  const parked = state.mobilityV238?.parked;
  if (!parked || !validPoint(parked) || !validPoint(parked.approach) || !state.modelId || state.modelId === 'foot') return null;
  const name = mobilityDefinition(state.modelId)?.name ?? 'le transport stationné';
  return {
    x: parked.approach.x, y: parked.approach.y, label: 'Retrouver ' + name,
    transportId: state.modelId, kind: 'parked-transport',
    key: ['parked-transport', state.modelId, parked.x, parked.y, parked.approach.x, parked.approach.y].join(':'),
  };
}

/** Hit-test the physical parked marker in normalized whole-world atlas space.
 * Selection yields its boarding approach and has no gameplay side effect.
 */
export function parkedTransportAtMapV238(state: TransportGuidanceStateV238, u: number, v: number): ParkedTransportWaypointV238 | null {
  if (!Number.isFinite(u) || !Number.isFinite(v) || u < 0 || u > 1 || v < 0 || v > 1) return null;
  const target = parkedTransportWaypointV238(state), parked = state.mobilityV238?.parked;
  if (!target || !parked) return null;
  const distance = Math.hypot(u - parked.x / OPEN_WORLD_V231.width, v - parked.y / OPEN_WORLD_V231.height);
  return distance <= PARKED_TRANSPORT_MAP_HIT_RADIUS_V238 ? target : null;
}

const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a: TerrainPointV231, b: TerrainPointV231, t: number): TerrainPointV231 =>
  ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const EPS = .001;
const LOCAL_RINGS = 3;
const RING_POINTS = 16;
const MAX_LOCAL_SAMPLES = 8192;

function localEndpoint(a: TerrainPointV231, b: TerrainPointV231, centre: TerrainPointV231,
  radius: number, entering: boolean): TerrainPointV231 {
  const endpoint = entering ? a : b;
  if (distance(endpoint, centre) <= radius) return { x: endpoint.x, y: endpoint.y };
  const dx = b.x - a.x, dy = b.y - a.y, px = a.x - centre.x, py = a.y - centre.y;
  const aa = dx * dx + dy * dy, bb = 2 * (px * dx + py * dy), cc = px * px + py * py - radius * radius;
  const root = Math.sqrt(Math.max(0, bb * bb - 4 * aa * cc));
  const t = (-bb + (entering ? -root : root)) / (2 * aa || 1);
  return lerp(a, b, Math.max(0, Math.min(1, t)));
}

/** At most 50 vertices and 176 candidate edges. Only sampled, bidirectionally
 * clear edges enter the graph; reaching the budget never creates a fallback. */
function localDetour(from: TerrainPointV231, to: TerrainPointV231, parked: TerrainPointV231,
  radius: 10 | 20): TerrainPointV231[] | null {
  const clearance = PARKED_TRANSPORT_RADIUS_V238 + radius;
  if (distance(from, parked) < clearance || distance(to, parked) < clearance) return null;
  const nodes: TerrainPointV231[] = [from, to], radii = [clearance + 12, clearance + 38, clearance + 74];
  const angle = Math.atan2(to.y - parked.y, to.x - parked.x);
  for (const ring of radii) for (let i = 0; i < RING_POINTS; i++) {
    const theta = angle + i * Math.PI * 2 / RING_POINTS;
    nodes.push({ x: parked.x + Math.cos(theta) * ring, y: parked.y + Math.sin(theta) * ring });
  }
  const adjacent: { node: number; length: number }[][] = nodes.map(() => []);
  let samples = 0;
  const clear = (a: TerrainPointV231, b: TerrainPointV231): boolean => {
    if (parkedTransportCollisionV238(parked, b, radius, a)) return false;
    if ([a, b].some(p => !validPoint(p) || p.x < radius || p.y < radius
      || p.x > OPEN_WORLD_V231.width - radius || p.y > OPEN_WORLD_V231.height - radius)) return false;
    const count = Math.max(1, Math.ceil(distance(a, b) / 4));
    if (samples + count + 1 > MAX_LOCAL_SAMPLES) return false;
    let previous = a;
    for (let i = 0; i <= count; i++) {
      samples++;
      const point = lerp(a, b, i / count);
      if (roadNetworkCollisionV237(point, radius, 'foot', previous)
        || roadNetworkCollisionV237(previous, radius, 'foot', point) || sampleRoadTerrainV237(point).damage > 0) return false;
      previous = point;
    }
    return true;
  };
  const edge = (a: number, b: number) => {
    if (!clear(nodes[a], nodes[b])) return;
    const length = distance(nodes[a], nodes[b]);
    adjacent[a].push({ node: b, length }); adjacent[b].push({ node: a, length });
  };
  for (let ring = 0; ring < LOCAL_RINGS; ring++) for (let i = 0; i < RING_POINTS; i++) {
    const node = 2 + ring * RING_POINTS + i;
    edge(node, 2 + ring * RING_POINTS + (i + 1) % RING_POINTS);
    if (ring > 0) edge(node, node - RING_POINTS);
  }
  for (let i = 2; i < nodes.length; i++) { edge(0, i); edge(1, i); }
  const costs = new Float64Array(nodes.length).fill(Infinity), previous = new Int32Array(nodes.length).fill(-1);
  const visited = new Uint8Array(nodes.length); costs[0] = 0;
  for (let iteration = 0; iteration < nodes.length; iteration++) {
    let node = -1, cost = Infinity;
    for (let i = 0; i < nodes.length; i++) if (!visited[i] && costs[i] < cost) { node = i; cost = costs[i]; }
    if (node < 0) return null;
    if (node === 1) {
      const path: TerrainPointV231[] = [];
      for (let at = 1; at >= 0; at = previous[at]) path.push(nodes[at]);
      return path.reverse();
    }
    visited[node] = 1;
    for (const next of adjacent[node]) if (cost + next.length < costs[next.node]) {
      costs[next.node] = cost + next.length; previous[next.node] = node;
    }
  }
  return null;
}

/** Apply once when a V237 route is planned, for any target while walking with a
 * parked transport. The static route remains authoritative outside the small
 * local correction. Old outings and routes without parking are returned as-is. */
export function routeAroundParkedTransportV238(route: TraversalRouteV237,
  state: TransportGuidanceStateV238): TraversalTransportRouteV238 {
  if (!parkedTransportWaypointV238(state) || route.mode !== 'foot'
    || (route.status !== 'ready' && route.status !== 'arrived') || route.points.length < 2) return route;
  const body = state.mobilityV238!.parked!, parked = { x: body.x, y: body.y };
  let first = -1, last = -1;
  for (let i = 1; i < route.points.length; i++) if (parkedTransportCollisionV238(parked, route.points[i], route.radius, route.points[i - 1])) {
    if (first < 0) first = i; last = i;
  }
  if (first < 0) return { ...route, parkingV238: parked };
  const localRadius = PARKED_TRANSPORT_RADIUS_V238 + route.radius + 90;
  const from = localEndpoint(route.points[first - 1], route.points[first], parked, localRadius, true);
  const to = localEndpoint(route.points[last - 1], route.points[last], parked, localRadius, false);
  const detour = localDetour(from, to, parked, route.radius);
  const unavailable = (): TraversalTransportRouteV238 => ({ ...route, status: 'unreachable', points: [], next: null,
    nextLabel: '', distance: 0, parkingV238: parked,
    message: 'Le transport stationné coupe ce trajet. Aucun contournement local sûr n’a pu être vérifié.' });
  if (!detour) return unavailable();
  const points: TraversalRoutePointV237[] = route.points.slice(0, first);
  const append = (point: TraversalRoutePointV237) => {
    if (!points.length || distance(points[points.length - 1], point) > EPS) points.push(point);
  };
  for (const point of detour) append({ ...point, label: 'Contourner le transport stationné', kind: 'connector', roadId: null, roadKind: null });
  for (const point of route.points.slice(last)) append(point);
  if (points.length < 2 || points.some((point, i) => i > 0 && parkedTransportCollisionV238(parked, point, route.radius, points[i - 1])))
    return unavailable();
  // Preserve the actual target label when the clipped local endpoint was it.
  points[points.length - 1] = { ...route.points[route.points.length - 1] };
  const length = points.reduce((sum, point, i) => sum + (i ? distance(points[i - 1], point) : 0), 0);
  return { ...route, status: length <= 36 ? 'arrived' : 'ready', points, distance: length, next: points[1],
    nextLabel: points[1].label, message: 'Contournement du transport stationné vérifié à pied.', parkingV238: parked };
}

/** The nearest static segment must never invite a shortcut through the body
 * after the player deviates from the local detour. The scene may then replan. */
export function advanceTraversalTransportRouteV238(route: TraversalRouteV237,
  origin: TerrainPointV231): TraversalRouteProgressV237 {
  const progress = advanceTraversalRouteV237(route, origin), parked = (route as TraversalTransportRouteV238).parkingV238;
  if (!parked || route.mode !== 'foot' || (progress.status !== 'ready' && progress.status !== 'arrived')) return progress;
  const next = progress.next ?? route.target;
  if (!parkedTransportCollisionV238(parked, next, route.radius, origin)) return progress;
  return { ...progress, status: 'off-network', next: null, nextLabel: 'Contourne le transport stationné.', segmentIndex: -1 };
}
