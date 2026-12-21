/** Presentation plan for the campaign hunter in THE PIT. No combat state or save is changed. */
import type { ArmorId, GearId, HunterAppearance, WeaponId } from "./types";
import { hunterAppearanceHasMask, normalizeUserHunterVariant, userHunterVariantLayers, userHunterBiomaskFitV1, type UserHunterPart } from "./userHunterVariants";
import { HUNTER_BODY_PART_BONES, HUNTER_EQUIPMENT_V3, HUNTER_GEAR_V3, HUNTER_TROPHIES_V3, HUNTER_WEAPONS_V3,
  hunterArmorPlate, hunterBodyPartHasNet, hunterBodyPartPath, hunterBodyPartPlacement, hunterDreadPath,
  hunterMaskRigPath, hunterMaskRigPlacement, hunterMaskFitV1, hunterNetPartPath, hunterWristbladeRegistrationMatrix, type HunterBodyPartId } from "./hunterVisuals";
import { hunterBodyPartClipV62, hunterBodyPartColorV62, type HunterLayerPlacement } from "./hunterHeadArtV62";
import { hunterNativeArmorAsset } from "./hunterNativeOutfits";
import { hunterNativeAccessoryForSource, type HunterNativeAccessoryAsset } from "./hunterNativeAccessories";
import { HUNTER_ARMOR_FILTERS_V114, HUNTER_DREAD_FILTERS_V114, HUNTER_SKIN_FILTERS_V114 } from "./hunterPaletteFiltersV114";
import { HUNTER_DREAD_SIDE_STRANDS_V145, HUNTER_DREAD_STRANDS_V63 } from "./hunterDreadsV63";
import { hunterDreadRearArrangementV264, hunterDreadSideArrangementV264, hunterDreadTextureV264 } from "./hunterDreadStylesV264";
import { hunterDreadAdornmentLayersV264 } from "./hunterDreadAdornmentsV264";
import { hunterFarGreaveColorPieceV178, pieceForArmorSlotV146, type HunterPieceIdV146 } from "./hunterPiecesV146";
import { producedArsenalCasterDrawsBehindBody, producedArsenalCasterIncludesMount, producedArsenalRigPlacement,
  producedArsenalVisualFor, producedArsenalVisualsFor, selectedProducedArsenal, type ProducedArsenalVisual } from "./producedArsenal";
import { producedArsenalColorPiece } from "./hunterEquipmentColors";
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, gauntletRigSpriteV139 } from "./systems/gauntletRigSpritesV139";
import { hunterWeaponIsCarried } from "./systems/huntSystems";
import { solveHunterRig, type AffineMatrix, type HunterRigBoneId } from "./hunterRig";
import type { ChromaticChannelV113 } from "./hunterChromaticsV113";
import { DECAL_ATLAS_PATH_V133, decalOfPaletteV133, type YautjaDecalZoneV133 } from "./yautjaDecalsV133";
import type { WeaponSkinEquipmentIdV5 } from "./hunterWeaponSkinsV5";

export type PitPersonalAppearanceV147 = Partial<Omit<HunterAppearance, "piecesV146" | "chromaticsV113">> & {
  readonly piecesV146?: unknown; readonly chromaticsV113?: unknown;
};
export interface PitPersonalVisualLoadout {
  readonly armorId: ArmorId;
  readonly weaponIds: readonly WeaponId[];
  readonly gearIds: readonly GearId[];
}
export const PIT_PERSONAL_DEFAULT_LOADOUT: PitPersonalVisualLoadout = {
  armorId: "hunter", weaponIds: ["wristblades", "plasma-caster"], gearIds: [],
};

