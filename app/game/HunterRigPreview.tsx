"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { hunterAppearanceHasMask, normalizeUserHunterVariant, retargetUserHunterRigFrame, withHunterRigCasterPresentationV2,
  userHunterVariantById, userHunterVariantLayers } from "./userHunterVariants";
import { biomaskInspectionAllowsUserSlotV1, type HunterInspectionModeV1 } from "./hunterBiomaskInspectionV1";
import HunterFaceLayer from "./HunterFaceLayer";
import HunterDreadAdornmentV264 from "./HunterDreadAdornmentV264";
import HunterMaskEyeOverlay from "./HunterMaskEyeOverlay";
import type { YautjaFaceSampleV267 } from "./facialPerformanceV267";
import type { YautjaFaceIntentV269 } from "./facialMixerV269";
import { PLAYER_PROSTHETIC_ARM_ART_V1, PLAYER_PROSTHETIC_LEG_ART_V1, playerProstheticDamageFilterV1, playerProstheticLimbLayersV1, playerProstheticLimbLocalMatrixV1,
  playerProstheticReplacesSurfaceV1, playerMissingLimbForBoneV1, type PlayerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import GoldenAngelScabbardLayersV252 from "./GoldenAngelScabbardLayersV252";
import { goldenAngelScabbardV252 } from "./hunterGoldenAngelScabbardV252";
import FeralBackpackLayerV253 from "./FeralBackpackLayerV253";
import OfficialEquipmentLayersV258 from "./OfficialEquipmentLayersV258";
import { hunterWristComputerBlockedV258, readyOfficialEquipmentLayersV258 } from "./hunterEquipmentReadinessV258";
import { hunterKneeGuardAssetsV259, hunterKneeGuardLayersV259 } from "./hunterKneeGuardsV259";
import { hunterOfficialEquipmentAssetsV258, hunterOfficialEquipmentLayersV258 } from "./hunterOfficialEquipmentV258";
import { hunterLasershotVisualV258, hunterLasershotAssetsV258, hunterLasershotRegistrationV258 } from "./hunterOfficialEquipmentArsenalV258";
import { feralBackpackSelectedV253, feralBackpackV253 } from "./hunterFeralBackpackV253";
import { useHunterImageRecoveryV258 } from "./useHunterImageRecoveryV258";
import { containHunterPreview, HUNTER_PREVIEW_CANVAS_BOUNDS, transformHunterPreviewBounds,
  unionHunterPreviewBounds, type HunterPreviewBounds, type HunterPreviewViewport } from "./hunterRigPreviewFraming";
import { producedArsenalAimRegistration, producedArsenalNockedArrowRegistration, producedArsenalOffhandRegistrationV280, producedArsenalRigPlacement, producedArsenalVisualFor, producedArsenalVisualsFor,
  producedArsenalCasterDrawsBehindBody, producedArsenalCasterIncludesMount, producedArsenalCasterRegistration, producedArsenalCasterShoulderBone, producedArsenalCarryDeployment,
  producedArsenalWristCannonRegistration, producedArsenalWristbladeBone, producedArsenalWristbladeRegistration, producedArsenalWristbladeReplacesGauntlet,
  producedArsenalCasterAssemblyV1, producedArsenalMuzzlePoint,
  selectedProducedArsenal, type ProducedArsenalVisual } from "./producedArsenal";
import { PHG_CROSSBOLT_V282, phgCrossboltLoadedMatrixV282 } from "./systems/phgCrossboltV282";
import { hunterWeaponIsCarried, hunterWeaponUsesHandAim } from "./systems/huntSystems";
import { modularWeaponKit, solveModularWeapon } from "./modularWeapons";
import { modularWeaponMeleePose } from "./systems/modularWeaponMeleePose";
import type { HuntMeleeState } from "./systems/huntMeleeCombat";
import PieceZoneLayerV148 from "./PieceZoneLayerV148";
import HunterEquipmentColorLayer from "./HunterEquipmentColorLayer";
import { producedArsenalColorPiece, producedArsenalZoneColors } from "./hunterEquipmentColors";
import { weaponSkinZoneColorsV5, type WeaponSkinEquipmentIdV5 } from "./hunterWeaponSkinsV5";
import HunterArmorWearLayerV172 from "./HunterArmorWearLayerV172";
import type { CustomizationV146 } from "./systems/hunterCustomizationV146";
import { pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import { casterEnergyColorV1, casterZoneColorsV188 } from "./hunterCasterColorsV188";
import { casterMountSideV1 } from "./hunterAssembliesV188";
import { casterPairModeV2, resolveCasterPairGeometryV2, type CasterPairGeometryV2 } from "./systems/huntCasterPairV2";
import type { HunterPieceIdV146 } from "./hunterPiecesV146";
import ChromaticSurfaceV113 from "./ChromaticSurfaceV113";
import { hunterFarGreaveColorPieceV178, pieceForArmorSlotV146 } from "./hunterPiecesV146";
import { hunterLaserEmitter, hunterLaserHex, hunterLaserRays } from "./hunterLaserOptics";
import { HunterMarksOverlayV146, SkinPatternSurfaceV146 } from "./HunterCosmeticOverlaysV146";
import UserHunterPaintedSurfaceV251 from "./UserHunterPaintedSurfaceV251";
import UserHunterSourceImageV1 from "./UserHunterSourceImageV1";
import type { UserHunterSourceRectV1 } from "./userHunterSourceRectV1";
import { userHunterColorDescriptor } from "./userHunterColors";
import DecalSurfaceV133 from "./DecalSurfaceV133";
import { maskChromaticsForAppearanceV131 } from "./hunterChromaticsV113";
import { HUNTER_SKIN_FILTERS_V114, HUNTER_DREAD_FILTERS_V114, HUNTER_ARMOR_FILTERS_V114 } from "./hunterPaletteFiltersV114";
import { gauntletByIdV132 } from "./systems/clanWarGauntletCatalogV132";
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, gauntletRigSpriteV139 } from "./systems/gauntletRigSpritesV139";

import type {
  ArmorId,
  GearId,
  HunterAppearance,
  WeaponId,
} from "./types";
import {
  hunterBodyPartHasNet,
  hunterArmorPlate,
  HUNTER_BODY_PART_BONES,
  HUNTER_EQUIPMENT_V3,
  HUNTER_GAUNTLET_HINGE,
  HUNTER_GEAR_V3,
  HUNTER_TROPHIES_V3,
  HUNTER_WEAPONS_V3,
  hunterBodyPartPath,
  hunterBodyPartPlacement,
  hunterDreadPath,
  hunterMaskRigPath,
  hunterMaskRigPlacement,
  hunterMaskFitV1,
  hunterMaskMatrixV1,
  hunterNetPartPath,
  hunterWristbladeRegistrationMatrix,
  type HunterBodyPartId,
} from "./hunterVisuals";
import { hunterBodyPartColorV62, hunterBodyPartClipCssV62, type HunterLayerPlacement } from "./hunterHeadArtV62";
import { HUNTER_DREAD_STRANDS_V63, solveHunterDreadsV63, solveHunterSideDreadsV145 } from "./hunterDreadsV63";
import { hunterBuildPreviewAxesV186, HUNTER_BUILD_PREVIEW_FIDELITY_V186 } from "./hunterRigBodyBuildV186";
import { hunterWorldMorphologyV1 } from "./hunterWorldMorphologyV1";
import { hunterNativeArmorAsset } from "./hunterNativeOutfits";
import { hunterMountedBoneVisible, type HunterMountedLayerVisibility } from "./hunterMountedPose";
import { mountedGripHandSelections, nativeMountedGripHand } from "./mountedGripHands";
import { mountedBodyProfileFor, mountedBodyProfileLayers } from "./mountedBodyProfiles";
import { hunterNativeAccessoryForSource, hunterNativeAccessoryTransform } from "./hunterNativeAccessories";
import { mountedHunterCarryLayers } from "./hunterMountedCarry";
import { CLAN_LEADER_TENTACLE_V264, producedArsenalWristOwnerV264,
  clanLeaderTentacleSourcesV266, clanLeaderTentacleImagesReadyV266 } from "./hunterClanLeaderTentacleV266";
import { clanLeaderShoulderSelectedV265, clanLeaderShoulderMountV265 } from "./hunterClanLeaderTentacleV265";
import {
  HUNTER_RIG_CANVAS,
  invertAffine,
  multiplyAffine,
  relativeBoneMatrix,
  solveHunterRig,
  type AffineMatrix,
  type HunterRigBoneId,
  type HunterRigFacing,
  type HunterRigFrame,
  type HunterRigInput,
  type HunterRigPose,
} from "./hunterRig";

/** CSS accepts integer depths only. The near cannon and its glow come later in the
 * document than the chest and shoulder plates of this depth, and stay below the
 * head (36): the same rank as Canvas event 35.5. */
const CASTER_PAIR_FRONT_DEPTH_V2 = 35;

export interface HunterRigPreviewProps {
  /** Mounted far/near/grip passes share one optional source owner so a retry
   * restores every pass without restarting the healthy mount composition. */
  optionalImageRecoveryV259?: {
    readonly equipment: ReturnType<typeof useHunterImageRecoveryV258>;
    readonly lasershot: ReturnType<typeof useHunterImageRecoveryV258>;
  };
  appearance: HunterAppearance;
  /** Validated clinical projection belonging to this actor, independent of outfits. */
  prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
  armorId: ArmorId;
  /** Unarmoured residents reuse the same anatomical animation without acquiring a kit. */
  showNativeArmor?: boolean;
  /** Transient anatomy/biomask inspection; does not modify the owned appearance or loadout. */
  inspectionMode?: HunterInspectionModeV1;
  weaponIds: readonly WeaponId[];
  gearIds?: readonly GearId[];
  size?: number | string;
  /** Opt-in equipment inspection camera. Its parent must supply a definite width and height. */
  framing?: "none" | "contain";
  className?: string;
  style?: CSSProperties;
  label?: string;
  maskWorn?: boolean;
  /** Saved accessibility preference; explicit optional skins are omitted from every view. */
  reducedGore?: boolean;
  /** Visual deployment restrictions; the owned loadout is preserved. */
  showArmor?: boolean;
  showGauntlet?: boolean;
  gauntletOpen?: boolean;
  /** Cosmetic wrist-unit identity; V139 loads independent but still unverified rig sprites. */
  gauntletVariantId?: string;
  bladesExtended?: boolean;
  aiming?: boolean;
  trophyCarried?: boolean;
  pose?: HunterRigPose;
  jointRotations?: HunterRigInput["jointRotations"];
  phase?: number;
  facing?: HunterRigFacing;
  speed?: number;
  verticalVelocity?: number;
  extractionProgress?: number;
  aimAngle?: number;
  recoil?: number;
  /** Static equipment previews show the loaded component by default. */
  crossboltLoaded?: boolean;
  /** Shared shoulder deployment; preview state never alters the saved outfit. */
  casterDeployment?: number;
  casterCharge?: number;
  /** Inspection pulses, independently sampled for the two real Wolf mounts. */
  casterPairPreviewV2?: Record<"primary" | "secondary", { charge: number; recoil: number }>;
  /** Existing combat clock for a real attack preview; locomotion never starts a chain strike. */
  weaponMeleeState?: HuntMeleeState;
  debugBones?: boolean;
  heavyWearV146?: CustomizationV146["heavyWear"];
  /** Opt-in preview only: resizes current cutouts; NEVER changes game collision, bones or 1:1 art. */
  previewBodyBuildV186?: boolean;
  /** Same proportions as Homeworld/free traversal, applied to the complete registered group. */
  worldMorphologyV246?: boolean;
  /** Shared mounted pose: contains the selected anatomy and exact contact transforms. */
  rigFrame?: HunterRigFrame;
  rigFrameSource?: "mounted" | "locomotion" | "capture-net";
  /** Separate far limbs from the near rider around the mount raster. */
  layerVisibility?: HunterMountedLayerVisibility;
  /** Temporary registered frame for the selected modular mask; selection remains unchanged. */
  userMaskFrame?: { readonly partId: string; readonly src: string; readonly placement: HunterLayerPlacement };
  /** Registered closed hands for the currently selected native hands or modular gloves. */
  mountedGripHands?: boolean;
  /** Selected registered grasp only; lets the throwing hand open independently. */
  gripHandBones?: readonly ("handFront" | "handBack")[];
  /** Continuous owned profile blend supplied only by the mounted solver. */
  mountedBodyProfileAmount?: number;
  /** Keep hand weapons stowed on their own rig, freeing both hands for the saddle. */
  mountedCarry?: boolean;
  /** Optional physical strand angles supplied by the existing Homeworld simulation. */
  dreadAngles?: readonly number[];
  facePerformance?: YautjaFaceSampleV267;
  /** Attention/effort supplied by an interactive workshop or its owning scene. */
  faceIntent?: YautjaFaceIntentV269;
}

const ARMOR_LABEL: Record<ArmorId, string> = {
  scout: "éclaireur",
  hunter: "chasseur",
  berserker: "berserker",
};

const BODY_LAYER_ORDER: readonly HunterBodyPartId[] = [
  "thigh-back",
  "shin-back",
  "foot-back",
  "upper-arm-back",
  "lower-arm-back",
  "hand-back",
  "pelvis",
  "torso",
  "head",
  "thigh-front",
  "shin-front",
  "foot-front",
  "upper-arm-front",
  "lower-arm-front",
  "hand-front",
];

const HAND_WEAPON_PIVOT = { x: 218, y: 229 } as const;

const GEAR_SLOT_OFFSETS = [
  { x: -24, y: 5 },
  { x: 24, y: 7 },
] as const;

const TROPHY_LAYOUT = {
  spine: {
    pivot: { x: 85, y: 216 },
    carry: { x: 130, y: 5, scale: 0.72 },
    belt: { x: -10, y: -4, scale: 0.62 },
  },
  skull: {
    pivot: { x: 99, y: 210 },
    carry: { x: 119, y: 14, scale: 0.62 },
    belt: { x: 28, y: 2, scale: 0.58 },
  },
  bindings: {
    pivot: { x: 85, y: 210 },
    carry: { x: 143, y: 18, scale: 0.45 },
    belt: { x: 68, y: 2, scale: 0.5 },
  },
} as const;

const BIND_FRAME = solveHunterRig({
  pose: "idle",
  facing: 1,
  phase: 0,
  aimAngle: 0,
});

const fullCanvasImage: CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "fill",
  transformOrigin: "0 0",
  pointerEvents: "none",
  userSelect: "none",
};

