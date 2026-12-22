import type { HunterAppearance, WeaponId } from "../types";
import { multiplyAffine, relativeBoneMatrix, solveHunterRig, type AffineMatrix, type HunterRigFrame } from "../hunterRig";
import { producedArsenalAimRegistration, producedArsenalCasterAssemblyV1, producedArsenalCasterRegistration,
  producedArsenalCasterShoulderBone, producedArsenalMuzzlePoint, producedArsenalVisualFor,
  selectedProducedArsenal } from "../producedArsenal";
import type { ModularWeaponPose } from "../modularWeapons";
import { huntCasterReadyV1, stepHuntCasterMotionV1, type HuntCasterMotionV1 } from "./huntCasterMotionV1";
import { normalizeWeaponMechanics, requestCasterSecondaryFireV2, requestWeaponMechanismFire,
  resolveWeaponModelAttack, resolveWeaponModelGameplay, type WeaponMechanicsState,
  type WeaponMechanismRequest } from "./weaponModelGameplay";
import type { HunterWeaponBaseStats, ResolvedHunterWeaponAttack } from "./huntSystems";

export const WOLF_CASTER_MODEL_V2 = "wolf-plasma-caster-avpr" as const;
/** With the candidate -180/+90 folded joints, the full barrel crop clears the
 * shoulder plane near .46. Keep a margin before bringing the near cannon in
 * front of the torso, so the change of depth occurs after the breech clears it.
 * This is presentation tuning for the current kit, not a film measurement. */
export const WOLF_PAIR_FRONT_LAYER_DEPLOYMENT_V2 = .55;
export type CasterUnitIdV2 = "primary" | "secondary";
export type CasterPairModeV2 = "alternate" | "salvo";
export interface HuntCasterUnitV2 { motion: HuntCasterMotionV1; chargeSeconds: number }
/** Presentation is transient. Heat and recovery time live in weaponMechanics. */
export interface HuntCasterUnitsV2 {
  primary: HuntCasterUnitV2;
  secondary: HuntCasterUnitV2;
  nextUnit: CasterUnitIdV2;
}
const UNITS = Object.freeze([
  { id: "primary", side: "left", modelId: WOLF_CASTER_MODEL_V2 },
  { id: "secondary", side: "right", modelId: WOLF_CASTER_MODEL_V2 },
] as const);

/** Configuration never equips a weapon or grants an additional inventory item. */
export function casterPairModeV2(appearance: HunterAppearance | null | undefined,
  weaponIds: readonly WeaponId[]): CasterPairModeV2 | null {
  const mode = appearance?.assembliesV188?.caster?.wolfPairV2?.fireMode;
  return weaponIds.includes("plasma-caster") && selectedProducedArsenal(appearance ?? {}, "plasma-caster")?.id === WOLF_CASTER_MODEL_V2 &&
    (mode === "alternate" || mode === "salvo") ? mode : null;
}
/** Pair-only resolver. An empty result leaves the historical single-cannon path intact. */
export function resolveCasterUnitsV2(appearance: HunterAppearance | null | undefined,
  weaponIds: readonly WeaponId[]): readonly typeof UNITS[number][] {
  return casterPairModeV2(appearance, weaponIds) ? UNITS : [];
}

const BIND = solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
export interface CasterPairGeometryV2 {
  readonly id: CasterUnitIdV2;
  readonly side: "left" | "right";
  /** Already registered to the supplied body; do not retarget this derived frame again. */
  readonly frame: HunterRigFrame;
  readonly assembly: { matrix: AffineMatrix; pose: ModularWeaponPose };
  readonly muzzle: { x: number; y: number } | null;
  readonly drawsBehindBody: boolean;
}
/** DOM, Canvas and collision consume these same transforms. A pair uses the two
 * anatomical shoulders, independent of the saved single-cannon mountSide. The
 * current source art is a side-view candidate, not a certified reverse view. */
