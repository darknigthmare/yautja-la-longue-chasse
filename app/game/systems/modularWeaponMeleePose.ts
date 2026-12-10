import {
  currentHuntMeleeAttack,
  normalizeHuntMeleeState,
  type HuntMeleePhase,
  type HuntMeleeState,
} from "./huntMeleeCombat.ts";

/** Visual inputs only. They neither add a joint nor change an attack's collision. */
export interface ModularWeaponMeleePose {
  readonly attack: number;
  /** One local cycle per action, independent of the scene's elapsed time. */
  readonly phase: number;
}

const REST_POSE: ModularWeaponMeleePose = Object.freeze({ attack: 0, phase: 0 });
const smoothStep = (value: number): number => value * value * (3 - 2 * value);

/**
 * Shared curve for runtime and explicit attack previews. Progress is within the
 * current melee phase, not a walk cycle or wall clock. The authored chain joints
 * keep their existing limits; fixed pieces (including Warrior and Assassin) are
 * unaffected by these inputs.
 *
 * Both the amplitude and local phase ease to the same value at each boundary.
 * Recovery reaches zero amplitude before the next action starts. At rest the
 * local cycle wraps from one to zero, with no displacement or velocity jump.
 * These phase proportions are visual game tuning, not canonical mechanics.
 */
export function sampleModularWeaponMeleePose(
  phase: HuntMeleePhase,
  phaseProgress: number,
): ModularWeaponMeleePose {
  if (phase === "idle" || !Number.isFinite(phaseProgress)) return REST_POSE;
  const progress = smoothStep(Math.min(1, Math.max(0, phaseProgress)));
  if (phase === "startup") return { attack: progress, phase: progress * 0.25 };
  if (phase === "active") return { attack: 1, phase: 0.25 + progress * 0.5 };
  if (phase === "recovery") return { attack: 1 - progress, phase: 0.75 + progress * 0.25 };
  return REST_POSE;
}

/**
 * Read the existing combat checkpoint; do not keep a second animation clock.
 * A paused state, a restored checkpoint and that same live state therefore
 * produce identical poses. Callers must select the weapon/model that owns the
 * current attack before applying this pose to an equipped visual.
 */
export function modularWeaponMeleePose(
  current: HuntMeleeState | null | undefined,
): ModularWeaponMeleePose {
  if (!current || current.phase === "idle") return REST_POSE;
  const state = normalizeHuntMeleeState(current);
  const attack = currentHuntMeleeAttack(state);
  if (state.phase === "idle" || !attack) return REST_POSE;
  const duration = state.phase === "startup" ? attack.startupSeconds
    : state.phase === "active" ? attack.activeSeconds : attack.recoverySeconds;
  if (!Number.isFinite(duration) || duration <= 0) return REST_POSE;
  return sampleModularWeaponMeleePose(state.phase, 1 - state.phaseRemainingSeconds / duration);
}
