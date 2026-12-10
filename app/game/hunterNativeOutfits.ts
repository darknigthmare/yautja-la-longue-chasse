/** Compact, body-specific cuts extracted from the equipped native masters.
 * Placement is in the unmodified 256 × 384 bind frame. Apply only the owning
 * bone afterwards: all authoring registration and source clipping are baked.
 */
import data from "./hunterNativeOutfitData.json" with { type: "json" };
import type { HunterBodyMorphId } from "./types";
import type { HunterLayerPlacement } from "./hunterHeadArtV62";

export interface HunterNativeArmorAsset {
  readonly src: string;
  readonly placement: HunterLayerPlacement;
}

export function hunterNativeArmorAsset(morph: HunterBodyMorphId, plateId: string, side: "front" | "back" = "front"): HunterNativeArmorAsset {
  const key = plateId === "shin" || plateId === "thigh-lower" ? `${plateId}-${side}` : plateId;
  const asset = (data[morph] as Record<string, HunterNativeArmorAsset>)[key];
  if (!asset) throw new Error(`Missing native outfit cut: ${morph}/${key}`);
  return asset;
}
