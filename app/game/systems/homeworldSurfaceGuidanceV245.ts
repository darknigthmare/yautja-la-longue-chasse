/** Advisory foot detours. The simulation owns movement, warnings and damage.
 * Recompute on a route request only, never on a tick or a replay. */
import { surfaceTerritoriesV245, onRoadV225, openCollisionV225, type OpenWorldStateV225, type Vec } from './homeworldOpenWorldV225';
import { roadNetworkAtV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import type { TraversalRoutePointV237 as Point } from './homeworldTraversalNavigationV237';
import type { TraversalTransportRouteV238 } from './homeworldTraversalTransportGuidanceV238';

interface Threat extends Vec { reach: number }
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
function closest(a: Vec, b: Vec, p: Vec): Vec {
  const x = b.x - a.x, y = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)));
  return { x: a.x + x * t, y: a.y + y * t };
}
function waypoint(p: Vec): Point {
  return { x: p.x, y: p.y, kind: 'connector', roadId: null, roadKind: null, label: 'Contourner la zone de chasse' };
}
function anchor(points: readonly Point[], from: number, step: 1 | -1, centre: Vec, span: number) {
  let index = from;
  while (points[index + step] && distance(points[index], centre) < span) index += step;
  const p = points[index], d = distance(p, centre);
  if (d <= span) return { index, point: p };
  // Clip along the existing edge, preserving its already verified remainder.
  const inner = index === from ? centre : points[index - step];
  let low = 0, high = 1;
  const at = (t: number) => ({ x: inner.x + (p.x - inner.x) * t, y: inner.y + (p.y - inner.y) * t });
  for (let i = 0; i < 12; i++) {
    const mid = (low + high) / 2;
    if (distance(at(mid), centre) < span) low = mid;
    else high = mid;
  }
  return { index, point: waypoint(at(high)) };
}

export function guideSurfaceV245(route: TraversalTransportRouteV238, state: OpenWorldStateV225): TraversalTransportRouteV238 {
  if (state.questVersion !== 245 || state.instancesV241?.activeZoneId || state.mode !== 'foot'
    || route.mode !== 'foot' || route.status !== 'ready' || route.points.length < 2) return route;
  const threats = surfaceTerritoriesV245();
  // Check only short replacements. The physical sweep checks access, elevation
  // and solid bodies. Samples additionally reject damaging ground and aggro.
  let budget = 3200;
  function clear(a: Vec, b: Vec, nearby: Threat[], radius: number): boolean {
    const count = Math.max(1, Math.ceil(distance(a, b) / 20));
    if (count > budget || route.parkingV238 && parkedTransportCollisionV238(route.parkingV238, b, radius, a)) return false;
    let previous = a;
    for (let i = 1; i <= count; i++) {
      budget--;
      const p = { x: a.x + (b.x - a.x) * i / count, y: a.y + (b.y - a.y) * i / count };
      if (openCollisionV225(p, radius, state, previous) || sampleRoadTerrainV237(p).damage > 0) return false;
      // Only a patrolled carriageway grants the shorter warning range.
      const factor = onRoadV225(p, state.openTrails, state) === 'route' ? .3 : 1;
      if (nearby.some(e => distance(e, p) < e.reach * factor + 14)) return false;
      previous = p;
    }
    return true;
  }
  let points = route.points, exposed = false;
  for (const threat of threats) {
    let edge = -1, gap = threat.reach + 40;
    for (let i = 1; i < points.length; i++) {
      const d = distance(threat, closest(points[i - 1], points[i], threat));
      if (d < gap) { edge = i; gap = d; }
    }
    if (edge < 0) continue;
    const centre = closest(points[edge - 1], points[edge], threat);
    const span = threat.reach + 680;
    const start = anchor(points, edge - 1, -1, centre, span), end = anchor(points, edge, 1, centre, span);
    const length = distance(start.point, end.point);
    if (budget <= 0 || length < 200) { exposed = true; continue; }
    const tx = (end.point.x - start.point.x) / length, ty = (end.point.y - start.point.y) / length;
    const nearby = threats.filter(e => distance(e, centre) < span * 2 + e.reach);
    const sidePoint = (along: number, side: number) => waypoint({
      x: centre.x + tx * along - ty * side, y: centre.y + ty * along + tx * side,
    });
    let detour: Point[] | null = null;
    // Leave the road before the warning perimeter, then rejoin beyond it.
    // Test both shoulders; a nearby second body can close one side.
    const road = roadNetworkAtV237(centre);
    const shoulder = road?.constructed && road.kind === 'vehicle-road'
      ? Math.min(124, road.width / 2 - 12) : 0;
    search: for (const width of [threat.reach + 110, threat.reach + 250, shoulder, threat.reach + 460]) {
      if (width <= 0) continue;
      for (const sign of [-1, 1]) {
        const side = width * sign;
        for (const half of [width * .64, width, width * .35]) {
          const candidate = [start.point, sidePoint(-half, side), sidePoint(half, side), end.point];
          if (candidate.every((p, i) => !i || clear(candidate[i - 1], p, nearby, width === shoulder ? 12 : 18))) {
            detour = candidate;
            break search;
          }
        }
      }
    }
    if (!detour) { exposed = true; continue; }
    points = [...points.slice(0, start.index + Number(start.point !== points[start.index])), ...detour,
      ...points.slice(end.index + Number(end.point === points[end.index]))];
  }
  if (points === route.points && !exposed) return route;
  const message = exposed ? 'Une zone de chasse longe le trajet. Surveille les signes de présence.'
    : 'Le tracé contourne une zone de chasse. Surveille les abords du chemin.';
  return { ...route, points, next: points[1], nextLabel: points[1].label, message,
    distance: points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0) };
}
