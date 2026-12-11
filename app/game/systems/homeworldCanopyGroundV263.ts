/** V263 · The original Canopy has no ground engine. Versioned separately from
 * the historical V262 replay; flight still uses the same deterministic glide. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import { CANOPY_ENVIRONMENT_V262, CANOPY_FLIGHT_V262, canopyFlightEnabledV262,
  type CanopyFlightEnvironmentV262 } from './homeworldCanopyFlightV262';

type CanopyTravelContextV263 = Partial<Pick<OpenWorldStateV225,
  'canopyFlightVersion' | 'worldVersion' | 'roadNetworkVersion' | 'traversalMobilityVersion' | 'modelId' | 'isMount'>>;
export const canopyPassiveTravelV263 = (s: CanopyTravelContextV263): boolean =>
  (s.canopyFlightVersion === 263 || s.canopyFlightVersion === 264) && canopyFlightEnabledV262(s);

/** Own only a mounted, grounded V263 tick after the launch step declined it.
 * The pilot may orient the harness with their feet; translation requires
 * dismounting and carrying it. Throttle and boost supply no propulsion or heat. */
export function stepCanopyGroundV263(s: OpenWorldStateV225, input: OpenTravelInputV232,
  events: OpenEventV225[], env: CanopyFlightEnvironmentV262 = CANOPY_ENVIRONMENT_V262): boolean {
  if (!canopyPassiveTravelV263(s) || s.mode !== 'vehicle' || !s.canopyFlightV262
    || s.canopyFlightV262.phase !== 'grounded' || s.mobilityV238?.parked
    || s.canopyCarryV262?.carried || s.canopyCarryV262?.gesture) return false;
  const dt = CANOPY_FLIGHT_V262.step, turn = input.steer * .9 * dt;
  const heading = Math.atan2(Math.sin(s.heading + turn), Math.cos(s.heading + turn));
  // At the fixed step the outer wing sweeps at most 1.65 world units. Check
  // both halfway and the end against the full seven-probe airframe envelope.
  if (turn && [s.heading + turn / 2, heading].every(angle =>
    env.clear(s, env.sample(s).elevation, s, angle, 0))) s.heading = heading;
  else if (turn) {
    const reason = 'Les ailes toucheraient un obstacle. Descends et replie le Canopy pour le déplacer.';
    if (s.log !== reason) events.push({ type: 'road-denied', text: reason });
    s.log = reason; s.roadAccessBlock = reason;
  }
  s.speed = 0; s.elevation = env.sample(s).elevation;
  s.hitCooldown = Math.max(0, s.hitCooldown - dt);
  s.heat = Math.max(0, s.heat - 6 * dt);
  s.overheated = s.heat >= 98 || (s.overheated && s.heat > 40);
  return true;
}
