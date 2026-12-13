import registration from '../data/canopyCarryV262.json';
/** The outing's existing Canopy has exactly one owner: ridden, parked or carried.
 * Commands, gesture ticks and resources are replayed; no canvas owns possession. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225, Vec } from './homeworldOpenWorldV225';
import { activeInstanceZoneV241 } from './homeworldInstancesV241';
import { roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { homeworldLandmarkCollisionV241 } from './homeworldLandmarkAssembliesV241';
import { canopyAirborneV262 } from './homeworldCanopyFlightV262';

export { CANOPY_CARRY_FLAG_V262, CANOPY_CARRY_GESTURE_TICKS_V262, CANOPY_CARRY_FOLD_TICKS_V262,
  createCanopyCarryV262, cloneCanopyCarryV262, canopyCarryEnabledV262, canopyIsCarriedV262, canopyPickupPointV262 } from './homeworldCanopyCarryModelV262';
export type { CanopyCarryStateV262, CanopyCarryGestureV262, CanopyGroundPointV262, CanopyCarryActionV262 } from './homeworldCanopyCarryModelV262';
import { CANOPY_CARRY_GESTURE_TICKS_V262, CANOPY_CARRY_FOLD_TICKS_V262, canopyCarryEnabledV262, canopyIsCarriedV262, canopyPickupPointV262,
  type CanopyGroundPointV262, type CanopyCarryActionV262 } from './homeworldCanopyCarryModelV262';
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
function safeSegment(state: OpenWorldStateV225, from: Vec, to: Vec, radius: number, mode: 'foot' | 'vehicle'): boolean {
  if (!Number.isFinite(distance(from, to)) || distance(from, to) > 180) return false;
  if (roadNetworkCollisionV237(to, radius, mode, from)
    || state.instancesVersion === 241 && homeworldLandmarkCollisionV241(to, radius, from)) return false;
  const steps = Math.max(1, Math.ceil(distance(from, to) / 8));
  for (let index = 0; index <= steps; index++) {
    const t = index / steps;
    if (sampleRoadTerrainV237({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }).damage > 0) return false;
  }
  return true;
}
/** Use the existing vehicle footprint and a checked pedestrian approach. No new
 * flight, surface or collision topology is inferred from the illustration. */
export function canopyPlacementV262(state: OpenWorldStateV225): CanopyGroundPointV262 | null {
  if (activeInstanceZoneV241(state) || !safeSegment(state, state, state, 10, 'foot')) return null;
  const point = canopyCarryFootprintV262(state);
  if (safeSegment(state, point, point, 20, 'vehicle') && safeSegment(state, state, point, 10, 'foot'))
    return { ...point, heading: state.heading, approach: { x: state.x, y: state.y } };
  return null;
}
function canopyCarryFootprintV262(point: Vec & { heading: number }): Vec {
  const facing = Math.cos(point.heading) >= 0 ? 1 : -1;
  return { x: point.x - registration.pickupOffsetWorld[0] * facing,
    y: point.y - registration.pickupOffsetWorld[1] };
}
/** A conservative swept footprint keeps the bulky, existing vehicle out of
 * narrow passages while carried. It does not derive new terrain from its art. */
