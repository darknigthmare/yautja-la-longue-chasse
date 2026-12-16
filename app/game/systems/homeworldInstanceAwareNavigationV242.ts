/** V242 · Keep exterior route connectors outside the physical V241 buildings.
 * V237/V239 remain immutable. This wrapper adds only verified entrance legs
 * and, where a doorway is pedestrian, an advisory stop and real F transition.
 */
import { guideSurfaceV245 } from './homeworldSurfaceGuidanceV245';
import { instanceEntrancesV241, type InstanceEntranceV241 } from './homeworldInstancesV241';
import { openCollisionV225, traversalMobilityActionV238, type OpenWorldStateV225, type Vec } from './homeworldOpenWorldV225';
import { sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { planTraversalMultimodalV239, type TraversalDestinationV239, type TraversalMultimodalRouteV239, type TraversalMultimodalStageV239 } from './homeworldTraversalMultimodalV239';
import { routeAroundParkedTransportV238, advanceTraversalTransportRouteV238, type TraversalTransportRouteV238 } from './homeworldTraversalTransportGuidanceV238';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import type { TraversalRoutePointV237, TraversalRouteV237, TraversalRouteProgressV237 } from './homeworldTraversalNavigationV237';

const EPS = .001, LOCAL_RANGE = 300, LOCAL_SAMPLE_LIMIT = 8192;
/** Advisory checks use the same short native sweeps as real movement. A long
 * unmarked corridor can exceed the physics helper's single-call sample cap.
 * This budget is shared by every segment of one composed itinerary. */
export const INSTANCE_AWARE_SWEEP_LIMITS_V243 = Object.freeze({ segmentLength: 512, segmentsPerQuery: 512 });
interface SweepBudgetV243 { remaining: number; exhausted: boolean }
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const accepted = (route: TraversalRouteV237) => route.status === 'ready' || route.status === 'arrived';
const connector = (point: Vec, label: string): TraversalRoutePointV237 => ({ x: point.x, y: point.y, label, kind: 'connector', roadId: null, roadKind: null });
const sourceOf = (state: OpenWorldStateV225, point: Vec, range: number) => instanceEntrancesV241(state)
  .map(entry => ({ entry, gap: distance(point, entry) })).filter(item => item.gap <= range).sort((a, b) => a.gap - b.gap)[0]?.entry ?? null;
function nativeSweepClearV243(state: OpenWorldStateV225, a: Vec, b: Vec, mode: OpenWorldStateV225['mode'], radius: number,
  budget: SweepBudgetV243): boolean {
  if (![a.x, a.y, b.x, b.y, radius].every(Number.isFinite) || radius < 0) return false;
  const count = Math.max(1, Math.ceil(distance(a, b) / INSTANCE_AWARE_SWEEP_LIMITS_V243.segmentLength));
  if (count > budget.remaining) { budget.exhausted = true; return false; }
  budget.remaining -= count;
  const context = { ...state, mode };
  let previous = a;
  for (let i = 1; i <= count; i++) {
    const point = { x: a.x + (b.x - a.x) * i / count, y: a.y + (b.y - a.y) * i / count };
    if (openCollisionV225(point, radius, context, previous) || openCollisionV225(previous, radius, context, point)) return false;
    previous = point;
  }
  return true;
}
function staticClear(state: OpenWorldStateV225, a: Vec, b: Vec, mode = state.mode, radius: 10 | 20 = mode === 'foot' ? 10 : 20): boolean {
  const context = { ...state, mode };
  if (openCollisionV225(b, radius, context, a) || openCollisionV225(a, radius, context, b)) return false;
  const steps = Math.max(1, Math.ceil(distance(a, b) / 8)); if (steps > LOCAL_SAMPLE_LIMIT) return false;
  for (let i = 0; i <= steps; i++) {
    const p = { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps };
    if (sampleRoadTerrainV237(p).damage > 0) return false;
  }
  return true;
}
function localLeg(state: OpenWorldStateV225, entrance: InstanceEntranceV241, from: Vec, to: Vec, departing: boolean,
  mode = state.mode): TraversalRoutePointV237[] | null {
  const label = departing ? 'Quitter le seuil par son accès dégagé' : 'Rejoindre le seuil par son accès dégagé';
  const choices = departing ? [[from, entrance.approach], [from, entrance, entrance.approach]]
    : [[entrance.approach, to], [entrance.approach, entrance, to]];
  for (const choice of choices) {
    const points = choice.filter((point, index) => !index || distance(point, choice[index - 1]) > EPS);
    if (points.every((point, index) => !index || staticClear(state, points[index - 1], point, mode))) return points.map(p => connector(p, label));
  }
  return null;
}
function blocked(route: TraversalMultimodalRouteV239, text: string): TraversalMultimodalRouteV239 {
  const result = { ...route, status: 'unreachable' as const, points: [], next: null, nextLabel: '', distance: 0, message: text };
  delete result.multimodalV239; return result;
}
function compose(base: TraversalRouteV237, prefix: readonly TraversalRoutePointV237[], suffix: readonly TraversalRoutePointV237[],
  state: OpenWorldStateV225, target: TraversalDestinationV239): TraversalTransportRouteV238 {
  const points: TraversalRoutePointV237[] = [];
  for (const point of [...prefix, ...base.points, ...suffix]) {
    if (!points.length || distance(points[points.length - 1], point) > EPS) points.push({ ...point });
  }
  if (points.length === 1) points.push({ ...points[0] });
  if (points.length < 2) return blocked(base, 'Aucun raccord sûr au seuil n’a pu être confirmé.');
  const length = points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
  const route = guideSurfaceV245(routeAroundParkedTransportV238({ ...base, points, target: { x: target.x, y: target.y }, targetId: target.siteId ?? null,
    distance: length, status: length <= 36 ? 'arrived' : 'ready', next: points[1], nextLabel: points[1].label }, state), state);
  if (!accepted(route)) return route;
  const budget: SweepBudgetV243 = { remaining: INSTANCE_AWARE_SWEEP_LIMITS_V243.segmentsPerQuery, exhausted: false };
  for (let i = 1; i < route.points.length; i++) {
    // The existing graph already proves ground and mode access; the new physical
    // structures and any local parked body must also agree with every segment.
    if (!nativeSweepClearV243(state, route.points[i - 1], route.points[i], route.mode, route.radius, budget)
      || route.parkingV238 && parkedTransportCollisionV238(route.parkingV238, route.points[i], route.radius, route.points[i - 1]))
      return blocked(route, budget.exhausted ? 'Ce trajet dépasse la portée de vérification. Choisis un repère intermédiaire.'
        : 'Un obstacle coupe ce raccord. Rejoins l’accès dégagé indiqué sur la carte.');
  }
  return route;
}
function targetCopy(target: TraversalDestinationV239): TraversalDestinationV239 {
  return { x: target.x, y: target.y, ...(target.label !== undefined ? { label: target.label } : {}), ...(target.siteId !== undefined ? { siteId: target.siteId } : {}) };
}

export function planInstanceAwareTraversalV242(state: OpenWorldStateV225, target: TraversalDestinationV239,
  previousTransfer?: TraversalMultimodalStageV239 | null): TraversalMultimodalRouteV239 {
  if (state.huntsVersion !== 242 || state.instancesVersion !== 241 || state.instancesV241?.activeZoneId)
    return planTraversalMultimodalV239(state, target, previousTransfer);
  const source = sourceOf(state, state, LOCAL_RANGE), destination = sourceOf(state, target, 110);
  if (!source && !destination) {
    const route = planTraversalMultimodalV239(state, target, previousTransfer);
    return route.multimodalV239 ? route : guideSurfaceV245(route, state);
  }
  const start = source?.approach ?? state, end = destination?.approach ?? target;
  const context = { ...state, x: start.x, y: start.y };
  const previous = previousTransfer?.transfer.roadId.startsWith('v242-entrance:') ? undefined : previousTransfer;
  const main = planTraversalMultimodalV239(context, { ...end, ...(destination ? {} : { label: target.label, siteId: target.siteId }) }, previous);
  if (!accepted(main)) return main;
  const prefix = source ? localLeg(state, source, state, start, true) : [];
  if (!prefix) return blocked(main, 'Rejoins le milieu du seuil pour retrouver son accès dégagé.');
  if (main.multimodalV239) {
    const stage = main.multimodalV239, footContext = { ...state, mode: 'foot' as const };
    const suffix = destination ? localLeg(footContext, destination, end, target, false, 'foot') : [];
    if (!suffix) return blocked(main, 'La dépose proposée ne possède pas de raccord piéton sûr au seuil.');
    const footRoute = compose(stage.footRoute, [], suffix, footContext, target);
    if (!accepted(footRoute)) return blocked(main, footRoute.message);
    const drive = compose(main, prefix, [], state, stage.transfer);
    return accepted(drive) ? { ...drive, multimodalV239: { ...stage, destination: targetCopy(target), footRoute } } : drive;
  }
  if (destination && destination.kind !== 'elite-wilds' && state.mode !== 'foot') {
    const approach = destination.approach, previous = main.points[main.points.length - 2];
    const heading = previous && distance(previous, approach) > EPS ? Math.atan2(approach.y - previous.y, approach.x - previous.x) : state.heading;
    const stopped = { ...state, x: approach.x, y: approach.y, heading, speed: 0 };
    const action = traversalMobilityActionV238(stopped);
    if (!action.available || action.action !== 'dismount' || !action.point)
      return blocked(main, action.reason ?? 'Aucune dépose sûre n’est disponible devant ce lieu.');
    if (state.energy <= 0 && main.status !== 'arrived') return blocked(main, 'La réserve du transport est épuisée. Descends ici si le terrain le permet.');
    const footContext: OpenWorldStateV225 = { ...stopped, mode: 'foot', mobilityV238: { ...state.mobilityV238!, parked: {
      x: approach.x, y: approach.y, heading, approach: action.point, energy: state.energy, heat: state.heat,
      condition: state.condition, overheated: state.overheated, hitCooldown: state.hitCooldown } } };
    const suffix = localLeg(footContext, destination, approach, target, false, 'foot');
    if (!suffix || !staticClear(footContext, action.point, approach, 'foot')) return blocked(main, 'Aucun passage piéton sûr ne relie la dépose au seuil.');
    const footBase: TraversalRouteV237 = { ...main, mode: 'foot', radius: 10, points: [connector(action.point, 'Descendre puis rejoindre le seuil')],
      target, targetId: target.siteId ?? null, next: null, nextLabel: '', distance: 0, message: 'Continue à pied après la descente.' };
    const footRoute = compose(footBase, [], suffix, footContext, target);
    if (!accepted(footRoute)) return blocked(main, footRoute.message);
    const transfer = { x: approach.x, y: approach.y, roadId: 'v242-entrance:' + destination.id, label: 'Dépose · ' + destination.label };
    const drive = compose(main, prefix, [], state, transfer);
    if (!accepted(drive)) return drive;
    return { ...drive, message: 'Rejoins l’accès, arrête-toi puis utilise F pour entrer à pied.', multimodalV239: {
      phase: 'transport', transfer, footRoute, destination: targetCopy(target), mode: state.mode, modelId: state.modelId } };
  }
  const suffix = destination ? localLeg(state, destination, end, target, false) : [];
  if (!suffix) return blocked(main, 'Le seuil doit être rejoint par son passage dégagé.');
  return compose(main, prefix, suffix, state, target);
}

/** A safe planned polyline does not make every shortcut from a deviating actor
 * safe. Request replanning instead of pointing through a real building corner. */
export function advanceInstanceAwareTraversalV242(route: TraversalRouteV237, state: OpenWorldStateV225): TraversalRouteProgressV237 {
  const progress = advanceTraversalTransportRouteV238(route, state);
  if (state.huntsVersion !== 242 || state.instancesVersion !== 241 || state.instancesV241?.activeZoneId
    || progress.status !== 'ready' && progress.status !== 'arrived') return progress;
  const target = progress.next ?? route.target;
  const budget: SweepBudgetV243 = { remaining: INSTANCE_AWARE_SWEEP_LIMITS_V243.segmentsPerQuery, exhausted: false };
  if (state.mode === route.mode && nativeSweepClearV243(state, state, target, route.mode, route.radius, budget)) return progress;
  return { ...progress, status: 'off-network', next: null, nextLabel: 'Recalcul du passage autour du bâtiment.', segmentIndex: -1 };
}
