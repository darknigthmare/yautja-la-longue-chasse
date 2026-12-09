import { HUNTER_BODY_PART_IDS, hunterBodyPartPath, hunterMaskRigPath } from "./hunterVisuals";
import { hunterAppearanceHasMask, userHunterVariantParts } from "./userHunterVariants";
import { mountedGripHandSelections } from "./mountedGripHands";
import { mountedBodyProfileFor } from "./mountedBodyProfiles";
import { hunterEquipmentReplacesSlotV254 } from "./hunterEquipmentV254";
import { feralBackpackSelectedV253 } from "./hunterFeralBackpackV253";
import { producedArsenalVisualFor, producedArsenalVisualsFor, producedArsenalWristbladeBone, selectedProducedArsenal } from "./producedArsenal";
import { modularWeaponKit } from "./modularWeapons";
import type { HunterAppearance, WeaponId } from "./types";

export interface MountedHunterAnatomyAssetV255 {
  readonly id: string;
  readonly src: string;
  /** Source dimensions, when registered. Rig placement dimensions are not PNG dimensions. */
  readonly width?: number;
  readonly height?: number;
}
export interface MountedHunterAnatomyOptionsV255 {
  readonly gripping?: boolean;
  readonly bodyProfileAmount?: number;
  readonly weaponIds?: readonly WeaponId[];
}

/**
 * Readiness follows the actual selected cutouts and the same closed-hand/profile
 * substitutions as HunterRigPreview. A missing selected body must not expose a
 * native fallback in one of the three mounted passes. The full-body catalogue
 * thumbnail is not rendered here and must never gate the articulated rider.
 */
export function mountedHunterAnatomyAssetsV255(appearance: HunterAppearance,
  { gripping = true, bodyProfileAmount = 0, weaponIds = [] }: MountedHunterAnatomyOptionsV255 = {}): readonly MountedHunterAnatomyAssetV255[] {
  const maskWorn = hunterAppearanceHasMask(appearance);
  const parts = userHunterVariantParts(appearance, maskWorn);
  const grips = gripping ? mountedGripHandSelections(appearance)
    .filter(hand => !hunterEquipmentReplacesSlotV254(appearance, hand.asset.slot)) : [];
  const result: MountedHunterAnatomyAssetV255[] = [];
  if (parts.length) {
    const profile = bodyProfileAmount > 0 ? mountedBodyProfileFor(appearance) : null;
    const replacesBackpack = feralBackpackSelectedV253(appearance);
    const renderedCaster = weaponIds.includes("plasma-caster") && producedArsenalVisualFor(appearance, "plasma-caster")
      ? selectedProducedArsenal(appearance, "plasma-caster") : null;
    const bladeHousings = weaponIds.includes("wristblades") ? producedArsenalVisualsFor(appearance, "wristblades")
      .filter(visual => modularWeaponKit(visual.id)?.includesHousing).map(producedArsenalWristbladeBone) : [];
    for (const part of parts) {
      if (hunterEquipmentReplacesSlotV254(appearance, part.slot)
        || replacesBackpack && part.slot === "backpack"
        || part.slot === "gauntlet-front" && bladeHousings.includes("armFrontLower")
        || part.slot === "gauntlet-back" && bladeHousings.includes("armBackLower")
        || part.carriedWeaponEntryId && part.carriedWeaponEntryId === renderedCaster?.id
        || grips.some(hand => hand.hidesAnatomy && hand.bone === part.bone && part.slot.startsWith("hand-"))) continue;
      const grip = grips.find(hand => hand.asset.sourcePartId === part.id)?.asset;
      if (grip) { result.push({ id: grip.id, src: grip.src, width: grip.width, height: grip.height }); continue; }
      const projected = profile?.layers.find(layer => layer.sourcePartId === part.id);
      if (!projected || bodyProfileAmount < 1) result.push({ id: part.id, src: part.src });
      if (projected) result.push({ id: `${part.id}:mounted-profile`, src: projected.src, width: projected.width, height: projected.height });
    }
  } else {
    const owner = appearance.bodyMorphId ?? "classic", wornMask = maskWorn ? appearance.biomaskId : null;
    for (const slot of HUNTER_BODY_PART_IDS) {
      if (hunterEquipmentReplacesSlotV254(appearance, slot)) continue;
      const grip = grips.find(hand => hand.asset.slot === slot)?.asset;
      result.push(grip ? { id: grip.id, src: grip.src, width: grip.width, height: grip.height }
        : { id: `native:${owner}:${slot}`, src: hunterBodyPartPath(owner, slot, appearance.headStyleId, wornMask) });
    }
    if (wornMask) result.push({ id: `native-mask:${wornMask}`, src: hunterMaskRigPath(wornMask) });
  }
  return [...new Map(result.map(asset => [asset.src, asset])).values()];
}
