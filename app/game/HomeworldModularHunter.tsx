"use client";
/* eslint-disable @next/next/no-img-element -- registered transparent layers share the canonical V3 canvas */
import { useContext, useMemo, useState, type CSSProperties } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import type { PlayerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import { normalizeUserHunterVariant } from "./userHunterVariants";
import { ClanPaletteContextV146 } from "./clanPaletteContextV146";
import { clanNpcPiecesV146 } from "./systems/hunterCustomizationV146";
import ChromaticSurfaceV113 from "./ChromaticSurfaceV113";
import { hunterFarGreaveColorPieceV178, pieceForArmorSlotV146 } from "./hunterPiecesV146";
import { SkinPatternSurfaceV146 } from "./HunterCosmeticOverlaysV146";
import PieceZoneLayerV148 from "./PieceZoneLayerV148";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import DecalSurfaceV133 from "./DecalSurfaceV133";
import { maskChromaticsForAppearanceV131 } from "./hunterChromaticsV113";
import { HUNTER_SKIN_FILTERS_V114, HUNTER_DREAD_FILTERS_V114, HUNTER_ARMOR_FILTERS_V114 } from "./hunterPaletteFiltersV114";
import type { HunterBodyMorphId, DreadStyleId, HunterAppearance, ArmorId, WeaponId, GearId } from "./types";
import type { HunterBodyPartId } from "./hunterVisuals";
import { hunterBodyFullPath, hunterBodyPartPath, hunterBodyPartPlacement, hunterDreadPath, hunterMaskRigPath, hunterMaskRigPlacement, hunterMaskFitV1, HUNTER_ASSET_ROOT_V3, HUNTER_BODY_PART_IDS, hunterArmorPlate, HUNTER_EQUIPMENT_V3, hunterWristbladeRegistrationMatrix } from "./hunterVisuals";
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, gauntletRigSpriteV139 } from "./systems/gauntletRigSpritesV139";
import { hunterBodyPartColorV62, hunterBodyPartClipCssV62 } from "./hunterHeadArtV62";
import { HUNTER_DREAD_STRANDS_V63, solveHunterDreadsV63, solveHunterSideDreadsV145 } from "./hunterDreadsV63";
import { solveHunterRig } from "./hunterRig";
import { homeworldRigMotionV1 } from "./homeworldRigMotionV1";
import { hunterWorldMorphologyV1, scaleHunterGroundPlacementV1 } from "./hunterWorldMorphologyV1";
import { hunterNativeArmorAsset } from "./hunterNativeOutfits";
import { hunterNativeAccessoryForSource, hunterNativeAccessoryTransform } from "./hunterNativeAccessories";

/** Same authored skull socket and strand placement used by HunterRigPreview, at rest. */
export const HOMEWORLD_DREAD_ROOT = { x: 143, y: 43, canvasWidth: 256, canvasHeight: 384 } as const;
const REST_FRAME = solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });
// Preserve the authored belt and hanging cloth outside the body alpha. The
// surrounding net plates contain stray silhouette pixels, so only the measured
// cloth rectangle is overlaid without a body mask. Coordinates use 256 x 384.
const CLOTH_RECT: Record<HunterBodyMorphId, readonly [number, number, number, number]> = {
  classic: [100, 160, 177, 254], elder: [96, 164, 174, 257],
  huntress: [101, 147, 175, 239], super: [101, 162, 183, 255],
  young: [116, 152, 186, 242], feral: [84, 153, 159, 244],
};
const clothClip = (morphId: HunterBodyMorphId) => {
  const [left, top, right, bottom] = CLOTH_RECT[morphId];
  return `inset(${top / 384 * 100}% ${(256 - right) / 256 * 100}% ${(384 - bottom) / 384 * 100}% ${left / 256 * 100}%)`;
};
/** Rest-pose (bind) matrix in 256x384 units as CSS, like HunterRigPreview's cssMatrix. */
const restMatrixCss = (m: { a: number; b: number; c: number; d: number; e: number; f: number }) =>
  `translate(${m.e / 256 * 100}%, ${m.f / 384 * 100}%) matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, 0, 0)`;
