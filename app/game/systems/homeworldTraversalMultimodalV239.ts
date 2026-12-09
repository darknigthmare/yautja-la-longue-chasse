/** V239 · A bounded, advisory transport → foot itinerary.
 * The player still drives and requests the real V238 dismount. This module
 * neither advances the simulation nor changes topology, input or settlement.
 */
import { type TerrainPointV231 } from './homeworldTerrainV231';
import { roadNetworkAccessV237, type RoadNetworkRouteV237 } from './homeworldRoadNetworkV237';
import { planTraversalRouteV237, type TraversalRouteV237 } from './homeworldTraversalNavigationV237';
import { routeAroundParkedTransportV238, type TraversalTransportRouteV238 } from './homeworldTraversalTransportGuidanceV238';
import { traversalMobilityActionV238, traversalMobilityEnabledV238, type OpenWorldStateV225 } from './homeworldOpenWorldV225';

export interface TraversalDestinationV239 extends TerrainPointV231 {
  label?: string;
  siteId?: string;
}
export interface TraversalTransferV239 extends TerrainPointV231 {
  label: string;
  /** The foot trail served by this existing shared endpoint. */
  roadId: string;
}
export interface TraversalMultimodalStageV239 {
  phase: 'transport';
  transfer: TraversalTransferV239;
  footRoute: TraversalRouteV237;
  destination: TraversalDestinationV239;
  mode: 'vehicle' | 'mount';
  modelId: string;
}
export interface TraversalMultimodalRouteV239 extends TraversalTransportRouteV238 {
  multimodalV239?: TraversalMultimodalStageV239;
}
export const TRAVERSAL_MULTIMODAL_LIMITS_V239 = Object.freeze({ transferCandidates: 2, auxiliaryPlans: 4 });

const EPS = .001;
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);
const accepted = (route: TraversalRouteV237) => route.status === 'ready' || route.status === 'arrived';
const copyDestination = (target: TraversalDestinationV239): TraversalDestinationV239 => ({ x: target.x, y: target.y,
  ...(target.label !== undefined ? { label: target.label } : {}), ...(target.siteId !== undefined ? { siteId: target.siteId } : {}) });

function previousEndpoint(previous: TraversalMultimodalStageV239 | null | undefined, state: OpenWorldStateV225,
  target: TraversalDestinationV239, trail: RoadNetworkRouteV237): number | null {
  if (!previous || previous.phase !== 'transport' || previous.mode !== state.mode || previous.modelId !== state.modelId
    || previous.transfer.roadId !== trail.id || distance(previous.destination, target) >= EPS
    || previous.destination.siteId !== target.siteId) return null;
  if (distance(previous.transfer, trail.points[0]) < EPS) return 0;
  if (distance(previous.transfer, trail.points[trail.points.length - 1]) < EPS) return 1;
  return null;
}

/** Use this wrapper in the V237 navigation branch. Ordinary routes are returned
 * exactly as V237 plus the V238 parked-body correction would produce them.
 * A transfer is considered only for a V238 actor aboard its own transport,
 * denied access to a foot trail whose two ends already meet shared roads.
 *
 * At most one initial and four auxiliary V237 plans are requested. Retaining a
 * valid previous transfer takes only its two legs and avoids destination jitter.
 * The previewed foot origin is advisory: after actual F, call again with the real
 * foot state and original destination; its true approach and parked body win.
 */