const rootBaseStyle: CSSProperties = {
  position: "relative",
  display: "inline-block",
  flex: "0 0 auto",
  aspectRatio: "2 / 3",
  overflow: "visible",
  isolation: "isolate",
  pointerEvents: "none",
  userSelect: "none",
};

function cssMatrix(matrix: AffineMatrix): string {
  // The browser normalizes CSS matrix numbers to six decimals before React
  // hydrates the server markup. Emitting that stable representation ourselves
  // keeps the SSR and client attributes byte-for-byte identical.
  const linearValues = [
    matrix.a,
    matrix.b,
    matrix.c,
    matrix.d,
    0,
    0,
  ].map((value) => Number(value.toFixed(9)));
  const translateX = Number(
    ((matrix.e / HUNTER_RIG_CANVAS.width) * 100).toFixed(9),
  );
  const translateY = Number(
    ((matrix.f / HUNTER_RIG_CANVAS.height) * 100).toFixed(9),
  );
  return (
    `translate(${translateX}%, ${translateY}%) ` +
    `matrix(${linearValues.join(", ")})`
  );
}

function cssPercentage(value: number, total: number): string {
  return `${Number(((value / total) * 100).toFixed(6))}%`;
}

function translation(x: number, y: number): AffineMatrix {
  return { a: 1, b: 0, c: 0, d: 1, e: x, f: y };
}

function rotationAround(
  x: number,
  y: number,
  angle: number,
): AffineMatrix {
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const rotation: AffineMatrix = {
    a: cosine,
    b: sine,
    c: -sine,
    d: cosine,
    e: 0,
    f: 0,
  };
  return multiplyAffine(
    multiplyAffine(translation(x, y), rotation),
    translation(-x, -y),
  );
}

function scaleAround(x: number, y: number, scale: number): AffineMatrix {
  return scaleAroundAxes(x, y, scale, scale);
}

function scaleAroundAxes(
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
): AffineMatrix {
  const scaling: AffineMatrix = {
    a: scaleX,
    b: 0,
    c: 0,
    d: scaleY,
    e: 0,
    f: 0,
  };
  return multiplyAffine(
    multiplyAffine(translation(x, y), scaling),
    translation(-x, -y),
  );
}

function buildAccessibleLabel({
  appearance,
  armorId,
  weaponIds,
  maskWorn,
  showArmor,
  showGauntlet,
  gauntletOpen,
  bladesExtended,
  aiming,
  trophyCarried,
}: Required<
  Pick<
    HunterRigPreviewProps,
    | "appearance"
    | "armorId"
    | "weaponIds"
    | "maskWorn"
    | "showArmor"
    | "showGauntlet"
    | "gauntletOpen"
    | "bladesExtended"
    | "aiming"
    | "trophyCarried"
  >
>): string {
  const details = [
    `morphologie ${appearance.bodyMorphId}`,
    showArmor ? `armure ${ARMOR_LABEL[armorId]} ${appearance.armorStyleId}` : "armure déposée",
    maskWorn && appearance.biomaskId
      ? `biomasque ${appearance.biomaskId} porté`
      : "visage découvert",
    showGauntlet ? gauntletOpen ? "gantelet ouvert" : "gantelet fermé" : "gantelet retiré",
  ];

  if (weaponIds.includes("wristblades")) {
    details.push(bladesExtended ? "griffes sorties" : "griffes rétractées");
  }
  if (weaponIds.includes("plasma-caster")) {
    details.push(aiming ? "canon plasma en visée" : "canon plasma au repos");
  }
  if (trophyCarried) details.push("trophée porté");

  return `Aperçu modulaire du chasseur Yautja, ${details.join(", ")}.`;
}

function registeredLayerBase(
  path: string,
  matrix: AffineMatrix,
  zIndex: number,
  slot: string,
  filter?: string,
  opacity?: number,
  placement?: HunterLayerPlacement,
  clipPath?: string,
  onError?: () => void,
  onLoad?: () => void,
  sourceRect?: UserHunterSourceRectV1,
): React.ReactNode {
  // Transform a full rig canvas: CSS percentage translations on a small cutout
  // would otherwise change the bone pivot and diverge from the mission canvas.
  if (placement) return <span key={slot} aria-hidden="true" data-rig-placement={slot}
    style={{ ...fullCanvasImage, zIndex, transform: cssMatrix(matrix) }}>
    <UserHunterSourceImageV1 slot={slot} src={path} sourceRect={sourceRect} onError={onError} onLoad={onLoad} style={{
      position: "absolute", left: `${placement.x / 256 * 100}%`, top: `${placement.y / 384 * 100}%`,
      width: `${placement.width / 256 * 100}%`, height: `${placement.height / 384 * 100}%`,
      // Registered full-canvas sprites may exceed the rig rectangle. Tailwind's
      // responsive img cap otherwise shrinks only their width and displaces
      // the painted mask from its socket while its laser keeps the true fit.
      maxWidth: "none",
      objectFit: "fill", pointerEvents: "none", userSelect: "none", opacity, filter,
    }} />
  </span>;
  return (
    <img
      key={slot}
      aria-hidden="true"
      alt=""
      data-rig-slot={slot}
      draggable={false}
      src={path}
      onError={onError}
      onLoad={onLoad}
      style={{
        ...fullCanvasImage,
        zIndex,
        opacity,
        filter,
        clipPath,
        transform: cssMatrix(matrix),
      }}
    />
  );
}

