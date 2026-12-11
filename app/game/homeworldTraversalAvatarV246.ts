import { CLAN_LEADER_TENTACLE_V264, producedArsenalWristOwnerV264,
  clanLeaderTentacleImagesReadyV266, clanLeaderTentacleSourcesV266 } from "./hunterClanLeaderTentacleV266";
/** Canvas adapter for the same registered anatomy, outfits, pigments and selected cutouts as the editor. */
import { solveHunterRig, relativeBoneMatrix, multiplyAffine, type HunterRigFrame, type HunterRigBoneId, type AffineMatrix } from './hunterRig';
import { hunterBodyPartPath, hunterBodyPartPlacement, hunterBodyPartHasNet, hunterNetPartPath,
  hunterArmorPlate, hunterMaskRigPath, hunterMaskRigPlacement, hunterMaskFitV1, hunterMaskMatrixV1, hunterDreadPath, HUNTER_BODY_PART_BONES,
  HUNTER_GEAR_V3, HUNTER_TROPHIES_V3, type HunterBodyPartId } from './hunterVisuals';
import { hunterBodyPartClipV62, hunterBodyPartColorV62, type HunterLayerPlacement } from './hunterHeadArtV62';
import { hunterNativeArmorAsset } from './hunterNativeOutfits';
import { hunterNativeAccessoryAsset, type HunterNativeAccessoryKey } from './hunterNativeAccessories';
import { HUNTER_SKIN_FILTERS_V114, HUNTER_DREAD_FILTERS_V114, HUNTER_ARMOR_FILTERS_V114 } from './hunterPaletteFiltersV114';
import { solveHunterDreadsV63, solveHunterSideDreadsV145 } from './hunterDreadsV63';
import { hunterDreadAdornmentLayersV264 } from './hunterDreadAdornmentsV264';
import { hunterAppearanceHasMask, retargetUserHunterRigFrame, userHunterVariantLayers, USER_HUNTER_BODY_SLOTS,
  USER_HUNTER_EQUIPMENT_SLOTS, type UserHunterSlot, type UserHunterPart } from './userHunterVariants';
import { mountedGripHandSelections, nativeMountedGripHand } from './mountedGripHands';
import { hunterMountedBoneVisible, type HunterMountedLayerVisibility } from './hunterMountedPose';
import { mountedHunterCarryLayers } from './hunterMountedCarry';
import { clanLeaderShoulderMountV265 } from './hunterClanLeaderTentacleV265';
import { goldenAngelScabbardV252, drawGoldenAngelScabbardLayerV252,
  type GoldenAngelScabbardLayerV252 } from './hunterGoldenAngelScabbardV252';
import { feralBackpackV253, drawFeralBackpackLayerV253,
  type FeralBackpackLayerV253 } from './hunterFeralBackpackV253';
import { hunterOfficialEquipmentLayersV258, drawHunterOfficialEquipmentLayerV258,
  type HunterOfficialEquipmentLayerV258 } from './hunterOfficialEquipmentV258';
import { readyOfficialEquipmentLayersV258, hunterWristComputerBlockedV258 } from './hunterEquipmentReadinessV258';
import { hunterKneeGuardLayersV259 } from './hunterKneeGuardsV259';
import { hunterLasershotVisualV258, hunterLasershotRegistrationV258, hunterLasershotAssetsV258,
  hunterLasershotImagesReadyV258 } from './hunterOfficialEquipmentArsenalV258';
import { modularWeaponKit, solveModularWeapon } from './modularWeapons';
import { nativeHunterColorCanvasSource } from './hunterNativeColorCanvas';
import { producedArsenalZoneColors } from './hunterEquipmentColors';
import { producedArsenalVisualFor, producedArsenalRigPlacement, producedArsenalCasterRegistration,
  producedArsenalCasterIncludesMount, producedArsenalCasterDrawsBehindBody, producedArsenalWristCannonRegistration } from './producedArsenal';
import { chromaticsForPieceV146, hunterFarGreaveColorPieceV178, pieceForArmorSlotV146, type HunterPieceIdV146 } from './hunterPiecesV146';
import { chromaticCanvasSourceV113 } from './hunterChromaticCanvasV113';
import { maskChromaticsForAppearanceV131, type ChromaticChannelV113 } from './hunterChromaticsV113';
import { biomaskZoneColorsV148, pieceCanvasSourceV148, pieceZoneColorsV148 } from './hunterPieceZonesV148';
import { decalCanvasSourceV133 } from './decalCanvasV133';
import type { YautjaDecalZoneV133 } from './yautjaDecalsV133';
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint } from './hunterSkinPatterns';
import { markColorV146, markLayerV146, markStrokesV146 } from './hunterMarksArtV146';
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, gauntletRigSpriteV139 } from './systems/gauntletRigSpritesV139';
import { hunterWorldMorphologyV1 } from './hunterWorldMorphologyV1';
import { userHunterPartChromaticsV250 } from './userHunterPartChromaticsV250';
import { paintedUserHunterPartV251, drawPaintedUserHunterLayerV251 } from './userHunterPartCanvasV251';
import { paintedUserHunterFaceV264 } from './userHunterFaceCanvasV264';
import { decorateHunterFaceRaster } from './hunterFaceDecorations';
import { composeYautjaFacialRasterV267 } from './facialCanvasV267';
import { sampleYautjaFaceV267, type YautjaFaceSampleV267 } from './facialPerformanceV267';
import { hunterFaceSampleV264 } from './hunterFaceAnatomyV264';
import { biomaskInspectionAllowsUserSlotV1, type HunterInspectionModeV1 } from './hunterBiomaskInspectionV1';
import { userHunterSourceBitmapV1, type UserHunterSourceRectV1 } from './userHunterSourceRectV1';
import type { HunterMarkIdV146 } from './systems/hunterCustomizationV146';
import type { ArmorId, GearId, HunterAppearance, WeaponId } from './types';
import { playerProstheticDamageFilterV1, playerProstheticLimbLayersV1, playerProstheticLimbLocalMatrixV1, playerProstheticReplacesSurfaceV1, playerMissingLimbForBoneV1,
  type PlayerProstheticsVisualV1 } from './playerProstheticsVisualV1';

