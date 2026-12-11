import manifest from "./data/hunterKneeGuardsV259.json";
import { HUNTER_RIG_BIND_POINTS, multiplyAffine, transformPoint,
  type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS } from "./hunterNativeEquipmentFit";
import type { HunterAppearance, HunterBodyMorphId } from "./types";
import type { HunterOfficialEquipmentLayerV258, OfficialEquipmentImageV258 } from "./hunterOfficialEquipmentV258";

export const HUNTER_KNEE_GUARD_SIDES_V259 = ["back", "front"] as const;
export type HunterKneeGuardSideV259 = typeof HUNTER_KNEE_GUARD_SIDES_V259[number];
/** Source identities persist independently of bodies, inventories and Boar's
 * official torso slot. Absence preserves the previous knee equipment. */
export type HunterKneeGuardSelectionsV259 = Partial<Record<HunterKneeGuardSideV259, string>>;
export interface HunterKneeGuardSpecV259 {
  readonly id: string;
  readonly label: string;
  readonly source: OfficialEquipmentImageV258;
  readonly sourceVisibleBounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly registrationPoint: RigPoint;
  readonly tibiaHeightRatio: number;
  readonly note: string;
  readonly limits: readonly string[];
}
export const HUNTER_KNEE_GUARDS_V259 = manifest.items as unknown as readonly HunterKneeGuardSpecV259[];
type Appearance = Pick<HunterAppearance, "kneeGuardsV259" | "userVariant" | "bodyMorphId">;
export interface HunterKneeGuardContextV259 {
  readonly showArmor?: boolean;
  readonly modularBody?: boolean;
}

export function hunterKneeGuardV259(sourceId: unknown): HunterKneeGuardSpecV259 | null {
  return typeof sourceId === "string" ? HUNTER_KNEE_GUARDS_V259.find(spec => spec.source.id === sourceId) ?? null : null;
}

export function normalizeHunterKneeGuardsV259(raw: unknown): HunterKneeGuardSelectionsV259 | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>, result: HunterKneeGuardSelectionsV259 = {};
  for (const side of HUNTER_KNEE_GUARD_SIDES_V259) {
    if (!Object.hasOwn(record, side)) continue;
    const spec = hunterKneeGuardV259(record[side]);
    if (spec) result[side] = spec.source.id;
  }
  return Object.keys(result).length ? result : undefined;
}

export function selectHunterKneeGuardV259(appearance: HunterAppearance, side: HunterKneeGuardSideV259,
  sourceId: unknown): HunterAppearance {
  const spec = hunterKneeGuardV259(sourceId);
  if (!HUNTER_KNEE_GUARD_SIDES_V259.includes(side) || !spec || appearance.kneeGuardsV259?.[side] === spec.source.id) return appearance;
  return { ...appearance, presetId: "custom", kneeGuardsV259: {
    ...normalizeHunterKneeGuardsV259(appearance.kneeGuardsV259), [side]: spec.source.id,
  } };
}

export function clearHunterKneeGuardV259(appearance: HunterAppearance, side?: HunterKneeGuardSideV259): HunterAppearance {
  if (!appearance.kneeGuardsV259 || side !== undefined && (!HUNTER_KNEE_GUARD_SIDES_V259.includes(side)
    || !Object.hasOwn(appearance.kneeGuardsV259, side))) return appearance;
  const next = { ...appearance, presetId: "custom" as const };
  const selections = { ...normalizeHunterKneeGuardsV259(appearance.kneeGuardsV259) };
  if (side === undefined) delete next.kneeGuardsV259;
  else {
    delete selections[side];
    if (Object.keys(selections).length) next.kneeGuardsV259 = selections;
    else delete next.kneeGuardsV259;
  }
  return next;
}

/** Convenience pairing, explicitly a rig adaptation: source gauche on back,
 * source droite on front. Each side can then be changed or removed alone. */
export function selectJungleKneePairV259(appearance: HunterAppearance): HunterAppearance {
  return selectHunterKneeGuardV259(selectHunterKneeGuardV259(appearance, "back",
    "archive-20261204:jungle-knee-guard-left"), "front", "archive-20261204:jungle-knee-guard-right");
}

