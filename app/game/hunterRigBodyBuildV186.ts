/**
 * V186: CUSTOMIZER-ONLY visual study for existing 2D layers.
 * These small affine scales do not produce canonical anatomy, new sprites,
 * a medical claim, new species, or change hitboxes / gameplay. The actual
 * original V3 256x384 body parts remain untouched.
 */
import type { HunterAppearance, HunterBodyBuildIdV180 } from "./types";
import { hunterBuildAllowedV180 } from "./hunterCustomizationV180";

export interface HunterBuildPreviewAxesV186 {
  readonly x: number;
  readonly y: number;
  readonly label: string;
}
export const HUNTER_BUILD_PREVIEW_AXES_V186: Readonly<
  Record<HunterBodyBuildIdV180, HunterBuildPreviewAxesV186>
> = Object.freeze({
  lean: { x: 0.94, y: 1.01, label: "Sec / pisteur" },
  balanced: { x: 1, y: 1, label: "Athlétique" },
  powerful: { x: 1.055, y: 1.015, label: "Puissant" },
  colossal: { x: 1.095, y: 1.035, label: "Colosse" },
});

/** Only an explicitly selected valid build can modify the preview. */
export function hunterBuildPreviewAxesV186(
  appearance: HunterAppearance, enabled: boolean,
): HunterBuildPreviewAxesV186 | null {
  if (!enabled || !appearance.bodyBuildIdV180 ||
    !hunterBuildAllowedV180(appearance.bodyMorphId, appearance.bodyBuildIdV180)) return null;
  return HUNTER_BUILD_PREVIEW_AXES_V186[appearance.bodyBuildIdV180];
}

export const HUNTER_BUILD_PREVIEW_FIDELITY_V186 =
  "existing-2d-layer-scale-study-not-verified-1to1" as const;