export interface TraversalPlayerVisualV246 {
  appearance: HunterAppearance; armorId: ArmorId; weaponIds: readonly WeaponId[]; gearIds?: readonly GearId[];
  prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
  gauntletVariantId?: string;
  /** Temporary worn state; removing it reveals the selected head without changing saved equipment or fits. */
  maskWorn?: boolean;
  /** Visual inspection only: selected anatomy and biomask, without separate equipment or effects. */
  inspectionMode?: HunterInspectionModeV1;
  /** Anatomy review only. Never persisted, and never changes the equipped inventory. */
  inspectionHideEquipmentV260?: boolean;
  /** Anatomy review only: retain just the studied shoulder tentacle when equipment is hidden. */
  inspectionKeepClanTentacleV265?: boolean;
  /** Optional expression from the scene clock; static captures use a neutral face. */
  facePerformance?: YautjaFaceSampleV267;
  reducedGore?: boolean;
}
export interface TraversalAvatarLayerV246 {
  id: string; src: string; bone: HunterRigBoneId; matrix: AffineMatrix; z: number;
  placement?: HunterLayerPlacement; filter?: string; channel?: ChromaticChannelV113;
  piece?: HunterPieceIdV146 | null; decal?: YautjaDecalZoneV133; alpha?: number;
  clip?: readonly (readonly [number, number, number, number])[]; skinPattern?: boolean;
  userPartSlot?: UserHunterSlot;
  userPartVariantId?: string;
  userPart?: UserHunterPart;
  sourceRect?: UserHunterSourceRectV1;
  scabbard?: GoldenAngelScabbardLayerV252;
  backpack?: FeralBackpackLayerV253;
  officialEquipment?: HunterOfficialEquipmentLayerV258;
  nativeEquipmentSlot?: string;
  lasershot?: NonNullable<ReturnType<typeof producedArsenalVisualFor>>;
  tentacleV266?: NonNullable<ReturnType<typeof producedArsenalVisualFor>>;
  /** Full rig-frame silhouette, used to wrap the front of a plate onto its limb. */
  maskSrc?: string;
  maskPlacement?: HunterLayerPlacement;
  maskMatrix?: AffineMatrix;
  prosthesisSide?: 'left-arm' | 'right-arm' | 'left-leg' | 'right-leg';
  prosthesisDamaged?: boolean;
}
const BIND = solveHunterRig({ pose: 'idle', facing: 1, phase: 0 });
const BODY_ORDER: readonly HunterBodyPartId[] = ['thigh-back', 'shin-back', 'foot-back', 'upper-arm-back', 'lower-arm-back',
  'hand-back', 'pelvis', 'torso', 'head', 'thigh-front', 'shin-front', 'foot-front', 'upper-arm-front', 'lower-arm-front', 'hand-front'];
const INSPECTION_ANATOMY_SLOTS_V260 = new Set<UserHunterSlot>([...USER_HUNTER_BODY_SLOTS, 'dreads', 'facial-tendrils', 'tail']);

/** Use this copy for posing too when an inspection removes a selected glove or boot. */
export function traversalInspectionAppearanceV260(appearance: HunterAppearance): HunterAppearance {
  return { ...appearance, biomaskId: null,
    ...(appearance.userVariant ? { userVariant: { ...appearance.userVariant,
      partOverrides: { ...appearance.userVariant.partOverrides,
        ...Object.fromEntries(USER_HUNTER_EQUIPMENT_SLOTS.filter(slot => !INSPECTION_ANATOMY_SLOTS_V260.has(slot)).map(slot => [slot, null])) } } } : {}),
  };
}