/** Old callers with pigment-only appearances keep the original Jungle defaults. */
export function pitPersonalAppearance(raw: PitPersonalAppearanceV147): HunterAppearance {
  return { presetId: "jungle-hunter", bodyMorphId: "classic", headStyleId: "reference", skinId: "ochre-mottle",
    biomaskId: "jungle", dreadStyleId: "classic", dreadTintId: "obsidian", armorStyleId: "classic", armorTintId: "bronze",
    trophyAdornmentId: "skull-spine", laserColorId: "crimson", ...raw } as HunterAppearance;
}

export interface PitPersonalArtLayer {
  readonly id: string;
  readonly src: string;
  readonly bone: HunterRigBoneId;
  readonly depth: number;
  readonly placement?: HunterLayerPlacement;
  readonly channel: ChromaticChannelV113;
  readonly piece: HunterPieceIdV146;
  readonly filter?: string;
  readonly opacity?: number;
  readonly clip?: readonly (readonly [number, number, number, number])[];
  readonly fit?: AffineMatrix;
  readonly accessory?: HunterNativeAccessoryAsset;
  readonly part?: UserHunterPart;
  readonly produced?: ProducedArsenalVisual;
  /** Logical inventory owner for native weapon pigments; never inferred from a filename. */
  readonly equipmentId?: WeaponSkinEquipmentIdV5;
  readonly dread?: { readonly side: boolean; readonly index: number };
  readonly dreadAdornment?: string;
  readonly blade?: boolean;
  readonly caster?: boolean;
  readonly wristCannon?: boolean;
  readonly body?: boolean;
  readonly foot?: boolean;
  readonly wrapMask?: string;
  readonly decalZone?: YautjaDecalZoneV133;
}
export interface PitPersonalArtPlan {
  readonly key: string;
  readonly variantId: string | null;
  readonly layers: readonly PitPersonalArtLayer[];
  readonly requiredSources: readonly string[];
  readonly renderedWeaponEntryIds: readonly string[];
}

const BIND = solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
const BODY_ORDER: readonly HunterBodyPartId[] = ["thigh-back", "shin-back", "foot-back", "upper-arm-back", "lower-arm-back", "hand-back",
  "pelvis", "torso", "head", "thigh-front", "shin-front", "foot-front", "upper-arm-front", "lower-arm-front", "hand-front"];
const translate = (x: number, y: number): AffineMatrix => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
const plans = new Map<string, PitPersonalArtPlan>();

/** Ordinary pigments repaint in place. The authored gauntlet SVG also embeds
 * its shell/glyph colors, so that one selected source must reload when edited. */
export function pitPersonalFighterArtKey(raw: PitPersonalAppearanceV147, loadout = PIT_PERSONAL_DEFAULT_LOADOUT): string {
  const a = pitPersonalAppearance(raw), selection = normalizeUserHunterVariant(a.userVariant);
  const maskFit = selection ? userHunterBiomaskFitV1(a) : a.biomaskId ? hunterMaskFitV1(a) : null;
  return JSON.stringify([selection ? [selection.variantId, Object.entries(selection.partOverrides).sort(([a], [b]) => a.localeCompare(b))] : null,
    a.bodyMorphId, a.headStyleId, a.biomaskId, maskFit ? [maskFit.key, maskFit.settings] : null, a.dreadStyleId, a.armorStyleId, a.armorPlateStyles,
    a.trophyAdornmentId, a.dreadAdornmentIdV180, a.producedArsenalSelections, loadout.armorId, loadout.weaponIds, loadout.gearIds,
    // Grading is part of the native source plan; RGB pigments remain runtime inputs.
    a.skinId, a.dreadTintId, a.armorTintId,
    // Far greave ownership changes when the player starts editing that piece.
    hunterFarGreaveColorPieceV178(a),
    selection ? null : gauntletRigColorsV139(a),
    ["face", "body", "armor", "biomask"].some(zone => !!decalOfPaletteV133(zone as YautjaDecalZoneV133, a.chromaticsV113))]);
}