const imageStyle: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", pointerEvents: "none", userSelect: "none" };
/**
 * These are the exact registered 256x384 V3 plates used by HunterRigPreview.
 * Anatomical previews and NPCs keep the lightweight resting composite. An
 * explicitly equipped player uses the shared rig with these same body parts.
 */
export function homeworldArmorSlotsV114(
  appearance: Partial<Pick<HunterAppearance, "armorStyleId" | "armorPlateStyles">> | undefined,
  armorId: ArmorId,
): Array<{ id: string; z: number; shoulder?: boolean; greave?: "front" | "back"; wrap?: HunterBodyPartId }> {
  // V145 wrap: `wrap` plates are drawn under the body (z 9) and again over it,
  // masked to that limb, so they read as going around the limb.
  const parts: Array<{ id: string; z: number; shoulder?: boolean; greave?: "front" | "back"; wrap?: HunterBodyPartId }> = [
    { id: hunterArmorPlate(appearance, "chest"), z: 18 },
    { id: "belt", z: 19 },
    { id: hunterArmorPlate(appearance, "shoulder"), z: 22, shoulder: true, wrap: "upper-arm-front" },
  ];
  // Blades are on the back forearm since V145, so the front one always keeps its
  // bracer; hasWristblades no longer changes the plate list.
  if (armorId !== "scout") {
    parts.push({ id: "bracer", z: 23 });
    parts.push(
      { id: "thigh", z: 17, wrap: "thigh-front" },
      { id: "thigh-lower", z: 17, greave: "front", wrap: "shin-front" },
      { id: "knee", z: 19 },
      { id: "shin", z: 18, greave: "front", wrap: "shin-front" },
      { id: "thigh-lower", z: 17, greave: "back", wrap: "shin-back" },
      { id: "shin", z: 17, greave: "back", wrap: "shin-back" },
    );
  }
  return parts;
}