export function HunterRigPreview({
  optionalImageRecoveryV259,
  appearance,
  prostheticsVisualV1,
  armorId,
  showNativeArmor = true,
  inspectionMode,
  weaponIds,
  gearIds = [],
  size = 240,
  framing = "none",
  className,
  style,
  label,
  maskWorn = hunterAppearanceHasMask(appearance),
  reducedGore = false,
  showArmor = true,
  showGauntlet = true,
  gauntletOpen = false,
  gauntletVariantId,
  bladesExtended = false,
  aiming = false,
  trophyCarried = false,
  pose = "idle",
  jointRotations,
  phase = 0,
  facing = 1,
  speed = 0,
  verticalVelocity = 0,
  extractionProgress = 0,
  aimAngle,
  recoil = 0,
  crossboltLoaded = true,
  casterDeployment,
  casterCharge = 0,
  casterPairPreviewV2,
  weaponMeleeState,
  debugBones = false,
  heavyWearV146,
  previewBodyBuildV186 = false,
  worldMorphologyV246 = false,
  rigFrame,
  rigFrameSource = "mounted",
  layerVisibility = "all",
  userMaskFrame,
  mountedGripHands = false,
  gripHandBones,
  mountedBodyProfileAmount = 0,
  mountedCarry = false,
  dreadAngles,
  facePerformance,
  faceIntent,
}: HunterRigPreviewProps) {
  const inspectingBiomask = inspectionMode === "biomask";
  const visibleClinicalBone = (bone: HunterRigBoneId, pass: HunterMountedLayerVisibility) =>
    hunterMountedBoneVisible(bone, pass) && !playerMissingLimbForBoneV1(prostheticsVisualV1, bone);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<HunterPreviewViewport | null>(null);
  const [failedAccessoryCuts, setFailedAccessoryCuts] = useState<Readonly<Record<string, true>>>({});
  const [failedProstheticAssets, setFailedProstheticAssets] = useState<Readonly<Record<string, true>>>({});
  const [prostheticLoadAttempt, setProstheticLoadAttempt] = useState(0);
  useEffect(() => {
    if (framing !== "contain" || !viewportRef.current) return;
    const element = viewportRef.current;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      setViewport(current => current?.width === width && current.height === height ? current : { width, height });
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [framing]);
  // Collected from the same layer calls that create the JSX, never a second
  // equipment-selection or pose solver. Full rectangles deliberately include
  // transparent margins; alpha thresholds cannot hide a clipped native edge.
  const framingBounds: HunterPreviewBounds[] = [HUNTER_PREVIEW_CANVAS_BOUNDS];
  const includeFrameLayer = (matrix: AffineMatrix, placement = HUNTER_PREVIEW_CANVAS_BOUNDS, opacity = 1) => {
    if (framing === "contain" && opacity > 0) framingBounds.push(transformHunterPreviewBounds(placement, matrix));
  };
  // V148: equipment without a V113 channel can still use piece colours.
  const registeredLayer = (
    path: string, matrix: AffineMatrix, zIndex: number, slot: string, filter?: string,
    opacity?: number, placement?: HunterLayerPlacement, clipPath?: string, equipmentId?: WeaponSkinEquipmentIdV5,
  ): React.ReactNode => {
    const accessory = hunterNativeAccessoryForSource(appearance.bodyMorphId, path);
    const cut = accessory && !failedAccessoryCuts[accessory.src] ? accessory : null;
    if (cut) {
      path = cut.src;
      matrix = hunterNativeAccessoryTransform(cut, matrix);
      placement = cut.placement;
      clipPath = undefined;
    }
    includeFrameLayer(matrix, placement, opacity);
    const base = registeredLayerBase(path, matrix, zIndex, slot, filter, opacity, placement, clipPath,
      cut ? () => setFailedAccessoryCuts(current => current[cut.src] ? current : { ...current, [cut.src]: true }) : undefined);
    const piece: HunterPieceIdV146 | null = slot.startsWith("caster-") && !slot.includes("laser") ? "caster"
      : slot === "blade-housing" || slot === "blade-housing-left" || slot === "wristblades" ? "wristblades"
      : slot.startsWith("weapon-") ? "weapons"
      : slot.startsWith("gear-") ? "gear"
      : slot.startsWith("trophy-") && !trophyCarried ? "trophies" : null;
    const weaponColorOwner = equipmentId ?? (piece === "wristblades" ? "wristblades"
      : slot === "weapon-combistick" ? "combistick"
      : slot === "weapon-smart-disc" ? "smart-disc"
      : slot === "weapon-yautja-bow" || slot === "weapon-arrow" ? "yautja-bow"
      : slot === "gear-netgun" ? "netgun" : undefined);
    const colors = piece === "caster" ? casterZoneColorsV188(appearance, slot)
      : piece ? weaponSkinZoneColorsV5(appearance, weaponColorOwner, pieceZoneColorsV148(appearance, piece)) : null;
    if (!piece) return base;
    return <PieceZoneLayerV148 src={path} key={slot} colors={colors} placement={placement}
      piece={piece ?? undefined} base={base} baseFilter={filter} slot={slot}
      materialPalette={{ channel: "armor", chromatics: appearance.chromaticsV113 }}
      style={{ zIndex, opacity, clipPath: placement ? undefined : clipPath, transformOrigin: "0 0", transform: cssMatrix(matrix) }} />;
  };
  const resolvedAimAngle =
    aimAngle ??
    (facing > 0
      ? aiming
        ? -0.24
        : 0
      : aiming
        ? Math.PI + 0.24
        : Math.PI);
  const rightTentacle = weaponIds.includes("whip") ? producedArsenalVisualFor(appearance, "whip") : null;
  const mountedRightTentacle = !!clanLeaderShoulderSelectedV265(appearance, rightTentacle)
    || rightTentacle?.id === CLAN_LEADER_TENTACLE_V264.visualId && rightTentacle.registration.wristSide === "right";
  const carriedWeaponId = mountedCarry ? mountedRightTentacle ? "whip" : undefined : weaponIds.find(hunterWeaponIsCarried);
  const showsWristCannon = weaponIds.includes("wrist-cannon");
  const wristCannonReady = (showsWristCannon||weaponIds.includes('wrist-gauntlet')) && !carriedWeaponId && aiming && pose !== "climb" && pose !== "extract";
  const carriedState = pose === "climb" || pose === "extract"
    ? carriedWeaponId === "whip" ? "coiled" : "folded" : "default";
  const producedHand = carriedWeaponId ? producedArsenalVisualFor(appearance, carriedWeaponId, carriedState) : null;
  const offhandRegistration = producedHand ? producedArsenalOffhandRegistrationV280(producedHand, BIND_FRAME) : null;
  const tentacleRecovery = useHunterImageRecoveryV258(clanLeaderTentacleSourcesV266(producedHand), { preload: true });
  const producedCaster = producedArsenalVisualFor(appearance, "plasma-caster");
  const pairMode = casterPairModeV2(appearance, weaponIds);
  const casterSide = pairMode ? "left" : casterMountSideV1(appearance.assembliesV188);
  const requestedCasterDeployment = Number.isFinite(casterDeployment)
    ? Math.max(0, Math.min(1, casterDeployment!)) : producedArsenalCarryDeployment(pose);
  const showsWristblades = weaponIds.includes("wristblades");
  const requestedBlades = showsWristblades ? producedArsenalVisualsFor(appearance, "wristblades") : [];
  const producedWristCannon = producedArsenalVisualFor(appearance, "wrist-cannon");
  const producedGauntlet = showGauntlet && weaponIds.includes("wrist-gauntlet") ? producedArsenalVisualFor(appearance, "wrist-gauntlet", gauntletOpen ? "deployed" : "default") : null;
  const producedShield = weaponIds.includes("wrist-shield") ? producedArsenalVisualFor(appearance, "wrist-shield", aiming ? "default" : "folded") : null;
  const producedArm = weaponIds.includes("articulated-arm")
    && !(weaponIds.includes("plasma-caster") && producedArsenalCasterIncludesMount(producedCaster))
    ? producedArsenalVisualFor(appearance, "articulated-arm") : null;
  const producedDrone = weaponIds.includes("recon-drone") ? producedArsenalVisualFor(appearance, "recon-drone") : null;
  const [failedModularAssets,setFailedModularAssets]=useState<Readonly<Record<string,true>>>({});
  const officialEquipmentContext = { gauntletVariantId, gauntletOpen,
    showGauntlet: showGauntlet && !inspectingBiomask && !playerMissingLimbForBoneV1(prostheticsVisualV1, "armFrontLower"),
    showArmor: showArmor && !inspectingBiomask,
    blockGauntlet: hunterWristComputerBlockedV258(appearance, weaponIds) };
  const officialEquipmentSources = [...hunterOfficialEquipmentAssetsV258(appearance, officialEquipmentContext),
    ...hunterKneeGuardAssetsV259(appearance, { showArmor: officialEquipmentContext.showArmor })];
  const localEquipmentRecovery = useHunterImageRecoveryV258(optionalImageRecoveryV259 ? [] : officialEquipmentSources,
    { preload: !optionalImageRecoveryV259 });
  const equipmentRecovery = optionalImageRecoveryV259?.equipment ?? localEquipmentRecovery;
  const equipmentFailed = equipmentRecovery.status === "error";
  const lasershotVisual = !inspectingBiomask && !playerMissingLimbForBoneV1(prostheticsVisualV1, "handBack")
    ? requestedBlades.find(visual => hunterLasershotVisualV258(visual)) : undefined;
  const lasershotSources = hunterLasershotAssetsV258(lasershotVisual);
  const localLasershotRecovery = useHunterImageRecoveryV258(optionalImageRecoveryV259 ? [] : lasershotSources,
    { preload: !optionalImageRecoveryV259 });
  const lasershotRecovery = optionalImageRecoveryV259?.lasershot ?? localLasershotRecovery;
  const lasershotFailed = lasershotRecovery.status === "error";
  const replacesBackHand = !!lasershotVisual && lasershotRecovery.status === "ready" && !lasershotFailed;
  const producedBlades = requestedBlades.filter(visual => !hunterLasershotVisualV258(visual) || replacesBackHand);
  const frontBlades = producedBlades.filter(visual => producedArsenalWristbladeBone(visual) === "armFrontLower");
  const backBlades = producedBlades.filter(visual => producedArsenalWristbladeBone(visual) === "armBackLower");
  const frontBladeHousing = frontBlades.some(visual => producedArsenalWristbladeReplacesGauntlet(visual, bladesExtended ? 1 : 0));
  const backBladeHousing = backBlades.some(visual => producedArsenalWristbladeReplacesGauntlet(visual, bladesExtended ? 1 : 0));
  const producedLayer = (visual: ProducedArsenalVisual, matrix: AffineMatrix,
    z: number, slot: string, opacity = 1,
    casterUnit?: ReturnType<typeof resolveCasterPairGeometryV2>[number]): React.ReactNode => {
    if (!showGauntlet && visual.registration.anchor === "wrist-gauntlet"
      && !clanLeaderShoulderSelectedV265(appearance, visual)) return null;
    if (hunterLasershotVisualV258(visual)) {
      if (!replacesBackHand) return null;
      const registration = hunterLasershotRegistrationV258(visual, frame);
      if (!registration) return null;
      matrix = multiplyAffine(boneMatrix("handBack"), registration);
      opacity = 1;
    }
    const fit = producedArsenalRigPlacement(visual);
    const kit = modularWeaponKit(visual.id);
    const piece = producedArsenalColorPiece(visual);
    const articulatedCaster = visual.id === producedCaster?.id && weaponIds.includes("plasma-caster")
      && frame.casterDeployment !== undefined;
    const meleeProfile = weaponMeleeState?.profile;
    const attacksThisModel = visual.id === producedHand?.id && meleeProfile?.weaponId === carriedWeaponId &&
      (!meleeProfile?.modelId || meleeProfile.modelId === kit?.modelId);
    const tentacleAssembly = visual.id === CLAN_LEADER_TENTACLE_V264.visualId;
    const handAssembly = hunterLasershotVisualV258(visual);
    const tentacleReady = !tentacleAssembly
      || clanLeaderTentacleImagesReadyV266(visual, tentacleRecovery.imageFor);
    if (kit && tentacleReady && !(articulatedCaster && frame.casterModular === false)
      && (handAssembly || !kit.parts.some(part => failedModularAssets[part.src]))) return <span key={slot} data-modular-visual={visual.src} data-modular-model={kit.modelId}
      style={{ position: "absolute", inset: 0, zIndex: Math.round(z), pointerEvents: "none" }}>
      {solveModularWeapon(kit, { deployment: visual.registration.anchor==='wrist-blades'&&kit.includesHousing ? bladesExtended ? 1 : 0 :
        visual.registration.anchor==='wrist-gauntlet'?gauntletOpen?1:0:
        visual.registration.anchor==='wrist-shield'?aiming?1:0:visual.registration.anchor==='shoulder-cannon'
          ? frame.casterDeployment ?? requestedCasterDeployment : producedArsenalCarryDeployment(frame.pose), recoil,
        ...(casterUnit ? casterUnit.assembly.pose : articulatedCaster
          ? producedArsenalCasterAssemblyV1(visual, boneMatrix("casterCannon"),
            boneMatrix(producedArsenalCasterShoulderBone(visual, casterSide)), boneMatrix("torso"), casterSide,
            { deployment: frame.casterDeployment, recoil }).pose : {}),
        ...modularWeaponMeleePose(attacksThisModel && frame.pose !== "climb" && frame.pose !== "extract"
          ? weaponMeleeState : null) }).map(({part,matrix:partMatrix})=>{
        const modelMatrix = casterUnit ? casterUnit.assembly.matrix : articulatedCaster
          ? producedArsenalCasterAssemblyV1(visual, boneMatrix("casterCannon"),
            boneMatrix(producedArsenalCasterShoulderBone(visual, casterSide)), boneMatrix("torso"), casterSide,
            { deployment: frame.casterDeployment, recoil }).matrix : matrix;
        const transform = multiplyAffine(modelMatrix, multiplyAffine(fit.sourceToRig, partMatrix));
        const placement = {x:0,y:0,width:part.sourceRect.width,height:part.sourceRect.height};
        const partSlot = `${slot}-${part.id}`;
        // CSS accepts integer depths. Keep the whole weapon at its body/hand
        // depth and the source pieces ordered inside that stacking context.
        // Canvas still sorts its numeric events; all source matrices are shared.
        const partZ = Math.round(part.z);
        includeFrameLayer(transform, placement, opacity);
        const base = registeredLayerBase(part.src, transform, partZ, partSlot,
          undefined, opacity, placement, undefined, () => handAssembly ? lasershotRecovery.invalidate(part.src)
            : tentacleAssembly ? tentacleRecovery.invalidate(part.src)
            : setFailedModularAssets(old => ({ ...old, [part.src]: true })));
        return piece ? <HunterEquipmentColorLayer key={partSlot} src={part.src} colors={producedArsenalZoneColors(appearance, visual, part)}
          chromatics={appearance.chromaticsV113} piece={piece} slot={partSlot} base={base} placement={placement}
          style={{ zIndex: partZ, opacity, transformOrigin: "0 0", transform: cssMatrix(transform) }} /> : base;
      })}
    </span>;
    const registered = multiplyAffine(matrix, fit.registration);
    includeFrameLayer(registered, fit.placement, opacity);
    const base = registeredLayerBase(visual.src, registered, z,
      slot, undefined, opacity, fit.placement, undefined, undefined, undefined, visual.sourceRect);
    return piece ? <HunterEquipmentColorLayer key={slot} src={visual.src} colors={producedArsenalZoneColors(appearance, visual)}
      chromatics={appearance.chromaticsV113} piece={piece} slot={slot} base={base} placement={fit.placement} sourceRect={visual.sourceRect}
      style={{ zIndex: z, opacity, transformOrigin: "0 0", transform: cssMatrix(registered) }} /> : base;
  };
  let frame = rigFrame ?? solveHunterRig({
    pose,
    jointRotations,
    phase,
    facing,
    speed,
    verticalVelocity,
    extractionProgress,
    aimAngle: aiming ? resolvedAimAngle : undefined,
    handAimAngle:
      aiming && !!carriedWeaponId && hunterWeaponUsesHandAim(carriedWeaponId)
        ? resolvedAimAngle
        : undefined,
    wristAimAngle: wristCannonReady ? resolvedAimAngle : undefined,
    recoil,
    casterDeployment: producedArsenalCasterIncludesMount(producedCaster) ? 1 : requestedCasterDeployment,
    casterMountSide: casterSide,
  });
  if (!rigFrame || casterDeployment !== undefined)
    frame = withHunterRigCasterPresentationV2(frame, requestedCasterDeployment, recoil);
  const boneMatrix = (boneId: HunterRigBoneId) =>
    relativeBoneMatrix(frame, BIND_FRAME, boneId);
  const [failedUserAssets, setFailedUserAssets] = useState<Readonly<Record<string, true>>>({});
  const [userAssetRetryAttempt, setUserAssetRetryAttempt] = useState(0);
  const selectedUserVariant = userHunterVariantById(normalizeUserHunterVariant(appearance.userVariant)?.variantId);
  const replacesBackpack = feralBackpackSelectedV253(appearance);
  const gripHands = !inspectingBiomask && (mountedGripHands || gripHandBones?.length)
    ? mountedGripHandSelections(appearance).filter(hand => mountedGripHands || gripHandBones?.includes(hand.bone)) : [];
  const bodyProfile = !inspectingBiomask && mountedBodyProfileAmount > 0 && rigFrame ? mountedBodyProfileFor(appearance) : null;
  const renderedCasterEntry = weaponIds.includes("plasma-caster") && producedCaster
    ? selectedProducedArsenal(appearance, "plasma-caster") : null;

  const provisionalFrame = retargetUserHunterRigFrame(appearance, frame);
  const provisionalEquipment = readyOfficialEquipmentLayersV258([
    ...hunterOfficialEquipmentLayersV258(appearance, provisionalFrame, officialEquipmentContext),
    ...hunterKneeGuardLayersV259(appearance, provisionalFrame, { showArmor: officialEquipmentContext.showArmor }),
  ].filter(layer => !playerMissingLimbForBoneV1(prostheticsVisualV1, layer.ownerBone)),
    source => equipmentRecovery.imageFor(source.src));
  const replacedUserSlots = new Set(provisionalEquipment.flatMap(layer => layer.replacesUserSlots));
  const userSourceLayers = mountedBodyProfileLayers(userHunterVariantLayers(appearance, frame, maskWorn,
    renderedCasterEntry ? [renderedCasterEntry.id] : [], reducedGore), frame, bodyProfile, mountedBodyProfileAmount);
  const userLayers = userSourceLayers
    .filter(layer => !playerProstheticReplacesSurfaceV1(prostheticsVisualV1, layer.part.slot, layer.part.bone))
    .filter(layer => {
      if (inspectingBiomask) return biomaskInspectionAllowsUserSlotV1(layer.part.slot);
      if (layer.part.slot === "gauntlet-front" || layer.part.slot === "gauntlet-back") return showGauntlet;
      return showArmor || userHunterColorDescriptor(appearance, layer.part).channel !== "armor";
    })
    .filter(layer => !replacesBackpack || layer.part.slot !== "backpack")
    .filter(layer => !replacedUserSlots.has(layer.part.slot))
    .filter(layer => !replacesBackHand || layer.part.slot !== "hand-back" && layer.part.slot !== "glove-back")
    .filter(layer => !gripHands.some(hand => hand.hidesAnatomy && hand.bone === layer.part.bone && layer.part.slot.startsWith("hand-")))
    .filter(layer => !(frontBladeHousing && layer.part.slot === "gauntlet-front")
      && !(backBladeHousing && layer.part.slot === "gauntlet-back"))
    .map(layer => {
      const grip = gripHands.find(hand => hand.asset.sourcePartId === layer.part.id)?.asset;
      if (grip) return { ...layer, part: { ...layer.part, src: grip.src, placement: grip.placement } };
      return !inspectingBiomask && userMaskFrame && layer.part.slot === "mask" && layer.part.id === userMaskFrame.partId
        ? { ...layer, part: { ...layer.part, src: userMaskFrame.src, placement: userMaskFrame.placement } } : layer;
    });
  const userVariantFailed = userLayers.some(layer => failedUserAssets[layer.part.src]);
  // Source dimensions differ from their rig placement; recovery checks the
  // selected image data and leaves the clinical identity decision below intact.
  const userImageRecovery = useHunterImageRecoveryV258(userLayers.map(layer => ({ src: layer.part.src })));
  // Inspection and reconstruction preserve the selected anatomy even when
  // one of its pieces is unavailable; ordinary previews retain their fallback.
  const userVariantActive = !!selectedUserVariant && (inspectingBiomask || !userVariantFailed || !!prostheticsVisualV1);
  const userLayerGroups = new Map<string, typeof userLayers>();
  for (const layer of userLayers.filter(layer => visibleClinicalBone(layer.part.bone, layerVisibility))) {
    const group = userLayerGroups.get(layer.part.id);
    if (group) group.push(layer);
    else userLayerGroups.set(layer.part.id, [layer]);
  }
  if (userVariantActive) frame = retargetUserHunterRigFrame(appearance, frame);
  const prostheticLayers = playerProstheticLimbLayersV1(prostheticsVisualV1, frame)
    .filter(layer => !replacesBackHand || layer.bone !== "handBack");
  const shoulderTentacle = clanLeaderShoulderMountV265(appearance, producedHand, frame);
  const officialEquipment = readyOfficialEquipmentLayersV258([
    ...hunterOfficialEquipmentLayersV258(appearance, frame, { ...officialEquipmentContext, modularBody: userVariantActive }),
    ...hunterKneeGuardLayersV259(appearance, frame, { showArmor: officialEquipmentContext.showArmor, modularBody: userVariantActive }),
  ].filter(layer => !playerMissingLimbForBoneV1(prostheticsVisualV1, layer.ownerBone)),
    source => equipmentRecovery.imageFor(source.src));
  const replacedNativeSlots = new Set(officialEquipment.flatMap(layer => layer.replacesNativeSlots));
  const visibleOfficialEquipment = officialEquipment.filter(layer => visibleClinicalBone(layer.ownerBone, layerVisibility));
  for (const layer of visibleOfficialEquipment) includeFrameLayer(layer.matrix, layer.sourceVisibleBounds);
  const backpack = inspectingBiomask ? null : feralBackpackV253(appearance, frame);
  const scabbard = inspectingBiomask ? null : goldenAngelScabbardV252(appearance, weaponIds, frame,
    { activeWeaponId: carriedWeaponId, handsOccupied: mountedCarry });
  const stowedWeapons = !inspectingBiomask && mountedCarry ? mountedHunterCarryLayers(appearance,
    scabbard ? weaponIds.filter(id => id !== "sword") : weaponIds, frame) : [];
  if (visibleClinicalBone("torso", layerVisibility)) {
    if (backpack) includeFrameLayer(backpack.matrix, backpack.sourceVisibleBounds);
    for (const layer of scabbard?.layers ?? []) includeFrameLayer(layer.matrix, layer.sourceVisibleBounds);
  }

  const previewBodyBuildAxesV186 = userVariantActive ? null : hunterBuildPreviewAxesV186(appearance, previewBodyBuildV186);
  const worldMorphology = worldMorphologyV246 ? hunterWorldMorphologyV1(appearance) : null;
  const bodyAxes = worldMorphology ? { x: worldMorphology.widthScale, y: worldMorphology.heightScale } : previewBodyBuildAxesV186;
  const showsCaster = weaponIds.includes("plasma-caster");
  const showsTrophy =
    trophyCarried || (!userVariantActive && appearance.trophyAdornmentId === "skull-spine");
  const handBoneMatrix = boneMatrix("handFront");
  const handWeaponMatrix =
    !!carriedWeaponId && hunterWeaponUsesHandAim(carriedWeaponId) && aiming
      ? multiplyAffine(
          handBoneMatrix,
          producedHand
            ? producedArsenalAimRegistration(handBoneMatrix, resolvedAimAngle, producedHand.registration.rigPivot)
            : rotationAround(
            HAND_WEAPON_PIVOT.x,
            HAND_WEAPON_PIVOT.y,
            facing > 0
              ? resolvedAimAngle
              : Math.PI - resolvedAimAngle,
          ),
        )
      : handBoneMatrix;
  const arrowMatrix = producedHand && carriedWeaponId === "yautja-bow"
    ? multiplyAffine(handWeaponMatrix, producedArsenalNockedArrowRegistration(producedHand))
    : handWeaponMatrix;
  const crossboltSourceMatrix = visibleClinicalBone("handFront", layerVisibility) && producedHand && crossboltLoaded && recoil <= 0 && carriedState === "default"
    ? phgCrossboltLoadedMatrixV282(producedHand) : null;
  const crossboltMatrix = crossboltSourceMatrix ? multiplyAffine(handWeaponMatrix, crossboltSourceMatrix) : null;
  if (crossboltMatrix) includeFrameLayer(crossboltMatrix,
    { x: 0, y: 0, width: PHG_CROSSBOLT_V282.width, height: PHG_CROSSBOLT_V282.height });
  const uprightCarryMatrix: AffineMatrix = {
    a: facing,
    b: 0,
    c: 0,
    d: 1,
    e:
      frame.anchors.trophyCarry.x -
      facing * BIND_FRAME.anchors.trophyCarry.x +
      (pose === "extract" ? 18 * facing : 0),
    f:
      frame.anchors.trophyCarry.y -
      BIND_FRAME.anchors.trophyCarry.y,
  };
  const trophyMatrix = (partId: keyof typeof TROPHY_LAYOUT) => {
    const layout = TROPHY_LAYOUT[partId];
    const slot = trophyCarried ? layout.carry : layout.belt;
    return multiplyAffine(
      trophyCarried ? uprightCarryMatrix : boneMatrix("pelvis"),
      multiplyAffine(
        translation(slot.x, slot.y),
        scaleAround(layout.pivot.x, layout.pivot.y, slot.scale),
      ),
    );
  };
  const chestPlate = hunterArmorPlate(appearance, "chest");
  // V145: tight contact shadow; the former 3 px drop made every plate float in front of the body.
  const armorFilter = `${HUNTER_ARMOR_FILTERS_V114[appearance.armorTintId]} drop-shadow(0 1px 1px rgb(0 0 0 / .6))`;
  const selectedGauntlet = gauntletByIdV132(gauntletVariantId ?? "jungle-hunter") ?? gauntletByIdV132("jungle-hunter");
  const rigGauntletId = selectedGauntlet?.id ?? "jungle-hunter";
  const { piecesV146, lightsV146 } = appearance;
  const gauntletSprites = useMemo(() => {
    const livery = gauntletRigColorsV139({ piecesV146, lightsV146 });
    return {
      base: gauntletRigSpriteV139(rigGauntletId, "base", livery),
      lid: gauntletRigSpriteV139(rigGauntletId, "lid", livery),
    };
  }, [rigGauntletId, piecesV146, lightsV146]);
  const netOpacity =
    appearance.armorStyleId === "feral"
      ? 0.28
      : appearance.bodyMorphId === "super"
        ? 0.58
        : 0.9;
  const resolvedLabel =
    label ??
    (inspectingBiomask ? `Inspection du biomask sur l’anatomie sélectionnée${selectedUserVariant ? ` : ${selectedUserVariant.name}. Les éléments déjà peints dans les pièces restent visibles.` : "."}`
      : userVariantActive ? `${selectedUserVariant?.name} — personnage modulaire d’après votre référence.` : `${buildAccessibleLabel({
      appearance,
      armorId,
      weaponIds,
      maskWorn,
      showArmor,
      showGauntlet,
      gauntletOpen,
      bladesExtended,
      aiming,
      trophyCarried,
    })}${showGauntlet ? ` Gauntlet de type ${selectedGauntlet?.name ?? "Jungle Hunter"} ; modèle visuel expérimental.` : ""}`);

  const armorSlots: Array<{
    id: string;
    bone: HunterRigBoneId;
    z: number;
    shade?: boolean;
    /**
     * V145 wrap: the plate is drawn once at `z` (behind the limb) and again at
     * `wrapZ`, masked to this limb's silhouette, so it reads as going around
     * the limb instead of being pasted in front of the character.
     */
    wrap?: { part: HunterBodyPartId; wrapZ: number };
  }> = [
    // Body z: torso 34, head 36, thigh-front 38, shin-front 40, foot-front 42,
    // upper-arm-front 44, lower-arm-front 46, hand-front 48 (nets +1).
    { id: chestPlate, bone: "torso", z: 35 },
    { id: hunterArmorPlate(appearance, "shoulder"), bone: "armFrontUpper", z: 35,
      wrap: { part: "upper-arm-front", wrapZ: 45 } },
  ];
  if (armorId !== "scout") {
    armorSlots.push(
      { id: "thigh", bone: "legFrontUpper", z: 37,
        wrap: { part: "thigh-front", wrapZ: 39 } },
      { id: "thigh-lower", bone: "legFrontLower", z: 39,
        wrap: { part: "shin-front", wrapZ: 41 } },
      { id: "shin", bone: "legFrontLower", z: 39,
        wrap: { part: "shin-front", wrapZ: 41 } },
      { id: "knee", bone: "legFrontLower", z: 41 },
      // Far-side greave on the back shin (shin-back z 22).
      { id: "thigh-lower", bone: "legBackLower", z: 21, shade: true,
        wrap: { part: "shin-back", wrapZ: 23 } },
      { id: "shin", bone: "legBackLower", z: 21, shade: true,
        wrap: { part: "shin-back", wrapZ: 23 } },
      // The front forearm carries the bracer under the wrist computer.
      { id: "bracer", bone: "armFrontLower", z: 47 },
    );
  }
  // Belt and loincloth hang over the front thigh.
  armorSlots.push({ id: "belt", bone: "pelvis", z: 39 });

  // V145: wrist computer on the FRONT forearm (blades take the back one).
  // The shell is fitted and turned onto that forearm, so the lid below still
  // pivots on HUNTER_GAUNTLET_HINGE in source coordinates.
  const gauntletMatrix = multiplyAffine(
    boneMatrix("armFrontLower"),
    gauntletFrontArmMatrixV145(appearance.bodyMorphId, true),
  );
  const lidBase = gauntletMatrix;
  const lidMatrix = multiplyAffine(
    lidBase,
    rotationAround(
      HUNTER_GAUNTLET_HINGE.x,
      HUNTER_GAUNTLET_HINGE.y,
      gauntletOpen ? -1.12 : 0,
    ),
  );
  // V145: housing and blades on the BACK forearm (background arm), top of
  // the wrist outward; the blades slide along their own axis past the hand.
  const bladeHousingMatrix = multiplyAffine(
    boneMatrix("armBackLower"),
    hunterWristbladeRegistrationMatrix(userVariantActive ? "classic" : appearance.bodyMorphId),
  );
  const bladeMatrix = multiplyAffine(
    bladeHousingMatrix,
    translation(bladesExtended ? 0 : -46, 0),
  );
  const wristCannonMatrix = producedWristCannon ? multiplyAffine(
    boneMatrix("armFrontLower"),
    producedArsenalWristCannonRegistration(producedWristCannon, boneMatrix("armFrontLower"),
      userVariantActive ? "classic" : appearance.bodyMorphId, wristCannonReady ? resolvedAimAngle : undefined),
  ) : null;
  const casterKit = producedCaster ? modularWeaponKit(producedCaster.id) : null;
  const casterPartsReady = !!casterKit && frame.casterModular !== false
    && !casterKit.parts.some(part => failedModularAssets[part.src]);
  const pairPulse = (id: "primary" | "secondary") => casterPairPreviewV2?.[id]
    ?? { charge: casterCharge, recoil };
  const pairUnits = resolveCasterPairGeometryV2(casterPartsReady ? frame : { ...frame, casterModular: false },
    appearance, weaponIds, {
      primary: { deployment: frame.casterDeployment ?? requestedCasterDeployment,
        recoil: pairPulse("primary").recoil, aimAngle: resolvedAimAngle, facing, active: aiming },
      secondary: { deployment: frame.casterDeployment ?? requestedCasterDeployment,
        recoil: pairPulse("secondary").recoil, aimAngle: resolvedAimAngle, facing, active: aiming },
    }).filter((unit): unit is CasterPairGeometryV2 & { muzzle: { x: number; y: number } } => unit.muzzle !== null);
  const casterAssembly = producedCaster ? casterPartsReady
    ? producedArsenalCasterAssemblyV1(producedCaster,
      boneMatrix("casterCannon"), boneMatrix(producedArsenalCasterShoulderBone(producedCaster, casterSide)),
      boneMatrix("torso"), casterSide, { deployment: frame.casterDeployment ?? requestedCasterDeployment, recoil })
    : { matrix: multiplyAffine(boneMatrix("casterCannon"), producedArsenalCasterRegistration(producedCaster,
        boneMatrix("casterCannon"), boneMatrix(producedArsenalCasterShoulderBone(producedCaster, casterSide)), casterSide)),
      pose: undefined } : null;
  const muzzle = producedCaster && casterAssembly
    ? producedArsenalMuzzlePoint(producedCaster, casterAssembly.matrix, casterAssembly.pose) ?? frame.anchors.muzzle
    : frame.anchors.muzzle;
  const charge = Number.isFinite(casterCharge) ? Math.max(0, Math.min(1, casterCharge)) : 0;
  const plasmaColor = casterEnergyColorV1(appearance, "#80dfff");
  // An emitter hidden behind the head cannot paint a false glow on the mask.
  const casterEffectDepth = producedArsenalCasterDrawsBehindBody(producedCaster) ? 25 : 61;
  const casterEmissions = pairUnits.length ? pairUnits.map(unit => ({
    id: unit.id, muzzle: unit.muzzle, depth: unit.drawsBehindBody ? 25 : CASTER_PAIR_FRONT_DEPTH_V2,
    charge: Math.max(0, Math.min(1, pairPulse(unit.id).charge)), recoil: pairPulse(unit.id).recoil,
  })) : [{ id: "primary", muzzle, depth: casterEffectDepth, charge, recoil }];
  const reticleDistance = aiming ? 126 : 92;
  const reticle = {
    x: muzzle.x + Math.cos(resolvedAimAngle) * reticleDistance,
    y: muzzle.y + Math.sin(resolvedAimAngle) * reticleDistance,
  };
  const laserColor = hunterLaserHex(appearance);
  const wornMask = maskWorn ? appearance.biomaskId : null;
  const faceCovered = maskWorn && hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId, wornMask) !== hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId);
  const maskPlacement = hunterMaskRigPlacement(appearance.biomaskId ?? "jungle", appearance.bodyMorphId, appearance.headStyleId);
  const maskFit = hunterMaskFitV1(appearance);
  const maskMatrix = hunterMaskMatrixV1(appearance, boneMatrix("head"));
  const maskDepthOffset = maskFit.settings.depthOffset;
  // A moved shell and its overlays share one stacking context. Keep the
  // original DOM/layer order when no depth adjustment was requested.
  const maskLayerDepth = (original: number) => maskDepthOffset === 0 ? original : original - 70;
  const maskStack = (children: React.ReactNode) => maskDepthOffset === 0 ? children
    : <span data-biomask-depth-v1 style={{ ...fullCanvasImage, zIndex: 70 + maskDepthOffset }}>{children}</span>;
  const ports = !inspectingBiomask && !userVariantActive && maskWorn && appearance.biomaskId ? hunterLaserEmitter(frame, appearance.biomaskId, appearance.bodyMorphId, appearance.headStyleId, appearance.biomaskFitsV1) : null;
  const laserRays = ports && aiming && showsCaster ? hunterLaserRays(ports, reticle) : null;
  if (framing === "contain") {
    if (!userVariantActive && maskWorn && appearance.biomaskId) includeFrameLayer(maskMatrix, maskPlacement);
    for (const point of ports ?? []) includeFrameLayer(translation(0, 0), { x: point.x - 3, y: point.y - 3, width: 6, height: 6 });
    // Include the reticle's pulse and glow, as well as the ray endpoint.
    if (!inspectingBiomask && aiming && showsCaster) includeFrameLayer(translation(0, 0), { x: reticle.x - 25, y: reticle.y - 25, width: 50, height: 50 });
  }

  // A fitted limb belongs to the selected anatomy in both ordinary views and
  // bare biomask inspection. Share its source, placement and loading feedback.
  const clinicalArmContents = <>
    {prostheticLayers.filter(layer => visibleClinicalBone(layer.bone, layerVisibility)).map(layer => {
      const z = userVariantActive ? userSourceLayers.find(source => source.part.slot === layer.slot)?.part.z ?? layer.part.z : layer.nativeZ;
      includeFrameLayer(layer.matrix, layer.placement);
      return <span key={`${layer.id}-${prostheticLoadAttempt}`} data-prosthesis-arm={layer.side.endsWith("arm") ? layer.side : undefined}
        data-prosthesis-leg={layer.side.endsWith("leg") ? layer.side : undefined}
        data-prosthesis-source-part={layer.part.id} data-prosthesis-art={layer.side.endsWith("leg") ? PLAYER_PROSTHETIC_LEG_ART_V1.id : PLAYER_PROSTHETIC_ARM_ART_V1.id}
        data-prosthesis-damaged={layer.damaged}>
        {registeredLayerBase(layer.src, layer.matrix, z, layer.id, playerProstheticDamageFilterV1(layer.damaged), undefined, layer.placement, undefined,
          () => setFailedProstheticAssets(current => current[layer.src] ? current : { ...current, [layer.src]: true }),
          () => setFailedProstheticAssets(current => {
            if (!current[layer.src]) return current;
            const next = { ...current }; delete next[layer.src]; return next;
          }))}
      </span>;
    })}
    {prostheticLayers.some(layer => failedProstheticAssets[layer.src]) && (layerVisibility === "all" || layerVisibility === "near") &&
      <span role="status" data-prosthesis-asset-error style={{ position: "absolute", insetInline: 0,
        bottom: 0, zIndex: 111, background: "#16241ee8", color: "#ffe2ac", fontSize: "12px", padding: "6px" }}>
        Une pièce de la reconstruction n’a pas pu être chargée. Le dossier médical est conservé.
        <button type="button" onClick={() => { setFailedProstheticAssets({}); setProstheticLoadAttempt(value => value + 1); }}
          style={{ marginInlineStart: "8px", cursor: "pointer", pointerEvents: "auto" }}>Réessayer les pièces</button>
      </span>}
  </>;

  const resolvedDreadAngles = dreadAngles ?? HUNTER_DREAD_STRANDS_V63.map((_, index) =>
    Math.max(-.13, Math.min(.34, speed / 1100 + verticalVelocity / 8000)) + Math.sin(phase * Math.PI * 2 + index) * .018);
  const contents = inspectingBiomask ? (
    <>
      {userVariantFailed && <span role="status" data-user-variant-error style={{ position: "absolute", insetInline: 0,
        bottom: 0, zIndex: 110, background: "#16241ee8", color: "#ffe2ac", fontSize: "12px", padding: "6px" }}>
        Une pièce sélectionnée n’a pas pu être chargée. Aucune autre anatomie ne la remplace.
        <button type="button" data-user-variant-retry onClick={() => setUserAssetRetryAttempt(attempt => attempt + 1)}
          style={{ marginInlineStart: "8px", cursor: "pointer", pointerEvents: "auto" }}>Réessayer les pièces</button>
      </span>}
      {userVariantActive && [...userLayerGroups].map(([partId, layers]) => {
        const blending = layers.length > 1;
        const images = layers.map(layer => {
          includeFrameLayer(layer.matrix, layer.part.placement, layer.opacity);
          const base = registeredLayerBase(layer.part.src, layer.matrix, layer.part.z,
            `user-variant-${layer.part.slot}`, undefined, blending ? 1 : layer.opacity, layer.part.placement, undefined,
            () => setFailedUserAssets(current => current[layer.part.src] ? current : { ...current, [layer.part.src]: true }),
            () => setFailedUserAssets(current => {
              if (!current[layer.part.src]) return current;
              const next = { ...current };
              delete next[layer.part.src];
              return next;
            }), layer.part.sourceRect);
          return <span key={`${layer.renderKey}:retry-${userAssetRetryAttempt}`} data-mounted-body-layer={layer.renderKey}
            style={blending ? { ...fullCanvasImage, mixBlendMode: "plus-lighter", opacity: layer.opacity } : undefined}>
            {layer.part.slot === "head" ? <HunterFaceLayer src={layer.part.src} part={layer.part} placement={layer.part.placement}
              appearance={appearance} fallback={base} performance={facePerformance} intent={faceIntent} maskWorn={maskWorn}
              style={{ ...fullCanvasImage, zIndex: layer.part.z, transform: cssMatrix(layer.matrix), opacity: blending ? 1 : layer.opacity }} />
              : <UserHunterPaintedSurfaceV251 appearance={appearance} part={layer.part} base={base}
                slot={`user-variant-${layer.part.slot}`}
                style={{ ...fullCanvasImage, zIndex: layer.part.z, transform: cssMatrix(layer.matrix), opacity: blending ? 1 : layer.opacity }} />}
          </span>;
        });
        return blending ? <span key={partId} data-mounted-body-crossfade={partId}
          style={{ ...fullCanvasImage, zIndex: layers[0].part.z, isolation: "isolate" }}>{images}</span> : images;
      })}
      {clinicalArmContents}
      {!userVariantActive && BODY_LAYER_ORDER.map((partId, index) => {
        const boneId = HUNTER_BODY_PART_BONES[partId] as HunterRigBoneId;
        if (!visibleClinicalBone(boneId, layerVisibility) || prostheticLayers.some(layer => layer.nativePart === partId)) return null;
        const matrix = boneMatrix(boneId);
        const path = hunterBodyPartPath(appearance.bodyMorphId, partId, appearance.headStyleId, wornMask);
        const placement = hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId);
        includeFrameLayer(matrix, placement);
        const filter = hunterBodyPartColorV62(appearance.bodyMorphId, partId, HUNTER_SKIN_FILTERS_V114[appearance.skinId]);
        const base = registeredLayerBase(path, matrix, 20 + index * 2, `body-${partId}`, filter,
          undefined, placement, hunterBodyPartClipCssV62(appearance.bodyMorphId, partId));
        const layerStyle = { ...fullCanvasImage, zIndex: 20 + index * 2, transform: cssMatrix(matrix) };
        return partId === "head" && placement && !faceCovered
          ? <HunterFaceLayer key={partId} src={path} placement={placement} appearance={appearance} fallback={base}
              style={layerStyle} baseFilter={filter} performance={facePerformance} intent={faceIntent} maskWorn={faceCovered} />
          : <span key={partId}>
              <ChromaticSurfaceV113 appearance={appearance} channel="skin" piece="skin"
                maskPath={path} placement={placement} style={layerStyle} baseFilter={filter} base={base} />
              <SkinPatternSurfaceV146 appearance={appearance} maskPath={path} placement={placement} style={layerStyle} />
            </span>;
      })}
      {!userVariantActive && hunterMountedBoneVisible("head", layerVisibility) && maskWorn && appearance.biomaskId &&
        registeredLayerBase(hunterMaskRigPath(appearance.biomaskId), maskMatrix, 70 + maskDepthOffset,
          `mask-${appearance.biomaskId}`, undefined, undefined, maskPlacement)}
    </>
  ) : (
    <>
      {visibleClinicalBone("torso", layerVisibility) && <FeralBackpackLayerV253 layer={backpack} />}
      <OfficialEquipmentLayersV258 layers={visibleOfficialEquipment}
        onError={equipmentRecovery.invalidate} />
      {equipmentFailed && (layerVisibility === "all" || layerVisibility === "near") && <span role="status" data-official-equipment-error-v258
        style={{ position: "absolute", insetInline: 0, bottom: 36, zIndex: 111, background: "#16241ee8", color: "#ffe2ac", padding: 6, fontSize: 12 }}>
        Une image d’équipement est indisponible. Les pièces chargées restent visibles.
        <button type="button" disabled={equipmentRecovery.pending} data-official-equipment-retry-v258
          onClick={() => equipmentRecovery.retry()} style={{ marginInlineStart: 8, pointerEvents: "auto" }}>Réessayer l’équipement</button>
      </span>}
      {!!lasershotVisual && lasershotFailed && (layerVisibility === "all" || layerVisibility === "near") &&
        <button type="button" disabled={lasershotRecovery.pending} data-lasershot-retry-v258 style={{ position: "absolute", bottom: 72, zIndex: 111, pointerEvents: "auto" }}
          onClick={() => lasershotRecovery.retry()}>Réessayer la griffe Lasershot</button>}
      {visibleClinicalBone("torso", layerVisibility) && <GoldenAngelScabbardLayersV252 assembly={scabbard} />}
      <style>
        {`
          @keyframes hunter-rig-v3-reticle {
            0%, 100% { opacity: .48; scale: .88; }
            50% { opacity: 1; scale: 1.1; }
          }
          @media (prefers-reduced-motion: reduce) {
            [data-rig-dread-inner],
            [data-hunter-rig-reticle] { animation: none !important; }
          }
        `}
      </style>

      {userVariantFailed && (layerVisibility === "all" || layerVisibility === "near") && <span role="status" data-user-variant-error style={{ position: "absolute", insetInline: 0,
        bottom: 0, zIndex: 110, background: "#16241ee8", color: "#ffe2ac", fontSize: "12px", padding: "6px" }}>
        {userImageRecovery.status === "loading" ? "Rechargement des pièces…" : prostheticsVisualV1 ? "Une pièce du corps n’a pas pu être chargée. Identité conservée ; rendu incomplet."
          : "Une pièce n’a pas pu être chargée. Apparence habituelle affichée ; sélection conservée."}
        <button type="button" data-user-variant-retry disabled={userImageRecovery.status === "loading"}
          data-user-variant-retry-status={userImageRecovery.status}
          onClick={() => userImageRecovery.retry(() => setFailedUserAssets(current => {
          const next = { ...current };
          for (const layer of userLayers) delete next[layer.part.src];
          return next;
        }))} style={{ marginInlineStart: "8px", cursor: "pointer", pointerEvents: "auto" }}>Réessayer les pièces</button>
      </span>}
      {userVariantActive && [...userLayerGroups].map(([partId, layers]) => {
        const blending = layers.length > 1;
        const images = layers.map(layer => {
          includeFrameLayer(layer.matrix, layer.part.placement, layer.opacity);
          const base = registeredLayerBase(layer.part.src, layer.matrix, layer.part.z,
            `user-variant-${layer.part.slot}`, undefined, blending ? 1 : layer.opacity, layer.part.placement, undefined,
            () => setFailedUserAssets(current => current[layer.part.src] ? current : { ...current, [layer.part.src]: true }),
            () => setFailedUserAssets(current => {
              if (!current[layer.part.src]) return current;
              const next = { ...current };
              delete next[layer.part.src];
              return next;
            }), layer.part.sourceRect);
          return <span key={layer.renderKey} data-mounted-body-layer={layer.renderKey}
            style={blending ? { ...fullCanvasImage, mixBlendMode: "plus-lighter", opacity: layer.opacity } : undefined}>
            {layer.part.slot === "head" ? <HunterFaceLayer src={layer.part.src} part={layer.part} placement={layer.part.placement}
              appearance={appearance} fallback={base} performance={facePerformance} intent={faceIntent} maskWorn={maskWorn}
              style={{ ...fullCanvasImage, zIndex: layer.part.z, transform: cssMatrix(layer.matrix), opacity: blending ? 1 : layer.opacity }} />
              : <UserHunterPaintedSurfaceV251 appearance={appearance} part={layer.part} base={base}
              slot={`user-variant-${layer.part.slot}`}
              style={{ ...fullCanvasImage, zIndex: layer.part.z, transform: cssMatrix(layer.matrix), opacity: blending ? 1 : layer.opacity }} />}
          </span>;
        });
        // Add premultiplied samples only within this part. Source-over between
        // two half-opacity views would make opaque overlap 25% transparent.
        // Isolation keeps the neighboring armor, limbs and mount out of the sum.
        return blending ? <span key={partId} data-mounted-body-crossfade={partId}
          style={{ ...fullCanvasImage, zIndex: layers[0].part.z, isolation: "isolate" }}>{images}</span> : images;
      })}

      {clinicalArmContents}

      {visibleClinicalBone("head", layerVisibility) && <HunterDreadAdornmentV264
        appearance={appearance} frame={frame} angles={resolvedDreadAngles} />}
      {!userVariantActive && visibleClinicalBone("head", layerVisibility) && solveHunterDreadsV63(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId,
        resolvedDreadAngles
      ).map((strand, index) => {
        includeFrameLayer(strand.matrix);
        return (
          <span
            aria-hidden="true"
            data-rig-slot={`dread-${index}`}
            data-dread-collisions={strand.collisions}
            key={`${appearance.dreadStyleId}-${index}`}
            style={{
              ...fullCanvasImage,
              zIndex: 4 + index,
              transform: cssMatrix(strand.matrix),
            }}
          >
            <ChromaticSurfaceV113 appearance={appearance} channel="dreads" piece="dreads"
              maskPath={hunterDreadPath(appearance.dreadStyleId)} style={fullCanvasImage}
              baseFilter={HUNTER_DREAD_FILTERS_V114[appearance.dreadTintId]}
              base={<img alt="" data-rig-dread-inner="" draggable={false} src={hunterDreadPath(appearance.dreadStyleId)}
                style={{ ...fullCanvasImage, filter: HUNTER_DREAD_FILTERS_V114[appearance.dreadTintId] }} />} />
          </span>
        );
      })}

      {showsTrophy && visibleClinicalBone("pelvis", layerVisibility) && (
        <>
          {registeredLayer(
            HUNTER_TROPHIES_V3.spine,
            trophyMatrix("spine"),
            trophyCarried ? 73 : 12,
            "trophy-spine",
            "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
          )}
          {registeredLayer(
            HUNTER_TROPHIES_V3.skull,
            trophyMatrix("skull"),
            trophyCarried ? 74 : 13,
            "trophy-skull",
            "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
          )}
          {registeredLayer(
            HUNTER_TROPHIES_V3.bindings,
            trophyMatrix("bindings"),
            trophyCarried ? 75 : 14,
            "trophy-bindings",
            "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
          )}
        </>
      )}

      {!userVariantActive && BODY_LAYER_ORDER.flatMap((partId, index) => {
        if (replacesBackHand && partId === "hand-back") return [];
        const boneId = HUNTER_BODY_PART_BONES[partId] as HunterRigBoneId;
        if (!visibleClinicalBone(boneId, layerVisibility)) return [];
        if (prostheticLayers.some(layer => layer.nativePart === partId)) return [];
        const matrix = boneMatrix(boneId);
        const z = 20 + index * 2;
        const grip = (mountedGripHands || gripHandBones?.some(bone => bone === boneId))
          && nativeMountedGripHand(appearance.bodyMorphId, partId);
        const path = grip ? grip.src : hunterBodyPartPath(appearance.bodyMorphId, partId, appearance.headStyleId, wornMask);
        const placement = grip ? grip.placement : hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId);
        includeFrameLayer(matrix, placement);
        const clipPath = grip ? undefined : hunterBodyPartClipCssV62(appearance.bodyMorphId, partId);
        const skinFilter = hunterBodyPartColorV62(appearance.bodyMorphId, partId, HUNTER_SKIN_FILTERS_V114[appearance.skinId]);
        const layerStyle = { ...fullCanvasImage, zIndex: z, transform: cssMatrix(matrix), clipPath };
        if (partId === "head" && placement && !faceCovered) return [
          <HunterFaceLayer key="native-facial-surface" src={path} placement={placement} appearance={appearance}
            style={layerStyle} baseFilter={skinFilter} performance={facePerformance} intent={faceIntent} maskWorn={faceCovered}/>
        ];
        return [
          <ChromaticSurfaceV113 key={`chromatic-skin-${partId}`} appearance={appearance} channel="skin" piece="skin"
            maskPath={path} placement={placement} style={layerStyle}
            zoneStyle={placement ? { ...layerStyle, clipPath: undefined } : layerStyle}
            slot={`body-${partId}`} baseFilter={skinFilter}
            base={registeredLayerBase(path, matrix, z, `body-${partId}`, skinFilter, undefined, placement, clipPath)} />,
          <SkinPatternSurfaceV146 key={`skin-pattern-${partId}`} appearance={appearance}
            maskPath={path} placement={placement}
            style={{ ...fullCanvasImage, zIndex: z, transform: cssMatrix(matrix), clipPath }} />,
          ...(partId === "head" || partId === "torso" ? [
            <DecalSurfaceV133 key={`decal-${partId}`} appearance={appearance}
              zone={partId === "head" ? "face" : "body"}
              maskPath={hunterBodyPartPath(appearance.bodyMorphId, partId, appearance.headStyleId, wornMask)}
              placement={hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId)}
              style={{ ...fullCanvasImage, zIndex: z + 1, transform: cssMatrix(matrix),
                clipPath: hunterBodyPartClipCssV62(appearance.bodyMorphId, partId) }} />,
          ] : []),
          ...(!grip && hunterBodyPartHasNet(appearance.bodyMorphId, partId)
            ? [
                <ChromaticSurfaceV113 key={`chromatic-outfit-${partId}`} appearance={appearance} channel="outfit" piece="fishnet"
                  maskPath={hunterNetPartPath(appearance.bodyMorphId, partId)}
                  style={{ ...layerStyle, zIndex: z + 1 }} zoneStyle={{ ...layerStyle, zIndex: z + 1, opacity: netOpacity }}
                  slot={`net-${partId}`} baseFilter={skinFilter}
                  base={registeredLayerBase(hunterNetPartPath(appearance.bodyMorphId, partId), matrix, z + 1, `net-${partId}`,
                    skinFilter, netOpacity, undefined, clipPath)} />,
              ]
            : []),
        ];
      })}

      {showArmor && showNativeArmor && !userVariantActive && armorSlots.filter(slot => visibleClinicalBone(slot.bone, layerVisibility)
        && !(slot.id === chestPlate && replacedNativeSlots.has("chest")) && !(slot.id === "knee" && replacedNativeSlots.has("knee"))).map((slot) => {
        // These compact cuts come from this body's equipped master. Clipping
        // and fitting are already baked; only the current bone moves them.
        const { src: path, placement } = hunterNativeArmorAsset(appearance.bodyMorphId, slot.id, slot.shade ? "back" : "front");
        const matrix = boneMatrix(slot.bone);
        includeFrameLayer(matrix, placement);
        const filter = slot.shade ? `${armorFilter} brightness(.72)` : armorFilter;
        const limb = slot.wrap && hunterBodyPartPath(appearance.bodyMorphId, slot.wrap.part, appearance.headStyleId);
        const prostheticWrap = slot.wrap ? prostheticLayers.find(layer => layer.nativePart === slot.wrap!.part) : undefined;
        const wrapMatrix = prostheticWrap?.matrix ?? matrix;
        const wrapInner = prostheticWrap ? invertAffine(playerProstheticLimbLocalMatrixV1(prostheticWrap, frame)) : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        const maskPlacement = prostheticWrap?.placement;
        const rigSlot = `armor-${slot.id}${slot.shade ? "-far" : ""}`;
        const basePiece = pieceForArmorSlotV146(slot.id);
        const piece = slot.shade ? hunterFarGreaveColorPieceV178(appearance) : basePiece;
        const wear = basePiece ? heavyWearV146?.[basePiece] ?? 0 : 0;
        return <span key={`${slot.id}-${slot.bone}`} data-native-armor-source={path}>
          <ChromaticSurfaceV113 appearance={appearance} channel="armor" piece={piece} maskPath={path} placement={placement} materialInRigFrame
            style={{ ...fullCanvasImage, zIndex: slot.z, transform: cssMatrix(matrix) }}
            slot={rigSlot} baseFilter={filter}
            base={registeredLayerBase(path, matrix, slot.z, rigSlot, filter, undefined, placement)} />
          {piece && wear > 0 && <HunterArmorWearLayerV172 src={path} piece={basePiece ?? piece ?? "shin"} level={wear}
            placement={placement}
            style={{ ...fullCanvasImage, zIndex: slot.z, transform: cssMatrix(matrix) }} />}
          {slot.wrap && limb && <span aria-hidden="true" data-rig-armor-wrap={slot.id}
            data-prosthesis-wrap={prostheticWrap?.side}
            style={{ ...fullCanvasImage, zIndex: slot.wrap.wrapZ, transform: cssMatrix(wrapMatrix),
              maskImage: `url("${prostheticWrap?.src ?? limb}")`, WebkitMaskImage: `url("${prostheticWrap?.src ?? limb}")`,
              maskSize: maskPlacement ? `${maskPlacement.width / 256 * 100}% ${maskPlacement.height / 384 * 100}%` : "100% 100%",
              WebkitMaskSize: maskPlacement ? `${maskPlacement.width / 256 * 100}% ${maskPlacement.height / 384 * 100}%` : "100% 100%",
              maskPosition: maskPlacement ? `${maskPlacement.x / (256 - maskPlacement.width) * 100}% ${maskPlacement.y / (384 - maskPlacement.height) * 100}%` : "0 0",
              WebkitMaskPosition: maskPlacement ? `${maskPlacement.x / (256 - maskPlacement.width) * 100}% ${maskPlacement.y / (384 - maskPlacement.height) * 100}%` : "0 0",
              maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}>
            <ChromaticSurfaceV113 appearance={appearance} channel="armor" piece={piece} maskPath={path} placement={placement} materialInRigFrame
              style={{ ...fullCanvasImage, transform: cssMatrix(wrapInner) }} baseFilter={filter}
              base={registeredLayerBase(path, wrapInner, 0, `${rigSlot}-wrap`, filter, undefined, placement)} />
            {piece && wear > 0 && <HunterArmorWearLayerV172 src={path} piece={basePiece ?? piece ?? "shin"} level={wear}
              placement={placement} style={{ ...fullCanvasImage, transform: cssMatrix(wrapInner) }} />}
          </span>}
          {slot.id === chestPlate && <DecalSurfaceV133 appearance={appearance} zone="armor"
            maskPath={path} placement={placement}
            style={{ ...fullCanvasImage, zIndex: slot.z + 1, transform: cssMatrix(matrix) }} />}
        </span>;
      })}

      {/* V145 side dreadlocks: in front of the near shoulder, under a worn biomask. */}
      {!userVariantActive && visibleClinicalBone("head", layerVisibility) && solveHunterSideDreadsV145(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId,
        resolvedDreadAngles
      ).map((strand, index) => {
        includeFrameLayer(strand.matrix);
        return (
        <span aria-hidden="true" data-rig-slot={`dread-side-${index}`} key={`side-${appearance.dreadStyleId}-${index}`}
          style={{ ...fullCanvasImage, zIndex: 66, transform: cssMatrix(strand.matrix) }}>
          <ChromaticSurfaceV113 appearance={appearance} channel="dreads" piece="dreads"
            maskPath={hunterDreadPath(appearance.dreadStyleId)} style={fullCanvasImage}
            baseFilter={HUNTER_DREAD_FILTERS_V114[appearance.dreadTintId]}
            base={<img alt="" draggable={false} src={hunterDreadPath(appearance.dreadStyleId)}
              style={{ ...fullCanvasImage, filter: HUNTER_DREAD_FILTERS_V114[appearance.dreadTintId] }} />} />
        </span>
        );
      })}

      {visibleClinicalBone("pelvis", layerVisibility) && gearIds.slice(0, 2).map((gearId, gearIndex) => {
        const visual = producedArsenalVisualFor(appearance, gearId);
        const matrix = multiplyAffine(boneMatrix("pelvis"),
          translation(GEAR_SLOT_OFFSETS[gearIndex].x, GEAR_SLOT_OFFSETS[gearIndex].y));
        return <span key={gearId}>{visual
          ? producedLayer(visual, matrix, 53 + gearIndex, `produced-gear-${gearId}`)
          : registeredLayer(HUNTER_GEAR_V3[gearId], matrix, 53 + gearIndex, `gear-${gearId}`,
              "drop-shadow(0 2px 2px rgb(0 0 0 / .85))")}</span>;
      })}

      {!userVariantActive && visibleClinicalBone("head", layerVisibility) && maskWorn && appearance.biomaskId && maskStack(<>
        <ChromaticSurfaceV113
          appearance={{ chromaticsV113: maskChromaticsForAppearanceV131(appearance), piecesV146: appearance.piecesV146 }}
          channel="biomask" piece="biomask" maskPath={hunterMaskRigPath(appearance.biomaskId)}
          placement={maskPlacement}
          style={{ ...fullCanvasImage, zIndex: maskLayerDepth(71), transform: cssMatrix(maskMatrix) }}
          zoneStyle={{ ...fullCanvasImage, zIndex: maskLayerDepth(70), transform: cssMatrix(maskMatrix) }}
          slot={`mask-${appearance.biomaskId}`} baseFilter="drop-shadow(0 2px 2px rgb(0 0 0 / .9))"
          base={registeredLayerBase(hunterMaskRigPath(appearance.biomaskId), maskMatrix, maskLayerDepth(70), `mask-${appearance.biomaskId}`,
            "drop-shadow(0 2px 2px rgb(0 0 0 / .9))", undefined, maskPlacement)} />
        <HunterMaskEyeOverlay appearance={appearance} placement={maskPlacement} aiming={aiming}
          style={{ ...fullCanvasImage, zIndex: maskLayerDepth(73), transform: cssMatrix(maskMatrix) }} />
        {!!heavyWearV146?.biomask && <HunterArmorWearLayerV172 src={hunterMaskRigPath(appearance.biomaskId)}
          piece="biomask" level={heavyWearV146.biomask} placement={maskPlacement}
          style={{ ...fullCanvasImage, zIndex: maskLayerDepth(70), transform: cssMatrix(maskMatrix) }} />}
        <span data-rig-biomask-pigment-v131 data-biomask-fit-key={maskFit.key} aria-hidden="true"
          style={{ ...fullCanvasImage, zIndex: maskLayerDepth(71), transform: cssMatrix(maskMatrix) }}>
          <DecalSurfaceV133 appearance={appearance} zone="biomask"
            maskPath={hunterMaskRigPath(appearance.biomaskId)}
            placement={maskPlacement} style={fullCanvasImage} />
          <HunterMarksOverlayV146 appearance={appearance} layer="biomask"
            anchor={maskPlacement} />
        </span>
      </>)}
      {/* V146 skin marks (duel scars) follow the head; they show under the mask. */}
      {!userVariantActive && (appearance.headStyleId === "legacy-clan" || faceCovered) && visibleClinicalBone("head", layerVisibility) && <span data-rig-skin-marks-v146 aria-hidden="true"
        style={{ ...fullCanvasImage, zIndex: 37, transform: cssMatrix(boneMatrix("head")) }}>
        <HunterMarksOverlayV146 appearance={appearance} layer="skin"
          anchor={maskPlacement} />
      </span>}

      {showsCaster && visibleClinicalBone("casterCannon", layerVisibility) && (producedCaster ? <>
        {!producedArm && !producedArsenalCasterIncludesMount(producedCaster) && <>
          {registeredLayer(HUNTER_EQUIPMENT_V3.plasma.mount, boneMatrix("casterShoulderMount"), 56, "caster-mount")}
          {registeredLayer(HUNTER_EQUIPMENT_V3.plasma.upperArm, boneMatrix("casterUpperArm"), 57, "caster-upper-arm")}
          {registeredLayer(HUNTER_EQUIPMENT_V3.plasma.lowerArm, boneMatrix("casterLowerArm"), 58, "caster-lower-arm")}
          {registeredLayer(HUNTER_EQUIPMENT_V3.plasma.yoke, boneMatrix("casterYoke"), 59, "caster-yoke")}
        </>}
        {pairUnits.length ? pairUnits.map(unit => <span key={unit.id} data-caster-unit-v2={unit.id} data-caster-side-v2={unit.side}>
          {producedLayer(producedCaster, unit.assembly.matrix, unit.drawsBehindBody ? 24 : CASTER_PAIR_FRONT_DEPTH_V2,
            `produced-caster-${unit.id}`, 1, unit)}
        </span>) : producedLayer(producedCaster, multiplyAffine(boneMatrix("casterCannon"),
          producedArsenalCasterRegistration(producedCaster, boneMatrix("casterCannon"), boneMatrix(producedArsenalCasterShoulderBone(producedCaster, casterSide)), casterSide)),
          producedArsenalCasterDrawsBehindBody(producedCaster) ? 24 : 60, "produced-caster")}
      </> : (
        <>
          {!producedArm && registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.mount,
            boneMatrix("casterShoulderMount"),
            56,
            "caster-mount",
          )}
          {!producedArm && registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.upperArm,
            boneMatrix("casterUpperArm"),
            57,
            "caster-upper-arm",
          )}
          {!producedArm && registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.lowerArm,
            boneMatrix("casterLowerArm"),
            58,
            "caster-lower-arm",
          )}
          {!producedArm && registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.yoke,
            boneMatrix("casterYoke"),
            59,
            "caster-yoke",
          )}
          {registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.cannon,
            boneMatrix("casterCannon"),
            60,
            "caster-cannon",
          )}
          {registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.barrel,
            boneMatrix("casterBarrel"),
            61,
            "caster-barrel",
          )}
          {registeredLayer(
            HUNTER_EQUIPMENT_V3.plasma.muzzle,
            boneMatrix("casterMuzzle"),
            62,
            "caster-muzzle",
          )}
        </>
      ))}

      {producedArm && visibleClinicalBone("casterShoulderMount", layerVisibility) &&
        producedLayer(producedArm, boneMatrix("casterShoulderMount"), 24, "produced-articulated-arm")}
      {showGauntlet && showNativeArmor && !replacedNativeSlots.has("gauntlet-base") && !producedGauntlet && !producedShield && !frontBladeHousing && !userVariantActive && visibleClinicalBone("armFrontLower", layerVisibility) && registeredLayer(
        gauntletSprites.base,
        gauntletMatrix,
        47,
        "gauntlet-base",
      )}
      {showGauntlet && showNativeArmor && !replacedNativeSlots.has("gauntlet-base") && !producedGauntlet && !producedShield && !frontBladeHousing && !userVariantActive && visibleClinicalBone("armFrontLower", layerVisibility) && registeredLayer(
        gauntletSprites.lid,
        lidMatrix,
        47,
        "gauntlet-lid",
      )}
      {showsWristCannon && visibleClinicalBone("armFrontLower", layerVisibility) && producedWristCannon && wristCannonMatrix &&
        producedLayer(producedWristCannon, wristCannonMatrix, 48, "produced-wrist-cannon")}
      {producedGauntlet && visibleClinicalBone("armFrontLower", layerVisibility) &&
        producedLayer(producedGauntlet, producedGauntlet.muzzle?multiplyAffine(boneMatrix('armFrontLower'),
          producedArsenalWristCannonRegistration(producedGauntlet,boneMatrix('armFrontLower'),
            userVariantActive?'classic':appearance.bodyMorphId,aiming?resolvedAimAngle:undefined)):boneMatrix("armFrontLower"), 48, "produced-wrist-gauntlet")}
      {producedShield && visibleClinicalBone("armFrontLower", layerVisibility) &&
        producedLayer(producedShield, boneMatrix("armFrontLower"), 49, "produced-wrist-shield")}
      {producedDrone && visibleClinicalBone("torso", layerVisibility) &&
        producedLayer(producedDrone, multiplyAffine(boneMatrix("torso"), translation(85, -105)), 65, "produced-recon-drone")}

      {showsWristblades && (!producedBlades.length || backBlades.length > 0) && !backBladeHousing && visibleClinicalBone("armBackLower", layerVisibility) && (!userVariantActive || !userLayers.some(layer => layer.part.slot === "gauntlet-back")) &&
        registeredLayer(
          HUNTER_EQUIPMENT_V3.wristblades.housing,
          bladeHousingMatrix,
          31,
          "blade-housing",
        )}
      {showsWristblades && visibleClinicalBone("armBackLower", layerVisibility) && producedBlades.length === 0 &&
        registeredLayer(
          HUNTER_EQUIPMENT_V3.wristblades.blades,
          bladeMatrix,
          31,
          "wristblades",
          undefined,
          bladesExtended ? 1 : 0,
        )}
      {frontBlades.length > 0 && !frontBladeHousing && visibleClinicalBone("armFrontLower", layerVisibility)
        && (!userVariantActive || !userLayers.some(layer => layer.part.slot === "gauntlet-front")) && registeredLayer(
          HUNTER_EQUIPMENT_V3.wristblades.housing,
          multiplyAffine(boneMatrix("armFrontLower"), producedArsenalWristbladeRegistration(frontBlades[0],
            userVariantActive ? "classic" : appearance.bodyMorphId)), 48, "blade-housing-left")}
      {producedBlades.filter(visual => visibleClinicalBone(producedArsenalWristbladeBone(visual), layerVisibility)).map(visual =>
        producedLayer(visual, multiplyAffine(boneMatrix(producedArsenalWristbladeBone(visual)),
          producedArsenalWristbladeRegistration(visual, userVariantActive ? "classic" : appearance.bodyMorphId, bladesExtended ? 1 : 0)),
          producedArsenalWristbladeBone(visual) === "armFrontLower" ? 48 : 31,
          `produced-wristblades-${visual.id}`, modularWeaponKit(visual.id)?.includesHousing ? 1 : bladesExtended ? 1 : 0))}

      {(layerVisibility === "near" || layerVisibility === "all") && stowedWeapons.map(layer => {
        const slot = `weapon-mounted-carry-${layer.equipmentId}`;
        // The near pass sits over the mount. Its own depth puts a back weapon
        // behind the torso, or a belt weapon over the pelvis, without duplication.
        const z = layer.position === "back" ? 17 : 43;
        const carriedVisual = layer.produced ? selectedProducedArsenal(appearance, layer.equipmentId)?.visuals
          .find(visual => visual.id === layer.assetId && visual.src === layer.src) : null;
        const carriedPiece = carriedVisual ? producedArsenalColorPiece(carriedVisual) : null;
        const base = layer.produced
          ? registeredLayerBase(layer.src, layer.matrix, z, slot, undefined, undefined, layer.placement,
            undefined, undefined, undefined, layer.sourceRect)
          : registeredLayer(layer.src, layer.matrix, z, slot, undefined, undefined, layer.placement, undefined, layer.equipmentId);
        // Stowing retains the exact selected visual and carry matrix. Its
        // source-sized color owner is the same one used when held in a hand.
        const image = carriedVisual && carriedPiece ? <HunterEquipmentColorLayer src={layer.src}
          colors={producedArsenalZoneColors(appearance, carriedVisual)} chromatics={appearance.chromaticsV113}
          piece={carriedPiece} slot={slot} base={base} placement={layer.placement} sourceRect={layer.sourceRect}
          style={{ zIndex: z, transformOrigin: "0 0", transform: cssMatrix(layer.matrix) }} /> : base;
        includeFrameLayer(layer.matrix, layer.placement);
        return <span key={layer.equipmentId} style={{ display: "contents" }} data-mounted-carry={layer.position}
          data-equipment-id={layer.equipmentId} data-asset-id={layer.assetId} data-carry-state={layer.state}
          data-carry-owner={layer.ownerBone} data-carry-matrix={JSON.stringify(layer.matrix)}
          data-carry-source-bounds={JSON.stringify(layer.sourceBounds)}>
          {image}
        </span>;
      })}

      {visibleClinicalBone("handBack", layerVisibility) && producedHand && offhandRegistration &&
        producedLayer(producedHand, multiplyAffine(boneMatrix("handBack"), offhandRegistration), 24, `produced-weapon-${carriedWeaponId}-back`)}
      {producedHand && visibleClinicalBone(shoulderTentacle?.ownerBone ?? (producedHand.registration.anchor === "wrist-gauntlet"
        ? producedArsenalWristOwnerV264(producedHand) : "handFront"), layerVisibility) && !(carriedWeaponId === "sword" && scabbard?.suppressHandWeapon) && producedLayer(producedHand,
        shoulderTentacle ? multiplyAffine(boneMatrix(shoulderTentacle.renderBone), shoulderTentacle.registration) :
        producedHand.registration.anchor==='shoulder-cannon'?multiplyAffine(boneMatrix('casterCannon'),
          producedArsenalCasterRegistration(producedHand,boneMatrix('casterCannon'),boneMatrix(producedArsenalCasterShoulderBone(producedHand, casterSide)), casterSide)):
        producedHand.registration.anchor==='wrist-gauntlet'?boneMatrix(producedArsenalWristOwnerV264(producedHand)):handWeaponMatrix,
        shoulderTentacle?.z ?? (producedHand.registration.anchor==='shoulder-cannon'?24:
          producedHand.registration.anchor==='wrist-gauntlet' && producedArsenalWristOwnerV264(producedHand)==='armBackLower'?24:49),
        `produced-weapon-${carriedWeaponId}`)}
      {visibleClinicalBone("handFront", layerVisibility) && crossboltMatrix &&
        registeredLayerBase(PHG_CROSSBOLT_V282.src, crossboltMatrix, 49.1, "crossbolt-loaded-v282", undefined, 1,
          { x: 0, y: 0, width: PHG_CROSSBOLT_V282.width, height: PHG_CROSSBOLT_V282.height })}
      {visibleClinicalBone("handFront", layerVisibility) && !producedHand && carriedWeaponId === "combistick" &&
        registeredLayer(
          HUNTER_WEAPONS_V3.combistick,
          handWeaponMatrix,
          49,
          "weapon-combistick",
          "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
        )}
      {visibleClinicalBone("handFront", layerVisibility) && !producedHand && carriedWeaponId === "smart-disc" &&
        registeredLayer(
          HUNTER_WEAPONS_V3.smartDisc,
          handWeaponMatrix,
          49,
          "weapon-smart-disc",
          "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
        )}
      {visibleClinicalBone("handFront", layerVisibility) && carriedWeaponId === "yautja-bow" && (
        <>
          {!producedHand && registeredLayer(
            HUNTER_WEAPONS_V3.yautjaBow,
            handWeaponMatrix,
            49,
            "weapon-yautja-bow",
            "drop-shadow(0 3px 3px rgb(0 0 0 / .9))",
          )}
          {aiming && !modularWeaponKit(producedHand?.id)?.parts.some(p=>p.role==='projectile') &&
            registeredLayer(
              HUNTER_WEAPONS_V3.arrow,
              arrowMatrix,
              49,
              "weapon-arrow",
            )}
        </>
      )}

      {visibleClinicalBone("head", layerVisibility) && ports && <svg aria-hidden="true" viewBox="0 0 256 384"
        style={{ ...fullCanvasImage, zIndex: 80, overflow: "visible", pointerEvents: "none" }}>
        <g data-hunter-laser-emitter="" data-hunter-laser-hex={laserColor}
          fill={laserColor} opacity={laserRays ? 1 : 0.65}
          style={{ filter: `drop-shadow(0 0 2px ${laserColor})` }}>
          {ports.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={1.1} />)}
        </g>
        {laserRays && <g data-rig-slot="laser-beam" data-hunter-laser-hex={laserColor} fill={laserColor}>
          {laserRays.map(({ origin, point }, index) => <g key={index}>
            <line data-hunter-laser-beam="" x1={origin.x} y1={origin.y} x2={point.x} y2={point.y}
              stroke={laserColor} strokeWidth={0.85} opacity={0.52} />
            <circle cx={point.x} cy={point.y} r={1.5} />
          </g>)}
        </g>}
      </svg>}

      {showsCaster && visibleClinicalBone("casterCannon", layerVisibility) && casterEmissions.map(emission => <span key={emission.id}>
        {emission.charge > 0 && <span
        aria-hidden="true" data-caster-charge-v1 data-caster-emitter-v2={emission.id} data-caster-energy-color={plasmaColor} style={{
          position: "absolute", zIndex: emission.depth, left: cssPercentage(emission.muzzle.x, HUNTER_RIG_CANVAS.width),
          top: cssPercentage(emission.muzzle.y, HUNTER_RIG_CANVAS.height), translate: "-50% -50%",
          width: `${3 + emission.charge * 4}%`, aspectRatio: "1", borderRadius: "50%", opacity: .4 + emission.charge * .6,
          background: `radial-gradient(circle, #fff 0%, ${plasmaColor} 35%, transparent 72%)`,
          boxShadow: `0 0 ${4 + emission.charge * 9}px ${plasmaColor}`,
        }} />}
      {emission.charge > 0 && emission.recoil > 0 && <span aria-hidden="true" data-caster-shot-v1 data-caster-emitter-v2={emission.id} style={{
        position: "absolute", zIndex: emission.depth,
        left: cssPercentage(emission.muzzle.x + Math.cos(resolvedAimAngle) * (1 - emission.recoil) * 100, HUNTER_RIG_CANVAS.width),
        top: cssPercentage(emission.muzzle.y + Math.sin(resolvedAimAngle) * (1 - emission.recoil) * 100, HUNTER_RIG_CANVAS.height),
        width: "7%", height: "1.8%", borderRadius: "50%", translate: "-50% -50%",
        rotate: `${resolvedAimAngle}rad`, background: plasmaColor, boxShadow: `0 0 7px ${plasmaColor}`,
      }} />}
      </span>)}

      {visibleClinicalBone("casterCannon", layerVisibility) && maskWorn && aiming && showsCaster && (
        <span
          aria-hidden="true"
          data-hunter-rig-reticle=""
          data-hunter-laser-hex={laserColor}
          style={{
            position: "absolute",
            zIndex: 81,
            left: cssPercentage(reticle.x, HUNTER_RIG_CANVAS.width),
            top: cssPercentage(reticle.y, HUNTER_RIG_CANVAS.height),
            width: "8%",
            aspectRatio: "1",
            border: `2px solid ${laserColor}`,
            borderRadius: "50%",
            boxShadow: `0 0 0 1px rgb(0 0 0 / .75), 0 0 9px ${laserColor}aa`,
            translate: "-50% -50%",
            animation: "hunter-rig-v3-reticle 1.25s ease-in-out infinite",
          }}
        />
      )}

      {debugBones &&
        Object.entries(frame.bones).map(([boneId, matrix]) => (
          <span
            aria-hidden="true"
            data-rig-debug-bone={boneId}
            key={boneId}
            style={{
              position: "absolute",
              zIndex: 100,
              left: cssPercentage(matrix.e, HUNTER_RIG_CANVAS.width),
              top: cssPercentage(matrix.f, HUNTER_RIG_CANVAS.height),
              width: 5,
              height: 5,
              border: "1px solid #fff",
              borderRadius: "50%",
              background: "#ff3b34",
              translate: "-50% -50%",
              boxShadow: "0 0 4px #000",
            }}
          />
        ))}
    </>
  );
  const bodyStudy = bodyAxes
    ? scaleAroundAxes(128, 384 * .95, bodyAxes.x, bodyAxes.y) : translation(0, 0);
  const contentBounds = framing === "contain"
    ? transformHunterPreviewBounds(unionHunterPreviewBounds(framingBounds), bodyStudy) : null;
  const camera = contentBounds ? containHunterPreview(contentBounds, viewport) : null;
  const cameraWithStudy = camera ? multiplyAffine(camera, bodyStudy) : null;

  return (
    <div
      ref={framing === "contain" ? viewportRef : undefined}
      className={className}
      role={userVariantFailed || prostheticLayers.some(layer => failedProstheticAssets[layer.src]) ? "group" : "img"}
      aria-label={previewBodyBuildAxesV186
        ? `${resolvedLabel} Étude de corpulence ${previewBodyBuildAxesV186.label}, proportions approximatives du sprite déjà présent, non certifiées 1:1.`
        : resolvedLabel}
      data-hunter-rig=""
      data-inspection-mode={inspectionMode}
      data-rig-version="3"
      data-rig-layer-pass={layerVisibility}
      data-rig-pose-source={rigFrame ? `external-${rigFrameSource}` : "native"}
      data-user-variant={userVariantActive ? selectedUserVariant?.id : undefined}
      data-user-variant-status={selectedUserVariant ? userVariantFailed
        ? inspectingBiomask ? "asset-error-selected-anatomy" : prostheticsVisualV1 ? "asset-error-incomplete" : "asset-error-legacy-fallback" : "modular" : undefined}
      data-prosthesis-owner={prostheticsVisualV1?.ownerCreatedAt}
      data-prosthesis-revision={prostheticsVisualV1?.revision}
      data-prosthesis-missing-arms={prostheticsVisualV1?.missingArms.join(",")}
      data-prosthesis-missing-legs={prostheticsVisualV1?.missingLegs?.join(",")}
      data-prosthesis-visual-status={prostheticsVisualV1?.arms.length || prostheticsVisualV1?.legs?.length ? PLAYER_PROSTHETIC_ARM_ART_V1.status : undefined}
      data-rig-framing={framing}
      data-rig-frame-ready={framing === "contain" ? camera ? "true" : "false" : undefined}
      data-rig-content-bounds={contentBounds ? JSON.stringify(contentBounds) : undefined}
      data-preset={appearance.presetId}
      data-body-morph={appearance.bodyMorphId}
      data-profile-facing={facing === 1 ? "right" : "left"}
      data-body-build-v186={appearance.bodyBuildIdV180 ?? "balanced"}
      data-body-build-preview={previewBodyBuildAxesV186 ? HUNTER_BUILD_PREVIEW_FIDELITY_V186 : "off"}
      data-world-morphology-v246={worldMorphology?.artStatus}
      data-world-stature-v246={worldMorphology?.heightScale}
      data-head-style={appearance.headStyleId ?? "reference"}
      data-armor={armorId}
      data-armor-style={appearance.armorStyleId}
      data-gauntlet-equipped={!inspectingBiomask && showGauntlet ? selectedGauntlet?.id ?? "jungle-hunter" : "none"}
      data-armor-equipped={!inspectingBiomask && showArmor ? armorId : "none"}
      data-gauntlet-visual-validation="individual-v139-rig-blockout-not-film-approved"
      data-gauntlet-rig-registration="back-lower-arm-256x384"
      data-mask={maskWorn ? userVariantActive
        ? userLayers.find(layer => layer.part.slot === "mask")?.part.id ?? "off"
        : appearance.biomaskId ?? "off" : "off"}
      data-aiming={aiming ? "true" : "false"}
      data-pose={pose}
      style={{
        ...rootBaseStyle,
        width: size,
        ...style,
        ...(framing === "contain" ? { height: "100%", maxWidth: "100%", minWidth: 0, minHeight: 0,
          aspectRatio: "auto", padding: 0, overflow: "hidden" } : bodyAxes ? {
          transform: `scale(${bodyAxes.x}, ${bodyAxes.y})`,
          transformOrigin: "50% 95%",
        } : {}),
      }}
    >
      {framing === "contain" ? <div data-hunter-rig-camera="" style={{
        position: "absolute", left: 0, top: 0, width: 256, height: 384, transformOrigin: "0 0",
        visibility: cameraWithStudy ? "visible" : "hidden",
        transform: cameraWithStudy
          ? `matrix(${cameraWithStudy.a}, ${cameraWithStudy.b}, ${cameraWithStudy.c}, ${cameraWithStudy.d}, ${cameraWithStudy.e}, ${cameraWithStudy.f})`
          : undefined,
      }}>{contents}</div> : contents}
    </div>
  );
}

export default HunterRigPreview;