export function resolveCasterPairGeometryV2(frame: HunterRigFrame, appearance: HunterAppearance,
  weaponIds: readonly WeaponId[], motions?: Partial<Record<CasterUnitIdV2, HuntCasterMotionV1>>,
  aiming = true): readonly CasterPairGeometryV2[] {
  const units = resolveCasterUnitsV2(appearance, weaponIds);
  const visual = units.length ? producedArsenalVisualFor(appearance, "plasma-caster") : null;
  if (!visual) return [];
  const originalCannon = relativeBoneMatrix(frame, BIND, "casterCannon");
  return units.map(unit => {
    const motion = motions?.[unit.id];
    // Outside aiming both cannons keep the resting angle of the supplied body, like the single cannon.
    const angle = (aiming ? motion?.aimAngle : undefined) ?? Math.atan2(originalCannon.b, originalCannon.a);
    const cannon = multiplyAffine(originalCannon,
      producedArsenalAimRegistration(originalCannon, angle, visual.registration.rigPivot));
    const shoulder = relativeBoneMatrix(frame, BIND, producedArsenalCasterShoulderBone(visual, unit.side));
    const pose = { deployment: motion?.deployment ?? frame.casterDeployment ?? 1,
      recoil: motion?.recoil ?? frame.casterRecoil ?? 0 };
    const assembly = frame.casterModular === false
      ? { matrix: multiplyAffine(cannon, producedArsenalCasterRegistration(visual, cannon, shoulder, unit.side)), pose }
      : producedArsenalCasterAssemblyV1(visual, cannon, shoulder, relativeBoneMatrix(frame, BIND, "torso"), unit.side, pose);
    const muzzle = producedArsenalMuzzlePoint(visual, assembly.matrix, frame.casterModular === false ? undefined : assembly.pose);
    const unitFrame: HunterRigFrame = { ...frame, casterMountSide: unit.side, casterDeployment: pose.deployment,
      casterRecoil: pose.recoil, bones: { ...frame.bones, casterCannon: multiplyAffine(cannon, BIND.bones.casterCannon) },
      anchors: { ...frame.anchors, ...(muzzle ? { muzzle } : {}) } };
    return { id: unit.id, side: unit.side, frame: unitFrame, assembly, muzzle,
      // Stowed cannons belong behind the back. The near cannon moves to its
      // deployed depth only after its complete barrel has cleared the torso.
      // A single geometric threshold stays identical while deploying/retracting
      // or reversing halfway; changing selection alone cannot swap layers.
      drawsBehindBody: unit.side === "right" || pose.deployment < WOLF_PAIR_FRONT_LAYER_DEPLOYMENT_V2 };
  });
}

export function createHuntCasterUnitsV2(selected: boolean, blocked: boolean, aimAngle: number, facing: -1 | 1): HuntCasterUnitsV2 {
  const make = (): HuntCasterUnitV2 => ({ chargeSeconds: 0, motion: stepHuntCasterMotionV1(undefined,
    { selected, blocked, aimAngle, facing, deltaSeconds: 0 }) });
  return { primary: make(), secondary: make(), nextUnit: "primary" };
}

/** Each shoulder converges on the same actually observed point through its own
 * mouth. Servo speed is applied afterwards; this never creates a target. */
export function solveCasterPairAimAnglesV2(frame: HunterRigFrame, appearance: HunterAppearance,
  weaponIds: readonly WeaponId[], units: HuntCasterUnitsV2, target: { x: number; y: number }): Record<CasterUnitIdV2, number> {
  const angles = { primary: units.primary.motion.aimAngle, secondary: units.secondary.motion.aimAngle };
  if (![target.x, target.y].every(Number.isFinite)) return angles;
  for (const id of ["primary", "secondary"] as const) {
    let best = angles[id], minimumError = Infinity;
    for (let iteration = 0; iteration < 64; iteration++) {
      const motion = { ...units[id].motion, deployment: 1, aimAngle: angles[id] };
      const origin = resolveCasterPairGeometryV2(frame, appearance, weaponIds, { [id]: motion }).find(unit => unit.id === id)?.muzzle;
      if (!origin) break;
      const dx = target.x - origin.x, dy = target.y - origin.y;
      const forward = dx * Math.cos(angles[id]) + dy * Math.sin(angles[id]);
      const error = Math.abs(dx * Math.sin(angles[id]) - dy * Math.cos(angles[id]));
      if (forward > 0 && error < minimumError) { best = angles[id]; minimumError = error; }
      if (forward > 0 && error < 1e-6) break;
      const wanted = Math.atan2(dy, dx);
      angles[id] += Math.atan2(Math.sin(wanted - angles[id]), Math.cos(wanted - angles[id])) * .65;
    }
    angles[id] = best;
  }
  return angles;
}

export function casterUnitCooldownV2(mechanics: WeaponMechanicsState | undefined, id: CasterUnitIdV2,
  legacyPrimaryCooldown = 0): number {
  return id === "secondary" ? mechanics?.casterSecondaryV2?.cooldownRemainingSecondsV2 ?? 0
    : mechanics?.models[WOLF_CASTER_MODEL_V2]?.cooldownRemainingSecondsV2 ?? legacyPrimaryCooldown;
}