export function planTraversalMultimodalV239(state: OpenWorldStateV225, target: TraversalDestinationV239,
  previousTransfer?: TraversalMultimodalStageV239 | null): TraversalMultimodalRouteV239 {
  const direct = routeAroundParkedTransportV238(planTraversalRouteV237(state, target,
    { mode: state.mode, radius: state.mode === 'foot' ? 10 : 20, targetId: target.siteId }), state);
  if (direct.status !== 'denied' || !traversalMobilityEnabledV238(state) || !state.mobilityV238
    || state.mobilityV238.parked !== null || (state.mode !== 'vehicle' && state.mode !== 'mount')
    || state.modelId === 'foot' || state.mode !== (state.isMount ? 'mount' : 'vehicle')) return direct;

  const access = roadNetworkAccessV237(target, state.mode, 20), trail = access.route;
  if (!access.blocked || trail?.kind !== 'foot-trail' || trail.role !== 'shortcut' || trail.points.length < 2
    || roadNetworkAccessV237(target, 'foot', 10).blocked) return direct;

  // These refusals apply at every possible stop. Ask the same authority as F
  // for their wording, with zero speed because this is a future stopped action.
  if (state.health <= 0 || state.condition <= 0 || (state.convoy?.loaded && !state.convoy.delivered)) {
    const action = traversalMobilityActionV238({ ...state, speed: 0 });
    return { ...direct, message: action.reason ?? direct.message };
  }

  const endpoints = [trail.points[0], trail.points[trail.points.length - 1]];
  const prior = previousEndpoint(previousTransfer, state, target, trail);
  const order = prior === 1 ? [1, 0] : [0, 1];
  let best: TraversalMultimodalRouteV239 | null = null, bestCost = Infinity;
  let failure: string | null = null;
  for (const index of order) {
    const point = endpoints[index];
    const transfer: TraversalTransferV239 = { x: point.x, y: point.y, roadId: trail.id, label: 'Dépose · ' + trail.label };
    const drive = planTraversalRouteV237(state, transfer, { mode: state.mode, radius: 20,
      targetId: 'v239-transfer:' + trail.id + ':' + index });
    if (!accepted(drive)) { failure ??= 'Aucun trajet praticable ne relie ta position à cette dépose.'; continue; }
    if (state.energy <= 0 && drive.status !== 'arrived') {
      failure = 'La réserve du transport est épuisée. Descends ici si le terrain le permet, ou utilise le retour.';
      continue;
    }
    const before = drive.points[drive.points.length - 2];
    const heading = before && distance(before, point) > EPS ? Math.atan2(point.y - before.y, point.x - before.x) : state.heading;
    const stopped = { ...state, x: point.x, y: point.y, heading, speed: 0 };
    const action = traversalMobilityActionV238(stopped);
    if (!action.available || action.action !== 'dismount' || !action.point) {
      failure ??= action.reason ?? 'Aucune descente sûre n’est disponible à cette dépose.'; continue;
    }
    // Only the structural parking context required by the guidance is previewed.
    // No step, transition, discovery, resource change or recorded input is made.
    const footContext = { worldVersion: state.worldVersion, roadNetworkVersion: state.roadNetworkVersion,
      traversalMobilityVersion: state.traversalMobilityVersion, modelId: state.modelId, mode: 'foot' as const,
      mobilityV238: { parked: { x: point.x, y: point.y, approach: { ...action.point } } } };
    const footRoute = routeAroundParkedTransportV238(planTraversalRouteV237(action.point, target,
      { mode: 'foot', radius: 10, targetId: target.siteId }), footContext);
    if (!accepted(footRoute)) { failure ??= footRoute.message; continue; }
    const points = drive.points.map((p, i) => i === drive.points.length - 1 ? { ...p, label: transfer.label } : p);
    const result: TraversalMultimodalRouteV239 = { ...drive, points, next: points[1] ?? null, nextLabel: points[1]?.label ?? '',
      message: 'Rejoins la dépose, arrête-toi puis utilise F pour continuer à pied.',
      multimodalV239: { phase: 'transport', transfer, footRoute, destination: copyDestination(target), mode: state.mode, modelId: state.modelId } };
    if (prior === index) return result;
    // Prefer a short verified proposal, without claiming an optimal travel time.
    const cost = drive.distance + footRoute.distance;
    if (cost < bestCost) { best = result; bestCost = cost; }
  }
  return best ?? { ...direct, message: failure ?? 'Aucune dépose sûre avec un accès à pied continu n’a pu être vérifiée pour ce repère.' };
}