export function hunterKneeGuardAssetsV259(appearance: Appearance,
  context: HunterKneeGuardContextV259 = {}): readonly OfficialEquipmentImageV258[] {
  if (context.showArmor === false) return [];
  const sources = HUNTER_KNEE_GUARD_SIDES_V259.flatMap(side => {
    const spec = hunterKneeGuardV259(appearance.kneeGuardsV259?.[side]);
    return spec ? [spec.source] : [];
  });
  return [...new Map(sources.map(source => [source.id, source])).values()];
}

const BACK_KNEES = manifest.nativeBackKnees as Readonly<Record<HunterBodyMorphId, RigPoint>>;
/** Native patella landmarks were measured in the existing sprite's bind space.
 * A modular body already supplies its own anatomical joint through retargeting. */
export function hunterKneeGuardLocalAnchorV259(appearance: Appearance, side: HunterKneeGuardSideV259,
  modularBody = !!appearance.userVariant): RigPoint {
  if (modularBody) return { x: 0, y: 0 };
  const bone = side === "back" ? "legBackLower" : "legFrontLower";
  const morph = appearance.bodyMorphId in BACK_KNEES ? appearance.bodyMorphId : "classic";
  const point = side === "back" ? BACK_KNEES[morph] : HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS[morph].knee;
  return { x: point.x - HUNTER_RIG_BIND_POINTS[bone].x, y: point.y - HUNTER_RIG_BIND_POINTS[bone].y };
}

/** Uses the final posed/retargeted frame, including mounted contact solving.
 * Sources remain rigid and anatomy is never stretched to accommodate armour. */
export function hunterKneeGuardLayersV259(appearance: Appearance, frame: HunterRigFrame,
  context: HunterKneeGuardContextV259 = {}): readonly HunterOfficialEquipmentLayerV258[] {
  if (context.showArmor === false) return [];
  const modular = context.modularBody ?? !!appearance.userVariant;
  return HUNTER_KNEE_GUARD_SIDES_V259.flatMap(side => {
    const spec = hunterKneeGuardV259(appearance.kneeGuardsV259?.[side]);
    if (!spec) return [];
    const ownerBone = side === "back" ? "legBackLower" : "legFrontLower";
    const foot = frame.localMatrices[side === "back" ? "footBack" : "footFront"];
    const owner = frame.bones[ownerBone];
    if (![...Object.values(owner), foot.e, foot.f].every(Number.isFinite)) return [];
    const length = Math.hypot(foot.e, foot.f);
    if (length < 1e-8) return [];
    const angle = Math.atan2(foot.f, foot.e) - Math.PI / 2;
    const sourceScale = length * spec.tibiaHeightRatio / spec.sourceVisibleBounds.height;
    const a = Math.cos(angle) * sourceScale, b = Math.sin(angle) * sourceScale, c = -b, d = a;
    const local = hunterKneeGuardLocalAnchorV259(appearance, side, modular);
    const registration: AffineMatrix = { a, b, c, d,
      e: local.x - a * spec.registrationPoint.x - c * spec.registrationPoint.y,
      f: local.y - b * spec.registrationPoint.x - d * spec.registrationPoint.y };
    const visual = spec.source;
    return [{ id: `${spec.id}-${side}`, referenceId: `${spec.source.id}:${side}`, role: "knee" as const,
      visual, ownerBone, matrix: multiplyAffine(owner, registration), sourceScale,
      attachment: transformPoint(owner, local), sourceVisibleBounds: spec.sourceVisibleBounds,
      placement: { x: 0, y: 0, width: visual.width, height: visual.height },
      clip: [{ x: 0, y: 0 }, { x: visual.width, y: 0 }, { x: visual.width, y: visual.height }, { x: 0, y: visual.height }],
      z: modular ? side === "back" ? 40 : 43 : side === "back" ? 25 : 42,
      replacesUserSlots: [`knee-${side}`], replacesNativeSlots: side === "front" ? ["knee"] : [] }];
  });
}
