import { inspectPlayerProstheticsV1 } from "./systems/playerProstheticsV1";
import type { PlayerInjuryModeV1 } from "./systems/playerProstheticsV1";
import { isPlayerAnatomicalTraumaV1 } from "./systems/playerProstheticsCombatV1";
import { invertAffine, multiplyAffine, relativeBoneMatrix, solveHunterRig,
  type AffineMatrix, type HunterRigBoneId, type HunterRigFrame } from "./hunterRig";
import type { HunterBodyPartId } from "./hunterVisuals";
import { retargetUserHunterRigFrame, USER_HUNTER_PARTS, type UserHunterPart, type UserHunterSlot } from "./userHunterVariants";
import { fitUserHunterForeignPartV251 } from "./userHunterPartFitV251";

export type PlayerProstheticArmSlotV1 = "left-arm" | "right-arm";
export type PlayerProstheticLegSlotV1 = "left-leg" | "right-leg";
export type PlayerProstheticLimbSlotV1 = PlayerProstheticArmSlotV1 | PlayerProstheticLegSlotV1;

/**
 * Anatomical sides in the authored V3 rig: left carries the wrist computer,
 * right carries the historical wristblade housing. Facing mirrors this same
 * anatomy; it never swaps a clinical record to the other arm.
 */
export const PLAYER_PROSTHETIC_ARM_BONES_V1 = Object.freeze({
  "left-arm": Object.freeze(["armFrontUpper", "armFrontLower", "handFront"] as const),
  "right-arm": Object.freeze(["armBackUpper", "armBackLower", "handBack"] as const),
});
export const PLAYER_PROSTHETIC_LEG_BONES_V1 = Object.freeze({
  "left-leg": Object.freeze(["legFrontUpper", "legFrontLower", "footFront"] as const),
  "right-leg": Object.freeze(["legBackUpper", "legBackLower", "footBack"] as const),
});

export interface PlayerProstheticArmVisualV1 {
  readonly slot: PlayerProstheticArmSlotV1;
  readonly modelId: "clan-arm";
  readonly damaged: boolean;
}
export interface PlayerProstheticLegVisualV1 {
  readonly slot: PlayerProstheticLegSlotV1;
  readonly modelId: "clan-leg";
  readonly damaged: boolean;
}

/** Read-only actor presentation. Never stored in appearance, an outfit or a hunt checkpoint. */
export interface PlayerProstheticsVisualV1 {
  readonly version: 1;
  readonly ownerCreatedAt: string;
  readonly revision: number;
  readonly arms: readonly PlayerProstheticArmVisualV1[];
  /** Lost natural anatomy without a fitted reconstruction; disabled tissue stays visible. */
  readonly missingArms: readonly PlayerProstheticArmSlotV1[];
  /** Optional additions preserve old presentation descriptors; these are never save fields. */
  readonly legs?: readonly PlayerProstheticLegVisualV1[];
  readonly missingLegs?: readonly PlayerProstheticLegSlotV1[];
}

/**
 * Only the campaign's inspected clinical record can hide or reconstruct anatomy.
 * Cosmetic cybernetics and another hunter's dossier cannot change this projection.
 * Keeping this projection separate also prevents an outfit from removing a
 * medically fitted limb or giving the player's reconstruction to a companion.
 */
export function playerProstheticsVisualV1(value: unknown, ownerCreatedAt: string,
  retainHealthyOwner = false): PlayerProstheticsVisualV1 | null {
  const { state } = inspectPlayerProstheticsV1(value, ownerCreatedAt);
  if (!state) return null;
  const arms: PlayerProstheticArmVisualV1[] = [];
  const missingArms: PlayerProstheticArmSlotV1[] = [];
  const legs: PlayerProstheticLegVisualV1[] = [];
  const missingLegs: PlayerProstheticLegSlotV1[] = [];
  for (const slot of ["left-arm", "right-arm"] as const) {
    const limb = state.limbs[slot], prosthesis = limb.prosthesis;
    if (prosthesis?.modelId === "clan-arm") arms.push(Object.freeze({
      slot, modelId: "clan-arm", damaged: prosthesis.damaged,
    }));
    else if (limb.condition === "missing" && !prosthesis) missingArms.push(slot);
  }
  for (const slot of ["left-leg", "right-leg"] as const) {
    const limb = state.limbs[slot], prosthesis = limb.prosthesis;
    if (prosthesis?.modelId === "clan-leg") legs.push(Object.freeze({
      slot, modelId: "clan-leg", damaged: prosthesis.damaged,
    }));
    else if (limb.condition === "missing" && !prosthesis) missingLegs.push(slot);
  }
  return arms.length || missingArms.length || legs.length || missingLegs.length || retainHealthyOwner
    ? Object.freeze({ version: 1, ownerCreatedAt: state.ownerCreatedAt,
      revision: state.revision, arms: Object.freeze(arms), missingArms: Object.freeze(missingArms),
      ...(legs.length ? { legs: Object.freeze(legs) } : {}),
      ...(missingLegs.length ? { missingLegs: Object.freeze(missingLegs) } : {}),
    }) : null;
}