/** Modular body bitmaps with constrained strand motion; not a full body sheet. */
export default function HomeworldModularHunter({ morphId, dreadStyleId, className, appearance: appearanceProp, prostheticsVisualV1, style, motionPhase = 0, speed = 0, dreadAngles, showArmor = false, armorId = "hunter", hasWristblades = false, weaponIds, gearIds = [], gauntletVariantId = "jungle-hunter", clanNpcId, animated = false, reducedMotion = false, reducedGore = false, distanceWorld, worldMorphology = false, motionActorId }: {
  morphId: HunterBodyMorphId; dreadStyleId: DreadStyleId; className?: string;
  style?: CSSProperties;
  motionPhase?: number; speed?: number;
  /** Scene-owned motion; static anatomical selectors keep their lightweight composition. */
  animated?: boolean; reducedMotion?: boolean; reducedGore?: boolean; distanceWorld?: number; worldMorphology?: boolean;
  /** Independent idle timing without applying the player's clan palette. */
  motionActorId?: string;
  prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
  dreadAngles?: readonly number[];
  /** Only the playable Homeworld character enables this: anatomical chooser remains unobscured. */
  showArmor?: boolean;
  armorId?: ArmorId;
  hasWristblades?: boolean;
  weaponIds?: readonly WeaponId[];
  gearIds?: readonly GearId[];
  /** Wrist computer identity worn on the front forearm; same V139 shells as the rig. */
  gauntletVariantId?: string;
  appearance?: Pick<HunterAppearance, "skinId" | "dreadTintId" | "headStyleId"> &
    Partial<HunterAppearance>;
  /** V146: a member of the player's clan; wears the clan palette with a small personal variation. */
  clanNpcId?: string;
}) {
  const clanPalette = useContext(ClanPaletteContextV146);
  const [failedAccessoryCuts, setFailedAccessoryCuts] = useState<Record<string, true>>({});
  const appearance = clanNpcId && clanPalette && appearanceProp && !appearanceProp.piecesV146
    ? { ...appearanceProp, piecesV146: clanNpcPiecesV146(clanPalette, clanNpcId) }
    : appearanceProp;
  const dreadPath = hunterDreadPath(dreadStyleId);
  const dreadFilter = HUNTER_DREAD_FILTERS_V114[appearance?.dreadTintId ?? "obsidian"];
  const netPath = `${HUNTER_ASSET_ROOT_V3}/body/${morphId}/net/full.webp`;
  const userVariant = normalizeUserHunterVariant(appearance?.userVariant);
  // Gameplay callers already pass their saved loadout. Keep the lightweight
  // anatomical/NPC inspection path when no explicit worn kit was supplied.
  const usesEquippedRig = animated || !!userVariant || !!prostheticsVisualV1 || showArmor && (weaponIds !== undefined || gearIds.length > 0);
  const { piecesV146, lightsV146 } = appearanceProp ?? {};
  const gauntletSprites = useMemo(() => {
    if (!showArmor || usesEquippedRig) return null;
    const livery = gauntletRigColorsV139({ piecesV146, lightsV146 });
    return {
      base: gauntletRigSpriteV139(gauntletVariantId, "base", livery),
      lid: gauntletRigSpriteV139(gauntletVariantId, "lid", livery),
    };
  }, [showArmor, usesEquippedRig, gauntletVariantId, piecesV146, lightsV146]);
  const bladeColors = pieceZoneColorsV148(appearance, "wristblades");
  if (usesEquippedRig) {
    // Player calls provide the full saved appearance. Defaults keep the smaller
    // NPC/inspection contract safe without creating a second renderer or save.
    const rigAppearance: HunterAppearance = {
      presetId: "custom", bodyMorphId: morphId, dreadStyleId,
      skinId: "ochre-mottle", dreadTintId: "obsidian", biomaskId: null,
      armorStyleId: "classic", armorTintId: "bronze", trophyAdornmentId: "none", laserColorId: "crimson",
      ...appearance,
    };
    const motion = homeworldRigMotionV1({ seconds: motionPhase, speed, distanceWorld,
      actorId: motionActorId ?? clanNpcId, morphId, reducedMotion });
    const worldBody = worldMorphology ? hunterWorldMorphologyV1(rigAppearance) : null;
    const equipped = <HunterRigPreview appearance={rigAppearance} prostheticsVisualV1={prostheticsVisualV1} armorId={armorId} showNativeArmor={showArmor} reducedGore={reducedGore}
        weaponIds={showArmor ? weaponIds ?? (hasWristblades ? ["wristblades"] : []) : []}
        gearIds={showArmor ? gearIds : []} gauntletVariantId={gauntletVariantId}
        pose={animated ? motion.pose : speed > 5 ? "run" : "idle"}
        phase={animated ? motion.phase : speed > 5 ? motionPhase : 0} speed={reducedMotion ? 0 : speed}
        rigFrame={animated ? solveHunterRig(motion) : undefined}
        rigFrameSource="locomotion"
        dreadAngles={dreadAngles}
        size="100%" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
    return <span className={className} style={worldMorphology ? scaleHunterGroundPlacementV1(style, rigAppearance) : style} data-modular-homeworld-character data-body-morph={morphId}
      data-modular-status={userVariant ? "user-variant-rig" : animated && !showArmor ? "native-animated-body" : "native-equipped-rig"}
      data-homeworld-rig-motion={animated ? motion.pose : undefined} aria-hidden="true">
      {userVariant ? equipped : <span data-native-equipped-frame style={{ position: "absolute", height: "100%", aspectRatio: "2 / 3",
        left: "50%", bottom: 0, transform: `translateX(-50%) scaleX(${worldBody ? worldBody.widthScale / worldBody.heightScale : 1})`,
        transformOrigin: "50% 95.3125%", isolation: "isolate" }}>{equipped}</span>}
    </span>;
  }
  return <span className={className} style={style} data-modular-homeworld-character data-body-morph={morphId} data-modular-status="static-bitmap-composition" aria-hidden="true">
    <span style={{ position: "absolute", height: "100%", aspectRatio: "2 / 3", left: "50%", bottom: 0, transform: "translateX(-50%)", isolation: "isolate" }}>
      {solveHunterDreadsV63(REST_FRAME, morphId, dreadStyleId, appearance?.headStyleId,
        dreadAngles ?? HUNTER_DREAD_STRANDS_V63.map((_, i) => Math.min(.24, Math.abs(speed) / 1000) + (speed > 5 ? Math.sin(motionPhase * 8 + i) * .02 : 0))
      ).map((strand, index) => <span key={index} data-homeworld-layer="dread" data-dread-collisions={strand.collisions} style={{ ...imageStyle,
        zIndex: index, transformOrigin: `${HOMEWORLD_DREAD_ROOT.x / 256 * 100}% ${HOMEWORLD_DREAD_ROOT.y / 384 * 100}%`,
        transform: `translate(${strand.x / 256 * 100}%, ${strand.y / 384 * 100}%) rotate(${strand.angle}rad) scale(${strand.scale})`,
      }}>
        <ChromaticSurfaceV113 appearance={appearance} channel="dreads" piece="dreads" maskPath={dreadPath}
          style={imageStyle} baseFilter={dreadFilter}
          base={<img alt="" draggable={false} src={dreadPath} style={{ ...imageStyle, filter: dreadFilter }} />} />
      </span>)}
      {/* Apply the base grade to anatomical bitmap pixels only. A filter on
          this parent also recolors tattoos, custom pigments and decals;
          the animated rig and hunt Canvas do NOT grade those overlays. */}
      <span data-homeworld-layer="body" style={{ ...imageStyle, zIndex: 10 }}>
        {HUNTER_BODY_PART_IDS.map(partId => {
          const placement = hunterBodyPartPlacement(morphId, partId, appearance?.headStyleId);
          const source = hunterBodyPartPath(morphId, partId, appearance?.headStyleId, appearance?.biomaskId);
          const gradedFilter = hunterBodyPartColorV62(morphId, partId,
            HUNTER_SKIN_FILTERS_V114[appearance?.skinId ?? "ochre-mottle"]);
          return <span key={partId} style={{ ...imageStyle }} data-homeworld-body-part={partId}>
            <ChromaticSurfaceV113 appearance={appearance} channel="skin" piece="skin" maskPath={source} placement={placement}
              style={{ ...imageStyle, zIndex: 2, clipPath: hunterBodyPartClipCssV62(morphId, partId) }}
              zoneStyle={{ ...imageStyle, zIndex: placement ? 1 : undefined, clipPath: placement ? undefined : hunterBodyPartClipCssV62(morphId, partId) }}
              baseFilter={gradedFilter} base={<img alt="" draggable={false} src={source} style={placement ? {
                position: "absolute", left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
                width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%`, objectFit: "fill", zIndex: 1,
                filter: gradedFilter,
              } : { ...imageStyle, filter: gradedFilter, clipPath: hunterBodyPartClipCssV62(morphId, partId) }} />} />
            <SkinPatternSurfaceV146 appearance={appearance} maskPath={source} placement={placement}
              style={{ ...imageStyle, zIndex: 2, clipPath: hunterBodyPartClipCssV62(morphId, partId) }} />
            {(partId === "head" || partId === "torso") && <DecalSurfaceV133
              appearance={appearance} zone={partId === "head" ? "face" : "body"}
              maskPath={source} placement={placement} style={{ ...imageStyle, zIndex: 3,
                clipPath: hunterBodyPartClipCssV62(morphId, partId) }} />}
          </span>;
        })}
      </span>
      {/* The legacy net plate contains old facial pixels: keep only clothing below the neck. */}
      <img alt="" draggable={false} data-homeworld-layer="clothing" src={`${HUNTER_ASSET_ROOT_V3}/body/${morphId}/net/full.webp`} style={{ ...imageStyle, zIndex: 11, opacity: .9, filter: hunterBodyPartColorV62(morphId, "torso", HUNTER_SKIN_FILTERS_V114[appearance?.skinId ?? "ochre-mottle"]), clipPath: "inset(27.34375% 0 0 0)", maskImage: `url("${hunterBodyFullPath(morphId)}")`, maskSize: "100% 100%", maskRepeat: "no-repeat" }} />
      <ChromaticSurfaceV113 appearance={appearance} channel="outfit" piece="fishnet" maskPath={netPath}
        style={{ ...imageStyle, zIndex: 13, clipPath: clothClip(morphId) }}
        zoneStyle={{ ...imageStyle, zIndex: 12, clipPath: clothClip(morphId) }}
        base={<img alt="" draggable={false} data-homeworld-layer="loincloth" src={netPath}
          style={{ ...imageStyle, zIndex: 12, clipPath: clothClip(morphId) }} />} />
      {appearance?.biomaskId && (() => {
        const path = hunterMaskRigPath(appearance.biomaskId);
        const placement = hunterMaskRigPlacement(appearance.biomaskId, morphId, appearance.headStyleId);
        const fit = hunterMaskFitV1({ ...appearance, bodyMorphId: morphId, biomaskId: appearance.biomaskId });
        const m = fit.matrix;
        return <span data-homeworld-biomask-pigment-v131 data-biomask-fit-key={fit.key}
          style={{ ...imageStyle, zIndex: 71 + fit.settings.depthOffset, transformOrigin: "0 0",
            transform: `translate(${m.e / 256 * 100}%, ${m.f / 384 * 100}%) matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, 0, 0)` }}>
          <ChromaticSurfaceV113 channel="biomask" piece="biomask"
            appearance={{ chromaticsV113: maskChromaticsForAppearanceV131(appearance), piecesV146: appearance.piecesV146 }}
            maskPath={path} placement={placement} style={imageStyle}
            base={<img alt="" draggable={false} src={path} style={{
              position: "absolute", left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
              width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%`,
            }} />} />
          <DecalSurfaceV133 appearance={appearance} zone="biomask" maskPath={path} placement={placement} style={imageStyle} />
        </span>;
      })()}
      {showArmor && homeworldArmorSlotsV114(appearance, armorId).map(plate => {
        const { src: path, placement } = hunterNativeArmorAsset(morphId, plate.id, plate.greave);
        const far = plate.greave === "back";
        const filter = HUNTER_ARMOR_FILTERS_V114[appearance?.armorTintId ?? "bronze"] + (far ? " brightness(.72)" : "");
        const plateLayer = (zIndex: number, key: string) => <span key={key} data-homeworld-layer="armor" data-armor-module={plate.id} data-native-armor-source={path}
          style={{ ...imageStyle, zIndex }}>
          <ChromaticSurfaceV113 appearance={appearance} channel="armor" piece={far ? hunterFarGreaveColorPieceV178(appearance) : pieceForArmorSlotV146(plate.id)} maskPath={path}
            placement={placement} materialInRigFrame style={imageStyle} baseFilter={filter}
            base={<img alt="" draggable={false} src={path} style={{ ...imageStyle, inset: "auto", filter,
              left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
              width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%` }} />} />
          {plate.id === hunterArmorPlate(appearance, "chest") &&
            <DecalSurfaceV133 appearance={appearance} zone="armor" maskPath={path} placement={placement} style={imageStyle} />}
        </span>;
        const id = plate.id + (far ? "-far" : "");
        if (!plate.wrap) return plateLayer(plate.z, id);
        const limb = hunterBodyPartPath(morphId, plate.wrap, appearance?.headStyleId);
        return <span key={id}>
          {plateLayer(9, id + "-under")}
          <span data-homeworld-armor-wrap={plate.id} style={{ ...imageStyle, zIndex: plate.z,
            maskImage: `url("${limb}")`, WebkitMaskImage: `url("${limb}")`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%",
            maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}>{plateLayer(0, id + "-over")}</span>
        </span>;
      })}
      {/* V145 side dreadlocks over the near shoulder. */}
      {showArmor && solveHunterSideDreadsV145(REST_FRAME, morphId, dreadStyleId, appearance?.headStyleId, dreadAngles ?? []).map((strand, index) =>
        <span key={"side-" + index} data-homeworld-layer="dread-side" style={{ ...imageStyle, zIndex: 23,
          transformOrigin: "0 0", transform: restMatrixCss(strand.matrix) }}>
          <ChromaticSurfaceV113 appearance={appearance} channel="dreads" piece="dreads" maskPath={dreadPath}
            style={imageStyle} baseFilter={dreadFilter}
            base={<img alt="" draggable={false} src={dreadPath} style={{ ...imageStyle, filter: dreadFilter }} />} />
        </span>)}
      {/* Worn kit at rest, with the same forearm fits as HunterRigPreview (V145):
          wrist computer on the front forearm, blade housing on the back one. */}
      {gauntletSprites && (() => {
        const gauntlet = gauntletFrontArmMatrixV145(morphId, true);
        const bladePath = HUNTER_EQUIPMENT_V3.wristblades.housing;
        const bladeCut = hunterNativeAccessoryForSource(morphId, bladePath);
        const bladeAsset = bladeCut && !failedAccessoryCuts[bladeCut.src] ? bladeCut : null;
        const bladeFit = hunterWristbladeRegistrationMatrix(morphId);
        const bladeStyle: CSSProperties = { ...imageStyle, zIndex: 26, transformOrigin: "0 0",
          transform: restMatrixCss(bladeAsset ? hunterNativeAccessoryTransform(bladeAsset, bladeFit) : bladeFit) };
        const cutStyle = (placement: { x: number; y: number; width: number; height: number } | undefined): CSSProperties => placement
          ? { ...imageStyle, inset: "auto", left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
            width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%` } : imageStyle;
        return <>
          {(["base", "lid"] as const).map((part, index) => {
            const path = gauntletSprites[part];
            const cut = hunterNativeAccessoryForSource(morphId, path);
            const asset = cut && !failedAccessoryCuts[cut.src] ? cut : null;
            const layerStyle: CSSProperties = { ...imageStyle, zIndex: 24 + index, transformOrigin: "0 0",
              transform: restMatrixCss(asset ? hunterNativeAccessoryTransform(asset, gauntlet) : gauntlet) };
            return <span key={part} data-homeworld-layer="gauntlet" data-gauntlet-part={part} style={layerStyle}>
              <img alt="" draggable={false} src={asset?.src ?? path} style={cutStyle(asset?.placement)}
                onError={asset ? () => setFailedAccessoryCuts(current => ({ ...current, [asset.src]: true })) : undefined} />
            </span>;
          })}
          {hasWristblades && <PieceZoneLayerV148 piece="wristblades" src={bladeAsset?.src ?? bladePath} placement={bladeAsset?.placement} colors={bladeColors} style={bladeStyle}
            base={<span data-homeworld-layer="blade-housing" style={bladeStyle}>
              <img alt="" draggable={false} src={bladeAsset?.src ?? bladePath} style={cutStyle(bladeAsset?.placement)}
                onError={bladeAsset ? () => setFailedAccessoryCuts(current => ({ ...current, [bladeAsset.src]: true })) : undefined} />
            </span>} />}
        </>;
      })()}
    </span>
  </span>;
}
