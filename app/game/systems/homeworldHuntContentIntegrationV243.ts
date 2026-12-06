/** V243 is evaluated by the traversal's fixed step, with its native geometry and inputs. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import { activeInstanceZoneV241, instanceCollisionV241, instanceInteractionV241 } from './homeworldInstancesV241';
import { eliteZoneV242, eliteTerrainAtV242 } from './homeworldEliteZonesV242';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import { stepHuntContentV243, huntContentInteractionV243 } from './homeworldHuntDiscoveryV243';
import { regionalHazardAtV243 } from './homeworldRegionalCombatV243';

export function huntContentContextV243(state: OpenWorldStateV225, input: Partial<OpenTravelInputV232> = {}): Parameters<typeof stepHuntContentV243>[1] | null {
  if (state.huntContentVersion !== 243 || !state.huntContentV243 || !state.huntsV242) return null;
  const zone = activeInstanceZoneV241(state), elite = zone?.kind === 'elite-wilds' ? eliteZoneV242(zone.id) : null;
  const parked = state.instancesV241?.returnPoint?.transportEntered ? state.mobilityV238?.parked : null;
  const collision: Parameters<typeof stepHuntContentV243>[1]['collision'] = zone ? (point, radius, from) => instanceCollisionV241(zone, point, radius, from)
    || !!parked && parkedTransportCollisionV238(parked, point, radius, from) : undefined;
  return {
    zoneId: zone?.id ?? null, region: zone?.region ?? null,
    player: { x: state.x, y: state.y, health: state.health, mode: state.mode, speed: state.speed },
    hunts: state.huntsV242, input, tick: state.tick,
    hazardDamage: elite ? eliteTerrainAtV242(elite, state, state.tick).damage : 0,
    dangerous: !!zone && !!regionalHazardAtV243(state.huntsV242, zone.id, state, collision, 12),
    collision,
  };
}

export function huntContentInteractionForWorldV243(state: OpenWorldStateV225): ReturnType<typeof huntContentInteractionV243> {
  const context = huntContentContextV243(state);
  return context && state.huntContentV243 ? huntContentInteractionV243(state.huntContentV243, context) : null;
}

/** A distant discovery must not hide the nearby portal or feature that E uses. */
export function huntContentHintForWorldV243(state: OpenWorldStateV225): ReturnType<typeof huntContentInteractionV243> {
  const discovery = huntContentInteractionForWorldV243(state);
  if (!discovery || Math.hypot(discovery.site.x - state.x, discovery.site.y - state.y) <= 120) return discovery;
  const local = instanceInteractionV241(state), point = local?.portal ?? local?.feature ?? local?.entrance;
  return point && Math.hypot(point.x - state.x, point.y - state.y) <= 110 ? null : discovery;
}

/** Returns whether the field investigation owns E this tick. */
export function stepHuntContentForWorldV243(state: OpenWorldStateV225, input: OpenTravelInputV232, events: OpenEventV225[]): boolean {
  const context = huntContentContextV243(state, input);
  if (!context || !state.huntContentV243) return false;
  const result = stepHuntContentV243(state.huntContentV243, context);
  state.huntContentV243 = result.content;
  for (const event of result.events) { state.log = event.text; events.push(event); }
  return result.consumed;
}
