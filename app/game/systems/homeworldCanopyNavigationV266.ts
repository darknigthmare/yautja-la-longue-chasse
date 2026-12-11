/** Advisory clearance of a plotted route using the unchanged V262 carry body.
 * No command, position, ownership, replay field or new collision shape is made. */
import { canopyCarryClearanceV262, canopyCarryEnabledV262, canopyIsCarriedV262 } from './homeworldCanopyCarryV262';
import { activeInstanceZoneV241, instanceEntrancesV241 } from './homeworldInstancesV241';
import { openCollisionV225, type OpenWorldStateV225, type Vec } from './homeworldOpenWorldV225';
import { sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import type { TraversalMultimodalRouteV239 } from './homeworldTraversalMultimodalV239';
import type { TraversalRouteProgressV237 } from './homeworldTraversalNavigationV237';

/** Each native V262 call accepts at most 180 units. Splitting at 128 leaves its
 * own terrain sampling and swept vehicle clearance authoritative. */
export const CANOPY_NAVIGATION_LIMITS_V266 = Object.freeze({ segmentLength: 128, sweepsPerQuery: 512,
  pointsPerQuery: 2048, progressSweeps: 8, progressLookAhead: 128 });
export interface CanopyRouteDiagnosticV266 {
  readonly version: 266;
  readonly status: 'clear' | 'blocked' | 'unverified';
  readonly reason: 'passage' | 'turn' | 'budget' | 'invalid' | null;
  readonly checkedSweeps: number;
  /** Player coordinate of the first refused or unverified step, not a new body. */
  readonly point: Vec | null;
  readonly segmentIndex: number | null;
  readonly requiresPlacementAtTarget: boolean;
  readonly message: string;
}
const EPS = .001;
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const finitePoint = (p: Vec) => Number.isFinite(p.x) && Number.isFinite(p.y);
const enabled = (state: OpenWorldStateV225) => canopyCarryEnabledV262(state) && canopyIsCarriedV262(state) && !activeInstanceZoneV241(state);

/** Checks a polyline and its standing direction changes with the actual carried
 * body's offset and sweep. A rejected polyline does not rule out other routes.
 * Limits return "unverified", never a false collision or a successful route. */
function diagnoseWithLimit(state: OpenWorldStateV225, points: readonly Vec[],
  requiresPlacementAtTarget: boolean, sweepLimit: number): CanopyRouteDiagnosticV266 | null {
  if (!enabled(state)) return null;
  let checkedSweeps = 0;
  const result = (status: CanopyRouteDiagnosticV266['status'], reason: CanopyRouteDiagnosticV266['reason'],
    point: Vec | null, segmentIndex: number | null, message: string): CanopyRouteDiagnosticV266 => ({
    version: 266, status, reason, checkedSweeps, point: point ? { x: point.x, y: point.y } : null,
    segmentIndex, requiresPlacementAtTarget, message,
  });
  if (!finitePoint(state) || !Number.isFinite(state.heading) || points.length < 2
    || points.length > CANOPY_NAVIGATION_LIMITS_V266.pointsPerQuery || !points.every(finitePoint))
    return result('unverified', 'invalid', null, null, 'Ce tracé ne peut pas être contrôlé avec le Canopy. Choisis un nouveau repère.');

  let previous = state;
  const sweep = (next: Vec & { heading: number }, segmentIndex: number, turn: boolean): CanopyRouteDiagnosticV266 | null => {
    if (checkedSweeps >= sweepLimit)
      return result('unverified', 'budget', next, segmentIndex,
        'Le contrôle du Canopy atteint sa limite sur ce tracé. Choisis un repère intermédiaire plus proche.');
    checkedSweeps++;
    let hazardousFooting = false;
    const terrainSteps = Math.max(1, Math.ceil(distance(previous, next) / 8));
    for (let index = 0; index <= terrainSteps && !hazardousFooting; index++)
      hazardousFooting = sampleRoadTerrainV237({ x: previous.x + (next.x - previous.x) * index / terrainSteps,
        y: previous.y + (next.y - previous.y) * index / terrainSteps }).damage > 0;
    if (!canopyCarryClearanceV262(state, next, previous) || openCollisionV225(next, 10, state, previous)
      || hazardousFooting)
      return result('blocked', turn ? 'turn' : 'passage', next, segmentIndex, turn
        ? 'Le changement de côté du Canopy manque de dégagement sur ce tracé. Rejoins un espace plus large ou pose-le avant de tourner.'
        : 'Ce tracé piéton ne laisse pas passer le Canopy porté. Rejoins un passage plus large ou pose-le dans un endroit dégagé.');
    previous = { ...state, x: next.x, y: next.y, heading: next.heading };
    return null;
  };
  const initial = sweep(previous, 0, false);
  if (initial) return initial;
  for (let index = 0; index < points.length; index++) {
    const target = points[index], length = distance(previous, target);
    if (!Number.isFinite(length)) return result('unverified', 'invalid', null, index,
      'Ce tracé ne peut pas être contrôlé avec le Canopy. Choisis un nouveau repère.');
    if (length <= EPS) continue;
    const start = previous, heading = Math.atan2(target.y - start.y, target.x - start.x);
    // V262's offset changes sides with cos(heading). Turning is checked before
    // translation, so the 100-unit cross-body sweep cannot be skipped at a bend.
    const turning = sweep({ x: start.x, y: start.y, heading }, Math.max(0, index - 1), true);
    if (turning) return turning;
    const steps = Math.max(1, Math.ceil(length / CANOPY_NAVIGATION_LIMITS_V266.segmentLength));
    for (let step = 1; step <= steps; step++) {
      const refusal = sweep({ x: start.x + (target.x - start.x) * step / steps,
        y: start.y + (target.y - start.y) * step / steps, heading }, Math.max(0, index - 1), false);
      if (refusal) return refusal;
    }
  }
  return result('clear', null, null, null, requiresPlacementAtTarget
    ? 'Le tracé extérieur est contrôlé avec le Canopy porté. Pose-le dans un endroit dégagé avant de franchir le seuil.'
    : 'Ce tracé est contrôlé avec l’encombrement actuel du Canopy. Reste sur ce passage ; les seuils demandent toujours de le poser dehors.');
}

export function diagnoseCanopyRouteV266(state: OpenWorldStateV225, points: readonly Vec[],
  requiresPlacementAtTarget = false): CanopyRouteDiagnosticV266 | null {
  return diagnoseWithLimit(state, points, requiresPlacementAtTarget, CANOPY_NAVIGATION_LIMITS_V266.sweepsPerQuery);
}

/** Preserve the destination, but do not draw a verified line through a refused
 * carry passage. The original pedestrian planner and all old callers survive. */
export function checkCanopyNavigationRouteV266(state: OpenWorldStateV225, route: TraversalMultimodalRouteV239): {
  route: TraversalMultimodalRouteV239; diagnostic?: CanopyRouteDiagnosticV266;
} {
  if (!enabled(state) || route.mode !== 'foot' || route.status !== 'ready' && route.status !== 'arrived') return { route };
  const entrance = state.instancesVersion === 241 && instanceEntrancesV241(state)
    .some(entry => distance(entry, route.target) <= 110);
  // An arrived producer may keep only its endpoint (or no polyline). Confirm
  // that nearby endpoint; an absent distant route is still not verified.
  const points = route.status === 'arrived' && route.points.length < 2 && distance(state, route.target) <= 36
    ? [state, route.target] : route.points;
  const diagnostic = diagnoseCanopyRouteV266(state, points, !!entrance);
  if (!diagnostic) return { route };
  if (diagnostic.status === 'clear') return { route: { ...route, message: diagnostic.message }, diagnostic };
  return { route: { ...route, status: 'unreachable', points: [], next: null, nextLabel: '', distance: 0,
    message: diagnostic.message }, diagnostic };
}

/** Rejoin the nearest checked segment before following it. Only a short local
 * lookahead is checked and suggested each frame, never a long diagonal to a
 * distant waypoint. The full plotted route remains cached. */
export function advanceCanopyNavigationV266(state: OpenWorldStateV225, route: TraversalMultimodalRouteV239,
  progress: TraversalRouteProgressV237, diagnostic?: CanopyRouteDiagnosticV266): TraversalRouteProgressV237 {
  if (!diagnostic || diagnostic.status !== 'clear' || !enabled(state)
    || progress.status !== 'ready' && progress.status !== 'arrived') return progress;
  if (progress.status === 'arrived') {
    const arrival = diagnoseWithLimit(state, [state, route.target], false, CANOPY_NAVIGATION_LIMITS_V266.progressSweeps);
    if (!arrival || arrival.status === 'clear') return progress;
    return { ...progress, status: 'off-network', next: null, nextLabel: arrival.message, segmentIndex: -1 };
  }
  const a = route.points[progress.segmentIndex], b = route.points[progress.segmentIndex + 1];
  if (!a || !b) return { ...progress, status: 'off-network', next: null,
    nextLabel: 'Rejoins un passage dégagé pour recalculer le tracé du Canopy.', segmentIndex: -1 };
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((state.x - a.x) * dx + (state.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  const at = { x: a.x + dx * t, y: a.y + dy * t }, remaining = distance(at, b);
  const deviation = distance(state, at);
  // The native route corridor is 96 units. Keep the extra work bounded even
  // if a caller provides progress inconsistent with the actor's position.
  if (deviation > 96) return { ...progress, status: 'off-network', next: null,
    nextLabel: 'Ton écart au tracé est trop grand pour guider le Canopy ici.', segmentIndex: -1 };
  const fraction = remaining > EPS ? Math.min(1, (CANOPY_NAVIGATION_LIMITS_V266.progressLookAhead - deviation) / remaining) : 1;
  const ahead = { x: at.x + (b.x - at.x) * fraction, y: at.y + (b.y - at.y) * fraction };
  const rejoin = deviation > 4;
  const connector = diagnoseWithLimit(state, rejoin ? [state, at, ahead] : [state, ahead], false,
    CANOPY_NAVIGATION_LIMITS_V266.progressSweeps);
  if (!connector || connector.status === 'clear') {
    const next = { ...b, ...(rejoin ? at : ahead), kind: 'connector' as const,
      label: rejoin ? 'Rejoindre le tracé contrôlé avec le Canopy' : b.label };
    return { ...progress, next, nextLabel: next.label };
  }
  return { ...progress, status: 'off-network', next: null, nextLabel: connector.message, segmentIndex: -1 };
}