export function stepHuntCasterUnitsV2(previous: HuntCasterUnitsV2, input: {
  selected: boolean; blocked: boolean; aiming: boolean; energyLocked: boolean; facing: -1 | 1; deltaSeconds: number;
  aimAngles: Readonly<Record<CasterUnitIdV2, number>>; mechanics?: WeaponMechanicsState; legacyPrimaryCooldown?: number;
}): HuntCasterUnitsV2 {
  const delta = Math.min(.1, Math.max(0, Number.isFinite(input.deltaSeconds) ? input.deltaSeconds : 0));
  const step = (id: CasterUnitIdV2): HuntCasterUnitV2 => {
    const motion = stepHuntCasterMotionV1(previous[id].motion, { ...input, aimAngle: input.aimAngles[id] });
    const model = id === "primary" ? input.mechanics?.models[WOLF_CASTER_MODEL_V2] : input.mechanics?.casterSecondaryV2;
    const canCharge = input.selected && input.aiming && !input.blocked && !input.energyLocked && !model?.overheated &&
      huntCasterReadyV1(motion) && casterUnitCooldownV2(input.mechanics, id, input.legacyPrimaryCooldown) <= 0;
    return { motion, chargeSeconds: canCharge ? Math.min(2, previous[id].chargeSeconds + delta) : 0 };
  };
  return { primary: step("primary"), secondary: step("secondary"), nextUnit: previous.nextUnit };
}

export interface CasterPairShotV2 { readonly id: CasterUnitIdV2; readonly attack: ResolvedHunterWeaponAttack }
export type CasterPairRefusalV2 = WeaponMechanismRequest["reason"] | "disabled" | "blocked" | "cooldown" | "energy" | "stamina";
export interface CasterPairShotPlanV2 {
  readonly accepted: boolean; readonly reason: CasterPairRefusalV2;
  readonly mechanics: WeaponMechanicsState; readonly shots: readonly CasterPairShotV2[];
  readonly energyCost: number; readonly staminaCost: number; readonly nextUnit: CasterUnitIdV2;
}
/** Atomic preflight: neither barrel nor battery changes unless every requested
 * emission succeeds. A salve is two full shots from two mechanisms, not burstCount. */
export function planCasterPairShotV2(input: {
  appearance: HunterAppearance; weaponIds: readonly WeaponId[]; units: HuntCasterUnitsV2;
  mechanics?: WeaponMechanicsState; base: HunterWeaponBaseStats; energy: number; stamina: number;
  totalAmmo: number; blocked?: boolean; obstructed?: Partial<Record<CasterUnitIdV2, boolean>>; legacyPrimaryCooldown?: number;
}): CasterPairShotPlanV2 {
  const original = normalizeWeaponMechanics(input.mechanics);
  const refusal = (reason: CasterPairRefusalV2): CasterPairShotPlanV2 => ({ accepted: false, reason,
    mechanics: original, shots: [], energyCost: 0, staminaCost: 0, nextUnit: input.units.nextUnit });
  const mode = casterPairModeV2(input.appearance, input.weaponIds);
  if (!mode) return refusal("disabled");
  if (input.blocked) return refusal("blocked");
  const ids: readonly CasterUnitIdV2[] = mode === "salvo" ? ["primary", "secondary"] : [input.units.nextUnit];
  const shots: CasterPairShotV2[] = [];
  for (const id of ids) {
    if (input.obstructed?.[id]) return refusal("blocked");
    if (!huntCasterReadyV1(input.units[id].motion)) return refusal("deploying");
    if (casterUnitCooldownV2(original, id, input.legacyPrimaryCooldown) > 0) return refusal("cooldown");
    shots.push({ id, attack: resolveWeaponModelAttack("plasma-caster", input.base, input.units[id].chargeSeconds, WOLF_CASTER_MODEL_V2) });
  }
  const energyCost = shots.reduce((sum, shot) => sum + shot.attack.energyCost, 0);
  const staminaCost = shots.reduce((sum, shot) => sum + shot.attack.staminaCost, 0);
  if (!Number.isFinite(input.energy) || input.energy < energyCost) return refusal("energy");
  if (!Number.isFinite(input.stamina) || input.stamina < staminaCost) return refusal("stamina");
  let mechanics = original;
  const profile = resolveWeaponModelGameplay("plasma-caster", WOLF_CASTER_MODEL_V2);
  for (const shot of shots) {
    const request = shot.id === "secondary"
      ? requestCasterSecondaryFireV2(mechanics, profile, input.totalAmmo, shot.attack.chargeRatio)
      : requestWeaponMechanismFire(mechanics, profile, input.totalAmmo, shot.attack.chargeRatio);
    if (!request.accepted) return refusal(request.reason);
    mechanics = request.state;
    const model = shot.id === "primary" ? mechanics.models[WOLF_CASTER_MODEL_V2] : mechanics.casterSecondaryV2!;
    model.cooldownRemainingSecondsV2 = shot.attack.cooldownSeconds;
  }
  return { accepted: true, reason: "ready", mechanics, shots, energyCost, staminaCost,
    nextUnit: mode === "alternate" ? input.units.nextUnit === "primary" ? "secondary" : "primary" : input.units.nextUnit };
}
