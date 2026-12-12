/** Pure, versioned possession and gesture contract. No runtime map, save or art catalogue import. */
import registration from '../data/canopyCarryV262.json';
import type { OpenWorldStateV225, ParkedTransportV238, Vec } from './homeworldOpenWorldV225';

export const CANOPY_CARRY_FLAG_V262 = 8192;
export const CANOPY_CARRY_GESTURE_TICKS_V262 = 72;
export const CANOPY_CARRY_FOLD_TICKS_V262 = 48;
export interface CanopyGroundPointV262 extends Vec { heading: number; approach: Vec }
export interface CanopyCarryGestureV262 {
  kind: 'lift' | 'place'; startTick: number; ground: CanopyGroundPointV262; approachFrom: Vec | null;
}
export interface CanopyCarryStateV262 {
  /** One inactive resource record; never present together with mobility.parked. */
  carried: ParkedTransportV238 | null;
  gesture: CanopyCarryGestureV262 | null;
  held: boolean; wasMounted: boolean; readyTick: number;
  backBlocked: boolean;
}
export interface CanopyCarryActionV262 {
  action: 'lift' | 'place' | 'cancel' | null; label: string; available: boolean;
  reason: string | null; ground: CanopyGroundPointV262 | null; point: Vec | null;
}
export function createCanopyCarryV262(backBlocked = false): CanopyCarryStateV262 {
  return { carried: null, gesture: null, held: false, wasMounted: true, readyTick: 0, backBlocked };
}
export function cloneCanopyCarryV262(value: CanopyCarryStateV262): CanopyCarryStateV262 {
  return { ...value, carried: value.carried ? { ...value.carried, approach: { ...value.carried.approach } } : null,
    gesture: value.gesture ? { ...value.gesture, ground: { ...value.gesture.ground,
      approach: { ...value.gesture.ground.approach } }, approachFrom: value.gesture.approachFrom ? { ...value.gesture.approachFrom } : null } : null };
}
export function canopyCarryEnabledV262(state: { canopyCarryVersion?: number; modelId?: string; isMount?: boolean;
  worldVersion?: number; roadNetworkVersion?: number; traversalMobilityVersion?: number }): boolean {
  return state.canopyCarryVersion === 262 && state.modelId === 'canopy_glider' && !state.isMount
    && state.worldVersion === 231 && state.roadNetworkVersion === 237 && state.traversalMobilityVersion === 238;
}
export function canopyIsCarriedV262(state: Pick<OpenWorldStateV225, 'modelId' | 'mode' | 'canopyCarryVersion' | 'canopyCarryV262'>): boolean {
  return state.canopyCarryVersion === 262 && state.modelId === 'canopy_glider' && state.mode === 'foot'
    && !!state.canopyCarryV262?.carried;
}

export function canopyPickupPointV262(parked: CanopyGroundPointV262): Vec {
  const facing = Math.cos(parked.heading) >= 0 ? 1 : -1;
  return { x: parked.x + registration.pickupOffsetWorld[0] * facing, y: parked.y + registration.pickupOffsetWorld[1] };
}