export function canopyCarryClearanceV262(state: OpenWorldStateV225, next: Vec & { heading: number },
  previous: OpenWorldStateV225 = state): boolean {
  return !canopyIsCarriedV262(state) || safeSegment(state,
    canopyCarryFootprintV262(canopyIsCarriedV262(previous) ? previous : state), canopyCarryFootprintV262(next), 20, 'vehicle');
}
/** Shared authority for the button, replay and renderer diagnostics. */
export function canopyCarryActionV262(state: OpenWorldStateV225): CanopyCarryActionV262 {
  const carry = state.canopyCarryV262;
  const action = carry?.gesture ? 'cancel' : carry?.carried ? 'place' : state.mode === 'foot' ? 'lift' : null;
  const point = state.mobilityV238?.parked ? canopyPickupPointV262(state.mobilityV238.parked) : null;
  const label = action === 'cancel' ? 'Annuler le geste' : action === 'place' ? 'Poser le Canopy' : 'Porter le Canopy au dos';
  const denied = (reason: string): CanopyCarryActionV262 => ({ action, label, available: false, reason, ground: null, point });
  if (!canopyCarryEnabledV262(state) || !carry || !state.mobilityV238) return { ...denied('Ce départ ne permet pas le portage du Canopy.'), action: null, point: null };
  if (canopyAirborneV262(state)) return denied('Atterris et immobilise le Canopy avant de déplacer le harnais.');
  if (state.health <= 0) return denied('Le chasseur ne peut plus déplacer le Canopy.');
  if (action === 'cancel') return { action, label, available: true, reason: null, ground: carry.gesture!.ground, point };
  if (state.mode !== 'foot') return denied('Descends et laisse les ailes se replier avant de porter le Canopy.');
  if (activeInstanceZoneV241(state)) return denied('Le harnais est encombrant : rejoins l’extérieur pour le porter ou le poser.');
  if (Math.abs(state.speed) > 3) return denied('Immobilise-toi pour déplacer le Canopy.');
  if (state.convoy?.loaded && !state.convoy.delivered) return denied('Livre ton convoi avant de porter le Canopy.');
  if (Object.values(state.enemies).some(enemy => (enemy.phase === 'attack' || enemy.phase === 'warning') && distance(state, enemy) < 700))
    return denied('Écarte la menace avant de manipuler le harnais.');
  if (action === 'place') {
    const ground = canopyPlacementV262(state);
    return ground ? { action, label, available: true, reason: null, ground, point }
      : denied('Aucun dégagement sûr pour poser le Canopy ; rejoins un passage plus large.');
  }
  if (carry.backBlocked) return denied('Un sac, medicomp ou équipement dorsal occupe déjà ce point de portage.');
  if (carry.wasMounted || state.tick < carry.readyTick) return denied('Attends que les ailes soient repliées.');
  const parked = state.mobilityV238.parked;
  if (!parked) return denied('Aucun Canopy garé n’est à reprendre.');
  if (distance(state, point!) > 12) return denied('Rejoins le point de reprise près du harnais.');
  if ((Math.cos(state.heading) >= 0) !== (Math.cos(parked.heading) >= 0))
    return denied(Math.cos(parked.heading) >= 0 ? 'Tourne-toi vers la droite pour saisir le harnais.' : 'Tourne-toi vers la gauche pour saisir le harnais.');
  if (!safeSegment(state, state, point!, 10, 'foot') || !safeSegment(state, point!, parked, 10, 'foot'))
    return denied('Le harnais n’est pas accessible depuis ce côté.');
  return { action, label, available: true, reason: null, point,
    ground: { x: parked.x, y: parked.y, heading: parked.heading, approach: { ...parked.approach } } };
}
function cancelGesture(state: OpenWorldStateV225): void {
  const carry = state.canopyCarryV262!;
  if (carry.gesture?.kind === 'lift' && carry.carried) {
    state.mobilityV238!.parked = { ...carry.carried, ...carry.gesture.ground,
      approach: { ...carry.gesture.ground.approach } };
    carry.carried = null;
  }
  carry.gesture = null;
}
/** Runs on an owned clone before any movement/interaction. Pause freezes ticks;
 * interrupting a lift restores the original parked object, never a second copy. */
export function stepCanopyCarryV262(state: OpenWorldStateV225, input: OpenTravelInputV232,
  events: OpenEventV225[]): OpenTravelInputV232 {
  const carry = state.canopyCarryV262;
  if (!canopyCarryEnabledV262(state) || !carry || !state.mobilityV238) return input;
  const pressed = !!input.toggleCanopyCarryV262 && !carry.held;
  carry.held = !!input.toggleCanopyCarryV262;
  if (carry.wasMounted && state.mode === 'foot') carry.readyTick = state.tick + CANOPY_CARRY_FOLD_TICKS_V262;
  carry.wasMounted = state.mode === 'vehicle';
  const interrupted = carry.gesture && (pressed || state.health <= 0 || input.throttle || input.steer
    || input.interact || input.toggleMobility || input.melee || input.ranged || input.dodge);
  if (interrupted) {
    cancelGesture(state); state.log = 'Geste interrompu ; le Canopy conserve son emplacement.';
    events.push({ type: 'mobility', accepted: true, text: state.log });
    return { ...input, toggleMobility: false, interact: false };
  }
  if (pressed) {
    const action = canopyCarryActionV262(state);
    if (action.available && action.action && action.action !== 'cancel') {
      const approachFrom = action.action === 'lift' ? { x: state.x, y: state.y } : null;
      if (action.action === 'lift') {
        carry.carried = state.mobilityV238.parked;
        state.mobilityV238.parked = null;
        // The small, collision-checked approach is animated during the reach.
        // Its final contact position is authoritative and replayable, like F.
        state.x = action.point!.x; state.y = action.point!.y;
      }
      carry.gesture = { kind: action.action, startTick: state.tick, ground: action.ground!, approachFrom };
      state.speed = 0;
      state.log = action.action === 'lift' ? 'Tu saisis le harnais et le ramènes contre ton dos.' : 'Tu détaches le harnais pour le poser dans le passage dégagé.';
    } else state.log = action.reason ?? 'Le portage ne peut pas commencer.';
    events.push({ type: 'mobility', accepted: action.available, text: state.log });
    input = { ...input, toggleMobility: false, interact: false };
  }
  if (carry.gesture) {
    if (state.tick - carry.gesture.startTick >= CANOPY_CARRY_GESTURE_TICKS_V262) {
      if (carry.gesture.kind === 'place' && carry.carried) {
        state.mobilityV238.parked = { ...carry.carried, ...carry.gesture.ground,
          approach: { ...carry.gesture.ground.approach } };
        carry.carried = null; state.log = 'Canopy posé. F permet de reprendre le harnais et de déployer les ailes.';
      } else state.log = 'Canopy porté au dos ; son emplacement au sol est libéré.';
      carry.gesture = null;
      events.push({ type: 'mobility', accepted: true, text: state.log });
    }
    return { ...input, throttle: 0, steer: 0, boost: false, brake: true, interact: false,
      toggleMobility: false, melee: false, ranged: false, dodge: false };
  }
  return input;
}