/** The live/checkpoint event is presentation only until the ordinary return transaction commits it.
 * Its owner comes from the inspected departure dossier; its mission, run and mode must match.
 * Assisted/standard trauma cannot hide anatomy, and a fitted arm remains visible when damaged. */
export function playerProstheticsForAnatomicalTraumaV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  event: unknown, context: { enabled: boolean; missionId: string; encounterRun: number; mode: PlayerInjuryModeV1 }): PlayerProstheticsVisualV1 | null {
  if (!visual || !context.enabled || !isPlayerAnatomicalTraumaV1(event, context.missionId, context.encounterRun, context.mode)
    || event.severity !== "severed" || visual.arms.some(arm => arm.slot === event.slot)
    || visual.missingArms.includes(event.slot)) return visual ?? null;
  return Object.freeze({ ...visual, missingArms: Object.freeze([...visual.missingArms, event.slot]) });
}

/** Omits anatomy and artwork attached to its bones, without changing loadout or gameplay. */
export function playerMissingArmForBoneV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  bone: HunterRigBoneId): PlayerProstheticArmSlotV1 | null {
  return visual?.missingArms.find(slot => !visual.arms.some(arm => arm.slot === slot)
    && (PLAYER_PROSTHETIC_ARM_BONES_V1[slot] as readonly HunterRigBoneId[]).includes(bone)) ?? null;
}

export function playerProstheticArmForBoneV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  bone: HunterRigBoneId): PlayerProstheticArmVisualV1 | null {
  return visual?.arms.find(arm => arm.modelId === "clan-arm"
    && (PLAYER_PROSTHETIC_ARM_BONES_V1[arm.slot] as readonly HunterRigBoneId[]).includes(bone)) ?? null;
}

export function playerMissingLimbForBoneV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  bone: HunterRigBoneId): PlayerProstheticLimbSlotV1 | null {
  return playerMissingArmForBoneV1(visual, bone) ?? visual?.missingLegs?.find(slot =>
    !visual.legs?.some(leg => leg.slot === slot)
    && (PLAYER_PROSTHETIC_LEG_BONES_V1[slot] as readonly HunterRigBoneId[]).includes(bone)) ?? null;
}

export function playerProstheticLegForBoneV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  bone: HunterRigBoneId): PlayerProstheticLegVisualV1 | null {
  return visual?.legs?.find(leg => leg.modelId === "clan-leg"
    && (PLAYER_PROSTHETIC_LEG_BONES_V1[leg.slot] as readonly HunterRigBoneId[]).includes(bone)) ?? null;
}

/**
 * Existing user-reference metal anatomy, inspected before this reuse. The six
 * original PNGs and their source IDs are retained. This clan reconstruction is
 * an ORIGINAL adaptation, not a Bionic/Jotun reproduction or artistic approval.
 * The clinical models' franchise references remain reference-only.
 */
export const PLAYER_PROSTHETIC_ARM_ART_V1 = Object.freeze({
  id: "clan-arm-ref12-adaptation-v1",
  sourceVariantId: "ref12-crowned-cyber-hunter",
  referenceId: "ref-12",
  status: "generated-unvalidated",
  fidelity: "original-clan-adaptation",
  note: "Reconstruction originale du clan, composée des segments mécaniques de la référence utilisateur ref-12. Aucun modèle Bionic ou Jotun certifié 1:1.",
} as const);
export const PLAYER_PROSTHETIC_LEG_ART_V1 = Object.freeze({
  ...PLAYER_PROSTHETIC_ARM_ART_V1,
  id: "clan-leg-ref12-adaptation-v1",
  note: "Reconstruction originale du clan, composée des six segments mécaniques de jambes ref-12. Aucun modèle Bionic ou Jotun certifié 1:1.",
} as const);

