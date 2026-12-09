import type { ModularWeaponKit } from "../modularWeapons";
import { producedArsenalById } from "../producedArsenal";
import type { UpgradeLevel } from "../types";
import { effectiveWeaponStats } from "./arsenal";
import {
  createHuntMeleeState,
  currentHuntMeleeAttack,
  requestHuntMeleeAttack,
  requestHuntMeleeTechniqueAttack,
  stepHuntMeleeCombat,
  type HuntMeleeAttackSpec,
  type HuntMeleeState,
} from "./huntMeleeCombat";
import { modularWeaponMeleePose } from "./modularWeaponMeleePose";
import {
  createWeaponMechanicsState,
  resolveWeaponModelAttack,
  resolveWeaponModelGameplay,
  weaponMeleeDeploymentSeconds,
} from "./weaponModelGameplay";

export type ModularWeaponPreviewAction = "light" | "heavy";

export interface ModularWeaponActionPreview {
  readonly modelId: string;
  readonly kind: ModularWeaponPreviewAction;
  readonly initialState: HuntMeleeState;
  readonly attack: HuntMeleeAttackSpec;
  readonly durationSeconds: number;
}

/** Local inspection only: the same attack requests as HuntCanvas, with no campaign writer. */
export function createModularWeaponActionPreview(
  kit: ModularWeaponKit,
  level: UpgradeLevel = 0,
  kind: ModularWeaponPreviewAction = "light",
): ModularWeaponActionPreview | null {
  if (!kit.parts.some(part => part.joint.type === "chain")) return null;
  const entry = producedArsenalById(kit.modelId);
  if (!entry || entry.binding.kind !== "weapon") return null;
  const weaponId = entry.binding.id;
  const attack = resolveWeaponModelAttack(weaponId, effectiveWeaponStats(weaponId, level), 0, entry.id);
  const profile = {
    weaponId,
    modelId: entry.id,
    deploymentSeconds: weaponMeleeDeploymentSeconds(createWeaponMechanicsState(),
      resolveWeaponModelGameplay(weaponId, entry.id)),
    damage: attack.damage,
    cooldownSeconds: attack.cooldownSeconds,
    reachPx: attack.meleeReachPx,
    maxTargetHits: attack.maxTargetHits,
    noiseLoudness: attack.noiseLoudness,
    noiseRadius: attack.noiseRadius,
  };
  const request = kind === "heavy"
    ? requestHuntMeleeTechniqueAttack(createHuntMeleeState(), profile, 1, "heavy", { grounded: true })
    : requestHuntMeleeAttack(createHuntMeleeState(), profile, 1);
  const spec = request.accepted ? currentHuntMeleeAttack(request.state) : null;
  if (!spec) return null;
  return {
    modelId: entry.id,
    kind,
    initialState: request.state,
    attack: spec,
    durationSeconds: spec.startupSeconds + spec.activeSeconds + spec.recoverySeconds,
  };
}

/** Rebuild from the start when scrubbing, so backwards seeks never advance a second clock. */
export function sampleModularWeaponActionPreview(preview: ModularWeaponActionPreview, elapsedSeconds: number) {
  const elapsed = Number.isFinite(elapsedSeconds)
    ? Math.max(0, Math.min(preview.durationSeconds, elapsedSeconds)) : 0;
  let state = preview.initialState;
  let remaining = elapsed;
  // The combat step deliberately caps one delta at two seconds. A slow action
  // still needs to reach its true end when the inspector seeks across that cap.
  while (remaining > 0 && state.phase !== "idle") {
    const delta = Math.min(1, remaining);
    state = stepHuntMeleeCombat(state, delta).state;
    remaining -= delta;
  }
  return { elapsedSeconds: elapsed, state, pose: modularWeaponMeleePose(state) };
}