/** No asset substitution: each layer retains the selected body's source and native placement. */
export function traversalAvatarLayersV246(visual: TraversalPlayerVisualV246, input: HunterRigFrame, mounted = false): TraversalAvatarLayerV246[] {
  const { armorId, weaponIds, gearIds = [] } = visual;
  const a = visual.inspectionHideEquipmentV260 ? traversalInspectionAppearanceV260(visual.appearance) : visual.appearance;
  const maskWorn = !visual.inspectionHideEquipmentV260 && (visual.maskWorn ?? hunterAppearanceHasMask(a));
  const wornMask = maskWorn ? a.biomaskId : null;
  const frame = retargetUserHunterRigFrame(a, input), layers: TraversalAvatarLayerV246[] = [];
  const prosthetics = playerProstheticLimbLayersV1(visual.prostheticsVisualV1, frame);
  // Positive selection keeps future equipment slots out of the inspection. It
  // also avoids requesting accessory images or changing the selected anatomy.
  if (visual.inspectionMode === 'biomask') {
    const user = userHunterVariantLayers(a, frame, maskWorn, [], visual.reducedGore ?? false).filter(layer => biomaskInspectionAllowsUserSlotV1(layer.part.slot));
    if (user.length) {
      for (const { part, matrix } of user) {
        if (playerProstheticReplacesSurfaceV1(visual.prostheticsVisualV1, part.slot, part.bone)) continue;
        layers.push({ id: part.id, src: part.src, placement: part.placement,
          bone: part.bone, matrix, z: part.z, userPartSlot: part.slot, userPartVariantId: part.variantId, userPart: part });
      }
    } else {
      const bone = (id: HunterRigBoneId) => relativeBoneMatrix(frame, BIND, id);
      for (const [index, part] of BODY_ORDER.entries()) {
        const owner = HUNTER_BODY_PART_BONES[part];
        if (playerMissingLimbForBoneV1(visual.prostheticsVisualV1, owner) || prosthetics.some(layer => layer.nativePart === part)) continue;
        layers.push({ id: 'body-' + part, src: hunterBodyPartPath(a.bodyMorphId, part, a.headStyleId, wornMask),
          placement: hunterBodyPartPlacement(a.bodyMorphId, part, a.headStyleId), bone: owner, matrix: bone(owner),
          z: 20 + index * 2, filter: hunterBodyPartColorV62(a.bodyMorphId, part, HUNTER_SKIN_FILTERS_V114[a.skinId]),
          clip: hunterBodyPartClipV62(a.bodyMorphId, part), channel: 'skin', piece: 'skin', skinPattern: true });
      }
      if (maskWorn && a.biomaskId) layers.push({ id: 'biomask', src: hunterMaskRigPath(a.biomaskId),
        placement: hunterMaskRigPlacement(a.biomaskId, a.bodyMorphId, a.headStyleId), bone: 'head',
        matrix: hunterMaskMatrixV1(a, bone('head')), z: 70 + hunterMaskFitV1(a).settings.depthOffset });
    }
    for (const prosthetic of prosthetics) layers.push({ id: prosthetic.id, src: prosthetic.src,
      bone: prosthetic.bone, matrix: prosthetic.matrix, placement: prosthetic.placement, prosthesisSide: prosthetic.side,
      prosthesisDamaged: prosthetic.damaged, filter: playerProstheticDamageFilterV1(prosthetic.damaged),
      z: user.length ? user.find(layer => layer.part.slot === prosthetic.slot)?.part.z ?? prosthetic.part.z : prosthetic.nativeZ });
    return layers.sort((a, b) => a.z - b.z);
  }
  const backpack = feralBackpackV253(a, frame);
  if (backpack) layers.push({ id: backpack.id, src: backpack.visual.src, bone: backpack.ownerBone,
    matrix: backpack.matrix, z: backpack.z, placement: backpack.placement, backpack });
  const scabbard = goldenAngelScabbardV252(a, weaponIds, frame, { handsOccupied: true });
  for (const layer of scabbard?.layers ?? []) layers.push({ id: layer.id, src: layer.visual.src,
    bone: layer.ownerBone, matrix: layer.matrix, z: layer.z, placement: layer.placement, scabbard: layer });
  const bone = (id: HunterRigBoneId) => relativeBoneMatrix(frame, BIND, id);
  const tentacle = weaponIds.includes('whip') ? producedArsenalVisualFor(a, 'whip', 'coiled') : null;
  for (const layer of [...hunterOfficialEquipmentLayersV258(a, frame, { gauntletVariantId: visual.gauntletVariantId,
    blockGauntlet: hunterWristComputerBlockedV258(a, weaponIds) }), ...hunterKneeGuardLayersV259(a, frame)])
    layers.push({ id: layer.id, src: layer.visual.src, bone: layer.ownerBone, matrix: layer.matrix, z: layer.z,
      placement: layer.placement, officialEquipment: layer });
  const claw = weaponIds.includes('wristblades') ? producedArsenalVisualFor(a, 'wristblades') : null;
  const clawRegistration = hunterLasershotRegistrationV258(claw, frame);
  if (claw && hunterLasershotVisualV258(claw) && clawRegistration) layers.push({ id: 'lasershot-hand-v258',
    src: claw.src, bone: 'handBack', z: 31, matrix: multiplyAffine(bone('handBack'),
      multiplyAffine(clawRegistration, producedArsenalRigPlacement(claw).sourceToRig)),
    placement: { x: 0, y: 0, width: claw.width, height: claw.height }, lasershot: claw });
  const shoulderTentacle = clanLeaderShoulderMountV265(a, tentacle, frame);
  if (tentacle && shoulderTentacle) {
    layers.push({ id: 'clan-leader-' + shoulderTentacle.mount + '-v265', src: tentacle.src,
      bone: shoulderTentacle.ownerBone, z: shoulderTentacle.z,
      matrix: multiplyAffine(multiplyAffine(bone(shoulderTentacle.renderBone), shoulderTentacle.registration), producedArsenalRigPlacement(tentacle).sourceToRig),
      placement: { x: 0, y: 0, width: tentacle.width, height: tentacle.height }, tentacleV266: tentacle });
  } else if (tentacle?.id === CLAN_LEADER_TENTACLE_V264.visualId && tentacle.registration.wristSide === 'right') {
    const owner = producedArsenalWristOwnerV264(tentacle);
    layers.push({ id: 'clan-leader-right-wrist-v266', src: tentacle.src, bone: owner, z: 24,
      matrix: multiplyAffine(bone(owner), producedArsenalRigPlacement(tentacle).sourceToRig),
      placement: { x: 0, y: 0, width: tentacle.width, height: tentacle.height }, tentacleV266: tentacle });
  }
  const user = userHunterVariantLayers(a, frame, maskWorn, [], visual.reducedGore ?? false).filter(layer => !backpack || layer.part.slot !== "backpack");
  const grips = mounted ? mountedGripHandSelections(a) : [];
  if (!user.length && a.trophyAdornmentId === 'skull-spine') {
    for (const [index, [part, px, py, x, y, scale]] of ([
      ['spine', 85, 216, -10, -4, .62], ['skull', 99, 210, 28, 2, .58], ['bindings', 85, 210, 68, 2, .5],
    ] as const).entries()) layers.push({ id: 'trophy-' + part, src: HUNTER_TROPHIES_V3[part], bone: 'pelvis', z: 12 + index,
      matrix: multiplyAffine(bone('pelvis'), { a: scale, b: 0, c: 0, d: scale, e: x + px * (1 - scale), f: y + py * (1 - scale) }) });
  }
  if (user.length) {
    for (const layer of user) {
      if (playerProstheticReplacesSurfaceV1(visual.prostheticsVisualV1, layer.part.slot, layer.part.bone)) continue;
      if (grips.some(grip => grip.hidesAnatomy && grip.bone === layer.part.bone && layer.part.slot.startsWith('hand-'))) continue;
      const grip = grips.find(grip => grip.asset.sourcePartId === layer.part.id)?.asset;
      layers.push({ id: layer.part.id, src: grip?.src ?? layer.part.src, placement: grip?.placement ?? layer.part.placement,
        bone: layer.part.bone, matrix: layer.matrix, z: layer.part.z, userPartSlot: layer.part.slot, userPartVariantId: layer.part.variantId,
        userPart: grip ? { ...layer.part, src: grip.src, placement: grip.placement, sourceRect: undefined } : layer.part,
        ...userHunterPartChromaticsV250(layer.part.slot, a) });
    }
  } else {
    const dreads = hunterDreadPath(a.dreadStyleId);
    for (const [index, strand] of solveHunterDreadsV63(frame, a.bodyMorphId, a.dreadStyleId, a.headStyleId).entries())
      layers.push({ id: 'dread-' + index, src: dreads, bone: 'head', matrix: strand.matrix, z: index,
        channel: 'dreads', piece: 'dreads', filter: HUNTER_DREAD_FILTERS_V114[a.dreadTintId] });
    for (const [index, part] of BODY_ORDER.entries()) {
      const owner = HUNTER_BODY_PART_BONES[part];
      if (prosthetics.some(layer => layer.nativePart === part)) continue;
      const grip = mounted ? nativeMountedGripHand(a.bodyMorphId, part) : undefined;
      const filter = hunterBodyPartColorV62(a.bodyMorphId, part, HUNTER_SKIN_FILTERS_V114[a.skinId]);
      layers.push({ id: 'body-' + part, src: grip?.src ?? hunterBodyPartPath(a.bodyMorphId, part, a.headStyleId, wornMask),
        placement: grip?.placement ?? hunterBodyPartPlacement(a.bodyMorphId, part, a.headStyleId),
        bone: owner, matrix: bone(owner), z: 20 + index * 2, filter, channel: 'skin', piece: 'skin', skinPattern: true,
        clip: grip ? undefined : hunterBodyPartClipV62(a.bodyMorphId, part), decal: part === 'head' ? 'face' : part === 'torso' ? 'body' : undefined });
      if (!grip && hunterBodyPartHasNet(a.bodyMorphId, part)) layers.push({ id: 'net-' + part,
        src: hunterNetPartPath(a.bodyMorphId, part), bone: owner, matrix: bone(owner), z: 21 + index * 2,
        filter, channel: 'outfit', piece: 'fishnet', clip: hunterBodyPartClipV62(a.bodyMorphId, part),
        alpha: a.armorStyleId === 'feral' ? .28 : a.bodyMorphId === 'super' ? .58 : .9 });
    }
    const armor = (id: string, owner: HunterRigBoneId, z: number, far = false, wrap?: { part: HunterBodyPartId; z: number }) => {
      const source = hunterNativeArmorAsset(a.bodyMorphId, id, far ? 'back' : 'front');
      const layer: TraversalAvatarLayerV246 = { id: 'armor-' + id + '-' + owner, ...source, bone: owner, matrix: bone(owner), z,
        nativeEquipmentSlot: id === 'knee' ? 'knee' : id === hunterArmorPlate(a, 'chest') ? 'chest' : undefined,
        filter: HUNTER_ARMOR_FILTERS_V114[a.armorTintId] + (far ? ' brightness(.72)' : ''),
        channel: 'armor', piece: far ? hunterFarGreaveColorPieceV178(a) : pieceForArmorSlotV146(id),
        decal: id === hunterArmorPlate(a, 'chest') ? 'armor' : undefined };
      layers.push(layer);
      if (wrap) {
        const prosthetic = prosthetics.find(item => item.nativePart === wrap.part);
        layers.push({ ...layer, id: layer.id + '-wrap', z: wrap.z,
          maskSrc: prosthetic?.src ?? hunterBodyPartPath(a.bodyMorphId, wrap.part, a.headStyleId),
          ...(prosthetic ? { maskPlacement: prosthetic.placement,
            maskMatrix: playerProstheticLimbLocalMatrixV1(prosthetic, frame) } : {}) });
      }
    };
    armor(hunterArmorPlate(a, 'chest'), 'torso', 35);
    armor(hunterArmorPlate(a, 'shoulder'), 'armFrontUpper', 35, false, { part: 'upper-arm-front', z: 45 });
    armor('belt', 'pelvis', 39);
    if (armorId !== 'scout') {
      armor('thigh', 'legFrontUpper', 37, false, { part: 'thigh-front', z: 39 });
      armor('thigh-lower', 'legFrontLower', 39, false, { part: 'shin-front', z: 41 });
      armor('shin', 'legFrontLower', 39, false, { part: 'shin-front', z: 41 });
      armor('knee', 'legFrontLower', 41);
      armor('thigh-lower', 'legBackLower', 21, true, { part: 'shin-back', z: 23 });
      armor('shin', 'legBackLower', 21, true, { part: 'shin-back', z: 23 });
      armor('bracer', 'armFrontLower', 47);
    }
    for (const [index, strand] of solveHunterSideDreadsV145(frame, a.bodyMorphId, a.dreadStyleId, a.headStyleId).entries())
      layers.push({ id: 'dread-side-' + index, src: dreads, bone: 'head', matrix: strand.matrix, z: 66,
        channel: 'dreads', piece: 'dreads', filter: HUNTER_DREAD_FILTERS_V114[a.dreadTintId] });
    if (maskWorn && a.biomaskId) layers.push({ id: 'biomask', src: hunterMaskRigPath(a.biomaskId),
      placement: hunterMaskRigPlacement(a.biomaskId, a.bodyMorphId, a.headStyleId), bone: 'head', matrix: hunterMaskMatrixV1(a, bone('head')),
      z: 70 + hunterMaskFitV1(a).settings.depthOffset, channel: 'biomask', piece: 'biomask', decal: 'biomask' });
  }
  for (const prosthetic of prosthetics) layers.push({ id: prosthetic.id, src: prosthetic.src,
    bone: prosthetic.bone, matrix: prosthetic.matrix, placement: prosthetic.placement, prosthesisSide: prosthetic.side,
      prosthesisDamaged: prosthetic.damaged, filter: playerProstheticDamageFilterV1(prosthetic.damaged),
    z: user.length ? user.find(layer => layer.part.slot === prosthetic.slot)?.part.z ?? prosthetic.part.z : prosthetic.nativeZ });
  const accessory = (key: HunterNativeAccessoryKey, z: number, piece: HunterPieceIdV146) => {
    const asset = hunterNativeAccessoryAsset(a.bodyMorphId, key);
    layers.push({ id: key, src: asset.src, placement: asset.placement, bone: asset.bone, matrix: bone(asset.bone), z, piece });
  };
  if (!user.length) {
    const livery = gauntletRigColorsV139(a);
    const matrix = multiplyAffine(bone('armFrontLower'), gauntletFrontArmMatrixV145(a.bodyMorphId, true));
    for (const [index, part] of (['base', 'lid'] as const).entries()) layers.push({ id: 'gauntlet-' + part, nativeEquipmentSlot: 'gauntlet-' + part,
      src: gauntletRigSpriteV139(visual.gauntletVariantId ?? 'jungle-hunter', part, livery),
      bone: 'armFrontLower', matrix, z: 49 + index });
  }
  if (weaponIds.includes('wristblades') && !user.some(layer => layer.part.slot === 'gauntlet-back')) accessory('blade-housing', 31, 'wristblades');
  if (weaponIds.includes('plasma-caster')) {
    const caster = producedArsenalVisualFor(a, 'plasma-caster');
    if (!caster || !producedArsenalCasterIncludesMount(caster)) {
      accessory('caster-mount', 56, 'caster'); accessory('caster-upperArm', 57, 'caster');
      accessory('caster-lowerArm', 58, 'caster'); accessory('caster-yoke', 59, 'caster');
    }
    if (caster) {
      const fit = producedArsenalRigPlacement(caster);
      layers.push({ id: caster.id, src: caster.src, placement: fit.placement, bone: 'casterCannon',
        matrix: multiplyAffine(multiplyAffine(bone('casterCannon'), producedArsenalCasterRegistration(caster,
          bone('casterCannon'), bone('armFrontUpper'))), fit.registration), z: producedArsenalCasterDrawsBehindBody(caster) ? 24 : 60 });
    } else { accessory('caster-cannon', 60, 'caster'); accessory('caster-barrel', 61, 'caster'); accessory('caster-muzzle', 62, 'caster'); }
  }
  if (weaponIds.includes('wrist-cannon')) {
    const cannon = producedArsenalVisualFor(a, 'wrist-cannon');
    if (cannon) { const fit = producedArsenalRigPlacement(cannon);
      layers.push({ id: cannon.id, src: cannon.src, placement: fit.placement, bone: 'armFrontLower', z: 53,
        matrix: multiplyAffine(multiplyAffine(bone('armFrontLower'), producedArsenalWristCannonRegistration(cannon,
          bone('armFrontLower'), a.bodyMorphId)), fit.registration) }); }
  }
  // Traversal keeps hands free (reins, controls, climbing); the selected weapons remain visibly stowed.
  for (const carried of mountedHunterCarryLayers(a, scabbard ? weaponIds.filter(id => id !== 'sword') : weaponIds, frame)) layers.push({ id: carried.assetId,
    src: carried.src, placement: carried.placement, sourceRect: carried.sourceRect, bone: carried.ownerBone, matrix: carried.matrix,
    z: carried.position === 'back' ? 12 : 54, piece: carried.produced ? undefined : 'weapons' });
  for (const [index, id] of gearIds.slice(0, 2).entries()) {
    const offset = { a: 1, b: 0, c: 0, d: 1, e: index ? 24 : -24, f: index ? 7 : 5 };
    const produced = producedArsenalVisualFor(a, id);
    const fit = produced ? producedArsenalRigPlacement(produced) : null;
    const src = produced?.src ?? HUNTER_GEAR_V3[id as keyof typeof HUNTER_GEAR_V3];
    if (src) layers.push({ id: 'gear-' + id, src, placement: fit?.placement, bone: 'pelvis', z: 55,
      matrix: multiplyAffine(multiplyAffine(bone('pelvis'), offset), fit?.registration ?? { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) });
  }
  for (const adornment of hunterDreadAdornmentLayersV264(a, frame)) layers.push({
    id: 'dread-adornment-' + adornment.id, src: adornment.src, bone: 'head', matrix: adornment.matrix,
    z: adornment.z, placement: { x: adornment.x, y: adornment.y, width: adornment.width, height: adornment.height },
  });
  const visible = visual.inspectionHideEquipmentV260 ? layers.filter(layer =>
    !!layer.prosthesisSide || (layer.userPartSlot ? INSPECTION_ANATOMY_SLOTS_V260.has(layer.userPartSlot)
      : layer.id.startsWith('body-') || layer.id.startsWith('dread-')
        || visual.inspectionKeepClanTentacleV265 && !!shoulderTentacle && layer.id === 'clan-leader-' + shoulderTentacle.mount + '-v265')) : layers;
  return visible.filter(layer => !playerMissingLimbForBoneV1(visual.prostheticsVisualV1, layer.bone)).sort((a, b) => a.z - b.z);
}

const images = new Map<string, { image: HTMLImageElement; state: 'loading' | 'ready' | 'failed' }>();
/** Separate from the 64-item scenery cache: body parts cannot evict each other while moving through the world. */
function avatarImage(src: string): HTMLImageElement | null {
  let entry = images.get(src);
  if (!entry && typeof Image !== 'undefined') {
    const image = new Image(); entry = { image, state: 'loading' }; images.set(src, entry);
    image.decoding = 'async'; const current = entry;
    image.onload = () => { current.state = image.naturalWidth > 0 ? 'ready' : 'failed'; };
    image.onerror = () => { current.state = 'failed'; }; image.src = src;
    if (images.size > 512) images.delete(images.keys().next().value!);
  }
  return entry?.state === 'ready' ? entry.image : null;
}
const patternCache = new WeakMap<object, Map<string, HTMLCanvasElement>>();
const wrapCache = new WeakMap<object, Map<string, HTMLCanvasElement>>();
function wrapped(original: HTMLImageElement | HTMLCanvasElement, mask: HTMLImageElement,
  layer: TraversalAvatarLayerV246, hasCanvas: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = JSON.stringify([layer.maskSrc, layer.maskPlacement, layer.maskMatrix, layer.placement, hasCanvas, layer.filter]);
  const cached = wrapCache.get(original)?.get(key); if (cached) return cached;
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 384;
  const g = canvas.getContext('2d'); if (!g) return null;
  const p = hasCanvas ? undefined : layer.placement;
  g.filter = hasCanvas ? 'none' : layer.filter ?? 'none';
  g.drawImage(original, p?.x ?? 0, p?.y ?? 0, p?.width ?? 256, p?.height ?? 384);
  g.filter = 'none'; g.globalCompositeOperation = 'destination-in';
  g.save();
  if (layer.maskMatrix) { const m = layer.maskMatrix; g.transform(m.a, m.b, m.c, m.d, m.e, m.f); }
  const mp = layer.maskPlacement;
  g.drawImage(mask, mp?.x ?? 0, mp?.y ?? 0, mp?.width ?? 256, mp?.height ?? 384); g.restore();
  let family = wrapCache.get(original); if (!family) { family = new Map(); wrapCache.set(original, family); }
  if (family.size >= 16) family.clear(); family.set(key, canvas); return canvas;
}
function patterned(original: HTMLImageElement | HTMLCanvasElement, layer: TraversalAvatarLayerV246, a: HunterAppearance,
  hasCanvas: boolean): HTMLCanvasElement | null {
  if (!layer.skinPattern || !a.skinPatternIdV146 || typeof document === 'undefined' || typeof Path2D === 'undefined') return null;
  const key = JSON.stringify([a.skinPatternIdV146, a.piecesV146?.['skin-pattern'], layer.placement, hasCanvas, layer.filter]);
  const cached = patternCache.get(original)?.get(key); if (cached) return cached;
  const canvas = document.createElement('canvas'), tile = document.createElement('canvas');
  canvas.width = 256; canvas.height = 384; tile.width = tile.height = SKIN_PATTERN_TILE_SIZE;
  const g = canvas.getContext('2d'), t = tile.getContext('2d'); if (!g || !t) return null;
  for (const paint of skinPatternPaint(a.skinPatternIdV146, a.piecesV146?.['skin-pattern'])) {
    const path = new Path2D(paint.path);
    if (paint.strokeWidth) { t.lineWidth = paint.strokeWidth; t.strokeStyle = paint.color; t.stroke(path); }
    else { t.fillStyle = paint.color; t.fill(path); }
  }
  const fill = g.createPattern(tile, 'repeat'); if (!fill) return null;
  const p = hasCanvas ? undefined : layer.placement;
  g.filter = hasCanvas ? 'none' : layer.filter ?? 'none';
  g.drawImage(original, p?.x ?? 0, p?.y ?? 0, p?.width ?? 256, p?.height ?? 384); g.filter = 'none';
  // Multiply through source alpha on a temporary transparent tile to avoid painting background pixels.
  const mask = document.createElement('canvas'); mask.width = 256; mask.height = 384;
  const m = mask.getContext('2d'); if (!m) return null;
  m.drawImage(canvas, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = fill; m.fillRect(0, 0, 256, 384);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = SKIN_PATTERN_OPACITY; g.drawImage(mask, 0, 0);
  let family = patternCache.get(original); if (!family) { family = new Map(); patternCache.set(original, family); }
  if (family.size >= 8) family.clear(); family.set(key, canvas); return canvas;
}

export function drawTraversalAvatarV246(g: CanvasRenderingContext2D, visual: TraversalPlayerVisualV246,
  frame: HunterRigFrame, mounted = false, pass: HunterMountedLayerVisibility = 'all') {
  const a = visual.appearance;
  const inspectingBiomask = visual.inspectionMode === 'biomask';
  const allLayers = traversalAvatarLayersV246(visual, frame, mounted);
  for (const layer of allLayers) if (layer.tentacleV266)
    for (const source of clanLeaderTentacleSourcesV266(layer.tentacleV266)) avatarImage(source.src);
  const facePerformance = visual.facePerformance ?? sampleYautjaFaceV267({ morph: a.bodyMorphId, now: 1 });
  const modularMask = allLayers.some(layer => layer.userPartSlot === 'mask');
  const candidates = allLayers.flatMap(layer => layer.officialEquipment ? [layer.officialEquipment] : []);
  const equipment = readyOfficialEquipmentLayersV258(candidates, source => avatarImage(source.src));
  const readyEquipment = new Set(equipment.map(layer => layer.id));
  const replacedNative = new Set(equipment.flatMap(layer => layer.replacesNativeSlots));
  const replacedUser = new Set(equipment.flatMap(layer => layer.replacesUserSlots));
  const claw = allLayers.find(layer => layer.lasershot)?.lasershot;
  // Start all independent decodes now; the readiness check itself can short-circuit.
  for (const source of hunterLasershotAssetsV258(claw)) avatarImage(source.src);
  const replacesBackHand = hunterLasershotImagesReadyV258(claw, avatarImage);
  const selected = allLayers.filter(layer => hunterMountedBoneVisible(layer.bone, pass)
    && (!layer.officialEquipment || readyEquipment.has(layer.id))
    && (!layer.lasershot || replacesBackHand)
    && (!layer.nativeEquipmentSlot || !replacedNative.has(layer.nativeEquipmentSlot))
    && (!layer.userPartSlot || !replacedUser.has(layer.userPartSlot))
    && (!replacesBackHand || !['body-hand-back', 'net-hand-back', 'blade-housing'].includes(layer.id)
      && !(layer.prosthesisSide && layer.bone === 'handBack')
      && layer.userPartSlot !== 'hand-back' && layer.userPartSlot !== 'glove-back' && layer.userPartSlot !== 'gauntlet-back'));
  let ready = 0;
  for (const layer of selected) {
    const image = avatarImage(layer.src), mask = layer.maskSrc ? avatarImage(layer.maskSrc) : null;
    if (!image || layer.maskSrc && !mask) continue; ready++;
    if (layer.userPartSlot === 'head' && layer.placement) {
      const sample = modularMask ? { ...facePerformance, jawOpen: 0, throatCompression: 0,
        mandibles: { upperLeft: 0, upperRight: 0, lowerLeft: 0, lowerRight: 0 } } : facePerformance;
      const painted = paintedUserHunterFaceV264(image, layer.userPart ?? { slot: 'head', placement: layer.placement,
        variantId: layer.userPartVariantId, sourceRect: layer.sourceRect }, a, sample);
      if (!painted) { ready--; continue; }
      const { a: aa, b, c, d, e, f } = layer.matrix, p = layer.placement;
      g.save(); g.transform(aa, b, c, d, e, f); g.globalAlpha *= layer.alpha ?? 1;
      g.drawImage(painted, p.x, p.y, p.width, p.height); g.restore();
      continue;
    }
    if (inspectingBiomask && !layer.channel && !layer.userPartSlot) {
      const { a, b, c, d, e, f } = layer.matrix, p = layer.placement;
      g.save(); g.transform(a, b, c, d, e, f); g.filter = layer.filter ?? 'none';
      if (layer.clip) { g.beginPath(); for (const rect of layer.clip) g.rect(...rect); g.clip(); }
      g.drawImage(image, p?.x ?? 0, p?.y ?? 0, p?.width ?? 256, p?.height ?? 384); g.restore();
      continue;
    }
    if (layer.officialEquipment) {
      if (!drawHunterOfficialEquipmentLayerV258(g, layer.officialEquipment, image)) ready--;
      continue;
    }
    if (layer.tentacleV266) {
      const visual = layer.tentacleV266, kit = modularWeaponKit(visual.id);
      const paint = (source: HTMLImageElement) => nativeHunterColorCanvasSource(source, { channel: 'armor',
        chromatics: a.chromaticsV113, colors: producedArsenalZoneColors(a, visual) }) ?? source;
      if (kit && clanLeaderTentacleImagesReadyV266(visual, avatarImage)) {
        for (const { part, matrix } of solveModularWeapon(kit, { deployment: 0 })) {
          const m = multiplyAffine(layer.matrix, matrix);
          g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
          g.drawImage(paint(avatarImage(part.src)!), 0, 0, part.sourceRect.width, part.sourceRect.height); g.restore();
        }
      } else {
        const m = layer.matrix;
        g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        g.drawImage(paint(image), 0, 0, visual.width, visual.height); g.restore();
      }
      continue;
    }
    if (layer.lasershot) {
      const kit = modularWeaponKit(layer.lasershot.id)!;
      for (const { part, matrix } of solveModularWeapon(kit, { deployment: 0 })) {
        const source = avatarImage(part.src)!;
        const painted = nativeHunterColorCanvasSource(source, { channel: 'armor', chromatics: a.chromaticsV113,
          colors: producedArsenalZoneColors(a, layer.lasershot) });
        const m = multiplyAffine(layer.matrix, matrix);
        g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        g.drawImage(painted ?? source, 0, 0, part.sourceRect.width, part.sourceRect.height); g.restore();
      }
      continue;
    }
    if (layer.backpack) {
      if (!drawFeralBackpackLayerV253(g, layer.backpack, image)) ready--;
      continue;
    }
    if (layer.scabbard) { drawGoldenAngelScabbardLayerV252(g, layer.scabbard, image); continue; }
    if (layer.userPart) {
      if (!drawPaintedUserHunterLayerV251(g, image, { part: layer.userPart, matrix: layer.matrix }, a)) ready--;
      continue;
    }
    if (layer.sourceRect && layer.placement) {
      const source = userHunterSourceBitmapV1(image, layer.sourceRect);
      if (!source) { ready--; continue; }
      const m = layer.matrix, p = layer.placement;
      g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.globalAlpha *= layer.alpha ?? 1;
      g.drawImage(source, p.x, p.y, p.width, p.height); g.restore();
      continue;
    }
    const chromatics = layer.channel === 'biomask' ? maskChromaticsForAppearanceV131(a)
      : layer.piece ? chromaticsForPieceV146(a, layer.piece) : a.chromaticsV113;
    const colors = layer.channel === 'biomask' ? biomaskZoneColorsV148(a, chromatics?.maskHex ?? null) : pieceZoneColorsV148(a, layer.piece);
    const zones = !layer.userPartSlot && layer.channel !== 'biomask' ? pieceCanvasSourceV148(image, colors, layer.placement, layer.filter,
      { skinContinuous: layer.channel === 'skin' }) : null;
    const painted = layer.userPartSlot && layer.placement
      ? paintedUserHunterPartV251(image, { slot: layer.userPartSlot, placement: layer.placement }, a)
      : zones ?? (layer.channel ? chromaticCanvasSourceV113(image, chromatics, layer.channel, layer.placement,
        layer.filter, layer.channel === 'biomask' ? colors : null) : null);
    const pattern = layer.userPartSlot ? null : patterned(painted ?? image, layer, a, !!painted);
    const decal = layer.decal ? decalCanvasSourceV133(pattern ?? painted ?? image, a.chromaticsV113, layer.decal,
      painted || pattern ? undefined : layer.placement, painted || pattern ? 'none' : layer.filter) : null;
    const material = decal ?? pattern ?? painted;
    const exposedNativeFace = layer.id === 'body-head' && layer.placement
      && layer.src === hunterBodyPartPath(a.bodyMorphId, 'head', a.headStyleId);
    const decoratedFace = exposedNativeFace ? decorateHunterFaceRaster(material ?? image, layer.placement!,
      { ...a, skinPatternIdV146: undefined }, !!material, material ? 'none' : layer.filter) : null;
    const face = exposedNativeFace ? composeYautjaFacialRasterV267(decoratedFace ?? material ?? image,
      layer.placement!, hunterFaceSampleV264(facePerformance, a), !!(decoratedFace || material)) : null;
    const composed = face ?? decoratedFace ?? (mask ? wrapped(material ?? image, mask, layer, !!material) : material);
    const { a: aa, b, c, d, e, f } = layer.matrix;
    g.save(); g.transform(aa, b, c, d, e, f); g.globalAlpha *= layer.alpha ?? 1;
    if (!composed) g.filter = layer.filter ?? 'none';
    if (layer.clip) { g.beginPath(); for (const rect of layer.clip) g.rect(...rect); g.clip(); }
    // Painted modular cutouts retain their native source rectangle; only the
    // other compositors publish a complete 256×384 rig-sized surface.
    const p = !composed || layer.userPartSlot ? layer.placement : undefined;
    g.drawImage(composed ?? image, p?.x ?? 0, p?.y ?? 0, p?.width ?? 256, p?.height ?? 384); g.restore();
    if ((!exposedNativeFace && layer.id === 'body-head' || layer.id === 'biomask') && typeof Path2D !== 'undefined') {
      const m = layer.matrix;
      g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); g.lineCap = 'round'; g.lineJoin = 'round';
      const anchor = hunterMaskRigPlacement(a.biomaskId ?? 'jungle', a.bodyMorphId, a.headStyleId);
      for (const [id, value] of Object.entries(a.marksV146 ?? {})) {
        if (markLayerV146(id as HunterMarkIdV146) !== (layer.id === 'biomask' ? 'biomask' : 'skin')) continue;
        g.fillStyle = g.strokeStyle = markColorV146(id as HunterMarkIdV146, value.color);
        for (const stroke of markStrokesV146(id as HunterMarkIdV146, anchor)) {
          const path = new Path2D(stroke.d); if (stroke.fill) g.fill(path); else { g.lineWidth = stroke.width; g.stroke(path); }
        }
      }
      g.restore();
    }
  }
  return { selected: selected.length, ready, failed: selected.filter(layer => images.get(layer.src)?.state === 'failed').length };
}

/** World-foot registration shared by outdoor, interior and QA Canvas callers. */
export function drawTraversalFootHunterV246(g: CanvasRenderingContext2D, visual: TraversalPlayerVisualV246,
  motion: { x: number; y: number; heading: number; speed: number; distance: number; tick: number; zoom: number; reducedMotion?: boolean }) {
  const { x, y, heading, speed, distance, tick, zoom, reducedMotion } = motion;
  const morph = hunterWorldMorphologyV1(visual.appearance), moving = Math.abs(speed) > 5;
  const frame = solveHunterRig({ pose: moving && !reducedMotion ? Math.abs(speed) > 145 ? 'run' : 'walk' : 'idle', facing: Math.cos(heading) >= 0 ? 1 : -1,
    phase: reducedMotion ? 0 : moving ? distance / 95 % 1 : tick / 240 % 1,
    speed: reducedMotion ? 0 : speed, scale: 68 / 346 * zoom * morph.heightScale,
    worldX: x - 128, worldY: y - 366 });
  g.save(); g.translate(x, y); g.scale(morph.widthScale / morph.heightScale, 1); g.translate(-x, -y);
  const result = drawTraversalAvatarV246(g, visual, frame); g.restore(); return result;
}