/** A subdued metal response signals repair need without inventing a second damage sprite. */
export function playerProstheticDamageFilterV1(damaged: boolean): string | undefined {
  return damaged ? "brightness(0.7) saturate(0.5)" : undefined;
}

const BIND = solveHunterRig({ pose: "idle", facing: 1, phase: 0 });
export const PLAYER_PROSTHETIC_ARM_SOURCE_BIND_V1 = retargetUserHunterRigFrame({ userVariant: {
  variantId: PLAYER_PROSTHETIC_ARM_ART_V1.sourceVariantId, partOverrides: {},
} }, BIND);

interface ArmPartBinding {
  readonly side: PlayerProstheticArmSlotV1;
  readonly nativePart: HunterBodyPartId;
  readonly slot: UserHunterSlot;
  readonly nativeZ: number;
}
const BINDINGS: readonly ArmPartBinding[] = [
  { side: "right-arm", nativePart: "upper-arm-back", slot: "upper-arm-back", nativeZ: 26 },
  { side: "right-arm", nativePart: "lower-arm-back", slot: "forearm-back", nativeZ: 28 },
  { side: "right-arm", nativePart: "hand-back", slot: "hand-back", nativeZ: 30 },
  { side: "left-arm", nativePart: "upper-arm-front", slot: "upper-arm-front", nativeZ: 44 },
  { side: "left-arm", nativePart: "lower-arm-front", slot: "forearm-front", nativeZ: 46 },
  { side: "left-arm", nativePart: "hand-front", slot: "hand-front", nativeZ: 48 },
];
export interface PlayerProstheticArmPartV1 extends ArmPartBinding {
  readonly part: UserHunterPart;
  readonly damaged: boolean;
}
export interface PlayerProstheticArmLayerV1 extends PlayerProstheticArmPartV1 {
  readonly id: string;
  readonly src: string;
  readonly bone: HunterRigBoneId;
  readonly placement: UserHunterPart["placement"];
  readonly matrix: AffineMatrix;
}
const ART_BINDINGS = BINDINGS.flatMap(binding => {
  const part = USER_HUNTER_PARTS.find(item => item.id === `${PLAYER_PROSTHETIC_ARM_ART_V1.sourceVariantId}-${binding.slot}`
    && item.variantId === PLAYER_PROSTHETIC_ARM_ART_V1.sourceVariantId && item.slot === binding.slot);
  return part ? [{ ...binding, part }] : [];
});
const frameLayers = new WeakMap<PlayerProstheticsVisualV1, WeakMap<HunterRigFrame, readonly PlayerProstheticArmLayerV1[]>>();

/** Select exact source identities; a similarly named cybernetic accessory cannot substitute for anatomy. */
export function playerProstheticArmPartsV1(visual: PlayerProstheticsVisualV1 | null | undefined): readonly PlayerProstheticArmPartV1[] {
  if (!visual) return [];
  return ART_BINDINGS.flatMap(binding => {
    const arm = visual.arms.find(item => item.slot === binding.side && item.modelId === "clan-arm");
    if (!arm) return [];
    return [{ ...binding, damaged: arm.damaged }];
  });
}

/** The recipient frame is already retargeted to its actual body by the caller. */
export function playerProstheticArmLayersV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  frame: HunterRigFrame): readonly PlayerProstheticArmLayerV1[] {
  if (!visual) return [];
  let family = frameLayers.get(visual);
  if (!family) { family = new WeakMap(); frameLayers.set(visual, family); }
  const cached = family.get(frame);
  if (cached) return cached;
  const result = playerProstheticArmPartsV1(visual).map(binding => ({ ...binding,
    id: `prosthesis-${binding.side}-${binding.slot}`, src: binding.part.src,
    bone: binding.part.bone, placement: binding.part.placement,
    matrix: fitUserHunterForeignPartV251(frame, PLAYER_PROSTHETIC_ARM_SOURCE_BIND_V1, binding.part.bone),
  }));
  family.set(frame, result);
  return result;
}

/** Local silhouette transform for armour wraps, using the replacement's real pixels. */
export function playerProstheticArmLocalMatrixV1(layer: PlayerProstheticArmLayerV1, frame: HunterRigFrame): AffineMatrix {
  return multiplyAffine(invertAffine(relativeBoneMatrix(frame, BIND, layer.bone)), layer.matrix);
}

