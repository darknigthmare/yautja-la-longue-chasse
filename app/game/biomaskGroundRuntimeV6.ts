/** Shared authority bridge: a material hit may kick the one owned shell.
 * Ground support belongs to the host. A bounce never applies more condition loss. */
import { damageGroundBiomaskV4, type BiomaskLifecycleV1, type BiomaskPointV1,
  type BiomaskResultV1 } from './systems/biomaskLifecycleV1.ts';
import { impulseBiomaskGroundV6, stepBiomaskGroundMotionV6,
  type BiomaskGroundMotionResolutionV6, type BiomaskGroundMotionContactV6 } from './biomaskGroundMotionV6.ts';

export function damageGroundBiomaskV6(state: BiomaskLifecycleV1,
  damage: { amount: number; maskId: string; ground: BiomaskPointV1 },
  direction: BiomaskPointV1): BiomaskResultV1 {
  if (!Number.isFinite(direction.x) || !Number.isFinite(direction.y) || Math.abs(direction.x) > 1e7 || Math.abs(direction.y) > 1e7)
    return { state, events: [], accepted: false, reason: 'invalid-position' };
  const result = damageGroundBiomaskV4(state, damage);
  if (!result.accepted || damage.amount <= 0) return result;
  const motion = impulseBiomaskGroundV6(result.state.groundMotionV6 ?? null, direction, damage.amount);
  if (!motion) return result;
  // The hand cannot continue toward a point after an actual strike moves it.
  // Ownership has already transferred to the ground before this API can accept.
  return { ...result, state: { ...result.state, operation: null, groundMotionV6: motion },
    events: result.state.operation
      ? [...result.events, { type: 'interrupted', at: result.state.operation.elapsed }]
      : result.events };
}

export function stepGroundBiomaskV6(state: BiomaskLifecycleV1, delta: number, options: {
  paused?: boolean;
  resolve(from: BiomaskPointV1, to: BiomaskPointV1, lift: number): BiomaskGroundMotionResolutionV6 | null;
}): BiomaskResultV1 {
  if (state.location !== 'ground' || !state.ground || state.operation || !state.groundMotionV6)
    return { state, events: [], accepted: true };
  const stepped = stepBiomaskGroundMotionV6(state.ground, state.groundMotionV6, delta, options);
  if (!stepped.accepted) return { state, events: [], accepted: false,
    reason: stepped.reason === 'invalid-clock' ? 'invalid-clock' : 'invalid-position' };
  if (!stepped.changed) return { state, events: [], accepted: true };
  // The sound wire admits each event type once per packet. A wall and landing
  // can share one substep; retain the strongest cue instead of sending a
  // duplicate ground-impact that would invalidate the entire remote packet.
  const strongest = stepped.contacts.reduce<BiomaskGroundMotionContactV6 | null>((chosen, contact) =>
    !chosen || contact.intensity > chosen.intensity ? contact : chosen, null);
  return { state: { ...state, ground: stepped.ground, groundMotionV6: stepped.motion! }, accepted: true,
    events: strongest ? [{ type: 'ground-impact', at: stepped.motion!.age,
      x: strongest.point.x, y: strongest.point.y }] : [] };
}
