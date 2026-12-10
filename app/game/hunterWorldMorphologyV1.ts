import type { HunterAppearance, HunterBodyMorphId } from "./types";
import { hunterBuildAllowedV180 } from "./hunterCustomizationV180.ts";
import { userHunterVariantById } from "./userHunterVariants";
import { hunterMorphologyMatchesModularBodyV253 } from "./hunterBodyIdentityV253";

/** Art-direction ratios in world space, not canonical heights in metres.
 * The six native bodies keep their authored outlines and anatomical cutouts.
 * A single transform owns body, armour and accessories so sockets cannot drift.
 * Hit boxes and progression remain owned by their existing game systems. */
export const HUNTER_WORLD_STATURE_V1: Readonly<Record<HunterBodyMorphId, number>> = Object.freeze({
  classic: 1, elder: 1.04, super: 1.18, feral: 1.06, huntress: .98, young: .76,
});

const BUILDS = {
  lean: { width: .94, height: 1 }, balanced: { width: 1, height: 1 },
  powerful: { width: 1.065, height: 1.015 }, colossal: { width: 1.12, height: 1.035 },
} as const;

export function hunterWorldMorphologyV1(appearance: Partial<HunterAppearance> = {}) {
  const morph: HunterBodyMorphId = appearance.bodyMorphId && Object.hasOwn(HUNTER_WORLD_STATURE_V1, appearance.bodyMorphId)
    ? appearance.bodyMorphId : "classic";
  const requested = appearance.bodyBuildIdV180;
  const buildId = requested && Object.hasOwn(BUILDS, requested)
    && hunterBuildAllowedV180(morph, requested)
    ? requested : "balanced";
  const build = BUILDS[buildId];
  // An old save can retain Assassin while a different installed body is visible.
  // Validate the body ID so an invalid preset falling back to native Super still
  // receives its legitimate Assassin proxy proportions.
  const modularBody = userHunterVariantById(appearance.userVariant?.variantId);
  const profileId = !modularBody || hunterMorphologyMatchesModularBodyV253(appearance.morphologyProfileIdV185, modularBody.id)
    ? appearance.morphologyProfileIdV185 : undefined;
  const augmented = profileId === "assassin-upgrade-screen" && morph === "super";
  const augmentedProxy = augmented && !modularBody;
  const stature = augmented ? 1.46 : HUNTER_WORLD_STATURE_V1[morph];
  return {
    bodyMorphId: morph, buildId, profileId: profileId ?? morph,
    heightScale: stature * build.height,
    // The dedicated Assassin cutout already carries its broader shoulders;
    // only the historical Super fallback needs the additional width proxy.
    widthScale: stature * build.width * (augmentedProxy ? 1.08 : 1),
    artStatus: augmentedProxy ? "anatomical-proxy-awaiting-dedicated-digitigrade-body" as const
      : modularBody ? "modular-body-with-authored-world-scale" as const
        : "native-body-with-authored-world-scale" as const,
  };
}

/** Scale an already measured ground registration, preserving its (0,0) foot
 * anchor. CSS-only/percentage previews are deliberately left to their owner. */
export function scaleHunterGroundPlacementV1<T extends {
  left?: number | string; top?: number | string; width?: number | string; height?: number | string;
  transformOrigin?: number | string;
}>(placement: T | undefined, appearance: Partial<HunterAppearance>): T | undefined {
  if (!placement || ![placement.left, placement.top, placement.width, placement.height]
    .every(value => typeof value === "number" && Number.isFinite(value))) return placement;
  const { widthScale, heightScale } = hunterWorldMorphologyV1(appearance);
  const origin = typeof placement.transformOrigin === "string"
    ? /^(-?[\d.]+)px\s+(-?[\d.]+)px$/.exec(placement.transformOrigin.trim()) : null;
  return { ...placement, left: Number(placement.left) * widthScale, width: Number(placement.width) * widthScale,
    top: Number(placement.top) * heightScale, height: Number(placement.height) * heightScale,
    ...(origin ? { transformOrigin: `${Number(origin[1]) * widthScale}px ${Number(origin[2]) * heightScale}px` } : {}) };
}