interface LegPartBinding {
  readonly side: PlayerProstheticLegSlotV1;
  readonly nativePart: HunterBodyPartId;
  readonly slot: UserHunterSlot;
  readonly nativeZ: number;
}
const LEG_BINDINGS: readonly LegPartBinding[] = [
  { side: "right-leg", nativePart: "thigh-back", slot: "thigh-back", nativeZ: 20 },
  { side: "right-leg", nativePart: "shin-back", slot: "shin-back", nativeZ: 22 },
  { side: "right-leg", nativePart: "foot-back", slot: "foot-back", nativeZ: 24 },
  { side: "left-leg", nativePart: "thigh-front", slot: "thigh-front", nativeZ: 38 },
  { side: "left-leg", nativePart: "shin-front", slot: "shin-front", nativeZ: 40 },
  { side: "left-leg", nativePart: "foot-front", slot: "foot-front", nativeZ: 42 },
];
export interface PlayerProstheticLegPartV1 extends LegPartBinding {
  readonly part: UserHunterPart;
  readonly damaged: boolean;
}
export interface PlayerProstheticLegLayerV1 extends PlayerProstheticLegPartV1 {
  readonly id: string;
  readonly src: string;
  readonly bone: HunterRigBoneId;
  readonly placement: UserHunterPart["placement"];
  readonly matrix: AffineMatrix;
}
export type PlayerProstheticLimbPartV1 = PlayerProstheticArmPartV1 | PlayerProstheticLegPartV1;
export type PlayerProstheticLimbLayerV1 = PlayerProstheticArmLayerV1 | PlayerProstheticLegLayerV1;
const LEG_ART_BINDINGS = LEG_BINDINGS.flatMap(binding => {
  const part = USER_HUNTER_PARTS.find(item => item.id === `${PLAYER_PROSTHETIC_LEG_ART_V1.sourceVariantId}-${binding.slot}`
    && item.variantId === PLAYER_PROSTHETIC_LEG_ART_V1.sourceVariantId && item.slot === binding.slot);
  return part ? [{ ...binding, part }] : [];
});
const limbFrameLayers = new WeakMap<PlayerProstheticsVisualV1, WeakMap<HunterRigFrame, readonly PlayerProstheticLimbLayerV1[]>>();

/** Uses the same authored source bind for arms and legs, preserving every exact source identity. */
export function playerProstheticLimbPartsV1(visual: PlayerProstheticsVisualV1 | null | undefined): readonly PlayerProstheticLimbPartV1[] {
  if (!visual) return [];
  return [...playerProstheticArmPartsV1(visual), ...LEG_ART_BINDINGS.flatMap(binding => {
    const leg = visual.legs?.find(item => item.slot === binding.side && item.modelId === "clan-leg");
    return leg ? [{ ...binding, damaged: leg.damaged }] : [];
  })];
}

export function playerProstheticLimbLayersV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  frame: HunterRigFrame): readonly PlayerProstheticLimbLayerV1[] {
  if (!visual) return [];
  let family = limbFrameLayers.get(visual);
  if (!family) { family = new WeakMap(); limbFrameLayers.set(visual, family); }
  const cached = family.get(frame);
  if (cached) return cached;
  const result = playerProstheticLimbPartsV1(visual).map(binding => ({ ...binding,
    id: `prosthesis-${binding.side}-${binding.slot}`, src: binding.part.src,
    bone: binding.part.bone, placement: binding.part.placement,
    matrix: fitUserHunterForeignPartV251(frame, PLAYER_PROSTHETIC_ARM_SOURCE_BIND_V1, binding.part.bone),
  }));
  family.set(frame, result);
  return result;
}

export function playerProstheticLimbLocalMatrixV1(layer: PlayerProstheticLimbLayerV1, frame: HunterRigFrame): AffineMatrix {
  return multiplyAffine(invertAffine(relativeBoneMatrix(frame, BIND, layer.bone)), layer.matrix);
}

/** Fitted limbs retain equipment; absent anatomy has no surface or attachment to draw. Ownership is unchanged. */
export function playerProstheticReplacesSurfaceV1(visual: PlayerProstheticsVisualV1 | null | undefined,
  slot: string, bone: HunterRigBoneId): boolean {
  return !!playerMissingLimbForBoneV1(visual, bone)
    || !!playerProstheticArmForBoneV1(visual, bone) && /^(?:upper-arm|lower-arm|forearm|hand|upper-arm-net)-(?:front|back)$/.test(slot)
    || !!playerProstheticLegForBoneV1(visual, bone) && /^(?:thigh|shin|foot|thigh-net|shin-net)-(?:front|back)$/.test(slot);
}
