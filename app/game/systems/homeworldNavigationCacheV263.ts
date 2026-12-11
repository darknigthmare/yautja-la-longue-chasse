/** Cached advisory guidance, updated by a player action or a simulation frame.
 * It never alters simulation, rewards, checkpoints or the selected destination. */
import type { OpenWorldStateV225 } from './homeworldOpenWorldV225';
import type { TraversalWaypointV231 } from '../homeworldTraversalRendererV231';
import { advanceTraversalRouteV236, planTraversalRouteV236, type TraversalRouteV236 } from './homeworldTraversalNavigationV236';
import { planTraversalMultimodalV239, type TraversalMultimodalRouteV239 } from './homeworldTraversalMultimodalV239';
import { advanceInstanceAwareTraversalV242, planInstanceAwareTraversalV242 } from './homeworldInstanceAwareNavigationV242';
import { advanceTraversalTransportRouteV238 } from './homeworldTraversalTransportGuidanceV238';
import { canopyPassiveTravelV263 } from './homeworldCanopyGroundV263';
import { canopyIsCarriedV262 } from './homeworldCanopyCarryModelV262';
import { advanceCanopyNavigationV266, checkCanopyNavigationRouteV266, type CanopyRouteDiagnosticV266 } from './homeworldCanopyNavigationV266';

export type TraversalNavigationV263 = TraversalRouteV236 | TraversalMultimodalRouteV239;
export const isCurrentNavigationV263 = (route: TraversalNavigationV263): route is TraversalMultimodalRouteV239 =>
  'version' in route && route.version === 237;
export const navigationProgressV263 = (route: TraversalNavigationV263, state: OpenWorldStateV225,
  canopyRouteV266?: CanopyRouteDiagnosticV266) => {
  if (!isCurrentNavigationV263(route)) return advanceTraversalRouteV236(route, state);
  const progress = state.huntsVersion === 242 ? advanceInstanceAwareTraversalV242(route, state)
    : advanceTraversalTransportRouteV238(route, state);
  return canopyRouteV266 ? advanceCanopyNavigationV266(state, route, progress, canopyRouteV266) : progress;
};
export interface NavigationCacheV263 {
  route: TraversalNavigationV263 | null;
  origin: { key: string; x: number; y: number; tick: number } | null;
  /** Volatile guidance only; never saved in the outing or its physical state. */
  canopyRouteV266?: CanopyRouteDiagnosticV266;
}
export const EMPTY_NAVIGATION_CACHE_V263: NavigationCacheV263 = Object.freeze({ route: null, origin: null });

/** Keep the existing 80-unit / 60-tick off-route replan threshold. A target,
 * mode or resource eligibility change invalidates immediately, including while
 * the map is paused. No effect-driven state update or render-time ref mutation. */
export function advanceNavigationCacheV263(cache: NavigationCacheV263, state: OpenWorldStateV225,
  target: TraversalWaypointV231 | null, inInstance: boolean, canopyEquipmentVersionV265?: 265,
  canopyNavigationVersionV266?: 266): NavigationCacheV263 {
  if (!target || state.worldVersion !== 231 || inInstance) return EMPTY_NAVIGATION_CACHE_V263;
  const passiveCanopy = canopyPassiveTravelV263(state) && state.mode === 'vehicle';
  // V265 invalidates the advisory route on pickup/placement. Planning remains
  // pedestrian; the caller separately explains the carried footprint's limits.
  // Four-argument historical callers keep their exact previous cache keys.
  const carryKey = canopyEquipmentVersionV265 === 265 ? ':carry265:' + Number(canopyIsCarriedV262(state)) : '';
  const checkCarry = canopyNavigationVersionV266 === 266 && canopyEquipmentVersionV265 === 265 && canopyIsCarriedV262(state);
  const navigationKey = checkCarry ? ':canopy266:' + (Math.cos(state.heading) >= 0 ? 1 : -1) : '';
  const key = `${state.roadNetworkVersion ?? 236}:${state.mode}:${target.siteId ?? `${target.x}:${target.y}`}:${!!state.convoy?.loaded && !state.convoy.delivered}:${state.condition > 0}:${state.energy > 0}:${state.health > 0}${passiveCanopy ? ':canopy263:' + state.canopyFlightV262?.phase : ''}${carryKey}${navigationKey}`;
  const previous = cache.origin, route = cache.route;
  const changed = !previous || previous.key !== key;
  const moved = previous && Math.hypot(previous.x - state.x, previous.y - state.y) > 80;
  const progress = route && (route.status === 'ready' || route.status === 'arrived') ? navigationProgressV263(route, state, cache.canopyRouteV266) : null;
  const replan = moved && previous && state.tick - previous.tick >= 60 && (!progress || progress.status === 'off-network');
  // A short move can clear an offset body near a corner. Retry a refused carry
  // line only after both movement and time, rather than rebuilding every frame.
  const retryCarry = checkCarry && cache.canopyRouteV266?.status !== 'clear' && !!cache.canopyRouteV266
    && previous && Math.hypot(previous.x - state.x, previous.y - state.y) >= 16 && state.tick - previous.tick >= 30;
  if (!changed && !replan && !retryCarry) return cache;
  if (passiveCanopy) {
    const message = state.canopyFlightV262?.phase === 'grounded'
      ? 'Descends et porte le Canopy pour rejoindre cette destination à pied ; le harnais n’avance pas au sol.'
      : 'Le guidage routier reprend à pied après l’atterrissage. En vol, vise un sol dégagé et utilise les courants.';
    return { origin: { key, x: state.x, y: state.y, tick: state.tick }, route: {
      status: 'unreachable', points: [], target: { x: target.x, y: target.y }, targetId: target.siteId ?? null,
      radius: 20, distance: 0, next: null, nextLabel: message, message,
    } };
  }
  const next = state.roadNetworkVersion === 237
    ? (state.huntsVersion === 242 ? planInstanceAwareTraversalV242 : planTraversalMultimodalV239)(state, target,
      route && isCurrentNavigationV263(route) ? route.multimodalV239 : undefined)
    : planTraversalRouteV236(state, target, { radius: state.mode === 'foot' ? 10 : 20, targetId: target.siteId });
  if (checkCarry && isCurrentNavigationV263(next)) {
    const checked = checkCanopyNavigationRouteV266(state, next);
    return { route: checked.route, origin: { key, x: state.x, y: state.y, tick: state.tick },
      ...(checked.diagnostic ? { canopyRouteV266: checked.diagnostic } : {}) };
  }
  return { route: next, origin: { key, x: state.x, y: state.y, tick: state.tick } };
}