export function getPitPersonalFighterArtPlan(raw: PitPersonalAppearanceV147,
  loadout = PIT_PERSONAL_DEFAULT_LOADOUT): PitPersonalArtPlan {
  const key = pitPersonalFighterArtKey(raw, loadout), hit = plans.get(key);
  if (hit) return hit;
  const a = pitPersonalAppearance(raw), selected = normalizeUserHunterVariant(a.userVariant), masked = hunterAppearanceHasMask(a);
  const producedCaster = loadout.weaponIds.includes("plasma-caster") ? producedArsenalVisualFor(a, "plasma-caster") : null;
  const renderedCasterEntry = producedCaster ? selectedProducedArsenal(a, "plasma-caster") : null;
  const renderedWeaponEntryIds = renderedCasterEntry ? [renderedCasterEntry.id] : [];
  const layers: PitPersonalArtLayer[] = [];
  const equipment = (id: string, src: string, bone: HunterRigBoneId, depth: number, piece: HunterPieceIdV146,
    extra: Partial<PitPersonalArtLayer> = {}, useNativeCut = true) => {
    const accessory = useNativeCut ? hunterNativeAccessoryForSource(selected ? "classic" : a.bodyMorphId, src) ?? undefined : undefined;
    layers.push({ id, src: accessory?.src ?? src, bone, depth, channel: "armor", piece,
      ...extra, accessory, ...(accessory ? { placement: accessory.placement } : {}) });
  };
  const produced = (id: string, visual: ProducedArsenalVisual, bone: HunterRigBoneId, depth: number,
    extra: Partial<PitPersonalArtLayer> = {}) => {
    const fit = producedArsenalRigPlacement(visual);
    layers.push({ id, src: visual.src, bone, depth, channel: "armor", piece: producedArsenalColorPiece(visual) ?? "weapons",
      placement: fit.placement, produced: visual, ...extra });
  };
  if (selected) {
    for (const { part } of userHunterVariantLayers(a, BIND, masked, renderedWeaponEntryIds)) {
      const body = !part.removable;
      layers.push({ id: part.id, src: part.src, bone: part.bone, depth: part.z, placement: part.placement,
        part, channel: "skin", piece: "skin", body, foot: part.slot === "foot-back" || part.slot === "foot-front" });
    }
  } else {
    const morph = a.bodyMorphId, armorFilter = HUNTER_ARMOR_FILTERS_V114[a.armorTintId];
    for (const [index, part] of BODY_ORDER.entries()) {
      const bone = HUNTER_BODY_PART_BONES[part], depth = 20 + index * 2;
      const filter = hunterBodyPartColorV62(morph, part, HUNTER_SKIN_FILTERS_V114[a.skinId]);
      layers.push({ id: "body-" + part, src: hunterBodyPartPath(morph, part, a.headStyleId, masked ? a.biomaskId : null),
        placement: hunterBodyPartPlacement(morph, part, a.headStyleId), bone, depth, channel: "skin", piece: "skin", filter,
        clip: hunterBodyPartClipV62(morph, part), body: true, foot: part.startsWith("foot-"),
        decalZone: part === "head" ? "face" : part === "torso" ? "body" : undefined });
      if (hunterBodyPartHasNet(morph, part)) layers.push({ id: "net-" + part, src: hunterNetPartPath(morph, part), bone, depth: depth + 1,
        channel: "outfit", piece: "fishnet", filter, clip: hunterBodyPartClipV62(morph, part),
        opacity: a.armorStyleId === "feral" ? .28 : morph === "super" ? .58 : .9 });
    }
    const dread = (side: boolean, index: number) => layers.push({ id: `${side ? "dside" : "dread"}-${index}`,
      src: hunterDreadPath(a.dreadStyleId), bone: "head", depth: side ? 66 : 4 + index, channel: "dreads", piece: "dreads",
      filter: HUNTER_DREAD_FILTERS_V114[a.dreadTintId], dread: { side, index } });
    hunterDreadRearArrangementV264(a.dreadStyleId, HUNTER_DREAD_STRANDS_V63).forEach((_, i) => dread(false, i));
    hunterDreadSideArrangementV264(a.dreadStyleId, HUNTER_DREAD_SIDE_STRANDS_V145[hunterDreadTextureV264(a.dreadStyleId)]).forEach((_, i) => dread(true, i));
    const armor = (id: string, bone: HunterRigBoneId, depth: number, back = false, wrap?: { part: HunterBodyPartId; depth: number }) => {
      const asset = hunterNativeArmorAsset(morph, id, back ? "back" : "front");
      const layer: PitPersonalArtLayer = { id: `armor-${id}${back ? "-back" : ""}`, ...asset, bone, depth,
        channel: "armor", piece: back ? hunterFarGreaveColorPieceV178(a) : pieceForArmorSlotV146(id) ?? "chest",
        filter: armorFilter + (back ? " brightness(.72)" : ""), decalZone: id === hunterArmorPlate(a, "chest") ? "armor" : undefined };
      layers.push(layer);
      if (wrap) layers.push({ ...layer, id: layer.id + "-wrap", depth: wrap.depth,
        wrapMask: hunterBodyPartPath(morph, wrap.part, a.headStyleId) });
    };
    armor(hunterArmorPlate(a, "chest"), "torso", 35);
    armor(hunterArmorPlate(a, "shoulder"), "armFrontUpper", 35, false, { part: "upper-arm-front", depth: 45 });
    if (loadout.armorId !== "scout") {
      armor("thigh", "legFrontUpper", 37, false, { part: "thigh-front", depth: 39 });
      armor("thigh-lower", "legFrontLower", 39, false, { part: "shin-front", depth: 41 });
      armor("shin", "legFrontLower", 39, false, { part: "shin-front", depth: 41 });
      armor("knee", "legFrontLower", 41);
      armor("thigh-lower", "legBackLower", 21, true, { part: "shin-back", depth: 23 });
      armor("shin", "legBackLower", 21, true, { part: "shin-back", depth: 23 });
      armor("bracer", "armFrontLower", 47);
    }
    armor("belt", "pelvis", 39);
    for (const part of ["base", "lid"] as const) equipment(`gauntlet-${part}`,
      gauntletRigSpriteV139("jungle-hunter", part, gauntletRigColorsV139(a)), "armFrontLower", 47, "gauntlet",
      { fit: gauntletFrontArmMatrixV145(morph, true) }, false);
    if (masked && a.biomaskId) layers.push({ id: "mask", src: hunterMaskRigPath(a.biomaskId),
      placement: hunterMaskRigPlacement(a.biomaskId, morph, a.headStyleId), bone: "head",
      fit: hunterMaskFitV1(a).matrix, depth: 70 + hunterMaskFitV1(a).settings.depthOffset,
      channel: "biomask", piece: "biomask", decalZone: "biomask" });
    if (a.trophyAdornmentId === "skull-spine") for (const [id, depth, x, y, scale, px, py] of [
      ["spine", 12, -10, -4, .62, 85, 216], ["skull", 13, 28, 2, .58, 99, 210], ["bindings", 14, 68, 2, .5, 85, 210],
    ] as const) equipment(`trophy-${id}`, HUNTER_TROPHIES_V3[id], "pelvis", depth, "trophies",
      { fit: { a: scale, b: 0, c: 0, d: scale, e: x + px * (1 - scale), f: y + py * (1 - scale) } });
  }
  for (const [index, id] of loadout.gearIds.slice(0, 2).entries()) {
    const visual = producedArsenalVisualFor(a, id), extra = { fit: translate(index ? 24 : -24, index ? 7 : 5) };
    if (visual) produced("gear-" + id, visual, "pelvis", 53 + index, extra);
    else equipment("gear-" + id, HUNTER_GEAR_V3[id], "pelvis", 53 + index, "gear",
      { ...extra, ...(id === "netgun" ? { equipmentId: id } : {}) });
  }
  const hand = loadout.weaponIds.find(hunterWeaponIsCarried);
  if (hand) {
    const visual = producedArsenalVisualFor(a, hand);
    if (visual) produced("weapon-" + hand, visual, "handFront", 49);
    else {
      const source = hand === "combistick" ? HUNTER_WEAPONS_V3.combistick : hand === "smart-disc" ? HUNTER_WEAPONS_V3.smartDisc
        : hand === "yautja-bow" ? HUNTER_WEAPONS_V3.yautjaBow : null;
      if (source) equipment("weapon-" + hand, source, "handFront", 49, "weapons", { equipmentId: hand });
    }
  }
  if (loadout.weaponIds.includes("wristblades")) {
    const fit = hunterWristbladeRegistrationMatrix(selected ? "classic" : a.bodyMorphId);
    if (!selected || !layers.some(layer => layer.part?.slot === "gauntlet-back"))
      equipment("blade-housing", HUNTER_EQUIPMENT_V3.wristblades.housing, "armBackLower", 31, "wristblades", { fit, equipmentId: "wristblades" });
    const blades = producedArsenalVisualsFor(a, "wristblades");
    if (blades.length) for (const visual of blades) produced("blades-" + visual.id, visual, "armBackLower", 31, { fit, blade: true });
    else equipment("blades", HUNTER_EQUIPMENT_V3.wristblades.blades, "armBackLower", 31, "wristblades", { fit, blade: true, equipmentId: "wristblades" });
  }
  if (loadout.weaponIds.includes("plasma-caster")) {
    const cannonParts = [["mount", "casterShoulderMount", 56], ["upperArm", "casterUpperArm", 57], ["lowerArm", "casterLowerArm", 58],
      ["yoke", "casterYoke", 59], ["cannon", "casterCannon", 60], ["barrel", "casterBarrel", 61], ["muzzle", "casterMuzzle", 62]] as const;
    for (const [id, bone, depth] of cannonParts) if (!producedCaster || !producedArsenalCasterIncludesMount(producedCaster) && depth < 60)
      equipment("caster-" + id, HUNTER_EQUIPMENT_V3.plasma[id], bone, depth, "caster");
    if (producedCaster) produced("produced-caster", producedCaster, "casterCannon",
      producedArsenalCasterDrawsBehindBody(producedCaster) ? 24 : 60, { caster: true });
  }
  if (loadout.weaponIds.includes("wrist-cannon")) {
    const visual = producedArsenalVisualFor(a, "wrist-cannon");
    if (visual) produced("produced-wrist-cannon", visual, "armFrontLower", 48, { wristCannon: true });
  }
  for (const adornment of hunterDreadAdornmentLayersV264(a, BIND)) layers.push({
    id: 'dread-adornment-' + adornment.id, src: adornment.src, bone: 'head', depth: adornment.z,
    channel: 'dreads', piece: 'dreads', dreadAdornment: adornment.id,
    placement: { x: adornment.x, y: adornment.y, width: adornment.width, height: adornment.height },
  });
  const requiredSources = new Set(layers.flatMap(layer => layer.wrapMask ? [layer.src, layer.wrapMask] : [layer.src]));
  if (layers.some(layer => layer.decalZone && decalOfPaletteV133(layer.decalZone, a.chromaticsV113))) requiredSources.add(DECAL_ATLAS_PATH_V133);
  const plan: PitPersonalArtPlan = Object.freeze({ key, variantId: selected?.variantId ?? null,
    layers: Object.freeze(layers.sort((a, b) => a.depth - b.depth)), requiredSources: Object.freeze([...requiredSources]), renderedWeaponEntryIds });
  if (plans.size >= 24) plans.delete(plans.keys().next().value!);
  plans.set(key, plan);
  return plan;
}
