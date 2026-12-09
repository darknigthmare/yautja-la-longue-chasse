"use client";
import { normalizePlayerRecoverySpeedV1, playerRecoveryVelocityV1 } from "./systems/playerProstheticsV1";
import { MISSION_BY_ID } from "./data";
import { isPlayerAnatomicalTraumaV1, normalizePlayerInjuryModeV1, observePlayerAnatomicalTraumaV1,
  PLAYER_ANATOMICAL_ATTACK_V1, type PlayerAnatomicalTraumaV1 } from "./systems/playerProstheticsCombatV1";
import type { PlayerInjuryModeV1 } from "./systems/playerProstheticsV1";

import { VISION_MODES, cycleVisionMode, effectiveVisionMode, getSessionVisionMode, setSessionVisionMode, inferVisionSignature, normalizeVisionMode, type VisionMode, type VisionSignature } from "./visionMaterials";
import { createVisionCanvasContext, withVisionSignature, unwrapVisionCanvasContext, markVisionImageImmutable, markVisionProcessed, currentCanvasVision } from "./visionCanvas";
import { registeredHunterVisionPartV269, userHunterSlotVisionV269, withHunterVisionSignalsV269, withHunterVisionPartV269, type HunterVisionPartV269, type HunterVisionSignalsV269 } from "./hunterVisionV269";
import type { YautjaFaceIntentV269 } from "./facialMixerV269";
import { type YautjaFaceCueV267, type YautjaFaceSampleV267 } from "./facialPerformanceV267";
import type { YautjaVocalAudio, YautjaVocalFactory, YautjaVocalCue, YautjaVocalReceipt } from "./systems/yautjaVocalAudio";
import { drawHunterMaskEyes } from "./hunterMaskEyes";
import { compositeHunterCloak } from "./hunterCloakCanvas";
import { decorateHunterFaceRaster } from "./hunterFaceDecorations";
import { composeYautjaFacialRasterV267 } from "./facialCanvasV267";
import { yautjaMaskHasLensesV267, selectedYautjaCloakProfile, normalizeYautjaEffectsPreferences } from "./biomaskStealthEffectsV267";

import { cloneFieldSupplyFlightV3, fieldSupplyReportFromArsenalV3, isFieldSupplyFlightV3,
  sameFieldSupplyFlightV3, seedFieldSupplyArsenalV3, type FieldSupplyFlightV3, type FieldSupplyReportV3 } from "./systems/fieldSupplyV3";
import { drawHuntEffectV209, queueHuntEffectsV209, type HuntEffectSheetsV209 } from "./huntEffectsV209";
import { producedArsenalAimRegistration, producedArsenalNockedArrowRegistration, producedArsenalRigPlacement, producedArsenalVisualFor, producedArsenalVisualsFor,
  producedArsenalCasterDrawsBehindBody, producedArsenalCasterIncludesMount, producedArsenalCasterRegistration, producedArsenalCasterShoulderBone, producedArsenalCarryDeployment,
  producedArsenalWristCannonRegistration, producedArsenalMuzzlePoint, producedArsenalWristbladeBone, producedArsenalWristbladeRegistration,
  selectedProducedArsenal, type ProducedArsenalAsset, type ProducedArsenalVisual } from "./producedArsenal";
import { modularWeaponKit, solveModularWeapon, type ModularWeaponPose } from "./modularWeapons";
import { modularWeaponMeleePose } from "./systems/modularWeaponMeleePose";
import { feralBackpackAssetsV253, feralBackpackSelectedV253, feralBackpackV253,
  drawFeralBackpackLayerV253 } from "./hunterFeralBackpackV253";
import { hunterAppearanceHasMask, normalizeUserHunterVariant, retargetUserHunterRigFrame, userHunterVariantLayers,
  userHunterVariantParts } from "./userHunterVariants";
import { producedArsenalColorPiece, producedArsenalZoneColors } from "./hunterEquipmentColors";
import { nativeHunterColorCanvasSource } from "./hunterNativeColorCanvas";
import { goldenAngelScabbardAssetsV252, goldenAngelScabbardV252,
  drawGoldenAngelScabbardLayerV252 } from "./hunterGoldenAngelScabbardV252";
import { drawPaintedUserHunterLayerV251 } from "./userHunterPartCanvasV251";
import { huntStructuralBarrierV94 } from "./systems/huntStructuralBarrierV94";
import { companionCloseCombatKitV27, companionCloseCombatLabelV27 } from "./systems/companionCloseCombatV27";
import { HUNT_TACTICAL_LABELS_V25, type HuntTacticalOrderV25 } from "./systems/huntTacticalOrdersV25";
import { stepHuntPlasmaLock, type HuntPlasmaLock } from "./systems/huntPlasmaTargeting";
import { resolveWeaponModelGameplay, resolveWeaponModelAttack, normalizeWeaponMechanics,
  isWeaponMechanicsSnapshot, selectWeaponMechanism, tickWeaponMechanics, requestWeaponMechanismFire, interruptWeaponMechanics,
  weaponModelImpactControl, weaponSonicConeContains, resolveWeaponShieldBlock, weaponMechanismMessage, weaponMeleeDeploymentSeconds,
  weaponModelChargeRatio, weaponModelAmmunitionCapacity, weaponModelMeleeWeaponFor, stepWeaponModelProjectileV275,
  applyWeaponBleed, isWeaponBleedSnapshot, tickWeaponBleed,
  type WeaponMechanicsState, type WeaponBleedState } from "./systems/weaponModelGameplay";
import { resolveMimicryProgramV276, normalizeMimicryProfileV276, type MimicryProfileV276 } from "./systems/mimicryProfileV276";
import { huntDeviceReadoutsV276, manageHuntDeviceV276, huntDeviceBlockerLabelV276,
  isHuntDeviceRecoveryLedgerV276, cloneHuntDeviceRecoveryLedgerV276,
  type HuntDeviceReadoutV276, type HuntDeviceActionV276 } from "./systems/huntDeviceRecoveryV276";
import { huntProjectileVisionV276, drawHuntWeaponBurnV276 } from "./systems/huntWeaponEffectsV276";
import { applyWeaponBurnV275, isWeaponBurnSnapshotV275, tickWeaponBurnV275,
  type WeaponBurnStateV275 } from "./systems/phgWeaponBurnV275";
import { cloneLaserMineNetwork, isLaserMineNetworkSnapshot, laserMineGeometryValid, laserMineLinks,
  recoverLaserMine, requestLaserMineThrow, stepLaserMineNetwork, LASER_MINE_TUNING,
  type LaserMineNetworkState, type LaserMineRect, type LaserMineWorld } from "./systems/laserMineNetwork";
import { drawWorldLaserMines, laserMineWorldFor, nativeLaserMineAsset } from "./laserMineRendering";
import { createHuntScoutV1, cloneHuntScoutV1, commandHuntScoutV1, tickHuntScoutV1, damageHuntScoutV1,
  isHuntScoutKindV1, huntScoutCommandMessageV1, HUNT_SCOUT_PROFILES_V1, previewHuntScoutOrderV4,
  type HuntScoutKindV1, type HuntScoutCommandV1, type HuntScoutWorldV1, type HuntScoutStateV1,
  type HuntScoutOrderPreviewV4 } from "./systems/huntScoutV1";
import { isHuntSupportFlightConfigurationV2, cloneHuntSupportFlightConfigurationV2, sameHuntSupportSortieLeaseV2,
  type HuntSupportFlightConfigurationV2, type HuntSupportSortieLeaseV2, type HuntSupportSortieReportV2 } from "./systems/huntSupportFacilitiesV2";
import { HUNT_SUPPORT_ART_V1, type HuntSupportAssetBankV1 } from "./huntSupportArtV1";
import { drawHuntScoutV1 } from "./huntScoutRenderingV1";
import { drawHuntHoundV1, huntHoundCollarMetadataOffsetV4, huntHoundCollarRotationV4 } from "./huntHoundArtV1";
import { stepHuntHoundMotionV4, huntHoundPoseV4, type HuntHoundMotionV4 } from "./huntHoundMotionV4";
import { stepHuntHoundTrackingV4, restoreHuntHoundTrackingV4 } from "./huntHoundTrackingBridgeV4";
import { snapshotHoundTrackingV4, restoreHoundTrackingV4, houndTrackingUiV4,
  type HoundTrackingStateV4, type HoundTrackingUiV4 } from "./systems/houndTrackingV4";
import HuntScoutOrdersV1 from "./HuntScoutOrdersV1";
import HuntScoutTargetV4 from "./HuntScoutTargetV4";
import { beginHuntScoutTargetV4, setHuntScoutTargetPointV4, reselectHuntScoutTargetV4, huntScoutTargetBoundsV4,
  type HuntScoutTargetStateV4, type HuntScoutTargetBoundsV4 } from "./systems/huntScoutTargetV4";
import { huntHoundIdentityV1 } from "./huntHoundCatalogueV1";
import { createFieldGadgetsV1, commandFieldGadgetV1, normalizeFieldGadgetsV1, isFieldGadgetV1,
  type FieldGadgetsStateV1 } from "./systems/fieldGadgetsV1";
import { buildHuntFieldGadgetContextV1, nearestHuntFieldGadgetTraceV1,
  applyHuntFieldGadgetEventsV1, drawHuntFieldGadgetsV1 } from "./huntFieldGadgetBridgeV1";
import { loadGauntletRigPartV141 } from "./systems/gauntletMissionVisualV141";
import { gauntletFrontArmMatrixV145, gauntletRigColorsV139, isGauntletRigSpriteV139 } from "./systems/gauntletRigSpritesV139";
import { createCorpseDiscoveryV112, stepCorpseDiscoveryV112, restoreCorpseDiscoveryV112,
  corpseDiscoveryReactionV112, corpseZoneFearV112, animalCorpseResponseV112,
  type CorpseDiscoveryStateV112, type DiscoveryActorV112 } from "./systems/corpseDiscoveryV112";
import { drawDiscoverySignalV112 } from "./discoverySignalsV112";
import { MEDICOMP_PHASE_SECONDS_V270, sampleMedicompV270, solveMedicompRigV270, drawMedicompV270,
  medicompPainCueCrossedV270 } from "./systems/medicompPresentationV270";
import { appendHuntBloodV270, createHuntBloodBurstV270, stepHuntBloodV270, drawHuntBloodV270, huntBloodProfileV270,
  type HuntBloodParticleV270 } from "./systems/huntBloodV270";
import { describeSuspendedCorpseV270, drawSuspendedCorpseV270, drawArticulatedTrophyV270,
  drawRiggedCampaignTrophyV270, drawFlayedHumanBodyV270, HUMAN_SKULL_ART_V270,
  huntCorpseRenderPassV277, type HuntCorpseRenderPassV277 } from "./systems/huntRitualPresentationV270";
import { boardingArtRuntimeUrlsV16, drawBoardingMechanismsV16 } from "./shipBoardingArtV16";
import { boardingArtRuntimeUrlsV17, drawBoardingAtmosphereV17, drawBoardingCaptivesV17 } from "./shipBoardingArtV17";
import { boardingBreachRegionsV17 } from "./systems/shipBoardingAtmosphereV17";
import { planBoardingCaptiveProtectionV17, type BoardingProtectionContextV17 } from "./systems/shipBoardingProtectionV17";
import type { ShipBoardingDeckV1 } from "./systems/shipBoardingV1";
import { describeHuntSuspensionV271, solveHuntSuspensionRigV271, drawHuntSuspensionV271 } from "./systems/huntSuspensionPresentationV271";
import { sampleHuntCameraShakeV272 } from "./systems/huntCameraFeedbackV272";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  DIFFICULTY_BY_ID,
  GEAR_BY_ID,
  HUNT_HONOR_CODE,
  WEAPON_BY_ID,
  MISSIONS,
} from "./data";
import { cloakDisturbanceSecondsV1, cloakDisturbanceVisibilityV1, defenselessKillViolationV1,
  isArmorBreakPillarV1, isDefenselessHumanV1, stepCloakDisturbanceV1 } from "./systems/huntCodeV1";
import { defaultSave } from "./save";
import { getHuntFacePerformance, triggerHuntFaceCue, pulseHunterMask, transitionHunterCloak, sampleHunterCloak, sampleHuntFace, attachHuntVocalReceipt, clearHuntFacePerformance, setHuntFaceIntent, releaseHuntFaceVoice, bindHunterMask, clearHunterMask, sampleHunterMask, adoptHunterMaskFlash } from "./huntFacePerformance";
import { trophyHuntVisualForDefinitionId } from "./trophyVisualRegistry";
import FieldPackV112 from "./FieldPackV112";
import { useHuntFieldAudioV275 } from "./HuntFieldAudioContextV275";
import HuntMimicryControlsV275 from "./components/HuntMimicryControlsV275";
import { createMimicryTrapV275, stepMimicryTrapV275, cloneMimicryTrapV275,
  restoreMimicryTrapV275, isMimicryTrapV275, mimicryTrapActiveV275, mimicryClipV275,
  availableMimicryClipsV275, MIMICRY_CLIPS_V275, MAX_MIMICRY_TRAPS_V275,
  type MimicryTrapAudioV275, type MimicryAnchorV275 } from "./systems/mimicryTrapsV275";
import { DEFAULT_MIMICRY_PROGRAM_V275, cloneMimicryProgramV275,
  normalizeMimicryProgramV275, type MimicryProgramV275 } from "./systems/mimicryProgramV275";
import { createMimicryAudioV275 } from "./systems/mimicryAudioV275";
import { createMimicryPreviewV277, type MimicryPreviewStateV277 } from "./systems/mimicryPreviewV277";
import { drawDeviceSpriteV275 } from "./systems/deviceSpriteV275";
import { mimicryLandingV275, mimicryFlightCollisionV275, settleDeviceV275 } from "./systems/mimicryPlacementV275";
import { createMotionDetectorV275, stepMotionDetectorV275, cloneMotionDetectorV275,
  restoreMotionDetectorV275, motionDetectorActiveV275, type MotionDetectorV275 } from "./systems/motionDetectorV275";
import {drawFieldStashesV112} from "./fieldStashRenderingV112";
import {carriedFieldSpecimensV112,moveFieldSpecimenV112,fieldStashCanTakeV112,stepFieldStashesV112,fieldStashGeometryValidV112} from "./systems/fieldStashV112";
import { stepCarcassTransportV277 } from "./systems/carcassTransportV277";
import { ownsFieldToolV111 } from "./systems/fieldToolsV111";
import { applyAnatomyDamageV112, anatomyIntegrityV112 } from "./systems/anatomyHarvestV112";
import { carcassSupportsForWorldV112, carcassSupportAccessibleV112, carcassFitsSocketV112, carcassGeometryV112, CARCASS_HANG_DROP_V112 } from "./systems/carcassSupportsV112";
import { fieldLoadV112, harvestInventoryForV112, tryCarrySpecimenV112, HARVEST_DEPOT_LIMIT_V112, flayingToolWorkMultiplierV112, toolConditionAfterUsesV112 } from "./systems/harvestInventoryV112";
import { trophyHarvestPoint, trophyHarvestSourceForDrop, trophyHarvestInReach,
  SECONDARY_TROPHY_REACH, APEX_TROPHY_REACH } from "./systems/trophyHarvestV111";
import { drawEnvironmentProp } from "./environmentPropDrawing";
import { ExplorationMap } from "./ExplorationMap";
import FirstHuntGuide from "./FirstHuntGuide";
import HuntFieldGuideV112 from "./HuntFieldGuideV112";
import { HuntHeldControls, type HuntHoldSource } from "./huntHeldControls";
import { ADULT_HYDRA_ATLAS, adultHydraBileOrigin, adultHydraCue, adultHydraBurnAttachmentV276, drawAdultHydra, hydraAttackMotion, type HydraMotionEvent, type HydraSurfaceEvent } from "./systems/adultHydraSprite";
import { HydraBossSignature, HydraCombatHeads } from "./HydraHeadArchive";
import { disabledHydraAttacks, hydraAttackAvailable, initialHydraVitals, strikeHydraHead, validHydraVitals, type HydraHead, type HydraVitals } from "./systems/hydraHeads";
import { HuntFieldEdge, HuntFieldReadout, HuntGlyph, HuntWeaponIcon } from "./HuntFieldHud";
import { drawSanctumPulse, type SanctumPulse } from "./sanctumPulse";
import HuntCanopyHudV112 from "./HuntCanopyHudV112";
import HuntRitualMeterV112 from "./HuntRitualMeterV112";
import accessStyles from "./HuntAccessibilityV112.module.css";
import {normalizeHuntAccessibilityV112,DEFAULT_HUNT_GAMEPAD_V112,stepHoldTogglesV112,stepRitualAssistV112,freshRitualAssistV112,
  type HuntAccessibilityV112,type HoldToggleStateV112,type RitualAssistStateV112,type RitualAssistEventV112} from "./systems/huntAccessibilityV112";
import { missionOpeningV78, missionActionTextV78 } from "./missionOpeningV78";
import presentationStyles from "./HuntCanvas.module.css";
import { createHuntAnnouncementQueueV78, enqueueHuntAnnouncementV78, advanceHuntAnnouncementQueueV78,
  type HuntAnnouncementQueueV78, type HuntAnnouncementPriorityV78 } from "./huntAnnouncementQueueV78";
import HuntRitesMenuV77 from './HuntRitesMenuV77';
import {createRitesOfHuntV77,registerRitePreyV77,startHuntRiteV77,stepHuntRiteV77,discoverHuntRiteV77,riteOperationSecondsV77,
  type RitesOfHuntV77,type HuntRiteActionV77} from './systems/ritesOfHuntV77';
import {huntRitesRunIdV77,riteRuntimeContextV77,restoreRitesRuntimeV77,followRiteCorpseAnchorsV77,
  riteWitnessCanSeeV77,riteLineOfSightV77,reactToRiteWitnessV77,huntRiteMenuSnapshotV77,type HuntRiteMenuSnapshotV77} from './systems/huntRitesRuntimeV77';
import { createFirstHuntLearning, observeFirstHunt, firstHuntHint, type FirstHuntObservation, type FirstHuntHint } from "./systems/firstHuntGuide";
import { drawPilotBackdrop, drawPilotPlatform, drawPilotDevices } from "./pilotRendering";
import { PilotExplorationMap } from "./PilotExplorationMap";
import { IceExplorationMap } from "./IceExplorationMap";
import { ExpansionExplorationMap } from "./ExpansionExplorationMap";
import { drawExpansionRegionDevices, EXPANSION_DEVICE_TEXTURE_PATHS, type ExpansionDeviceTextures } from "./expansionExplorationRendering";
import { drawIceRegionBackdrop, drawIceRegionPlatform, drawIceRegionDevices, ICE_REGION_TEXTURE_PATHS, type IceRegionTextures } from "./iceExplorationRendering";
import { ICE_MISSION_ID, iceExplorationHint } from "./systems/iceExplorationRegion";
import { isExpansionExplorationMission } from "./systems/expansionExplorationRegions";
import { applyExplorationWorld, discoverExplorationRooms, interactWithExplorationRegion, explorationRegionHint } from "./systems/explorationRegions";
import { huntCustomLevelBindingV1, huntCustomLevelResumeIssueV1, resolveHuntWorldV1,
  type HuntCustomLevelBindingV1, type HuntCustomLevelV1 } from "./systems/huntCustomLevelV1";
import { createHuntAuthoredRuntimeV1, huntAuthoredAssetsV1, huntAuthoredObjectiveAvailableV1,
  huntAuthoredReadyForExtractionV1, stepHuntAuthoredObjectivesV1, type HuntAuthoredRuntimeV1,
  type HuntAuthoredActorV1 } from './systems/huntAuthoredObjectivesV1';
import { authoredActorSpriteV1, drawHuntAuthoredSceneV1, drawHuntAuthoredSpriteV1,
  type HuntAuthoredImageBankV1 } from './huntAuthoredSceneV1';
import { drawHuntCustomBackdropV1 } from "./huntCustomBackdropV1";
import { drawShipBoardingInteriorV5 } from "./shipBoardingInteriorDrawV5";
import { shipPressureNetworkV8, shipPressureAtWorldX_V8 } from "./systems/shipPressureNetworkV8";
import { snapshotBoardingTerrainV12, type ShipBoardingTerrainSnapshotV12 } from "./systems/shipBoardingContinuityV12";
import { drawTrophyWallCreatureV6 } from "./trophyWallCreatureV6";
import { shipBoardingFixtureArtV5 } from "./shipBoardingInteriorArtV5";
import { createHuntBossMotionStateV1, createHuntEscortStateV1, huntEscortHoldProgressV1, stepHuntBossMotionV1,
  stepHuntEscortV1, type HuntBossMotionPhaseV1, type HuntBossMotionStateV1, type HuntEscortEventV1,
  type HuntEscortStateV1 } from "./systems/huntCustomRuntimeV1";
import { createHuntTerrainStateV1, huntTerrainEnemyBarriersV1, huntTerrainHoldBodyV1, stepHuntTerrainV1, type HuntTerrainStateV1 } from "./systems/huntCustomRuntimeV1";
import { drawHuntTerrainPrimitivesBackV1, drawHuntTerrainPrimitivesFrontV1 } from "./huntTerrainPrimitivesDrawV1";
import { HOMEWORLD_HUNT_MOUNT_TUNING_V1, createHomeworldHuntMountStateV1, homeworldHuntChargeHitsV1,
  homeworldHuntMountMessageV1, homeworldHuntMountPoseV1, homeworldHuntMountZoneAtV1, stepHomeworldHuntMountV1,
  type HomeworldHuntMountStateV1 } from "./systems/homeworldHuntMountV1";
import { drawHuntCustomBossUnderlayV1, drawHuntCustomBossWaterOverlayV1, drawHuntCustomConvoyV1, drawHuntCustomCoverV1,
  drawHuntCustomGroundV1, drawHuntCustomHazardBedV1, drawHuntCustomHoldZoneV1, drawHuntCustomLedgeV1,
  drawHuntCustomPillarV1, drawHuntCustomWaterV1 } from "./huntCustomMaterialsV1";
import { defaultExplorationProgress, normalizeExplorationProgress, mergeExplorationProgress, explorationBonuses, isExplorationMission, explorationForMission } from "./systems/explorationProgress";
import { OSERIS_VERTICAL_BOUNDS, PILOT_MISSION_ID, targetOserisCameraY } from "./systems/metroidvaniaPilot";
import { resolvePlatformMotion, overlapsSolidPlatform, type PlatformMotionResult } from "./systems/platformCollision";
import {
  attachCanopySwingV112, canopySupportReachableV112, canopySwingPointV112,
  isCanopySwingSnapshotV112, releaseCanopySwingV112, selectCanopyEntrySupportV112,
  stepCanopySwingV112, type CanopySwingV112,
} from "./systems/canopyTraversalV112";
import { solveCanopyGripRigV112 } from "./systems/canopyGripPresentationV112";
import { canopyNavigationV112, type CanopyNavigationV112 } from "./systems/canopyNavigationV112";
import { describePreparedCorpseV112, drawPreparedCorpseV112, huntFieldWorkReachableV112,
  describeHuntFieldWorkV112, solveHuntFieldWorkRigV112,
  type HuntFieldWorkV112 } from "./systems/huntFieldPresentationV112";
import { describeHuntFieldWorkV272, solveHuntFieldWorkRigV272, drawHuntFieldWorkV272,
  huntFieldWorkCutEventsV272 } from "./systems/huntFieldworkPresentationV272";
import { drawFlexibleCanopySupportV112, drawCanopyRestSurfaceV112, drawCanopyNavigationMarkersV112 } from "./systems/canopySupportRendererV112";
import { advancePredatorLeapMotion, interruptPredatorLeap, predatorLeapPreview, predatorLeapState, updatePredatorLeap, type PredatorLeapWorld } from "./systems/predatorLeapHunt";
import { samplePredatorLeapPose, solvePredatorLeapRig } from "./hunterLeapPose";
import { drawPredatorLeapPreview } from "./predatorLeapCanvas";
import { freshJumpAssistState, stepJumpAssist, predictLandingWithinBuffer, type JumpAssistState, type JumpAssistResult } from "./systems/jumpAssist";
import { discoverWorldScreen, normalizeVisitedScreenIds } from "./systems/explorationMap";
import {
  HUNTER_RIG_CANVAS,
  multiplyAffine,
  relativeBoneMatrix,
  solveHunterRig,
  type AffineMatrix,
  type HunterRigBoneId,
  type HunterRigFrame,
  type HunterRigInput,
  type HunterRigPose,
  type RigPoint,
} from "./hunterRig";
import {
  hunterArmorPlate,
  HUNTER_BODY_PART_BONES,
  HUNTER_BODY_PART_IDS,
  HUNTER_EQUIPMENT_V3,
  HUNTER_GAUNTLET_HINGE,
  hunterBodyPartHasNet,
  hunterBodyFullPath,
  hunterBodyPartPath,
  hunterBodyPartPlacement,
  hunterDreadPath,
  hunterMaskRigPath,
  hunterMaskRigPlacement,
  hunterNetPartPath,
  hunterWristbladeRegistrationMatrix,
  type HunterBodyPartId,
} from "./hunterVisuals";
import { hunterNativeArmorAsset } from "./hunterNativeOutfits";
import { hunterNativeAccessoryForCutSource, hunterNativeAccessorySourceTransform,
  hunterNativeAccessoryTransform, loadHunterNativeAccessory } from "./hunterNativeAccessories";
import { hunterBodyPartColorV62, hunterBodyPartClipV62, type HunterLayerPlacement } from "./hunterHeadArtV62";
import { HUNTER_DREAD_SOURCE_ROOT as HUNTER_DREAD_ROOT, solveHunterDreadsV63, solveHunterSideDreadsV145, stepHunterDreadsV63, type HunterDreadDriveV1 } from "./hunterDreadsV63";
import { chromaticCanvasSourceV113 } from "./hunterChromaticCanvasV113";
import { decalCanvasSourceV133 } from "./decalCanvasV133.ts";
import type { YautjaDecalZoneV133 } from "./yautjaDecalsV133.ts";
import { maskChromaticsForAppearanceV131, type ChromaticChannelV113 } from "./hunterChromaticsV113";
import {
  ageTracks,
  DEFAULT_AI_CONFIG,
  GUARDIAN_ADAPTATION,
  advanceScentField,
  calculateLineOfSightOcclusion,
  createAiBrain,
  createBossMechanicState,
  createHuntTrap,
  createScentNode,
  createTrackMark,
  perceivedNoise,
  receiveAiAlert,
  resolveHunterWeaponAttack,
  resolveHunterSplashDamage,
  resolveAiCoordinationFaction,
  resolveAiMovementLeash,
  sampleScentAt,
  sampleTracksAt,
  sampleWind,
  stepAiBrain,
  stepBossMechanics,
  describeBossAudioDecoy,
  stepHuntTrap,
  stepMudState,
  stepRegularAttackTelegraph,
  stepSmartDiscFlight,
  sweptProjectileImpactTime,
  hunterWeaponIsCarried,
  hunterWeaponUsesHandAim,
  hunterWeaponUsesWristAim,
  hunterWeaponImpactControl,
  type AiBrain,
  type AiCoordinationGroup,
  type BossEffectKind,
  type BossMechanicState,
  type HunterProjectileRecovery,
  type HuntTrap,
  type MudState,
  type NoiseEvent,
  type ScentNode,
  type TrackMark,
} from "./systems/huntSystems";
import {
  createArsenalRuntime,
  effectiveArmorStats,
  effectiveGearStats,
  effectiveWeaponStats,
  removeGearEffect,
  tickArsenalRuntime,
  stepArsenalFieldGadgetsV1,
  useGearSlot as activateArsenalGearSlot,
  type ArsenalRuntimeState,
  type GearEffectEvent,
} from "./systems/arsenal";
import {
  HUNT_MELEE_DODGE_INVULNERABILITY_SECONDS,
  HUNT_MELEE_EXECUTION_HEALTH_RATIO,
  canHuntMeleeHitTarget,
  canHuntMeleeParry,
  cancelHuntMeleeAttack,
  consumeHuntMeleeParry,
  createHuntMeleeState,
  currentHuntMeleeAttack,
  huntMeleeDodgeVelocity,
  huntMeleeComboLengthV275,
  huntMeleeLungeVelocityV275,
  huntMeleeHitboxOverlaps,
  isHuntMeleeDodgeInvulnerable,
  huntMeleeMovementMultiplier,
  huntMeleePhaseLabel,
  huntMeleeStaminaMultiplier,
  normalizeHuntMeleeState,
  registerHuntMeleeTargetHit,
  requestHuntMeleeAttack,
  requestHuntMeleeDodge,
  requestHuntMeleeParry,
  requestHuntMeleeRiposte,
  requestHuntMeleeTechniqueAttack,
  resolveHuntMeleeHitbox,
  stepHuntMeleeCombat,
  stepHuntMeleeVerticalReaction,
  type HuntMeleeState,
  type HuntMeleeTechniqueKind,
} from "./systems/huntMeleeCombat";
import {
  createDropShipArrival,
  createTrophyRitual,
  createTrophyVictory,
  dropShipVisual,
  isTrophyExtractionProtected,
  stepDropShip,
  stepTrophyRitual,
  stepTrophyVictory,
  trophyRitualProgress,
  trophyRitualMeterV112,
  trophyRitualReadyRemaining,
  trophyVictoryPose,
  TROPHY_RITUAL_TIMING,
  DROP_SHIP_TIMING,
  type DropShipState,
  type TrophyRitualAction,
  type TrophyRitualState,
  type TrophyVictoryState,
} from "./systems/trophyRitual";
import { huntRetreatRefusalV1, physicalHuntRetreatCompletedV1, huntRetreatCheckpointValidV1 } from "./systems/huntRetreatV1";
import { boardHuntCaptureV2, createHuntCaptureRuntimeV2, huntCaptureTickV2, HUNT_CAPTURE_REACH_V2,
  normalizeHuntCaptureRuntimeV2, readHuntCaptureConfigV2, recordHuntCaptureNetV2, secureHuntCaptureV2,
  type HuntCaptureRuntimeV2, type HuntCaptureResultV2, type ReserveCaptureExpeditionConfigV2 } from "./systems/huntCaptureV2";
import { reserveCaptureActorStatsV2, reserveCaptureCheckpointValidV2, reserveCaptureExpeditionSceneV2 } from "./systems/reserveCaptureExpeditionV2";
import { reserveCaptureDefinitionV2, type ReserveCaptureProfileV2 } from "./systems/reserveCaptureCatalogueV2";
import { huntCaptureHeavyPiecesV2, readHuntCaptureReturnV2 } from "./systems/huntCaptureReturnV2";
import { decodeHuntCaptureNativeCheckpointV2 } from "./systems/huntCaptureCheckpointCodecV2";
import {
  normalizePreyContinuityV1, preyContinuityFromContactV1, preyContinuityEnabledV1, preyEncounterPositionV1,
  stepPreyFlightV1, validPreyFlightV1, type PreyContinuityV1, type PreyFlightV1,
} from "./systems/huntPreyContinuityV1";
import {
  intersectorRouteForPreyR4, lastSeenPreyAfterRouteR4, preySectorLabelR4,
  oldPreyEvidenceScanR4, OLD_PREY_EVIDENCE_ID_R4,
} from "./systems/huntPreyIntersectorR4";
import { drawMudFootstep, drawWorldHazard } from "./worldHazardRendering";
import { drawAcheronRefraction } from "./acheronRefraction";
import { canReadHeritageFieldMarkerV152, heritageFieldMarkerV152, type HeritageFieldMarkerV152 } from "./systems/heritageFieldV152";
import type { HeritageFieldReadingV152, HeritageFieldRouteV152 } from "./systems/heritageV152";
import {
  hazardPhaseAt,
  isHazardActive, fieldEdgeAtPlayer, type FieldEdgeHazard,
  resolveNearestSafeGroundX,
  safeObjectiveGroundPositions,
  safeCheckpointPositions,
  worldBlueprintFor,
  type TrackSurface,
  type WorldBlueprint,
  type WorldClimbable,
  type WorldPlatform,
} from "./systems/worldBlueprints";
import {
  backgroundPathForBiome,
  getWorldScreenAtX,
  worldScreensFor,
  type WorldScreenSector,
} from "./worldScreens";
import {
  getV6Visual,
  resolveV6TrophyVisualId,
  V6_MISSION_VISUALS,
  type V6VisualId,
} from "./v6Visuals";
import {
  ENEMY_V7_BY_ID,
  enemyV7ForId,
  enemyV7ForWave,
  enemyV7IdsForMission,
  isEnemyV7RosterEncounter,
  type EnemyV7Id,
} from "./enemyRosterV7";
import {
  ECOLOGY_V8_BOSS_ENEMY_IDS,
  ecologyV8EnemyForId,
  type EcologyV8EnemyDefinition,
} from "./ecologyV8";
import {
  createEcologyEncounterDeck,
  ecologyEncounterEnemyAt,
  ecologyV8RuntimeProfile,
} from "./ecologyEncounterV8";
import { enemyTrophyGameplayForEnemyId } from "./enemyTrophyGameplayV18";
import { controlActionShortcut } from "./controlBindingLabels";
import {
  DEFAULT_CONTROL_BINDINGS,
  matchingControlActions,
  type ControlActionId,
  type ControlBindings,
} from "./systems/controlBindings";
import {
  isBoundedJsonValue,
  type JsonObject,
} from "./systems/activeHuntSave";
import {
  cullEnvironmentDecorPlacements,
  environmentDecorPlacementsForMission,
  environmentGameplayPropForGeometryId,
  CINDER_FALLEN_HUNTER_MARKER_V19,
  environmentPropRuntimeUrlsForSector,
  type EnvironmentDecorPropPlacement,
  type EnvironmentPropRuntimeAsset,
} from "./environmentPropRegistry";
import {
  evaluateMissionHonorRules,
  honorRuleEventId,
} from "./honorRules";
import type { GameSfxId, GameMusicContext } from "./sound";
import {
  ACHERON_SIGNAL_LABELS,
  ACHERON_VACUUM_MISSION,
  acheronReceivedSignal,
  applyGuardianArenaCollapse,
  guardianArenaView,
  GUARDIAN_ARENA_MAX_SECONDS,
  type AcheronSignal,
  type AcheronSignalKind,
} from "./systems/acheronVacuum";
import { huntFieldWorkSoundsV112 } from "./systems/huntFieldFeedbackV112";
import { shipProfileAssetPath, type ShipId } from "./shipCatalogue";
import { ARRIVAL_COMPLETION_ART, ARRIVAL_SPRITES, carrierArtForShip } from "./systems/planetArrivalArt";
import { POD_DESTRUCTION_ART, POD_DESTRUCTION_SPRITES } from "./systems/planetArrivalPodArt";
import { arrivalSurfaceShipGeometry } from "./systems/planetArrivalSpatial";
import { PLANET_ARRIVAL_ART } from "./systems/planetArrival";
import { wolfCastleRuntimeAsset } from "./systems/wolfCastleRuntimeArt";
import {
  HUNT_POD_RECOVERY, commandHuntPodRecovery, huntPodAnchors, huntPodSafety, huntPodSafetyText,
  huntPodRecoveryPersistenceKey, stepHuntPodRecovery, type HuntPodSafetyInput, type HuntPodSafety,
} from "./systems/huntPodRecovery";
import { acolyteBracerAppearanceV24, type AcolyteBracerV24 } from "./systems/companionBracerV24";
import {
  DEFAULT_PLAN, expeditionMember, expeditionMemberIds, expeditionMemberAppearance, expeditionMemberLoadout,
  normalizePlanetInsertionPlan, planetInsertionPressure, samePlanetInsertion,
  type ExpeditionMemberId, type PlanetInsertionPlan,
} from "./systems/planetInsertion";
import { companionWardrobeAppearanceV21, companionWardrobeForV21,
  isOriginalYautjaWardrobeEligibleV21, normalizeCompanionWardrobeStyleV21,
  type CompanionWardrobeRecordV21 } from "./systems/companionWardrobeV21";
import { combineCompanionCombatBonusesV251 } from "./systems/companionCombatBalanceV251";
import type { VerifiedLoyaltyCombatV26 } from "./systems/companionLoyaltyMasteryBridgeV26";
import { companionMasteryCombatV22, companionMasterySnapshotV22, isCompanionMasteryEligibleV22,
  type CompanionMasteryCombatV22, type CompanionMasteryRecordV22,
  type CompanionMasterySnapshotV22 } from "./systems/companionMasteryV22";
import { cadetTrainingDoctrineV23, isCadetDrillV23,
  type CadetTrainingRecordV23, type CadetDrillSpecialtyV23 } from "./systems/companionTrainingV23";
import {
  aidHuntCompanion, beginHuntCompanionBoarding, canAidHuntCompanion, cloneHuntInsertion,
  completeHuntCompanionBoarding, createHuntInsertion, huntInsertionLineOfSight, huntInsertionOutcome, huntInsertionPatrols,
  evaluateCompanionMeleeV27, hurtHuntCompanion, missingHuntCompanions, restoreHuntInsertion, stepHuntCompanions,
  type HuntCompanion, type HuntInsertionState,
} from "./systems/huntInsertion";
import { hunterFarGreaveColorPieceV178, chromaticsForPieceV146, lightColorV146, type HunterPieceIdV146 } from "./hunterPiecesV146";
import { hunterLaserEmitter, hunterLaserHex, hunterLaserRays } from "./hunterLaserOptics";
import { camouflageVisibilityV146, heavyHitPieceV146, missionWearV146, wearFilterV146, type CustomizationV146, type HunterMarkIdV146, type SkinPatternIdV146 } from "./systems/hunterCustomizationV146";
import { armorWearCanvasV172, armorWearPieceIsWornV172, type ArmorWearV172 } from "./hunterArmorWearV172";
import { markColorV146, markLayerV146, markStrokesV146 } from "./hunterMarksArtV146";
import { HUNTER_SKIN_FILTERS_V114 } from "./hunterPaletteFiltersV114";
import { SKIN_PATTERN_OPACITY, SKIN_PATTERN_TILE_SIZE, skinPatternPaint, type SkinPatternColors } from "./hunterSkinPatterns";
import {
  HOUND_MARK_SECONDS_V147, HOUND_TARGET_RANGE_V147, createHoundFieldV147, damageHoundFieldV147, houndHuntReportFromFieldV147,
  houndOrderModeV147, houndOrdersV147, issueHoundOrderV147, issueHoundLeashV1, houndStickOrderV147, nextHoundOrderV147,
  killHonorV147, pickHoundTargetV147, restoreHoundFieldV147, restoreHoundMarkV147,
  retainHoundInjuryV147, snapshotHoundFieldV147,
  type FieldPreyV147, type HoundAptitudeV147, type HoundMarkV147, type HoundOrderIdV147,
  type HoundFieldSnapshotV147, type HoundFieldV147, type HoundV147, type KillSourceV147,
} from "./systems/huntingHoundsV147";
import { HOUND_LEASH_V1, constrainHoundLeashHandV1, isHoundLeashSegmentClearV1, reanchorHoundLeashV1, resizeHoundLeashV1,
  type HoundLeashEnvironmentV1 } from "./systems/houndLeashV1";
import { drawHoundLeashV1, houndCollarOffsetV1 } from "./houndLeashRenderingV1";
import { BRECHE_HOUND_ID_V147, FIELD_HOUND_SPRITE_V147, houndCatalogueEntryV147, type HoundCatalogueEntryV147 } from "./systems/houndKennelV147";
import { renderAnimalAppearance } from "./animalAppearanceCanvas";
import { biomaskZoneColorsV148, pieceCanvasSourceV148, pieceZoneColorsV148 } from "./hunterPieceZonesV148";
import { casterZoneColorsV188 } from "./hunterCasterColorsV188";
import { HuntWristcomp } from "./HuntWristcomp";
import {
  EMPTY_WRISTCOMP, WRISTCOMP_SCAN, changeWristcompPin, isWristcompState, recordWristcompReading,
  surveyWristcompTrack, type WristcompEntry, type WristcompState,
} from "./systems/huntWristcomp";
import { BOARDING_CAPTIVE_DEFINITIONS_V10, boardingCaptiveWitnessV10,
  freeBoardingCaptiveV10, hurtBoardingCaptiveV12, stepBoardingCaptivesV10, validBoardingCaptivesV10,
  type BoardingCaptiveActorV10 } from "./systems/shipBoardingCaptivesV10";
import {
  boardingNativePassengerOnDeckV13, boardingNativePassengerStatusV13, boardingNativePhysicalV13,
  commandBoardingNativePassengersV13, projectBoardingNativeEscapeV13,
  type BoardingNativeInputV13, type BoardingNativeReturnRequestV13, type BoardingNativeSessionV13,
} from "./systems/shipBoardingNativeSessionV13";
import { boardingNativePressureExposureV13, stepBoardingNativeSystemsV13 } from "./systems/shipBoardingNativeSystemsV13";
import { validBoardingNativeSessionV13 } from "./systems/shipBoardingNativeResumeV13";
import type { BoardingEscapeStateV2 } from "./systems/shipBoardingResolutionV2";
import type {
  DifficultyId,
  ExplorationProgress,
  GearId,
  HunterAppearance,
  HonorEvent,
  Loadout,
  MissionDefinition,
  MissionResult,
  PlayerInventory,
  TrophyClaim,
  TrophyPartId,
  TrophyQuality,
  WeaponId,
} from "./types";

// ---------------------------------------------------------------------------
// Public contract
// ---------------------------------------------------------------------------

interface HuntCanvasProps {
  /** Frozen campaign recovery; standard injuries never remove essential actions. */
  playerRecoverySpeedV1?: number;
  /** Opted-in consequences, frozen with the same campaign departure. */
  playerInjuryModeV1?: PlayerInjuryModeV1;
  /** Only the campaign host can enable injury recording; exercises stay protected. */
  playerTraumaEnabledV1?: boolean;
  firstHuntGuideEnabled?: boolean;
  /** A host overlay freezes the same live simulation and persists it; release never auto-resumes. */
  externallyPaused?: boolean;
  mission: MissionDefinition;
  /**
   * Hosts authored terrain instead of the mission's campaign world. The mission
   * stays the source of waves, boss, objectives and text. Frozen at mount;
   * validate with validateHuntCustomLevelV1 before passing it.
   */
  customLevel?: HuntCustomLevelV1 | null;
  /** One source-owned capture expedition. It cannot settle the model mission. */
  reserveCaptureV2?: ReserveCaptureExpeditionConfigV2;
  /** V10: specifically authored ORIGINAL people instantiated in THIS mission,
   * not a narrative list retrofitted at the extraction screen. */
  boardingCaptivesV10?: readonly BoardingCaptiveActorV10[];
  /** V13: retain this same simulation through the decision and physical return. */
  nativeBoardingV13?: boolean;
  /** Authored mechanism positions, frozen with this hull; presentation only. */
  boardingDecksV16?: readonly ShipBoardingDeckV1[];
  boardingReturnRequestV13?: BoardingNativeReturnRequestV13;
  boardingInputV13?: BoardingNativeInputV13;
  onBoardingDecisionV13?(event: { report: MissionResult; persistence: HuntPersistencePayload }): void;
  onBoardingStateV13?(session: BoardingNativeSessionV13, paused?: boolean): void;
  onBoardingCheckpointV13?(persistence: HuntPersistencePayload, session: BoardingNativeSessionV13): boolean;
  onBoardingFinishV13?(event: { report: MissionResult; escape: BoardingEscapeStateV2 }): void;
  onBoardingSuspendV13?(): void;
  /** Presence gives the boarding host durable ownership of the outbound hunt. */
  onBoardingHuntCheckpointV14?(persistence: HuntPersistencePayload): boolean;
  onBoardingHuntFinishV14?(report: MissionResult): void;
  encounterRun: number;
  insertionPlan?: PlanetInsertionPlan;
  /** Session identity is renewed when ownership of a suspended hunt is claimed. */
  insertionRunId?: string;
  insertionShipId?: ShipId;
  /** SYS-01: previous encounter's Apex evidence from the same campaign. */
  preyContinuityV1?: PreyContinuityV1 | null;
  /** Owned, consented forged companion bracers for this sortie. */
  companionBracersV24?: readonly AcolyteBracerV24[];
  /** Only verified personal pledges, not the general recruitment roster. */
  loyaltyPledgedIds?: readonly ExpeditionMemberId[];
  /** Mission-bound, separately validated pledge and XP candidate. Unlike
   * direct props, this has passed the real residence/roster/film preflight. */
  loyaltyCombatV26?: VerifiedLoyaltyCombatV26;
  /** Personal outfit snapshot, read only from the current save and frozen for
   * the hunt. No damage, movement, rights or source-locked heroes change. */
  companionWardrobesV21?: readonly CompanionWardrobeRecordV21[];
  /** Save-verified earned skill snapshots, also frozen for a resumed hunt. */
  companionMasteryV22?: readonly CompanionMasteryRecordV22[];
  companionTrainingV23?: readonly CadetTrainingRecordV23[];
  loadout: Loadout;
  inventory: PlayerInventory;
  difficulty: DifficultyId;
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  appearance: HunterAppearance;
  heavyWearV146?: CustomizationV146["heavyWear"];
  /** Cosmetic-only wrist model chosen before mission entry; never a combat stat. */
  gauntletVariantId?: string;
  /** V147: hunting hound chosen at the kennel (ready only); frozen for the hunt. */
  houndV147?: HoundV147 | null;
  /** Campaign-owned departure stocks; absent only for the historical V1 path. */
  supportSortieV2?: HuntSupportFlightConfigurationV2;
  fieldSupplyFlightV3?: FieldSupplyFlightV3;
  reducedGore: boolean;
  screenShake: boolean;
  highContrastVision: boolean;
  createYautjaVocalAudio?: YautjaVocalFactory;
  createSceneAudio?: () => import("./systems/sceneAudio").GameSceneAudio | null;
  /** Validated campaign captures, frozen when this hunt starts. */
  mimicryCompletedV275?: readonly string[];
  mimicryProfileV276?: MimicryProfileV276 | null;
  onPersistMimicryProgramV276?: (program: MimicryProgramV275) => boolean;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  explorationProgress?: ExplorationProgress;
  onExplorationProgress?(progress: ExplorationProgress): void;
  heritageFieldRoute?: HeritageFieldRouteV152 | null;
  onHeritageFieldReading?(reading: HeritageFieldReadingV152): { ok: boolean; message: string };
  onFinish(result: MissionResult): void;
  onAbort(result: MissionResult): void;
  /** Actual pressure/door state at the end of a successful boarding, for a
   * scene-local evacuation handoff. NOT written as a second campaign save. */
  onBoardingTerrainV12?(snapshot:ShipBoardingTerrainSnapshotV12):void;
  resumeSnapshot?: JsonObject | null;
  resumeRetryCheckpoint?: JsonObject | null;
  onPersistHunt?(payload: HuntPersistencePayload): void | boolean;
  onSuspendHunt?(payload: HuntPersistencePayload): void;
  onInvalidateHunt?(report?: HuntSupportSortieReportV2, fieldSupplies?: FieldSupplyReportV3): void;
  onResumeFailure?(): void;
  /** V155: Hardcore chronicle. A death is final: no retry, no relay, no abandon. */
  hardcore?: boolean;
  /** V155: called once when a Hardcore hunter dies, before the hunt sidecar is invalidated. */
  onHardcoreDeath?(): void;
  /**
   * A host that ends the run itself (a war alarm lockdown) changes this number: every change after
   * mount requests the same abandon as the pause menu, so `onAbort` receives the usual result.
   */
  hostAbortRequest?: number;
  /**
   * Hosted levels with an `escort`: called with the escort state whenever it changes
   * (checkpoint, hit, hold progress, completion, failure), on the hunt's own clock.
   * The same state is mirrored on the hunt root as `data-hunt-escort-*` attributes.
   */
  onCustomEscortV1?(state: HuntEscortStateV1, events: readonly HuntEscortEventV1[]): void;
}

export interface HuntPersistencePayload {
  snapshot: JsonObject;
  retryCheckpoint: JsonObject | null;
  elapsed: number;
}

// ---------------------------------------------------------------------------
// Runtime model
// ---------------------------------------------------------------------------

type Action =
  | "left"
  | "right"
  | "up"
  | "down"
  | "jump"
  | "leap"
  | "melee"
  | "weapon"
  | "weaponOne"
  | "weaponTwo"
  | "weaponNext"
  | "aim"
  | "mask"
  | "vision"
  | "maskFlash"
  | "yautjaClick"
  | "yautjaGrowl"
  | "yautjaRoar"
  | "scan"
  | "wristcompTrack"
  | "cloak"
  | "heal"
  | "gearOne"
  | "gearTwo"
  | "interact"
  | "podSelfDestruct"
  | "houndOrder"
  | "pause";

type HuntPhase =
  | "tracking"
  | "target"
  | "trophy"
  | "extraction"
  | "dead"
  | "finished";

type EnemyKind = "human" | "beast" | "yautja";

interface Vec2 {
  x: number;
  y: number;
}

type Platform = WorldPlatform;
type ClimbZone = WorldClimbable;

const CLIMB_TRAVERSAL = {
  releaseSeconds: 0.24,
  transferBufferSeconds: 0.38,
  minimumGripStamina: 8,
  rigidLaunchSpeed: 360,
  flexibleLaunchSpeed: 420,
} as const;

const MEDICOMP_PHASE_SECONDS = MEDICOMP_PHASE_SECONDS_V270;
const MEDICOMP_INTERRUPTING_ACTIONS: readonly Action[] = [
  "left", "right", "up", "down", "jump", "leap", "melee", "weapon", "weaponOne", "weaponTwo",
  "weaponNext", "mask", "scan", "wristcompTrack", "cloak", "gearOne", "gearTwo", "interact", "podSelfDestruct",
];

interface MedicompTreatment {
  phase: keyof typeof MEDICOMP_PHASE_SECONDS;
  remainingSeconds: number;
  interrupted: boolean;
}

interface PlayerState extends Vec2 {
  previousY: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  facing: -1 | 1;
  grounded: boolean;
  aerialBoostUsed: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  energy: number;
  maxEnergy: number;
  medicomps: number;
  activeWeaponSlot: 0 | 1;
  weaponAmmo: [number, number];
  /** Model-specific departure stock; absent only on pre-V275 checkpoints. */
  weaponAmmoLimitsV275?: [number, number];
  cloaked: boolean;
  maskOn: boolean;
  /** Cosmetic timestamps use the pause-safe hunt clock. */
  aiming: boolean;
  aimAngle: number;
  aimPoint: Vec2;
  climbing: boolean;
  climbZoneId: string | null;
  /** Transient release window; reset when restoring a checkpoint. */
  climbReattachSeconds?: number;
  /** Exhaustion persists through resume and clears on grounded recovery. */
  climbGripExhausted?: boolean;
  /** Real pendulum state, restored only against its authored support and rope path. */
  canopySwing?: CanopySwingV112 | null;
  gauntletOpen: number;
  bladeExtension: number;
  dreadAngles: number[];
  dreadVelocities: number[];
  /** Cosmetic acceleration history; cleared at checkpoint capture/restore. */
  dreadDriveV1?: HunterDreadDriveV1;
  attackFlash: number;
  melee: HuntMeleeState;
  invulnerability: number;
  meleeCooldown: number;
  weaponCooldown: number;
  weaponChargeSeconds: number;
  /** Mechanical state belongs to model identity and survives a save or a slot change. */
  weaponMechanics?: WeaponMechanicsState;
  /** Brief arm presentation after a wrist-cannon shot; absent in older checkpoints. */
  wristCannonFirePoseSeconds?: number;
  scanCooldown: number;
  healCooldown: number;
  medicompTreatment?: MedicompTreatment;
}

interface EnemyState extends Vec2 {
  id: string;
  /** Source identity is separate from the reused tactical controller. */
  authoredActorIdV1?: string;
  authoredRosterIdV1?: string;
  authoredAttackAtV1?: number;
  authoredChargeV1?: { until: number; attackId: string; hit: boolean };
  authoredFallVelocityV1?: number;
  kind: EnemyKind;
  archetype: string;
  factionId: string;
  width: number;
  height: number;
  velocityX: number;
  facing: -1 | 1;
  health: number;
  maxHealth: number;
  damage: number;
  moveSpeed: number;
  patrolLeft: number;
  patrolRight: number;
  attackCooldown: number;
  telegraph: number;
  pendingAttackId: string | null;
  hydraHeads?: HydraVitals;
  hydraMotion?: HydraMotionEvent;
  hydraSurface?: HydraSurfaceEvent;
  hydraHitHead?: HydraHead;
  pendingAttackTargetId?: 'hunter' | ExpeditionMemberId;
  restrainedUntil: number;
  hitFlash: number;
  hitStunSeconds: number;
  knockbackVelocityX: number;
  knockbackVelocityY: number;
  knockbackRestY: number;
  scanned: boolean;
  alive: boolean;
  deathAnimation: number;
  boss: boolean;
  active: boolean;
  /** Scheduled wave activation; null for already materialised agents/bosses. */
  waveActivationAt: number | null;
  /** Only actual new deaths receive this proof; legacy corpses are never invented. */
  riteDefeatedAt?: number;
  /** Physical corpse retained for its companion author; no transfer is inferred. */
  riteClaimantV18?: ExpeditionMemberId;
  riteIntegrityLossV112?: number;
  riteFallVelocity?: number;
  riteInvestigate?: { x:number; y:number; until:number };
  lastTrackX: number;
  lastTrackAt: number;
  /** Optional for older checkpoints; inflicted wounds belong to this enemy, not the equipped slot. */
  weaponBleed?: WeaponBleedState;
  /** Plasma-edge / incendiary contact persists on its original target across resume. */
  weaponBurnV275?: WeaponBurnStateV275;
  /** Visible wrapping belongs to a confirmed net impact, independently of other restraints. */
  nettedUntilV275?: number;
}

type TrackOwnerSpecies = "hunter" | EnemyKind;

/** TrackMark enriched for biomask identification and species-specific art. */
interface ObservedTrackMark extends TrackMark {
  ownerId: string;
  ownerLabel: string;
  ownerSpecies: TrackOwnerSpecies;
  strideIndex: number;
}

interface ProjectileState extends Vec2 {
  id: number;
  velocityX: number;
  velocityY: number;
  radius: number;
  damage: number;
  hostile: boolean;
  color: string;
  life: number;
  source: "melee" | "weapon" | "enemy" | "boss";
  weaponId: WeaponId | null;
  coverGraceSeconds: number;
  weaponSlotIndex?: 0 | 1;
  maximumAmmo?: number;
  recovery?: HunterProjectileRecovery;
  spentPickup?: boolean;
  hitEnemyIds?: string[];
  maxTargetHits?: number;
  splashRadius?: number;
  returning?: boolean;
  outboundSeconds?: number;
  flightSpeed?: number;
  weaponModelId?: string;
  launchDelaySeconds?: number;
  /** Gear projectile; no synthetic WeaponId or weapon ammunition is granted. */
  netCaptureV275?: { durationSeconds: number; captureEffectIdV2?: string };
  /** Authored hostile attack payload; legacy archives omit it instead of guessing from paint. */
  payloadV276?: "plasma";
}

type GoreParticle = HuntBloodParticleV270;

interface ScanNode extends Vec2 {
  id: string;
  scanned: boolean;
}

interface RecoveryNode extends Vec2 {
  id: string;
  recovered: boolean;
}

/**
 * A secondary physical claim left by a regular enemy. Apex trophy state stays
 * separate because only the mission target can trigger victory and extraction.
 */
interface RegularTrophyDrop extends Vec2 {
  id: string;
  enemyRuntimeId: string;
  sourceEnemyId: string;
  name: string;
  claim: TrophyClaim;
  collected: boolean;
}

interface GearSlotSnapshot {
  gearId: GearId;
  name: string;
  charges: number;
  maxCharges: number;
  cooldownRemainingSeconds: number;
}

interface MissionCheckpointPayload {
  reserveCaptureV2?: HuntCaptureRuntimeV2;
  playerAnatomicalTraumaV1?: PlayerAnatomicalTraumaV1;
  /** Written only on a hosted custom level; binds the archive to that terrain. */
  customLevelV1?: HuntCustomLevelBindingV1;
  supportLeaseV2?: HuntSupportSortieLeaseV2;
  fieldSupplyFlightV3?: FieldSupplyFlightV3;
  fieldGadgetsV1?: FieldGadgetsStateV1;
  houndTrackingV4?: HoundTrackingStateV4;
  wristcomp?: WristcompState;
  /** V147: written only when a hound joined the hunt. */
  houndFieldV147?: HoundFieldSnapshotV147;
  houndMarkV147?: HoundMarkV147;
  insertion?: HuntInsertionState;
  boardingCaptivesV10?: BoardingCaptiveActorV10[];
  boardingReturnV13?: BoardingNativeSessionV13;
  boardingRaisedAlertIdsV13?: string[];
  ecosystem?: CorpseDiscoveryStateV112;
  huntRites?: RitesOfHuntV77;
  riteOperationDamageStart?: number | null;
  exploration?: ExplorationProgress;
  visitedScreenIds?: string[];
  phase: HuntPhase;
  elapsed: number;
  player: PlayerState;
  projectiles: ProjectileState[];
  scentNodes: ScentNode[];
  noiseEvents: NoiseEvent[];
  tracks: ObservedTrackMark[];
  enemies: EnemyState[];
  aiBrains: Record<string, AiBrain>;
  scanNodes: ScanNode[];
  recoveryNodes: RecoveryNode[];
  purgeConsoleNodes: RecoveryNode[];
  regularTrophyDrops: RegularTrophyDrop[];
  regularTrophyDropId: string | null;
  spawnedWaves: Set<string>;
  ecologySpawnIndex: number;
  completedObjectives: Set<string>;
  honorEvents: HonorEvent[];
  honor: number;
  kills: number;
  scans: number;
  supportKills: number;
  damageTaken: number;
  secondWindUsed: boolean;
  boss: EnemyState;
  bossMechanics: BossMechanicState;
  bossVulnerabilityMultiplier: number;
  bossThermalVisibility: number;
  energyWeaponsLocked: boolean;
  brokenPillarIds: Set<string>;
  mud: MudState;
  bossHitPillar: boolean;
  disabledConsoleId: string | null;
  playerUsedRangedWeapon: boolean;
  playerUsedEnergyWeapon: boolean;
  bossDefeatedAt: number | null;
  trophyClaimedAt: number | null;
  trophyQuality: TrophyQuality | null;
  trophyClaim: TrophyClaim | null;
  trophyExtracting: boolean;
  trophyExtraction: number;
  trophyCarried: boolean;
  /** SYS-01: an active physical retreat without an Apex trophy (checkpointed). */
  retreatRequestedV1?: boolean;
  /** SYS-01 R3 flight is preserved in the same hunt checkpoint. */
  preyFlightV1?: PreyFlightV1 | null;
  preyEscapeCountV1?: number;
  preyReengagedV1?: boolean;
  trophyRitual: TrophyRitualState | null;
  trophyVictory: TrophyVictoryState | null;
  dropShip: DropShipState | null;
  rangedBossViolation: boolean;
  nextProjectileId: number;
  nextSignalId: number;
  arsenal: ArsenalRuntimeState;
  traps: HuntTrap[];
  mimicryProgramV275?: MimicryProgramV275;
  motionSensorsV275?: MotionDetectorV275[];
  laserMineNetwork?: LaserMineNetworkState;
}

// Per-encounter telemetry, not campaign state. A raised AI alert is a fact
// from the actual hunt simulation, never inferred from kill count or choice.

type HunterArmorAssetId =
  | "chest"
  | "shoulder"
  | "belt"
  | "bracer"
  | "thigh"
  | "knee"
  | "thighLower"
  | "shin"
  | "thighLowerBack"
  | "shinBack";

type HunterPlasmaAssetId = Exclude<keyof typeof HUNTER_EQUIPMENT_V3.plasma, "laser">;
type HunterGauntletAssetId = keyof typeof HUNTER_EQUIPMENT_V3.gauntlet;
type HunterWristbladeAssetId =
  keyof typeof HUNTER_EQUIPMENT_V3.wristblades;

const HUNTER_LOADOUT_ASSET_ROOT =
  "/game/assets/v3/actors/yautja/hunter" as const;

const HUNTER_WEAPON_VISUAL_IDS = [
  "combistick",
  "combistick-folded",
  "smart-disc",
  "yautja-bow",
  "arrow",
] as const;

const HUNTER_TROPHY_VISUAL_IDS = [
  "trophy-spine",
  "trophy-skull",
  "trophy-bindings",
] as const;

type HunterWeaponVisualId = (typeof HUNTER_WEAPON_VISUAL_IDS)[number];
type HunterTrophyVisualId = (typeof HUNTER_TROPHY_VISUAL_IDS)[number];
const ENEMY_V4_SPRITE_IDS = [
  "scout",
  "rifle-soldier",
  "heavy",
  "cryostalker-runner",
  "cryostalker-brute",
  "bad-blood-initiate",
  "commandante-vey",
] as const;
type EnemyV4SpriteId = (typeof ENEMY_V4_SPRITE_IDS)[number];
type HunterHandWeaponId = Exclude<WeaponId, "wristblades" | "plasma-caster" | "wrist-cannon" | "wrist-gauntlet" | "wrist-shield" | "articulated-arm" | "recon-drone">;

function hunterRegisteredAssetPath(
  category: "weapons" | "gear" | "trophies",
  assetId: string,
): string {
  return `${HUNTER_LOADOUT_ASSET_ROOT}/${category}/registered/${assetId}.webp`;
}

function selectedHandWeapon(
  loadout: Loadout,
  slotIndex: 0 | 1,
): HunterHandWeaponId | null {
  const weaponId = loadout.weaponIds[slotIndex];
  return hunterWeaponIsCarried(weaponId) ? weaponId as HunterHandWeaponId : null;
}

/** Load the equipped models and their usable states, never the entire catalogue. */
function producedArsenalRuntimeVisuals(
  appearance: HunterAppearance,
  loadout: Loadout,
): readonly ProducedArsenalAsset[] {
  const visuals = new Map<string, ProducedArsenalAsset>();
  for (const equipmentId of [...loadout.weaponIds, ...loadout.gearIds]) {
    const entry = selectedProducedArsenal(appearance, equipmentId);
    for (const visual of entry?.visuals ?? []) {
      // Supports without a calibrated mount, sheaths and alternate photo views
      // stay in the catalogue. They are not layers drawn by this scene.
      if (visual.role === "main" || visual.role === "paired" || visual.role === "effect" || visual.role === "projectile") {
        visuals.set(visual.id, visual);
      }
    }
  }
  for (const visual of goldenAngelScabbardAssetsV252(appearance, loadout.weaponIds)) visuals.set(visual.id, visual);
  for (const visual of feralBackpackAssetsV253(appearance)) visuals.set(visual.id, visual);
  return [...visuals.values()];
}

function queueProducedArsenalRuntime(
  appearance: HunterAppearance,
  loadout: Loadout,
  bank: AssetBank,
  queueImage: (path: string, assign: (image: HTMLImageElement | null) => void) => void,
): void {
  for (const visual of producedArsenalRuntimeVisuals(appearance, loadout)) {
    queueImage(visual.src, image => {
      bank.hunterProducedArsenal[visual.id] = image?.naturalWidth === visual.width &&
        image.naturalHeight === visual.height ? image : null;
    });
    for (const part of modularWeaponKit(visual.id)?.parts ?? []) {
      queueImage(part.src, image => {
        bank.hunterProducedArsenal[part.src] = image?.naturalWidth === part.sourceRect.width &&
          image.naturalHeight === part.sourceRect.height ? image : null;
      });
    }
  }
}

/** Load the chosen anatomy and equipment only; unselected variants do not consume mission textures. */
function queueUserHunterVariantRuntime(
  appearance: HunterAppearance,
  bank: AssetBank,
  queueImage: (path: string, assign: (image: HTMLImageElement | null) => void) => void,
): void {
  const replacesBackpack = feralBackpackSelectedV253(appearance);
  for (const part of userHunterVariantParts(appearance)) {
    if (replacesBackpack && part.slot === "backpack") continue;
    queueImage(part.src, image => {
      bank.hunterUserVariants[part.id] = image && image.naturalWidth > 0 && image.naturalHeight > 0 ? image : null;
    });
  }
}

/** Use one appearance for rendering and shot anchors when a source fails to load. The saved choice stays untouched. */
function hunterAppearanceForLoadedVariant(appearance: HunterAppearance, bank: AssetBank): HunterAppearance {
  const replacesBackpack = feralBackpackSelectedV253(appearance);
  const parts = userHunterVariantParts(appearance).filter(part => !replacesBackpack || part.slot !== "backpack");
  if (!parts.length || parts.every(part => bank.hunterUserVariants[part.id])) return appearance;
  const fallback = { ...appearance };
  delete fallback.userVariant;
  return fallback;
}

/** A new hunt wears the selected preset's actual mask; restored checkpoints keep their diegetic state. */
function hunterInitialMaskState(appearance: HunterAppearance): boolean {
  return hunterAppearanceHasMask(appearance);
}

function requestHunterMaskFlash(state: GameState, appearance: HunterAppearance, cause: "manual" | "activation" | "scan" | "weapon"): boolean {
  bindHunterMask(state, {maskId: appearance.biomaskId, worn: state.player.maskOn, now: state.elapsed});
  return pulseHunterMask(state, state.elapsed, cause, normalizeYautjaEffectsPreferences(appearance.effectsV267).automaticEyeFlash);
}

/** A native mask and a historical mask have the same diegetic controls. */
function toggleHunterMask(state: GameState, appearance: HunterAppearance): void {
  if (!hunterAppearanceHasMask(appearance)) {
    state.player.maskOn = false;
    bindHunterMask(state, {maskId: appearance.biomaskId, worn: false, now: state.elapsed});
    announce(state, "Aucun biomask dans cette apparence.", 1.8, "routine");
    return;
  }
  state.player.maskOn = !state.player.maskOn;
  bindHunterMask(state, {maskId: appearance.biomaskId, worn: state.player.maskOn, now: state.elapsed});
  if (state.player.maskOn) requestHunterMaskFlash(state, appearance, "activation");
  announce(state, state.player.maskOn ? "Biomask verrouillé." : "Biomask retiré.", 1.4, "routine");
  queueSound(state, state.player.maskOn ? "mask-on" : "mask-off");
}

interface AssetBank {
  authoredSpritesV1?: HuntAuthoredImageBankV1;
  huntSupportV1?: HuntSupportAssetBankV1;
  huntEffectsV209: HuntEffectSheetsV209;
  adultHydra?: HTMLImageElement | null;
  purgeGlyphAtlas?: HTMLImageElement | null;
  /** Hosted level panorama (`customLevel.backdrop.image`); null when absent or not loaded. */
  customBackdropV1?: HTMLImageElement | null;
  /** Art for actual boarding fixtures, loaded once by the existing asset bank. */
  shipBoardingInteriorV5?: Partial<Record<string, HTMLImageElement | null>>;
  houndPortraitV147?: HTMLImageElement | null;
  houndPortraitEntryV147?: HoundCatalogueEntryV147;
  insertionShip?: HTMLImageElement | null;
  insertionPod?: { hull: HTMLImageElement | null; hatchInterior: HTMLImageElement | null;
    core: HTMLImageElement | null; pressure: HTMLImageElement | null; scorch: HTMLImageElement | null;
    fragment: HTMLImageElement | null; vapor: HTMLImageElement | null };
  insertionCompanions?: Partial<Record<ExpeditionMemberId, { appearance: HunterAppearance; loadout: Loadout; assets: AssetBank }>>;
  background: HTMLImageElement | null;
  farLake: HTMLImageElement | null;
  hunterBodyFull: HTMLImageElement | null;
  hunterBodyParts: Record<HunterBodyPartId, HTMLImageElement | null>;
  hunterCoveredHead: HTMLImageElement | null;
  hunterNetParts: Record<HunterBodyPartId, HTMLImageElement | null>;
  hunterDreads: HTMLImageElement | null;
  hunterMask: HTMLImageElement | null;
  hunterArmor: Record<HunterArmorAssetId, HTMLImageElement | null>;
  hunterPlasma: Record<HunterPlasmaAssetId, HTMLImageElement | null>;
  hunterGauntlet: Record<HunterGauntletAssetId, HTMLImageElement | null>;
  hunterWristblades: Record<HunterWristbladeAssetId, HTMLImageElement | null>;
  hunterWeapons: Record<HunterWeaponVisualId, HTMLImageElement | null>;
  hunterProducedArsenal: Partial<Record<string, HTMLImageElement | null>>;
  hunterUserVariants: Partial<Record<string, HTMLImageElement | null>>;
  hunterGear: Record<GearId, HTMLImageElement | null>;
  hunterTrophies: Record<HunterTrophyVisualId, HTMLImageElement | null>;
  flayedHumanV270: HTMLImageElement | null;
  humanSkullV270: HTMLImageElement | null;
  treeTrunk: HTMLImageElement | null;
  vineLadder: HTMLImageElement | null;
  platformRoot: HTMLImageElement | null;
  platformStone: HTMLImageElement | null;
  pilotModule: HTMLImageElement | null;
  iceRegionTextures: IceRegionTextures;
  expansionDeviceTextures: ExpansionDeviceTextures;
  platformCrown: HTMLImageElement | null;
  platformExpedition: HTMLImageElement | null;
  foregroundFerns: HTMLImageElement | null;
  foregroundVines: HTMLImageElement | null;
  foregroundReeds: HTMLImageElement | null;
  enemyV4: Record<EnemyV4SpriteId, HTMLImageElement | null>;
  enemyV7: Partial<Record<EnemyV7Id, HTMLImageElement | null>>;
  enemyV8: Partial<Record<string, HTMLImageElement | null>>;
  reserveCaptureArtV2?: HTMLImageElement | null;
  enemyTrophies: Partial<Record<string, HTMLImageElement | null>>;
  campaignTrophies: Partial<Record<string, HTMLImageElement | null>>;
  mercenary: HTMLImageElement | null;
  cryostalker: HTMLImageElement | null;
  badBlood: HTMLImageElement | null;
  shipsAtlas: HTMLImageElement | null;
  preyAtlas: HTMLImageElement | null;
  masksTrophiesAtlas: HTMLImageElement | null;
  ranksLasersAtlas: HTMLImageElement | null;
  environmentProps: Partial<Record<string, HTMLImageElement | null>>;
}

type HuntDialogGamepadAction = "previous" | "next" | "activate";
type CorpseRiteGamepadActionV112 = HuntDialogGamepadAction | "close";

interface InputHub {
  /** Cancelling a touch/pointer hold must never commit a prepared leap. */
  leapCancelled?: boolean;
  scoutCommandV1?: { kind: HuntScoutKindV1; command: HuntScoutCommandV1 } | null;
  accessibility?: HuntAccessibilityV112;
  holdTogglesV112?: HoldToggleStateV112;
  gripReleaseV112?: boolean;
  ritualAssistEventV112?: RitualAssistEventV112;
  keyboardHeld: Set<Action>;
  touchHeld: HuntHeldControls<Action>;
  gamepadHeld: Set<Action>;
  pressed: Set<Action>;
  previousGamepadButtons: boolean[];
  /** V147: explicit order from a HUD button or a right-stick edge. */
  houndDirectOrderV147?: HoundOrderIdV147 | null;
  /** One edge from the visible leash button; discarded on pause and focus loss. */
  houndLeashCommandV1?: boolean | null;
  /** One native length adjustment; validated against the current collision route. */
  houndLeashLengthCommandV1?: number | null;
  houndStickHeldV147?: HoundOrderIdV147 | null;
  gamepadHoundOrderV147?: HoundOrderIdV147 | null;
  activeGamepadIndex: number | null;
  gamepadNeedsNeutral: boolean;
  gamepadDialogActions: HuntDialogGamepadAction[];
  gamepadPressedV112?: Set<Action>;
  gamepadAddedPressedV112?: Set<Action>;
  gamepadRiteActionsV112?: CorpseRiteGamepadActionV112[];
  gamepadRiteMenuIdV112?: string | null;
  gamepadRiteNeedsRenderV112?: boolean;
  gamepadRiteFocusPendingV112?: boolean;
  gamepadGripToggleV112?: boolean;
  gamepadAimToggleV112?: boolean;
  pointerScreen: Vec2 | null;
}

interface GameState {
  authoredRuntimeV1?: HuntAuthoredRuntimeV1;
  authoredMemoryExitRequestedV1?: boolean;
  playerInjuryModeV1: PlayerInjuryModeV1;
  playerTraumaEnabledV1: boolean;
  playerAnatomicalTraumaV1?: PlayerAnatomicalTraumaV1;
  /** Local targeting intent and bounded planner cache; deliberately not saved. */
  scoutTargetV4?: HuntScoutTargetStateV4;
  scoutTargetPreviewsV4?: Partial<Record<"scout" | "patrol", HuntScoutOrderPreviewV4>>;
  scoutTargetPreviewAtV4?: number;
  supportLeaseV2?: HuntSupportSortieLeaseV2;
  /** Immutable campaign allocation; current charges live only in arsenal. */
  fieldSupplyFlightV3?: FieldSupplyFlightV3;
  /** Local consent is deliberately transient and never restored from a save. */
  supportExitPromptV2?: { intent: "extraction" | "abandon"; label: string } | null;
  supportExitConfirmedV2?: { kind: HuntScoutKindV1; deploymentSerial: number } | null;
  fieldGadgetsV1?: FieldGadgetsStateV1;
  /** Cosmetic transient only; an impact is never replayed on checkpoint restore. */
  lastBossHitAtV209?: number;
  /** Constant sortie factor, applied to the fresh movement target, never compounded. */
  playerRecoverySpeedV1: number;
  /** Hosted custom terrain, or null on the mission's campaign world. Never serialized. */
  customLevel: HuntCustomLevelV1 | null;
  reserveCaptureV2?: HuntCaptureRuntimeV2;
  /** Hosted-level mount ride (homeworldHuntMountV1.ts); only with `customLevel.mounts`. Not serialized: resume starts on foot. */
  mountV1?: { state: HomeworldHuntMountStateV1; baseHeight: number; image?: HTMLImageElement | null };
  /** Hosted-level V1.1 runtime (escort, boss motion); created on the first step that needs it. Not serialized. */
  customRuntimeV1?: {
    escort: HuntEscortStateV1 | null;
    escortEvents: HuntEscortEventV1[];
    bossMotion: HuntBossMotionStateV1 | null;
    bossPhase: HuntBossMotionPhaseV1 | null;
  };
  /** Hosted-level V1.2 terrain primitives (doors opened, sand depth); only with `customLevel.terrain.primitives`. Not serialized. */
  customTerrainV1?: { state: HuntTerrainStateV1; footDepth: number };
  /** V147: the hunting hound in the field (absent when no hound joined). */
  houndFieldV147?: HoundFieldV147;
  houndV147?: Pick<HoundV147, "name" | "bond" | "appearance" | "catalogueId">;
  /** Actual modular hand from the last field tick, for tether HUD projection only. */
  houndLeashHandV1?: Vec2;
  /** Prey the hound marked, shown above it for a few seconds. */
  houndMarkV147?: HoundMarkV147 | null;
  houndFacingV147?: -1 | 1;
  houndMovingV1?: boolean;
  houndTrackingV4?: HoundTrackingStateV4;
  /** Distance-based presentation only; never checkpoint authority. */
  houndMotionV4?: HuntHoundMotionV4 | null;
  insertion: HuntInsertionState;
  /** V10 active physical civilians/prisoners; optional outside authored boarding. */
  boardingCaptivesV10?: BoardingCaptiveActorV10[];
  /** Live session identity, deliberately outside checkpoint authority. */
  insertionRunId: string;
  insertionShipId?: ShipId;
  /** V146: visual detection multiplier from biome camouflage (solo hunt). */
  camouflageV146?: number;
  /** V146: armour pieces cracked by heavy hits during this hunt. */
  heavyWearHitsV146?: HunterPieceIdV146[];
  /** V146: recoloured plasma (cosmetic only), undefined = authored colour. */
  plasmaColorV146?: string;
  /** Transient biomask lock, reacquired after resuming a hunt. */
  plasmaLock: HuntPlasmaLock | null;
  ecosystem: CorpseDiscoveryStateV112;
  huntAccessibility?: HuntAccessibilityV112;
  ritualAssistV112?: RitualAssistStateV112;
  /** Campaign inventory owns the tool; never trust a hunt checkpoint to grant it. */
  flayingToolOwned: boolean;
  harvestArmorIdV112: Loadout['armorId'];
  /** Derived every simulation step from the real field stock; never checkpoint authority. */
  fieldLoadV112?: ReturnType<typeof fieldLoadV112>;
  harvestDepotFreeV112: number;
  riteToolInitialConditionV112: number;
  riteToolReinforcedV112?: boolean;
  huntRites: RitesOfHuntV77;
  riteMenuCorpseId: string | null;
  riteOperationDamageStart: number | null;
  /** Read-only entry memory. Recreate only on a fresh campaign attempt. */
  preyPreviousV1?: PreyContinuityV1 | null;
  phase: HuntPhase;
  paused: boolean;
  elapsed: number;
  cameraX: number;
  cameraY: number;
  worldScreenId: string;
  visitedScreenIds: string[];
  exploration: ExplorationProgress;
  jumpAssist: JumpAssistState;
  canopyTransfer?: { departedSupportId: string; remainingSeconds: number; holdUntilReleased: boolean };
  player: PlayerState;
  world: WorldBlueprint;
  arsenal: ArsenalRuntimeState;
  traps: HuntTrap[];
  mimicryProgramV275: MimicryProgramV275;
  motionSensorsV275: MotionDetectorV275[];
  motionRevealsV275: Record<string,{x:number;y:number;until:number}>;
  /** Runtime permission and playback queue never grant captures through checkpoints. */
  mimicryAvailableClipIdsV275: readonly string[];
  mimicryAudioEventsV275: MimicryTrapAudioV275[];
  mimicryCaptionV275: { label: string; until: number } | null;
  laserMineNetwork?: LaserMineNetworkState;
  enemies: EnemyState[];
  aiBrains: Record<string, AiBrain>;
  projectiles: ProjectileState[];
  goreParticles: GoreParticle[];
  /** Current accessibility preference; cosmetic and deliberately not saved. */
  reducedMotionV270?: boolean;
  /** Current loaded anatomy for tool contact; never copied to a checkpoint. */
  fieldWorkAppearanceV270?: HunterAppearance;
  scentNodes: ScentNode[];
  noiseEvents: NoiseEvent[];
  tracks: ObservedTrackMark[];
  mud: MudState;
  scanNodes: ScanNode[];
  recoveryNodes: RecoveryNode[];
  purgeConsoleNodes: RecoveryNode[];
  regularTrophyDrops: RegularTrophyDrop[];
  regularTrophyDropId: string | null;
  spawnedWaves: Set<string>;
  ecologyDeck: readonly EcologyV8EnemyDefinition[];
  ecologySpawnIndex: number;
  completedObjectives: Set<string>;
  honorEvents: HonorEvent[];
  honor: number;
  kills: number;
  scans: number;
  supportKills: number;
  damageTaken: number;
  secondWindUsed: boolean;
  boss: EnemyState;
  bossMechanics: BossMechanicState;
  bossVulnerabilityMultiplier: number;
  bossThermalVisibility: number;
  energyWeaponsLocked: boolean;
  bossHitPillar: boolean;
  brokenPillarIds: Set<string>;
  disabledConsoleId: string | null;
  playerUsedRangedWeapon: boolean;
  playerUsedEnergyWeapon: boolean;
  bossDefeatedAt: number | null;
  trophyClaimedAt: number | null;
  trophyQuality: TrophyQuality | null;
  trophyClaim: TrophyClaim | null;
  trophyExtracting: boolean;
  trophyExtraction: number;
  trophyCarried: boolean;
  /** Only the live enemy-hull hunt uses this transition flag. */
  boardingExitRequestedV6?: boolean;
  boardingReturnV13?: BoardingNativeSessionV13;
  boardingRaisedAlertIdsV13?: string[];
  nativeBoardingV13?: boolean;
  boardingInputV13?: BoardingNativeInputV13;
  boardingCheckpointBlockedV13?: boolean;
  boardingFinishReportedV13?: boolean;
  /** SYS-01: an active physical retreat without an Apex trophy (checkpointed). */
  retreatRequestedV1?: boolean;
  /** SYS-01 R3 flight is preserved in the same hunt checkpoint. */
  preyFlightV1?: PreyFlightV1 | null;
  preyEscapeCountV1?: number;
  preyReengagedV1?: boolean;
  trophyRitual: TrophyRitualState | null;
  trophyVictory: TrophyVictoryState | null;
  dropShip: DropShipState | null;
  scanPulse: number;
  sanctumPulse?: SanctumPulse;
  wristcomp?: WristcompState;
  wristcompTrackPulse?: number;
  message: string;
  messageTimer: number;
  screenShake: number;
  rangedBossViolation: boolean;
  failureReported: boolean;
  nextProjectileId: number;
  nextSignalId: number;
  lastTrackX: number;
  lastTrackAt: number;
  nextScentAt: number;
  environmentDamage: number;
  soundEvents: GameSfxId[];
  checkpointPositions: number[];
  nextCheckpointIndex: number;
  lastCheckpoint: MissionCheckpointPayload | null;
  reducedGore: boolean;
  screenShakeEnabled: boolean;
}

interface HeritageFieldRuntimeV152 {
  marker: HeritageFieldMarkerV152;
  active(): boolean;
  read(): { ok: boolean; message: string };
}

const heritageFieldHuntsV152 = new WeakMap<GameState, HeritageFieldRuntimeV152>();

function canReadHuntHeritageFieldV152(state: GameState, marker: HeritageFieldMarkerV152) {
  return (state.phase === "tracking" || state.phase === "target") && !state.paused &&
    !state.trophyExtracting && !state.riteMenuCorpseId && !state.huntRites.operation &&
    canReadHeritageFieldMarkerV152(marker, state.player);
}

type CompanionMeleeReadoutV27 = Pick<ReturnType<typeof evaluateCompanionMeleeV27>, 'reason' | 'cooldownSeconds'>;

interface UiSnapshot {
  authoredV1?: {
    missionKey: string; objectiveId: string | null; completedIds: string[];
    sites: { id: string; x: number; y: number; radius: number; action: string; complete: boolean; available: boolean }[];
    actors: { id: string; rosterId: string; x: number; y: number; health: number | null; alive: boolean; active: boolean; disposition: string }[];
  };
  leap?: { phase: string; charge: number; valid: boolean; cost: number };
  visionMode: VisionMode;
  scoutTargetV4?: HuntScoutTargetStateV4;
  scoutTargetPreviewsV4?: GameState["scoutTargetPreviewsV4"];
  scoutTargetBoundsV4?: HuntScoutTargetBoundsV4 | null;
  supportExitPromptV2?: GameState["supportExitPromptV2"];
  fieldGadgetsV1?: { label: string; progress: number; remaining: number; observations: number } | null;
  scoutOwnerV1: { x: number; y: number; facing: -1 | 1 };
  heritageField: { x: number; readable: boolean } | null;
  wristcomp: WristcompState;
  wristcompTrackUnavailable?: string;
  acheronSignal: AcheronSignalKind | null;
  guardianArena: { removed: number; warning: string | null } | null;
  canopyNavigationV112: CanopyNavigationV112 | null;
  houndV147: HoundUiV147 | null;
  podRecovery: (HuntPodSafety & { phase: 'ready' | 'countdown' | 'destroyed'; remainingSeconds: number; count: number }) | null;
  insertion: {
    method: PlanetInsertionPlan['method']; searchRemaining: number;
    team: PlanetInsertionPlan['team']; runId: string; shipId: ShipId | null;
    members: (Pick<HuntCompanion, 'id' | 'health' | 'maxHealth' | 'order' | 'status' | 'x' | 'y' | 'blockedSeconds'> &
      { distance: number; canAid: boolean; canLeave: boolean; meleeV27: CompanionMeleeReadoutV27 })[];
  };
  fieldPackV112: {
    carried:import("./systems/harvestInventoryV112").FieldSpecimenV112[];
    nearby:Array<{item:import("./systems/harvestInventoryV112").FieldSpecimenV112;distance:number;canTake:boolean}>;
    canDrop:boolean;
  };
  fieldLoadV112: ReturnType<typeof fieldLoadV112>;
  toolConditionV112: number;
  gripExhaustedV112?: boolean;
  trophyAssistArmedV112?: boolean;
  huntRiteMenu: HuntRiteMenuSnapshotV77 | null;
  musicContext: "exploration" | "combat" | "boss";
  playerX: number;
  playerY: number;
  /** Hosted level escort state (null without one). */
  customEscortV1?: HuntEscortStateV1 | null;
  /** Hosted level boss motion phase (null without one). */
  customBossPhaseV1?: HuntBossMotionPhaseV1 | null;
  /** Hosted level terrain primitives: opened door/gate ids, comma-separated (null without primitives). */
  customTerrainOpenV1?: string | null;
  exploration: ExplorationProgress;
  pilotHint: string | null;
  pilotHintInteractive: boolean;
  aerialBoostUsed: boolean;
  grounded: boolean;
  visitedScreenIds: string[];
  phase: HuntPhase;
  paused: boolean;
  boardingCheckpointBlockedV13: boolean;
  boardingReturnActiveV13: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  energy: number;
  maxEnergy: number;
  medicomps: number;
  medicompTreatment: MedicompTreatment | null;
  ammo: number;
  activeWeaponSlot: 0 | 1;
  cloaked: boolean;
  maskOn: boolean;
  aiming: boolean;
  climbing: boolean;
  gearSlots: [GearSlotSnapshot, GearSlotSnapshot];
  mimicryProgramV275: MimicryProgramV275;
  mimicryDeviceCountV275: number;
  mimicryDevicesV276: readonly HuntDeviceReadoutV276[];
  mimicryCaptionV275: string | null;
  checkpointLabel: string;
  plasmaLock: HuntPlasmaLock | null;
  plasmaChargeSeconds: number;
  plasmaJammed: boolean;
  fieldEdge: FieldEdgeHazard | null;
  plasmaCooldownSeconds: number;
  weaponMechanics: WeaponMechanicsState | null;
  laserMines: { deployed: number; armed: number; links: number; online: boolean } | null;
  trophyExtraction: number;
  trophyCue: TrophyRitualAction | null;
  trophyCueIndex: number;
  trophyCueCount: number;
  trophyCueTiming: number;
  trophyMistakes: number;
  smartDiscFlight: "outbound" | "returning" | null;
  dropShipPhase: DropShipState["phase"] | null;
  objective: string;
  objectiveDetail: string;
  objectiveGlyph: ObjectiveGlyphV202 | null;
  honor: number;
  kills: number;
  scans: number;
  bossName: string;
  bossHealth: number;
  bossMaxHealth: number;
  bossPhase: string;
  hydraHeads: HydraVitals | null;
  hydraBileIncoming: boolean;
  message: string;
  trophySeconds: number | null;
  elapsed: number;
}

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;

const FLOOR_Y = 624;
const GRAVITY = 1_850;

const HUNT_CONTROL_ACTIONS: Readonly<
  Partial<Record<ControlActionId, Action>>
> = {
  "hunt.moveLeft": "left",
  "hunt.moveRight": "right",
  "hunt.moveUp": "up",
  "hunt.moveDown": "down",
  "hunt.jump": "jump",
  "hunt.leap": "leap",
  "hunt.melee": "melee",
  "hunt.weaponPrimary": "weapon",
  "hunt.selectWeaponOne": "weaponOne",
  "hunt.selectWeaponTwo": "weaponTwo",
  "hunt.nextWeapon": "weaponNext",
  "hunt.aim": "aim",
  "hunt.toggleMask": "mask",
  "hunt.cycleVision": "vision",
  "hunt.scan": "scan",
  "hunt.wristcompTrack": "wristcompTrack",
  "hunt.toggleCloak": "cloak",
  "hunt.heal": "heal",
  "hunt.useGearOne": "gearOne",
  "hunt.useGearTwo": "gearTwo",
  "hunt.interact": "interact",
  "hunt.podSelfDestruct": "podSelfDestruct",
  "hunt.houndOrder": "houndOrder",
  "hunt.pause": "pause",
};

function isHeldKeyboardAction(action: Action): boolean {
  return (
    action === "left" ||
    action === "right" ||
    action === "up" ||
    action === "down" ||
    action === "jump" ||
    action === "leap" ||
    action === "aim"
  );
}

const DEFAULT_HUNT_ACCESSIBILITY_CANVAS_V112 = normalizeHuntAccessibilityV112(undefined);

const EMPTY_UI: UiSnapshot = {
  mimicryProgramV275: cloneMimicryProgramV275(DEFAULT_MIMICRY_PROGRAM_V275),
  mimicryDeviceCountV275: 0,
  mimicryDevicesV276: [],
  mimicryCaptionV275: null,
  visionMode: "normal",
  scoutOwnerV1: { x: 0, y: 0, facing: 1 },
  heritageField: null,
  smartDiscFlight: null,
  wristcomp: EMPTY_WRISTCOMP,
  acheronSignal: null,
  guardianArena: null,
  canopyNavigationV112: null,
  houndV147: null,
  podRecovery: null,
  insertion: { method: 'pod', team: 'solo', runId: '', shipId: null, searchRemaining: 0, members: [] },
  fieldPackV112:{carried:[],nearby:[],canDrop:false},
  fieldLoadV112: fieldLoadV112([], "hunter"),
  toolConditionV112: 100,
  huntRiteMenu: null,
  musicContext: "exploration",
  playerX: 0,
  playerY: 0,
  exploration: defaultExplorationProgress(),
  pilotHint: null,
  pilotHintInteractive: false,
  aerialBoostUsed: false,
  grounded: true,
  visitedScreenIds: [],
  phase: "tracking",
  paused: false,
  boardingCheckpointBlockedV13: false,
  boardingReturnActiveV13: false,
  health: 1,
  maxHealth: 1,
  stamina: 1,
  maxStamina: 1,
  energy: 1,
  maxEnergy: 1,
  medicomps: 0,
  medicompTreatment: null,
  ammo: -1,
  activeWeaponSlot: 1,
  cloaked: false,
  maskOn: true,
  aiming: false,
  climbing: false,
  gearSlots: [
    {
      gearId: "motion-sensor",
      name: "Capteur",
      charges: 0,
      maxCharges: 0,
      cooldownRemainingSeconds: 0,
    },
    {
      gearId: "audio-decoy",
      name: "Leurre",
      charges: 0,
      maxCharges: 0,
      cooldownRemainingSeconds: 0,
    },
  ],
  checkpointLabel: "Insertion",
  plasmaLock: null,
  plasmaChargeSeconds: 0,
  plasmaJammed: false,
  fieldEdge: null,
  plasmaCooldownSeconds: 0,
  weaponMechanics: null,
  laserMines: null,
  trophyExtraction: 0,
  trophyCue: null,
  trophyCueIndex: 0,
  trophyCueCount: 0,
  trophyCueTiming: 0,
  trophyMistakes: 0,
  dropShipPhase: null,
  objective: "Initialisation de la chasse",
  objectiveDetail: "Synchronisation du biomask…",
  objectiveGlyph: null,
  honor: 0,
  kills: 0,
  scans: 0,
  bossName: "",
  bossHealth: 0,
  bossMaxHealth: 1,
  bossPhase: "",
  hydraHeads: null,
  hydraBileIncoming: false,
  message: "",
  trophySeconds: null,
  elapsed: 0,
};

const HUNTER_BIND_FRAME = solveHunterRig({
  pose: "idle",
  facing: 1,
  phase: 0,
  aimAngle: 0,
  scale: 1,
  worldX: 0,
  worldY: 0,
});

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

/**
 * Maps simulation state to the canonical V3 rig without mutating gameplay.
 * Collision dimensions remain owned by PlayerState; the rig only resolves
 * visual bones and shared equipment anchors in world coordinates.
 */
function currentHuntFieldWorkV112(state: GameState, player: PlayerState = state.player,
  reducedMotion = state.reducedMotionV270 ?? false) {
  const operation = state.huntRites?.operation;
  if (!operation || player !== state.player || state.phase === "dead" || state.phase === "finished") return null;
  const corpse = state.huntRites.corpses.find(body => body.id === operation.corpseId && !body.erased);
  const body = corpse && state.enemies.find(enemy => enemy.id === corpse.id && !enemy.alive && enemy.active);
  if (!corpse || !body) return null;
  const uses = state.huntRites.completedEventIds.filter(id => id.startsWith("flay:") || id.startsWith("harvest-")).length;
  const multiplier = flayingToolWorkMultiplierV112(toolConditionAfterUsesV112(state.riteToolInitialConditionV112 ?? 100, uses, state.riteToolReinforcedV112));
  const duration = riteOperationSecondsV77(operation.action, corpse.sourceEnemyId, multiplier);
  const baseDuration = riteOperationSecondsV77(operation.action, corpse.sourceEnemyId);
  if (baseDuration <= 0 || duration <= 0) return null;
  return describeHuntFieldWorkV272({ action: operation.action, elapsed: operation.elapsed * duration / baseDuration,
    duration, player, corpse: { ...corpse, width: body.width, height: body.height } }, { reducedMotion });
}

/** The visible separation happens during the admitted gesture, before its
 * final receipt. The body mask and its drip emitter must share that boundary. */
function huntCorpseSkullRemovedV274(state: GameState, corpseId: string): boolean {
  if (state.huntRites.completedEventIds.includes(`harvest-skull:${corpseId}`)) return true;
  const operation = state.huntRites.operation;
  return operation?.corpseId === corpseId && operation.action === "harvest-skull" &&
    (currentHuntFieldWorkV112(state)?.progress ?? 0) >= .44;
}

/** The current admitted hang owns this pose; a corpse drawn in the background
 * or a companion facade cannot start a second hauling animation. */
function currentHuntSuspensionV271(state: GameState, player: PlayerState = state.player) {
  const operation = state.huntRites?.operation;
  if (operation?.action !== "hang" || player !== state.player || player.health <= 0 || state.phase === "dead" || state.phase === "finished") return null;
  const corpse = state.huntRites.corpses.find(entry => entry.id === operation.corpseId && !entry.erased);
  if (!corpse || !state.enemies.some(enemy => enemy.id === corpse.id && enemy.archetype === corpse.sourceEnemyId &&
    !enemy.alive && enemy.active && enemy.health === 0)) return null;
  const support = carcassSupportsForWorldV112(state.world).find(entry => entry.id === operation.supportId) ?? null;
  return describeHuntSuspensionV271({ operation, corpse, support, player,
    duration: riteOperationSecondsV77("hang", corpse.sourceEnemyId), reducedMotion: state.reducedMotionV270 });
}

/** Reuse the articulated contact pose; its clock remains the gadget operation. */
function currentHuntFieldGadgetWorkV1(state: GameState, player: PlayerState = state.player) {
  const operation = state.fieldGadgetsV1?.operation;
  if (!operation || player !== state.player || state.phase === "dead" || state.phase === "finished") return null;
  const trace = buildHuntFieldGadgetContextV1(state).traces.find(entry => entry.id === operation.targetId);
  if (!trace) return null;
  return describeHuntFieldWorkV112({ action: "flay", elapsed: Math.max(0, state.elapsed - operation.startedAt),
    duration: operation.completesAt - operation.startedAt, player,
    corpse: { x: trace.x, y: trace.y, width: 12, height: 10 } });
}

function activeCanopyTransferOriginV112(transfer: GameState["canopyTransfer"]): string | undefined {
  return transfer && (transfer.holdUntilReleased || transfer.remainingSeconds > 0) ? transfer.departedSupportId : undefined;
}

function currentCanopyNavigationV112(state: GameState): CanopyNavigationV112 {
  const fieldLoad = huntFieldLoadV112(state);
  return canopyNavigationV112({ player: state.player, climbables: state.world.climbables,
    platforms: state.world.platforms, hazards: state.world.hazards, floorY: state.world.floorY,
    minimumGripStamina: CLIMB_TRAVERSAL.minimumGripStamina,
    transferOriginId: activeCanopyTransferOriginV112(state.canopyTransfer),
    staminaMultiplier: fieldLoad.climbStaminaMultiplier,
    movementMultiplier: fieldLoad.movementMultiplier,
    actionLocked: state.trophyExtracting || !!state.trophyVictory && !state.trophyVictory.complete ||
      state.phase === "dead" || state.phase === "finished" });
}

const externalHunterFrames = new WeakMap<object, HunterRigFrame>();

function solvePlayerRigFrame(
  state: GameState,
  player: PlayerState = state.player,
  handAimAngle?: number,
  wristAimAngle?: number,
  appearance?: HunterAppearance,
  reducedMotion = state.reducedMotionV270 ?? false,
): HunterRigFrame {
  const externalFrame = player === state.player ? externalHunterFrames.get(state) : undefined;
  if (externalFrame) return appearance?.userVariant ? retargetUserHunterRigFrame(appearance, externalFrame) : externalFrame;
  let pose: HunterRigPose;
  let phase: number;
  let extractionProgress = state.trophyExtraction;

  if (state.trophyExtracting) {
    pose = "extract";
    phase = state.trophyExtraction;
  } else if (state.trophyVictory && !state.trophyVictory.complete) {
    pose = "extract";
    extractionProgress = trophyVictoryPose(state.trophyVictory);
    phase = extractionProgress;
  } else if (player.climbing) {
    pose = "climb";
    phase = state.elapsed * (0.55 + Math.abs(player.velocityY) / 280);
  } else if (!player.grounded) {
    if (player.velocityY < 0) {
      pose = "jump";
      phase = clamp((player.velocityY + 720) / 1_440, 0, 0.5);
    } else {
      pose = "fall";
      phase = state.elapsed * 0.18;
    }
  } else if (Math.abs(player.velocityX) > 24) {
    pose = "run";
    phase = state.elapsed * Math.max(0.7, Math.abs(player.velocityX) / 155);
  } else {
    pose = "idle";
    phase = state.elapsed * 0.24;
  }

  const scale = player.height / HUNTER_RIG_CANVAS.height;
  const rigInput: HunterRigInput = {
    pose,
    phase,
    facing: player.facing,
    speed: player.velocityX,
    verticalVelocity: player.velocityY,
    aimAngle: player.aiming ? player.aimAngle : undefined,
    handAimAngle,
    wristAimAngle,
    recoil: clamp(player.weaponCooldown * 8, 0, 1),
    extractionProgress,
    scale,
    worldX:
      player.x +
      player.width / 2 -
      HUNTER_RIG_CANVAS.width / 2,
    worldY:
      player.y +
      player.height -
      HUNTER_RIG_CANVAS.groundY,
  };
  const leapPose = !player.climbing && !state.trophyExtracting &&
    !(state.trophyVictory && !state.trophyVictory.complete)
    ? samplePredatorLeapPose(predatorLeapState(state), player.velocityY) : null;
  if (leapPose) Object.assign(rigInput, leapPose);
  const fieldWork = currentHuntFieldWorkV112(state, player, reducedMotion);
  const finishFrame = (frame: HunterRigFrame) => appearance?.userVariant ? retargetUserHunterRigFrame(appearance, frame) : frame;
  const gadgetWork = fieldWork ? null : currentHuntFieldGadgetWorkV1(state, player);
  if (fieldWork) {
    const workAppearance = appearance ?? state.fieldWorkAppearanceV270;
    return solveHuntFieldWorkRigV272(rigInput, fieldWork, workAppearance?.userVariant
      ? frame => retargetUserHunterRigFrame(workAppearance, frame) : undefined);
  }
  if (gadgetWork) {
    const workAppearance = appearance ?? state.fieldWorkAppearanceV270;
    return solveHuntFieldWorkRigV112(rigInput, gadgetWork, workAppearance?.userVariant
      ? frame => retargetUserHunterRigFrame(workAppearance, frame) : undefined);
  }
  const suspension = currentHuntSuspensionV271(state, player);
  if (suspension) {
    const workAppearance = appearance ?? state.fieldWorkAppearanceV270;
    return solveHuntSuspensionRigV271(rigInput, suspension, workAppearance?.userVariant
      ? frame => retargetUserHunterRigFrame(workAppearance, frame) : undefined);
  }
  const medicomp = sampleMedicompV270(player.medicompTreatment, { reducedMotion });
  if (medicomp) return solveMedicompRigV270(rigInput, medicomp, finishFrame);
  const swing = player.canopySwing;
  if (player.climbing && swing) {
    const support = state.world.climbables.find(zone => zone.id === swing.supportId);
    if (support && canopySupportReachableV112(player, support, state.world.platforms, swing)) {
      return finishFrame(solveCanopyGripRigV112(rigInput, canopySwingPointV112(swing, support)));
    }
  }
  return finishFrame(leapPose ? solvePredatorLeapRig(rigInput, predatorLeapState(state)) : solveHunterRig(rigInput));
}

function wristCannonActionBlocked(state: GameState): boolean {
  const player = state.player;
  return player.climbing || state.trophyExtracting || Boolean(state.trophyVictory && !state.trophyVictory.complete) ||
    state.phase === "dead" || state.phase === "finished" ||
    state.dropShip?.phase === "boarding" || state.dropShip?.phase === "departure" ||
    (player.melee?.phase ?? "idle") !== "idle" || (player.melee?.defensePhase ?? "neutral") !== "neutral" ||
    Boolean(player.medicompTreatment && !player.medicompTreatment.interrupted) || Boolean(state.huntRites?.operation);
}

function wristCannonAimAngle(state: GameState): number | undefined {
  return !wristCannonActionBlocked(state) && (state.player.aiming || (state.player.wristCannonFirePoseSeconds ?? 0) > 0)
    ? state.player.aimAngle : undefined;
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function isHeld(input: InputHub, action: Action): boolean {
  if(action === "aim" && input.accessibility?.aimInput === "toggle") return input.holdTogglesV112?.aimLatched ?? false;
  return (
    input.keyboardHeld.has(action) ||
    input.touchHeld.has(action) ||
    input.gamepadHeld.has(action)
  );
}

function consume(input: InputHub, action: Action): boolean {
  if (!input.pressed.has(action)) return false;
  input.pressed.delete(action);
  return true;
}

function enemyKind(archetype: string): EnemyKind {
  const v8Enemy = ecologyV8EnemyForId(archetype);
  if (v8Enemy) return ecologyV8RuntimeProfile(v8Enemy).kind;
  const v7Enemy = enemyV7ForId(archetype);
  if (v7Enemy) return v7Enemy.runtimeKind;
  if (
    archetype.includes("cryo") ||
    archetype.includes("hound") ||
    archetype.includes("beast")
  ) {
    return "beast";
  }
  if (archetype.includes("bad-blood") || archetype.includes("yautja")) {
    return "yautja";
  }
  return "human";
}

const AUTOMATON_COORDINATION_MARKER =
  /(?:^|-)(?:automaton|construct|drone|exosuit|guardian|mech|security-synth|sentinel|synth)(?:-|$)/;

/** Keep shared alerts inside factions that can plausibly coordinate. */
function enemyCoordinationGroup(
  archetype: string,
  kind: EnemyKind,
): AiCoordinationGroup {
  const definition =
    ecologyV8EnemyForId(archetype) ?? enemyV7ForId(archetype);
  const category = definition?.category;
  const normalizedArchetype = archetype.toLocaleLowerCase("en");
  if (
    category === "bad-blood" ||
    kind === "yautja" ||
    normalizedArchetype.includes("bad-blood")
  ) {
    return "bad-blood";
  }
  if (normalizedArchetype.includes("xeno")) return "xeno";
  if (
    (category === "other" || category === "humanoid" || !category) &&
    AUTOMATON_COORDINATION_MARKER.test(normalizedArchetype)
  ) {
    return "automaton";
  }
  if (category === "humanoid" || kind === "human") return "human";
  if (category === "flora") return "flora";
  if (category === "fauna" || kind === "beast") return "fauna";
  return "other";
}

function enemyCoordinationFactionId(
  archetype: string,
  kind: EnemyKind,
  missionId: MissionDefinition["id"],
): string {
  return resolveAiCoordinationFaction({
    group: enemyCoordinationGroup(archetype, kind),
    archetype,
    missionId,
  });
}

function bossArchetype(mission: MissionDefinition): string {
  return ECOLOGY_V8_BOSS_ENEMY_IDS[mission.id] ?? `boss-${mission.id}`;
}

function backgroundPath(mission: MissionDefinition): string {
  return mission.presentation?.backgroundPath ?? backgroundPathForBiome(mission.biome);
}

function loadImage(path: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = path;
  });
}

function equippedWeapon(loadout: Loadout, slotIndex: 0 | 1) {
  return WEAPON_BY_ID[loadout.weaponIds[slotIndex]];
}

function dreadFilter(tint: HunterAppearance["dreadTintId"]): string {
  if (tint === "umber") return "sepia(0.72) saturate(0.9) brightness(0.85)";
  if (tint === "ashen") return "grayscale(0.78) brightness(1.12)";
  return "saturate(0.72) brightness(0.72)";
}

function bodyFilter(appearance: HunterAppearance): string {
  return HUNTER_SKIN_FILTERS_V114[appearance.skinId] ?? HUNTER_SKIN_FILTERS_V114["ochre-mottle"];
}

function armorFilter(appearance: HunterAppearance): string {
  return appearance.armorTintId === "bronze"
    ? "sepia(0.48) saturate(1.22) hue-rotate(346deg) brightness(1.02)"
    : appearance.armorTintId === "obsidian"
      ? "saturate(0.68) brightness(0.58) contrast(1.2)"
      : "brightness(1)";
}

function bossSprite(
  mission: MissionDefinition,
  assets: AssetBank,
): HTMLImageElement | null {
  const v8BossId = ECOLOGY_V8_BOSS_ENEMY_IDS[mission.id];
  if (v8BossId && assets.enemyV8[v8BossId]) {
    return assets.enemyV8[v8BossId] ?? null;
  }
  if (mission.biome === "ice") return assets.cryostalker;
  if (mission.biome === "volcano") return assets.badBlood;
  return assets.enemyV4["commandante-vey"] ?? assets.mercenary;
}

function enemySprite(
  enemy: EnemyState,
  mission: MissionDefinition,
  assets: AssetBank,
): HTMLImageElement | null {
  if (enemy.boss) return assets.enemyV8[enemy.archetype] ?? bossSprite(mission, assets);
  if (ENEMY_V4_SPRITE_IDS.includes(enemy.archetype as EnemyV4SpriteId)) {
    return assets.enemyV4[enemy.archetype as EnemyV4SpriteId];
  }
  if (enemy.kind === "beast") {
    return assets.enemyV4["cryostalker-runner"] ?? assets.cryostalker;
  }
  if (enemy.kind === "yautja") {
    return assets.enemyV4["bad-blood-initiate"] ?? assets.badBlood;
  }
  return assets.enemyV4["rifle-soldier"] ?? assets.mercenary;
}

function objectiveByKind(
  mission: MissionDefinition,
  kind: "scan" | "hunt" | "recover" | "boss" | "extract",
) {
  return mission.objectives.find((objective) => objective.kind === kind);
}

function makeEnemy(
  id: string,
  archetype: string,
  missionId: MissionDefinition["id"],
  x: number,
  worldWidth: number,
  health: number,
  damage: number,
  moveSpeed: number,
  healthMultiplier: number,
  damageMultiplier: number,
): EnemyState {
  const kind = enemyKind(archetype);
  const v8Enemy = ecologyV8EnemyForId(archetype);
  const v8Profile = v8Enemy ? ecologyV8RuntimeProfile(v8Enemy) : null;
  const v7Enemy = enemyV7ForId(archetype);
  const beast = kind === "beast";
  const yautja = kind === "yautja";
  const width =
    v8Profile?.width ?? v7Enemy?.width ?? (beast ? 104 : yautja ? 74 : 66);
  const height =
    v8Profile?.height ?? v7Enemy?.height ?? (beast ? 84 : yautja ? 112 : 94);
  const baseY = FLOOR_Y - height;
  const spawnY =
    v8Profile?.mobility === "flying"
      ? baseY - 92 - (id.length % 4) * 14
      : baseY;
  const scaledHealth =
    health * healthMultiplier * (v8Profile?.healthScale ?? 1);
  return {
    id,
    archetype,
    kind,
    factionId: enemyCoordinationFactionId(archetype, kind, missionId),
    x,
    y: spawnY,
    width,
    height,
    velocityX: 0,
    facing: -1,
    health: scaledHealth,
    maxHealth: scaledHealth,
    damage: damage * damageMultiplier * (v8Profile?.damageScale ?? 1),
    moveSpeed: moveSpeed * (v8Profile?.speedScale ?? 1),
    patrolLeft: Math.max(120, x - 190),
    patrolRight: Math.min(worldWidth - 120, x + 190),
    attackCooldown: 0.55 + ((id.length * 0.17 + x * 0.013) % 0.85),
    telegraph: 0,
    pendingAttackId: null,
    restrainedUntil: 0,
    hitFlash: 0,
    hitStunSeconds: 0,
    knockbackVelocityX: 0,
    knockbackVelocityY: 0,
    knockbackRestY: spawnY,
    scanned: false,
    alive: true,
    deathAnimation: 0,
    boss: false,
    active: true,
    waveActivationAt: null,
    lastTrackX: x,
    lastTrackAt: 0,
  };
}

function authoredActorForV1(state: GameState, enemy: EnemyState): HuntAuthoredActorV1 | undefined {
  return enemy.authoredActorIdV1
    ? state.customLevel?.authoredScene?.actors.find(actor => actor.id === enemy.authoredActorIdV1) : undefined;
}

function initialiseAuthoredHuntV1(state: GameState, mission: MissionDefinition, difficulty: DifficultyId): void {
  const scene = state.customLevel?.authoredScene;
  if (!scene) return;
  state.authoredRuntimeV1 = createHuntAuthoredRuntimeV1();
  state.phase = 'target';
  state.scanNodes = []; state.recoveryNodes = [];
  state.boss.active = false; state.boss.alive = false; state.boss.health = 0;
  state.ecologyDeck = []; state.enemies = [];
  const scale = DIFFICULTY_BY_ID[difficulty];
  for (const actor of scene.actors) {
    if (actor.disposition !== 'hostile') continue;
    const enemy = makeEnemy(actor.id, actor.combatArchetype!, mission.id, actor.x,
      state.world.width, actor.health!, actor.damage!, actor.moveSpeed!, scale.enemyHealthMultiplier, scale.enemyDamageMultiplier);
    Object.assign(enemy, { authoredActorIdV1: actor.id, authoredRosterIdV1: actor.rosterId,
      factionId: `authored:${scene.missionKey}`, x: actor.x - actor.width / 2, y: actor.y - actor.height,
      width: actor.width, height: actor.height, facing: actor.facing,
      knockbackRestY: actor.y - actor.height, active: !actor.enabledAfter, boss: !!actor.boss,
      patrolLeft: (actor.patrol?.minX ?? actor.x - 100) - actor.width / 2,
      patrolRight: (actor.patrol?.maxX ?? actor.x + 100) - actor.width / 2 });
    if (actor.boss) state.boss = enemy;
    else state.enemies.push(enemy);
    state.aiBrains[enemy.id] = createAiBrain(enemy.id, enemy.kind);
  }
  if (state.customLevel?.restrictions?.equippedVision === false) setSessionVisionMode(state, 'normal');
  if (state.customLevel?.restrictions?.medicomp === false) {
    state.player.medicomps = 0;
    delete state.player.medicompTreatment;
  }
  state.message = 'Rejoins les repères du parcours. Les opérations ne sont validées qu’à leur emplacement.';
}

function stepAuthoredHuntV1(state: GameState, mission: MissionDefinition, delta: number,
  input: 'tick' | 'interact' | 'scan' = 'tick'): boolean {
  const scene = state.customLevel?.authoredScene;
  if (!scene || state.phase === 'dead' || state.phase === 'finished') return false;
  const actors = [...state.enemies, ...(state.boss.authoredActorIdV1 ? [state.boss] : [])];
  const step = stepHuntAuthoredObjectivesV1(scene, state.authoredRuntimeV1 ?? createHuntAuthoredRuntimeV1(), {
    player: state.player, actors, completedObjectiveIds: state.completedObjectives,
    paused: state.paused, escortPhase: state.customRuntimeV1?.escort?.phase,
  }, delta, input);
  state.authoredRuntimeV1 = step.runtime;
  for (const id of step.completedObjectiveIds) completeObjective(state, mission, id);
  for (const siteId of step.newlyCompletedSiteIds) {
    const site = scene.objectives.flatMap(objective => objective.sites).find(item => item.id === siteId);
    if (site?.opensGateIds?.length) {
      const terrain = state.customTerrainV1 ??= { state: createHuntTerrainStateV1(), footDepth: 0 };
      terrain.state = { ...terrain.state, openedAt: { ...terrain.state.openedAt,
        ...Object.fromEntries(site.opensGateIds.map(id => [id, state.elapsed])) } };
    }
  }
  for (const enemy of actors) {
    const actor = authoredActorForV1(state, enemy);
    if (actor?.enabledAfter && !enemy.active && state.completedObjectives.has(actor.enabledAfter)) enemy.active = true;
  }
  if (step.message) announce(state, step.message, 4, 'narrative');
  else if (step.completedObjectiveIds.length) announce(state,
    `${scene.objectives.find(objective => objective.id === step.completedObjectiveIds[0])?.label ?? 'Objectif'} : accompli.`, 3, 'tactical');
  if (step.completedObjectiveIds.length || step.newlyCompletedSiteIds.length) queueSound(state, 'objective');
  if (state.customRuntimeV1?.escort?.phase === 'failed') {
    state.player.health = 0; state.phase = 'dead';
    announce(state, 'Le chargement est perdu. Ce parcours doit être repris depuis son entrée.', 5, 'tactical');
  } else if (state.phase !== 'extraction' && huntAuthoredReadyForExtractionV1(scene, state.completedObjectives)) {
    state.phase = 'extraction';
    if (scene.extractionMode !== 'memory') state.dropShip ??= createDropShipArrival();
    announce(state, scene.extractionMode === 'memory'
      ? 'Les actions de ce fragment sont accomplies. Rejoins le seuil de sortie puis utilise la commande Interagir.'
      : 'Les objectifs sont accomplis. Rejoins la balise et embarque pour valider le retour.', 5, 'narrative');
  }
  return !!step.message || step.newlyCompletedSiteIds.length > 0 || step.completedObjectiveIds.length > 0;
}

function makeGameState(
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  difficulty: DifficultyId,
  appearance: HunterAppearance,
  reducedGore: boolean,
  screenShakeEnabled: boolean,
  ecologyRunSeed: string | number = `${Date.now()}-${Math.random()}`,
  explorationProgress?: ExplorationProgress,
  insertionPlan: PlanetInsertionPlan = DEFAULT_PLAN,
  insertionRunId?: string,
  insertionShipId?: ShipId,
  customLevel: HuntCustomLevelV1 | null = null,
  preyContinuity?: PreyContinuityV1 | null,
  captiveSourceV10: readonly BoardingCaptiveActorV10[] = [],
  playerRecoverySpeedV1 = 1,
  supportSortieV2?: HuntSupportFlightConfigurationV2,
  fieldSupplyFlightV3?: FieldSupplyFlightV3,
  playerInjuryModeV1: PlayerInjuryModeV1 = "standard",
  playerTraumaEnabledV1 = false,
  reserveCaptureConfigV2?: ReserveCaptureExpeditionConfigV2,
): GameState {
  if (supportSortieV2 !== undefined && !isHuntSupportFlightConfigurationV2(supportSortieV2, undefined, mission.id)) {
    throw new TypeError("Invalid support departure configuration");
  }
  if (fieldSupplyFlightV3 !== undefined && !isFieldSupplyFlightV3(fieldSupplyFlightV3, undefined, mission.id)) {
    throw new TypeError("Invalid field supply departure configuration");
  }
  const exploration = normalizeExplorationProgress(explorationProgress);
  const oldPrey = !customLevel && preyContinuityEnabledV1(mission.id) && typeof ecologyRunSeed === "number" &&
    Number.isSafeInteger(ecologyRunSeed) && ecologyRunSeed >= 0
    ? normalizePreyContinuityV1(preyContinuity, mission.trophy.id, ecologyRunSeed)
    : null;
  const world = customLevel ? resolveHuntWorldV1(mission.id, exploration, customLevel)
    : applyExplorationWorld(worldBlueprintFor(mission.id), exploration);
  const armor = effectiveArmorStats(
    loadout.armorId,
    inventory.armorUpgrades[loadout.armorId] ?? 0,
  );
  const difficultyDef = DIFFICULTY_BY_ID[difficulty];
  const weaponAmmo = loadout.weaponIds.map((weaponId) => {
    const weapon = effectiveWeaponStats(
      weaponId,
      inventory.weaponUpgrades[weaponId] ?? 0,
    );
    return weaponModelAmmunitionCapacity(weaponId, selectedProducedArsenal(appearance, weaponId)?.id,
      weapon.ammo) ?? -1;
  }) as [number, number];
  const scanCount = Math.max(
    1,
    objectiveByKind(mission, "scan")?.targetCount ?? 3,
  );
  const recoverCount = objectiveByKind(mission, "recover")?.targetCount ?? 0;
  const scanStartX = world.width * 0.11;
  const scanEndX = world.width * 0.37;
  const scanNodes = Array.from({ length: scanCount }, (_, index) => ({
    id: `trace-${index + 1}`,
    x:
      scanCount === 1
        ? (scanStartX + scanEndX) / 2
        : scanStartX + (scanEndX - scanStartX) * (index / (scanCount - 1)),
    y: index % 2 === 0 ? FLOOR_Y - 36 : 395,
    scanned: false,
  }));
  const recoveryStartX = world.width * 0.44;
  const recoveryEndX = Math.max(
    recoveryStartX,
    world.bossArena.x - 420,
  );
  const recoveryNodeXs = safeObjectiveGroundPositions(
    world,
    recoverCount,
    { minX: recoveryStartX, maxX: recoveryEndX },
  );
  const recoveryNodes = Array.from({ length: recoverCount }, (_, index) => ({
    id: `technology-${index + 1}`,
    x: recoveryNodeXs[index],
    y: FLOOR_Y - 34,
    recovered: false,
  }));
  const usesV7Roster = isEnemyV7RosterEncounter(
    mission.id,
    ecologyRunSeed,
  );
  const ecologyDeck = usesV7Roster
    ? []
    : createEcologyEncounterDeck(
        mission.id,
        ecologyRunSeed,
        mission.enemyWaves.reduce((total, wave) => total + wave.count, 0),
      );
  const bossIdentityId = customLevel?.roster?.bossSpecies ?? bossArchetype(mission);
  const bossEcology = ecologyV8EnemyForId(bossIdentityId);
  const bossEcologyProfile = bossEcology
    ? ecologyV8RuntimeProfile(bossEcology)
    : null;
  const bossKind: EnemyKind =
    mission.boss.silhouette === "beast"
      ? "beast"
      : mission.boss.silhouette === "yautja"
        ? "yautja"
        : "human";
  const bossHeight = bossEcologyProfile
    ? Math.max(142, Math.round(bossEcologyProfile.height * 1.32))
    : bossKind === "beast"
      ? 142
      : 154;
  const bossWidth = bossEcologyProfile
    ? Math.max(156, Math.round(bossEcologyProfile.width * 1.38))
    : bossKind === "beast"
      ? 168
      : 106;
  const bossX = Math.min(
    world.bossArena.x + world.bossArena.width * 0.48,
    world.bossArena.x + world.bossArena.width - bossWidth - 60,
  );
  const bossPatrolLeft = world.bossArena.x + 30;
  const bossPatrolRight =
    world.bossArena.x + world.bossArena.width - bossWidth - 30;

  // V146: colours matching the biome lower visual detection a little (solo/coop only).
  const camouflageV146 = camouflageVisibilityV146(
    appearance, [mission.palette.ground, mission.palette.platform, mission.palette.haze], "solo");
  const harvest = harvestInventoryForV112(inventory);
  const state: GameState = {
    playerInjuryModeV1: normalizePlayerInjuryModeV1(playerInjuryModeV1),
    playerTraumaEnabledV1,
    playerRecoverySpeedV1: normalizePlayerRecoverySpeedV1(playerRecoverySpeedV1),
    customLevel,
    preyPreviousV1: oldPrey,
    fieldWorkAppearanceV270: appearance,
    insertion: createHuntInsertion(insertionPlan, huntRitesRunIdV77(mission.id, ecologyRunSeed), world),
    ...(customLevel?.id.startsWith("ship-boarding-") && captiveSourceV10.length
      ? { boardingCaptivesV10: captiveSourceV10.map(actor=>({...actor})) } : {}),
    insertionRunId: insertionRunId ?? huntRitesRunIdV77(mission.id, ecologyRunSeed),
    insertionShipId,
    camouflageV146,
    heavyWearHitsV146: [],
    plasmaColorV146: lightColorV146(appearance, "plasma", "") || undefined,
    plasmaLock: null,
    ecosystem: createCorpseDiscoveryV112(huntRitesRunIdV77(mission.id, ecologyRunSeed)),
    flayingToolOwned: ownsFieldToolV111(inventory, "flaying-tool"),
    harvestArmorIdV112: loadout.armorId,
    harvestDepotFreeV112: HARVEST_DEPOT_LIMIT_V112 - harvest.specimens.length,
    riteToolInitialConditionV112: harvest.toolCondition,
    riteToolReinforcedV112: harvest.reinforcedTool,
    huntRites: createRitesOfHuntV77(huntRitesRunIdV77(mission.id, ecologyRunSeed), mission.id),
    riteMenuCorpseId: null,
    riteOperationDamageStart: null,
    phase: "tracking",
    paused: false,
    elapsed: 0,
    cameraX: 0,
    cameraY: 0,
    worldScreenId: getWorldScreenAtX(mission.id, world.spawn.x).id,
    visitedScreenIds: discoverWorldScreen(mission.id, [], world.spawn.x),
    exploration,
    jumpAssist: freshJumpAssistState(),
    world,
    arsenal: createArsenalRuntime({
      loadout,
      inventory,
      difficultyId: difficulty,
    }),
    traps: [],
    mimicryProgramV275: cloneMimicryProgramV275(DEFAULT_MIMICRY_PROGRAM_V275),
    motionSensorsV275: [],
    motionRevealsV275: {},
    mimicryAvailableClipIdsV275: availableMimicryClipsV275([]).map(clip => clip.id),
    mimicryAudioEventsV275: [],
    mimicryCaptionV275: null,
    player: {
      x: world.spawn.x,
      y: world.floorY - 116,
      previousY: world.floorY - 116,
      width: 72,
      height: 116,
      velocityX: 0,
      velocityY: 0,
      facing: 1,
      grounded: true,
      aerialBoostUsed: false,
      health: armor.maxHealth,
      maxHealth: armor.maxHealth,
      stamina: armor.maxStamina,
      maxStamina: armor.maxStamina,
      energy: armor.maxEnergy + explorationBonuses(exploration).maxEnergy,
      maxEnergy: armor.maxEnergy + explorationBonuses(exploration).maxEnergy,
      medicomps: Math.max(
        0,
        armor.medicompCharges + difficultyDef.medicompModifier,
      ),
      activeWeaponSlot: 1,
      weaponAmmo,
      weaponAmmoLimitsV275: [...weaponAmmo],
      cloaked: false,
      maskOn: hunterInitialMaskState(appearance),
      aiming: false,
      aimAngle: 0,
      aimPoint: { x: 650, y: FLOOR_Y - 90 },
      climbing: false,
      climbZoneId: null,
      climbReattachSeconds: 0,
      climbGripExhausted: false,
      gauntletOpen: 0,
      bladeExtension: 0,
      dreadAngles: [0, 0, 0, 0, 0, 0, 0],
      dreadVelocities: [0, 0, 0, 0, 0, 0, 0],
      attackFlash: 0,
      melee: createHuntMeleeState(),
      invulnerability: 0,
      meleeCooldown: 0,
      weaponCooldown: 0,
      weaponChargeSeconds: 0,
      scanCooldown: 0,
      healCooldown: 0,
    },
    enemies: [],
    aiBrains: {},
    projectiles: [],
    goreParticles: [],
    scentNodes: [],
    noiseEvents: [],
    tracks: [],
    mud: {
      coating: 0,
      wetness: 0,
      thermalVisibility: 1,
      cloakShimmer: 0.08,
      footprintMultiplier: 0.15,
      scentMultiplier: 1,
    },
    scanNodes,
    recoveryNodes,
    purgeConsoleNodes: [
      {
        id: "purge-a",
        x: world.bossArena.x + world.bossArena.width * 0.2,
        y: FLOOR_Y - 46,
        recovered: false,
      },
      {
        id: "purge-b",
        x: world.bossArena.x + world.bossArena.width * 0.5,
        y: FLOOR_Y - 46,
        recovered: false,
      },
      {
        id: "purge-c",
        x: world.bossArena.x + world.bossArena.width * 0.8,
        y: FLOOR_Y - 46,
        recovered: false,
      },
    ],
    regularTrophyDrops: [],
    regularTrophyDropId: null,
    spawnedWaves: new Set(),
    ecologyDeck,
    ecologySpawnIndex: 0,
    completedObjectives: new Set(),
    honorEvents: [],
    honor: 0,
    kills: 0,
    scans: 0,
    supportKills: 0,
    damageTaken: 0,
    secondWindUsed: false,
    boss: {
      id: "mission-boss",
      archetype: bossIdentityId,
      kind: customLevel?.roster?.bossSpecies && bossEcologyProfile ? bossEcologyProfile.kind : bossKind,
      factionId: enemyCoordinationFactionId(
        bossIdentityId,
        bossKind,
        mission.id,
      ),
      x: bossX,
      y: FLOOR_Y - bossHeight,
      width: bossWidth,
      height: bossHeight,
      velocityX: 0,
      facing: -1,
      health:
        mission.boss.maxHealth * difficultyDef.enemyHealthMultiplier,
      maxHealth:
        mission.boss.maxHealth * difficultyDef.enemyHealthMultiplier,
      damage: 0,
      moveSpeed: mission.boss.moveSpeed,
      patrolLeft: bossPatrolLeft,
      patrolRight: bossPatrolRight,
      attackCooldown: 1.5,
      telegraph: 0,
      pendingAttackId: null,
      restrainedUntil: 0,
      hitFlash: 0,
      hitStunSeconds: 0,
      knockbackVelocityX: 0,
      knockbackVelocityY: 0,
      knockbackRestY: FLOOR_Y - bossHeight,
      scanned: false,
      alive: true,
      deathAnimation: 0,
      boss: true,
      active: false,
      waveActivationAt: null,
      lastTrackX: bossX,
      lastTrackAt: 0,
    },
    bossMechanics: createBossMechanicState(mission.id),
    bossVulnerabilityMultiplier: 1,
    bossThermalVisibility: 1,
    energyWeaponsLocked: false,
    bossHitPillar: false,
    brokenPillarIds: new Set(),
    disabledConsoleId: null,
    playerUsedRangedWeapon: false,
    playerUsedEnergyWeapon: false,
    bossDefeatedAt: null,
    trophyClaimedAt: null,
    trophyQuality: null,
    trophyClaim: null,
    trophyExtracting: false,
    trophyExtraction: 0,
    trophyCarried: false,
    retreatRequestedV1: false,
    preyFlightV1: null,
    preyEscapeCountV1: oldPrey?.escapeCount ?? 0,
    preyReengagedV1: false,
    trophyRitual: null,
    trophyVictory: null,
    dropShip: null,
    scanPulse: 0,
    message: customLevel ? "L'approche commence. Localise les signatures." : usesV7Roster
      ? "Écologie rare détectée : roster secondaire complet sur ce terrain."
      : "La chasse commence. Localise les signatures.",
    messageTimer: 4,
    screenShake: 0,
    rangedBossViolation: false,
    failureReported: false,
    nextProjectileId: 1,
    nextSignalId: 1,
    lastTrackX: world.spawn.x,
    lastTrackAt: 0,
    nextScentAt: 0,
    environmentDamage: 0,
    soundEvents: [],
    checkpointPositions: customLevel?.authoredScene ? [] : safeCheckpointPositions(
      world,
      difficultyDef.checkpointCount,
      { hazardMargin: 72 },
    ),
    nextCheckpointIndex: 0,
    lastCheckpoint: null,
    reducedGore,
    screenShakeEnabled,
  };

  if (state.insertion.plan.method === 'ship' && state.insertionShipId) {
    const art = carrierArtForShip(state.insertionShipId);
    const facing = art.nose.x < art.tail.x ? -1 : 1;
    const exitX = arrivalSurfaceShipGeometry(art, facing, state.world.floorY).exit.x;
    state.player.facing = state.player.x + state.player.width / 2 < exitX ? -1 : 1;
    for (const member of state.insertion.companions) member.facing = member.x + member.width / 2 < exitX ? -1 : 1;
  }
  if (customLevel?.authoredScene) initialiseAuthoredHuntV1(state, mission, difficulty);
  spawnEligibleWaves(state, mission, difficulty, "start", null);
  applyHuntInsertion(state, mission, difficulty);
  if (oldPrey) {
    // The target stays the SAME individual in the SAME authored world;
    // a flight relocates its patrol, never invents an off-world spawn.
    state.boss.x = oldPrey.lastSeenR4?.worldX ??
      preyEncounterPositionV1(oldPrey, state.boss.patrolLeft, state.boss.patrolRight);
    if (oldPrey.lastSeenR4) {
      // This is the exact authored neighbouring sector, not a new instance.
      // Extend the actor's existing movement corridor to include it, otherwise
      // a subsequent knockback would snap the body back to the old arena.
      state.boss.patrolLeft = Math.min(state.boss.patrolLeft, state.boss.x - 70);
      state.boss.patrolRight = Math.max(state.boss.patrolRight, state.boss.x + 70);
    }
    state.boss.y = state.world.floorY - state.boss.height - oldPrey.floorOffset;
    state.boss.knockbackRestY = state.boss.y;
    state.boss.lastTrackX = state.boss.x;
    state.boss.riteIntegrityLossV112 = oldPrey.anatomyLoss;
    state.boss.health = oldPrey.disposition === "unclaimed" ? 0 :
      Math.max(1, state.boss.maxHealth * oldPrey.healthFraction);
    if (oldPrey.disposition === "unclaimed") {
      // The unclaimed body remains dead until the usual search and secondary
      // objectives reveal the exact corpse for its final harvest.
      state.boss.alive = false;
      state.boss.riteFallVelocity = 0;
    }
  }
  if (supportSortieV2) {
    const frozen = cloneHuntSupportFlightConfigurationV2(supportSortieV2);
    state.supportLeaseV2 = frozen.lease;
    state.player.weaponMechanics = normalizeWeaponMechanics(state.player.weaponMechanics);
    state.player.weaponMechanics.scoutsV1 = frozen.scoutsV1;
  }
  if (fieldSupplyFlightV3) {
    const frozen = cloneFieldSupplyFlightV3(fieldSupplyFlightV3);
    const seeded = seedFieldSupplyArsenalV3(state.arsenal, frozen);
    if (!seeded) throw new TypeError("Field supply allocation does not match the equipped native arsenal");
    state.fieldSupplyFlightV3 = frozen;
    state.arsenal = seeded;
  }
  getHuntFacePerformance(state).cloakProfile = selectedYautjaCloakProfile(appearance);
  if (reserveCaptureConfigV2) attachReserveCaptureExpeditionV2(state, reserveCaptureConfigV2);
  return state;
}

/** A new physical actor is instantiated from its native profile. The campaign
 * boss and waves are absent; no completed quest or counter becomes a body. */
function attachReserveCaptureExpeditionV2(state: GameState, raw: ReserveCaptureExpeditionConfigV2): void {
  const config = readHuntCaptureConfigV2(raw), scene = config && reserveCaptureExpeditionSceneV2(config);
  if (!config || !scene || state.world.missionId !== scene.mission.id || !state.customLevel ||
      JSON.stringify(huntCustomLevelBindingV1(state.customLevel)) !== JSON.stringify(huntCustomLevelBindingV1(scene.level)))
    throw new TypeError('Cette expédition ne correspond pas à son profil et à son terrain.');
  const profile = reserveCaptureDefinitionV2(config.profileSource, config.profileDefinitionId)!;
  const physical = profile.sourcePhysical, model = MISSION_BY_ID[scene.mission.id].enemyWaves[0];
  const actor = makeEnemy(config.actorId, physical.combatArchetype ?? profile.definitionId, scene.mission.id, state.world.spawn.x + 700, state.world.width,
    physical.maxHealth ?? model?.health ?? 100, physical.damage ?? model?.damage ?? 8,
    physical.speed ?? model?.moveSpeed ?? 80, 1, 1);
  actor.archetype = profile.definitionId;
  // Non-HuntCanvas profiles transfer their original dimensions/statistics and
  // native artwork explicitly. Existing V7/V8 animation/AI stays its own path.
  if (!['hunt-ecology-v8', 'hunt-legacy-v7', 'hunt-base'].includes(config.profileSource)) {
    actor.kind = physical.runtimeKind ?? (profile.bodyKind === 'human' || profile.bodyKind === 'synthetic' ? 'human' : profile.bodyKind === 'yautja' ? 'yautja' : 'beast');
    actor.width = physical.width ?? (physical.radius === undefined ? actor.width : physical.radius * 2);
    actor.height = physical.height ?? (physical.radius === undefined ? actor.height : physical.radius * 2);
    actor.health = actor.maxHealth = physical.maxHealth ?? actor.maxHealth;
    actor.damage = physical.damage ?? actor.damage;
    actor.moveSpeed = physical.speed ?? actor.moveSpeed;
    actor.factionId = `capture-profile:${profile.source}`;
  }
  if (physical.mobility === 'stationary') actor.moveSpeed = 0;
  Object.assign(actor, reserveCaptureActorStatsV2(config));
  actor.health = actor.maxHealth;
  const safe = resolveNearestSafeGroundX(state.world, actor.x + actor.width / 2,
    { minX: state.world.spawn.x + 260, maxX: state.world.bossArena.x - actor.width - 80 }, actor.width / 2 + 28);
  if (safe !== null) actor.x = safe - actor.width / 2;
  actor.y = state.world.floorY - actor.height - (physical.mobility === 'flying' ? 70 : 0);
  if (physical.waterOnly) {
    const water = state.customLevel.terrain?.waters?.[0];
    if (!water) throw new TypeError('Une espèce strictement aquatique exige son volume d’eau physique.');
    actor.x = clamp(actor.x, water.x + 12, water.x + water.width - actor.width - 12);
    actor.y = state.world.floorY - actor.height * 0.65;
  }
  actor.knockbackRestY = actor.y; actor.patrolLeft = Math.max(50, actor.x - 280); actor.patrolRight = Math.min(state.world.width - actor.width, actor.x + 400);
  state.reserveCaptureV2 = createHuntCaptureRuntimeV2(config);
  // Native resume materializes this empty list. Keep the dedicated source's
  // first checkpoint canonical too, so mounting adds no field or revision.
  state.boardingCaptivesV10 = [];
  state.enemies = [actor]; state.aiBrains = { [actor.id]: createAiBrain(actor.id, actor.kind) };
  state.scanNodes = []; state.recoveryNodes = []; state.purgeConsoleNodes = [];
  state.phase = 'target'; state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  state.message = profile.name + ' : approche au filet. Sécurise la cible à portée avec [E], puis ramène cette même prise au vaisseau.';
  state.messageTimer = 8;
}

/** Applied only to a new simulation; restored enemies and awareness are never reinserted. */
function applyHuntInsertion(state: GameState, mission: MissionDefinition, difficulty: DifficultyId): void {
  if (state.customLevel?.authoredScene) {
    state.insertion.patrolIds = [];
    state.insertion.alertedIds = [];
    return;
  }
  // A real boarding uses its ship's existing crew/enemies, NOT planetary
  // insertion patrols or an off-world dropship. A recruited triad may spawn
  // as physical allies at the original entry airlock only when explicitly
  // supplied by the campaign launch.
  if (state.customLevel?.id.startsWith("ship-boarding-")) {
    state.insertion.patrolIds = [];
    state.insertion.alertedIds = [];
    if (state.insertion.companions.length) {
      state.message = "Escouade embarquée au sas : les chasseurs suivent tes ordres.";
      state.messageTimer = 4;
    }
    return;
  }
  const pressure = planetInsertionPressure(state.insertion.plan);
  const template = mission.enemyWaves.find(wave => wave.trigger === 'start') ?? mission.enemyWaves[0];
  const originalEnemies = state.enemies.filter(enemy => {
    const ecology = ecologyV8EnemyForId(enemy.archetype);
    return !ecology || ecologyV8RuntimeProfile(ecology).mobility !== 'stationary';
  });
  const actualPatrolIds: string[] = [];
  if (template) for (const [index, placement] of huntInsertionPatrols(state.insertion.plan, state.world, state.insertion.runId).entries()) {
    if (state.enemies.some(enemy => enemy.id === placement.id)) { actualPatrolIds.push(placement.id); continue; }
    // Reuse this encounter's already loaded species, without consuming its scripted ecology deck.
    const archetype = originalEnemies[index % Math.max(1, originalEnemies.length)]?.archetype ?? template.archetype;
    const enemy = makeEnemy(placement.id, archetype, mission.id, placement.centerX, state.world.width,
      template.health, template.damage, template.moveSpeed, DIFFICULTY_BY_ID[difficulty].enemyHealthMultiplier,
      DIFFICULTY_BY_ID[difficulty].enemyDamageMultiplier);
    const centerX = resolveNearestSafeGroundX(state.world, placement.centerX,
      { minX: state.world.spawn.x + 950, maxX: state.world.bossArena.x - 200 }, enemy.width / 2 + 28);
    if (centerX === null) continue;
    enemy.x = centerX - enemy.width / 2; enemy.y = state.world.floorY - enemy.height;
    enemy.knockbackRestY = enemy.y;
    enemy.patrolLeft = Math.max(state.world.spawn.x + 850, enemy.x - 220);
    enemy.patrolRight = Math.min(state.world.width - enemy.width - 40, enemy.x + 220);
    enemy.facing = -1;
    state.enemies.push(enemy);
    state.aiBrains[enemy.id] = createAiBrain(enemy.id, enemy.kind);
    actualPatrolIds.push(enemy.id);
  }
  state.insertion.patrolIds = actualPatrolIds;
  if (pressure.initialSuspicion <= 0) return;
  const vacuum = mission.id === ACHERON_VACUUM_MISSION;
  const arrival = { x: state.insertion.origin.x, y: state.insertion.origin.y - 60 };
  for (const enemy of state.enemies) {
    if (enemy.boss || state.insertion.alertedIds.includes(enemy.id) ||
        (!actualPatrolIds.includes(enemy.id) && Math.abs(enemy.x - state.insertion.origin.x) > 2_200)) continue;
    if (vacuum && !canAcheronObserveFlash(state, enemy, arrival)) continue;
    const brain = state.aiBrains[enemy.id] ?? createAiBrain(enemy.id, enemy.kind);
    state.aiBrains[enemy.id] = { ...brain, mode: 'search', suspicion: Math.max(brain.suspicion, pressure.initialSuspicion),
      lastKnownTarget: { x: state.insertion.origin.x, y: state.insertion.origin.y - 60 }, timeInMode: 0 };
    state.insertion.alertedIds.push(enemy.id);
  }
  state.message = state.insertion.plan.method === 'ship'
    ? vacuum
      ? 'Les sentinelles à portée peuvent repérer la lueur du moteur.'
      : state.insertion.plan.shipCloak
        ? 'Approche camouflée terminée. Des patrouilles enquêtent sur le bruit des moteurs.'
        : 'Vaisseau repéré. Des patrouilles cherchent le point d’atterrissage.'
    : 'La triade est au sol. Les chasseurs attendent tes ordres.';
  state.messageTimer = 5;
}

function podSafetyInput(state: GameState): HuntPodSafetyInput {
  return { player: state.player, companions: state.insertion?.companions ?? [],
    operational: !state.paused && state.player.health > 0 &&
      (state.phase === 'tracking' || state.phase === 'target' || state.phase === 'trophy') &&
      !state.trophyExtracting && !state.huntRites?.operation && !state.riteMenuCorpseId };
}

function commandHuntPod(state: GameState): boolean {
  // No capsule stands on a hosted level: its self-destruct command stays inert.
  if (state.customLevel) return false;
  if (state.paused || state.phase === 'dead' || state.phase === 'finished' || state.player.health <= 0) return false;
  const recovery = state.insertion?.podRecovery;
  const anchors = state.insertion ? huntPodAnchors(state.insertion.plan, state.world) : [];
  const safety = huntPodSafety(recovery, anchors, podSafetyInput(state));
  const result = commandHuntPodRecovery(recovery, anchors, podSafetyInput(state));
  if (result.event === 'armed') {
    announce(state, 'Autodestruction armée · 3 secondes. La télécommande permet encore d’annuler.', 3, 'tactical');
    queueSound(state, 'pod-arm');
  } else if (result.event === 'cancelled') {
    announce(state, 'Autodestruction annulée. Capsules conservées.', 3);
    queueSound(state, 'pod-cancel');
  } else {
    announce(state, huntPodSafetyText(result.reason, safety.blockedMemberId), 3);
  }
  return result.event !== 'blocked';
}

function updateHuntPodRecovery(state: GameState, delta: number): void {
  // Pause, an inactive tab and the opening briefing never consume the timer.
  if (state.paused || !state.insertion?.podRecovery) return;
  const recovery = state.insertion.podRecovery;
  const anchors = huntPodAnchors(state.insertion.plan, state.world);
  const input = podSafetyInput(state);
  const safety = huntPodSafety(recovery, anchors, input);
  const result = stepHuntPodRecovery(recovery, anchors, input, delta, state.elapsed);
  if (result.event === 'cancelled') {
    announce(state, `Autodestruction suspendue. ${huntPodSafetyText(result.reason, safety.blockedMemberId)}`, 4, 'tactical');
    queueSound(state, 'pod-cancel');
  }
  if (result.event !== 'detonated') return;
  const covers = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const vacuum = state.world.missionId === ACHERON_VACUUM_MISSION;
  for (const pod of anchors) {
    emitNoise(state, 'weapon', 1, HUNT_POD_RECOVERY.noiseRadius, pod, `pod-recovery:${pod.id}`);
  }
  const noises = state.noiseEvents.slice(-anchors.length);
  for (const enemy of state.enemies) {
    if (!enemy.alive || !enemy.active || enemy.boss) continue;
    const position = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
    const signals = vacuum
      ? anchors.filter(pod => canAcheronObserveFlash(state, enemy, { x: pod.x, y: pod.y - 24 }))
      : noises.filter(noise => perceivedNoise(noise, { position, elapsedSeconds: state.elapsed,
        hearingMultiplier: enemy.kind === 'beast' ? 1.28 : enemy.kind === 'yautja' ? 1.15 : 1,
        occlusion: calculateLineOfSightOcclusion(position, noise, covers), wind: sampleWind(state.world.wind, state.elapsed, position.x) }));
    if (!signals.length) continue;
    recovery.alertedIds.push(enemy.id);
    const nearest = signals.sort((a, b) => distance(a, position) - distance(b, position))[0];
    const brain = state.aiBrains[enemy.id] ?? createAiBrain(enemy.id, enemy.kind);
    if (brain.mode !== 'engage' && brain.mode !== 'flee') state.aiBrains[enemy.id] = { ...brain, mode: 'search',
      suspicion: Math.max(brain.suspicion, .72), lastKnownTarget: { x: nearest.x, y: nearest.y - 60 }, timeInMode: 0 };
  }
  const attenuation = Math.max(0, 1 - safety.nearestDistance / 1_200);
  if (state.screenShakeEnabled) state.screenShake = Math.max(state.screenShake, 9 * attenuation);
  queueSound(state, 'pod-detonate');
  announce(state, 'Capsules détruites. Le souffle peut attirer les patrouilles vers le site d’insertion.', 5, 'tactical');
}

function companionPlayerState(player: PlayerState, member: HuntCompanion): PlayerState {
  const closeKitV27=companionCloseCombatKitV27(member.id,member.order);
  return { ...player, ...member, previousY: member.y, cloaked: false, maskOn: true, aiming: false,
    medicompTreatment: undefined,
    aimAngle: member.facing > 0 ? 0 : Math.PI, aimPoint: { x: member.x + member.facing * 100, y: member.y + 45 },
    climbZoneId: null, canopySwing: null, activeWeaponSlot: closeKitV27.weaponSlot, gauntletOpen: 0,
    bladeExtension: closeKitV27.bladeExtensionOnStrike ?
      (member.attackFlash > 0 ? 1 : .25) : .1, weaponCooldown: 0, weaponChargeSeconds: 0,
    melee: createHuntMeleeState(), dreadAngles: Array.from({ length: 8 }, () => 0),
    dreadVelocities: Array.from({ length: 8 }, () => 0) };
}

/** Selection and combat must use the same body's visual, thermal and local signals. */
function regularEnemyContactV20(
  state: GameState,
  enemy: EnemyState,
  target: Pick<PlayerState, "x" | "y" | "width" | "height" | "velocityX"> & { cloaked?: boolean },
  companion = false,
) {
  const selfPosition = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
  const targetPosition = { x: target.x + target.width / 2, y: target.y + target.height / 2 };
  const targetDistance = distance(selfPosition, targetPosition);
  const detectionMultiplier = DIFFICULTY_BY_ID[state.arsenal.difficultyId].detectionMultiplier;
  const visionRange = (enemy.kind === "human" ? 590 : enemy.kind === "yautja" ? 680 : 440) * detectionMultiplier;
  const cloakVisibility = target.cloaked
    ? clamp(.04 + state.mud.cloakShimmer + cloakDisturbanceVisibilityV1(cloakDisturbanceRemaining(state), HUNT_HONOR_CODE) +
      Math.abs(target.velocityX) / 1350, .04, .68)
    : 1;
  const intactCovers = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const coverOcclusion = calculateLineOfSightOcclusion(selfPosition, targetPosition, intactCovers);
  const structuralOcclusion = huntStructuralBarrierV94(selfPosition, targetPosition, state.world.platforms);
  const targetOccluded = structuralOcclusion || coverOcclusion >= .9;
  const targetInFront = (targetPosition.x >= selfPosition.x ? 1 : -1) === enemy.facing;
  const facingVisibility = targetInFront ? 1 : targetDistance <= 145 ? .52 : .18;
  const visualContact = clamp(1 - targetDistance / visionRange, 0, 1) * cloakVisibility *
    (companion || target.cloaked ? 1 : state.camouflageV146 ?? 1) * facingVisibility *
    (1 - coverOcclusion * .9) * (targetOccluded ? 0 : 1);
  const thermalContact = enemy.authoredActorIdV1 || enemy.kind === "human" ? 0 :
    clamp(1 - targetDistance / (visionRange * 1.15), 0, 1) * (companion ? 1 : state.mud.thermalVisibility) *
    (targetInFront ? 1 : .42) * (1 - coverOcclusion * .66) * (targetOccluded ? 0 : 1);
  const vacuumSignal = state.world.missionId === ACHERON_VACUUM_MISSION && !companion
    ? detectAcheronHunter(state, enemy, structuralOcclusion || coverOcclusion >= .72)
    : null;
  return { selfPosition, targetPosition, targetDistance, detectionMultiplier, intactCovers,
    visualContact, thermalContact, vacuumSignal, cloakVisibility, structuralOcclusion,
    hasDirectContact: Math.max(visualContact, thermalContact * .82, vacuumSignal?.strength ?? 0) >= .34 };
}

/** A nearer but unperceived hunter cannot mask an exposed escort, or vice versa. */
function visibleHuntCompanionTarget(state: GameState, enemy: EnemyState): HuntCompanion | null {
  if (!state.insertion?.companions.some(member => member.status === "active")) return null;
  const playerContact = regularEnemyContactV20(state, enemy, state.player);
  const playerDistance = playerContact.hasDirectContact ? playerContact.targetDistance : Infinity;
  let selected: HuntCompanion | null = null;
  let selectedDistance = Math.min(460, playerDistance);
  for (const member of state.insertion?.companions ?? []) {
    if (member.status !== "active" || !boardingNativePassengerOnDeckV13(state.boardingReturnV13, "crew", member.id)) continue;
    const contact = regularEnemyContactV20(state, enemy, member, true);
    if (!contact.hasDirectContact || contact.targetDistance >= selectedDistance) continue;
    selected = member;
    selectedDistance = contact.targetDistance;
  }
  return selected;
}

function updateHuntInsertionCompanions(state: GameState, mission: MissionDefinition, delta: number,
  loyaltyPledgedIds?: ReadonlySet<ExpeditionMemberId>,
  masteryCombatV22?: Readonly<Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>>>,
  trainingDoctrineV23?: Readonly<Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>>>,
  cooperationDamageBonusV23?: ReadonlyMap<ExpeditionMemberId, number>): void {
  if (!state.insertion || state.paused || state.player.health <= 0 || state.phase === 'dead' || state.phase === 'finished') return;
  const nativeReturn = state.boardingReturnV13?.phase === "return";
  const insertion = nativeReturn ? { ...state.insertion, companions: state.insertion.companions.filter(member =>
    boardingNativePassengerOnDeckV13(state.boardingReturnV13, "crew", member.id)) } : state.insertion;
  const escortWorld = nativeReturn ? { ...state.world,
    extraction: { x: state.insertion.origin.x, y: state.world.floorY } } : state.world;
  const strikes = stepHuntCompanions(insertion, { delta, elapsed: state.elapsed, world: escortWorld,
    player: state.player, enemies: state.enemies, extracting: state.phase === 'extraction',
    loyaltyPledgedIds, masteryCombatV22, trainingDoctrineV23, cooperationDamageBonusV23,
    boardingRunIdV16: state.customLevel?.id.startsWith("ship-boarding-") ? state.insertionRunId : undefined,
    enemyBrains: state.aiBrains,
    covers: state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id)),
    boardingProgress: state.dropShip ? dropShipVisual(state.dropShip, state.world.extraction.x).boardingProgress : 0 });
  for (const strike of strikes) {
    const enemy = state.enemies.find(target => target.id === strike.enemyId && target.active && target.alive && !target.boss);
    if (!enemy) continue;
    damageEnemy(state, mission, enemy, strike.damage, 'melee', strike.memberId);
    const member = state.insertion.companions.find(entry => entry.id === strike.memberId)!;
    emitNoise(state, 'melee', .46, 250, { x: member.x + member.width / 2, y: member.y + member.height / 2 }, member.id);
  }
}

type HuntCompanionCommand = HuntTacticalOrderV25 | 'aid' | 'leave';
function commandHuntCompanion(state: GameState, id: ExpeditionMemberId, command: HuntCompanionCommand): boolean {
  if (!state.insertion || state.player.health <= 0 || state.phase === 'dead' || state.phase === 'finished' ||
      state.trophyExtracting || state.dropShip?.phase === 'boarding' || state.dropShip?.phase === 'departure') return false;
  const member = state.insertion.companions.find(entry => entry.id === id);
  if (!member) return false;
  const boardingStatus = boardingNativePassengerStatusV13(state.boardingReturnV13, "crew", id);
  if (boardingStatus === "embarked" || boardingStatus === "left-behind") return false;
  // The host's return HUD owns the explicit, checkpointed abandon decision.
  if (state.boardingReturnV13?.phase === "return" && command === "leave") return false;
  const name = expeditionMember(id)!.name;
  if (command === 'aid') {
    if (!aidHuntCompanion(member, state.player, state.world, state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id)))) return false;
    announce(state, `${name} stabilisé : une charge de médicomp utilisée.`, 3);
  } else if (command === 'leave') {
    if (state.phase !== 'extraction' || !state.player.grounded ||
        Math.abs(state.player.x + state.player.width / 2 - state.world.extraction.x) > 115 ||
        !missingHuntCompanions(state.insertion, state.world).some(entry => entry.id === id)) return false;
    member.status = 'left-behind'; member.velocityX = 0; member.velocityY = 0; member.climbing = false;
    announce(state, `${name} reste sur place. Son rapatriement devra être organisé au vaisseau.`, 5);
  } else {
    if (member.status !== 'active') return false;
    // Extraction is a PHYSICAL return order, only available in the real
    // extraction phase. It does not mark a distant hunter as boarded.
    if (command === 'extract' && state.phase !== 'extraction') return false;
    member.order = command;
    if (command === 'hold') member.velocityX = 0;
    const meaning:Record<HuntTacticalOrderV25,string> = {
      follow:'je te suis.',
      hold:'je tiens la position.',
      guard:'je couvre ton avancée.',
      regroup:'je me replie vers toi.',
      extract:'je rejoins la balise ; embarquement à confirmer.',
    };
    announce(state, name + ' : ' + meaning[command], 2.2);
  }
  if (state.boardingReturnV13?.escape) state.boardingReturnV13 = { ...state.boardingReturnV13,
    escape: projectBoardingNativeEscapeV13(state.boardingReturnV13.escape, state) };
  return true;
}

function clonePlayerState(player: PlayerState): PlayerState {
  const melee = normalizeHuntMeleeState(
    (player as PlayerState & { melee?: unknown }).melee,
  );
  return {
    ...player,
    aimPoint: { ...player.aimPoint },
    canopySwing: player.canopySwing ? { ...player.canopySwing } : null,
    ...(player.medicompTreatment ? { medicompTreatment: { ...player.medicompTreatment } } : {}),
    weaponAmmo: [...player.weaponAmmo] as [number, number],
    ...(player.weaponAmmoLimitsV275 ? { weaponAmmoLimitsV275: [...player.weaponAmmoLimitsV275] as [number, number] } : {}),
    ...(player.weaponMechanics ? { weaponMechanics: normalizeWeaponMechanics(player.weaponMechanics) } : {}),
    dreadAngles: [...player.dreadAngles],
    dreadVelocities: [...player.dreadVelocities],
    dreadDriveV1: undefined,
    melee,
  };
}

function cloneEnemyState(enemy: EnemyState): EnemyState {
  return {
    ...enemy,
    ...(enemy.weaponBleed ? { weaponBleed: { ...enemy.weaponBleed } } : {}),
    ...(enemy.weaponBurnV275 ? { weaponBurnV275: { ...enemy.weaponBurnV275 } } : {}),
    ...(enemy.hydraHeads ? { hydraHeads: { ...enemy.hydraHeads } } : {}),
    hitStunSeconds:
      Number.isFinite(enemy.hitStunSeconds) && enemy.hitStunSeconds > 0
        ? enemy.hitStunSeconds
        : 0,
    knockbackVelocityX: Number.isFinite(enemy.knockbackVelocityX)
      ? enemy.knockbackVelocityX
      : 0,
    knockbackVelocityY: Number.isFinite(enemy.knockbackVelocityY)
      ? enemy.knockbackVelocityY
      : 0,
    knockbackRestY: Number.isFinite(enemy.knockbackRestY)
      ? enemy.knockbackRestY
      : enemy.y,
  };
}

function cloneProjectileState(projectile: ProjectileState): ProjectileState {
  return {
    ...projectile,
    ...(projectile.netCaptureV275 ? { netCaptureV275: { ...projectile.netCaptureV275 } } : {}),
    hitEnemyIds: projectile.hitEnemyIds
      ? [...projectile.hitEnemyIds]
      : undefined,
  };
}

function cloneTrophyRitual(
  ritual: TrophyRitualState | null,
): TrophyRitualState | null {
  return ritual
    ? { ...ritual, sequence: [...ritual.sequence] }
    : null;
}

function cloneAiBrains(
  brains: Record<string, AiBrain>,
): Record<string, AiBrain> {
  return Object.fromEntries(
    Object.entries(brains).map(([id, brain]) => [
      id,
      {
        ...brain,
        lastKnownTarget: brain.lastKnownTarget
          ? { ...brain.lastKnownTarget }
          : null,
        alertedAllyIds: [...brain.alertedAllyIds],
      },
    ]),
  );
}

function cloneBossMechanics(
  mechanics: BossMechanicState,
): BossMechanicState {
  const clone = mechanics.missionId === "volcano-bad-blood"
    ? {
        ...mechanics,
        disabledConsoleIds: [...mechanics.disabledConsoleIds],
      }
    : mechanics.missionId === "ruins-ancient-guardian" && mechanics.guardianAdaptation
      ? { ...mechanics, guardianAdaptation: { ...mechanics.guardianAdaptation } }
      : { ...mechanics };
  if (mechanics.audioDecoy) {
    clone.audioDecoy = {
      ...mechanics.audioDecoy,
      heardDeviceIds: [...mechanics.audioDecoy.heardDeviceIds],
      target: mechanics.audioDecoy.target ? { ...mechanics.audioDecoy.target } : null,
    };
  }
  return clone;
}

function cloneArsenalRuntime(
  arsenal: ArsenalRuntimeState,
): ArsenalRuntimeState {
  return {
    ...arsenal,
    ...(arsenal.recoveredDevicesV276 ? { recoveredDevicesV276: cloneHuntDeviceRecoveryLedgerV276(arsenal.recoveredDevicesV276) } : {}),
    slots: arsenal.slots.map((slot) => ({ ...slot })) as [
      ArsenalRuntimeState["slots"][0],
      ArsenalRuntimeState["slots"][1],
    ],
    activeEffects: arsenal.activeEffects.map((effect) => ({
      ...effect,
      origin: { ...effect.origin },
      target: { ...effect.target },
    })),
  };
}

function captureCheckpoint(
  state: GameState,
  mode: "retry" | "resume" = "retry",
): MissionCheckpointPayload {
  const checkpointPlayer = clonePlayerState(state.player);
  for (const projectile of mode === "retry" ? state.projectiles : []) {
    if (
      projectile.hostile ||
      projectile.recovery === "none" ||
      projectile.recovery === undefined ||
      projectile.weaponSlotIndex === undefined ||
      projectile.maximumAmmo === undefined
    ) {
      continue;
    }
    const slotIndex = projectile.weaponSlotIndex;
    checkpointPlayer.weaponAmmo[slotIndex] = Math.min(
      projectile.maximumAmmo,
      checkpointPlayer.weaponAmmo[slotIndex] + 1,
    );
  }
  const houndMark = restoreHoundMarkV147(state.houndMarkV147, state.houndFieldV147, state.elapsed, state.enemies);
  return {
    ...(state.reserveCaptureV2 ? { reserveCaptureV2: structuredClone(state.reserveCaptureV2) } : {}),
    ...(state.supportLeaseV2 ? { supportLeaseV2: { ...state.supportLeaseV2 } } : {}),
    ...(state.fieldSupplyFlightV3 ? { fieldSupplyFlightV3: cloneFieldSupplyFlightV3(state.fieldSupplyFlightV3) } : {}),
    insertion: state.insertion ? cloneHuntInsertion(state.insertion) : undefined,
    ...(state.boardingCaptivesV10 ? { boardingCaptivesV10:
      state.boardingCaptivesV10.map(actor=>({...actor})) } : {}),
    ...(state.boardingReturnV13 ? { boardingReturnV13:
      JSON.parse(JSON.stringify(state.boardingReturnV13)) as BoardingNativeSessionV13 } : {}),
    ...(state.customLevel?.id.startsWith("ship-boarding-") ? {
      boardingRaisedAlertIdsV13: [...(state.boardingRaisedAlertIdsV13 ?? [])],
    } : {}),
    ecosystem: state.ecosystem ? JSON.parse(JSON.stringify(state.ecosystem)) : undefined,
    huntRites: state.huntRites ? JSON.parse(JSON.stringify(state.huntRites)) : undefined,
    ...(state.fieldGadgetsV1 ? { fieldGadgetsV1: normalizeFieldGadgetsV1(state.fieldGadgetsV1,
      state.huntRites.runId, state.world.missionId)! } : {}),
    ...(state.houndTrackingV4 ? { houndTrackingV4: snapshotHoundTrackingV4(state.houndTrackingV4) } : {}),
    riteOperationDamageStart: state.riteOperationDamageStart ?? null,
    exploration: normalizeExplorationProgress(state.exploration),
    visitedScreenIds: [...(state.visitedScreenIds ?? [])],
    phase: state.phase,
    elapsed: state.elapsed,
    player: checkpointPlayer,
    projectiles: mode === "resume" ? state.projectiles.map(cloneProjectileState) : [],
    scentNodes: state.scentNodes.map((node) => ({ ...node })),
    noiseEvents: state.noiseEvents.map((event) => ({ ...event })),
    tracks: state.tracks.map((track) => ({ ...track })),
    enemies: state.enemies.map(cloneEnemyState),
    aiBrains: cloneAiBrains(state.aiBrains),
    scanNodes: state.scanNodes.map((node) => ({ ...node })),
    ...(state.wristcomp ? { wristcomp: state.wristcomp } : {}),
    ...(state.customLevel ? { customLevelV1: huntCustomLevelBindingV1(state.customLevel) } : {}),
    recoveryNodes: state.recoveryNodes.map((node) => ({ ...node })),
    purgeConsoleNodes: state.purgeConsoleNodes.map((node) => ({ ...node })),
    regularTrophyDrops: state.regularTrophyDrops.map((drop) => ({
      ...drop,
      claim: { ...drop.claim },
    })),
    regularTrophyDropId: state.regularTrophyDropId,
    spawnedWaves: new Set(state.spawnedWaves),
    ecologySpawnIndex: state.ecologySpawnIndex,
    completedObjectives: new Set(state.completedObjectives),
    honorEvents: state.honorEvents.map((event) => ({ ...event })),
    honor: state.honor,
    kills: state.kills,
    scans: state.scans,
    supportKills: state.supportKills,
    damageTaken: state.damageTaken,
    ...(state.houndFieldV147 ? { houndFieldV147: snapshotHoundFieldV147(state.houndFieldV147) } : {}),
    ...(houndMark ? { houndMarkV147: houndMark } : {}),
    secondWindUsed: state.secondWindUsed,
    ...(state.playerAnatomicalTraumaV1 ? { playerAnatomicalTraumaV1: { ...state.playerAnatomicalTraumaV1 } } : {}),
    boss: cloneEnemyState(state.boss),
    bossMechanics: cloneBossMechanics(state.bossMechanics),
    bossVulnerabilityMultiplier: state.bossVulnerabilityMultiplier,
    bossThermalVisibility: state.bossThermalVisibility,
    energyWeaponsLocked: state.energyWeaponsLocked,
    brokenPillarIds: new Set(state.brokenPillarIds),
    mud: { ...state.mud },
    bossHitPillar: state.bossHitPillar,
    disabledConsoleId: state.disabledConsoleId,
    playerUsedRangedWeapon: state.playerUsedRangedWeapon,
    playerUsedEnergyWeapon: state.playerUsedEnergyWeapon,
    bossDefeatedAt: state.bossDefeatedAt,
    trophyClaimedAt: state.trophyClaimedAt,
    trophyQuality: state.trophyQuality,
    trophyClaim: state.trophyClaim ? { ...state.trophyClaim } : null,
    trophyExtracting: state.trophyExtracting,
    trophyExtraction: state.trophyExtraction,
    trophyCarried: state.trophyCarried,
    retreatRequestedV1: state.retreatRequestedV1 === true,
    preyFlightV1: state.preyFlightV1 ? { ...state.preyFlightV1 } : null,
    preyEscapeCountV1: state.preyEscapeCountV1 ?? 0,
    preyReengagedV1: state.preyReengagedV1 === true,
    trophyRitual: cloneTrophyRitual(state.trophyRitual),
    trophyVictory: state.trophyVictory ? { ...state.trophyVictory } : null,
    dropShip: state.dropShip ? { ...state.dropShip } : null,
    rangedBossViolation: state.rangedBossViolation,
    nextProjectileId: state.nextProjectileId,
    nextSignalId: state.nextSignalId,
    arsenal: cloneArsenalRuntime(state.arsenal),
    traps: state.traps.map(trap => isMimicryTrapV275(trap) ? cloneMimicryTrapV275(trap) : { ...trap }),
    mimicryProgramV275: cloneMimicryProgramV275(state.mimicryProgramV275),
    motionSensorsV275: state.motionSensorsV275.map(cloneMotionDetectorV275),
    ...(state.laserMineNetwork ? { laserMineNetwork: cloneLaserMineNetwork(state.laserMineNetwork) } : {}),
  };
}

const ACTIVE_HUNT_SNAPSHOT_VERSION = 1 as const;
const ACTIVE_HUNT_PHASES = new Set<HuntPhase>([
  "tracking",
  "target",
  "trophy",
  "extraction",
]);

interface RestoredActiveHuntSnapshot {
  checkpoint: MissionCheckpointPayload;
  nextCheckpointIndex: number;
}
// Pure checkpoint decoding shares these structural types only. It never
// imports or mounts this component at runtime.
export type { EnemyKind, EnemyState, HuntPhase, MedicompTreatment, MissionCheckpointPayload, RestoredActiveHuntSnapshot };

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteJsonNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "string");
}

function hasFiniteFields(
  value: JsonObject,
  fields: readonly string[],
): boolean {
  return fields.every((field) => isFiniteJsonNumber(value[field]));
}

function isValidSerializedHuntActor(value: JsonObject): boolean {
  return hasFiniteFields(value, ["x", "y", "width", "height", "health", "maxHealth"]) &&
    Math.abs(value.x as number) <= 1_000_000 && Math.abs(value.y as number) <= 1_000_000 &&
    (value.width as number) > 0 && (value.width as number) <= 2_048 &&
    (value.height as number) > 0 && (value.height as number) <= 2_048 &&
    (value.maxHealth as number) > 0 && (value.maxHealth as number) <= 1_000_000_000 &&
    (value.health as number) >= 0 && (value.health as number) <= (value.maxHealth as number);
}

function isValidSerializedHuntProjectile(value: JsonObject): boolean {
  return hasFiniteFields(value, ["x", "y", "velocityX", "velocityY", "radius", "damage", "life", "coverGraceSeconds"]) &&
    (value.radius as number) > 0 && (value.radius as number) <= 512 &&
    (value.damage as number) >= 0 && (value.life as number) >= 0 &&
    (value.coverGraceSeconds as number) >= 0 && typeof value.hostile === "boolean" &&
    (value.hitEnemyIds === undefined || isStringArray(value.hitEnemyIds)) &&
    (value.payloadV276 === undefined || value.payloadV276 === "plasma" && value.hostile === true &&
      value.weaponId === null && value.source === "boss" && value.netCaptureV275 === undefined) &&
    (value.weaponModelId === undefined || typeof value.weaponModelId === "string" && /^[a-z0-9][a-z0-9-]{0,159}$/.test(value.weaponModelId)) &&
    (value.launchDelaySeconds === undefined || isFiniteJsonNumber(value.launchDelaySeconds) && value.launchDelaySeconds >= 0 && value.launchDelaySeconds <= 0.3) &&
    (value.netCaptureV275 === undefined || isJsonObject(value.netCaptureV275) &&
      isFiniteJsonNumber(value.netCaptureV275.durationSeconds) && value.netCaptureV275.durationSeconds >= 0.75 &&
      (value.netCaptureV275.captureEffectIdV2 === undefined || typeof value.netCaptureV275.captureEffectIdV2 === "string" &&
        /^netgun:(0|[1-9][0-9]{0,8})$/.test(value.netCaptureV275.captureEffectIdV2)) &&
      value.netCaptureV275.durationSeconds <= 12 && value.weaponId === null && value.hostile === false &&
      value.source === "weapon" && value.damage === 0 && value.recovery === "none" && value.maxTargetHits === 1 &&
      (value.life as number) > 0 && (value.life as number) <= 900 / 860 + 1e-6 && (value.radius as number) === 18 &&
      (value.hitEnemyIds === undefined || Array.isArray(value.hitEnemyIds) && value.hitEnemyIds.length === 0));
}

function isValidSerializedWeaponBleed(value: JsonObject, hydra: boolean): boolean {
  if (value.weaponBleed === undefined) return true;
  if (value.alive !== true || !isWeaponBleedSnapshot(value.weaponBleed)) return false;
  const part = value.weaponBleed.targetPart;
  return hydra ? part !== undefined && isJsonObject(value.hydraHeads) && Number(value.hydraHeads[part]) > 0
    : part === undefined;
}

function isValidSerializedNetCaptureV275(value: JsonObject, elapsed: number): boolean {
  return value.nettedUntilV275 === undefined || value.alive === true && isFiniteJsonNumber(value.nettedUntilV275) &&
    value.nettedUntilV275 >= 0 && value.nettedUntilV275 <= elapsed + 12;
}

function isValidSerializedWeaponBurnV275(value: JsonObject, hydra: boolean): boolean {
  if (value.weaponBurnV275 === undefined) return true;
  if (value.alive !== true || !isWeaponBurnSnapshotV275(value.weaponBurnV275)) return false;
  const part = value.weaponBurnV275.targetPart;
  return hydra ? part !== undefined && isJsonObject(value.hydraHeads) && Number(value.hydraHeads[part]) > 0
    : part === undefined;
}

function isValidSerializedWeaponAmmoV275(checkpoint: JsonObject): boolean {
  if (!isJsonObject(checkpoint.player) || !Array.isArray(checkpoint.player.weaponAmmo) ||
    checkpoint.player.weaponAmmo.length !== 2 || !checkpoint.player.weaponAmmo.every(value =>
      Number.isSafeInteger(value) && Number(value) >= -1)) return false;
  const ammo = checkpoint.player.weaponAmmo;
  const projectiles = Array.isArray(checkpoint.projectiles) ? checkpoint.projectiles : [];
  for (const slot of [0, 1]) {
    const tridents = projectiles.filter(projectile => isJsonObject(projectile) &&
      projectile.weaponSlotIndex === slot && projectile.weaponModelId === "gladiator-trident-phg");
    if (tridents.length && (Number(ammo[slot]) < 0 || Number(ammo[slot]) + tridents.length > 1 ||
      tridents.some(projectile => !isJsonObject(projectile) || projectile.maximumAmmo !== 1 || projectile.recovery !== "pickup"))) return false;
  }
  const rawLimits = checkpoint.player.weaponAmmoLimitsV275;
  if (rawLimits === undefined) return true;
  if (!Array.isArray(rawLimits) || rawLimits.length !== 2 || !rawLimits.every((value): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= -1)) return false;
  const limits: number[] = rawLimits;
  return limits.every((limit, slot) => {
    const stock = Number(ammo[slot]);
    if (limit === -1) return stock === -1;
    if (stock < 0 || stock > limit) return false;
    const physical = projectiles.filter(projectile => isJsonObject(projectile) && projectile.hostile === false &&
        projectile.weaponSlotIndex === slot && (projectile.recovery === "pickup" || projectile.recovery === "return"));
    return stock + physical.length <= limit && physical.every(projectile => isJsonObject(projectile) &&
      projectile.maximumAmmo === limit && (projectile.weaponModelId !== "gladiator-trident-phg" || limit === 1));
  });
}

/** Optional additive state: old checkpoints retain their original inventory and contain no mines. */
function isValidSerializedLaserMineNetwork(checkpoint: JsonObject, customLevel: HuntCustomLevelV1 | null = null): boolean {
  if (checkpoint.laserMineNetwork === undefined) return true;
  const network = checkpoint.laserMineNetwork;
  if (!isLaserMineNetworkSnapshot(network) || !isJsonObject(checkpoint.player) ||
    !isJsonObject(checkpoint.bossMechanics) || !Array.isArray(checkpoint.player.weaponAmmo) ||
    !isStringArray(checkpoint.brokenPillarIds)) return false;
  for (const slot of [0, 1] as const) {
    const deployed = network.mines.filter(mine => mine.slot === slot).length;
    const ammo = checkpoint.player.weaponAmmo[slot];
    if (deployed > 0 && (!Number.isInteger(ammo) || Number(ammo) < 0 || Number(ammo) + deployed > LASER_MINE_TUNING.stock)) return false;
  }
  if (!network.mines.length) return !network.online;
  if (!isWeaponMechanicsSnapshot(checkpoint.player.weaponMechanics) ||
    checkpoint.player.weaponMechanics.models["wolf-laser-mine-avpr"]?.weaponId !== "laser-mine") return false;
  const missionId = checkpoint.bossMechanics.missionId;
  if (typeof missionId !== "string") return false;
  const baseWorld = customLevel?.world ?? worldBlueprintFor(missionId as MissionDefinition["id"]);
  if (!baseWorld) return false;
  const exploration = normalizeExplorationProgress(checkpoint.exploration);
  const world = customLevel ? resolveHuntWorldV1(missionId as MissionDefinition["id"], exploration, customLevel)
    : applyExplorationWorld(baseWorld, exploration);
  const arenaSeconds = missionId === ACHERON_VACUUM_MISSION ? checkpoint.bossMechanics.guardianArenaSeconds : undefined;
  const restoredWorld = typeof arenaSeconds === "number" ? applyGuardianArenaCollapse(world, arenaSeconds) : world;
  const knownTargets = new Set((checkpoint.enemies as JsonObject[]).map(enemy => enemy.id));
  if (isJsonObject(checkpoint.boss)) knownTargets.add(checkpoint.boss.id);
  return Object.keys(network.targetCooldowns).every(id => knownTargets.has(id)) &&
    laserMineGeometryValid(network, laserMineWorldFor(restoredWorld, new Set(checkpoint.brokenPillarIds), Number(checkpoint.player.height)));
}

function activeHuntSnapshotChecksum(serialized: string): string {
  let hash = 2_166_136_261;
  for (let index = 0; index < serialized.length; index += 1) {
    hash = Math.imul(hash ^ serialized.charCodeAt(index), 16_777_619);
  }
  return (hash >>> 0).toString(36);
}

function isValidSerializedAiBrains(value: JsonObject): boolean {
  return Object.values(value).every((entry) => {
    if (!isJsonObject(entry) || !isStringArray(entry.alertedAllyIds)) {
      return false;
    }
    return (
      entry.lastKnownTarget === null ||
      (isJsonObject(entry.lastKnownTarget) &&
        hasFiniteFields(entry.lastKnownTarget, ["x", "y"]))
    );
  });
}

function isValidSerializedArsenal(value: JsonObject, elapsedSeconds = Number.MAX_SAFE_INTEGER): boolean {
  if (
    value.schemaVersion !== 1 || typeof value.difficultyId !== "string" ||
    !Object.hasOwn(DIFFICULTY_BY_ID, value.difficultyId) ||
    !isFiniteJsonNumber(value.elapsedSeconds) || value.elapsedSeconds < 0 ||
    !Number.isSafeInteger(value.sequence) || (value.sequence as number) < 0 ||
    !Array.isArray(value.slots) ||
    value.slots.length !== 2 ||
    !value.slots.every(isJsonObject) ||
    !Array.isArray(value.activeEffects)
  ) {
    return false;
  }
  if (value.recoveredDevicesV276 !== undefined && !isHuntDeviceRecoveryLedgerV276(value.recoveredDevicesV276,
    value.sequence as number, elapsedSeconds)) return false;
  for (const [index, rawSlot] of value.slots.entries()) {
    const slot = rawSlot as JsonObject;
    if (slot.slotIndex !== index || typeof slot.gearId !== "string" || !Object.hasOwn(GEAR_BY_ID, slot.gearId) ||
      (slot.upgradeLevel !== 0 && slot.upgradeLevel !== 1 && slot.upgradeLevel !== 2)) return false;
    const stats = effectiveGearStats(slot.gearId as GearId, slot.upgradeLevel, value.difficultyId as DifficultyId);
    if (!Number.isSafeInteger(slot.charges) || (slot.charges as number) < 0 ||
      (slot.charges as number) > stats.maxCharges || slot.maxCharges !== stats.maxCharges ||
      !isFiniteJsonNumber(slot.cooldownRemainingSeconds) || slot.cooldownRemainingSeconds < 0 ||
      slot.cooldownRemainingSeconds > stats.cooldownSeconds + 1e-6) return false;
  }
  if ((value.slots[0] as JsonObject).gearId === (value.slots[1] as JsonObject).gearId) return false;
  return value.activeEffects.every(
    (effect) =>
      isJsonObject(effect) &&
      isJsonObject(effect.origin) &&
      isJsonObject(effect.target) &&
      hasFiniteFields(effect.origin, ["x", "y"]) &&
      hasFiniteFields(effect.target, ["x", "y"]),
  );
}

function serializeActiveHuntCheckpoint(
  checkpoint: MissionCheckpointPayload,
  nextCheckpointIndex: number,
): JsonObject | null {
  try {
    const checkpointSerialized = JSON.stringify({
      ...checkpoint,
      spawnedWaves: [...checkpoint.spawnedWaves],
      completedObjectives: [...checkpoint.completedObjectives],
      brokenPillarIds: [...checkpoint.brokenPillarIds],
    });
    const serializable = {
      version: ACTIVE_HUNT_SNAPSHOT_VERSION,
      nextCheckpointIndex,
      checksum: activeHuntSnapshotChecksum(checkpointSerialized),
      checkpoint: JSON.parse(checkpointSerialized) as unknown,
    };
    const detached: unknown = JSON.parse(JSON.stringify(serializable));
    return isJsonObject(detached) && isBoundedJsonValue(detached)
      ? detached
      : null;
  } catch {
    return null;
  }
}

/** Active archives cannot claim an evacuation or start hoisting actors toward an absent ship. */
function insertionCheckpointConsistent(checkpoint: MissionCheckpointPayload, insertion: HuntInsertionState, world: WorldBlueprint): boolean {
  if (insertion.podRecovery?.destroyedAt !== undefined && insertion.podRecovery.destroyedAt !== null &&
      insertion.podRecovery.destroyedAt > checkpoint.elapsed) return false;
  if (insertion.podRecovery?.alertedIds.some(id => !checkpoint.enemies.some(enemy => enemy.id === id))) return false;
  if (!insertion.companions.length) return true;
  if (insertion.companions.some(member => member.status === 'extracted' ||
      member.status === 'left-behind' && checkpoint.phase !== 'extraction')) return false;
  const ship = checkpoint.dropShip;
  if (ship?.phase === 'complete') return false;
  const boarding = ship?.phase === 'boarding' || ship?.phase === 'departure';
  if (!boarding) return insertion.companions.every(member => member.status !== 'boarding');
  if (checkpoint.phase !== 'extraction' || !ship || !Number.isFinite(ship.phaseElapsedSeconds) ||
      !Number.isFinite(ship.totalElapsedSeconds) || ship.phaseElapsedSeconds < 0 ||
      ship.phaseElapsedSeconds > (ship.phase === 'boarding' ? DROP_SHIP_TIMING.boardingSeconds : DROP_SHIP_TIMING.departureSeconds) ||
      ship.totalElapsedSeconds < DROP_SHIP_TIMING.approachSeconds - .01 || ship.totalElapsedSeconds < ship.phaseElapsedSeconds) return false;
  const progress = dropShipVisual(ship, world.extraction.x).boardingProgress;
  return insertion.companions.every(member => member.status === 'left-behind' || member.status === 'boarding' &&
    Math.abs(member.x + member.width / 2 - world.extraction.x) <= 130 &&
    Math.abs(member.y + member.height - (world.floorY - progress * 335)) <= 2 &&
    member.velocityX === 0 && member.velocityY === 0 && !member.climbing);
}

function isValidSerializedBossAudioDecoy(value: unknown): boolean {
  return isJsonObject(value) &&
    isStringArray(value.heardDeviceIds) &&
    isFiniteJsonNumber(value.untilSeconds) &&
    value.untilSeconds >= 0 &&
    (value.target === null ||
      (isJsonObject(value.target) &&
        hasFiniteFields(value.target, ["x", "y"]) &&
        value.heardDeviceIds.length > 0));
}

function isValidMedicompTreatment(value: unknown): value is MedicompTreatment {
  return isJsonObject(value) &&
    (value.phase === "preparation" || value.phase === "application") &&
    isFiniteJsonNumber(value.remainingSeconds) &&
    value.remainingSeconds > 0 &&
    value.remainingSeconds <= MEDICOMP_PHASE_SECONDS[value.phase] &&
    typeof value.interrupted === "boolean";
}

function deserializeActiveHuntCheckpoint(
  snapshot: JsonObject | null | undefined,
  customLevel: HuntCustomLevelV1 | null = null,
): RestoredActiveHuntSnapshot | null {
  // Authored V1 intentionally restarts at insertion. Never interpret a legacy
  // checkpoint as a physical restore of its independent mechanism state.
  if (customLevel?.authoredScene) return null;
  if (snapshot && isJsonObject(snapshot.checkpoint) && snapshot.checkpoint.reserveCaptureV2 !== undefined) {
    const source = normalizeHuntCaptureRuntimeV2(snapshot.checkpoint.reserveCaptureV2);
    if (!source || !reserveCaptureCheckpointValidV2(snapshot, source.config)) return null;
    return decodeHuntCaptureNativeCheckpointV2(snapshot, customLevel);
  }
  if (
    !snapshot ||
    snapshot.version !== ACTIVE_HUNT_SNAPSHOT_VERSION ||
    !Number.isSafeInteger(snapshot.nextCheckpointIndex) ||
    (snapshot.nextCheckpointIndex as number) < 0 ||
    (snapshot.nextCheckpointIndex as number) > 1_000 ||
    typeof snapshot.checksum !== "string" ||
    !isJsonObject(snapshot.checkpoint) ||
    !isBoundedJsonValue(snapshot) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !==
      snapshot.checksum
  ) {
    return null;
  }

  const checkpoint = snapshot.checkpoint;
  if (checkpoint.playerAnatomicalTraumaV1 !== undefined &&
    (!isJsonObject(checkpoint.bossMechanics) || typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isPlayerAnatomicalTraumaV1(checkpoint.playerAnatomicalTraumaV1, checkpoint.bossMechanics.missionId) ||
      checkpoint.secondWindUsed !== true || customLevel ||
      !isJsonObject(checkpoint.huntRites) ||
      checkpoint.huntRites.runId !== `${checkpoint.bossMechanics.missionId}:${checkpoint.playerAnatomicalTraumaV1.encounterRun}`)) return null;
  if (checkpoint.boardingReturnV13 !== undefined &&
      (!customLevel?.id.startsWith("ship-boarding-") || checkpoint.phase !== "extraction" ||
       !validBoardingNativeSessionV13(checkpoint.boardingReturnV13) || checkpoint.dropShip !== null ||
       (checkpoint.retreatRequestedV1 !== undefined && checkpoint.retreatRequestedV1 !== false))) return null;
  if (checkpoint.houndFieldV147 !== undefined && !restoreHoundFieldV147(checkpoint.houndFieldV147)) return null;
  // An archive only restores on the terrain it was suspended on. Evaluated only
  // when either side names a custom level, so campaign decoding is unchanged.
  if ((checkpoint.customLevelV1 !== undefined || customLevel) &&
    huntCustomLevelResumeIssueV1(checkpoint.customLevelV1, customLevel)) return null;
  if (checkpoint.fieldSupplyFlightV3 !== undefined && (!isJsonObject(checkpoint.bossMechanics) ||
      typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3, undefined, checkpoint.bossMechanics.missionId) ||
      !fieldSupplyReportFromArsenalV3(checkpoint.fieldSupplyFlightV3, checkpoint.arsenal, "abandoned"))) return null;
  if (checkpoint.supportLeaseV2 !== undefined && (!isJsonObject(checkpoint.player) || !isJsonObject(checkpoint.player.weaponMechanics) ||
      !isJsonObject(checkpoint.bossMechanics) || typeof checkpoint.bossMechanics.missionId !== "string" ||
      !isHuntSupportFlightConfigurationV2({ version: 2, lease: checkpoint.supportLeaseV2,
        scoutsV1: checkpoint.player.weaponMechanics.scoutsV1 }, undefined, checkpoint.bossMechanics.missionId))) return null;
  if (
    typeof checkpoint.phase !== "string" ||
    !ACTIVE_HUNT_PHASES.has(checkpoint.phase as HuntPhase) ||
    !isJsonObject(checkpoint.player) ||
    !isJsonObject(checkpoint.boss) ||
    !isJsonObject(checkpoint.aiBrains) ||
    !isJsonObject(checkpoint.bossMechanics) ||
    !isJsonObject(checkpoint.mud) ||
    !isJsonObject(checkpoint.arsenal) ||
    !isValidSerializedAiBrains(checkpoint.aiBrains) ||
    !isValidSerializedArsenal(checkpoint.arsenal, checkpoint.elapsed as number) ||
    !hasFiniteFields(checkpoint.player, [
      "x",
      "y",
      "width",
      "height",
      "health",
      "maxHealth",
      "stamina",
      "maxStamina",
      "energy",
      "maxEnergy",
      "previousY",
      "velocityX",
      "velocityY",
      "facing",
      "medicomps",
      "activeWeaponSlot",
      "aimAngle",
      "gauntletOpen",
      "bladeExtension",
      "attackFlash",
      "invulnerability",
      "meleeCooldown",
      "weaponCooldown",
      "weaponChargeSeconds",
      "scanCooldown",
      "healCooldown",
    ]) ||
    !isValidSerializedHuntActor(checkpoint.player) ||
    (checkpoint.player.medicompTreatment !== undefined &&
      !isValidMedicompTreatment(checkpoint.player.medicompTreatment)) ||
    (checkpoint.player.weaponMechanics !== undefined &&
      !isWeaponMechanicsSnapshot(checkpoint.player.weaponMechanics)) ||
    (checkpoint.player.wristCannonFirePoseSeconds !== undefined &&
      (!isFiniteJsonNumber(checkpoint.player.wristCannonFirePoseSeconds) ||
        checkpoint.player.wristCannonFirePoseSeconds < 0 || checkpoint.player.wristCannonFirePoseSeconds > 0.18)) ||
    (checkpoint.player.health as number) <= 0 ||
    (checkpoint.player.stamina as number) < 0 ||
    (checkpoint.player.stamina as number) > (checkpoint.player.maxStamina as number) ||
    (checkpoint.player.energy as number) < 0 ||
    (checkpoint.player.energy as number) > (checkpoint.player.maxEnergy as number) ||
    !isJsonObject(checkpoint.player.aimPoint) ||
    !hasFiniteFields(checkpoint.player.aimPoint, ["x", "y"]) ||
    !Array.isArray(checkpoint.player.weaponAmmo) ||
    checkpoint.player.weaponAmmo.length !== 2 ||
    !checkpoint.player.weaponAmmo.every(isFiniteJsonNumber) ||
    !isValidSerializedWeaponAmmoV275(checkpoint) ||
    !Array.isArray(checkpoint.player.dreadAngles) ||
    !checkpoint.player.dreadAngles.every(isFiniteJsonNumber) ||
    !Array.isArray(checkpoint.player.dreadVelocities) ||
    checkpoint.player.dreadVelocities.length !==
      checkpoint.player.dreadAngles.length ||
    !checkpoint.player.dreadVelocities.every(isFiniteJsonNumber) ||
    typeof checkpoint.player.grounded !== "boolean" ||
    typeof checkpoint.player.cloaked !== "boolean" ||
    typeof checkpoint.player.maskOn !== "boolean" ||
    typeof checkpoint.player.aiming !== "boolean" ||
    typeof checkpoint.player.climbing !== "boolean" ||
    (checkpoint.player.climbReattachSeconds !== undefined &&
      (!isFiniteJsonNumber(checkpoint.player.climbReattachSeconds) ||
        checkpoint.player.climbReattachSeconds < 0 ||
        checkpoint.player.climbReattachSeconds > CLIMB_TRAVERSAL.releaseSeconds)) ||
    (checkpoint.player.climbGripExhausted !== undefined &&
      typeof checkpoint.player.climbGripExhausted !== "boolean") ||
    (checkpoint.player.canopySwing !== undefined && checkpoint.player.canopySwing !== null &&
      !isCanopySwingSnapshotV112(checkpoint.player.canopySwing)) ||
    (checkpoint.player.facing !== -1 && checkpoint.player.facing !== 1) ||
    (checkpoint.player.activeWeaponSlot !== 0 &&
      checkpoint.player.activeWeaponSlot !== 1) ||
    (checkpoint.trophyRitual !== null &&
      (!isJsonObject(checkpoint.trophyRitual) ||
        !isStringArray(checkpoint.trophyRitual.sequence))) ||
    (checkpoint.bossMechanics.missionId === "volcano-bad-blood" &&
      !isStringArray(checkpoint.bossMechanics.disabledConsoleIds)) ||
    (checkpoint.bossMechanics.audioDecoy !== undefined &&
      !isValidSerializedBossAudioDecoy(checkpoint.bossMechanics.audioDecoy)) ||
    (checkpoint.bossMechanics.missionId === "ruins-ancient-guardian" &&
      checkpoint.bossMechanics.guardianAdaptation !== undefined &&
      (!isJsonObject(checkpoint.bossMechanics.guardianAdaptation) ||
        !hasFiniteFields(checkpoint.bossMechanics.guardianAdaptation, [
          "energyUses", "observationSeconds", "warningSeconds", "fieldSeconds",
        ]))) ||
    !isValidSerializedHuntActor(checkpoint.boss) ||
    !isValidSerializedWeaponBleed(checkpoint.boss, checkpoint.bossMechanics.missionId === "swamp-hydra") ||
    !isValidSerializedWeaponBurnV275(checkpoint.boss, checkpoint.bossMechanics.missionId === "swamp-hydra") ||
    !isValidSerializedNetCaptureV275(checkpoint.boss, checkpoint.elapsed as number) ||
    (checkpoint.boss.hydraHeads !== undefined &&
      (checkpoint.bossMechanics.missionId !== "swamp-hydra" ||
        !validHydraVitals(checkpoint.boss.hydraHeads, Number(checkpoint.boss.health), Number(checkpoint.boss.maxHealth)))) ||
    (checkpoint.bossMechanics.guardianArenaSeconds !== undefined &&
      (checkpoint.bossMechanics.missionId !== ACHERON_VACUUM_MISSION ||
        !isFiniteJsonNumber(checkpoint.bossMechanics.guardianArenaSeconds) ||
        (checkpoint.bossMechanics.guardianArenaSeconds as number) < 0 ||
        (checkpoint.bossMechanics.guardianArenaSeconds as number) > GUARDIAN_ARENA_MAX_SECONDS ||
        (checkpoint.boss.health as number) > (checkpoint.boss.maxHealth as number) * 0.25)) ||
    !hasFiniteFields(checkpoint, [
      "elapsed",
      "ecologySpawnIndex",
      "honor",
      "kills",
      "scans",
      "supportKills",
      "damageTaken",
      "bossVulnerabilityMultiplier",
      "bossThermalVisibility",
      "trophyExtraction",
      "nextProjectileId",
      "nextSignalId",
    ]) ||
    !isStringArray(checkpoint.spawnedWaves) ||
    !isStringArray(checkpoint.completedObjectives) ||
    !isStringArray(checkpoint.brokenPillarIds) ||
    (checkpoint.visitedScreenIds !== undefined && !isStringArray(checkpoint.visitedScreenIds))
  ) {
    return null;
  }

  const requiredArrays = [
    "enemies",
    "projectiles",
    "scentNodes",
    "noiseEvents",
    "tracks",
    "scanNodes",
    "recoveryNodes",
    "purgeConsoleNodes",
    "regularTrophyDrops",
    "honorEvents",
    "traps",
  ] as const;
  const requiredBooleans = [
    "secondWindUsed",
    "energyWeaponsLocked",
    "bossHitPillar",
    "playerUsedRangedWeapon",
    "playerUsedEnergyWeapon",
    "trophyExtracting",
    "trophyCarried",
    "rangedBossViolation",
  ] as const;
  if (
    !requiredArrays.every((field) => Array.isArray(checkpoint[field]) &&
      (checkpoint[field] as unknown[]).every(isJsonObject)) ||
    !requiredBooleans.every(
      (field) => typeof checkpoint[field] === "boolean",
    )
  ) {
    return null;
  }

  if (
    !(checkpoint.enemies as JsonObject[]).every(enemy =>
      typeof enemy.id === "string" && typeof enemy.alive === "boolean" &&
      typeof enemy.active === "boolean" && isValidSerializedHuntActor(enemy) &&
      (enemy.riteClaimantV18 === undefined || !enemy.alive && enemy.health === 0 && !enemy.boss &&
        !!expeditionMember(enemy.riteClaimantV18) && isFiniteJsonNumber(enemy.riteDefeatedAt)) &&
      isValidSerializedWeaponBleed(enemy, false) &&
      isValidSerializedWeaponBurnV275(enemy, false) &&
      isValidSerializedNetCaptureV275(enemy, checkpoint.elapsed as number) &&
      (enemy.pendingAttackTargetId === undefined || enemy.pendingAttackTargetId === 'hunter' || !!expeditionMember(enemy.pendingAttackTargetId))) ||
    !(checkpoint.projectiles as JsonObject[]).every(isValidSerializedHuntProjectile)
  ) return null;
  if (checkpoint.boardingRaisedAlertIdsV13 !== undefined &&
      (!customLevel?.id.startsWith("ship-boarding-") || !isStringArray(checkpoint.boardingRaisedAlertIdsV13) ||
       new Set(checkpoint.boardingRaisedAlertIdsV13).size !== checkpoint.boardingRaisedAlertIdsV13.length ||
       checkpoint.boardingRaisedAlertIdsV13.some(id => !(checkpoint.enemies as JsonObject[]).some(enemy => enemy.id === id)))) return null;

  if (checkpoint.boardingReturnV13 === undefined && !huntRetreatCheckpointValidV1({
    requested: checkpoint.retreatRequestedV1,
    phase: checkpoint.phase,
    carriesApexTrophy: checkpoint.trophyCarried === true,
    hasApexClaim: checkpoint.trophyClaim !== null,
    dropShipPhase: isJsonObject(checkpoint.dropShip) && typeof checkpoint.dropShip.phase === "string"
      ? checkpoint.dropShip.phase : null,
  })) return null;
  if ((checkpoint.preyFlightV1 !== undefined && checkpoint.preyFlightV1 !== null &&
        !validPreyFlightV1(checkpoint.preyFlightV1)) ||
      (checkpoint.preyEscapeCountV1 !== undefined &&
        (!Number.isSafeInteger(checkpoint.preyEscapeCountV1) ||
          (checkpoint.preyEscapeCountV1 as number) < 0 ||
          (checkpoint.preyEscapeCountV1 as number) > 2)) ||
      (checkpoint.preyReengagedV1 !== undefined && typeof checkpoint.preyReengagedV1 !== "boolean") ||
      (isJsonObject(checkpoint.preyFlightV1) && checkpoint.preyFlightV1.phase === "escaped" &&
        (checkpoint.retreatRequestedV1 !== true || checkpoint.phase !== "extraction"))) return null;
  // The route ID alone is not sufficient: bind it to the original Vey
  // mission, its real actor and the correct extraction/checkpoint phase.
  if (isJsonObject(checkpoint.preyFlightV1) && checkpoint.preyFlightV1.routeR4 !== undefined) {
    const flight = checkpoint.preyFlightV1;
    const isEscape = flight.phase === "escaped";
    if (!isJsonObject(checkpoint.huntRites) || checkpoint.huntRites.missionId !== "jungle-vey" ||
        !isJsonObject(checkpoint.boss) || checkpoint.boss.alive !== true ||
        (isEscape
          ? checkpoint.phase !== "extraction" || checkpoint.boss.active !== false ||
            flight.enteredSectorR4 !== true ||
            !isJsonObject(flight.routeR4) ||
            !lastSeenPreyAfterRouteR4(flight.routeR4 as unknown as import("./systems/huntPreyIntersectorR4").PreyIntersectorRouteR4,
              checkpoint.boss.x as number)
          : (checkpoint.phase !== "target" &&
              (checkpoint.phase !== "extraction" || checkpoint.retreatRequestedV1 !== true)) ||
            checkpoint.boss.active !== true ||
            (flight.phase === "warning" && flight.enteredSectorR4 === true))) return null;
  }
  if (checkpoint.wristcomp !== undefined && !isWristcompState(checkpoint.wristcomp, checkpoint.elapsed as number)) return null;
  if (checkpoint.houndTrackingV4 !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== "string" ||
      typeof checkpoint.huntRites.missionId !== "string" || !isJsonObject(checkpoint.houndFieldV147) ||
      typeof checkpoint.houndFieldV147.houndId !== "string" || !restoreHoundTrackingV4(checkpoint.houndTrackingV4, {
        runId: checkpoint.huntRites.runId, missionId: checkpoint.huntRites.missionId,
        houndId: checkpoint.houndFieldV147.houndId, now: checkpoint.elapsed as number,
      })) return null;
  }
  if (checkpoint.fieldGadgetsV1 !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== "string" ||
      typeof checkpoint.huntRites.missionId !== "string") return null;
    const restored = normalizeFieldGadgetsV1(checkpoint.fieldGadgetsV1, checkpoint.huntRites.runId, checkpoint.huntRites.missionId);
    if (!restored || restored.elapsed > (checkpoint.elapsed as number)) return null;
  }
  if (!isValidSerializedLaserMineNetwork(checkpoint, customLevel)) return null;
  if ((checkpoint.traps as JsonObject[]).some(trap => trap.mimicryV275 !== undefined &&
      !restoreMimicryTrapV275(trap, MIMICRY_CLIPS_V275.map(clip => clip.id)))) return null;
  if (checkpoint.motionSensorsV275 !== undefined && (!Array.isArray(checkpoint.motionSensorsV275) ||
      checkpoint.motionSensorsV275.length > MAX_MIMICRY_TRAPS_V275 ||
      !checkpoint.motionSensorsV275.every(sensor => !!restoreMotionDetectorV275(sensor)))) return null;
  if ((checkpoint.traps as JsonObject[]).filter(trap => trap.mimicryV275 !== undefined).length +
      (Array.isArray(checkpoint.motionSensorsV275) ? checkpoint.motionSensorsV275.length : 0) > MAX_MIMICRY_TRAPS_V275) return null;
  const savedDevicesV275=[...(checkpoint.traps as JsonObject[]),
    ...(Array.isArray(checkpoint.motionSensorsV275) ? checkpoint.motionSensorsV275 as JsonObject[] : [])];
  if(new Set(savedDevicesV275.map(device=>device.id)).size !== savedDevicesV275.length ||
    savedDevicesV275.some(device=>{
      const clock=isJsonObject(device.mimicryV275)?device.mimicryV275.lastSteppedAtSeconds:device.lastSteppedAtSeconds;
      return clock !== undefined && (!isFiniteJsonNumber(clock) || clock>(checkpoint.elapsed as number)+1e-6) ||
        device.mimicryV275 !== undefined && device.ownerId !== "hunter";
    }))return null;
  if (checkpoint.huntRites !== undefined) {
    const raw = checkpoint.huntRites;
    if (!isJsonObject(raw) || typeof raw.runId !== 'string' || typeof raw.missionId !== 'string' ||
      !restoreRitesRuntimeV77(raw, raw.runId, raw.missionId, checkpoint.enemies as unknown as EnemyState[], checkpoint.elapsed as number, riteSourceLabelV77, {flayingToolOwned:true,...carcassGeometryV112(customLevel ? resolveHuntWorldV1(raw.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(raw.missionId as MissionDefinition['id']),normalizeExplorationProgress(checkpoint.exploration)))})) return null;
    if(raw.operation!==null&&(!isFiniteJsonNumber(checkpoint.riteOperationDamageStart)||
      (checkpoint.riteOperationDamageStart as number)<0||(checkpoint.riteOperationDamageStart as number)>(checkpoint.damageTaken as number)))return null;
    if(raw.operation===null&&checkpoint.riteOperationDamageStart!==undefined&&checkpoint.riteOperationDamageStart!==null)return null;
  }
  if(checkpoint.ecosystem!==undefined){
    if(!isJsonObject(checkpoint.huntRites)||!Array.isArray(checkpoint.huntRites.corpses)||
      !restoreCorpseDiscoveryV112(checkpoint.ecosystem,checkpoint.huntRites.runId as string,
        checkpoint.huntRites.corpses as unknown as RitesOfHuntV77["corpses"],
        discoveryActorsV112(checkpoint.enemies as unknown as EnemyState[]),checkpoint.elapsed as number))return null;
  }
  if (checkpoint.insertion !== undefined) {
    if (!isJsonObject(checkpoint.huntRites) || typeof checkpoint.huntRites.runId !== 'string' ||
      typeof checkpoint.huntRites.missionId !== 'string' || !restoreHuntInsertion(checkpoint.insertion, checkpoint.huntRites.runId,
        (customLevel ? resolveHuntWorldV1(checkpoint.huntRites.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(checkpoint.huntRites.missionId as MissionDefinition['id']), normalizeExplorationProgress(checkpoint.exploration))))) return null;
    const insertion = checkpoint.insertion as unknown as HuntInsertionState;
    if (!insertionCheckpointConsistent(checkpoint as unknown as MissionCheckpointPayload, insertion,
      (customLevel ? resolveHuntWorldV1(checkpoint.huntRites.missionId as MissionDefinition['id'], normalizeExplorationProgress(checkpoint.exploration), customLevel) : applyExplorationWorld(worldBlueprintFor(checkpoint.huntRites.missionId as MissionDefinition['id']), normalizeExplorationProgress(checkpoint.exploration))))) return null;
    const enemyIds = new Set((checkpoint.enemies as JsonObject[]).map(enemy => enemy.id));
    if (insertion.patrolIds.some(id => !enemyIds.has(id)) || insertion.alertedIds.some(id => !enemyIds.has(id))) return null;
  }
  const {
    spawnedWaves,
    completedObjectives,
    brokenPillarIds,
    ...rest
  } = checkpoint;
  return {
    checkpoint: {
      ...rest,
      spawnedWaves: new Set(spawnedWaves),
      completedObjectives: new Set(completedObjectives),
      brokenPillarIds: new Set(brokenPillarIds),
    } as unknown as MissionCheckpointPayload,
    nextCheckpointIndex: snapshot.nextCheckpointIndex as number,
  };
}

/** Reuse the live decoder when validating a full archive before replacement. */
export function isRestorableHuntArchive(snapshot: JsonObject, retryCheckpoint: JsonObject | null,
  customLevel: HuntCustomLevelV1 | null = null): boolean {
  return deserializeActiveHuntCheckpoint(snapshot, customLevel) !== null &&
    (retryCheckpoint === null || deserializeActiveHuntCheckpoint(retryCheckpoint, customLevel) !== null);
}

function persistencePayloadFor(state: GameState): HuntPersistencePayload | null {
  if (state.customLevel?.authoredScene) return null;
  if (state.phase === "dead" || state.phase === "finished") return null;
  const snapshot = serializeActiveHuntCheckpoint(
    captureCheckpoint(state, "resume"),
    state.nextCheckpointIndex,
  );
  if (!snapshot) return null;
  return {
    snapshot,
    retryCheckpoint: !boardingNativeHuntLifecycleV14.has(state) && !state.boardingReturnV13 && state.lastCheckpoint
      ? serializeActiveHuntCheckpoint(
          state.lastCheckpoint,
          state.nextCheckpointIndex,
        )
      : null,
    elapsed: state.elapsed,
  };
}

function restoreCheckpoint(
  state: GameState,
  checkpoint: MissionCheckpointPayload,
  mode: "retry" | "resume" = "retry",
): GameState {
  if ((state.reserveCaptureV2 !== undefined) !== (checkpoint.reserveCaptureV2 !== undefined) ||
      state.reserveCaptureV2 && (!normalizeHuntCaptureRuntimeV2(checkpoint.reserveCaptureV2, state.reserveCaptureV2.config) || mode === 'retry'))
    return { ...state, paused: true, message: "La prise de cette expédition ne correspond pas au point de reprise ; aucun individu n’a été remplacé.", messageTimer: 5 };
  const medicalTraumaV1 = mode === "retry" && state.playerAnatomicalTraumaV1
    ? state.playerAnatomicalTraumaV1 : checkpoint.playerAnatomicalTraumaV1;
  const medicalEncounterV1 = medicalTraumaV1 ? Number(state.huntRites.runId.slice(state.world.missionId.length + 1)) : undefined;
  if (medicalTraumaV1 && (!state.playerTraumaEnabledV1 ||
    !isPlayerAnatomicalTraumaV1(medicalTraumaV1, state.world.missionId, medicalEncounterV1, state.playerInjuryModeV1)))
    return { ...state, paused: true, message: "Le traumatisme enregistré ne correspond pas à cette chasse ; reprise refusée.", messageTimer: 5 };
  if (checkpoint.houndFieldV147 !== undefined) {
    const savedHound = restoreHoundFieldV147(checkpoint.houndFieldV147);
    const currentHound = state.houndFieldV147;
    if (!savedHound || !currentHound || savedHound.houndId !== currentHound.houndId ||
        (savedHound.aptitude && savedHound.aptitude !== currentHound.aptitude)) {
      return { ...state, paused: true, message: "Le chien enregistré ne correspond pas à cette sortie ; reprise refusée.", messageTimer: 5 };
    }
  }
  if (!fieldSupplyCheckpointMatchesV3(state, checkpoint)) return { ...state, paused: true,
    message: "Les consommables de ce checkpoint ne correspondent pas aux doses emportées ; reprise refusée.", messageTimer: 5 };
  if (!huntSupportCheckpointMatchesV2(state, checkpoint)) return { ...state, paused: true,
    message: "Le soutien de ce checkpoint ne correspond pas à la sortie préparée ; reprise refusée.", messageTimer: 5 };
  const exploration = mergeExplorationProgress(state.exploration,
    explorationForMission(state.world.missionId, checkpoint.exploration));
  if ((checkpoint.customLevelV1 !== undefined || state.customLevel) &&
    huntCustomLevelResumeIssueV1(checkpoint.customLevelV1, state.customLevel)) return { ...state, paused: true,
    message: 'Le terrain ne correspond pas à cette rencontre ; reprise refusée.', messageTimer: 5 };
  const worldBeforeCollapse = state.customLevel ? resolveHuntWorldV1(state.world.missionId, exploration, state.customLevel)
    : applyExplorationWorld(worldBlueprintFor(state.world.missionId), exploration);
  const arenaSeconds = checkpoint.bossMechanics.missionId === "ruins-ancient-guardian"
    ? checkpoint.bossMechanics.guardianArenaSeconds : undefined;
  const restoredWorldV112 = arenaSeconds === undefined
    ? worldBeforeCollapse : applyGuardianArenaCollapse(worldBeforeCollapse, arenaSeconds);
  const restoredInsertion = state.insertion ? restoreHuntInsertion(checkpoint.insertion, state.insertion.runId, restoredWorldV112) : undefined;
  const captiveSourceV10=state.boardingCaptivesV10 ?? [];
  if (checkpoint.boardingCaptivesV10 !== undefined &&
      !validBoardingCaptivesV10(checkpoint.boardingCaptivesV10,
        captiveSourceV10,restoredWorldV112.width,restoredWorldV112.floorY))
    return {...state,paused:true,message:"Captifs étrangers à la coque : reprise refusée.",messageTimer:5};
  if (state.insertion && (!restoredInsertion || !samePlanetInsertion(restoredInsertion.plan, state.insertion.plan) ||
    !insertionCheckpointConsistent(checkpoint, restoredInsertion, restoredWorldV112))) return { ...state, paused: true,
    message: 'La triade ne correspond pas à cette rencontre ; reprise refusée.', messageTimer: 5 };
  const restoredRites = checkpoint.huntRites===undefined
    ? state.huntRites ? {...state.huntRites,elapsed:checkpoint.elapsed,corpses:[],operation:null,honorDelta:0,awareness:0,fear:0,completedEventIds:[],carryingCorpseId:null,specimensV112:[],stashedSpecimensV112:[]} : undefined
    : restoreRitesRuntimeV77(checkpoint.huntRites, state.huntRites.runId,
    state.world.missionId, checkpoint.enemies, checkpoint.elapsed, riteSourceLabelV77, {flayingToolOwned:state.flayingToolOwned,maximumSpecimens:state.harvestDepotFreeV112,harvestArmorId:state.harvestArmorIdV112,...carcassGeometryV112(restoredWorldV112)});
  if (checkpoint.huntRites!==undefined&&(!restoredRites||!fieldStashGeometryValidV112(restoredRites,restoredWorldV112))) return {...state, paused:true, message:'Les traces de chasse ne correspondent pas à cette rencontre ; reprise refusée.', messageTimer:5};
  const restoredFieldGadgets = checkpoint.fieldGadgetsV1 === undefined ? undefined :
    normalizeFieldGadgetsV1(checkpoint.fieldGadgetsV1, state.huntRites.runId, state.world.missionId);
  if (checkpoint.fieldGadgetsV1 !== undefined && (!restoredFieldGadgets || restoredFieldGadgets.elapsed > checkpoint.elapsed)) {
    return { ...state, paused: true, message: "Les gadgets de terrain ne correspondent pas à cette chasse ; reprise refusée.", messageTimer: 5 };
  }
  const restoredEcosystem=restoreCorpseDiscoveryV112(checkpoint.ecosystem,state.huntRites?.runId??"legacy",
    restoredRites?.corpses??[],discoveryActorsV112(checkpoint.enemies),checkpoint.elapsed);
  if(!restoredEcosystem)return {...state,paused:true,message:"Les événements de découverte ne correspondent pas aux proies et témoins ; reprise refusée.",messageTimer:5};
  const player = clonePlayerState(checkpoint.player);
  const ammoLimits = state.player.weaponAmmoLimitsV275;
  if (ammoLimits) {
    // The departure loadout remains authoritative. Old polearms had unlimited
    // ammunition; their first migration now yields at most the single Trident.
    player.weaponAmmoLimitsV275 = [...ammoLimits];
    player.weaponAmmo = player.weaponAmmo.map((saved, slot) => {
      const maximum = ammoLimits[slot];
      if (maximum < 0) return -1;
      const deployed = mode === "resume" ? checkpoint.projectiles.filter(projectile => !projectile.hostile &&
        projectile.weaponSlotIndex === slot && (projectile.recovery === "pickup" || projectile.recovery === "return")).length : 0;
      return Math.min(Math.max(0, maximum - deployed), saved < 0 ? maximum : saved);
    }) as [number, number];
  }
  if (player.medicompTreatment) player.medicompTreatment.interrupted = true;
  // Permanent discoveries survive a retry and are merged with the current
  // campaign on resume. Recompute the bonus from its identity, never stack it.
  const world = restoredWorldV112;
  player.maxEnergy = state.player.maxEnergy - explorationBonuses(state.exploration).maxEnergy + explorationBonuses(exploration).maxEnergy;
  player.energy = Math.min(player.energy, player.maxEnergy);
  player.aerialBoostUsed = typeof player.aerialBoostUsed === "boolean" ? player.aerialBoostUsed : !player.grounded;
  // Resuming must preserve the release delay captured with the real motion.
  // A retry starts from its safe authored checkpoint instead.
  player.climbReattachSeconds = mode === "retry" ? 0 : (player.climbReattachSeconds ?? 0);
  player.climbGripExhausted = player.climbGripExhausted === true && !player.grounded;
  // A legacy checkpoint may lie inside a newly authored wall. Keep objectives
  // and inventory intact, but explicitly return the hunter to safe insertion.
  const relocated = overlapsSolidPlatform(player, world.platforms);
  if (relocated) {
    player.x = world.spawn.x;
    player.y = world.floorY - player.height;
    player.previousY = player.y;
    player.velocityX = 0;
    player.velocityY = 0;
    player.grounded = true;
    player.aerialBoostUsed = false;
    player.climbing = false;
    player.climbZoneId = null;
  }
  const minimumPlayerY = world.minY ?? 0;
  if (player.y < minimumPlayerY) {
    player.y = minimumPlayerY;
    player.previousY = player.y;
    player.velocityY = Math.max(0, player.velocityY);
  }
  const restoredSupport = world.climbables.find(zone => zone.id === player.climbZoneId);
  if (player.climbing && (!restoredSupport ||
    !canopySupportReachableV112(player, restoredSupport, world.platforms, player.canopySwing))) {
    player.climbing = false;
    player.climbZoneId = null;
    player.canopySwing = null;
  }
  if (!player.climbing || player.climbGripExhausted) player.canopySwing = null;
  const cloakWasActive = player.cloaked || state.player.cloaked;
  if (mode === "retry") player.canopySwing = null;
  if (mode === "retry") {
    player.health = Math.max(player.health, player.maxHealth * 0.45);
    player.stamina = Math.max(player.stamina, player.maxStamina * 0.6);
    player.climbGripExhausted = false;
    player.energy = Math.max(player.energy, player.maxEnergy * 0.4);
    player.velocityX = 0;
    player.velocityY = 0;
    player.climbing = false;
    player.climbZoneId = null;
  }
  player.invulnerability = mode === "retry" ? 2 : player.invulnerability;
  player.cloaked = mode === "resume" ? player.cloaked : false;
  player.aiming = false;
  player.weaponChargeSeconds = 0;
  if (mode === "retry") {
    player.melee = cancelHuntMeleeAttack(player.melee);
    player.attackFlash = 0;
    player.meleeCooldown = 0;
  }

  const houndField = restoredHoundFieldV147(state, checkpoint, mode);
  const restoredGame: GameState = {
    ...state,
    reserveCaptureV2: checkpoint.reserveCaptureV2 ? normalizeHuntCaptureRuntimeV2(checkpoint.reserveCaptureV2, state.reserveCaptureV2?.config) ?? undefined : undefined,
    scoutTargetV4: undefined, scoutTargetPreviewsV4: undefined, scoutTargetPreviewAtV4: undefined,
    ...(checkpoint.supportLeaseV2 ? { supportLeaseV2: { ...checkpoint.supportLeaseV2 } } : {}),
    ...(checkpoint.fieldSupplyFlightV3 ? { fieldSupplyFlightV3: cloneFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3) } : {}),
    supportExitPromptV2: null,
    supportExitConfirmedV2: null,
    insertion: restoredInsertion ?? state.insertion,
    // Legacy hunt snapshots without a new hostage contract remain hostage-free.
    // They never mint a newly authored captive during resume.
    boardingCaptivesV10: checkpoint.boardingCaptivesV10
      ? checkpoint.boardingCaptivesV10.map(actor=>({...actor})) : [],
    boardingReturnV13: checkpoint.boardingReturnV13
      ? JSON.parse(JSON.stringify(checkpoint.boardingReturnV13)) as BoardingNativeSessionV13 : undefined,
    boardingRaisedAlertIdsV13: [...(checkpoint.boardingRaisedAlertIdsV13 ?? [])],
    boardingExitRequestedV6: false,
    boardingCheckpointBlockedV13: false,
    boardingFinishReportedV13: false,
    plasmaLock: null,
    ecosystem: restoredEcosystem,
    huntRites: restoredRites ?? state.huntRites,
    fieldGadgetsV1: restoredFieldGadgets ?? undefined,
    houndFieldV147: houndField,
    houndMovingV1: false,
    houndMotionV4: undefined,
    houndTrackingV4: undefined,
    houndMarkV147: houndField && houndOrderModeV147(houndField.order, houndField.aptitude) === "track" ? null :
      restoreHoundMarkV147(checkpoint.houndMarkV147, houndField, checkpoint.elapsed, checkpoint.enemies),
    riteMenuCorpseId: null,
    riteOperationDamageStart: checkpoint.riteOperationDamageStart ?? null,
    exploration,
    jumpAssist: freshJumpAssistState({ requireRelease: true }),
    canopyTransfer: undefined,
    world,
    phase: checkpoint.phase,
    paused: mode === "resume",
    elapsed: checkpoint.elapsed,
    // Retry retains knowledge discovered during this hunt; resume trusts only
    // authored ids from its saved checkpoint. Old saves reveal the current room.
    visitedScreenIds: discoverWorldScreen(
      state.world.missionId,
      normalizeVisitedScreenIds(state.world.missionId, [
        ...(checkpoint.visitedScreenIds ?? []),
        ...(mode === "retry" ? state.visitedScreenIds ?? [] : []),
      ]),
      player.x + player.width / 2,
    ),
    cameraX: clamp(
      player.x - VIEW_WIDTH * 0.38,
      0,
      state.world.width - VIEW_WIDTH,
    ),
    cameraY: state.customLevel
      ? clamp(player.y + player.height / 2 - VIEW_HEIGHT * 0.55, Math.min(0, world.minY ?? 0), 0)
      : targetOserisCameraY(
        state.world.missionId,
        player.y + player.height / 2,
        VIEW_HEIGHT,
      ),
    worldScreenId: getWorldScreenAtX(
      state.world.missionId,
      player.x + player.width / 2,
    ).id,
    player,
    enemies: checkpoint.enemies.map(cloneEnemyState),
    aiBrains: cloneAiBrains(checkpoint.aiBrains),
    projectiles:
      mode === "resume"
        ? checkpoint.projectiles.map(cloneProjectileState)
        : [],
    goreParticles: [],
    scentNodes:
      mode === "resume" && state.world.missionId !== ACHERON_VACUUM_MISSION
        ? checkpoint.scentNodes.map((node) => ({ ...node }))
        : [],
    noiseEvents:
      mode === "resume" && state.world.missionId !== ACHERON_VACUUM_MISSION
        ? checkpoint.noiseEvents.map((event) => ({ ...event }))
        : [],
    tracks:
      mode === "resume"
        ? checkpoint.tracks.map((track) => ({ ...track }))
        : [],
    scanNodes: checkpoint.scanNodes.map((node) => ({ ...node })),
    wristcomp: checkpoint.wristcomp,
    wristcompTrackPulse: 0,
    sanctumPulse: undefined,
    recoveryNodes: checkpoint.recoveryNodes.map((node) => ({ ...node })),
    purgeConsoleNodes: checkpoint.purgeConsoleNodes.map((node) => ({
      ...node,
    })),
    regularTrophyDrops: checkpoint.regularTrophyDrops.map((drop) => ({
      ...drop,
      claim: { ...drop.claim },
    })),
    regularTrophyDropId: checkpoint.regularTrophyDropId,
    spawnedWaves: new Set(checkpoint.spawnedWaves),
    ecologySpawnIndex: checkpoint.ecologySpawnIndex,
    completedObjectives: new Set(checkpoint.completedObjectives),
    honorEvents: checkpoint.honorEvents.map((event) => ({ ...event })),
    honor: checkpoint.honor,
    kills: checkpoint.kills,
    scans: checkpoint.scans,
    supportKills: checkpoint.supportKills,
    damageTaken: checkpoint.damageTaken,
    secondWindUsed: checkpoint.secondWindUsed || !!medicalTraumaV1,
    playerAnatomicalTraumaV1: medicalTraumaV1 ? { ...medicalTraumaV1 } : undefined,
    boss: cloneEnemyState(checkpoint.boss),
    bossMechanics: cloneBossMechanics(checkpoint.bossMechanics),
    bossVulnerabilityMultiplier: checkpoint.bossVulnerabilityMultiplier,
    bossThermalVisibility: checkpoint.bossThermalVisibility,
    // Older checkpoints may retain a field lock after the Apex has died.
    energyWeaponsLocked: checkpoint.boss.alive && checkpoint.energyWeaponsLocked,
    bossHitPillar: checkpoint.bossHitPillar,
    brokenPillarIds: new Set(checkpoint.brokenPillarIds),
    mud: { ...checkpoint.mud },
    arsenal: cloneArsenalRuntime(checkpoint.arsenal),
    traps: checkpoint.traps.flatMap(trap => {
      if (!trap.mimicryV275) return [{ ...trap }];
      const restored = restoreMimicryTrapV275(trap, state.mimicryAvailableClipIdsV275);
      return restored ? [restored] : [];
    }),
    mimicryProgramV275: normalizeMimicryProgramV275(checkpoint.mimicryProgramV275, state.mimicryAvailableClipIdsV275),
    motionSensorsV275: (checkpoint.motionSensorsV275 ?? []).map(cloneMotionDetectorV275),
    motionRevealsV275: {},
    mimicryAudioEventsV275: [],
    mimicryCaptionV275: null,
    laserMineNetwork: checkpoint.laserMineNetwork ? cloneLaserMineNetwork(checkpoint.laserMineNetwork) : undefined,
    disabledConsoleId: checkpoint.disabledConsoleId,
    playerUsedRangedWeapon: checkpoint.playerUsedRangedWeapon,
    playerUsedEnergyWeapon: checkpoint.playerUsedEnergyWeapon,
    bossDefeatedAt: checkpoint.bossDefeatedAt,
    trophyClaimedAt: checkpoint.trophyClaimedAt,
    trophyQuality: checkpoint.trophyQuality,
    trophyClaim: checkpoint.trophyClaim
      ? { ...checkpoint.trophyClaim }
      : null,
    trophyExtracting: checkpoint.trophyExtracting,
    trophyExtraction: checkpoint.trophyExtraction,
    trophyCarried: checkpoint.trophyCarried,
    retreatRequestedV1: checkpoint.retreatRequestedV1 === true,
    preyFlightV1: checkpoint.preyFlightV1 ? { ...checkpoint.preyFlightV1 } : null,
    preyEscapeCountV1: checkpoint.preyEscapeCountV1 ?? state.preyEscapeCountV1 ?? 0,
    preyReengagedV1: checkpoint.preyReengagedV1 === true,
    trophyRitual: cloneTrophyRitual(checkpoint.trophyRitual),
    trophyVictory: checkpoint.trophyVictory
      ? { ...checkpoint.trophyVictory }
      : null,
    dropShip: checkpoint.dropShip ? { ...checkpoint.dropShip } : null,
    scanPulse: 0,
    message:
      relocated ? "Géométrie actualisée : retour à l’insertion, progression conservée." : mode === "resume"
        ? "Chasse restaurée. Le biomask attend ta reprise."
        : `Relais ${state.nextCheckpointIndex} restauré. La chasse continue.`,
    messageTimer: 4,
    screenShake: 0,
    rangedBossViolation: checkpoint.rangedBossViolation,
    failureReported: false,
    nextProjectileId: checkpoint.nextProjectileId,
    nextSignalId: checkpoint.nextSignalId,
    lastTrackX: player.x,
    lastTrackAt: checkpoint.elapsed,
    nextScentAt: checkpoint.elapsed + 0.4,
    environmentDamage: 0,
    soundEvents:
      mode === "retry" && cloakWasActive
        ? ["cloak-off", "objective"]
        : ["objective"],
  };
  if (mode === "resume" && checkpoint.houndTrackingV4 !== undefined) {
    const tracking = houndField && restoreHuntHoundTrackingV4(checkpoint.houndTrackingV4, restoredGame, houndField);
    if (!tracking) return { ...state, paused: true,
      message: "La piste du molosse ne correspond pas aux traces de cette chasse ; reprise refusée.", messageTimer: 5 };
    restoredGame.houndTrackingV4 = tracking;
  }
  return restoredGame;
}

function updateMissionCheckpoint(state: GameState): void {
  if (state.boardingReturnV13) return;
  const checkpointX =
    state.checkpointPositions[state.nextCheckpointIndex];
  if (
    checkpointX === undefined ||
    state.phase === "dead" ||
    state.phase === "finished" ||
    state.player.x + state.player.width / 2 < checkpointX
  ) {
    return;
  }

  state.nextCheckpointIndex += 1;
  state.lastCheckpoint = captureCheckpoint(state);
  announce(
    state,
    `Relais de chasse ${state.nextCheckpointIndex}/${state.checkpointPositions.length} synchronisé.`,
    3.2,
    "narrative",
  );
  queueSound(state, "objective");
}

function spawnEligibleWaves(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
  trigger: "start" | "objective" | "boss-phase",
  triggerId: string | null,
): void {
  if (state.customLevel?.authoredScene) return;
  const difficultyDef = DIFFICULTY_BY_ID[difficulty];
  for (const wave of mission.enemyWaves) {
    if (
      wave.trigger !== trigger ||
      wave.triggerId !== triggerId ||
      state.spawnedWaves.has(wave.id)
    ) {
      continue;
    }
    state.spawnedWaves.add(wave.id);
    for (let index = 0; index < wave.count; index += 1) {
      const v8Enemy = ecologyEncounterEnemyAt(
        state.ecologyDeck,
        state.ecologySpawnIndex,
      );
      state.ecologySpawnIndex += 1;
      const v7Enemy = v8Enemy ? null : enemyV7ForWave(wave.id, index);
      const base =
        trigger === "start"
          ? state.world.width * 0.17
          : trigger === "boss-phase"
            ? state.world.bossArena.x + state.world.bossArena.width * 0.12
            : state.world.width * 0.4;
      const spread =
        trigger === "boss-phase"
          ? state.world.bossArena.width * 0.55
          : state.world.width * 0.28;
      const desiredX = clamp(
        base +
          ((index + state.enemies.length * 0.61) %
            Math.max(1, wave.count)) *
            (spread / Math.max(1, wave.count)) +
          Math.random() * 120,
        120,
        state.world.width - 220,
      );
      const enemy = makeEnemy(
        `${wave.id}-${index}`,
        state.customLevel?.roster?.waveSpecies?.[wave.id] ?? v8Enemy?.id ?? v7Enemy?.id ?? wave.archetype,
        mission.id,
        desiredX,
        state.world.width,
        wave.health,
        wave.damage,
        wave.moveSpeed,
        difficultyDef.enemyHealthMultiplier,
        difficultyDef.enemyDamageMultiplier,
      );
      const safeCenterX = resolveNearestSafeGroundX(
        state.world,
        desiredX + enemy.width / 2,
        {
          minX: state.world.spawn.x + enemy.width / 2,
          maxX: state.world.bossArena.x - enemy.width / 2 - 40,
        },
        enemy.width / 2 + 28,
      );
      if (safeCenterX !== null) {
        enemy.x = safeCenterX - enemy.width / 2;
        enemy.patrolLeft = Math.max(40, enemy.x - 190);
        enemy.patrolRight = Math.min(
          state.world.width - enemy.width - 40,
          enemy.x + 190,
        );
      }
      const activationDelay = index * wave.spawnDelaySeconds;
      if (activationDelay > 0) {
        enemy.active = false;
        enemy.waveActivationAt = state.elapsed + activationDelay;
      }
      state.enemies.push(enemy);
      state.aiBrains[enemy.id] = createAiBrain(enemy.id, enemy.kind);
    }
  }
}

function spawnExtractionThreat(
  state: GameState,
  mission: MissionDefinition,
): void {
  if (state.customLevel?.authoredScene) return;
  const template = mission.enemyWaves.at(-1);
  if (!template) return;
  const difficultyDef = DIFFICULTY_BY_ID[state.arsenal.difficultyId];
  const count = Math.max(2, Math.min(4, mission.threatLevel - 1));
  const corridorStart =
    state.world.bossArena.x + state.world.bossArena.width * 0.7;
  const corridorEnd = state.world.extraction.x - 140;

  for (let index = 0; index < count; index += 1) {
    const ecologyEnemy = ecologyEncounterEnemyAt(
      state.ecologyDeck,
      state.ecologySpawnIndex,
    );
    state.ecologySpawnIndex += 1;
    const desiredX =
      corridorStart +
      (corridorEnd - corridorStart) * ((index + 1) / (count + 1));
    const enemy = makeEnemy(
      `extraction-${mission.id}-${state.nextSignalId++}-${index}`,
      state.customLevel?.roster?.waveSpecies?.[template.id] ?? ecologyEnemy?.id ?? template.archetype,
      mission.id,
      desiredX,
      state.world.width,
      template.health,
      template.damage,
      template.moveSpeed,
      difficultyDef.enemyHealthMultiplier,
      difficultyDef.enemyDamageMultiplier,
    );
    const safeCenterX = resolveNearestSafeGroundX(
      state.world,
      desiredX + enemy.width / 2,
      {
        minX: corridorStart,
        maxX: corridorEnd,
      },
      enemy.width / 2 + 28,
    );
    if (safeCenterX !== null) {
      enemy.x = safeCenterX - enemy.width / 2;
    }
    enemy.patrolLeft = Math.max(corridorStart, enemy.x - 260);
    enemy.patrolRight = Math.min(
      corridorEnd,
      enemy.x + 260,
    );
    const activationDelay = index * Math.max(0.45, template.spawnDelaySeconds);
    if (activationDelay > 0) {
      enemy.active = false;
      enemy.waveActivationAt = state.elapsed + activationDelay;
    }
    state.enemies.push(enemy);
    state.aiBrains[enemy.id] = createAiBrain(enemy.id, enemy.kind);
  }
  announce(
    state,
    state.customLevel ? "Le sang versé attire une dernière menace sur la route d’extraction."
      : "Le sang de l’Apex attire une dernière menace sur la route d’extraction.",
    4,
    "narrative",
  );
}

function addHonor(
  state: GameState,
  id: string,
  label: string,
  value: number,
  kind: HonorEvent["kind"],
): void {
  if (state.honorEvents.some((event) => event.id === id)) return;
  state.honorEvents.push({ id, label, value, kind });
  state.honor += value;
}

function recordPlasmaRestraintViolation(
  state: GameState,
  mission: MissionDefinition,
  enemy: EnemyState,
): void {
  if (enemy.boss) return;
  const restraintRule = mission.honorRules.find(
    (rule) => rule.condition === "no-plasma-on-regular-prey",
  );
  if (!restraintRule) return;
  addHonor(
    state,
    honorRuleEventId(restraintRule),
    `Code rompu : ${restraintRule.label}`,
    -restraintRule.violationPenalty,
    "violation",
  );
}

// UI-only ownership: retries/resumes create another runtime object and no queue is saved.
const huntAnnouncementsV78 = new WeakMap<GameState, HuntAnnouncementQueueV78>();

function announce(state: GameState, message: string, seconds = 3,
  priority: HuntAnnouncementPriorityV78 = "tactical"): void {
  // Preserve the existing canonical message fields used by legacy checkpoints/QTE.
  state.message = message;
  state.messageTimer = seconds;
  huntAnnouncementsV78.set(state, enqueueHuntAnnouncementV78(
    huntAnnouncementsV78.get(state) ?? createHuntAnnouncementQueueV78(state.elapsed),
    message, seconds, priority, state.elapsed,
  ));
}

function visibleHuntAnnouncementV78(state: GameState): string {
  const queued = huntAnnouncementsV78.get(state);
  if (!queued) return state.messageTimer > 0 ? state.message : "";
  const current = advanceHuntAnnouncementQueueV78(queued, state.elapsed);
  huntAnnouncementsV78.set(state, current);
  // Never put delayed prose over a live rite cue, death or extraction completion.
  if (state.trophyExtracting || state.phase === "dead" || state.phase === "finished") {
    return state.messageTimer > 0 ? state.message : "";
  }
  return current.active?.text ?? "";
}

function queueSound(state: GameState, sound: GameSfxId): void {
  if (state.world.missionId === ACHERON_VACUUM_MISSION) {
    switch (sound) {
      case "enemy-alert":
      case "pod-detonate":
        return;
      case "jump":
      case "footstep":
        sound = "vacuum-step";
        break;
      case "plasma":
      case "scan":
        sound = "vacuum-energy";
        break;
      case "hit":
      case "slash":
        sound = "vacuum-impact";
        break;
    }
  }
  if (state.soundEvents.length < 24) {
    state.soundEvents.push(sound);
  }
}

function forceDecloak(state: GameState, rupture: "manual" | "water" | "damage" | "energy" = "manual"): boolean {
  huntCloakDisturbance.delete(state);
  if (!state.player.cloaked) return false;
  state.player.cloaked = false;
  transitionHunterCloak(state, false, getHuntFacePerformance(state).cloakProfile ?? "classic-1987", state.elapsed, rupture);
  queueSound(state, "cloak-off");
  return true;
}

// Runtime-only flicker (never saved): the cloak holds through an attack, a blade
// strike or a shoulder-cannon shot only makes it shimmer (HUNT_HONOR_CODE.cloakDisturbance).
const huntCloakDisturbance = new WeakMap<GameState, number>();

/** An attack no longer drops the cloak; melee and the listed ranged weapons make it flicker. */
function disturbCloak(state: GameState, source: "melee" | WeaponId): void {
  if (!state.player.cloaked) return;
  const seconds = cloakDisturbanceSecondsV1(source, HUNT_HONOR_CODE);
  if (seconds <= 0) return;
  huntCloakDisturbance.set(state, Math.max(huntCloakDisturbance.get(state) ?? 0, seconds));
}

function cloakDisturbanceRemaining(state: GameState): number {
  return state.player.cloaked ? huntCloakDisturbance.get(state) ?? 0 : 0;
}

function completeObjective(
  state: GameState,
  mission: MissionDefinition,
  objectiveId: string | undefined,
): void {
  if (!objectiveId || state.completedObjectives.has(objectiveId)) return;
  const objective = mission.objectives.find((entry) => entry.id === objectiveId);
  state.completedObjectives.add(objectiveId);
  if (objective) {
    addHonor(
      state,
      `objective-${objective.id}`,
      objective.label,
      objective.honorBonus,
      "objective",
    );
    announce(state, `Objectif accompli : ${objective.label}`, 4, "narrative");
    queueSound(state, "objective");
  }
}

function activeBossPhase(
  mission: MissionDefinition,
  boss: EnemyState,
): MissionDefinition["boss"]["phases"][number] | undefined {
  const ratio = boss.maxHealth > 0 ? boss.health / boss.maxHealth : 0;
  return [...mission.boss.phases]
    .sort((a, b) => a.startsAtHealthRatio - b.startsAtHealthRatio)
    .find((phase) => ratio <= phase.startsAtHealthRatio);
}

function trophyCueLabel(action: TrophyRitualAction): string {
  if (action === "left") return "GAUCHE";
  if (action === "right") return "DROITE";
  if (action === "melee") return "LAMES";
  return "VALIDER";
}

type ObjectiveGlyphV202 = "traquer" | "scanner" | "eliminer" | "recuperer" | "extraire" | "duel" | "rite";

function currentObjective(
  state: GameState,
  mission: MissionDefinition,
): { title: string; detail: string; glyph: ObjectiveGlyphV202 | null } {
  const scanObjective = objectiveByKind(mission, "scan");
  const huntObjective = objectiveByKind(mission, "hunt");
  const recoverObjective = objectiveByKind(mission, "recover");
  const bossObjective = objectiveByKind(mission, "boss");
  const extractObjective = objectiveByKind(mission, "extract");

  if (state.reserveCaptureV2 && (state.phase === "extraction" || state.phase === "finished")) {
    const secured = state.reserveCaptureV2.secure !== null;
    const vesselPhase = state.dropShip?.phase;
    if (state.phase === "finished" || vesselPhase === "complete") return {
      glyph: "extraire",
      title: secured ? "Prise ramenée à bord" : "Retour à bord sans prise",
      detail: secured ? "Le chasseur et cette même prise sont à bord. Le retour peut être consigné."
        : "Le chasseur est à bord. Ce retour ne transporte aucune prise.",
    };
    if (vesselPhase === "departure") return {
      glyph: "extraire",
      title: secured ? "Retour avec la prise" : "Retour sans prise",
      detail: secured ? "La prise est embarquée avec le chasseur. La navette quitte la zone de capture."
        : "Le chasseur est embarqué. La navette quitte la zone de capture.",
    };
    if (vesselPhase === "boarding") return {
      glyph: "extraire",
      title: secured ? "Capture sécurisée · embarquement" : "Embarquement du chasseur",
      detail: secured ? "Le chasseur et la prise sécurisée sont hissés à bord. Attends la fermeture de la soute."
        : "Le chasseur est hissé à bord. Attends la fermeture de la soute.",
    };
    const offset = state.world.extraction.x - state.player.x - state.player.width / 2;
    const destination = Math.abs(offset) <= EXTRACTION_BEACON_REACH
      ? "La balise de la navette est ici, au sol."
      : `La balise de la navette est ${offset < 0 ? "à gauche" : "à droite"}. Rejoins-la au sol.`;
    return {
      glyph: "extraire",
      title: secured ? "Capture sécurisée · retour avec la prise" : "Retour sans prise",
      detail: `${destination} ${secured ? "Garde la prise avec toi, attends" : "Attends"} le vol stationnaire puis embarque avec [E].`,
    };
  }

  if (state.boardingReturnV13?.phase === "return" && state.boardingReturnV13.escape) {
    const escape = state.boardingReturnV13.escape;
    if (escape.hatchSealed) return {
      glyph: "extraire",
      title: "Sas fermé · dégager le navire",
      detail: "Maintiens la poussée vers la droite pour atteindre la distance de sécurité. Le chasseur est à bord de son navire.",
    };
    if (escape.mission === "sabotage" && !escape.sabotageArmed) return {
      glyph: null,
      title: "Rejoindre la console des machines",
      detail: "Atteins la console indiquée, reste au sol et maintiens l'interaction pour armer. Les adversaires et les armes restent actifs.",
    };
    const direction = state.player.x + state.player.width / 2 > state.insertion.origin.x ? "à gauche" : "à droite";
    return {
      glyph: "extraire",
      title: "Rejoindre le sas d'amarrage d'origine",
      detail: `Le sas se trouve ${direction}, au niveau inférieur. Rassemble les passagers, puis maintiens l'interaction au sol pour fermer et pressuriser la trappe.`,
    };
  }

  if (state.phase === "dead") {
    return {
      glyph: null,
      title: "Chasseur à terre",
      detail: "Réessaie le rite ou transmets un rapport d’échec.",
    };
  }
  if (state.phase === "finished") {
    return {
      glyph: "extraire",
      title: "Chasse terminée",
      detail: state.customLevel?.authoredScene ? 'Les opérations et le retour sont consignés dans le journal du parcours.' : "Le vaisseau récupère le chasseur et son trophée.",
    };
  }
  if (state.customLevel?.authoredScene) {
    const scene = state.customLevel.authoredScene;
    if (state.phase === 'extraction') return { glyph: 'extraire', title: 'Rejoindre la sortie',
      detail: scene.extractionMode === 'memory'
        ? 'Rejoins le seuil au sol puis utilise la commande Interagir pour clore ce fragment de mémoire.'
        : 'Rejoins la balise au sol puis utilise la commande Interagir pour embarquer.' };
    const next = scene.objectives.find(objective => huntAuthoredObjectiveAvailableV1(objective, state.completedObjectives));
    if (next) {
      const done = new Set(state.authoredRuntimeV1?.completedSiteIds ?? []);
      const site = next.sites.find(item => !done.has(item.id));
      const direction = site ? `${site.x > state.player.x + state.player.width / 2 ? 'À droite' : 'À gauche'}${site.y < state.player.y + state.player.height - 70 ? ', sur l’appui haut' : ''}. ` : '';
      return { title: next.label, detail: direction + next.instruction,
        glyph: next.action === 'scan' ? 'scanner' : next.action === 'defeat' ? 'eliminer'
          : next.action === 'interact' ? 'recuperer' : 'traquer' };
    }
  }
  const regularDrop = state.regularTrophyDropId
    ? state.regularTrophyDrops.find(
        (drop) => drop.id === state.regularTrophyDropId,
      )
    : null;
  if (regularDrop && state.trophyExtracting && state.trophyRitual) {
    const cue =
      state.trophyRitual.sequence[state.trophyRitual.cueIndex];
    return {
      glyph: "rite",
      title: `Prélever : ${regularDrop.name}`,
      detail:
        state.trophyRitual.phase === "ready"
          ? `Observe le premier glyphe · départ dans ${trophyRitualReadyRemaining(state.trophyRitual).toFixed(1)} s.`
          : cue
            ? `Rite secondaire ${state.trophyRitual.cueIndex + 1}/${state.trophyRitual.sequence.length} : ${trophyCueLabel(cue)}.`
            : "Scellement de la prise.",
    };
  }
  if (
    state.bossMechanics.missionId === "volcano-bad-blood" &&
    state.bossMechanics.purgeSeconds !== null &&
    !state.bossMechanics.purgeResolved
  ) {
    const disabled = state.purgeConsoleNodes.filter(
      (node) => node.recovered,
    ).length;
    return {
      glyph: "scanner",
      title: state.customLevel
        ? state.customLevel.text?.purgeTitle ?? "Interrompre la purge"
        : "Interrompre la purge du sanctuaire",
      detail: `${Math.ceil(state.bossMechanics.purgeSeconds)} s — ${disabled}/3 consoles neutralisées avec [E].`,
    };
  }
  if (
    state.bossMechanics.missionId === "ruins-ancient-guardian" &&
    state.boss.active && state.boss.alive
  ) {
    const adaptation = state.bossMechanics.guardianAdaptation;
    if (adaptation && adaptation.warningSeconds > 0) {
      return {
        glyph: "duel",
        title: "Contre-mesure en préparation",
        detail: `${adaptation.warningSeconds.toFixed(1)} s : brise la ligne de vue, camoufle-toi ou quitte le cercle pour éviter le champ.`,
      };
    }
    if (adaptation && adaptation.fieldSeconds > 0) {
      return {
        glyph: "duel",
        title: state.energyWeaponsLocked ? "Champ du Gardien : plasma brouillé" : "À l'abri du champ du Gardien",
        detail: `${adaptation.fieldSeconds.toFixed(1)} s restantes. Les armes cinétiques et les lames restent disponibles ; couvert et distance protègent du brouillage.`,
      };
    }
    if (adaptation && adaptation.energyUses > 0) {
      return {
        glyph: "duel",
        title: `Le Gardien étudie le plasma : ${adaptation.energyUses}/${GUARDIAN_ADAPTATION.energyUsesBeforeWarning}`,
        detail: "Varie tes tirs ou laisse sa mémoire énergétique se dissiper. Trois tirs observés déclenchent une contre-mesure.",
      };
    }
  }
  if (state.phase === "target" && (state.preyFlightV1?.phase === "warning" || state.preyFlightV1?.phase === "running")) {
    const pursuitSector = state.preyFlightV1.routeR4
      ? preySectorLabelR4(state.preyFlightV1.routeR4.toScreenId) : null;
    return {
      glyph: "traquer",
      title: pursuitSector ? `Poursuite · ${pursuitSector}` : "Cible Apex : fuite imminente",
      detail: state.preyFlightV1.phase === "warning"
        ? pursuitSector
          ? `La cible s'apprête à passer de secteur en secteur. Intercepte-la avant ${pursuitSector}.`
          : "La proie blessée cherche une sortie. Prépare une interception avant qu'elle ne parte."
        : pursuitSector
          ? `Suis les véritables traces de la cible vers ${pursuitSector}. Elle reste vulnérable jusqu'au dernier passage.`
          : "La proie court vers la limite de l'arène. Rattrape-la ou elle laissera une piste pour la prochaine chasse.",
    };
  }
  if (state.phase === "tracking") {
    const done = state.scanNodes.filter((node) => node.scanned).length;
    return {
      glyph: "scanner",
      title: scanObjective?.label ?? "Analyser la zone",
      detail: `${done}/${state.scanNodes.length} signature${
        state.scanNodes.length > 1 ? "s" : ""
      } — approche puis utilise le scan [V].`,
    };
  }
  if (state.phase === "target") {
    if (
      recoverObjective &&
      !state.completedObjectives.has(recoverObjective.id)
    ) {
      const done = state.recoveryNodes.filter(
        (node) => node.recovered,
      ).length;
      return {
        glyph: "recuperer",
        title: recoverObjective.label,
        detail: `${done}/${state.recoveryNodes.length} — interaction [E] à proximité.`,
      };
    }
    if (huntObjective && !state.completedObjectives.has(huntObjective.id)) {
      return {
        glyph: "eliminer",
        title: huntObjective.label,
        detail: `${Math.min(state.supportKills, huntObjective.targetCount)}/${
          huntObjective.targetCount
        } adversaires éliminés.`,
      };
    }
    return {
      glyph: state.boss.active ? "duel" : "traquer",
      title: bossObjective?.label ?? `Traquer ${mission.targetName}`,
      detail: state.boss.active
        ? `${mission.boss.title} — observe les signaux d’attaque.`
        : "Franchis la porte de l’arène pour provoquer la cible.",
    };
  }
  if (state.phase === "trophy") {
    const cue = state.trophyRitual?.sequence[state.trophyRitual.cueIndex];
    const ritualReady = state.trophyRitual?.phase === "ready";
    return {
      glyph: "rite",
      title: `Réclamer : ${mission.trophy.name}`,
      detail:
        state.trophyExtracting && ritualReady && state.trophyRitual
          ? `Observe le premier glyphe · départ dans ${trophyRitualReadyRemaining(state.trophyRitual).toFixed(1)} s.`
          : state.trophyExtracting && cue
          ? `Rite ${state.trophyRitual!.cueIndex + 1}/${state.trophyRitual!.sequence.length} : ${trophyCueLabel(cue)} dans la fenêtre lumineuse.`
          : `Intégrité ${anatomyIntegrityV112(state.boss.riteIntegrityLossV112)}/100 · approche la dépouille puis [E] pour le rite. Le prélèvement est définitif.`,
    };
  }
  if (state.retreatRequestedV1 && state.phase === "extraction") {
    const vesselPhase = state.dropShip?.phase;
    return {
      glyph: "extraire",
      title: vesselPhase === "boarding" || vesselPhase === "departure"
        ? "Retour du chasseur en cours" : "Repli tactique demandé",
      detail: vesselPhase === "boarding" || vesselPhase === "departure"
        ? "Le sas accueille les survivants et les prises réellement transportées. Aucun trophée Apex n'est revendiqué."
        : "Reviens au sol à la balise d'extraction à l'est. Attends le vaisseau, puis embarque avec [E]. La cible reste invaincue.",
    };
  }
  if (state.trophyVictory && !state.trophyVictory.complete) {
    return {
      glyph: "recuperer",
      title: "Trophée revendiqué",
      detail: "Le chasseur lève sa prise pendant que le vaisseau se place au-dessus de la balise.",
    };
  }
  if (state.dropShip?.phase === "approach") {
    return {
      glyph: "extraire",
      title: "Vaisseau en approche",
      detail: "Rejoins la balise et attends que le transport se stabilise au-dessus du faisceau.",
    };
  }
  if (state.dropShip?.phase === "boarding") {
    return {
      glyph: "extraire",
      title: "Hissage en cours",
      detail: "Le faisceau tracteur remonte le chasseur et son trophée vers la soute.",
    };
  }
  if (state.dropShip?.phase === "departure") {
    return {
      glyph: "extraire",
      title: "Extraction confirmée",
      detail: "La soute est verrouillée. Le vaisseau quitte la zone de chasse.",
    };
  }
  return {
    glyph: "extraire",
    title: extractObjective?.label ?? "Rejoindre l’extraction",
    detail: "Rejoins le sol au pied de la balise à l’est puis embarque avec [E] lorsque le vaisseau est en stationnaire.",
  };
}

/** Read only: the apprentice guide cannot alter collisions, rewards or saved evidence. */
function firstHuntObservation(state: GameState): FirstHuntObservation {
  return {
    x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height / 2,
    velocityY: state.player.velocityY, grounded: state.player.grounded, elapsed: state.elapsed,
    paused: state.paused, phase: state.phase, energy: state.player.energy, scanCooldown: state.player.scanCooldown,
    traces: state.scanNodes.map(node => ({ ...node })), recoveries: state.recoveryNodes.map(node => ({ ...node })),
    bossActive: state.boss.active, bossAlive: state.boss.alive, bossX: state.boss.x + state.boss.width / 2,
    danger: state.enemies.some(enemy => enemy.alive && enemy.active && state.aiBrains[enemy.id]?.mode === "engage"),
    extractionX: state.world.extraction.x, trophyExtracting: state.trophyExtracting,
    transportPhase: state.dropShip?.phase ?? null,
  };
}

function snapshot(state: GameState, mission: MissionDefinition): UiSnapshot {
  const objective = currentObjective(state, mission);
  const bossPhase = activeBossPhase(mission, state.boss);
  const trophySeconds =
    state.phase === "trophy" && state.bossDefeatedAt !== null
      ? Math.max(
          0,
          mission.boss.trophyWindowSeconds -
            (state.elapsed - state.bossDefeatedAt),
        )
      : null;
  const fieldItems=carriedFieldSpecimensV112(state.huntRites);
  const actorAt={x:state.player.x+state.player.width/2,y:state.player.y+state.player.height/2};
  const icePrompt = !state.customLevel && mission.id === ICE_MISSION_ID ? iceExplorationHint(state.exploration, state.player) : null;
  const arena = mission.id === "ruins-ancient-guardian" ? currentGuardianArena(state) : null;
  const disc = state.projectiles.find(projectile =>
    !projectile.hostile && !projectile.spentPickup && projectile.life > 0 && projectile.weaponId === "smart-disc" &&
    projectile.recovery === "return" && projectile.weaponSlotIndex === state.player.activeWeaponSlot,
  );
  const heritageField = heritageFieldHuntsV152.get(state);
  const companionCoversV27 = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const companionCombatInputV27 = {
    player: state.player, world: state.world, enemies: state.enemies,
    enemyBrains: state.aiBrains, covers: companionCoversV27,
  };
  return {
    ...(state.customLevel?.authoredScene ? { authoredV1: {
      missionKey: state.customLevel.authoredScene.missionKey,
      objectiveId: state.customLevel.authoredScene.objectives.find(objective =>
        huntAuthoredObjectiveAvailableV1(objective, state.completedObjectives))?.id ?? null,
      completedIds: [...state.completedObjectives],
      sites: state.customLevel.authoredScene.objectives.flatMap(objective => objective.sites.map(site => ({
        id: site.id, x: site.x, y: site.y, radius: site.radius, action: objective.action,
        complete: state.authoredRuntimeV1?.completedSiteIds.includes(site.id) ?? false,
        available: huntAuthoredObjectiveAvailableV1(objective, state.completedObjectives),
      }))),
      actors: state.customLevel.authoredScene.actors.map(actor => {
        const body = actor.boss ? state.boss : state.enemies.find(enemy => enemy.authoredActorIdV1 === actor.id);
        return { id: actor.id, rosterId: actor.rosterId, x: body ? body.x + body.width / 2 : actor.x,
          y: body ? body.y + body.height : actor.y, health: body?.health ?? null,
          alive: body?.alive ?? true, active: body?.active ?? (!actor.enabledAfter || state.completedObjectives.has(actor.enabledAfter)),
          disposition: actor.disposition };
      }),
    } } : {}),
    supportExitPromptV2: state.supportExitPromptV2 ? { ...state.supportExitPromptV2 } : null,
    heritageField: heritageField?.active() ? {
      x: heritageField.marker.x, readable: canReadHuntHeritageFieldV152(state, heritageField.marker),
    } : null,
    visionMode: effectiveVisionMode(getSessionVisionMode(state), state.player.maskOn),
    smartDiscFlight: disc ? (disc.returning ? "returning" : "outbound") : null,
    wristcomp: state.wristcomp ?? EMPTY_WRISTCOMP,
    wristcompTrackUnavailable: state.trophyExtracting || (state.trophyVictory && !state.trophyVictory.complete) ||
      state.dropShip?.phase === "boarding" || state.dropShip?.phase === "departure"
      ? "Relève le terrain après l’action en cours."
      : state.player.scanCooldown > 0 ? "Capteurs en récupération."
        : state.player.energy < WRISTCOMP_SCAN.tracks.cost ? "Énergie insuffisante." : undefined,
    acheronSignal: acheronCues.get(state)?.detected?.kind ?? null,
    guardianArena: arena ? { removed: arena.removed, warning: arena.warning?.label ?? null } : null,
    canopyNavigationV112: currentCanopyNavigationV112(state),
    leap: { phase: predatorLeapState(state).phase, charge: predatorLeapState(state).charge,
      valid: predatorLeapPreview(state)?.valid ?? true, cost: predatorLeapPreview(state)?.staminaCost ?? 22 },
    houndV147: houndUiV147(state),
    podRecovery: !state.customLevel && state.insertion?.podRecovery ? {
      ...huntPodSafety(state.insertion.podRecovery, huntPodAnchors(state.insertion.plan, state.world), podSafetyInput(state)),
      phase: state.insertion.podRecovery.phase, remainingSeconds: state.insertion.podRecovery.remainingSeconds,
      count: huntPodAnchors(state.insertion.plan, state.world).length,
    } : null,
    insertion: {
      method: state.insertion?.plan.method ?? 'pod',
      team: state.insertion?.plan.team ?? 'solo', runId: state.insertionRunId ?? '',
      shipId: state.insertion?.plan.method === 'ship' ? state.insertionShipId ?? null : null,
      searchRemaining: Math.max(0, (state.insertion?.searchUntil ?? 0) - state.elapsed),
      members: (state.insertion?.companions ?? []).map(member => {
        const { reason, cooldownSeconds } = evaluateCompanionMeleeV27(state.insertion, member, companionCombatInputV27);
        return {
          id: member.id, health: member.health, maxHealth: member.maxHealth, order: member.order, status: member.status,
          x: member.x, y: member.y, blockedSeconds: member.blockedSeconds,
          meleeV27: { reason, cooldownSeconds },
          distance: Math.round(distance({ x: member.x + member.width / 2, y: member.y + member.height / 2 },
            { x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height / 2 })),
          canAid: !["embarked", "left-behind"].includes(boardingNativePassengerStatusV13(state.boardingReturnV13, "crew", member.id) ?? "") &&
            canAidHuntCompanion(member, state.player, state.world, companionCoversV27),
          canLeave: !state.boardingReturnV13 && state.phase === 'extraction' && Math.abs(state.player.x + state.player.width / 2 - state.world.extraction.x) <= 115 &&
            missingHuntCompanions(state.insertion, state.world).some(missing => missing.id === member.id),
        };
      }),
    },
    fieldPackV112:{
      carried:fieldItems,
      nearby:(state.huntRites.stashedSpecimensV112??[]).flatMap(entry=>{
        const item=state.huntRites.specimensV112?.find(i=>i.id===entry.specimenId),distance=Math.hypot(actorAt.x-entry.x,actorAt.y-entry.y);
        return item&&distance<=240?[{item,distance,canTake:!state.huntRites.operation&&!state.huntRites.carryingCorpseId&&!state.trophyExtracting&&
          fieldStashCanTakeV112(state.huntRites,item.id,state.player,state.world,state.harvestArmorIdV112??"hunter",state.harvestDepotFreeV112??256)}]:[];
      }),
      canDrop:state.player.health>0&&state.player.grounded&&!state.player.climbing&&!state.huntRites.operation&&!state.huntRites.carryingCorpseId&&!state.trophyExtracting,
    },
    fieldLoadV112: huntFieldLoadV112(state),
    toolConditionV112: toolConditionAfterUsesV112(state.riteToolInitialConditionV112 ?? 100,
      state.huntRites.completedEventIds.filter(id => id.startsWith("flay:") || id.startsWith("harvest-")).length,
      state.riteToolReinforcedV112),
    huntRiteMenu: huntRiteMenuSnapshotV77(state.huntRites,
      {x:state.player.x+state.player.width/2,y:state.player.y+state.player.height},state.riteMenuCorpseId,
      !state.paused && (state.phase==='tracking'||state.phase==='target') && !state.trophyExtracting && state.player.health>0, riteRuntimeOptionsV112(state)),
    musicContext: state.boss.active && state.boss.alive ? "boss"
      : state.enemies.some(enemy => enemy.active && enemy.alive &&
          state.aiBrains[enemy.id]?.mode === "engage") ? "combat" : "exploration",
    playerX: state.player.x + state.player.width / 2,
    playerY: state.player.y + state.player.height / 2,
    customEscortV1: state.customRuntimeV1?.escort ?? null,
    customBossPhaseV1: state.customRuntimeV1?.bossPhase ?? null,
    customTerrainOpenV1: state.customTerrainV1 ? Object.keys(state.customTerrainV1.state.openedAt).sort().join(",") : null,
    exploration: normalizeExplorationProgress(state.exploration),
    pilotHint: Boolean(state.customLevel) ? null : mission.id === ICE_MISSION_ID
      ? icePrompt?.text ?? null : explorationRegionHint(mission.id, state.exploration, state.player),
    pilotHintInteractive: mission.id !== ICE_MISSION_ID || icePrompt?.interaction === true,
    aerialBoostUsed: state.player.aerialBoostUsed,
    grounded: state.player.grounded,
    visitedScreenIds: [...state.visitedScreenIds],
    phase: state.phase,
    paused: state.paused,
    boardingCheckpointBlockedV13: state.boardingCheckpointBlockedV13 === true,
    boardingReturnActiveV13: state.boardingReturnV13 !== undefined,
    health: Math.max(0, state.player.health),
    maxHealth: state.player.maxHealth,
    stamina: state.player.stamina,
    maxStamina: state.player.maxStamina,
    energy: state.player.energy,
    maxEnergy: state.player.maxEnergy,
    medicomps: state.player.medicomps,
    medicompTreatment: state.player.medicompTreatment ? { ...state.player.medicompTreatment } : null,
    ammo: state.player.weaponAmmo[state.player.activeWeaponSlot],
    activeWeaponSlot: state.player.activeWeaponSlot,
    cloaked: state.player.cloaked,
    maskOn: state.player.maskOn,
    aiming: state.player.aiming,
    plasmaLock: state.plasmaLock,
    plasmaChargeSeconds: state.energyWeaponsLocked ? 0 : state.player.weaponChargeSeconds,
    plasmaJammed: state.energyWeaponsLocked,
    fieldEdge: fieldEdgeAtPlayer(mission.id, state.player, state.player.maskOn, state.world.hazards, state.elapsed),
    plasmaCooldownSeconds: state.player.weaponCooldown,
    weaponMechanics: state.player.weaponMechanics ? normalizeWeaponMechanics(state.player.weaponMechanics) : null,
    scoutOwnerV1: huntScoutWorldV1(state).owner,
    scoutTargetV4: state.scoutTargetV4 ? { ...state.scoutTargetV4, point: { ...state.scoutTargetV4.point } } : undefined,
    scoutTargetPreviewsV4: state.scoutTargetPreviewsV4,
    scoutTargetBoundsV4: state.scoutTargetV4 ? huntScoutTargetBoundsV4(state.scoutTargetV4.kind, huntScoutWorldV1(state)) : undefined,
    fieldGadgetsV1: state.fieldGadgetsV1?.operation ? {
      label: state.fieldGadgetsV1.operation.gadgetId === "wolf-cleaner" ? "Dissolution" : "Prélèvement",
      progress: clamp((state.elapsed - state.fieldGadgetsV1.operation.startedAt) /
        (state.fieldGadgetsV1.operation.completesAt - state.fieldGadgetsV1.operation.startedAt), 0, 1),
      remaining: Math.max(0, state.fieldGadgetsV1.operation.completesAt - state.elapsed),
      observations: state.fieldGadgetsV1.observations.length,
    } : state.fieldGadgetsV1?.sample ? { label: "Signature calibrée", progress: 1,
      remaining: Math.max(0, state.fieldGadgetsV1.sample.expiresAt - state.elapsed), observations: state.fieldGadgetsV1.observations.length } : null,
    laserMines: state.laserMineNetwork?.mines.length ? {
      deployed: state.laserMineNetwork.mines.length,
      armed: state.laserMineNetwork.mines.filter(mine => mine.stage === "armed").length,
      links: laserMineLinks(state.laserMineNetwork, laserMineWorldFor(state.world, state.brokenPillarIds, state.player.height)).length,
      online: state.laserMineNetwork.online && !state.energyWeaponsLocked && state.phase !== "dead" && state.phase !== "finished",
    } : null,
    climbing: state.player.climbing,
    mimicryProgramV275: cloneMimicryProgramV275(state.mimicryProgramV275),
    mimicryDeviceCountV275: state.traps.filter(isMimicryTrapV275).filter(mimicryTrapActiveV275).length + state.motionSensorsV275.length,
    mimicryDevicesV276: state.paused ? huntDeviceReadoutsV276(huntDeviceStateV276(state), huntDeviceContextV276(state)) : [],
    mimicryCaptionV275: state.mimicryCaptionV275 && state.mimicryCaptionV275.until > state.elapsed ? state.mimicryCaptionV275.label : null,
    gearSlots: state.arsenal.slots.map((slot) => ({
      gearId: slot.gearId,
      name: GEAR_BY_ID[slot.gearId].name,
      charges: slot.charges,
      maxCharges: slot.maxCharges,
      cooldownRemainingSeconds: slot.cooldownRemainingSeconds,
    })) as [GearSlotSnapshot, GearSlotSnapshot],
    checkpointLabel:
      state.nextCheckpointIndex > 0
        ? `Relais ${state.nextCheckpointIndex}/${state.checkpointPositions.length}`
        : state.checkpointPositions.length > 0
          ? `Insertion · ${state.checkpointPositions.length} relais`
          : "Rite sans checkpoint",
    trophyExtraction: state.trophyExtraction,
    trophyCue:
      state.trophyRitual?.sequence[state.trophyRitual.cueIndex] ?? null,
    trophyCueIndex: state.trophyRitual?.cueIndex ?? 0,
    trophyCueCount: state.trophyRitual?.sequence.length ?? 0,
    trophyCueTiming: state.trophyRitual
      ? trophyRitualMeterV112(state.trophyRitual,state.huntAccessibility?.ritualTiming)
      : 0,
    trophyMistakes: state.trophyRitual?.mistakes ?? 0,
    trophyAssistArmedV112: state.ritualAssistV112?.armed ?? false,
    gripExhaustedV112: state.player.climbGripExhausted ?? false,
    dropShipPhase: state.dropShip?.phase ?? null,
    objective: objective.title,
    objectiveDetail: objective.detail,
    objectiveGlyph: objective.glyph,
    honor: state.honor,
    kills: state.kills,
    scans: state.scans,
    bossName: state.boss.active ? mission.boss.name : "",
    bossHealth: Math.max(0, state.boss.health),
    bossMaxHealth: state.boss.maxHealth,
    bossPhase: state.customLevel ? "" : bossPhase?.label ?? "",
    hydraHeads: mission.id === "swamp-hydra" && state.boss.active
      ? state.boss.hydraHeads ?? initialHydraVitals(state.boss.health) : null,
    hydraBileIncoming: mission.id === "swamp-hydra" && state.boss.active && state.boss.alive &&
      state.boss.pendingAttackId === "hydra-spit" && state.boss.telegraph > 0,
    message: visibleHuntAnnouncementV78(state),
    trophySeconds,
    elapsed: state.elapsed,
  };
}

function resolveMissionHonorRules(
  state: GameState,
  mission: MissionDefinition,
): void {
  const ruleEventWasViolation = (
    condition: MissionDefinition["honorRules"][number]["condition"],
  ): boolean =>
    mission.honorRules
      .filter((rule) => rule.condition === condition)
      .some((rule) =>
        state.honorEvents.some(
          (event) =>
            event.id === honorRuleEventId(rule) &&
            event.kind === "violation",
        ),
      );
  const purgeStopped =
    state.bossMechanics.missionId === "volcano-bad-blood" &&
    state.bossMechanics.purgeResolved &&
    state.bossMechanics.disabledConsoleIds.length >= 3;
  const resolutions = evaluateMissionHonorRules(mission, {
    completedObjectiveIds: state.completedObjectives,
    targetScannedBeforeStrike:
      state.boss.scanned && !state.rangedBossViolation,
    plasmaUsedOnRegularPrey: ruleEventWasViolation(
      "no-plasma-on-regular-prey",
    ),
    environmentalArmorBreaks:
      state.bossMechanics.missionId === "ice-cryostalker"
        ? Math.max(0, 3 - state.bossMechanics.armorPlates)
        : 0,
    duelViolated: ruleEventWasViolation("duel-kept"),
    purgeStopped,
    secondWindUsed: state.secondWindUsed,
    defenselessKills: state.honorEvents.filter((event) =>
      event.id.startsWith(`infraction:${HUNT_HONOR_CODE.infractionKind}:`)).length,
  });

  for (const resolution of resolutions) {
    const rule = mission.honorRules.find(
      (entry) => entry.id === resolution.ruleId,
    );
    if (!rule || state.honorEvents.some(
      (event) => event.id === honorRuleEventId(rule),
    )) {
      continue;
    }
    addHonor(
      state,
      honorRuleEventId(rule),
      `${resolution.honored ? "Code respecté" : "Code rompu"} : ${
        resolution.label
      }`,
      resolution.value,
      resolution.honored ? "objective" : "violation",
    );
  }
}

function resultFor(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
  outcome: MissionResult["outcome"],
): HuntCaptureResultV2 {
  const physicalRetreat = outcome === "abandoned" && physicalHuntRetreatCompletedV1({
    requested: state.retreatRequestedV1 === true,
    dropShipPhase: state.dropShip?.phase ?? null,
    health: state.player.health,
    carriesApexTrophy: state.trophyCarried,
  });
  const cargoDelivered = outcome === "success" || physicalRetreat;
  const reserveCaptureDeliveryV2 = cargoDelivered && state.reserveCaptureV2 && state.dropShip?.phase === 'complete'
    ? boardHuntCaptureV2(state.reserveCaptureV2, { tick: huntCaptureTickV2(state.elapsed), dropShipPhase: 'complete',
      hunterHealth: state.player.health, extractionX: state.world.extraction.x, extractionY: state.world.extraction.y }) : null;
  const reserveCaptureReturnV2 = state.reserveCaptureV2 ? readHuntCaptureReturnV2({
    version: 2, sourceRunId: state.reserveCaptureV2.config.sourceRunId, tick: huntCaptureTickV2(state.elapsed),
    outcome: outcome === 'failed' ? 'failed' : 'abandoned', physicallyExtracted: physicalRetreat,
    health: state.player.health, maxHealth: state.player.maxHealth, energy: state.player.energy, maxEnergy: state.player.maxEnergy,
    medicomps: state.player.medicomps, secondWindUsed: state.secondWindUsed,
    heavyPieces: huntCaptureHeavyPiecesV2(state.heavyWearHitsV146 ?? []),
    gearSlots: state.arsenal.slots.map(({ slotIndex, gearId, charges, maxCharges }) => ({ slotIndex, gearId, charges, maxCharges })),
  }) : null;
  const completedAt = new Date().toISOString();
  const extractedAttempt = Number(state.huntRites.runId.slice(mission.id.length + 1));
  // A witnessed injury, flight or corpse is a world fact, even when the
  // hunter fails or gives up before returning. Trophies/cargo still require
  // the *separate* physical extraction receipt.
  const contact = outcome !== "success" && !state.customLevel &&
    preyContinuityEnabledV1(mission.id) && Number.isSafeInteger(extractedAttempt)
    ? preyContinuityFromContactV1({
        targetId: mission.trophy.id, sourceAttempt: extractedAttempt,
        active: state.boss.active, alive: state.boss.alive,
        escaped: state.preyFlightV1?.phase === "escaped",
        ...(state.preyFlightV1?.phase === "escaped" && state.preyFlightV1.routeR4
          ? { lastSeenR4: lastSeenPreyAfterRouteR4(state.preyFlightV1.routeR4, state.boss.x) }
          : {}),
        health: state.boss.health, maxHealth: state.boss.maxHealth,
        x: state.boss.x, patrolLeft: state.boss.patrolLeft, patrolRight: state.boss.patrolRight,
        floorOffset: Math.max(0, state.world.floorY - state.boss.y - state.boss.height),
        anatomyLoss: state.boss.riteIntegrityLossV112 ?? 0,
        escapeCount: state.preyEscapeCountV1 ?? 0,
        scanned: state.boss.scanned, observedAt: completedAt,
      })
    : null;
  if (outcome === "success") {
    resolveMissionHonorRules(state, mission);
  }
  const timeRatio = clamp(mission.parTimeSeconds / Math.max(1, state.elapsed), 0, 1);
  const healthRatio = clamp(state.player.health / state.player.maxHealth, 0, 1);
  const objectiveRatio =
    state.completedObjectives.size / Math.max(1, mission.objectives.length);
  const honorRatio = clamp(
    (state.honor + mission.baseRewards.honor * 0.4) /
      Math.max(1, mission.baseRewards.honor * 1.4),
    0,
    1,
  );
  const score =
    outcome === "success"
      ? Math.round(
          clamp(
            objectiveRatio * 45 +
              healthRatio * 20 +
              timeRatio * 15 +
              honorRatio * 20,
            0,
            100,
          ),
        )
      : Math.round(clamp(objectiveRatio * 35 + honorRatio * 15, 0, 49));

  return {
    missionId: mission.id,
    ...(reserveCaptureDeliveryV2 ? { reserveCaptureDeliveryV2 } : {}),
    ...(reserveCaptureReturnV2 ? { reserveCaptureReturnV2 } : {}),
    ...(state.customLevel?.id.startsWith("ship-boarding-")
      ? {
          boardingHostileAlertsV2: state.boardingRaisedAlertIdsV13?.length ?? 0,
          boardingExitVitalsV2: {
            health: state.player.health, maxHealth: state.player.maxHealth,
            energy: state.player.energy, maxEnergy: state.player.maxEnergy,
          },
          boardingExitPositionV3: {
            x: state.player.x + state.player.width / 2,
            worldWidth: state.world.width,
          },
          // These exact survivors remain where the hunt left them. The V3
          // return engine may present these opponents as checkpoint contacts;
          // it must NOT respawn a dead enemy or award a second trophy.
          ...(state.insertion.companions.length === 2 && state.insertion.plan.team === "triad"
            ? { boardingCrewWitnessV6: {
              runId: state.insertionRunId,
              // normalizePlanetInsertionPlan omits the default pair from its
              // compact form; eyewitness testimony must always enumerate the
              // *actual two bodies* on the boarded ship, including that pair.
              plan: { ...state.insertion.plan,
                memberIds: [
                  state.insertion.companions[0].id,
                  state.insertion.companions[1].id,
                ] as const },
              members: state.insertion.companions.map(member => ({
                id: member.id, x: member.x + member.width / 2, y: member.y + member.height / 2,
                health: member.health, maxHealth: member.maxHealth,
                status: member.status, order: member.order,
              })),
            } } : {}),
          ...(state.boardingCaptivesV10?.length ? {
            boardingCaptivesWitnessV10: boardingCaptiveWitnessV10(
              BOARDING_CAPTIVE_DEFINITIONS_V10.find(def=>
                def.id===state.boardingCaptivesV10![0].id)?.shipClassId ?? "",
              state.boardingCaptivesV10),
          } : {}),
          boardingWorldGeometryV7: {
            width: state.world.width, floorY: state.world.floorY,
            minY: state.world.minY ?? 0,
            player: {
              x: state.player.x, y: state.player.y,
              width: state.player.width, height: state.player.height,
              velocityY: state.player.velocityY, grounded: state.player.grounded,
            },
            platforms: state.world.platforms.map(platform => ({
              id: platform.id, x: platform.x, y: platform.y,
              width: platform.width, height: platform.height,
              collision: platform.collision,
            })),
            climbables: state.world.climbables.map(ladder => ({
              id: ladder.id, kind: ladder.kind,
              x: ladder.x, y: ladder.y, width: ladder.width, height: ladder.height,
            })),
            hazards: state.world.hazards.map(hazard => ({
              id: hazard.id, kind: hazard.kind,
              x: hazard.x, y: hazard.y, width: hazard.width, height: hazard.height,
              damagePerSecond: hazard.damagePerSecond,
              cycle: hazard.cycle ? { ...hazard.cycle } : null,
            })),
          },
          boardingWorldHazardsV5: state.world.hazards.map(hazard => ({
            id: hazard.id, kind: hazard.kind,
            x: hazard.x, y: hazard.y, width: hazard.width, height: hazard.height,
            damagePerSecond: hazard.damagePerSecond,
            cycle: hazard.cycle ? { ...hazard.cycle } : null,
          })),
          boardingHazardElapsedV5: state.elapsed,
          boardingHostilesV3: state.enemies
            .filter(enemy => enemy.active && enemy.alive && !enemy.boss && enemy.health > 0)
            .map(enemy => ({
              id: enemy.id, kind: enemy.kind, archetype: enemy.archetype,
              x: enemy.x + enemy.width / 2,
              yV9: enemy.y + enemy.height / 2, heightV9: enemy.height,
              health: enemy.health, maxHealth: enemy.maxHealth, damage: enemy.damage,
            }))
            .sort((a, b) => a.x - b.x)
            .slice(0, 30),
        } : {}),
    ...(state.supportLeaseV2 ? { supportSortieV2: huntSupportReportV2(state, outcome === "success" ? "extracted" : outcome) } : {}),
    ...(state.fieldSupplyFlightV3 ? { fieldSupplyV3: fieldSupplyReportFromArsenalV3(state.fieldSupplyFlightV3,
      state.arsenal, outcome === "success" ? "extracted" : outcome) ?? undefined } : {}),
    insertionOutcome: state.insertion ? huntInsertionOutcome(state.insertion, state.insertionRunId) : undefined,
    ...(state.houndFieldV147 ? { houndV147: houndHuntReportFromFieldV147(state.houndFieldV147) } : {}),
    exploration: normalizeExplorationProgress(state.exploration),
    difficultyId: difficulty,
    outcome,
    ...(physicalRetreat ? { physicalExtractionV1: true } : {}),
    ...(contact ? { preyContinuityV1: contact } : {}),
    score,
    elapsedSeconds: Math.round(state.elapsed),
    completedObjectiveIds: [...state.completedObjectives],
    honorEvents: [...state.honorEvents],
    trophyQuality: outcome === "success" ? state.trophyQuality : null,
    trophyClaims:
      cargoDelivered
        ? [
            ...(outcome === "success" && state.trophyClaim ? [state.trophyClaim] : []),
            ...state.regularTrophyDrops
              .filter((drop) => drop.collected)
              .map((drop) => ({ ...drop.claim })),
          ]
        : [],
    specimensV112: cargoDelivered ? carriedFieldSpecimensV112(state.huntRites).map(item=>({...item})) : [],
    toolUseIdsV112: state.huntRites.completedEventIds.filter(id=>id.startsWith("flay:")||id.startsWith("harvest-"))
      .map(id=>state.huntRites.runId+":"+id),
    harvestEncounterRunV112: Number.isInteger(Number(state.huntRites.runId.slice(mission.id.length+1))) ? Number(state.huntRites.runId.slice(mission.id.length+1)) : undefined,
    kills: state.kills,
    scans: state.scans,
    discoveredEnemyIds: [
      ...new Set([
        ...state.enemies
          .filter((enemy) => enemy.scanned)
          .map((enemy) => enemy.authoredRosterIdV1 ?? enemy.archetype),
        ...(state.boss.scanned ? [state.boss.authoredRosterIdV1 ?? state.boss.archetype] : []),
      ]),
    ],
    secondWindUsed: state.secondWindUsed,
    ...(state.playerAnatomicalTraumaV1 ? { playerAnatomicalTraumaV1: { ...state.playerAnatomicalTraumaV1 } } : {}),
    ...(state.heavyWearHitsV146?.length ? { wearV146: { heavyPieces: [...state.heavyWearHitsV146] } } : {}),
    completedAt,
  };
}

// ---------------------------------------------------------------------------
// Canvas renderer
// ---------------------------------------------------------------------------

function roundedPanel(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  stroke?: string,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = 1.5;
    context.stroke();
  }
}

function drawSprite(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  height: number,
  facing: -1 | 1,
  alpha = 1,
): void {
  context.save();
  context.globalAlpha = alpha;
  if (facing < 0) {
    context.translate(x + width, y);
    context.scale(-1, 1);
    if (image) context.drawImage(image, 0, 0, width, height);
  } else if (image) {
    context.drawImage(image, x, y, width, height);
  }
  context.restore();
}

/** Atlas crops and procedural source projections retain their registered
 * identity. No native profile is represented by another species' fallback. */
function drawReserveCaptureProfileV2(context: CanvasRenderingContext2D, image: HTMLImageElement,
  profile: ReserveCaptureProfileV2, enemy: EnemyState, elapsed: number, alpha: number): void {
  const art = profile.art, crop = art.nativeFrame;
  const columns = art.columns ?? 1, frame = enemyAnimationFrame(enemy, elapsed) % columns;
  const sx = crop ? crop.rect[0] * image.naturalWidth / crop.sourceWidth : art.kind === 'sheet' ? frame * image.naturalWidth / columns : 0;
  const sy = crop ? crop.rect[1] * image.naturalHeight / crop.sourceHeight : 0;
  const sw = crop ? crop.rect[2] * image.naturalWidth / crop.sourceWidth : image.naturalWidth / (art.kind === 'sheet' ? columns : 1);
  const sh = crop ? crop.rect[3] * image.naturalHeight / crop.sourceHeight : image.naturalHeight;
  context.save(); context.globalAlpha *= alpha;
  context.translate(enemy.x + enemy.width / 2, enemy.y); context.scale(enemy.facing, 1);
  context.drawImage(image, sx, sy, sw, sh, -enemy.width / 2, 0, enemy.width, enemy.height); context.restore();
}

function drawEnemySheetFrame(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  frameIndex: number,
  x: number,
  y: number,
  width: number,
  height: number,
  facing: -1 | 1,
  alpha = 1,
): void {
  const frameWidth = image.naturalWidth / 6;
  const sourceX = clamp(frameIndex, 0, 5) * frameWidth;
  context.save();
  context.globalAlpha = alpha;
  if (facing < 0) {
    context.translate(x + width, y);
    context.scale(-1, 1);
    context.drawImage(
      image,
      sourceX,
      0,
      frameWidth,
      image.naturalHeight,
      0,
      0,
      width,
      height,
    );
  } else {
    context.drawImage(
      image,
      sourceX,
      0,
      frameWidth,
      image.naturalHeight,
      x,
      y,
      width,
      height,
    );
  }
  context.restore();
}

function enemyAnimationFrame(enemy: EnemyState, elapsed: number): number {
  if (!enemy.alive) return 5;
  if (enemy.hitFlash > 0 || enemy.hitStunSeconds > 0) return 4;
  if (enemy.telegraph > 0 || enemy.pendingAttackId) return 3;
  const v8Definition = ecologyV8EnemyForId(enemy.archetype);
  const v7Definition = enemyV7ForId(enemy.archetype);
  if (Math.abs(enemy.velocityX) > 18) {
    const fps = v8Definition
      ? ecologyV8RuntimeProfile(v8Definition).animationFps
      : (v7Definition?.animationFps ?? 8);
    return 1 + (Math.floor(elapsed * fps) % 2);
  }
  return 0;
}

function drawFallbackCharacter(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  facing: -1 | 1,
): void {
  context.save();
  context.translate(x + width / 2, y);
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(-width * 0.28, height * 0.2, width * 0.56, height * 0.68, 12);
  context.fill();
  context.beginPath();
  context.arc(0, height * 0.14, width * 0.24, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = Math.max(5, width * 0.1);
  context.beginPath();
  context.moveTo(facing * width * 0.15, height * 0.45);
  context.lineTo(facing * width * 0.48, height * 0.58);
  context.stroke();
  context.restore();
}

interface RegisteredLayerOptions {
  visionPart?: HunterVisionPartV269;
  /** Native uncovered head only; cosmetic, never changes collision. */
  facialPerformanceV267?: YautjaFaceSampleV267;
  placement?: HunterLayerPlacement;
  chromatics?: { appearance: HunterAppearance; channel: ChromaticChannelV113; piece?: HunterPieceIdV146 };
  /** V148: zone colours for a layer that has no V113 channel (gauntlet, blades, caster, weapons). */
  pieceTint?: { appearance: HunterAppearance; piece: HunterPieceIdV146 };
  decalZone?: YautjaDecalZoneV133;
  wear?: ArmorWearV172;
  clip?: readonly (readonly [number, number, number, number])[];
  alpha?: number;
  filter?: string;
  pivot?: RigPoint;
  rotation?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  translateX?: number;
  translateY?: number;
  /** Rigid fit of the source art onto its bone, applied right after the bone matrix. */
  registration?: AffineMatrix;
}

const HUNTER_HAND_WEAPON_PIVOT = { x: 218, y: 229 } as const;

const HUNTER_GEAR_SLOT_OFFSETS = [
  { x: -24, y: 5 },
  { x: 24, y: 7 },
] as const;

const HUNTER_TROPHY_LAYOUT = {
  "trophy-spine": {
    pivot: { x: 85, y: 216 },
    carry: { x: 130, y: 5, scale: 0.72 },
    belt: { x: -10, y: -4, scale: 0.62 },
  },
  "trophy-skull": {
    pivot: { x: 99, y: 210 },
    carry: { x: 119, y: 14, scale: 0.62 },
    belt: { x: 28, y: 2, scale: 0.58 },
  },
  "trophy-bindings": {
    pivot: { x: 85, y: 210 },
    carry: { x: 143, y: 18, scale: 0.45 },
    belt: { x: 68, y: 2, scale: 0.5 },
  },
} as const satisfies Record<
  HunterTrophyVisualId,
  {
    pivot: RigPoint;
    carry: RigPoint & { scale: number };
    belt: RigPoint & { scale: number };
  }
>;

type TrophyVisualIdentity = Pick<TrophyClaim, "definitionId" | "partId">;

function trophyAtomicLayerIds(
  partId?: TrophyPartId,
): readonly HunterTrophyVisualId[] {
  if (partId === "skull") {
    return ["trophy-skull", "trophy-bindings"];
  }
  if (partId === "mask" || partId === "insignia") return [];
  return HUNTER_TROPHY_VISUAL_IDS;
}

function v6TrophyAtlasImage(
  assets: AssetBank,
  visualId: V6VisualId,
): HTMLImageElement | null {
  const { atlasId } = getV6Visual(visualId);
  if (atlasId === "masks-trophies") return assets.masksTrophiesAtlas;
  if (atlasId === "ranks-lasers") return assets.ranksLasersAtlas;
  return null;
}

/** Draws the claimed campaign object; legacy mask/insignia fallback stays non-anatomical. */
function drawNamedTrophyAtAnchor(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  trophy: TrophyVisualIdentity,
  position: RigPoint,
  facing: -1 | 1,
  scale: number,
  rotation = 0,
  motion?: { elapsed: number; progress: number; reducedMotion?: boolean },
): boolean {
  const exactVisual = trophyHuntVisualForDefinitionId(trophy.definitionId);
  const exactImage = exactVisual
    ? assets.campaignTrophies[exactVisual.definitionId]
    : null;
  if (exactVisual && exactImage) {
    if (motion && drawRiggedCampaignTrophyV270(context, exactImage, trophy.definitionId, {
      anchor: position, size: 185 * scale, facing, rotation, ...motion,
    })) return true;
    const [left, top, right, bottom] = exactVisual.validation.bounds;
    const sourceWidth = right - left + 1;
    const sourceHeight = bottom - top + 1;
    const maximumSize = trophy.partId === "insignia" ? 115 : 185;
    const imageScale = maximumSize * scale / Math.max(sourceWidth, sourceHeight);
    const width = sourceWidth * imageScale;
    const height = sourceHeight * imageScale;
    context.save();
    context.translate(position.x, position.y);
    context.rotate(rotation);
    context.scale(facing, 1);
    context.drawImage(
      exactImage,
      left,
      top,
      sourceWidth,
      sourceHeight,
      -width * 0.5,
      -height * 0.58,
      width,
      height,
    );
    context.restore();
    return true;
  }
  if (trophy.partId !== "mask" && trophy.partId !== "insignia") {
    return false;
  }
  const visualId = resolveV6TrophyVisualId(trophy);
  const visual = getV6Visual(visualId);
  const atlas = v6TrophyAtlasImage(assets, visualId);
  if (!atlas) return true;

  const baseHeight = trophy.partId === "mask" ? 156 : 128;
  const height = baseHeight * scale;
  const width = height * (visual.crop.width / visual.crop.height);
  context.save();
  context.translate(position.x, position.y);
  context.rotate(rotation);
  context.scale(facing, 1);
  context.shadowColor = "#000000aa";
  context.shadowBlur = 8 * scale;
  context.drawImage(
    atlas,
    visual.crop.x,
    visual.crop.y,
    visual.crop.width,
    visual.crop.height,
    -width * 0.5,
    -height * 0.58,
    width,
    height,
  );
  context.restore();
  return true;
}

const HUNTER_BACK_PARTS: readonly HunterBodyPartId[] = [
  "foot-back",
  "shin-back",
  "thigh-back",
  "upper-arm-back",
  "lower-arm-back",
  "hand-back",
] as const;

const HUNTER_CORE_PARTS: readonly HunterBodyPartId[] = [
  "pelvis",
  "torso",
] as const;

const HUNTER_FRONT_PARTS: readonly HunterBodyPartId[] = [
  "thigh-front",
  "shin-front",
  "foot-front",
  "upper-arm-front",
  "lower-arm-front",
] as const;

function applyAffine(
  context: CanvasRenderingContext2D,
  matrix: AffineMatrix,
): void {
  context.transform(
    matrix.a,
    matrix.b,
    matrix.c,
    matrix.d,
    matrix.e,
    matrix.f,
  );
}

function drawRegisteredLayer(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  options: RegisteredLayerOptions = {},
): boolean {
  const part = registeredHunterVisionPartV269({ part: options.visionPart, channel: options.chromatics?.channel,
    piece: options.chromatics?.piece ?? options.pieceTint?.piece, bone: boneId, path: image?.src });
  return withHunterVisionPartV269(context, part, () => drawRegisteredHunterLayer(context, image, frame, boneId, options));
}

function drawRegisteredHunterLayer(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  options: RegisteredLayerOptions = {},
): boolean {
  if (!image) return false;
  const nativeAccessory = hunterNativeAccessoryForCutSource(image.src);
  if (nativeAccessory) {
    // The PNG already contains its master's fit. Keep the existing source-space
    // animation (including hinges and blade travel), then remove that baked fit.
    options = { ...options, placement: nativeAccessory.placement,
      registration: hunterNativeAccessoryTransform(nativeAccessory, hunterNativeAccessorySourceTransform(options)),
      translateX: 0, translateY: 0, pivot: undefined, rotation: undefined,
      scale: undefined, scaleX: undefined, scaleY: undefined };
  }
  const matrix = relativeBoneMatrix(frame, HUNTER_BIND_FRAME, boneId);
  // V146: a piece colour replaces the channel colour for this layer only.
  const biomask = options.chromatics?.channel === "biomask" ? options.chromatics.appearance : null;
  const layerChromatics = options.chromatics
    ? options.chromatics.piece && !biomask
      ? chromaticsForPieceV146(options.chromatics.appearance, options.chromatics.piece)
      : options.chromatics.appearance.chromaticsV113
    : undefined;
  // V148: when the piece has zone colours, the plate is recoloured by zones
  // (primary, secondary, accent) instead of the single V113 pigment.
  const colorAppearance = options.chromatics?.appearance ?? options.pieceTint?.appearance;
  const colorPiece = options.chromatics?.piece ?? options.pieceTint?.piece;
  const zoneColors = biomask ? biomaskZoneColorsV148(biomask, layerChromatics?.maskHex ?? null)
    : colorPiece === "caster" ? casterZoneColorsV188(colorAppearance, boneId)
    : pieceZoneColorsV148(colorAppearance, colorPiece);
  const equipmentChromatics = !options.chromatics &&
    (colorAppearance?.chromaticsV113?.armorHex || colorAppearance?.chromaticsV113?.armorMaterialId)
    ? colorAppearance.chromaticsV113 : null;
  const zoned = !biomask && zoneColors && (!options.chromatics || options.chromatics.channel === "dreads") && !equipmentChromatics && image instanceof HTMLImageElement
    ? pieceCanvasSourceV148(image, zoneColors, options.placement, options.filter, {
        dreadBase: options.chromatics?.channel === "dreads"
          ? chromaticCanvasSourceV113(image, options.chromatics.appearance.chromaticsV113, "dreads", options.placement, options.filter)
          : null,
      }) : null;
  const recolored = zoned ?? (options.chromatics ? chromaticCanvasSourceV113(
    image, layerChromatics, options.chromatics.channel, options.placement, options.filter,
    zoneColors,
  ) : equipmentChromatics ? chromaticCanvasSourceV113(image, equipmentChromatics, "armor", options.placement, options.filter, zoneColors) : null);
  // Recolor then paint the decal from a fixed atlas; both passes are source-atop
  // and keep the existing 256x384 authored sprite / bone transform unchanged.
  const decorated = options.decalZone && options.chromatics
    ? decalCanvasSourceV133(recolored ?? image,
        options.chromatics.appearance.chromaticsV113,options.decalZone,
        recolored ? undefined : options.placement,
        recolored ? "none" : options.filter ?? "none")
    : null;
  const facePainted = options.facialPerformanceV267 && options.placement && options.chromatics
    ? decorateHunterFaceRaster(decorated ?? recolored ?? image, options.placement, options.chromatics.appearance,
        !!(decorated || recolored), decorated || recolored ? "none" : options.filter ?? "none") : null;
  context.save();
  context.globalAlpha *= options.alpha ?? 1;
  if (options.filter && !recolored && !decorated && !facePainted) context.filter = options.filter;
  applyAffine(context, matrix);
  if (options.registration) applyAffine(context, options.registration);
  context.translate(options.translateX ?? 0, options.translateY ?? 0);
  const scaleX = options.scaleX ?? options.scale ?? 1;
  const scaleY = options.scaleY ?? options.scale ?? 1;
  if (
    options.pivot &&
    (options.rotation || scaleX !== 1 || scaleY !== 1)
  ) {
    context.translate(options.pivot.x, options.pivot.y);
    if (options.rotation) context.rotate(options.rotation);
    context.scale(scaleX, scaleY);
    context.translate(-options.pivot.x, -options.pivot.y);
  }
  if (options.clip) {
    context.beginPath();
    for (const rect of options.clip) context.rect(...rect);
    context.clip();
  }
  const sourceRaster = facePainted ?? decorated ?? recolored ?? image;
  // These producers return completed, cached rasters. Only the articulated
  // mesh and shared wrap/pattern buffers remain live across frames.
  if (facePainted || decorated || recolored) markVisionImageImmutable(sourceRaster);
  const articulated = options.facialPerformanceV267 && options.placement
    ? composeYautjaFacialRasterV267(sourceRaster, options.placement, options.facialPerformanceV267, !!(facePainted || decorated || recolored))
    : null;
  context.drawImage(
    articulated ?? sourceRaster,
    articulated || facePainted || decorated || recolored ? 0 : options.placement?.x ?? 0,
    articulated || facePainted || decorated || recolored ? 0 : options.placement?.y ?? 0,
    articulated || facePainted || decorated || recolored ? HUNTER_RIG_CANVAS.width : options.placement?.width ?? HUNTER_RIG_CANVAS.width,
    articulated || facePainted || decorated || recolored ? HUNTER_RIG_CANVAS.height : options.placement?.height ?? HUNTER_RIG_CANVAS.height,
  );
  if (options.wear) {
    const wear = armorWearCanvasV172(image, options.wear, options.placement, options.clip);
    if (wear) {
      context.filter = "none";
      context.drawImage(wear, 0, 0);
    }
  }
  context.restore();
  return true;
}

/** Use the same source-sized colour pass and registration as the DOM preview. */
function drawProducedArsenalLayer(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  visual: ProducedArsenalVisual,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  options: Pick<RegisteredLayerOptions, "registration" | "alpha"> & { appearance?: HunterAppearance; modularPose?: ModularWeaponPose } = {},
): boolean {
  const anchor = visual.registration.anchor;
  const part: HunterVisionPartV269 = anchor === "shoulder-cannon" ? "caster"
    : anchor === "wrist-cannon" ? "energy-weapon" : anchor === "wrist-blades" ? "blade"
    : registeredHunterVisionPartV269({ piece: anchor === "gear-mount" ? "gear" : "weapons", path: visual.src });
  return withHunterVisionPartV269(context, part, () => drawProducedHunterArsenal(context, assets, visual, frame, boneId, { ...options, visionPart: part }));
}

function drawProducedHunterArsenal(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  visual: ProducedArsenalVisual,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  options: Pick<RegisteredLayerOptions, "registration" | "alpha" | "visionPart"> & { appearance?: HunterAppearance; modularPose?: ModularWeaponPose } = {},
): boolean {
  const image = assets.hunterProducedArsenal[visual.id] ?? null;
  if (!image) return false;
  const painted = options.appearance && producedArsenalColorPiece(visual)
    ? nativeHunterColorCanvasSource(image, { channel: "armor", chromatics: options.appearance.chromaticsV113,
        colors: producedArsenalZoneColors(options.appearance, visual) }) : null;
  const fit = producedArsenalRigPlacement(visual);
  const kit = modularWeaponKit(visual.id);
  if (kit && kit.parts.every(part=>assets.hunterProducedArsenal[part.src])) {
    const base = boneId === "casterCannon" ? producedArsenalCasterRegistration(visual,
      relativeBoneMatrix(frame,HUNTER_BIND_FRAME,"casterCannon"),
      relativeBoneMatrix(frame,HUNTER_BIND_FRAME,producedArsenalCasterShoulderBone(visual))) : {a:1,b:0,c:0,d:1,e:0,f:0};
    const registration = options.registration ? multiplyAffine(options.registration,base) : base;
    const modularPose = options.modularPose ?? (boneId === "casterCannon"
      ? { deployment: producedArsenalCarryDeployment(frame.pose) } : undefined);
    for (const {part,matrix} of solveModularWeapon(kit,modularPose)) {
      const partImage = assets.hunterProducedArsenal[part.src]!;
      const paintedPart = options.appearance && producedArsenalColorPiece(visual)
        ? nativeHunterColorCanvasSource(partImage, { channel: "armor", chromatics: options.appearance.chromaticsV113,
          colors: producedArsenalZoneColors(options.appearance, visual) }) : null;
      const partRegistration = multiplyAffine(registration,multiplyAffine(fit.sourceToRig,matrix));
      if (paintedPart) {
        context.save();
        context.globalAlpha *= options.alpha ?? 1;
        applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, boneId));
        applyAffine(context, partRegistration);
        context.drawImage(paintedPart, 0, 0, part.sourceRect.width, part.sourceRect.height);
        context.restore();
      } else drawRegisteredLayer(context,partImage,frame,boneId,{
        alpha:options.alpha,placement:{x:0,y:0,width:part.sourceRect.width,height:part.sourceRect.height},
        registration:partRegistration,
      });
    }
    return true;
  }
  const mounted = boneId === "casterCannon"
    ? multiplyAffine(producedArsenalCasterRegistration(visual,
      relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "casterCannon"),
      relativeBoneMatrix(frame, HUNTER_BIND_FRAME, producedArsenalCasterShoulderBone(visual))), fit.registration)
    : fit.registration;
  if (painted) {
    markVisionImageImmutable(painted);
    // Draw the native rectangle after recolouring: an intermediate body-sized
    // canvas would cut off swords, combisticks and wide shoulder assemblies.
    context.save();
    context.globalAlpha *= options.alpha ?? 1;
    applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, boneId));
    applyAffine(context, options.registration ? multiplyAffine(options.registration, mounted) : mounted);
    context.drawImage(painted, fit.placement.x, fit.placement.y, fit.placement.width, fit.placement.height);
    context.restore();
    return true;
  }
  return drawRegisteredLayer(context, image, frame, boneId, {
    visionPart: options.visionPart,
    alpha: options.alpha,
    placement: fit.placement,
    registration: options.registration
      ? multiplyAffine(options.registration, mounted)
      : mounted,
  });
}

/** Readable net effect; it never replaces or resizes an authored launcher sprite. */
function drawHuntNetMeshV275(context: CanvasRenderingContext2D, center: Vec2, width: number, height: number, alpha = 0.8): void {
  context.save(); context.globalAlpha *= alpha;
  context.strokeStyle = "#d7e8df"; context.lineWidth = 1.25;
  context.beginPath(); context.ellipse(center.x, center.y, width / 2, height / 2, 0, 0, Math.PI * 2); context.clip();
  context.beginPath();
  for (let index = -4; index <= 4; index++) {
    const offset = index * width / 4;
    context.moveTo(center.x - width / 2 + offset, center.y - height / 2);
    context.lineTo(center.x + width / 2 + offset, center.y + height / 2);
    context.moveTo(center.x + width / 2 + offset, center.y - height / 2);
    context.lineTo(center.x - width / 2 + offset, center.y + height / 2);
  }
  context.stroke(); context.restore();
}

/** One payload signature applies to native art, fallback paint and its trail. */
function drawHunterProjectile(context: CanvasRenderingContext2D, state: GameState, appearance: HunterAppearance,
  assets: AssetBank, projectile: ProjectileState): void {
  withVisionSignature(context, huntProjectileVisionV276(projectile), () =>
    drawHunterProjectilePayloadV276(context, state, appearance, assets, projectile));
}

/** Native thrown models and the selected caster effect follow real projectiles. */
function drawHunterProjectilePayloadV276(
  context: CanvasRenderingContext2D,
  state: GameState,
  appearance: HunterAppearance,
  assets: AssetBank,
  projectile: ProjectileState,
): void {
  if (projectile.netCaptureV275) {
    drawHuntNetMeshV275(context, projectile, 38, 42, 0.9);
    return;
  }
  const weaponId = projectile.hostile ? null : projectile.weaponId;
  const entry = weaponId ? selectedProducedArsenal(appearance, weaponId) : null;
  const heading = Math.atan2(projectile.velocityY, projectile.velocityX);
  const native=weaponId?producedArsenalVisualFor(appearance,weaponId):null;
  const nativeKit=native?modularWeaponKit(native.id):null;
  const nativePieces=nativeKit?solveModularWeapon(nativeKit).filter(p=>p.part.role==='projectile'):[];
  if(native&&nativePieces.length&&nativePieces.every(({part})=>assets.hunterProducedArsenal[part.src])) {
    const fit=producedArsenalRigPlacement(native,{rigPivot:{x:0,y:0},sourcePivot:native.muzzle??native.pivot,
      rotationDegrees:native.projectileRotationDegrees??0});
    const worldScale=state.player.height/HUNTER_RIG_CANVAS.height;
    context.save();context.translate(projectile.x,projectile.y);context.rotate(heading);context.scale(worldScale,worldScale);
    for(const {part,matrix} of nativePieces){const m=multiplyAffine(fit.sourceToRig,matrix);
      context.save();context.transform(m.a,m.b,m.c,m.d,m.e,m.f);context.drawImage(assets.hunterProducedArsenal[part.src]!,0,0);context.restore();}
    context.restore();return;
  }
  context.save();
  if ((weaponId === "grappling-hook" || projectile.weaponModelId === "oni-chain-whip-phg") && !projectile.spentPickup) {
    const wrist = weaponId ? hunterModelUsesWristAimV275(weaponId, appearance) : false;
    const angle = wrist ? wristCannonAimAngle(state) : state.player.aiming ? state.player.aimAngle : undefined;
    const frame=solvePlayerRigFrame(state,state.player,wrist?undefined:angle,wrist?angle:undefined,appearance);
    const origin=hunterWeaponProjectileOrigin(frame,weaponId!,angle,appearance)??frame.anchors.handGrip;
    context.strokeStyle = "#b4a790";
    context.globalAlpha = 0.6;
    context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(origin.x, origin.y);
    context.lineTo(projectile.x, projectile.y); context.stroke();
    context.globalAlpha = 1;
  }
  const effect = entry?.visuals.find(visual => visual.role === "effect");
  const thrown = weaponId === "combistick" || weaponId === "smart-disc" ||
    weaponId === "shuriken" || weaponId === "grappling-hook" || projectile.weaponModelId === "gladiator-trident-phg";
  const visual = effect ?? entry?.visuals.find(v=>v.role==='projectile') ?? (weaponId && thrown ? producedArsenalVisualFor(appearance, weaponId) : null);
  const image = visual ? assets.hunterProducedArsenal[visual.id] : null;
  if (visual && image) {
    const fit = producedArsenalRigPlacement(visual, {
      rigPivot: { x: 0, y: 0 },
      sourcePivot: { x: visual.bounds.x + visual.bounds.width / 2,
        y: visual.bounds.y + visual.bounds.height / 2 },
      ...(effect ? { rotationDegrees: 90 } : visual.projectileRotationDegrees!==undefined?{rotationDegrees:visual.projectileRotationDegrees}:{}),
    });
    const spin = !projectile.spentPickup && (weaponId === "smart-disc" || weaponId === "shuriken")
      ? state.elapsed * 16 : 0;
    context.translate(projectile.x, projectile.y);
    context.rotate((projectile.spentPickup ? 0 : heading) + spin);
    const worldScale = state.player.height / HUNTER_RIG_CANVAS.height;
    context.scale(worldScale, worldScale);
    applyAffine(context, fit.sourceToRig);
    const painted = !effect && producedArsenalColorPiece(visual)
      ? nativeHunterColorCanvasSource(image, { channel: "armor", chromatics: appearance.chromaticsV113,
          colors: producedArsenalZoneColors(appearance, visual) }) : null;
    context.drawImage(painted ?? image, 0, 0, visual.width, visual.height);
  } else if (weaponId === "rifle" || weaponId === "energy-rifle" || weaponId === "spear-gun") {
    context.translate(projectile.x, projectile.y);
    context.rotate(heading);
    context.strokeStyle = projectile.color;
    context.lineWidth = weaponId === "energy-rifle" ? projectile.radius * 1.5 : 2;
    if (weaponId === "energy-rifle") {
      context.shadowColor = projectile.color;
      context.shadowBlur = 14;
    }
    context.beginPath(); context.moveTo(weaponId === "spear-gun" ? -22 : -12, 0);
    context.lineTo(projectile.radius, 0); context.stroke();
  } else {
    context.shadowColor = projectile.color;
    context.shadowBlur = 14;
    context.fillStyle = projectile.color;
    context.beginPath();
    context.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/**
 * V145 wrap: draws a registered plate masked to one limb's silhouette, so a
 * plate drawn once behind the limb and once through this helper reads as
 * going around it. The mask is applied in the limb's bind space (offscreen
 * 256x384), then the result follows the limb bone.
 */
const WRAP_CANVAS_V145: { canvas: HTMLCanvasElement | null } = { canvas: null };
function drawWrappedLayerV145(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  limb: HTMLImageElement | null,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  options: RegisteredLayerOptions = {},
): void {
  if (!image || !limb || typeof document === "undefined") return;
  const canvas = WRAP_CANVAS_V145.canvas ?? (WRAP_CANVAS_V145.canvas = document.createElement("canvas"));
  if (canvas.width !== HUNTER_RIG_CANVAS.width) canvas.width = HUNTER_RIG_CANVAS.width;
  if (canvas.height !== HUNTER_RIG_CANVAS.height) canvas.height = HUNTER_RIG_CANVAS.height;
  const local = canvas.getContext("2d", { willReadFrequently: true });
  if (!local) return;
  local.clearRect(0, 0, canvas.width, canvas.height);
  drawRegisteredLayer(local, image, HUNTER_BIND_FRAME, boneId, options);
  local.globalCompositeOperation = "destination-in";
  local.drawImage(limb, 0, 0, HUNTER_RIG_CANVAS.width, HUNTER_RIG_CANVAS.height);
  local.globalCompositeOperation = "source-over";
  context.save();
  applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, boneId));
  withHunterVisionPartV269(context, registeredHunterVisionPartV269({ part: options.visionPart,
    channel: options.chromatics?.channel, piece: options.chromatics?.piece ?? options.pieceTint?.piece,
    bone: boneId, path: image.src }), () =>
    context.drawImage(canvas, 0, 0, HUNTER_RIG_CANVAS.width, HUNTER_RIG_CANVAS.height));
  context.restore();
}

const PATTERN_CANVAS_V146: { canvas?: HTMLCanvasElement } = {};
const PATTERN_TILES_V146 = new Map<string, HTMLCanvasElement>();

/** One pattern tile in the registered rig coordinate space shared with the DOM. */
function skinPatternTileV146(pattern: SkinPatternIdV146, colors?: SkinPatternColors): HTMLCanvasElement | null {
  const key = `${pattern}:${colors?.primary ?? ""}:${colors?.secondary ?? ""}`;
  const cached = PATTERN_TILES_V146.get(key);
  if (cached) return cached;
  const tile = document.createElement("canvas");
  tile.width = SKIN_PATTERN_TILE_SIZE;
  tile.height = SKIN_PATTERN_TILE_SIZE;
  const local = tile.getContext("2d");
  if (!local) return null;
  for (const layer of skinPatternPaint(pattern, colors)) {
    const path = new Path2D(layer.path);
    if (layer.strokeWidth) {
      local.lineWidth = layer.strokeWidth;
      local.strokeStyle = layer.color;
      local.stroke(path);
    } else {
      local.fillStyle = layer.color;
      local.fill(path);
    }
  }
  if (PATTERN_TILES_V146.size >= 24) PATTERN_TILES_V146.clear();
  PATTERN_TILES_V146.set(key, tile);
  return tile;
}

/** V146: draws the chosen skin pattern masked to one skin layer, in multiply. */
function drawSkinPatternV146(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  frame: HunterRigFrame,
  boneId: HunterRigBoneId,
  appearance: HunterAppearance,
  placement?: { x: number; y: number; width: number; height: number },
  clip?: readonly (readonly [number, number, number, number])[],
): void {
  const pattern = appearance.skinPatternIdV146;
  if (!pattern || !image || typeof document === "undefined") return;
  const tile = skinPatternTileV146(pattern, appearance.piecesV146?.["skin-pattern"]);
  const canvas = PATTERN_CANVAS_V146.canvas ?? (PATTERN_CANVAS_V146.canvas = document.createElement("canvas"));
  if (canvas.width !== HUNTER_RIG_CANVAS.width) canvas.width = HUNTER_RIG_CANVAS.width;
  if (canvas.height !== HUNTER_RIG_CANVAS.height) canvas.height = HUNTER_RIG_CANVAS.height;
  const local = canvas.getContext("2d", { willReadFrequently: true });
  if (!local || !tile) return;
  local.globalCompositeOperation = "source-over";
  local.clearRect(0, 0, canvas.width, canvas.height);
  local.drawImage(image, placement?.x ?? 0, placement?.y ?? 0,
    placement?.width ?? HUNTER_RIG_CANVAS.width, placement?.height ?? HUNTER_RIG_CANVAS.height);
  local.globalCompositeOperation = "source-in";
  const fill = local.createPattern(tile, "repeat");
  if (!fill) return;
  local.fillStyle = fill;
  local.fillRect(0, 0, HUNTER_RIG_CANVAS.width, HUNTER_RIG_CANVAS.height);
  local.globalCompositeOperation = "source-over";
  context.save();
  applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, boneId));
  if (clip) {
    context.beginPath();
    for (const rect of clip) context.rect(...rect);
    context.clip();
  }
  context.globalAlpha *= SKIN_PATTERN_OPACITY;
  // Spectral pigment retains subtle texture contrast, without multiplying a
  // thermal palette over itself and manufacturing an unrelated hue.
  context.globalCompositeOperation = currentCanvasVision(context) === "normal" ? "multiply" : "source-over";
  withHunterVisionPartV269(context, "skin", () =>
    context.drawImage(canvas, 0, 0, HUNTER_RIG_CANVAS.width, HUNTER_RIG_CANVAS.height));
  context.restore();
}

function drawAtomicBodyPart(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  frame: HunterRigFrame,
  appearance: HunterAppearance,
  partId: HunterBodyPartId,
  coveredHead?: HTMLImageElement | null,
  facialPerformanceV267?: YautjaFaceSampleV267,
): void {
  const boneId = HUNTER_BODY_PART_BONES[partId];
  const source = coveredHead ?? assets.hunterBodyParts[partId];
  drawRegisteredLayer(
    context,
    source,
    frame,
    boneId,
    { filter: hunterBodyPartColorV62(appearance.bodyMorphId, partId, bodyFilter(appearance)), placement: hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId), clip: hunterBodyPartClipV62(appearance.bodyMorphId, partId), chromatics: { appearance, channel: "skin", piece: "skin" },
      decalZone:partId==="head"?"face":partId==="torso"?"body":undefined,
      facialPerformanceV267: partId === "head" && !coveredHead ? facialPerformanceV267 : undefined },
  );
  if (!(partId === "head" && !coveredHead && facialPerformanceV267 && hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId))) drawSkinPatternV146(context, source, frame, boneId, appearance,
    hunterBodyPartPlacement(appearance.bodyMorphId, partId, appearance.headStyleId), hunterBodyPartClipV62(appearance.bodyMorphId, partId));
  if (!hunterBodyPartHasNet(appearance.bodyMorphId, partId)) return;
  drawRegisteredLayer(
    context,
    assets.hunterNetParts[partId],
    frame,
    boneId,
    {
      filter: hunterBodyPartColorV62(appearance.bodyMorphId, partId, bodyFilter(appearance)),
      clip: hunterBodyPartClipV62(appearance.bodyMorphId, partId),
      chromatics: { appearance, channel: "outfit", piece: "fishnet" },
      alpha:
        appearance.armorStyleId === "feral"
          ? 0.28
          : appearance.bodyMorphId === "super"
            ? 0.58
            : 0.9,
    },
  );
}

function drawHunterBeltLoadout(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  frame: HunterRigFrame,
  loadout: Loadout,
  appearance: HunterAppearance,
): void {
  loadout.gearIds.forEach((gearId, slotIndex) => {
    const slot =
      HUNTER_GEAR_SLOT_OFFSETS[
        Math.min(slotIndex, HUNTER_GEAR_SLOT_OFFSETS.length - 1)
      ];
    const produced = producedArsenalVisualFor(appearance, gearId);
    if (produced && drawProducedArsenalLayer(context, assets, produced, frame, "pelvis", {
      appearance,
      registration: { a: 1, b: 0, c: 0, d: 1, e: slot.x, f: slot.y },
    })) return;
    drawRegisteredLayer(
      context,
      assets.hunterGear[gearId],
      frame,
      "pelvis",
      {
        translateX: slot.x,
        translateY: slot.y,
        pieceTint: { appearance, piece: "gear" },
      },
    );
  });
}

function drawHunterHandWeapon(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  assets: AssetBank,
  frame: HunterRigFrame,
  appearance?: HunterAppearance,
): void {
  if (state.fieldGadgetsV1?.operation) return;
  const weaponTint = appearance ? { pieceTint: { appearance, piece: "weapons" as const } } : {};
  const weaponId = selectedHandWeapon(
    loadout,
    state.player.activeWeaponSlot,
  );
  if (!weaponId) return;
  const handWeaponSlot = loadout.weaponIds.indexOf(weaponId) as 0 | 1;
  const handAmmo = state.player.weaponAmmo[handWeaponSlot];
  const handProfile = resolveWeaponModelGameplay(weaponId, selectedProducedArsenal(appearance ?? {}, weaponId)?.id);
  const weaponProjectileInFlight = state.projectiles.some(
    (projectile) =>
      !projectile.hostile &&
      projectile.life > 0 &&
      projectile.weaponId === weaponId,
  );
  const compact = state.player.climbing || state.trophyExtracting;
  const produced = appearance ? producedArsenalVisualFor(appearance, weaponId,
    compact ? weaponId === "whip" ? "coiled" : "folded" : "default") : null;
  if (produced) {
    const shoulder=produced.registration.anchor==='shoulder-cannon';
    const wrist=produced.registration.anchor==='wrist-gauntlet';
    const bone=shoulder?'casterCannon':wrist?'armFrontLower':'handFront';
    const thrownOut = weaponProjectileInFlight && weaponId === "smart-disc" || handAmmo === 0 &&
      (weaponId === "combistick" || weaponId === "shuriken" || weaponId === "grappling-hook" ||
        handProfile.thrownAmmoCapacity !== null);
    if (!thrownOut || shoulder) {
      const registration = wrist && produced.muzzle
        ? producedArsenalWristCannonRegistration(produced, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "armFrontLower"),
          appearance?.userVariant && normalizeUserHunterVariant(appearance.userVariant) ? "classic" : appearance?.bodyMorphId ?? "classic",
          loadout.weaponIds[state.player.activeWeaponSlot] === weaponId ? wristCannonAimAngle(state) : undefined)
        : !shoulder&&!wrist&&(hunterWeaponUsesHandAim(weaponId) || handProfile.rangedPrimary) && state.player.aiming
        ? producedArsenalAimRegistration(relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "handFront"),
            state.player.aimAngle, produced.registration.rigPivot)
        : undefined;
      const meleeProfile = state.player.melee.profile;
      const attacksThisModel = meleeProfile?.weaponId === weaponId &&
        (!meleeProfile.modelId || meleeProfile.modelId === modularWeaponKit(produced.id)?.modelId);
      drawProducedArsenalLayer(context, assets, produced, frame, bone, {
        modularPose: { deployment: compact ? 0 : 1, recoil: clamp(state.player.weaponCooldown * 8, 0, 1),
          ...modularWeaponMeleePose(!compact && attacksThisModel ? state.player.melee : null),
          projectileVisible: !weaponProjectileInFlight&&handAmmo!==0 },
        registration, appearance,
      });
      // The native model replaces the bow body, not its existing nocked arrow.
      if (weaponId === "yautja-bow" && !modularWeaponKit(produced.id)?.parts.some(p=>p.role==='projectile') && !weaponProjectileInFlight &&
        (state.player.aiming || state.player.weaponCooldown > 0.08)) {
        const arrowRegistration = producedArsenalNockedArrowRegistration(produced);
        drawRegisteredLayer(context, assets.hunterWeapons.arrow, frame, "handFront", {
          registration: registration ? multiplyAffine(registration, arrowRegistration) : arrowRegistration,
        });
      }
    }
    return;
  }
  // Only the three authored legacy hand assets have a fallback. New firearm
  // families never borrow the bow or request a made-up registered asset path.
  if (weaponId !== "combistick" && weaponId !== "smart-disc" && weaponId !== "yautja-bow") return;
  const visualId: HunterWeaponVisualId = weaponId === "combistick" && compact
    ? "combistick-folded" : weaponId;
  const bowTransform =
    weaponId === "yautja-bow" && state.player.aiming
      ? {
          pivot: HUNTER_HAND_WEAPON_PIVOT,
          rotation:
            frame.facing > 0
              ? state.player.aimAngle
              : Math.PI - state.player.aimAngle,
        }
      : undefined;
  if (!(weaponId === "smart-disc" && weaponProjectileInFlight)) {
    drawRegisteredLayer(
      context,
      assets.hunterWeapons[visualId],
      frame,
      "handFront",
      { ...bowTransform, ...weaponTint },
    );
  }

  if (
    weaponId === "yautja-bow" &&
    !weaponProjectileInFlight &&
    (state.player.aiming || state.player.weaponCooldown > 0.08)
  ) {
    drawRegisteredLayer(
      context,
      assets.hunterWeapons.arrow,
      frame,
      "handFront",
      bowTransform,
    );
  }
}

/** The cannon stays mounted when another slot is active; only its own arm aims. */
function drawHunterWristCannon(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  assets: AssetBank,
  frame: HunterRigFrame,
  appearance: HunterAppearance,
): void {
  if (!loadout.weaponIds.includes("wrist-cannon")) return;
  const visual = producedArsenalVisualFor(appearance, "wrist-cannon");
  if (!visual) return;
  const active = loadout.weaponIds[state.player.activeWeaponSlot] === "wrist-cannon";
  drawProducedArsenalLayer(context, assets, visual, frame, "armFrontLower", {
    appearance,
    registration: producedArsenalWristCannonRegistration(visual,
      relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "armFrontLower"),
      appearance.userVariant && normalizeUserHunterVariant(appearance.userVariant) ? "classic" : appearance.bodyMorphId,
      active ? wristCannonAimAngle(state) : undefined),
  });
}

/** New independent wrist and shoulder mechanisms share the production bone transforms. */
function drawHunterWeaponMechanisms(context: CanvasRenderingContext2D, state: GameState, loadout: Loadout,
  assets: AssetBank, frame: HunterRigFrame, appearance: HunterAppearance): void {
  for (const id of ["wrist-gauntlet", "wrist-shield", "articulated-arm"] as const) {
    if (!loadout.weaponIds.includes(id)) continue;
    const activeShield=(state.player.weaponMechanics?.shieldRemainingSeconds??0)>0;
    const visual=producedArsenalVisualFor(appearance,id,id==='wrist-shield'&&!activeShield?'folded':
      id==='wrist-gauntlet'&&state.player.gauntletOpen>.3?'deployed':'default'); if(!visual)continue;
    const mechanical=state.player.weaponMechanics?.models[visual.id];
    const deployment=id==='wrist-shield' ? activeShield?1:0
      : mechanical?.deployment??1;
    drawProducedArsenalLayer(context,assets,visual,frame,id==='articulated-arm'?'casterShoulderMount':'armFrontLower',{
      appearance,
      registration:id==='wrist-gauntlet'&&visual.muzzle?producedArsenalWristCannonRegistration(visual,
        relativeBoneMatrix(frame,HUNTER_BIND_FRAME,'armFrontLower'),
        appearance.userVariant&&normalizeUserHunterVariant(appearance.userVariant)?'classic':appearance.bodyMorphId,
        loadout.weaponIds[state.player.activeWeaponSlot]===id?wristCannonAimAngle(state):undefined):undefined,
      modularPose:{deployment,recoil:clamp(state.player.weaponCooldown*8,0,1),phase:state.elapsed},
    });
  }

}

/** A wrist-bound model can share a family with a hand-held weapon (Oni and Wolf whips). */
function hunterModelUsesWristAimV275(weaponId: WeaponId, appearance?: HunterAppearance): boolean {
  const anchor = producedArsenalVisualFor(appearance ?? {}, weaponId)?.registration.anchor;
  return hunterWeaponUsesWristAim(weaponId) || anchor === "wrist-gauntlet" || anchor === "wrist-cannon";
}

/** Use the native launch point under the same bone, aim and registration as the visible model. */
function hunterWeaponProjectileOrigin(
  frame: HunterRigFrame,
  weaponId: WeaponId,
  aimAngle: number | undefined,
  appearance?: HunterAppearance,
): Vec2 | null {
  if (appearance?.userVariant) frame = retargetUserHunterRigFrame(appearance, frame);
  const mounted=appearance?producedArsenalVisualFor(appearance,weaponId):null;
  if(weaponId!=='plasma-caster'&&mounted?.registration.anchor==='shoulder-cannon'&&mounted.muzzle){
    const cannon=relativeBoneMatrix(frame,HUNTER_BIND_FRAME,'casterCannon');
    return producedArsenalMuzzlePoint(mounted,multiplyAffine(cannon,producedArsenalCasterRegistration(mounted,cannon,
      relativeBoneMatrix(frame,HUNTER_BIND_FRAME,producedArsenalCasterShoulderBone(mounted)))),
      { deployment: producedArsenalCarryDeployment(frame.pose) });
  }
  if (weaponId === "plasma-caster") {
    const visual = producedArsenalVisualFor(appearance ?? {}, weaponId);
    const cannon = relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "casterCannon");
    return visual?.muzzle
      ? producedArsenalMuzzlePoint(visual, multiplyAffine(cannon, producedArsenalCasterRegistration(visual, cannon,
        relativeBoneMatrix(frame, HUNTER_BIND_FRAME, producedArsenalCasterShoulderBone(visual)))),
        { deployment: producedArsenalCarryDeployment(frame.pose) })
      : frame.anchors.muzzle;
  }
  if (weaponId === "rifle" || weaponId === "energy-rifle" || weaponId === "spear-gun" ||
    weaponId === "yautja-bow" && !!producedArsenalVisualFor(appearance ?? {}, weaponId)?.muzzle) {
    const visual = producedArsenalVisualFor(appearance ?? {}, weaponId);
    if (!visual?.muzzle) return null;
    const hand = relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "handFront");
    const model = aimAngle === undefined ? hand : multiplyAffine(hand,
      producedArsenalAimRegistration(hand, aimAngle, visual.registration.rigPivot));
    return producedArsenalMuzzlePoint(visual, model);
  }
  if (weaponId !== "wrist-cannon" && weaponId !== "wrist-gauntlet" &&
    mounted?.registration.anchor !== "wrist-gauntlet" && mounted?.registration.anchor !== "wrist-cannon") return frame.anchors.handGrip;
  const visual = producedArsenalVisualFor(appearance ?? {}, weaponId);
  if (weaponId === "wrist-gauntlet" && !visual?.muzzle) return frame.anchors.handGrip;
  if (!visual) return null;
  const forearm = relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "armFrontLower");
  const mount = producedArsenalWristCannonRegistration(visual, forearm,
    appearance?.userVariant && normalizeUserHunterVariant(appearance.userVariant) ? "classic" : appearance?.bodyMorphId ?? "classic", aimAngle);
  return producedArsenalMuzzlePoint(visual, multiplyAffine(forearm, mount));
}

/** Close native weapon pose/launch-point feedback within this input update, before a shot can consume it. */
function solveProducedWeaponAim(state: GameState, weaponId: WeaponId, appearance: HunterAppearance): number {
  const player = state.player;
  const shoulderMounted = weaponId === "plasma-caster" ||
    producedArsenalVisualFor(appearance, weaponId)?.registration.anchor === "shoulder-cannon";
  const wristMounted = hunterModelUsesWristAimV275(weaponId, appearance);
  const normalize = (angle: number): number => {
    const local = player.facing > 0 ? angle : Math.PI - angle;
    const wrapped = Math.atan2(Math.sin(local), Math.cos(local));
    return player.facing > 0 ? wrapped : Math.PI - wrapped;
  };
  let angle = normalize(player.aimAngle);
  let bestAngle = angle, bestError = Infinity;
  // Nearby targets converge more slowly for long native rifles; retain the
  // early exit while allowing the Scout's actual grip-to-muzzle offset to settle.
  for (let iteration = 0; iteration < 128; iteration++) {
    const frame = shoulderMounted
      ? solvePlayerRigFrame(state, { ...player, aimAngle: angle }, undefined, undefined, appearance)
      : wristMounted ? solvePlayerRigFrame(state, { ...player, aimAngle: angle }, undefined, angle, appearance)
      : solvePlayerRigFrame(state, player, angle);
    const origin = hunterWeaponProjectileOrigin(frame, weaponId, angle, appearance);
    if (!origin) break;
    const dx = player.aimPoint.x - origin.x, dy = player.aimPoint.y - origin.y;
    const forward = dx * Math.cos(angle) + dy * Math.sin(angle);
    const error = Math.abs(dx * Math.sin(angle) - dy * Math.cos(angle));
    if (forward > 0 && error < bestError) { bestAngle = angle; bestError = error; }
    if (forward > 0 && error < 1e-6) return angle;
    const wanted = normalize(Math.atan2(dy, dx));
    const step = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
    angle = normalize(angle + step * 0.65);
  }
  // Keep the best forward candidate if a point inside the weapon has no converged forward ray.
  return bestAngle;
}

function drawHunterTrophyLayers(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  frame: HunterRigFrame,
  alpha = 1,
  carried = false,
  partId?: TrophyPartId,
  appearance?: HunterAppearance,
): void {
  for (const trophyId of trophyAtomicLayerIds(partId)) {
    const image = assets.hunterTrophies[trophyId];
    const layout = HUNTER_TROPHY_LAYOUT[trophyId];
    if (!carried) {
      drawRegisteredLayer(
        context,
        image,
        frame,
        "pelvis",
        {
          alpha,
          translateX: layout.belt.x,
          translateY: layout.belt.y,
          pivot: layout.pivot,
          scale: layout.belt.scale,
          // V148: worn trophies take the "trophies" piece colours (bone patina, bindings).
          ...(appearance ? { pieceTint: { appearance, piece: "trophies" as const } } : {}),
        },
      );
      continue;
    }
    if (!image) continue;

    const rootScale = Math.hypot(
      frame.bones.root.a,
      frame.bones.root.b,
    );
    context.save();
    context.globalAlpha *= alpha;
    context.translate(
      frame.anchors.trophyCarry.x,
      frame.anchors.trophyCarry.y,
    );
    context.scale(frame.facing * rootScale, rootScale);
    context.translate(
      -HUNTER_BIND_FRAME.anchors.trophyCarry.x,
      -HUNTER_BIND_FRAME.anchors.trophyCarry.y,
    );
    context.translate(layout.carry.x, layout.carry.y);
    context.translate(layout.pivot.x, layout.pivot.y);
    context.scale(layout.carry.scale, layout.carry.scale);
    context.translate(-layout.pivot.x, -layout.pivot.y);
    context.drawImage(
      image,
      0,
      0,
      HUNTER_RIG_CANVAS.width,
      HUNTER_RIG_CANVAS.height,
    );
    context.restore();
  }
}

function drawClaimedTrophyLayers(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  frame: HunterRigFrame,
  trophy: TrophyVisualIdentity,
  state: GameState,
): void {
  const rootScale = Math.hypot(frame.bones.root.a, frame.bones.root.b);
  if (
    drawNamedTrophyAtAnchor(
      context,
      assets,
      trophy,
      frame.anchors.trophyCarry,
      frame.facing,
      rootScale,
      0,
      { elapsed: state.elapsed, progress: 1, reducedMotion: state.reducedMotionV270 },
    )
  ) {
    return;
  }
  if (drawArticulatedTrophyV270(context,
    { skull: assets.hunterTrophies["trophy-skull"], spine: assets.hunterTrophies["trophy-spine"] },
    { anchor: frame.anchors.trophyCarry, size: 185 * rootScale, elapsed: state.elapsed, progress: 1,
      facing: frame.facing, partId: trophy.partId, reducedMotion: state.reducedMotionV270, reducedGore: state.reducedGore })) return;
  drawHunterTrophyLayers(context, assets, frame, 1, true, trophy.partId);
}

function drawExtractingTrophyLayers(
  context: CanvasRenderingContext2D,
  assets: AssetBank,
  trophy: TrophyVisualIdentity,
  position: RigPoint,
  facing: -1 | 1,
  scale: number,
  rotation: number,
  state: GameState,
): void {
  if (
    drawNamedTrophyAtAnchor(
      context,
      assets,
      trophy,
      position,
      facing,
      scale,
      rotation,
      { elapsed: state.elapsed, progress: state.trophyExtraction, reducedMotion: state.reducedMotionV270 },
    )
  ) {
    return;
  }
  if (drawArticulatedTrophyV270(context,
    { skull: assets.hunterTrophies["trophy-skull"], spine: assets.hunterTrophies["trophy-spine"] },
    { anchor: position, size: 185 * scale, elapsed: state.elapsed, progress: state.trophyExtraction,
      facing, rotation, partId: trophy.partId, reducedMotion: state.reducedMotionV270, reducedGore: state.reducedGore })) return;
  const bindAnchor = HUNTER_BIND_FRAME.anchors.trophyCarry;
  context.save();
  context.translate(position.x, position.y);
  context.rotate(rotation);
  context.scale(facing * scale, scale);
  context.translate(-bindAnchor.x, -bindAnchor.y);
  for (const trophyId of trophyAtomicLayerIds(trophy.partId)) {
    const image = assets.hunterTrophies[trophyId];
    if (image) {
      const layout = HUNTER_TROPHY_LAYOUT[trophyId];
      context.save();
      context.translate(layout.carry.x, layout.carry.y);
      context.translate(layout.pivot.x, layout.pivot.y);
      context.scale(layout.carry.scale, layout.carry.scale);
      context.translate(-layout.pivot.x, -layout.pivot.y);
      context.drawImage(
        image,
        0,
        0,
        HUNTER_RIG_CANVAS.width,
        HUNTER_RIG_CANVAS.height,
      );
      context.restore();
    }
  }
  context.restore();
}

const companionRenderStatesV269 = new WeakMap<GameState, Map<string, GameState>>();
function drawHuntCompanions(context: CanvasRenderingContext2D, state: GameState, assets: AssetBank): void {
  let views = companionRenderStatesV269.get(state);
  if (!views) { views = new Map(); companionRenderStatesV269.set(state, views); }
  const liveIds = new Set<string>((state.insertion?.companions ?? []).map(member => member.id));
  for (const [id, owner] of views) if (!liveIds.has(id)) { clearHuntFacePerformance(owner); views.delete(id); }
  for (const member of state.insertion?.companions ?? []) {
    const visual = assets.insertionCompanions?.[member.id];
    if (!visual || member.status === 'extracted' ||
        boardingNativePassengerStatusV13(state.boardingReturnV13, "crew", member.id) === "embarked" ||
        member.x + member.width < state.cameraX - 100 ||
        member.x > state.cameraX + VIEW_WIDTH + 100) continue;
    const boarding = member.status === 'boarding' && state.dropShip ? dropShipVisual(state.dropShip, state.world.extraction.x) : null;
    if (boarding && boarding.boardingProgress > .93) continue;
    const player = companionPlayerState(state.player, member);
    // Keep a visual owner across frames: rebuilding the facade each render
    // would reset the facial mixer's gaze and exertion interpolation every time.
    const renderState = views.get(member.id) ?? { ...state };
    Object.assign(renderState, { ...state, player, projectiles: [], huntRites: { ...state.huntRites, operation: null },
      fieldGadgetsV1: undefined,
      trophyExtracting: false, trophyExtraction: 0, trophyVictory: null, trophyCarried: false });
    views.set(member.id, renderState);
    const definition = expeditionMember(member.id)!;
    const centerX = member.x + member.width / 2;
    context.save();
    if (member.status === 'downed' || member.status === 'left-behind' && member.health === 0) {
      context.translate(centerX, member.y + member.height - 8);
      context.rotate(-Math.PI / 2);
      context.translate(-centerX, -member.y - member.height);
    }
    drawHunterLayered(context, renderState, visual.loadout, visual.appearance, visual.assets, member.status === 'left-behind' ? .6 : 1,
      false, undefined, { alive: true }); // A downed companion is still alive and can receive aid.
    context.restore();
    context.save();
    context.fillStyle = '#07100fd9'; context.fillRect(centerX - 38, member.y - 25, 76, 5);
    context.fillStyle = member.status === 'downed' ? '#ff7e6a' : definition.color;
    context.fillRect(centerX - 38, member.y - 25, 76 * member.health / member.maxHealth, 5);
    context.font = '700 11px system-ui, sans-serif'; context.textAlign = 'center';
    context.fillText(definition.name, centerX, member.y - 32);
    if (member.attackFlash > 0) {
      context.strokeStyle = definition.color; context.lineWidth = 3; context.beginPath();
      context.arc(centerX + member.facing * 38, member.y + 52, 46,
        member.facing > 0 ? -.8 : Math.PI - .8, member.facing > 0 ? .8 : Math.PI + .8);
      context.stroke();
    }
    context.restore();
  }
}

/** Complete modular replacement, keeping the real equipped weapons and their existing combat transforms. */
function drawUserHunterInHunt(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  appearance: HunterAppearance,
  assets: AssetBank,
  frame: HunterRigFrame,
  alpha: number,
  reducedMotion: boolean,
): boolean {
  const replacesBackpack = feralBackpackSelectedV253(appearance);
  const producedCaster = loadout.weaponIds.includes("plasma-caster") ? producedArsenalVisualFor(appearance, "plasma-caster") : null;
  const renderedCasterEntry = producedCaster ? selectedProducedArsenal(appearance, "plasma-caster") : null;
  const blades = loadout.weaponIds.includes("wristblades") ? producedArsenalVisualsFor(appearance, "wristblades") : [];
  const medicomp = sampleMedicompV270(state.player.medicompTreatment, { reducedMotion });
  const fieldWork = currentHuntFieldWorkV112(state, state.player, reducedMotion);
  const suspension = currentHuntSuspensionV271(state, state.player);
  const handsBusy = medicomp || fieldWork || suspension;
  const layers = userHunterVariantLayers(appearance, frame, state.player.maskOn, renderedCasterEntry ? [renderedCasterEntry.id] : [])
    .filter(layer => !blades.some(visual => modularWeaponKit(visual.id)?.includesHousing
      && layer.part.slot === (producedArsenalWristbladeBone(visual) === "armFrontLower" ? "gauntlet-front" : "gauntlet-back")))
    .filter(layer => !replacesBackpack || layer.part.slot !== "backpack")
    .filter(layer => !handsBusy || layer.part.slot !== "shield" && layer.part.slot !== "held-trophy");
  if (!layers.length || layers.some(layer => !assets.hunterUserVariants[layer.part.id])) return false;
  frame = retargetUserHunterRigFrame(appearance, frame);
  const drawLayer = (layer: typeof layers[number]) => {
    const image = assets.hunterUserVariants[layer.part.id]!;
    markVisionImageImmutable(image);
    withHunterVisionPartV269(context, userHunterSlotVisionV269(layer.part.slot), () =>
      drawPaintedUserHunterLayerV251(context, image, layer, appearance));
  };
  const events: { z: number; draw: () => void }[] = layers.map(layer => ({ z: layer.part.z,
    draw: () => drawLayer(layer) }));
  const add = (z: number, draw: () => void) => events.push({ z, draw });
  const backpack = feralBackpackV253(appearance, frame);
  if (backpack) add(backpack.z,
    () => { withHunterVisionPartV269(context, userHunterSlotVisionV269("backpack"), () =>
      drawFeralBackpackLayerV253(context, backpack, assets.hunterProducedArsenal[backpack.visual.id])); });
  const player = state.player;
  const scabbard = goldenAngelScabbardV252(appearance, loadout.weaponIds, frame,
    { activeWeaponId: loadout.weaponIds[player.activeWeaponSlot], handsOccupied: !!handsBusy });
  for (const layer of scabbard?.layers ?? []) add(layer.z,
    () => { drawGoldenAngelScabbardLayerV252(context, layer, assets.hunterProducedArsenal[layer.visual.id]); });
  if (!handsBusy && !(loadout.weaponIds[player.activeWeaponSlot] === "sword" && scabbard?.suppressHandWeapon))
    add(49, () => drawHunterHandWeapon(context, state, loadout, assets, frame, appearance));
  add(53, () => drawHunterBeltLoadout(context, assets, frame, loadout, appearance));
  add(48, () => drawHunterWristCannon(context, state, loadout, assets, frame, appearance));
  add(48, () => drawHunterWeaponMechanisms(context, state, loadout, assets, frame, appearance));
  if (loadout.weaponIds.includes("wristblades")) {
    const extension = clamp(player.bladeExtension, 0, 1);
    const fit = hunterWristbladeRegistrationMatrix("classic");
    if (blades.length) for (const visual of blades) {
      const bone = producedArsenalWristbladeBone(visual);
      add(bone === "armFrontLower" ? 48 : 31, () => {
        const complete = modularWeaponKit(visual.id)?.includesHousing;
        drawProducedArsenalLayer(context, assets, visual, frame, bone, { alpha: complete ? 1 : extension, appearance,
          modularPose: { deployment: extension },
          registration: producedArsenalWristbladeRegistration(visual, "classic", extension) });
      });
    }
    add(31, () => {
      if (!blades.length) drawRegisteredLayer(context, assets.hunterWristblades.blades, frame, "armBackLower", {
        alpha: extension, registration: fit, translateX: -46 * (1 - extension), pieceTint: { appearance, piece: "wristblades" },
      });
      const backBlades = blades.filter(visual => producedArsenalWristbladeBone(visual) === "armBackLower");
      if ((!blades.length || backBlades.length > 0) && !backBlades.some(visual => modularWeaponKit(visual.id)?.includesHousing)
        && !layers.some(layer => layer.part.slot === "gauntlet-back")) {
        drawRegisteredLayer(context, assets.hunterWristblades.housing, frame, "armBackLower", {
          registration: fit, pieceTint: { appearance, piece: "wristblades" },
        });
      }
    });
    const frontBlades = blades.filter(visual => producedArsenalWristbladeBone(visual) === "armFrontLower");
    if (frontBlades.length && !frontBlades.some(visual => modularWeaponKit(visual.id)?.includesHousing)
      && !layers.some(layer => layer.part.slot === "gauntlet-front")) add(48, () => {
      drawRegisteredLayer(context, assets.hunterWristblades.housing, frame, "armFrontLower", {
        registration: producedArsenalWristbladeRegistration(frontBlades[0], "classic"), pieceTint: { appearance, piece: "wristblades" },
      });
    });
  }
  if (loadout.weaponIds.includes("plasma-caster")) {
    const caster = producedCaster;
    if (!loadout.weaponIds.includes("articulated-arm") && !producedArsenalCasterIncludesMount(caster)) {
      for (const [imageKey, bone, z] of [["mount", "casterShoulderMount", 56], ["upperArm", "casterUpperArm", 57],
        ["lowerArm", "casterLowerArm", 58], ["yoke", "casterYoke", 59]] as const) {
        add(z, () => { drawRegisteredLayer(context, assets.hunterPlasma[imageKey], frame, bone, { pieceTint: { appearance, piece: "caster" } }); });
      }
    }
    if (caster) add(producedArsenalCasterDrawsBehindBody(caster) ? 24 : 60,
      () => { drawProducedArsenalLayer(context, assets, caster, frame, "casterCannon", { appearance }); });
    else for (const [imageKey, bone, z] of [["cannon", "casterCannon", 60], ["barrel", "casterBarrel", 61],
      ["muzzle", "casterMuzzle", 62]] as const) {
      add(z, () => { drawRegisteredLayer(context, assets.hunterPlasma[imageKey], frame, bone, { pieceTint: { appearance, piece: "caster" } }); });
    }
  }
  if (!handsBusy && state.trophyCarried && state.trophyClaim) add(74, () => drawClaimedTrophyLayers(context, assets, frame, state.trophyClaim!, state));
  if (fieldWork) add(90, () => drawHuntFieldWorkV272(context, fieldWork, frame, { reducedMotion }));
  if (medicomp) add(91, () => drawMedicompV270(context, medicomp, frame, { blood: !state.reducedGore, reducedMotion }));
  context.save();
  context.globalAlpha = alpha;
  for (const event of events.sort((a, b) => a.z - b.z)) event.draw();
  if (medicomp && medicomp.settle > 0) {
    const backHand = layers.find(layer => layer.part.slot === "hand-back");
    if (backHand) drawLayer(backHand);
    if (medicomp.toolVisibility > 0) {
      const frontHand = layers.find(layer => layer.part.slot === "hand-front");
      if (frontHand) drawLayer(frontHand);
    }
  }
  if (fieldWork) {
    const heldSkull = drawHarvestedSkullInHandV270(context, state, assets, frame, fieldWork);
    if (heldSkull || fieldWork.bladeVisibility > 0) {
      const hand = layers.find(layer => layer.part.slot === "hand-front");
      if (hand) drawLayer(hand);
    }
  }
  if (suspension) {
    withVisionSignature(context, { material: "metal", heat: .08, electrical: 0, predtech: 0 }, () =>
      drawHuntSuspensionV271(context, suspension, frame));
    for (const slot of ["hand-back", "hand-front"] as const) {
      const hand = layers.find(layer => layer.part.slot === slot);
      if (hand) drawLayer(hand);
    }
  }
  context.restore();
  return true;
}

function hunterMaskCoversFace(appearance: HunterAppearance): boolean {
  return Boolean(appearance.biomaskId &&
    hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId, appearance.biomaskId) !==
    hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId));
}

const hunterDeathVisionAtV269 = new WeakMap<object, number>();

function drawHunterLayered(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  appearance: HunterAppearance,
  assets: AssetBank,
  alpha: number,
  reducedMotion = false,
  heavyWearV146?: CustomizationV146["heavyWear"],
  visionSignals?: HunterVisionSignalsV269,
  performanceOwner: object = state,
): void {
  const activeWeaponId = loadout.weaponIds[state.player.activeWeaponSlot];
  bindHunterMask(performanceOwner, {maskId: appearance.biomaskId, worn: state.player.maskOn && state.phase !== "dead" && state.phase !== "finished",
    now: state.elapsed, opticsNow: getHuntFacePerformance(performanceOwner).maskOpticsNow});
  if (state.paused || state.phase === "dead" || state.phase === "finished") clearHunterMask(performanceOwner);
  if (!externalHunterFrames.has(state)) setHuntFaceIntent(performanceOwner, hunterFaceIntentForPlayer(state.player));
  withHunterVisionSignalsV269(context, {
    alive: state.phase !== "dead",
    deadFor: state.phase === "dead" ? Math.max(0, state.elapsed - (hunterDeathVisionAtV269.get(performanceOwner) ?? state.elapsed)) : 0,
    mud: 1 - state.mud.thermalVisibility, activeWeaponId,
    charge: weaponModelChargeRatio(activeWeaponId, state.player.weaponChargeSeconds,
      selectedProducedArsenal(appearance, activeWeaponId)?.id),
    energyLocked: state.energyWeaponsLocked, ...visionSignals,
  }, () => drawHunterLayeredParts(context, state, loadout, appearance, assets, alpha, reducedMotion, heavyWearV146, performanceOwner));
}

function hunterFaceIntentForPlayer(player: PlayerState): YautjaFaceIntentV269 {
  return {
    gaze: player.aiming ? { x: Math.cos(player.aimAngle) * player.facing, y: Math.sin(player.aimAngle), weight: .7 } : null,
    exertion: Math.min(1, Math.max(Math.abs(player.velocityX) / 300 * .35,
      !player.grounded ? Math.abs(player.velocityY) / 700 * .5 : 0,
      player.melee.phase === "active" ? .6 : 0)),
  };
}

function drawHunterLayeredParts(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  appearance: HunterAppearance,
  assets: AssetBank,
  alpha: number,
  reducedMotion = false,
  heavyWearV146?: CustomizationV146["heavyWear"],
  performanceOwner: object = state,
): void {
  const player = state.player;
  const hasPlasmaCaster = loadout.weaponIds.includes("plasma-caster");
  const hasWristblades = loadout.weaponIds.includes("wristblades");
  const producedCaster = producedArsenalVisualFor(appearance, "plasma-caster");
  const producedBlades = hasWristblades ? producedArsenalVisualsFor(appearance, "wristblades") : [];
  const frontBlades = producedBlades.filter(visual => producedArsenalWristbladeBone(visual) === "armFrontLower");
  const backBlades = producedBlades.filter(visual => producedArsenalWristbladeBone(visual) === "armBackLower");
  const frontBladeHousing = frontBlades.some(visual => modularWeaponKit(visual.id)?.includesHousing);
  const casterIncludesMount = producedArsenalCasterIncludesMount(producedCaster) || loadout.weaponIds.includes("articulated-arm");
  const casterBehindBody = producedArsenalCasterDrawsBehindBody(producedCaster);
  const handWeaponId = selectedHandWeapon(
    loadout,
    player.activeWeaponSlot,
  );
  const frame = solvePlayerRigFrame(
    state,
    player,
    handWeaponId && (hunterWeaponUsesHandAim(handWeaponId) ||
      resolveWeaponModelGameplay(handWeaponId, selectedProducedArsenal(appearance, handWeaponId)?.id).rangedPrimary) && player.aiming
      ? player.aimAngle
      : undefined,
    hunterModelUsesWristAimV275(loadout.weaponIds[player.activeWeaponSlot], appearance) ? wristCannonAimAngle(state) : undefined,
    appearance,
    reducedMotion,
  );
  if (drawUserHunterInHunt(context, state, loadout, appearance, assets, frame, alpha, reducedMotion)) return;
  const backpack = feralBackpackV253(appearance, frame);
  const fieldWork = currentHuntFieldWorkV112(state, player, reducedMotion);
  const medicomp = sampleMedicompV270(player.medicompTreatment, { reducedMotion });
  const suspension = currentHuntSuspensionV271(state, player);
  const scabbard = goldenAngelScabbardV252(appearance, loadout.weaponIds, frame,
    { activeWeaponId: loadout.weaponIds[player.activeWeaponSlot], handsOccupied: !!(fieldWork || medicomp || suspension) });
  const atomicBodyReady = HUNTER_BODY_PART_IDS.every(
    (partId) => assets.hunterBodyParts[partId],
  );
  const missionWear = missionWearV146(state.damageTaken, player.maxHealth);
  const armorTint = [armorFilter(appearance), wearFilterV146(missionWear)]
    .filter(part => part && part !== "none").join(" ") || "none";
  const platePlacement = (id: string, side: "front" | "back" = "front") =>
    hunterNativeArmorAsset(appearance.bodyMorphId, id, side).placement;
  const wearFor = (piece: HunterPieceIdV146): ArmorWearV172 | undefined => {
    if (!heavyWearV146) return undefined;
    const heavy = (heavyWearV146[piece] ?? 0) + (state.heavyWearHitsV146?.filter(hit => hit === piece).length ?? 0);
    return missionWear || heavy ? { light: missionWear * 3, heavy } : undefined;
  };

  context.save();
  context.globalAlpha = alpha;

  if (backpack) withHunterVisionPartV269(context, userHunterSlotVisionV269("backpack"), () =>
    drawFeralBackpackLayerV253(context, backpack, assets.hunterProducedArsenal[backpack.visual.id]));
  for (const layer of scabbard?.layers ?? [])
    drawGoldenAngelScabbardLayerV252(context, layer, assets.hunterProducedArsenal[layer.visual.id]);

  // Calques arrière : dreadlocks et bras articulé du plasmacaster.
  if (assets.hunterDreads) {
    solveHunterDreadsV63(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId, player.dreadAngles).forEach((strand) => {
      drawRegisteredLayer(
        context,
        assets.hunterDreads,
        frame,
        "head",
        {
          filter: dreadFilter(appearance.dreadTintId),
          chromatics: { appearance, channel: "dreads", piece: "dreads" },
          pivot: HUNTER_DREAD_ROOT,
          rotation: strand.angle,
          scaleX: strand.scale,
          scaleY: strand.scale,
          translateX: strand.x,
          translateY: strand.y,
        },
      );
    });
  }
  if (hasPlasmaCaster && producedCaster && casterBehindBody) {
    drawProducedArsenalLayer(context, assets, producedCaster, frame, "casterCannon", { appearance });
  }
  if (hasPlasmaCaster && !casterIncludesMount) {
    drawRegisteredLayer(
      context,
      assets.hunterPlasma.mount,
      frame,
      "casterShoulderMount",
      { pieceTint: { appearance, piece: "caster" } },
    );
    drawRegisteredLayer(
      context,
      assets.hunterPlasma.upperArm,
      frame,
      "casterUpperArm",
      { pieceTint: { appearance, piece: "caster" } },
    );
    drawRegisteredLayer(
      context,
      assets.hunterPlasma.lowerArm,
      frame,
      "casterLowerArm",
      { pieceTint: { appearance, piece: "caster" } },
    );
  }

  // Le trophée porté à la ceinture reste derrière l'anatomie. Un trophée
  // réellement arraché sera redessiné au premier plan dans la main.
  if (
    !state.trophyCarried &&
    appearance.trophyAdornmentId === "skull-spine"
  ) {
    drawHunterTrophyLayers(context, assets, frame, 0.82, false, undefined, appearance);
  }

  if (atomicBodyReady) {
    for (const partId of HUNTER_BACK_PARTS) {
      drawAtomicBodyPart(context, assets, frame, appearance, partId);
    }
    // V145 far-side greave on the back shin (behind and around it), and the
    // wristblades on the BACK forearm: both stay behind the body core.
    if (loadout.armorId !== "scout") {
      for (const part of ["thigh-lower", "shin"] as const) {
        const greave: RegisteredLayerOptions = {
          filter: armorTint === "none" ? "brightness(.72)" : `${armorTint} brightness(.72)`, chromatics: { appearance, channel: "armor", piece: hunterFarGreaveColorPieceV178(appearance) },
          wear: wearFor("shin"),
          placement: platePlacement(part, "back"),
        };
        drawRegisteredLayer(context, part === "shin" ? assets.hunterArmor.shinBack : assets.hunterArmor.thighLowerBack, frame, "legBackLower", greave);
        drawWrappedLayerV145(context, part === "shin" ? assets.hunterArmor.shinBack : assets.hunterArmor.thighLowerBack,
          assets.hunterBodyParts["shin-back"], frame, "legBackLower", greave);
      }
    }
    if (hasWristblades) {
      const extension = clamp(player.bladeExtension, 0, 1);
      const bladeFit = hunterWristbladeRegistrationMatrix(appearance.bodyMorphId);
      if (producedBlades.length) {
        for (const visual of backBlades) {
          const complete = modularWeaponKit(visual.id)?.includesHousing;
          drawProducedArsenalLayer(context, assets, visual, frame, "armBackLower", {
            alpha: complete ? 1 : extension, registration: producedArsenalWristbladeRegistration(visual, appearance.bodyMorphId, extension),
            modularPose: { deployment: extension }, appearance,
          });
        }
      } else {
        drawRegisteredLayer(context, assets.hunterWristblades.blades, frame, "armBackLower", {
          alpha: extension,
          registration: bladeFit,
          translateX: -46 * (1 - extension),
          pieceTint: { appearance, piece: "wristblades" },
        });
      }
      if ((!producedBlades.length || backBlades.length > 0) && !backBlades.some(visual => modularWeaponKit(visual.id)?.includesHousing)) {
        drawRegisteredLayer(context, assets.hunterWristblades.housing, frame, "armBackLower",
          { registration: bladeFit, pieceTint: { appearance, piece: "wristblades" } });
      }
    }
    for (const partId of HUNTER_CORE_PARTS) {
      drawAtomicBodyPart(context, assets, frame, appearance, partId);
    }
  } else if (
    !(drawRegisteredLayer(
      context,
      assets.hunterBodyFull,
      frame,
      "root",
      { filter: bodyFilter(appearance), chromatics: { appearance, channel: "skin", piece: "skin" }, decalZone:"body" },
    ) && (drawSkinPatternV146(context, assets.hunterBodyFull, frame, "root", appearance), true))
  ) {
    drawFallbackCharacter(
      context,
      player.x,
      player.y,
      player.width,
      player.height,
      "#8fd3ac",
      player.facing,
    );
  }

  // Armure centrale attachée au bassin et au torse.
  drawRegisteredLayer(
    context,
    assets.hunterArmor.belt,
    frame,
    "pelvis",
    { filter: armorTint, chromatics: { appearance, channel: "armor", piece: "belt" }, wear: wearFor("belt"),
      placement: platePlacement("belt") },
  );
  drawRegisteredLayer(
    context,
    assets.hunterArmor.chest,
    frame,
    "torso",
    { filter: armorTint, chromatics: { appearance, channel: "armor", piece: "chest" }, decalZone:"armor", wear: wearFor("chest"),
      placement: platePlacement(hunterArmorPlate(appearance, "chest")) },
  );
  drawHunterBeltLoadout(context, assets, frame, loadout, appearance);

  // V145 wrap, first pass: plates behind their limb (and behind the head for
  // the shoulder). The masked second pass is drawn after the front limbs.
  const shoulderPlate: RegisteredLayerOptions = {
    filter: armorTint, chromatics: { appearance, channel: "armor", piece: "shoulder" }, wear: wearFor("shoulder"),
    // The dedicated cut already contains its body's fit and source clipping.
    placement: platePlacement(hunterArmorPlate(appearance, "shoulder")),
  };
  const frontLegPlates = loadout.armorId === "scout" ? [] : [
    { image: assets.hunterArmor.thigh, bone: "legFrontUpper" as const, limb: "thigh-front" as const, options: { filter: armorTint, chromatics: { appearance, channel: "armor" as const, piece: "thigh" as const }, wear: wearFor("thigh"),
      placement: platePlacement("thigh") } },
    { image: assets.hunterArmor.thighLower, bone: "legFrontLower" as const, limb: "shin-front" as const, options: { filter: armorTint, chromatics: { appearance, channel: "armor" as const, piece: "shin" as const }, wear: wearFor("shin"),
      placement: platePlacement("thigh-lower") } },
    { image: assets.hunterArmor.shin, bone: "legFrontLower" as const, limb: "shin-front" as const, options: { filter: armorTint, chromatics: { appearance, channel: "armor" as const, piece: "shin" as const }, wear: wearFor("shin"),
      placement: platePlacement("shin") } },
  ];
  drawRegisteredLayer(context, assets.hunterArmor.shoulder, frame, "armFrontUpper", shoulderPlate);
  for (const plate of frontLegPlates) drawRegisteredLayer(context, plate.image, frame, plate.bone, plate.options);

  if (atomicBodyReady) {
    drawAtomicBodyPart(context, assets, frame, appearance, "head",
      player.maskOn && assets.hunterMask ? assets.hunterCoveredHead : null,
      !player.maskOn || !hunterMaskCoversFace(appearance) ? sampleHuntFace(performanceOwner, { morph: appearance.bodyMorphId,
        now: state.elapsed, reduceMotion: reducedMotion, paused: state.paused, alive: state.phase !== "dead" }) : undefined);
    for (const partId of HUNTER_FRONT_PARTS) {
      drawAtomicBodyPart(context, assets, frame, appearance, partId);
    }
  }

  // L'arme secondaire suit la main avant. La main est redessinée ensuite
  // pour que la poignée reste réellement prise dans les doigts.
  if (!fieldWork && !medicomp && !suspension && !(loadout.weaponIds[player.activeWeaponSlot] === "sword" && scabbard?.suppressHandWeapon))
    drawHunterHandWeapon(context, state, loadout, assets, frame, appearance);
  if (atomicBodyReady) {
    drawAtomicBodyPart(context, assets, frame, appearance, "hand-front");
  }

  // Modules d'armure qui suivent réellement leur membre. V145 wrap, second
  // pass: each plate again, masked to its limb, over that limb.
  drawWrappedLayerV145(context, assets.hunterArmor.shoulder, assets.hunterBodyParts["upper-arm-front"], frame, "armFrontUpper", shoulderPlate);
  // V145 side dreadlocks fall in front of the near shoulder (rear strands stay behind).
  if (assets.hunterDreads) {
    solveHunterSideDreadsV145(frame, appearance.bodyMorphId, appearance.dreadStyleId, appearance.headStyleId, player.dreadAngles).forEach((strand) => {
      drawRegisteredLayer(context, assets.hunterDreads, frame, "head", {
        filter: dreadFilter(appearance.dreadTintId),
        chromatics: { appearance, channel: "dreads", piece: "dreads" },
        pivot: HUNTER_DREAD_ROOT,
        rotation: strand.angle,
        scaleX: strand.scale,
        scaleY: strand.scale,
        translateX: strand.x,
        translateY: strand.y,
      });
    });
  }
  if (loadout.armorId !== "scout") {
    // The front forearm carries the bracer under the wrist computer.
    drawRegisteredLayer(
      context,
      assets.hunterArmor.bracer,
      frame,
      "armFrontLower",
      { filter: armorTint, chromatics: { appearance, channel: "armor", piece: "bracer" }, wear: wearFor("bracer"),
        placement: platePlacement("bracer") },
    );
    for (const plate of frontLegPlates) {
      drawWrappedLayerV145(context, plate.image, assets.hunterBodyParts[plate.limb], frame, plate.bone, plate.options);
    }
    drawRegisteredLayer(
      context,
      assets.hunterArmor.knee,
      frame,
      "legFrontLower",
      { filter: armorTint, chromatics: { appearance, channel: "armor", piece: "knee" }, wear: wearFor("knee"),
        placement: platePlacement("knee") },
    );
  }

  // Gantelet (V145) : l'ordinateur passe sur l'avant-bras AVANT, les lames
  // sur l'avant-bras arrière ; le lid pivote toujours sur sa charnière source.
  const gauntletPlacement = (image: HTMLImageElement | null): RegisteredLayerOptions => {
    const native = image ? hunterNativeAccessoryForCutSource(image.src) : null;
    const registered = !!image && (isGauntletRigSpriteV139(image.src) || native?.key.startsWith("gauntlet-factory-") === true);
    return {
      visionPart: "gauntlet",
      registration: gauntletFrontArmMatrixV145(appearance.bodyMorphId, registered),
      pieceTint: registered ? undefined : { appearance, piece: "gauntlet" },
    };
  };
  if (!loadout.weaponIds.includes("wrist-gauntlet") && !loadout.weaponIds.includes("wrist-shield") && !frontBladeHousing) {
  drawRegisteredLayer(
    context,
    assets.hunterGauntlet.base,
    frame,
    "armFrontLower",
    gauntletPlacement(assets.hunterGauntlet.base),
  );
  drawRegisteredLayer(
    context,
    assets.hunterGauntlet.lid,
    frame,
    "armFrontLower",
    {
      ...gauntletPlacement(assets.hunterGauntlet.lid),
      pivot: HUNTER_GAUNTLET_HINGE,
      rotation: -1.12 * clamp(player.gauntletOpen, 0, 1),
    },
  );
  }
  drawHunterWristCannon(context, state, loadout, assets, frame, appearance);
  drawHunterWeaponMechanisms(context, state, loadout, assets, frame, appearance);
  for (const visual of frontBlades) {
    const extension = clamp(player.bladeExtension, 0, 1);
    const complete = modularWeaponKit(visual.id)?.includesHousing;
    drawProducedArsenalLayer(context, assets, visual, frame, "armFrontLower", {
      alpha: complete ? 1 : extension, appearance,
      registration: producedArsenalWristbladeRegistration(visual, appearance.bodyMorphId, extension),
      modularPose: { deployment: extension },
    });
  }
  if (frontBlades.length && !frontBladeHousing) drawRegisteredLayer(context, assets.hunterWristblades.housing, frame, "armFrontLower", {
    registration: producedArsenalWristbladeRegistration(frontBlades[0], appearance.bodyMorphId), pieceTint: { appearance, piece: "wristblades" },
  });

  // Toute la tête du caster suit la chaîne yoke > cannon > barrel > muzzle.
  if (hasPlasmaCaster) {
    if (!casterIncludesMount) drawRegisteredLayer(
      context,
      assets.hunterPlasma.yoke,
      frame,
      "casterYoke",
      { pieceTint: { appearance, piece: "caster" } },
    );
    if (producedCaster) {
      if (!casterBehindBody) drawProducedArsenalLayer(context, assets, producedCaster, frame, "casterCannon", { appearance });
    } else {
      drawRegisteredLayer(
        context,
        assets.hunterPlasma.cannon,
        frame,
        "casterCannon",
        { pieceTint: { appearance, piece: "caster" } },
      );
      drawRegisteredLayer(
        context,
        assets.hunterPlasma.barrel,
        frame,
        "casterBarrel",
        { pieceTint: { appearance, piece: "caster" } },
      );
      drawRegisteredLayer(
        context,
        assets.hunterPlasma.muzzle,
        frame,
        "casterMuzzle",
        { pieceTint: { appearance, piece: "caster" } },
      );
    }
  }

  // Le biomask recouvre la tête du caster comme dans l'aperçu DOM
  // (mask z=70, caster z<=63).
  if (player.maskOn && appearance.biomaskId) {
    drawRegisteredLayer(
      context,
      assets.hunterMask,
      frame,
      "head",
      {
        placement: hunterMaskRigPlacement(appearance.biomaskId, appearance.bodyMorphId, appearance.headStyleId),
        chromatics: {
          appearance: { ...appearance,
            chromaticsV113: maskChromaticsForAppearanceV131(appearance) },
          channel: "biomask",
          piece: "biomask",
        },
        decalZone:"biomask", wear: wearFor("biomask"),
      },
    );
  }
  // V146 earned marks: skin marks always, biomask marks only on the worn mask.
  if (!atomicBodyReady || appearance.headStyleId === "legacy-clan" || player.maskOn && hunterMaskCoversFace(appearance)) drawMarksV146(context, frame, appearance, "skin", hunterMaskRigPlacement(appearance.biomaskId ?? "jungle", appearance.bodyMorphId, appearance.headStyleId));
  if (player.maskOn && appearance.biomaskId) {
    drawMarksV146(context, frame, appearance, "biomask", hunterMaskRigPlacement(appearance.biomaskId, appearance.bodyMorphId, appearance.headStyleId));
    if (assets.hunterMask && yautjaMaskHasLensesV267(appearance.biomaskId)) {
      drawHuntMaskLenses(context, state, appearance, frame, reducedMotion, 1, performanceOwner);
    }
  }

  if (!medicomp && !fieldWork && !suspension && state.trophyCarried && state.trophyClaim) {
    drawClaimedTrophyLayers(context, assets, frame, state.trophyClaim, state);
  }
  // The lifted anatomy belongs in front of the knee/armor, with the gripping
  // fingers above it. Drawing it with the ground corpse hid the middle of the lift.
  if (fieldWork && drawHarvestedSkullInHandV270(context, state, assets, frame, fieldWork) && atomicBodyReady) {
    drawAtomicBodyPart(context, assets, frame, appearance, "hand-front");
  }
  if (suspension) {
    withVisionSignature(context, { material: "metal", heat: .08, electrical: 0, predtech: 0 }, () =>
      drawHuntSuspensionV271(context, suspension, frame));
    if (atomicBodyReady) for (const part of ["hand-back", "hand-front"] as const) drawAtomicBodyPart(context, assets, frame, appearance, part);
  }
  if (fieldWork) {
    drawHuntFieldWorkV272(context, fieldWork, frame, { reducedMotion });
    if (atomicBodyReady && fieldWork.bladeVisibility > 0) {
      drawAtomicBodyPart(context, assets, frame, appearance, "hand-front");
    }
  }
  if (medicomp) {
    drawMedicompV270(context, medicomp, frame, { blood: !state.reducedGore, reducedMotion });
    if (atomicBodyReady && medicomp.settle > 0) {
      // The kit rests in the rear palm, and the clamp handle sits under the
      // front fingers. Redraw only the hands, using their selected skin/vision.
      drawAtomicBodyPart(context, assets, frame, appearance, "hand-back");
      if (medicomp.toolVisibility > 0) drawAtomicBodyPart(context, assets, frame, appearance, "hand-front");
    }
  }
  context.restore();
}

function drawHuntMaskLenses(context: CanvasRenderingContext2D, state: GameState, appearance: HunterAppearance,
  frame: HunterRigFrame, reducedMotion: boolean, multiplier = 1, performanceOwner: object = state): number {
  if (!state.player.maskOn || !appearance.biomaskId || !yautjaMaskHasLensesV267(appearance.biomaskId)) return 0;
  const preferences = normalizeYautjaEffectsPreferences(appearance.effectsV267);
  const flash = sampleHunterMask(performanceOwner, { now: state.elapsed, aiming: state.player.aiming,
    scanning: state.scanPulse > 0, reducedFlashes: reducedMotion,
    automatic: preferences.automaticEyeFlash, intensity: preferences.eyeFlashIntensity });
  if (flash <= 0) return 0;
  context.save(); applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "head"));
  withVisionSignature(context, { material: "technology", heat: .8, electrical: 1, predtech: 1 }, () =>
    drawHunterMaskEyes(context, { maskId: appearance.biomaskId!,
      placement: hunterMaskRigPlacement(appearance.biomaskId!, appearance.bodyMorphId, appearance.headStyleId),
      intensity: flash * multiplier, color: appearance.lightsV146?.lenses ?? "#ffe0a2", reduceFlashes: reducedMotion,
      registeredSource: hunterMaskRigPath(appearance.biomaskId!) }));
  context.restore();
  return flash * multiplier;
}

/** V146: procedural marks in head-bone source space (same paths as the DOM preview). */
function drawMarksV146(
  context: CanvasRenderingContext2D,
  frame: HunterRigFrame,
  appearance: HunterAppearance,
  layer: "biomask" | "skin",
  anchor: { x: number; y: number; width: number; height: number },
): void {
  withHunterVisionPartV269(context, layer, () => drawHunterMarksV146(context, frame, appearance, layer, anchor));
}

function drawHunterMarksV146(
  context: CanvasRenderingContext2D,
  frame: HunterRigFrame,
  appearance: HunterAppearance,
  layer: "biomask" | "skin",
  anchor: { x: number; y: number; width: number; height: number },
): void {
  const marks = Object.entries(appearance.marksV146 ?? {}) as [HunterMarkIdV146, { color: string | null }][];
  const shown = marks.filter(([id]) => markLayerV146(id) === layer);
  if (!shown.length || typeof Path2D === "undefined") return;
  context.save();
  applyAffine(context, relativeBoneMatrix(frame, HUNTER_BIND_FRAME, "head"));
  context.lineCap = "round";
  context.lineJoin = "round";
  context.globalAlpha *= 0.9;
  for (const [id, value] of shown) {
    const color = markColorV146(id, value.color);
    for (const stroke of markStrokesV146(id, anchor)) {
      const path = new Path2D(stroke.d);
      if (stroke.fill) { context.fillStyle = color; context.fill(path); }
      else { context.strokeStyle = color; context.lineWidth = stroke.width; context.stroke(path); }
    }
  }
  context.restore();
}

function drawAimAssist(
  context: CanvasRenderingContext2D,
  state: GameState,
  loadout: Loadout,
  appearance: HunterAppearance,
): void {
  const player = state.player;
  if (!player.aiming) return;
  const target = player.aimPoint;
  const activeWeaponId = equippedWeapon(loadout, player.activeWeaponSlot).id;
  const plasma = activeWeaponId === "plasma-caster";
  const activeLock = plasma && !state.energyWeaponsLocked ? state.plasmaLock : null;
  const color = hunterLaserHex(appearance);
  context.save();
  if (!normalizeUserHunterVariant(appearance.userVariant) && player.maskOn && appearance.biomaskId && (!plasma || !state.energyWeaponsLocked)) {
    const frame = solvePlayerRigFrame(state, player,
      hunterWeaponUsesHandAim(activeWeaponId) || resolveWeaponModelGameplay(activeWeaponId,
        selectedProducedArsenal(appearance, activeWeaponId)?.id).rangedPrimary ? player.aimAngle : undefined,
      hunterModelUsesWristAimV275(activeWeaponId, appearance) ? wristCannonAimAngle(state) : undefined);
    const rays = hunterLaserRays(hunterLaserEmitter(frame, appearance.biomaskId, appearance.bodyMorphId, appearance.headStyleId), target);
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 1.25;
    context.globalAlpha = 0.65;
    for (const { origin, point } of rays) {
      context.beginPath();
      context.moveTo(origin.x, origin.y);
      context.lineTo(point.x, point.y);
      context.stroke();
    }
    context.globalAlpha = 0.95;
    for (const { point } of rays) {
      context.beginPath();
      context.arc(point.x, point.y, 2.1, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.globalAlpha = 0.95;
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(target.x, target.y, 18, 0, Math.PI * 2);
  context.moveTo(target.x - 29, target.y);
  context.lineTo(target.x - 9, target.y);
  context.moveTo(target.x + 9, target.y);
  context.lineTo(target.x + 29, target.y);
  context.moveTo(target.x, target.y - 29);
  context.lineTo(target.x, target.y - 9);
  context.moveTo(target.x, target.y + 9);
  context.lineTo(target.x, target.y + 29);
  context.stroke();
  if (activeLock) {
    const { x, y } = activeLock.point;
    const size = 44 - activeLock.progress * 9;
    context.strokeStyle = activeLock.progress === 1 ? "#e7ffe7" : "#ffd689";
    context.lineWidth = 2.4;
    if (activeLock.progress < 1) context.setLineDash([6, 5]);
    context.beginPath();
    context.moveTo(x, y - size);
    context.lineTo(x + size * 0.88, y + size * 0.52);
    context.lineTo(x - size * 0.88, y + size * 0.52);
    context.closePath();
    context.stroke();
    context.setLineDash([]);
    context.strokeStyle = color;
  }
  const chargeRatio = weaponModelChargeRatio(
    activeWeaponId,
    plasma && state.energyWeaponsLocked ? 0 : player.weaponChargeSeconds,
    selectedProducedArsenal(appearance, activeWeaponId)?.id,
  );
  if (chargeRatio > 0) {
    context.globalAlpha = 0.98;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(
      target.x,
      target.y,
      24,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * chargeRatio,
    );
    context.stroke();
  }
  context.restore();
}

function drawJunglePlatform(
  context: CanvasRenderingContext2D,
  platform: Platform,
  image: HTMLImageElement | null,
  surfaceRatio: number,
): void {
  if (!image) return;
  const drawWidth = platform.width + 24;
  const visualHeight =
    drawWidth * (image.naturalHeight / image.naturalWidth);
  context.drawImage(
    image,
    platform.x - 12,
    platform.y - visualHeight * surfaceRatio,
    drawWidth,
    visualHeight,
  );
}

function surfaceColor(material: TrackSurface["material"]): string {
  switch (material) {
    case "mud":
      return "#513b24";
    case "water":
      return "#388aa0";
    case "sand":
      return "#a98249";
    case "coral":
      return "#3f827c";
    case "mycelium":
      return "#674f76";
    case "obsidian":
      return "#252331";
    case "snow":
      return "#d6eff4";
    case "ice":
      return "#8dd9ed";
    case "ash":
      return "#716b68";
    case "metal":
      return "#72838a";
    case "basalt":
      return "#302d32";
    case "ruin":
      return "#665b4f";
    case "root":
      return "#604326";
    case "stone":
      return "#6d756e";
    default:
      return "#52633f";
  }
}

function trackSpeciesLabel(track: ObservedTrackMark): string {
  if (track.ownerSpecies === "human") return "HUMAIN";
  if (track.ownerSpecies === "beast") return "FAUNE";
  return "YAUTJA";
}

function drawObservedTrack(
  context: CanvasRenderingContext2D,
  state: GameState,
  track: ObservedTrackMark,
  accent: string,
): void {
  const freshness =
    1 -
    clamp(
      (state.elapsed - track.createdAtSeconds) / track.lifetimeSeconds,
      0,
      1,
    );
  const scale =
    track.ownerSpecies === "beast"
      ? 1.35
      : track.ownerSpecies === "yautja" || track.ownerSpecies === "hunter"
        ? 1.14
        : 0.92;
  const color =
    track.ownerId === "hunter"
      ? accent
      : track.ownerSpecies === "beast"
        ? "#ff735f"
        : track.ownerSpecies === "yautja"
          ? "#b99aff"
          : "#ffc15a";
  const lateralOffset = track.strideIndex % 2 === 0 ? -4 : 4;

  context.save();
  context.globalAlpha = (0.16 + freshness * 0.74) * track.intensity;
  context.translate(track.x, track.y - 3 + lateralOffset * 0.22);
  context.rotate(track.directionX * 0.22);
  context.scale(scale, scale);
  context.fillStyle = color;
  context.strokeStyle = color;
  context.lineWidth = 1.4;

  if (track.ownerSpecies === "beast") {
    context.beginPath();
    context.ellipse(0, 1, 6.5, 4.8, 0, 0, Math.PI * 2);
    context.fill();
    for (const toeX of [-6, -2, 2, 6]) {
      context.beginPath();
      context.ellipse(toeX, -5, 2.1, 3, toeX * 0.035, 0, Math.PI * 2);
      context.fill();
    }
  } else if (
    track.ownerSpecies === "yautja" ||
    track.ownerSpecies === "hunter"
  ) {
    context.beginPath();
    context.ellipse(-2.8, 0, 3.8, 7.6, -0.12, 0, Math.PI * 2);
    context.ellipse(3.2, -0.8, 3.2, 7, 0.14, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(-6.5, -6);
    context.lineTo(-8.5, -10);
    context.moveTo(0, -7);
    context.lineTo(0, -11);
    context.moveTo(6.2, -6);
    context.lineTo(8.2, -10);
    context.stroke();
  } else {
    context.beginPath();
    context.ellipse(0, -2.5, 4.2, 7, 0, 0, Math.PI * 2);
    context.ellipse(0, 4.5, 5.4, 3.1, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();

  // A full scan annotates ownership, species and remaining lifetime rather
  // than showing anonymous marks that could be mistaken for player tracks.
  if (state.scanPulse > 0 && track.strideIndex % 4 === 0) {
    const remaining = Math.max(
      0,
      track.lifetimeSeconds - (state.elapsed - track.createdAtSeconds),
    );
    context.save();
    context.globalAlpha = 0.5 + freshness * 0.45;
    context.fillStyle = color;
    context.font = "700 9px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
      `${track.ownerLabel.toUpperCase()} · ${trackSpeciesLabel(track)} · ${remaining.toFixed(1)} s`,
      track.x,
      track.y - 18,
    );
    context.restore();
  }
}

function drawDropShipExtraction(
  context: CanvasRenderingContext2D,
  state: GameState,
  mission: MissionDefinition,
  palette: MissionDefinition["palette"],
  assets: AssetBank,
): void {
  if (!state.dropShip) return;
  const extractionX = state.world.extraction.x;
  const visual = dropShipVisual(state.dropShip, extractionX);
  if (!visual.visible) return;

  if (visual.beamStrength > 0) {
    withVisionSignature(context, { material: "technology", heat: .65, electrical: 1, predtech: 1 }, () => {
    const beam = context.createLinearGradient(
      extractionX - 96,
      0,
      extractionX + 96,
      0,
    );
    beam.addColorStop(0, `${palette.accent}00`);
    beam.addColorStop(0.5, `${palette.accent}bb`);
    beam.addColorStop(1, `${palette.accent}00`);
    context.save();
    context.globalAlpha = visual.beamStrength;
    context.fillStyle = beam;
    context.fillRect(
      extractionX - 96,
      visual.y + 28,
      192,
      state.world.floorY - visual.y - 28,
    );
    context.strokeStyle = palette.accent;
    context.lineWidth = 3;
    context.beginPath();
    context.ellipse(
      extractionX,
      state.world.floorY - 14,
      58,
      14,
      0,
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.restore();
    });
  }

  // Procedural silhouette keeps the transport readable even before a bespoke
  // sprite is available: hull, stabilisers, cockpit and open ventral hatch.
  context.save();
  context.translate(visual.x, visual.y);
  context.shadowColor = "#000000cc";
  context.shadowBlur = 24;
  if (assets.shipsAtlas) {
    const shipVisual = getV6Visual(
      V6_MISSION_VISUALS[mission.id].extractionShipId,
    );
    const shipWidth = 308;
    const shipHeight =
      shipWidth * (shipVisual.crop.height / shipVisual.crop.width);
    context.drawImage(
      assets.shipsAtlas,
      shipVisual.crop.x,
      shipVisual.crop.y,
      shipVisual.crop.width,
      shipVisual.crop.height,
      -shipWidth / 2,
      -shipHeight / 2,
      shipWidth,
      shipHeight,
    );
    context.globalAlpha = 0.24;
  }
  context.fillStyle = "#172521";
  context.strokeStyle = `${palette.accent}aa`;
  context.lineWidth = 2.4;
  context.beginPath();
  context.moveTo(-116, 4);
  context.lineTo(-72, -30);
  context.quadraticCurveTo(-18, -55, 58, -34);
  context.lineTo(116, -4);
  context.lineTo(70, 25);
  context.lineTo(-78, 28);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = "#263b34";
  context.beginPath();
  context.moveTo(-72, -24);
  context.lineTo(-132, -50);
  context.lineTo(-94, 4);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(64, -24);
  context.lineTo(124, -43);
  context.lineTo(92, 4);
  context.closePath();
  context.fill();
  context.fillStyle = `${palette.sky}dd`;
  context.beginPath();
  context.ellipse(34, -27, 28, 10, 0.13, Math.PI, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
  context.fillStyle = "#030706";
  context.fillRect(-24, 19, 54, 8 + visual.doorOpen * 13);
  context.strokeStyle = palette.accent;
  context.strokeRect(-24, 19, 54, 8 + visual.doorOpen * 13);
  context.fillStyle = palette.accent;
  for (const engineX of [-82, 82]) {
    context.globalAlpha = 0.72 + Math.sin(state.elapsed * 13 + engineX) * 0.2;
    context.fillRect(engineX - 13, 24, 26, 5);
  }
  context.restore();
}

function drawAmbientFauna(
  context: CanvasRenderingContext2D,
  state: GameState,
  mission: MissionDefinition,
  screens: readonly WorldScreenSector[],
  assets: AssetBank,
): void {
  if (!assets.preyAtlas) return;

  const fauna = getV6Visual(V6_MISSION_VISUALS[mission.id].faunaId);
  const baseHeight = mission.biome === "ice" ? 112 : 126;
  const baseWidth = baseHeight * (fauna.crop.width / fauna.crop.height);

  for (const [index, screen] of screens.entries()) {
    // Ambient wildlife acts as a tracking clue. Keep the first tutorial room
    // and the extraction pad clear so objectives remain readable.
    if (index === 0 || index === screens.length - 1 || index % 2 === 0) {
      continue;
    }
    const x = screen.startX + (screen.endX - screen.startX) * 0.72;
    const bob = Math.sin(state.elapsed * 1.25 + index * 1.7) * 2;

    context.save();
    context.globalAlpha = 0.5;
    context.translate(x, state.world.floorY + bob);
    if (index % 4 === 3) context.scale(-1, 1);
    context.drawImage(
      assets.preyAtlas,
      fauna.crop.x,
      fauna.crop.y,
      fauna.crop.width,
      fauna.crop.height,
      -baseWidth / 2,
      -baseHeight,
      baseWidth,
      baseHeight,
    );
    context.restore();
  }
}

function environmentPropImage(
  assets: AssetBank,
  asset: Pick<EnvironmentPropRuntimeAsset, "runtimeUrl">,
): HTMLImageElement | null {
  return assets.environmentProps[asset.runtimeUrl] ?? null;
}

function drawEnvironmentGameplayProp(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  role: EnvironmentPropRuntimeAsset["role"],
  bounds: { x: number; y: number; width: number; height: number },
  opacity = 1,
): void {
  drawEnvironmentProp(context, image, role, bounds, opacity);
}

function drawCinderFallenMarks(
  context: CanvasRenderingContext2D,
  state: GameState,
  image: HTMLImageElement,
  cameraX: number,
): void {
  const ratio = image.naturalWidth / image.naturalHeight;
  if (!Number.isFinite(ratio) || ratio <= 0) return;
  const width = Math.min(106, 94 * ratio);
  const height = width / ratio;
  for (const node of state.scanNodes) {
    if (node.x + width / 2 < cameraX || node.x - width / 2 > cameraX + VIEW_WIDTH) continue;
    // A freestanding memorial uses the first actual surface below its trace.
    // Persisted trace coordinates continue to own the scan and its signal.
    let floor: number = state.world.floorY;
    for (const platform of state.world.platforms) {
      if (
        platform.x + width / 2 <= node.x && platform.x + platform.width - width / 2 >= node.x &&
        platform.y >= node.y && platform.y < floor
      ) {
        floor = platform.y;
      }
    }
    drawEnvironmentGameplayProp(context, image, "decoration", {
      x: node.x - width / 2, y: floor - height, width, height,
    });
  }
}

function drawEnvironmentDecorPass(
  context: CanvasRenderingContext2D,
  state: GameState,
  mission: MissionDefinition,
  assets: AssetBank,
  renderPass: EnvironmentDecorPropPlacement["renderPass"],
  cameraX: number,
): void {
  // Authored decor is positioned for the campaign world only.
  if (Boolean(state.customLevel)) return;
  const placements = cullEnvironmentDecorPlacements(
    environmentDecorPlacementsForMission(mission.id, renderPass),
    {
      left: cameraX,
      right: cameraX + VIEW_WIDTH,
      overscan: 220,
    },
  );

  for (const placement of placements) {
    const image = environmentPropImage(assets, placement.asset);
    if (!image) continue;
    const ratio =
      image.naturalWidth > 0 && image.naturalHeight > 0
        ? image.naturalWidth / image.naturalHeight
        : 1;
    const width = placement.estimatedWidth;
    const height = width / ratio;
    const anchorY =
      placement.anchor === "floor"
        ? state.world.floorY
        : placement.anchorY;

    context.save();
    context.translate(placement.x, anchorY);
    if (placement.mirrored) context.scale(-1, 1);
    context.globalAlpha =
      placement.opacity *
      (placement.asset.role === "decoration" ? 1 : 0.3);
    context.imageSmoothingEnabled = false;
    context.drawImage(
      image,
      -width / 2,
      placement.anchor === "floor" ? -height : 0,
      width,
      height,
    );
    context.restore();
  }
}

function drawWorldClimbable(
  context: CanvasRenderingContext2D,
  zone: ClimbZone,
  assets: AssetBank,
  mission: MissionDefinition,
  palette: MissionDefinition["palette"],
  encounterRun: number,
  swing: CanopySwingV112 | null = null,
): void {
  if (drawFlexibleCanopySupportV112(context, zone, swing, { vine: assets.vineLadder })) return;
  const assignment = environmentGameplayPropForGeometryId(
    mission.id,
    zone.id,
    encounterRun,
  );
  const environmentImage = assignment
    ? environmentPropImage(assets, assignment.asset)
    : null;
  if (environmentImage && assignment) {
    drawEnvironmentGameplayProp(
      context,
      environmentImage,
      assignment.asset.role,
      zone,
      zone.kind === "vine" ? 0.92 : 0.98,
    );
    return;
  }
  const image =
    zone.kind === "tree"
      ? assets.treeTrunk
      : zone.kind === "vine"
        ? assets.vineLadder
        : null;
  if (image) {
    const drawWidth = zone.height * (image.naturalWidth / image.naturalHeight);
    context.save();
    context.globalAlpha = zone.kind === "tree" ? 0.97 : 0.9;
    context.drawImage(
      image,
      zone.x - (drawWidth - zone.width) / 2,
      zone.y,
      drawWidth,
      zone.height,
    );
    context.restore();
    return;
  }

  const flexible =
    zone.kind === "rope" || zone.kind === "chain" || zone.kind === "ladder";
  context.save();
  context.globalAlpha = 0.84;
  context.strokeStyle = flexible ? palette.accent : palette.platform;
  context.lineWidth = flexible ? 4 : Math.max(8, zone.width * 0.18);
  if (flexible) {
    const left = zone.x + zone.width * 0.28;
    const right = zone.x + zone.width * 0.72;
    context.beginPath();
    context.moveTo(left, zone.y);
    context.lineTo(left, zone.y + zone.height);
    context.moveTo(right, zone.y);
    context.lineTo(right, zone.y + zone.height);
    for (let y = zone.y + 16; y < zone.y + zone.height; y += 24) {
      context.moveTo(left, y);
      context.lineTo(right, y);
    }
    context.stroke();
  } else {
    context.fillStyle = `${palette.platform}cc`;
    context.fillRect(zone.x, zone.y, zone.width, zone.height);
    context.strokeStyle = `${palette.accent}99`;
    context.lineWidth = 3;
    for (let y = zone.y + 18; y < zone.y + zone.height; y += 34) {
      context.beginPath();
      context.moveTo(zone.x + 4, y);
      context.lineTo(zone.x + zone.width - 4, y - 12);
      context.stroke();
    }
  }
  context.restore();
}

function drawWorldSectorOverlay(
  context: CanvasRenderingContext2D,
  sector: WorldScreenSector,
  index: number,
  total: number,
  accent: string,
): void {
  context.save();
  context.fillStyle = "#020706dc";
  context.fillRect(20, 88, 420, 66);
  context.fillStyle = accent;
  context.font = "800 11px system-ui, sans-serif";
  context.letterSpacing = "1.5px";
  context.fillText(
    `SECTEUR ${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`,
    34,
    108,
  );
  context.fillStyle = "#f1e7cf";
  context.font = "900 18px system-ui, sans-serif";
  context.letterSpacing = "0px";
  context.fillText(sector.label.toUpperCase(), 34, 132, 382);
  context.fillStyle = "#8fa198";
  context.font = "500 11px system-ui, sans-serif";
  context.fillText(sector.objectiveCue, 34, 148, 382);
  context.restore();
}

function drawHuntPods(context: CanvasRenderingContext2D, state: GameState, assets: AssetBank,
  cameraX: number, pass: 'body' | 'effect'): void {
  const recovery = state.insertion?.podRecovery;
  if (!recovery) return;
  // A hosted level (boarding, war mandate) has no drop capsule on its terrain.
  if (state.customLevel) return;
  const art = assets.insertionPod;
  const width = 128, height = width * ARRIVAL_SPRITES.podGround.height / ARRIVAL_SPRITES.podGround.width;
  const age = recovery.destroyedAt === null ? -1 : Math.max(0, state.elapsed - recovery.destroyedAt);
  for (const [index, pod] of huntPodAnchors(state.insertion.plan, state.world).entries()) {
    if (pod.x + HUNT_POD_RECOVERY.blastRadius < cameraX || pod.x - HUNT_POD_RECOVERY.blastRadius > cameraX + VIEW_WIDTH) continue;
    context.save();
    if (pass === 'body') {
      if (recovery.phase === 'destroyed' && art?.scorch) {
        const decal = POD_DESTRUCTION_SPRITES.scorch, decalWidth = 190;
        const decalHeight = decalWidth * decal.height / decal.width;
        context.drawImage(art.scorch, pod.x - decal.origin.x * decalWidth,
          pod.y - decal.origin.y * decalHeight, decalWidth, decalHeight);
      } else {
        context.fillStyle = recovery.phase === 'destroyed' ? '#11100ee6' : '#0206067a';
        context.beginPath(); context.ellipse(pod.x, pod.y, recovery.phase === 'destroyed' ? 57 : 48,
          recovery.phase === 'destroyed' ? 10 : 7, 0, 0, Math.PI * 2); context.fill();
      }
      if (recovery.phase !== 'destroyed') {
        const left = pod.x - ARRIVAL_SPRITES.podGround.foot.x * width;
        const top = pod.y - ARRIVAL_SPRITES.podGround.foot.y * height;
        if (art?.hull) context.drawImage(art.hull, left, top, width, height);
        const hinge = { x: left + ARRIVAL_SPRITES.podGround.doorHinge.x * width,
          y: top + ARRIVAL_SPRITES.podGround.doorHinge.y * height };
        // The hatch is already open at handoff: retain its real upper hinge and inward face.
        if (art?.hatchInterior) {
          const doorWidth = width * ARRIVAL_SPRITES.podDoor.widthInGround;
          const doorHeight = doorWidth * ARRIVAL_SPRITES.podDoor.height / ARRIVAL_SPRITES.podDoor.width;
          context.save(); context.translate(hinge.x, hinge.y); context.scale(1, Math.cos(108 * Math.PI / 180));
          context.drawImage(art.hatchInterior, -ARRIVAL_SPRITES.podDoor.hinge.x * doorWidth,
            -ARRIVAL_SPRITES.podDoor.hinge.y * doorHeight, doorWidth, doorHeight); context.restore();
        }
        if (recovery.phase === 'countdown') {
          context.save(); context.fillStyle = '#f7b776'; context.shadowColor = '#fd802f'; context.shadowBlur = 8;
          context.fillRect(hinge.x - 2, hinge.y + 65, 4, 12); context.restore();
          context.fillStyle = '#ffe3bf'; context.font = '800 12px system-ui,sans-serif'; context.textAlign = 'center';
          context.fillText(`${Math.ceil(recovery.remainingSeconds)} s`, pod.x, top - 10);
          context.strokeStyle = '#ffbd7348'; context.setLineDash([8, 12]); context.lineWidth = 1;
          context.beginPath(); context.ellipse(pod.x, pod.y, HUNT_POD_RECOVERY.safeRadius, 19, 0, 0, Math.PI * 2);
          context.stroke(); context.setLineDash([]);
        }
      }
    } else if (age >= 0 && age < HUNT_POD_RECOVERY.effectSeconds) {
      // The energy bloom, pressure front and fragments share the physical pod's ground anchor.
      // No full-screen flash and no displacement of any collision body.
      const core = Math.max(0, 1 - age / .6);
      if (core > 0) {
        // The source is an active energy event. Its sprite and optional fallback
        // share the same signature, independently of their painted orange palette.
        withVisionSignature(context, { material: "plasma", heat: .98, electrical: .9, predtech: 1 }, () => {
        const radius = 55 + 140 * Math.min(1, age / .3);
        context.save();
        context.globalAlpha = core;
        if (art?.core) {
          const sprite = POD_DESTRUCTION_SPRITES.core, size = radius * 2;
          context.globalCompositeOperation = 'screen';
          context.drawImage(art.core, pod.x - sprite.origin.x * size,
            pod.y - 60 - sprite.origin.y * size, size, size);
        } else {
          // A failed optional image keeps the event readable without changing gameplay.
          const glow = context.createRadialGradient(pod.x, pod.y - 60, 4, pod.x, pod.y - 60, radius);
          glow.addColorStop(0, 'rgba(255,241,211,.9)');
          glow.addColorStop(.28, 'rgba(248,171,75,.65)'); glow.addColorStop(1, 'rgba(233,104,23,0)');
          context.fillStyle = glow; context.fillRect(pod.x - radius, pod.y - 60 - radius, radius * 2, radius * 2);
        }
        context.restore();
        });
      }
      if (age < 1.1) {
        const radius = 25 + (HUNT_POD_RECOVERY.blastRadius - 25) * (1 - (1 - age / 1.1) ** 2);
        context.save();
        context.globalAlpha = .8 * (1 - age / 1.1);
        if (art?.pressure) {
          const sprite = POD_DESTRUCTION_SPRITES.pressure, ringWidth = radius * 2;
          const ringHeight = ringWidth * sprite.height / sprite.width;
          context.drawImage(art.pressure, pod.x - sprite.origin.x * ringWidth,
            pod.y - sprite.origin.y * ringHeight, ringWidth, ringHeight);
        } else {
          context.strokeStyle = 'rgb(247,203,139)'; context.lineWidth = 5 * (1 - age / 1.1) + 1;
          context.beginPath(); context.ellipse(pod.x, pod.y, radius, radius * .2, 0, 0, Math.PI * 2); context.stroke();
        }
        context.restore();
      }
      if (art?.fragment && age < 2.4) {
        for (let piece = 0; piece < 9; piece += 1) {
          const direction = piece % 2 === 0 ? -1 : 1;
          const velocityX = direction * (75 + (piece * 29 + index * 17) % 120);
          const velocityY = -155 - (piece * 47 + index * 23) % 200;
          const flightTime = Math.min(age, -2 * velocityY / 680);
          const x = pod.x + velocityX * flightTime;
          const size = 20 + piece % 3 * 6, sprite = POD_DESTRUCTION_SPRITES.fragment, pivot = sprite.origin;
          const angle = direction * Math.min(flightTime, 1) * (3 + piece * .3);
          // Measured alpha support of the metal shard keeps every rotation above the floor.
          const { left, right, top, bottom } = sprite.bounds;
          const support = Math.max(0, ...[[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, y]) =>
            (x - pivot.x) * size * Math.sin(angle) + (y - pivot.y) * size * Math.cos(angle)));
          const y = pod.y + velocityY * flightTime + 340 * flightTime * flightTime - support;
          context.save(); context.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1) / 1.4);
          context.translate(x, Math.min(pod.y - support, y)); context.rotate(angle);
          context.drawImage(art.fragment, -size * pivot.x, -size * pivot.y, size, size); context.restore();
        }
      }
      if (art?.vapor && age > .1) {
        const vaporWidth = 190 + Math.min(age, 2.4) * 75;
        const sprite = POD_DESTRUCTION_SPRITES.vapor, vaporHeight = vaporWidth * sprite.height / sprite.width;
        context.save(); context.globalAlpha = Math.min(.55, age * .8) * Math.max(0, 1 - age / HUNT_POD_RECOVERY.effectSeconds);
        context.drawImage(art.vapor, pod.x - vaporWidth * sprite.origin.x,
          pod.y - vaporHeight * sprite.origin.y - age * 12, vaporWidth, vaporHeight);
        context.restore();
      }
    }
    context.restore();
  }
}

function renderGame(
  context: CanvasRenderingContext2D,
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  appearance: HunterAppearance,
  assets: AssetBank,
  encounterRun: number,
  deviceScale: number,
  reducedMotion = false,
  heavyWearV146?: CustomizationV146["heavyWear"],
  boardingDecksV16: readonly ShipBoardingDeckV1[] = [],
): void {
  context = createVisionCanvasContext(context, effectiveVisionMode(getSessionVisionMode(state), state.player.maskOn));
  context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
  context.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const shakeX = sampleHuntCameraShakeV272(state.elapsed, state.screenShake,
    reducedMotion || state.reducedMotionV270);
  const cameraX = state.cameraX + shakeX;
  const cameraY = state.cameraY;
  const palette = mission.palette;
  const worldScreenLayout = worldScreensFor(mission.id);

  // Background and parallax atmosphere.
  const sky = context.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  sky.addColorStop(0, palette.sky);
  sky.addColorStop(0.68, palette.haze);
  sky.addColorStop(1, palette.ground);
  context.fillStyle = sky;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const customBackdropV1 = state.customLevel?.backdrop ?? null;
  if (customBackdropV1) {
    drawHuntCustomBackdropV1(context, customBackdropV1, cameraX, state.elapsed, reducedMotion,
      VIEW_WIDTH, VIEW_HEIGHT, state.world.floorY - cameraY, assets.customBackdropV1 ?? null, cameraY);
  }
  if (state.customLevel?.shipInterior) {
    drawShipBoardingInteriorV5(context, state.customLevel.shipInterior,
      cameraX, cameraY, state.elapsed, VIEW_WIDTH, reducedMotion,
      assets.shipBoardingInteriorV5,
      shipPressureNetworkV8(state.customLevel.shipInterior,
        state.customLevel.terrain?.primitives??[],
        state.customTerrainV1?.state.openedAt??{},state.elapsed));
  }
  if (assets.background && !customBackdropV1) {
    const image = assets.background;
    const activeSector = getWorldScreenAtX(
      mission.id,
      cameraX + VIEW_WIDTH / 2,
    );
    const singlePanorama = mission.presentation?.backgroundLayout === "single";
    const usesStackedPanorama = mission.biome === "jungle" && !singlePanorama;
    // The OpenAI panorama is deliberately composed as three unequal rooms:
    // 430 px surface, 206 px ruins and 305 px flooded understory. Equal thirds
    // sliced through the lake and duplicated the first room in later sectors.
    const jungleBand = {
      surface: { y: 0, height: 430 },
      "mid-depth": { y: 430, height: 206 },
      understory: { y: 636, height: 305 },
    }[activeSector.layers.background.band];
    const sourceHeight = usesStackedPanorama
      ? jungleBand.height
      : image.naturalHeight;
    const sourceY = usesStackedPanorama ? jungleBand.y : 0;
    const sourceRatio = image.naturalWidth / sourceHeight;
    const drawHeight = VIEW_HEIGHT;
    const drawWidth = Math.max(VIEW_WIDTH, drawHeight * sourceRatio);
    context.save();
    context.globalAlpha = 0.78;
    if (singlePanorama) {
      const cameraRange = Math.max(1, state.world.width - VIEW_WIDTH);
      const progress = clamp(cameraX / cameraRange, 0, 1);
      const x = -(drawWidth - VIEW_WIDTH) * progress;
      context.drawImage(image, x, 0, drawWidth, drawHeight);
    } else {
      const offset = -((cameraX * activeSector.layers.background.parallax) % drawWidth);
      for (let x = offset - drawWidth; x < VIEW_WIDTH + drawWidth; x += drawWidth) {
        context.drawImage(
          image,
          0,
          sourceY,
          image.naturalWidth,
          sourceHeight,
          x,
          0,
          drawWidth,
          drawHeight,
        );
      }
    }
    context.restore();
    context.fillStyle = `${palette.sky}55`;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  // Le panorama V4 contient déjà son lac en plans lointain, médian et proche.
  // L'ancien calque V2 reste un fallback, mais ne doit pas couper l'image V4.
  if (!mission.presentation && mission.biome === "jungle" && assets.farLake && !assets.background && !customBackdropV1) {
    const lake = assets.farLake;
    const lakeHeight = 560;
    const lakeWidth = lakeHeight * (lake.naturalWidth / lake.naturalHeight);
    const lakeOffset = -((cameraX * 0.07) % lakeWidth);
    context.save();
    context.globalAlpha = 0.86;
    for (
      let x = lakeOffset - lakeWidth;
      x < VIEW_WIDTH + lakeWidth;
      x += lakeWidth
    ) {
      context.drawImage(lake, x, 128, lakeWidth, lakeHeight);
    }
    context.restore();
  }

  context.save();
  context.translate(-cameraX, -cameraY);

  if (!state.customLevel && mission.id === PILOT_MISSION_ID) drawPilotBackdrop(context, cameraX);
  if (!state.customLevel && mission.id === ICE_MISSION_ID) drawIceRegionBackdrop(context, cameraX, assets.iceRegionTextures);

  if (!reducedMotion) {
    // Keep scattered motes attached to the landscape as the camera travels.
    const spacing = 380;
    const first = Math.floor(cameraX / spacing);
    for (let i = first; i <= Math.ceil((cameraX + VIEW_WIDTH) / spacing); i++) {
      const cycle = (state.elapsed * 0.55 + i * 0.27) % 1;
      drawHuntEffectV209(context, assets.huntEffectsV209.ambiance, cycle,
        (i + 0.5) * spacing, state.world.floorY - 115 - (i % 3) * 48, 210, 0.42);
    }
  }

  if (!reducedMotion) {
    // Keep scattered motes attached to the landscape as the camera travels.
    const spacing = 380;
    const first = Math.floor(cameraX / spacing);
    for (let i = first; i <= Math.ceil((cameraX + VIEW_WIDTH) / spacing); i++) {
      const cycle = (state.elapsed * 0.55 + i * 0.27) % 1;
      drawHuntEffectV209(context, assets.huntEffectsV209.ambiance, cycle,
        (i + 0.5) * spacing, state.world.floorY - 115 - (i % 3) * 48, 210, 0.42);
    }
  }

  // World geometry and mission markers.
  context.fillStyle = palette.ground;
  context.fillRect(
    0,
    state.world.floorY,
    state.world.width,
    VIEW_HEIGHT - state.world.floorY,
  );
  context.fillStyle = `${palette.accent}22`;
  for (let x = 0; x < state.world.width; x += 160) {
    context.fillRect(x, state.world.floorY + 6, 84, 3);
  }
  // Hosted level material look of the floor (V1.1).
  if (state.customLevel?.materials) {
    drawHuntCustomGroundV1(context, cameraX - 40, cameraX + VIEW_WIDTH + 40, state.world.floorY,
      Math.max(VIEW_HEIGHT, cameraY + VIEW_HEIGHT) + 40, state.customLevel.materials.ground ?? state.customLevel.materials.ledge);
  }
  drawEnvironmentDecorPass(
    context,
    state,
    mission,
    assets,
    "world-back",
    cameraX,
  );
  // Authoring passage markers stay out of the commercial presentation.
  if (state.insertion?.plan.method === 'ship' && state.insertionShipId && assets.insertionShip) {
    const art = carrierArtForShip(state.insertionShipId);
    const facing = art.nose.x < art.tail.x ? -1 : 1;
    const geometry = arrivalSurfaceShipGeometry(art, facing, state.world.floorY);
    if (geometry.origin.x + geometry.width >= cameraX && geometry.origin.x <= cameraX + VIEW_WIDTH) {
      context.save(); context.fillStyle = '#0206067a'; context.beginPath();
      context.ellipse(geometry.origin.x + geometry.width / 2, state.world.floorY, geometry.width * .36, 18, 0, 0, Math.PI * 2);
      context.fill();
      context.translate(geometry.origin.x + geometry.width / 2, geometry.origin.y);
      context.scale(facing, 1);
      context.drawImage(assets.insertionShip, -geometry.width / 2, 0, geometry.width, geometry.height);
      context.restore();
    }
  }
  drawHuntPods(context, state, assets, cameraX, 'body');

  for (const surface of state.world.surfaces) {
    const assignment = environmentGameplayPropForGeometryId(
      mission.id,
      surface.id,
      encounterRun,
    );
    const image = assignment
      ? environmentPropImage(assets, assignment.asset)
      : null;
    if (image && assignment) {
      drawEnvironmentGameplayProp(
        context,
        image,
        assignment.asset.role,
        surface,
        surface.material === "water" ? 0.84 : 0.76,
      );
    } else if (state.customLevel && surface.material === "water" && surface.id.endsWith("--water") &&
      !(state.customLevel.bossMotion?.mode === "swimming" && surface.x < (state.customLevel.bossMotion.waterBand?.x ??
        state.world.bossArena.x) + (state.customLevel.bossMotion.waterBand?.width ?? state.world.bossArena.width) &&
        surface.x + surface.width > (state.customLevel.bossMotion.waterBand?.x ?? state.world.bossArena.x))) {
      // (A swimming boss's strip is drawn once, in front of the actors, by its overlay below.)
      // Hosted water strip (terrain.waters): a translucent body with ripples and foamed banks.
      // Inside a rising tide's span the tide is the water: the strip is clipped out there (no double surface).
      context.save();
      const tideSpans = (state.customLevel.terrain?.primitives ?? []).filter((tide) => tide.kind === "rising-tide" &&
        tide.x < surface.x + surface.width && tide.x + tide.width > surface.x);
      if (tideSpans.length > 0) {
        context.beginPath();
        context.rect(surface.x - 60, state.world.floorY - 400, surface.width + 120, 800);
        for (const tide of tideSpans) context.rect(tide.x, state.world.floorY - 400, tide.width, 800);
        context.clip("evenodd");
      }
      drawHuntCustomWaterV1(context, surface, state.customLevel.terrain?.waters?.find((water) =>
        `${water.id}--water` === surface.id)?.depth ?? 44, state.world.floorY, state.elapsed, reducedMotion);
      context.restore();
    } else if (state.customLevel) {
      // Hosted terrain: an opaque ground seam of the surface material, not a translucent band.
      context.fillStyle = surfaceColor(surface.material);
      context.fillRect(surface.x, surface.y + surface.height - 5, surface.width, 5);
    } else {
      context.save();
      context.globalAlpha =
        surface.material === "water" ? 0.7 : 0.5;
      context.fillStyle = surfaceColor(surface.material);
      context.fillRect(surface.x, surface.y, surface.width, surface.height);
      context.restore();
    }
  }
  // Hosted levels: real floor gaps, a dark shaft with readable lips (drawn over the ground strip).
  for (const pit of state.world.pits ?? []) {
    if (pit.x >= cameraX + VIEW_WIDTH || pit.x + pit.width <= cameraX) continue;
    const pitTop = state.world.floorY - 10;
    const pitBottom = Math.max(VIEW_HEIGHT, cameraY + VIEW_HEIGHT) + 40;
    context.save();
    context.fillStyle = "#020406";
    context.fillRect(pit.x, pitTop, pit.width, pitBottom - pitTop);
    context.globalAlpha = 0.55;
    context.fillStyle = palette.sky;
    context.fillRect(pit.x + 6, pitTop + 26, pit.width - 12, 10);
    context.globalAlpha = 0.3;
    context.fillRect(pit.x + 18, pitTop + 58, pit.width - 36, 8);
    context.globalAlpha = 1;
    context.fillStyle = palette.ground;
    context.fillRect(pit.x - 2, pitTop, 12, pitBottom - pitTop);
    context.fillRect(pit.x + pit.width - 10, pitTop, 12, pitBottom - pitTop);
    context.fillStyle = palette.accent;
    context.fillRect(pit.x - 14, pitTop - 2, 18, 4);
    context.fillRect(pit.x + pit.width - 4, pitTop - 2, 18, 4);
    context.fillStyle = palette.platform;
    for (let tooth = pit.x + 4; tooth < pit.x + pit.width - 12; tooth += 26) {
      // Under a rope bridge the pit stays a dark void: no teeth beneath the deck.
      if (state.customLevel?.terrain?.primitives?.some((bridge) => bridge.kind === "rope-bridge" &&
        tooth + 12 > bridge.x && tooth < bridge.x + bridge.width)) continue;
      context.beginPath();
      context.moveTo(tooth, pitTop);
      context.lineTo(tooth + 12, pitTop);
      context.lineTo(tooth + 6, pitTop + 10 + ((tooth - pit.x) % 3) * 6);
      context.closePath();
      context.fill();
    }
    context.globalAlpha = reducedMotion ? 0.9 : 0.7 + 0.2 * Math.sin(state.elapsed * 3);
    context.strokeStyle = palette.danger;
    context.lineWidth = 2;
    context.setLineDash([10, 8]);
    context.beginPath();
    context.moveTo(pit.x, pitTop - 6);
    context.lineTo(pit.x + pit.width, pitTop - 6);
    context.stroke();
    context.restore();
  }
  if (!state.customLevel) withVisionSignature(context, { material: "fauna" }, () => drawAmbientFauna(
    context,
    state,
    mission,
    worldScreenLayout.screens,
    assets,
  ));
  for (const zone of state.world.climbables) {
    drawWorldClimbable(
      context,
      zone,
      assets,
      mission,
      palette,
      encounterRun,
      state.player.canopySwing ?? null,
    );
  }

  const junglePlatformImages = [
    assets.platformRoot,
    assets.platformStone,
    assets.platformCrown,
    assets.platformExpedition,
  ] as const;
  const junglePlatformSurfaceRatios = [0.2, 0.22, 0.38, 0.42] as const;
  const guardianWarning = currentGuardianArena(state)?.warning;
  for (let index = 0; index < state.world.platforms.length; index += 1) {
    const platform = state.world.platforms[index];
    // A solid cover's collision block: the cover pass draws it.
    if (state.customLevel && platform.id.endsWith("--cover-block")) continue;
    // A terrain primitive's platform: the primitive pass draws the bridge, canopy walk or pillar.
    if (state.customLevel?.terrain?.primitives && /--(bridge|canopy|pillar)$/.test(platform.id)) continue;
    if (platform.id.startsWith("ice-region-") || platform.id === "ice-mine-relay" || platform.id === "ice-return-hatch") {
      drawIceRegionPlatform(context, platform, assets.iceRegionTextures);
      continue;
    }
    if (platform.id.startsWith("jungle-pilot-") || platform.id.startsWith("jungle-vertical-") || platform.id === "jungle-resonance-seal" || platform.id === "jungle-canopy-hatch") {
      const pilotTexture = platform.material === "root" ? assets.platformRoot
        : platform.material === "metal" ? assets.platformCrown
          : assets.platformStone;
      drawPilotPlatform(context, platform, pilotTexture);
      continue;
    }
    const canopyRoot = platform.routeId === "canopy-transfer" && platform.material === "root";
    const assignment = canopyRoot ? null : environmentGameplayPropForGeometryId(
      mission.id,
      platform.id,
      encounterRun,
    );
    const image = assignment
      ? environmentPropImage(assets, assignment.asset)
      : null;
    if (image && assignment) {
      drawEnvironmentGameplayProp(
        context,
        image,
        assignment.asset.role,
        platform,
      );
    } else if (state.customLevel?.materials) {
      // Hosted level material look (V1.1): sprite art where the project has it, original drawing otherwise.
      const look = platform.collision === "solid"
        ? state.customLevel.materials.roof ?? state.customLevel.materials.ledge : state.customLevel.materials.ledge;
      // The old reserve-metal/carved-stone atlases are jungle-tree compositions.
      // Named scenes draw their actual material geometry under the source props.
      const lookSprite = state.customLevel.authoredScene || platform.collision === "solid" ? null
        : look === "jungle-wood" ? assets.platformRoot : look === "carved-stone" ? assets.platformStone
          : look === "reserve-metal" ? assets.platformCrown : null;
      if (look === "ice") drawIceRegionPlatform(context, platform, assets.iceRegionTextures);
      else if (lookSprite) drawJunglePlatform(context, platform, lookSprite,
        look === "jungle-wood" ? 0.2 : look === "carved-stone" ? 0.22 : 0.38);
      else drawHuntCustomLedgeV1(context, platform, look, state.elapsed, platform.collision === "solid");
    } else if ((mission.biome === "jungle" && !state.customLevel?.backdrop) || canopyRoot) {
      // A hosted level with its own backdrop never takes the host's jungle ledge sprites (scaled to a wide
      // ledge they read as a giant canopy in front of the scene); it gets the opaque hosted ledge below.
      const junglePlatformIndex =
        canopyRoot
          ? 0
          : platform.material === "stone"
            ? 1
            : platform.material === "metal"
              ? 3
              : index % junglePlatformImages.length;
      drawJunglePlatform(
        context,
        platform,
        junglePlatformImages[junglePlatformIndex],
        junglePlatformSurfaceRatios[junglePlatformIndex],
      );
    } else if (state.customLevel && mission.id === ICE_MISSION_ID) {
      // Hosted ice terrain reuses the region's opaque ice and metal ledges.
      drawIceRegionPlatform(context, platform, assets.iceRegionTextures);
    } else if (state.customLevel) {
      // Hosted terrain without authored art: an opaque ledge, not the translucent placeholder panel.
      context.fillStyle = palette.sky;
      context.fillRect(platform.x + 10, platform.y + platform.height, platform.width - 20, 7);
      context.fillStyle = palette.platform;
      context.fillRect(platform.x, platform.y, platform.width, platform.height);
      context.fillStyle = palette.ground;
      context.fillRect(platform.x, platform.y + platform.height * 0.5, platform.width, platform.height * 0.5);
      for (let seam = platform.x + 44; seam < platform.x + platform.width - 8; seam += 88) {
        context.fillRect(seam, platform.y + 4, 3, platform.height * 0.5 - 4);
      }
      context.fillStyle = palette.accent;
      context.fillRect(platform.x, platform.y, platform.width, 3);
    } else {
      roundedPanel(
        context,
        platform.x,
        platform.y,
        platform.width,
        platform.height,
        6,
        palette.platform,
        `${palette.accent}55`,
      );
      context.fillStyle = `${palette.haze}aa`;
      context.fillRect(
        platform.x + 18,
        platform.y + platform.height,
        platform.width - 36,
        8,
      );
    }
    if (guardianWarning?.id === platform.id) {
      context.save();
      context.strokeStyle = palette.danger;
      context.fillStyle = palette.danger;
      context.lineWidth = 3;
      context.globalAlpha = reducedMotion ? 0.92 : 0.75 + 0.2 * Math.sin(state.elapsed * 14);
      context.setLineDash([7, 5]);
      context.strokeRect(platform.x, platform.y, platform.width, platform.height);
      context.font = "700 13px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText("APPUI INSTABLE", platform.x + platform.width / 2, platform.y - 10);
      context.restore();
    }
    drawCanopyRestSurfaceV112(context, platform, state.player.grounded &&
      Math.abs(state.player.y + state.player.height - platform.y) <= 2 &&
      state.player.x < platform.x + platform.width && state.player.x + state.player.width > platform.x);
  }

  if (state.nativeBoardingV13) {
    drawBoardingAtmosphereV17(context, state, assets.environmentProps, reducedMotion);
    withVisionSignature(context, { material: "technology" }, () =>
      drawBoardingMechanismsV16(context, state, boardingDecksV16, assets.environmentProps, reducedMotion));
  }
  if (!state.customLevel && mission.id === PILOT_MISSION_ID) {
    drawPilotDevices(context, state.exploration, { stone: assets.platformStone, module: assets.pilotModule });
  }
  if (!state.customLevel && mission.id === ICE_MISSION_ID) {
    drawIceRegionDevices(context, state.exploration, assets.iceRegionTextures);
  }
  if (!state.customLevel && isExpansionExplorationMission(mission.id)) {
    drawExpansionRegionDevices(context, mission.id, state.exploration, assets.expansionDeviceTextures, state.player);
  }
  for (const cover of state.world.covers) {
    const broken = state.brokenPillarIds.has(cover.id);
    const assignment = environmentGameplayPropForGeometryId(
      mission.id,
      cover.id,
      encounterRun,
    );
    const image = assignment
      ? environmentPropImage(assets, assignment.asset)
      : null;
    if (image && assignment) {
      drawEnvironmentGameplayProp(
        context,
        image,
        assignment.asset.role,
        broken
          ? {
              ...cover,
              y: cover.y + cover.height * 0.62,
              height: cover.height * 0.38,
            }
          : cover,
        broken ? 0.28 : 0.9,
      );
    } else if (state.customLevel && mission.id === ICE_MISSION_ID && isArmorBreakPillarV1(cover, true)) {
      // Hosted region trail: breakable arena pillar in the level's own material (« Force contre instinct »).
      drawHuntCustomPillarV1(context, cover,
        state.customLevel.materials?.cover ?? state.customLevel.materials?.ledge ?? "carved-stone", broken, state.elapsed);
    } else if (state.customLevel?.materials) {
      drawHuntCustomCoverV1(context, cover, state.customLevel.materials.cover ?? state.customLevel.materials.ledge,
        Boolean(cover.solid), broken, state.elapsed);
    } else if (state.customLevel && cover.solid) {
      // Hosted solid cover: stacked masonry with a dark outline and a lit cap; it blocks and can be climbed onto.
      const coverTop = broken ? cover.y + cover.height * 0.62 : cover.y;
      const coverHeight = cover.y + cover.height - coverTop;
      context.save();
      context.fillStyle = "#00000055";
      context.fillRect(cover.x - 6, cover.y + cover.height - 4, cover.width + 12, 6);
      context.fillStyle = palette.platform;
      context.fillRect(cover.x, coverTop, cover.width, coverHeight);
      context.fillStyle = palette.ground;
      context.globalAlpha = 0.55;
      context.fillRect(cover.x, coverTop + coverHeight * 0.5, cover.width, coverHeight * 0.5);
      context.globalAlpha = 1;
      context.fillStyle = palette.sky;
      const course = Math.max(14, Math.round(coverHeight / 3));
      for (let row = 0, y = coverTop + course; y < cover.y + cover.height - 4; row += 1, y += course) {
        context.fillRect(cover.x, y - 1, cover.width, 2);
        for (let x = cover.x + (row % 2 === 0 ? cover.width / 2 : cover.width / 4); x < cover.x + cover.width - 4; x += cover.width / 2) {
          context.fillRect(x - 1, y, 2, Math.min(course, cover.y + cover.height - y));
        }
      }
      context.fillRect(cover.x + cover.width / 3, coverTop, 2, Math.min(course, coverHeight));
      context.strokeStyle = "#05080b";
      context.lineWidth = 3;
      context.strokeRect(cover.x + 1.5, coverTop + 1.5, cover.width - 3, coverHeight - 3);
      if (!broken) {
        context.fillStyle = palette.accent;
        context.fillRect(cover.x - 3, coverTop - 2, cover.width + 6, 5);
      }
      context.restore();
    } else if (state.customLevel) {
      // Hosted soft cover (passable): a low drift you crouch behind, dashed edge to read as non-solid.
      const coverTop = broken ? cover.y + cover.height * 0.62 : cover.y;
      const coverHeight = cover.y + cover.height - coverTop;
      context.save();
      context.fillStyle = palette.platform;
      context.globalAlpha = 0.82;
      context.beginPath();
      context.moveTo(cover.x - 10, cover.y + cover.height);
      context.quadraticCurveTo(cover.x + cover.width * 0.15, coverTop - 6, cover.x + cover.width * 0.55, coverTop + 4);
      context.quadraticCurveTo(cover.x + cover.width * 0.95, coverTop + coverHeight * 0.2, cover.x + cover.width + 10, cover.y + cover.height);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
      context.strokeStyle = palette.accent;
      context.lineWidth = 2;
      context.setLineDash([8, 6]);
      context.stroke();
      context.restore();
    } else {
      context.save();
      context.globalAlpha = broken ? 0.28 : 0.78;
      roundedPanel(
        context,
        cover.x,
        broken ? cover.y + cover.height * 0.62 : cover.y,
        cover.width,
        broken ? cover.height * 0.38 : cover.height,
        5,
        `${palette.platform}dd`,
        `${palette.accent}77`,
      );
      context.restore();
    }
  }

  for (const hazard of state.world.hazards) {
    const assignment = environmentGameplayPropForGeometryId(
      mission.id,
      hazard.id,
      encounterRun,
    );
    const image = assignment
      ? environmentPropImage(assets, assignment.asset)
      : null;
    if (image && assignment) {
      drawEnvironmentGameplayProp(
        context,
        image,
        assignment.asset.role,
        hazard,
        0.88,
      );
    }
    if (
      hazard.x >= cameraX + VIEW_WIDTH || hazard.x + hazard.width <= cameraX ||
      hazard.y >= cameraY + VIEW_HEIGHT || hazard.y + hazard.height <= cameraY
    ) continue;
    const hazardPhase = hazardPhaseAt(hazard, state.elapsed);
    if (state.customLevel?.materials) {
      drawHuntCustomHazardBedV1(context, hazard, state.customLevel.materials.hazard ?? state.customLevel.materials.ledge,
        state.world.floorY, state.elapsed, hazardPhase);
    }
    if (hazardPhase === "inactive") continue;
    const hazardSignature: VisionSignature = /lava|heat-burst|steam-vent|abyssal-vent/.test(hazard.kind)
      ? { material: "fire", heat: hazard.kind === "lava" ? 1 : .86 }
      : /electrical|laser|nanite/.test(hazard.kind) ? { material: "technology", electrical: 1 }
      : /water|flood|wave|tidal|ice|whiteout/.test(hazard.kind) ? { material: "water" }
      : /flora|spore|mycelial|bloom/.test(hazard.kind) ? { material: "vegetation" } : { material: "terrain" };
    withVisionSignature(context, hazardSignature, () => drawWorldHazard(
      context,
      hazard,
      hazardPhase,
      state.elapsed,
      reducedMotion,
      hazard.kind === "whiteout" || hazard.kind === "ash-squall" || hazard.kind === "glass-storm"
        ? sampleWind(state.world.wind, state.elapsed, hazard.x).x
        : 0,
    ));
    if (state.customLevel && hazard.kind === "thin-ice") {
      // Hosted thin ice: a pale slab over dark water with bold fractures and a hazard edge.
      const slabTop = state.world.floorY - 12;
      context.save();
      context.fillStyle = "#06121c";
      context.fillRect(hazard.x, slabTop + 6, hazard.width, 14);
      context.globalAlpha = 0.78;
      context.fillStyle = "#cdeefa";
      context.fillRect(hazard.x, slabTop, hazard.width, 8);
      context.globalAlpha = 1;
      context.strokeStyle = "#0a2233";
      context.lineWidth = 2.5;
      context.beginPath();
      for (let crack = hazard.x + 18; crack < hazard.x + hazard.width - 10; crack += 46) {
        context.moveTo(crack, slabTop);
        context.lineTo(crack + 9, slabTop + 9);
        context.lineTo(crack + 4, slabTop + 20);
        context.moveTo(crack + 9, slabTop + 9);
        context.lineTo(crack + 24, slabTop + 6);
      }
      context.stroke();
      context.strokeStyle = palette.danger;
      context.lineWidth = 2;
      context.setLineDash([6, 6]);
      context.strokeRect(hazard.x + 1, slabTop - 3, hazard.width - 2, 24);
      context.setLineDash([]);
      context.font = "700 12px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillStyle = "#e8f7ff";
      context.fillText("GLACE MINCE", hazard.x + hazard.width / 2, slabTop - 10);
      context.restore();
    }
  }

  for (const effect of state.arsenal.activeEffects) {
    if (effect.kind !== "reveal") continue;
    const progress =
      1 - effect.remainingSeconds / Math.max(0.01, effect.durationSeconds);
    context.save();
    context.globalAlpha = 0.18 + (1 - progress) * 0.35;
    context.strokeStyle = palette.accent;
    context.lineWidth = 3;
    context.setLineDash([10, 12]);
    context.beginPath();
    context.arc(
      effect.origin.x,
      effect.origin.y,
      Math.max(20, effect.radiusPx * progress),
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.setLineDash([]);
    context.restore();
  }
  for (const trap of state.traps) {
    context.save();context.translate(trap.x,trap.y);
    const device = trap.mimicryV275, flying=device?.phase === "flying";
    if(flying&&!reducedMotion)context.rotate(device.flightElapsedSeconds*11*trap.facing);
    withVisionSignature(context,{material:"technology",heat:.12,electrical:trap.armed ? .7 : .15,predtech:1},()=>{
      if(!drawDeviceSpriteV275(context,assets.hunterGear[trap.kind],trap.kind === "snare"?38:30)){
        context.fillStyle="#263e3a";context.strokeStyle=palette.accent;context.lineWidth=2;
        context.beginPath();context.ellipse(0,0,12,6,0,0,Math.PI*2);context.fill();context.stroke();
      }
    });
    if(!flying){
      context.fillStyle=device?.phase === "arming"?"#ffd27f":trap.armed?"#91f8c4":"#435e55";
      context.fillRect(-2,-8,4,3);
      if((device?.playbackRemainingSeconds??0)>0){
        context.strokeStyle="#a0f1cf";context.lineWidth=1.5;context.globalAlpha=.6;
        const radius=reducedMotion?22:14+(state.elapsed*22)%20;
        context.beginPath();context.arc(0,-7,radius,Math.PI*1.1,Math.PI*1.9);context.stroke();
      }
    }
    context.restore();
  }
  for(const sensor of state.motionSensorsV275){
    context.save();context.translate(sensor.x,sensor.y);
    if(sensor.phase === "flying"&&!reducedMotion)context.rotate(sensor.flightElapsedSeconds*9);
    withVisionSignature(context,{material:"technology",heat:.1,electrical:sensor.phase === "active" ? .8 : .2,predtech:1},()=>{
      if(!drawDeviceSpriteV275(context,assets.hunterGear["motion-sensor"],32)){
        context.fillStyle="#25493e";context.fillRect(-10,-12,20,14);
      }
    });
    if(sensor.phase === "active"&&sensor.pulseInSeconds>.75){
      context.strokeStyle="#95e9db";context.globalAlpha=.45;context.beginPath();context.arc(0,-7,22,0,Math.PI*2);context.stroke();
    }
    context.restore();
  }
  if(state.player.maskOn)for(const mark of Object.values(state.motionRevealsV275)){
    if(mark.until<=state.elapsed)continue;
    context.save();context.translate(mark.x,mark.y);context.strokeStyle="#9bffe3";
    context.globalAlpha=Math.min(.85,(mark.until-state.elapsed)*.6);context.lineWidth=1.5;
    context.strokeRect(-18,-24,36,48);context.font="10px monospace";context.fillStyle="#c3ffed";
    context.textAlign="center";context.fillText("MOUVEMENT",0,-30);context.restore();
  }

  if (state.laserMineNetwork?.mines.length) drawWorldLaserMines(context, state.laserMineNetwork,
    laserMineWorldFor(state.world, state.brokenPillarIds, state.player.height), state.player.height,
    assets.hunterProducedArsenal, !state.energyWeaponsLocked && state.phase !== "dead" && state.phase !== "finished", state.elapsed);

  const showTracks = state.player.maskOn || state.scanPulse > 0;
  if (showTracks || !reducedMotion) {
    for (const track of state.tracks) {
      if (showTracks) drawObservedTrack(context, state, track, palette.accent);
      if (
        !reducedMotion && track.ownerId === "hunter" && track.material === "mud" &&
        track.x >= cameraX - 24 && track.x <= cameraX + VIEW_WIDTH + 24
      ) {
        drawMudFootstep(context, track.x, track.y, track.directionX, state.elapsed - track.createdAtSeconds);
      }
    }
  }
  if (state.scanPulse > 0) {
    for (const scent of state.scentNodes) {
      context.save();
      context.globalAlpha = scent.strength * 0.18;
      context.strokeStyle = palette.accent;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(scent.x, scent.y, scent.radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }
  }

  if (!state.customLevel && mission.id === "volcano-bad-blood" && CINDER_FALLEN_HUNTER_MARKER_V19) {
    const memorial = environmentPropImage(assets, CINDER_FALLEN_HUNTER_MARKER_V19);
    if (memorial) drawCinderFallenMarks(context, state, memorial, cameraX);
  }
  const heritageField = heritageFieldHuntsV152.get(state);
  if (heritageField?.active()) {
    const { x, y } = heritageField.marker;
    context.save();
    context.translate(x, y);
    roundedPanel(context, -22, -92, 44, 90, 6, "#151e26", "#ffd68b");
    context.fillStyle = "#ffd68b";
    context.fillRect(-2, -67, 4, 37);
    context.fillRect(-12, -55, 24, 4);
    context.font = "bold 13px sans-serif";
    context.textAlign = "center";
    context.fillText("LIGNÉE", 0, -101);
    context.restore();
  }
  // SYS-01 R4: a last-known biomask coordinate, not a live enemy locator.
  // It appears only after the actual reconnaissance stage and vanishes once
  // the Apex is scanned again. The player must physically cross the route.
  if (!state.customLevel && state.phase === "target" &&
      !state.boss.scanned && state.preyPreviousV1?.lastSeenR4 &&
      !state.wristcomp?.journal.some(entry => entry.id === OLD_PREY_EVIDENCE_ID_R4)) {
    const known = state.preyPreviousV1.lastSeenR4;
    const markerX = known.worldX + state.boss.width / 2;
    if (markerX >= cameraX - 90 && markerX <= cameraX + VIEW_WIDTH + 90) {
      const markerY = state.world.floorY - 40;
      const pulse = 0.6 + Math.sin(state.elapsed * 3.2) * 0.18;
      context.save();
      context.globalAlpha = pulse;
      context.strokeStyle = palette.accent;
      context.lineWidth = 2;
      context.setLineDash([4, 7]);
      context.beginPath();
      context.arc(markerX, markerY, 30, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = palette.accent;
      context.font = "700 11px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText("DERNIER CONTACT", markerX, markerY - 41);
      context.restore();
    }
  }

  if (state.phase === "tracking" || state.phase === "target") {
    for (const node of state.scanNodes) {
      if (node.scanned) continue;
      const pulse = 0.55 + Math.sin(state.elapsed * 4 + node.x) * 0.25;
      context.save();
      context.globalAlpha = pulse;
      context.strokeStyle = palette.accent;
      context.lineWidth = 2;
      context.setLineDash([5, 7]);
      context.beginPath();
      context.arc(node.x, node.y, 24, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      context.restore();
    }
  }

  for (const node of state.recoveryNodes) {
    if (node.recovered) continue;
    context.save();
    context.translate(node.x, node.y);
    context.rotate(state.elapsed * 0.35);
    context.fillStyle = palette.accent;
    context.fillRect(-13, -13, 26, 26);
    context.fillStyle = palette.sky;
    context.fillRect(-7, -7, 14, 14);
    context.restore();
  }

  const purgeSeconds = state.bossMechanics.missionId === "volcano-bad-blood" && !state.bossMechanics.purgeResolved
    ? state.bossMechanics.purgeSeconds
    : null;
  if (purgeSeconds !== null) {
    for (const consoleNode of state.purgeConsoleNodes) {
      context.save();
      context.translate(consoleNode.x, consoleNode.y);
      context.globalAlpha = consoleNode.recovered ? 0.3 : 1;
      roundedPanel(
        context,
        -20,
        -30,
        40,
        48,
        5,
        consoleNode.recovered ? "#314239" : "#4d1614",
        consoleNode.recovered ? "#79c99b" : "#ff594a",
      );
      context.fillStyle = consoleNode.recovered ? "#79c99b" : "#ff594a";
      context.fillRect(-12, -22, 24, 6);
      if (!consoleNode.recovered) {
        const seconds = String(Math.max(0, Math.ceil(purgeSeconds))).padStart(2, "0");
        if (assets.purgeGlyphAtlas) {
          for (let index = 0; index < seconds.length; index++) {
            context.drawImage(assets.purgeGlyphAtlas, Number(seconds[index]) * 52, 0, 52, 88,
              index * 11 - seconds.length * 5.5, -13, 11, 20);
          }
        } else {
          context.font = "700 13px monospace";
          context.textAlign = "center";
          context.fillText(seconds, 0, 2);
        }
      }
      context.font = "700 11px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText(
        consoleNode.recovered ? "COUPÉE" : "[E] PURGE",
        0,
        -38,
      );
      context.restore();
    }
  }

  if (!state.customLevel?.authoredScene && !state.reserveCaptureV2 && !state.boss.active && state.phase !== "extraction") {
    context.save();
    context.globalAlpha = 0.75;
    context.fillStyle = `${palette.danger}66`;
    context.fillRect(
      state.world.bossArena.x - 35,
      250,
      18,
      state.world.floorY - 250,
    );
    context.strokeStyle = palette.danger;
    context.setLineDash([10, 10]);
    context.strokeRect(
      state.world.bossArena.x - 45,
      240,
      38,
      state.world.floorY - 230,
    );
    context.setLineDash([]);
    context.restore();
  }

  // Hosted-level mount (homeworldHuntMountV1.ts), drawn before enemies so a charged hostile stays readable:
  // post stake, then the animal at its post or under the rider, sized from the hunter's standing height.
  if (state.customLevel?.mounts && state.mountV1) {
    const mountRide = state.mountV1;
    const rider = state.customLevel.mounts.rider;
    const look = HOMEWORLD_HUNT_MOUNT_TUNING_V1.sprite;
    if (mountRide.image === undefined) {
      mountRide.image = null;
      void loadImage(rider.sprite).then(image => { mountRide.image = image; if (state.mountV1) state.mountV1.image = image; });
    }
    const zone = state.customLevel.mounts.zones.find(item => item.id === mountRide.state.zoneId);
    const ridden = mountRide.state.phase !== "on-foot";
    if (zone) {
      context.save();
      context.fillStyle = "#3a2a1c";
      context.fillRect(zone.postX - 4, state.world.floorY - 96, 8, 96);
      context.fillStyle = "#c9a15a";
      context.fillRect(zone.postX - 14, state.world.floorY - 96, 28, 6);
      // No mount prompt while climbing: E cannot mount from a grip (stepHomeworldHuntMountV1 refuses it).
      if (!ridden && !state.player.climbing &&
        Math.abs(state.player.x + state.player.width / 2 - mountRide.state.mountX) <= HOMEWORLD_HUNT_MOUNT_TUNING_V1.postReach) {
        context.font = "700 17px system-ui, sans-serif";
        context.textAlign = "center";
        context.fillStyle = "rgba(8, 12, 16, 0.72)";
        context.fillRect(mountRide.state.mountX - 92, state.world.floorY - look.promptHeight - 20, 184, 28);
        context.fillStyle = "#f3e2b8";
        context.fillText(`[E] Monter ${rider.name}`, mountRide.state.mountX, state.world.floorY - look.promptHeight);
      }
      context.restore();
    }
    const image = mountRide.image;
    const facing = ridden ? state.player.facing : -1;
    const { bodyWidth, bodyHeight, spriteBottomY, flip } = homeworldHuntMountPoseV1(rider.mountId, {
      baseHeight: mountRide.baseHeight, hunterWidth: state.player.width,
      aspect: image && image.naturalWidth > 0 ? image.naturalHeight / image.naturalWidth : null,
      centreX: 0, groundY: ridden ? state.player.y + state.player.height : state.world.floorY, facing });
    context.save();
    context.translate(ridden ? state.player.x + state.player.width / 2 : mountRide.state.mountX, spriteBottomY);
    if (mountRide.state.phase === "charging") context.rotate(facing * 0.05);
    context.scale(flip ? -1 : 1, 1);
    if (image) context.drawImage(image, -bodyWidth / 2, -bodyHeight, bodyWidth, bodyHeight);
    else { context.fillStyle = "#4b3a2a"; context.fillRect(-bodyWidth / 2, -bodyHeight * 0.7, bodyWidth, bodyHeight * 0.5); }
    context.restore();
  }

  if (state.phase === "extraction") {
    drawHuntEffectV209(context, assets.huntEffectsV209.extraction,
      reducedMotion ? 0.5 : (state.elapsed * 0.8) % 1,
      state.world.extraction.x, state.world.floorY - 78, 156, reducedMotion ? 0.28 : 0.62);
    drawDropShipExtraction(context, state, mission, palette, assets);
  }

  if (
    state.bossDefeatedAt !== null &&
    (state.phase === "trophy" || state.phase === "extraction")
  ) {
    const corpseImage = assets.enemyV8[state.boss.archetype] ?? bossSprite(mission, assets);
    const corpseAlpha = state.phase === "trophy" ? 0.82 : 0.48;
    withVisionSignature(context, enemyVisionSignature(state.boss, state.elapsed, state.bossDefeatedAt), () => {
    const originalSkull = state.customLevel?.skullAnalogueV6?.skullId;
    if (originalSkull && drawTrophyWallCreatureV6(context, originalSkull,
      state.boss.x, state.boss.y, state.boss.width, state.boss.height,
      state.boss.facing < 0 ? -1 : 1, state.elapsed, "dead",
      state.phase === "trophy" ? 0.82 : 0.48)) {
      // Original full-body skeleton keeps the same collision and trophy position.
    } else if (mission.id === "swamp-hydra" && assets.adultHydra) {
      drawAdultHydra(context, assets.adultHydra, state.boss, state.elapsed,
        adultHydraCue(state.boss, state.elapsed, 0, state.bossDefeatedAt), corpseAlpha, reducedMotion);
    } else if (corpseImage) {
      if (ecologyV8EnemyForId(state.boss.archetype)?.singleSpriteV1) {
        const facing = ecologyV8EnemyForId(state.boss.archetype)!.singleSpriteV1!.facing;
        drawSprite(context, corpseImage, state.boss.x, state.boss.y + state.boss.height * .45,
          state.boss.width, state.boss.height * .55, (state.boss.facing * facing) as -1 | 1, corpseAlpha);
      } else if (ecologyV8EnemyForId(state.boss.archetype)) {
        drawEnemySheetFrame(
          context,
          corpseImage,
          5,
          state.boss.x,
          state.boss.y,
          state.boss.width,
          state.boss.height,
          state.boss.facing,
          corpseAlpha,
        );
      } else {
        context.save();
        context.globalAlpha = corpseAlpha;
        context.translate(
          state.boss.x + state.boss.width * 0.5,
          state.boss.y + state.boss.height - state.boss.width * 0.22,
        );
        context.rotate(Math.PI * 0.47);
        context.drawImage(
          corpseImage,
          -state.boss.width * 0.5,
          -state.boss.height * 0.5,
          state.boss.width,
          state.boss.height,
        );
        context.restore();
      }
    }
    });
  }

  if (!reducedMotion && state.bossDefeatedAt !== null) {
    const age = state.elapsed - state.bossDefeatedAt;
    if (age >= 0 && age < 0.85) {
      drawHuntEffectV209(context, assets.huntEffectsV209["mort-boss"], age / 0.85,
        state.boss.x + state.boss.width / 2, state.boss.y + state.boss.height / 2,
        Math.max(120, state.boss.height * 1.7), 0.85);
    }
  }

  if (state.phase === "trophy" && state.bossDefeatedAt !== null) {
    const pulse = 0.7 + Math.sin(state.elapsed * 5) * 0.25;
    const ritualCue =
      state.trophyRitual?.sequence[state.trophyRitual.cueIndex];
    context.save();
    context.globalAlpha = pulse;
    context.strokeStyle = palette.accent;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(
      state.boss.x + state.boss.width / 2,
      state.boss.y + state.boss.height - 52,
      38,
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.fillStyle = palette.accent;
    context.font = "700 14px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText(
      state.trophyExtracting && ritualCue
        ? `${trophyCueLabel(ritualCue)} · ${state.trophyRitual!.cueIndex + 1}/${state.trophyRitual!.sequence.length}`
        : "TROPHÉE [E]",
      state.boss.x + state.boss.width / 2,
      state.boss.y + state.boss.height - 104,
    );
    if (state.trophyExtracting && state.trophyRitual) {
      const ritualReady = state.trophyRitual.phase === "ready";
      const timing = trophyRitualMeterV112(state.trophyRitual,state.huntAccessibility?.ritualTiming);
      context.globalAlpha = 0.9;
      context.lineWidth = 6;
      context.strokeStyle = `${palette.sky}77`;
      context.beginPath();
      context.arc(
        state.boss.x + state.boss.width / 2,
        state.boss.y + state.boss.height - 52,
        49,
        -Math.PI / 2,
        Math.PI * 1.5,
      );
      context.stroke();
      context.strokeStyle =
        state.trophyRitual.mistakes > 1 ? palette.danger : palette.accent;
      context.beginPath();
      context.arc(
        state.boss.x + state.boss.width / 2,
        state.boss.y + state.boss.height - 52,
        49,
        -Math.PI / 2,
        -Math.PI / 2 + timing * Math.PI * 2,
      );
      context.stroke();
      context.font = "800 10px system-ui, sans-serif";
      context.fillText(
        ritualReady
          ? `OBSERVE · ${trophyRitualReadyRemaining(state.trophyRitual).toFixed(1)} S`
          : `${state.huntAccessibility?.ritualTiming==="unlimited"?"SANS LIMITE · ":""}ERREURS ${state.trophyRitual.mistakes}/${TROPHY_RITUAL_TIMING.maximumMistakes}`,
        state.boss.x + state.boss.width / 2,
        state.boss.y + state.boss.height - 122,
      );
    }
    context.restore();

    if (state.trophyExtracting) {
      const eased =
        state.trophyExtraction *
        state.trophyExtraction *
        (3 - 2 * state.trophyExtraction);
      const startX = state.boss.x + state.boss.width * 0.52;
      const startY = state.boss.y + state.boss.height - 66;
      const trophyCarry =
        appearance.userVariant ? solvePlayerRigFrame(state, state.player, undefined, undefined, appearance).anchors.trophyCarry
          : solvePlayerRigFrame(state, state.player).anchors.trophyCarry;
      const endX = trophyCarry.x + state.player.facing * 18;
      const endY = trophyCarry.y;
      const trophyX = startX + (endX - startX) * eased;
      const trophyY =
        startY + (endY - startY) * eased - Math.sin(eased * Math.PI) * 54;
      drawExtractingTrophyLayers(
        context,
        assets,
        {
          definitionId: mission.trophy.id,
          partId: mission.trophy.partId,
        },
        { x: trophyX, y: trophyY },
        state.player.facing,
        state.player.height / HUNTER_RIG_CANVAS.height,
        (1 - eased) * 0.65 * state.player.facing,
        state,
      );
    }
  }

  drawGuardianAdaptiveField(context, state, palette, reducedMotion);

  drawHuntRiteCorpsesV77(context,state,assets,'rear');
  drawFieldStashesV112(context,state.huntRites);

  // Hosted level escort (V1.1): hold zones, then the convoy, in the world.
  const customEscortV1 = state.customLevel?.escort;
  const customEscortStateV1 = state.customRuntimeV1?.escort;
  if (customEscortV1 && customEscortStateV1) {
    const holds = customEscortV1.holds;
    if (holds) {
      holds.points.forEach((pointX, index) => {
        if (pointX + holds.radius < cameraX - 60 || pointX - holds.radius > cameraX + VIEW_WIDTH + 60) return;
        const held = index < customEscortStateV1.holdIndex || customEscortStateV1.phase === "complete";
        const open = customEscortStateV1.phase === "holds" && index === customEscortStateV1.holdIndex;
        drawHuntCustomHoldZoneV1(context, pointX, holds.radius, state.world.floorY,
          held ? 1 : open ? huntEscortHoldProgressV1(customEscortStateV1, customEscortV1) : null,
          held ? "held" : open ? "open" : "closed", open && customEscortStateV1.underFire,
          `${holds.label} ${index + 1}`, state.elapsed);
      });
    }
    const convoy = customEscortV1.convoy;
    if (convoy && customEscortStateV1.convoyX > cameraX - 200 && customEscortStateV1.convoyX < cameraX + VIEW_WIDTH + 200) {
      drawHuntCustomConvoyV1(context, customEscortStateV1.convoyX, state.world.floorY, customEscortStateV1,
        convoy.integrity, convoy.label, reducedMotion ? 0 : state.elapsed);
    }
  }
  if (state.customLevel?.terrain?.primitives) {
    drawHuntTerrainPrimitivesBackV1(context, state.customLevel.terrain.primitives, state.customTerrainV1?.state ?? null,
      state.world.floorY, state.elapsed, reducedMotion, cameraX, cameraX + VIEW_WIDTH,
      state.customLevel.materials?.roof ?? state.customLevel.materials?.ledge ?? null);
  }
  if (state.customLevel?.authoredScene) drawHuntAuthoredSceneV1(context, state.customLevel.authoredScene,
    state.authoredRuntimeV1 ?? createHuntAuthoredRuntimeV1(), state.completedObjectives,
    assets.authoredSpritesV1 ?? {}, cameraX, VIEW_WIDTH, state.elapsed, reducedMotion);
  const customBossMotionV1 = state.customLevel?.bossMotion;
  if (customBossMotionV1 && state.customRuntimeV1?.bossPhase && state.boss.active && state.boss.alive) {
    drawHuntCustomBossUnderlayV1(context, state.boss, state.customRuntimeV1.bossPhase, customBossMotionV1.mode,
      state.world.floorY, reducedMotion ? 0 : state.elapsed);
  }
  // Enemies, boss and projectiles.
  const visibleEnemies = [
    ...state.enemies.filter(
      (enemy) => enemy.active && (enemy.alive || enemy.deathAnimation > 0 && !state.huntRites.corpses.some(c=>c.id===enemy.id)),
    ),
    ...(state.boss.active && (state.boss.alive || state.boss.authoredActorIdV1 && state.boss.deathAnimation > 0) ? [state.boss] : []),
    ...(state.reserveCaptureV2?.secure ? state.enemies.filter(enemy => !enemy.active && enemy.id === state.reserveCaptureV2!.config.actorId) : []),
  ];
  for (const enemy of visibleEnemies) {
    const authoredActor = authoredActorForV1(state, enemy);
    const v8Enemy = ecologyV8EnemyForId(enemy.archetype);
    const v7Enemy = enemyV7ForId(enemy.archetype);
    const sheetImage = v8Enemy
      ? (assets.enemyV8[v8Enemy.id] ?? null)
      : v7Enemy
        ? (assets.enemyV7[v7Enemy.id] ?? null)
        : null;
    const image = sheetImage ?? enemySprite(enemy, mission, assets);
    const telegraphAlpha =
      enemy.telegraph > 0 ? 0.72 + Math.sin(state.elapsed * 22) * 0.2 : 1;
    const alpha =
      telegraphAlpha *
      (enemy.boss ? Math.max(0.18, state.bossThermalVisibility) : 1);
    const signature = enemyVisionSignature(enemy, state.elapsed);
    if (enemy.boss) signature.mud = 1 - state.bossThermalVisibility;
    let renderedAsAdultHydraV276 = false;
    withVisionSignature(context, signature, () => {
    const captureProfile = state.reserveCaptureV2?.config.actorId === enemy.id
      ? reserveCaptureDefinitionV2(state.reserveCaptureV2.config.profileSource, state.reserveCaptureV2.config.profileDefinitionId) : null;
    const skullStudy = state.customLevel?.skullAnalogueV6?.skullId;
    if (authoredActor) {
      const sprite = authoredActorSpriteV1(authoredActor, enemy, state.elapsed);
      drawHuntAuthoredSpriteV1(context, sprite, assets.authoredSpritesV1?.[sprite.src], enemy.x + enemy.width / 2,
        enemy.y + enemy.height, enemy.height, enemy.facing, alpha * (enemy.alive ? 1 : clamp(enemy.deathAnimation / .85, 0, 1)));
    } else if (captureProfile && !['hunt-ecology-v8', 'hunt-legacy-v7', 'hunt-base'].includes(captureProfile.source) && assets.reserveCaptureArtV2) {
      drawReserveCaptureProfileV2(context, assets.reserveCaptureArtV2, captureProfile, enemy, state.elapsed, alpha);
    } else if (skullStudy && drawTrophyWallCreatureV6(context, skullStudy,
      enemy.x, enemy.y, enemy.width, enemy.height,
      enemy.facing < 0 ? -1 : 1, state.elapsed,
      !enemy.alive ? "dead" : enemy.telegraph > 0 ? "attack" :
      enemy.hitFlash > 0 ? "injured" : enemyAnimationFrame(enemy, state.elapsed) % 3 === 0 ? "idle" : "stride",
      alpha * (enemy.alive ? 1 : clamp(enemy.deathAnimation / 0.85, 0, 1)))) {
      // Study creatures use original modular anatomy rather than a false
      // photographically faithful film-prop body.
    } else if (enemy.boss && mission.id === "swamp-hydra" && assets.adultHydra) {
      renderedAsAdultHydraV276 = true;
      const windup = mission.boss.attacks.find(attack => attack.id === enemy.pendingAttackId)?.telegraphMs ?? 0;
      const cue = adultHydraCue(enemy, state.elapsed, windup / 1000, state.bossDefeatedAt);
      drawAdultHydra(context, assets.adultHydra, enemy, state.elapsed, cue,
        Math.max(0.18, state.bossThermalVisibility), reducedMotion);
    } else if (image && v8Enemy?.singleSpriteV1) {
      const aliveAlpha = alpha * (enemy.alive ? 1 : clamp(enemy.deathAnimation / .85, 0, 1));
      const breath = reducedMotion || !enemy.alive ? 0 : Math.sin(state.elapsed * (enemy.telegraph > 0 ? 14 : 5)) * 1.5;
      drawSprite(context, image, enemy.x, enemy.y - breath, enemy.width, enemy.height + breath,
        (enemy.facing * v8Enemy.singleSpriteV1.facing) as -1 | 1, aliveAlpha);
    } else if (image && sheetImage) {
      drawEnemySheetFrame(
        context,
        image,
        enemyAnimationFrame(enemy, state.elapsed),
        enemy.x,
        enemy.y,
        enemy.width,
        enemy.height,
        enemy.facing,
        alpha * (enemy.alive ? 1 : clamp(enemy.deathAnimation / 0.85, 0, 1)),
      );
    } else if (image) {
      drawSprite(
        context,
        image,
        enemy.x,
        enemy.y,
        enemy.width,
        enemy.height,
        enemy.facing,
        alpha,
      );
    } else {
      drawFallbackCharacter(
        context,
        enemy.x,
        enemy.y,
        enemy.width,
        enemy.height,
        enemy.boss ? mission.boss.color : palette.danger,
        enemy.facing,
      );
    }
    });
    if (state.reserveCaptureV2?.secure && enemy.id === state.reserveCaptureV2.config.actorId) {
      const captureProfile = reserveCaptureDefinitionV2(state.reserveCaptureV2.config.profileSource, state.reserveCaptureV2.config.profileDefinitionId)!;
      context.save(); context.strokeStyle = '#b7d7b4'; context.lineWidth = 2;
      if (captureProfile.sourcePhysical.waterOnly) {
        context.fillStyle = 'rgba(42,160,197,0.28)';
        context.fillRect(enemy.x - 4, enemy.y - 5, enemy.width + 8, enemy.height + 10);
      }
      context.strokeRect(enemy.x - 4, enemy.y - 5, enemy.width + 8, enemy.height + 10);
      for (let column = 0; column <= 4; column++) {
        const x = enemy.x + enemy.width * column / 4;
        context.beginPath(); context.moveTo(x, enemy.y); context.lineTo(enemy.x + enemy.width - (x - enemy.x), enemy.y + enemy.height); context.stroke();
      }
      context.beginPath(); context.moveTo(state.player.x + state.player.width / 2, state.player.y + state.player.height * .6);
      context.lineTo(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2); context.stroke();
      context.font = '12px monospace'; context.textAlign = 'center'; context.fillStyle = '#e0ecd0';
      context.fillText(captureProfile.sourcePhysical.waterOnly ? 'CAPSULE AQUATIQUE · 1/1' : captureProfile.bodyKind === 'synthetic' || captureProfile.bodyKind === 'flora' ? 'CONFINEMENT INTACT · 1/1' : 'PRISE VIVANTE · 1/1',
        enemy.x + enemy.width / 2, enemy.y - 14); context.restore();
    }
    if (enemy.boss && enemy.alive) {
      const centerX = enemy.x + enemy.width / 2;
      const centerY = enemy.y + enemy.height / 2;
      const size = Math.max(95, enemy.height * 1.4);
      if (enemy.telegraph > 0) {
        const attack = mission.boss.attacks.find(entry => entry.id === enemy.pendingAttackId);
        const medicalWarningV1 = state.playerTraumaEnabledV1 && !state.customLevel &&
          mission.id === PLAYER_ANATOMICAL_ATTACK_V1.missionId && attack?.id === PLAYER_ANATOMICAL_ATTACK_V1.attackId;
        const duration = Math.max(medicalWarningV1 ? PLAYER_ANATOMICAL_ATTACK_V1.telegraphSeconds : 0.12,
          (attack?.telegraphMs ?? 750) / 1000);
        drawHuntEffectV209(context, assets.huntEffectsV209["annonce-attaque"],
          reducedMotion ? 0.65 : 1 - enemy.telegraph / duration, centerX, centerY, size, 0.6 * alpha);
      }
      if (!reducedMotion && state.lastBossHitAtV209 !== undefined) {
        const age = state.elapsed - state.lastBossHitAtV209;
        if (age >= 0 && age < 0.32) {
          drawHuntEffectV209(context, assets.huntEffectsV209.impact, age / 0.32,
            centerX, centerY, size * 0.8, 0.78 * alpha);
        }
      }
    }

    if (enemy.weaponBurnV275) {
      const targetPart = enemy.weaponBurnV275.targetPart;
      const windup = mission.boss.attacks.find(attack => attack.id === enemy.pendingAttackId)?.telegraphMs ?? 0;
      const attachment = targetPart && renderedAsAdultHydraV276
        ? adultHydraBurnAttachmentV276(enemy, targetPart, state.elapsed,
            adultHydraCue(enemy, state.elapsed, windup / 1000, state.bossDefeatedAt), reducedMotion) : null;
      drawHuntWeaponBurnV276(context, enemy, { reducedMotion, alpha, attachment });
    }
    if (enemy.alive && (enemy.nettedUntilV275 ?? 0) > state.elapsed) drawHuntNetMeshV275(context,
      { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 }, enemy.width * 1.08, enemy.height * 0.95);
    const decoy = enemy.boss ? state.bossMechanics.audioDecoy : undefined;
    if (enemy.alive && decoy?.target && decoy.untilSeconds > state.elapsed) {
      context.save();
      context.fillStyle = palette.accent;
      context.font = "bold 12px monospace";
      context.textAlign = "center";
      context.fillText(
        `LEURRE · ${Math.ceil(decoy.untilSeconds - state.elapsed)} s`,
        enemy.x + enemy.width / 2,
        enemy.y - 15,
      );
      context.restore();
    }
    const discoverySignal=corpseDiscoveryReactionV112(state.ecosystem,enemy.id,state.elapsed);
    if(enemy.alive&&discoverySignal)drawDiscoverySignalV112(context,discoverySignal,
      enemy.x+enemy.width/2,enemy.y-23);
    if (enemy.alive && (enemy.hitFlash > 0 || enemy.scanned)) {
      context.strokeStyle =
        enemy.hitFlash > 0 ? "#ffffff" : `${palette.accent}cc`;
      context.lineWidth = enemy.boss ? 4 : 2;
      context.strokeRect(
        enemy.x - 4,
        enemy.y - 4,
        enemy.width + 8,
        enemy.height + 8,
      );
    }
    if (
      enemy.alive &&
      !enemy.boss &&
      (enemy.scanned || enemy.health < enemy.maxHealth)
    ) {
      context.fillStyle = "#090d0ccc";
      context.fillRect(enemy.x, enemy.y - 12, enemy.width, 5);
      context.fillStyle = palette.danger;
      context.fillRect(
        enemy.x,
        enemy.y - 12,
        enemy.width * clamp(enemy.health / enemy.maxHealth, 0, 1),
        5,
      );
    }
  }

  // Secondary claims remain physical objects in the world until their short
  // field rite succeeds. V18 uses compact transparent exports so this does not
  // pull the bestiary-only V17 cutouts into the Canvas runtime.
  const activeRegularDrop = state.regularTrophyDropId
    ? state.regularTrophyDrops.find(
        (drop) => drop.id === state.regularTrophyDropId,
      )
    : null;
  const regularDropTrophyCarry =
    appearance.userVariant ? solvePlayerRigFrame(state, state.player, undefined, undefined, appearance).anchors.trophyCarry
      : solvePlayerRigFrame(state, state.player).anchors.trophyCarry;
  for (const drop of state.regularTrophyDrops) {
    const source = trophyHarvestSourceForDrop(drop, state.enemies);
    if (!source) continue;
    const trophyPoint = trophyHarvestPoint(source);
    const isActive =
      state.trophyExtracting && activeRegularDrop?.id === drop.id;
    const eased = isActive
      ? state.trophyExtraction *
        state.trophyExtraction *
        (3 - 2 * state.trophyExtraction)
      : 0;
    const startX = trophyPoint.x;
    const startY = trophyPoint.y - 18;
    const trophyX = isActive
      ? startX + (regularDropTrophyCarry.x - startX) * eased
      : startX;
    const trophyY = isActive
      ? startY +
        (regularDropTrophyCarry.y - startY) * eased -
        Math.sin(eased * Math.PI) * 38
      : startY;
    const image = assets.enemyTrophies[drop.claim.definitionId] ?? null;
    const pulse = 0.72 + Math.sin(state.elapsed * 5 + drop.x * 0.01) * 0.18;

    context.save();
    context.globalAlpha = isActive ? 1 : pulse;
    context.strokeStyle = palette.accent;
    context.lineWidth = isActive ? 3 : 2;
    context.setLineDash(isActive ? [] : [5, 6]);
    context.beginPath();
    context.arc(trophyX, trophyY, isActive ? 38 : 34, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    if (image) {
      const trophySize = isActive ? 58 : 52;
      // V18's historic "skull" field also labels equipment. Keep that exact
      // object's artwork; the explicit anatomical rite owns human extraction.
      context.drawImage(
        image,
        trophyX - trophySize / 2,
        trophyY - trophySize / 2,
        trophySize,
        trophySize,
      );
    } else {
      context.translate(trophyX, trophyY);
      context.rotate(Math.PI / 4);
      context.fillStyle = palette.accent;
      context.fillRect(-10, -10, 20, 20);
    }
    context.restore();

    const nearby =
      !isActive && trophyHarvestInReach(state.player, trophyPoint, state.world.platforms);
    const ritualCue = isActive
      ? state.trophyRitual?.sequence[state.trophyRitual.cueIndex]
      : null;
    if (nearby || ritualCue) {
      context.save();
      context.fillStyle = palette.accent;
      context.font = "800 11px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText(
        ritualCue && state.trophyRitual
          ? `${trophyCueLabel(ritualCue)} · ${state.trophyRitual.cueIndex + 1}/${state.trophyRitual.sequence.length}`
          : `${drop.name.toUpperCase()} [E]`,
        isActive ? startX : trophyX,
        startY - 48,
        240,
      );
      if (isActive && state.trophyRitual) {
        const timing = trophyRitualMeterV112(state.trophyRitual,state.huntAccessibility?.ritualTiming);
        context.lineWidth = 5;
        context.strokeStyle =
          state.trophyRitual.mistakes > 1
            ? palette.danger
            : palette.accent;
        context.beginPath();
        context.arc(
          startX,
          startY,
          43,
          -Math.PI / 2,
          -Math.PI / 2 + timing * Math.PI * 2,
        );
        context.stroke();
        context.font = "800 9px system-ui, sans-serif";
        context.fillText(
          state.trophyRitual.phase === "ready"
            ? `OBSERVE · ${trophyRitualReadyRemaining(state.trophyRitual).toFixed(1)} S`
            : `${state.huntAccessibility?.ritualTiming==="unlimited"?"SANS LIMITE · ":""}ERREURS ${state.trophyRitual.mistakes}/${TROPHY_RITUAL_TIMING.maximumMistakes}`,
          startX,
          startY - 61,
        );
      }
      context.restore();
    }
  }

  if (customBossMotionV1?.mode === "swimming") {
    // The swimmer's water strips, in front of the actors: they hide its submerged body.
    const band = customBossMotionV1.waterBand ?? { x: state.world.bossArena.x, width: state.world.bossArena.width };
    const liveBoss = state.boss.active && state.boss.alive && state.customRuntimeV1?.bossPhase ? state.boss : null;
    for (const water of state.customLevel?.terrain?.waters ?? []) {
      if (water.x >= band.x + band.width || water.x + water.width <= band.x) continue;
      drawHuntCustomBossWaterOverlayV1(context, water, water.depth ?? 44, liveBoss,
        liveBoss ? state.customRuntimeV1?.bossPhase ?? null : null, state.world.floorY, state.elapsed, reducedMotion);
    }
  }
  if (state.reserveCaptureV2 && !state.reserveCaptureV2.secure &&
      reserveCaptureDefinitionV2(state.reserveCaptureV2.config.profileSource, state.reserveCaptureV2.config.profileDefinitionId)?.sourcePhysical.waterOnly) {
    for (const water of state.customLevel?.terrain?.waters ?? [])
      drawHuntCustomBossWaterOverlayV1(context, water, water.depth ?? 110, null, null, state.world.floorY, state.elapsed, reducedMotion);
  }
  if (state.customLevel?.terrain?.primitives) {
    drawHuntTerrainPrimitivesFrontV1(context, state.customLevel.terrain.primitives, state.world.floorY, state.elapsed,
      reducedMotion, cameraX, cameraX + VIEW_WIDTH, state.player.x + state.player.width / 2, state.customTerrainV1?.footDepth ?? 0,
      state.world.platforms, state.customTerrainV1?.state ?? null);
  }
  for (const projectile of state.projectiles) {
    if ((projectile.launchDelaySeconds ?? 0) <= 0) drawHunterProjectile(context, state, appearance, assets, projectile);
  }
  drawHuntBloodV270(context, state.goreParticles, { reducedGore: state.reducedGore, reducedMotion,
    wrapParticle: (particle, draw) => {
      const heat = particle.fluid === "synthetic" ? .34 : particle.fluid === "xenomorph" ? .26
        : particle.fluid === "flora" ? .2 : .72;
      // Optical emission is independent of heat; spilled blood is never Yautja technology.
      withVisionSignature(context, { material: "water", heat: .12 + (heat - .12) * Math.exp(-(particle.age ?? 0) / 6),
        electrical: 0, predtech: 0 }, draw);
    },
  });

  if (state.trophyVictory && !state.trophyVictory.complete) {
    const progress = clamp(
      state.trophyVictory.elapsedSeconds /
        state.trophyVictory.durationSeconds,
      0,
      1,
    );
    const centerX = state.player.x + state.player.width / 2;
    const centerY = state.player.y + state.player.height * 0.45;
    context.save();
    context.globalAlpha = 1 - progress * 0.45;
    context.strokeStyle = palette.accent;
    context.lineWidth = 3;
    context.setLineDash([8, 7]);
    context.beginPath();
    context.arc(centerX, centerY, 48 + progress * 95, 0, Math.PI * 2);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = palette.accent;
    context.font = "900 15px system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText("TROPHÉE REVENDIQUÉ", centerX, state.player.y - 18);
    context.restore();
  }

  // Chasseur assemblé en couches indépendantes.
  if (state.phase !== "dead" && state.phase !== "finished") {
    drawCanopyNavigationMarkersV112(context, currentCanopyNavigationV112(state).markers);
    drawPredatorLeapPreview(context, predatorLeapPreview(state), state.player.stamina);
  }
  const protectionV17 = boardingProtectionContextV17(state);
  drawBoardingCaptivesV17(context, state, assets.environmentProps, "ground", reducedMotion,
    protectionV17 ? actor => planBoardingCaptiveProtectionV17(actor, state.world, state.player, state.elapsed, protectionV17) : undefined);
  withVisionSignature(context, { material: "yautja" }, () => drawHuntCompanions(context, state, assets));
  withVisionSignature(context, { material: "fauna" }, () => drawHoundV147(context, state, assets.houndPortraitV147, assets.houndPortraitEntryV147, assets.huntSupportV1 ?? {}));
  const facePerformance = getHuntFacePerformance(state);
  const cloakFrame = sampleHunterCloak(state, {
    profile: selectedYautjaCloakProfile(appearance), cloaked: state.player.cloaked,
    now: state.elapsed, reduceMotion: reducedMotion,
  });
  const visibleCloakAmount = cloakDisturbanceRemaining(state) > 0
    ? Math.min(cloakFrame.cloakAmount, clamp(1 - HUNT_HONOR_CODE.cloakDisturbance.flickerAlpha - Math.sin(state.elapsed * 47) * 0.12, 0, 1))
    : cloakFrame.cloakAmount;
  for (const scout of Object.values(state.player.weaponMechanics?.scoutsV1 ?? {})) {
    if (scout) withVisionSignature(context, { material: HUNT_SCOUT_PROFILES_V1[scout.kind].technology ? "technology" : "fauna" },
      () => drawHuntScoutV1(context, assets.huntSupportV1 ?? {}, scout));
  }
  const cloakProfile = cloakFrame.profile;
  const boardingVisual = state.dropShip
    ? dropShipVisual(state.dropShip, state.world.extraction.x)
    : null;
  const hunterInsideShip =
    state.dropShip?.phase === "departure" ||
    state.dropShip?.phase === "complete" ||
    (state.dropShip?.phase === "boarding" &&
      (boardingVisual?.boardingProgress ?? 0) > 0.93);
  if (!hunterInsideShip) {
    // A rider sits on the saddle anchor (homeworldHuntMountV1.json `saddles`), drawn at standing height and
    // clipped just below the seat so the legs hang behind the mount's near flank.
    const seatedRiderV1 = state.customLevel?.mounts && state.mountV1 && state.player.height > state.mountV1.baseHeight
      ? state.mountV1 : undefined;
    const riderPoseV1 = seatedRiderV1 && state.customLevel?.mounts
      ? homeworldHuntMountPoseV1(state.customLevel.mounts.rider.mountId, { baseHeight: seatedRiderV1.baseHeight,
        hunterWidth: state.player.width,
        aspect: seatedRiderV1.image && seatedRiderV1.image.naturalWidth > 0
          ? seatedRiderV1.image.naturalHeight / seatedRiderV1.image.naturalWidth : null,
        centreX: state.player.x + state.player.width / 2, groundY: state.player.y + state.player.height,
        facing: state.player.facing })
      : null;
    if (riderPoseV1) {
      context.save();
      context.beginPath();
      context.rect(riderPoseV1.riderX - 600, riderPoseV1.clipY - 4000, 1200 + state.player.width, 4000);
      context.clip();
    }
    const renderedHunterState = riderPoseV1 && seatedRiderV1
      ? { ...state, player: { ...state.player, height: seatedRiderV1.baseHeight,
        x: riderPoseV1.riderX, y: riderPoseV1.riderY } } : state;
    const vision = effectiveVisionMode(getSessionVisionMode(state), state.player.maskOn);
    const cloakBounds = { x: renderedHunterState.player.x - renderedHunterState.player.width * 1.15, y: renderedHunterState.player.y - renderedHunterState.player.height * .6,
      width: renderedHunterState.player.width * 3.3, height: renderedHunterState.player.height * 1.85 };
    const suspension = currentHuntSuspensionV271(state);
    if (suspension) {
      // The admitted hang can start during the decloaking transition. Its
      // lateral hook must remain inside the same composite as the two hands.
      const left = Math.min(cloakBounds.x, suspension.anchor.x - 4);
      const top = Math.min(cloakBounds.y, suspension.anchor.y - 4);
      const right = Math.max(cloakBounds.x + cloakBounds.width, suspension.anchor.x + 4);
      const bottom = Math.max(cloakBounds.y + cloakBounds.height, suspension.anchor.y + 4);
      Object.assign(cloakBounds, { x: left, y: top, width: right - left, height: bottom - top });
    }
    compositeHunterCloak(unwrapVisionCanvasContext(context), {
      bounds: cloakBounds,
      profile: cloakProfile, amount: vision === "normal" ? visibleCloakAmount : 0, now: state.elapsed,
      reduceMotion: reducedMotion, rupture: facePerformance.cloakRupture,
      drawHunter(target) {
        const spectral = createVisionCanvasContext(target, vision);
        withVisionSignature(spectral, { material: "yautja", mud: 1 - state.mud.thermalVisibility }, () =>
          drawHunterLayered(spectral, renderedHunterState, loadout, appearance, assets, 1, reducedMotion, heavyWearV146, undefined, state));
      },
    });
    // A lens flash is emissive, including while the physical mask is camouflaged.
    if (assets.hunterMask && visibleCloakAmount > 0) {
      drawHuntMaskLenses(context, renderedHunterState, appearance, solvePlayerRigFrame(renderedHunterState), reducedMotion, visibleCloakAmount * .92, state);
    }
    if (riderPoseV1) context.restore();
    drawAimAssist(context, state, loadout, appearance);
    drawHuntFieldGadgetsV1(context, assets.huntSupportV1 ?? {}, state,
      solvePlayerRigFrame(state, state.player, undefined, undefined, appearance).anchors.handGrip);
    drawHuntScoutTargetV4(context, state);
    drawBoardingCaptivesV17(context, state, assets.environmentProps, "carried", reducedMotion);
  }
  // An attached body remains visible when the hunter finishes below its hook.
  // Work targets stay in the rear pass so the native hands/tools cover them.
  drawHuntRiteCorpsesV77(context,state,assets,'front');
  const meleePhaseLabel = huntMeleePhaseLabel(state.player.melee);
  if (!hunterInsideShip && meleePhaseLabel) {
    const meleeAttack = currentHuntMeleeAttack(state.player.melee);
    const centerX =
      state.player.x +
      state.player.width / 2 +
      state.player.melee.facing *
        Math.min(84, (meleeAttack?.reachPx ?? 108) * 0.48);
    const centerY = state.player.y + state.player.height * 0.48;
    const isRiposte = meleeAttack?.kind === "riposte";
    const riposteReady = state.player.melee.riposte !== null;
    context.save();
    if (state.player.melee.phase === "active") {
      context.strokeStyle =
        isRiposte ? "#81fbd0" :
        state.player.melee.comboIndex === 2 ? "#ffe29a" : "#e4fff5";
      context.lineWidth = state.player.melee.comboIndex === 2 ? 7 : 5;
      context.beginPath();
      context.arc(
        centerX,
        centerY,
        Math.min(76, 48 + (meleeAttack?.reachPx ?? 90) * 0.18),
        state.player.melee.facing < 0 ? Math.PI * 0.55 : -Math.PI * 0.45,
        state.player.melee.facing < 0 ? Math.PI * 1.45 : Math.PI * 0.45,
      );
      context.stroke();
    }
    context.fillStyle =
      riposteReady ? "#81fbd0" :
        state.player.melee.phase === "active" ? "#f4fff9" : "#a7c8bb";
    context.font = "800 10px system-ui, sans-serif";
    context.textAlign = "center";
    const comboSuffix =
      state.player.melee.actionKind === "light" &&
      state.player.melee.phase !== "idle"
        ? `  ${state.player.melee.comboIndex + 1}/3`
        : "";
    context.fillText(
      `${meleePhaseLabel}${comboSuffix}`,
      state.player.x + state.player.width / 2,
      state.player.y - 12,
    );
    context.restore();
  }


  if (state.scanPulse > 0) {
    const radius = (1 - state.scanPulse / 0.55) * 420;
    context.strokeStyle = `${palette.accent}cc`;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(
      state.player.x + state.player.width / 2,
      state.player.y + state.player.height / 2,
      radius,
      0,
      Math.PI * 2,
    );
    context.stroke();
  }
  if (state.sanctumPulse) drawSanctumPulse(context, state.sanctumPulse, state.elapsed, reducedMotion);
  if (state.wristcompTrackPulse) {
    const survey = WRISTCOMP_SCAN.tracks;
    const radius = reducedMotion ? survey.range : (1 - state.wristcompTrackPulse / survey.pulseSeconds) * survey.range;
    context.save();
    context.strokeStyle = "#a4fce4";
    context.globalAlpha = 0.8 * (state.wristcompTrackPulse / survey.pulseSeconds);
    context.lineWidth = 2;
    context.setLineDash([5, 6]);
    context.beginPath();
    context.arc(state.player.x + state.player.width / 2, state.player.y + state.player.height / 2, radius, 0, 2 * Math.PI);
    context.stroke();
    context.restore();
  }
  drawHuntPods(context, state, assets, cameraX, 'effect');
  drawEnvironmentDecorPass(
    context,
    state,
    mission,
    assets,
    "actor-occluder",
    cameraX,
  );
  // Host foreground plants belong to the campaign world; a hosted level brings its own look.
  if (mission.biome === "jungle" && !state.customLevel) {
    context.save();
    context.globalAlpha = 0.9;
    // Keep the initial spawn lane readable: the hunter starts at x=150 and
    // occupies x=150..222, while a foreground fern is 150 px wide. A fern at
    // x=120 therefore covered the complete modular rig before the first input.
    const fernPositions = worldScreenLayout.screens.map(
      (screen) => screen.startX + (screen.endX - screen.startX) * 0.28,
    );
    for (const x of fernPositions) {
      if (assets.foregroundFerns) {
        context.drawImage(assets.foregroundFerns, x, FLOOR_Y - 110, 150, 123);
      }
    }
    const reedPositions = worldScreenLayout.screens.map(
      (screen) => screen.startX + (screen.endX - screen.startX) * 0.68,
    );
    for (const x of reedPositions) {
      if (assets.foregroundReeds) {
        context.drawImage(assets.foregroundReeds, x, FLOOR_Y - 90, 112, 114);
      }
    }
    if (assets.foregroundVines) {
      for (const screen of worldScreenLayout.screens) {
        const x = screen.startX + (screen.endX - screen.startX) * 0.82;
        context.drawImage(assets.foregroundVines, x, -8, 178, 145);
      }
    }
    context.restore();
  }
  context.restore();

  // HUD labels and reticles retain their authored, accessible colours.
  context = unwrapVisionCanvasContext(context);
  const fieldPin = state.wristcomp?.pin;
  if (fieldPin) {
    const x = fieldPin.x - cameraX;
    const y = fieldPin.y - cameraY - 28;
    if (x >= 0 && x <= VIEW_WIDTH && y >= 0 && y <= VIEW_HEIGHT) {
      context.save();
      context.translate(x, y);
      context.beginPath();
      context.moveTo(0, -11);
      context.lineTo(9, 0);
      context.lineTo(0, 11);
      context.lineTo(-9, 0);
      context.closePath();
      context.fillStyle = "#10201e";
      context.fill();
      context.lineWidth = 3;
      context.strokeStyle = "#a4fce4";
      context.stroke();
      context.restore();
    }
  }

  // Canvas-only atmospheric overlays; actionable UI remains semantic DOM.
  if (state.player.cloaked) {
    context.fillStyle = `${palette.accent}0d`;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  if (state.scanPulse > 0) {
    context.fillStyle = `${palette.accent}12`;
    context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  const vignette = context.createRadialGradient(
    VIEW_WIDTH / 2,
    VIEW_HEIGHT / 2,
    VIEW_HEIGHT * 0.25,
    VIEW_WIDTH / 2,
    VIEW_HEIGHT / 2,
    VIEW_WIDTH * 0.68,
  );
  vignette.addColorStop(0, "transparent");
  vignette.addColorStop(1, "#00000099");
  context.fillStyle = vignette;
  context.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const activeSector = getWorldScreenAtX(
    worldScreenLayout,
    state.player.x + state.player.width / 2,
  );
  if (!state.customLevel) drawWorldSectorOverlay(
    context,
    activeSector,
    worldScreenLayout.screens.findIndex(({ id }) => id === activeSector.id),
    worldScreenLayout.screens.length,
    palette.accent,
  );
}

// ---------------------------------------------------------------------------
// Simulation and combat
// ---------------------------------------------------------------------------

function activeSurface(state: GameState, worldX: number): TrackSurface {
  for (let index = state.world.surfaces.length - 1; index >= 0; index -= 1) {
    const surface = state.world.surfaces[index];
    if (worldX >= surface.x && worldX <= surface.x + surface.width) {
      return surface;
    }
  }
  return state.world.surfaces[0];
}

interface AcheronHuntCues {
  impactUntil: number;
  plasmaUntil: number;
  detected: AcheronSignal | null;
  contactedEnemy: string | null;
  contactUntil: number;
}

const acheronCues = new WeakMap<GameState, AcheronHuntCues>();

function activeAcheronCues(state: GameState): AcheronHuntCues {
  const current = acheronCues.get(state);
  if (current) return current;
  const cues: AcheronHuntCues = {
    impactUntil: 0,
    plasmaUntil: 0,
    detected: null,
    contactedEnemy: null,
    contactUntil: 0,
  };
  acheronCues.set(state, cues);
  return cues;
}

function canAcheronObserveFlash(state: GameState, receiver: EnemyState, source: Vec2): boolean {
  const center = { x: receiver.x + receiver.width / 2, y: receiver.y + receiver.height / 2 };
  return distance(center, source) <= 920 &&
    !huntStructuralBarrierV94(center, source, state.world.platforms) &&
    calculateLineOfSightOcclusion(center, source,
      state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id))) < 0.72;
}

function detectAcheronHunter(
  state: GameState,
  receiver: EnemyState,
  energyObstructed: boolean,
): AcheronSignal | null {
  const cues = activeAcheronCues(state);
  const player = state.player;
  const plasmaEmission = Math.max(0, (cues.plasmaUntil - state.elapsed) / 2);
  const scanEmission = state.scanPulse > 0 ? 0.86 : state.wristcompTrackPulse ? 0.28 : 0;
  const signal = acheronReceivedSignal({
    receiver,
    hunter: player,
    grounded: player.grounded,
    speed: player.velocityX,
    recentImpact: Math.max(0, (cues.impactUntil - state.elapsed) / 0.42),
    directContact: cues.contactedEnemy === receiver.id && state.elapsed < cues.contactUntil,
    energyEmission: Math.max(plasmaEmission, scanEmission),
    energyObstructed,
    floorY: state.world.floorY,
    platforms: state.world.platforms,
  });
  if (signal && (!cues.detected || cues.detected.strength < signal.strength)) {
    cues.detected = signal;
  }
  return signal;
}

function emitNoise(
  state: GameState,
  kind: NoiseEvent["kind"],
  loudness: number,
  radius: number,
  position: Vec2,
  sourceId = "hunter",
): void {
  if (state.world.missionId === ACHERON_VACUUM_MISSION) return;
  const loadNoise = sourceId === "hunter" && (kind === "footstep" || kind === "landing")
    ? (state.fieldLoadV112?.noiseMultiplier ?? 1) : 1;
  state.noiseEvents.push({
    id: `noise-${state.nextSignalId++}`,
    sourceId,
    kind,
    x: position.x,
    y: position.y,
    loudness: clamp(loudness * loadNoise, 0, 1),
    radius: radius * loadNoise,
    createdAtSeconds: state.elapsed,
    durationSeconds: kind === "weapon" ? 1.4 : 0.8,
    highFrequency:
      kind === "weapon" ? 0.85 : kind === "landing" ? 0.3 : 0.5,
  });
}

function nearestActiveEnemy(
  state: GameState,
  point: Vec2,
  maximumRange: number,
): EnemyState | null {
  return (
    [
      ...state.enemies.filter((enemy) => enemy.alive && enemy.active),
      ...(state.boss.active && state.boss.alive ? [state.boss] : []),
    ]
      .map((enemy) => ({
        enemy,
        range: distance(point, {
          x: enemy.x + enemy.width / 2,
          y: enemy.y + enemy.height / 2,
        }),
      }))
      .filter(({ range }) => range <= maximumRange)
      .sort((left, right) => left.range - right.range)[0]?.enemy ?? null
  );
}

function trapPositionForEffect(
  state: GameState,
  event: GearEffectEvent,
): Vec2 {
  // This aimed net meets the actual source body, including a flying or large
  // animal. A nearby authored ground socket must not displace its impact.
  if (state.reserveCaptureV2 && event.gearId === 'netgun')
    return { x: clamp(event.target.x, 24, state.world.width - 24), y: clamp(event.target.y, state.world.minY ?? 0, state.world.floorY) };
  const trapKind = event.gearId === "audio-decoy" ? "audio-decoy" : "snare";
  const socket = state.world.trapSockets
    .filter((candidate) => candidate.allowed.includes(trapKind))
    .map((candidate) => ({
      candidate,
      range: distance(candidate, event.target),
    }))
    .filter(({ range }) => range <= 190)
    .sort((left, right) => left.range - right.range)[0]?.candidate;
  if (socket) return { x: socket.x, y: socket.y };
  return {
    x: clamp(event.target.x, 24, state.world.width - 24),
    y:
      event.gearId === "netgun"
        ? clamp(event.target.y, 80, state.world.floorY - 40)
        : state.world.floorY - 8,
  };
}

function revealWithinEffect(
  state: GameState,
  event: GearEffectEvent,
): number {
  let revealed = 0;
  for (const enemy of [
    ...state.enemies,
    ...(state.boss.active ? [state.boss] : []),
  ]) {
    const enemyCenter = {
      x: enemy.x + enemy.width / 2,
      y: enemy.y + enemy.height / 2,
    };
    if (
      enemy.alive &&
      enemy.active &&
      distance(event.origin, enemyCenter) <= event.radiusPx &&
      !enemy.scanned
    ) {
      enemy.scanned = true;
      state.scans += 1;
      revealed += 1;
    }
  }
  for (const node of state.scanNodes) {
    if (
      !node.scanned &&
      distance(event.origin, node) <= event.radiusPx
    ) {
      node.scanned = true;
      state.scans += 1;
      revealed += 1;
    }
  }
  return revealed;
}

function updateRevealEffects(state: GameState): void {
  let revealed = 0;
  for (const effect of state.arsenal.activeEffects) {
    if (effect.kind === "reveal") {
      revealed += revealWithinEffect(state, effect);
    }
  }
  if (revealed <= 0) return;
  queueSound(state, "scan");
  announce(
    state,
    `Capteur actif : ${revealed} nouvelle${
      revealed === 1 ? "" : "s"
    } signature${revealed === 1 ? "" : "s"}.`,
    1.6,
    "routine",
  );
}

function nativeFieldGadgetContextV1(state: GameState) {
  const context = buildHuntFieldGadgetContextV1(state);
  return { ...context, actor: { ...context.actor,
    interrupted: context.actor.interrupted || !!state.riteMenuCorpseId || state.trophyExtracting ||
      !!state.huntRites.carryingCorpseId || !!state.trophyVictory && !state.trophyVictory.complete ||
      state.dropShip?.phase === "boarding" || state.dropShip?.phase === "departure" } };
}

/** Commits contact, charge and scene effects in the same live simulation tick. */
function updateFieldGadgetsV1(state: GameState): void {
  if (!state.fieldGadgetsV1 || state.paused || state.phase === "dead" || state.phase === "finished") return;
  const context = nativeFieldGadgetContextV1(state);
  const result = stepArsenalFieldGadgetsV1(state.arsenal, state.fieldGadgetsV1, context);
  state.arsenal = result.arsenal;
  state.fieldGadgetsV1 = result.fieldGadgets;
  const applied = applyHuntFieldGadgetEventsV1(state, result.events);
  if (applied.noiseEvents.length) state.noiseEvents.push(...applied.noiseEvents);
  if (result.events.some(event => event.kind === "sampled")) queueSound(state, "scan");
  if (result.events.some(event => event.kind === "cleaned")) queueSound(state, "weapon-switch");
  if (result.message) announce(state, result.message, 2.4, "routine");
}

function huntMimicryAnchorsV275(state: GameState): MimicryAnchorV275[] {
  return state.huntRites.corpses.map(corpse => ({ id: corpse.id, x: corpse.x, y: corpse.y,
    available: !corpse.erased && !corpse.claimedBy && !corpse.protectedPrey &&
      corpse.id !== state.huntRites.carryingCorpseId }));
}

function huntDeviceWorldV275(state:GameState) {
  return {...state.world,platforms:[...state.world.platforms,
    ...state.world.covers.filter(cover=>!state.brokenPillarIds.has(cover.id) && (cover.solid || cover.protection>=.72))
      .map(cover=>({...cover,collision:"solid" as const,material:"metal" as const,noiseMultiplier:1,trackPersistence:0}))]};
}

function huntDeviceLineClearV275(state: GameState, from: {x:number;y:number}, to: {x:number;y:number}): boolean {
  return !huntStructuralBarrierV94(from, to, state.world.platforms) &&
    calculateLineOfSightOcclusion(from, to, state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id))) < .72;
}

function huntDeviceStateV276(state: GameState) {
  return { traps: state.traps, motionSensors: state.motionSensorsV275, arsenal: state.arsenal,
    audioEvents: state.mimicryAudioEventsV275 };
}

function huntDeviceContextV276(state: GameState) {
  const player = state.player;
  return { ownerId: "hunter", origin: { x: player.x + player.width / 2, y: player.y + player.height * .65 },
    alive: player.health > 0 && state.phase !== "dead" && state.phase !== "finished",
    grounded: player.grounded && !player.climbing,
    handsFree: !state.huntRites.carryingCorpseId && !state.huntRites.operation && !state.fieldGadgetsV1?.operation &&
      !state.trophyExtracting && !state.trophyCarried && !player.medicompTreatment && player.melee.phase === "idle" &&
      player.weaponChargeSeconds <= 0 && !currentHuntSuspensionV271(state) &&
      state.dropShip?.phase !== "boarding" && state.dropShip?.phase !== "departure",
    elapsedSeconds: state.elapsed,
    brokenCoverIds: [...state.brokenPillarIds],
    canReach: (from: Vec2, to: Vec2) => huntDeviceLineClearV275(state, from, to) };
}

/** A pause action still uses the actor's real position and physical permissions. */
function manageNativeHuntDeviceV276(state: GameState, deviceId: string, action: HuntDeviceActionV276): boolean {
  if (!state.paused || state.phase === "dead" || state.phase === "finished") return false;
  const result = manageHuntDeviceV276(huntDeviceStateV276(state), { deviceId, action }, huntDeviceContextV276(state));
  if (!result.ok) { announce(state, huntDeviceBlockerLabelV276(result.failure), 2.4); return false; }
  state.traps = result.state.traps; state.motionSensorsV275 = result.state.motionSensors;
  state.arsenal = result.state.arsenal; state.mimicryAudioEventsV275 = result.state.audioEvents;
  state.mimicryCaptionV275 = { label: action === "recover" ? "Dispositif récupéré · une charge restituée" : "Dispositif neutralisé", until: state.elapsed + 2.4 };
  return true;
}

/** Prepare and validate the physical placement before committing the slot debit. */
function deployHuntDeviceV275(state: GameState, slotIndex: 0 | 1,
  origin: {x:number;y:number}, requestedTarget: {x:number;y:number}): void {
  const slot = state.arsenal.slots[slotIndex], player = state.player;
  const kind = slot.gearId;
  if (kind !== "audio-decoy" && kind !== "snare" && kind !== "motion-sensor") return;
  const program = kind === "motion-sensor" ? null : state.mimicryProgramV275[kind];
  const placement = program?.placement ?? "throw";
  if (placement !== "throw" && (!player.grounded || player.climbing || state.huntRites.carryingCorpseId || state.huntRites.operation)) {
    announce(state, "Rejoins un appui stable et libère tes mains pour poser le dispositif.", 2.4); return;
  }
  const foot = { x: origin.x, y: player.y + player.height };
  let anchor: {corpseId:string;offsetX:number;offsetY:number} | null = null;
  let destination: {x:number;y:number} | null;
  if (placement === "corpse") {
    const corpse = huntMimicryAnchorsV275(state).filter(c => c.available && Math.hypot(c.x-foot.x,c.y-foot.y) <= 88 &&
      huntDeviceLineClearV275(state, origin, {x:c.x,y:c.y-12}))
      .sort((a,b) => Math.hypot(a.x-foot.x,a.y-foot.y)-Math.hypot(b.x-foot.x,b.y-foot.y))[0];
    if (!corpse) { announce(state, "Approche un corps disponible de ton côté du passage pour fixer le leurre.", 2.4); return; }
    if (state.traps.some(trap => trap.mimicryV275?.anchor?.corpseId === corpse.id)) {
      announce(state, "Un leurre est déjà fixé à cette proie.", 2); return;
    }
    anchor = {corpseId:corpse.id,offsetX:0,offsetY:-12};
    destination = {x:corpse.x,y:corpse.y-12};
  } else {
    const target = placement === "ground" ? {x:foot.x+player.facing*30,y:foot.y} : {
      x:origin.x+clamp(requestedTarget.x-origin.x,-460,460),
      y:clamp(requestedTarget.y,origin.y-260,state.world.floorY),
    };
    destination = mimicryLandingV275(huntDeviceWorldV275(state),target);
    if (!destination || placement === "ground" && (Math.abs(destination.y-foot.y)>18 || !huntDeviceLineClearV275(state,origin,destination))) {
      announce(state, "Aucun appui accessible pour ce dispositif ; vise une surface proche.", 2.4); return;
    }
  }
  const count = state.traps.filter(isMimicryTrapV275).filter(mimicryTrapActiveV275).length + state.motionSensorsV275.length;
  if (count >= MAX_MIMICRY_TRAPS_V275) { announce(state,"Douze dispositifs actifs : attends ou détruis un dispositif.",2); return; }
  const used = activateArsenalGearSlot(state.arsenal,slotIndex,{origin,aim:destination,targetId:null});
  if (!used.ok) { announce(state,used.failure === "depleted" ? "Charges épuisées." : "Dispositif en recharge.",1.6); return; }
  if (kind === "motion-sensor") {
    const result = createMotionDetectorV275({id:used.event.id,origin,destination,elapsedSeconds:state.elapsed,
      durationSeconds:used.event.durationSeconds,rangePx:GEAR_BY_ID[kind].rangePx,existingDeviceCount:count});
    if (!result.ok) { announce(state,"Déploiement du capteur refusé ; charge conservée.",2); return; }
    state.motionSensorsV275.push(result.device);
  } else {
    const result = createMimicryTrapV275({id:used.event.id,ownerId:"hunter",kind,origin,destination,
      facing:player.facing,elapsedSeconds:state.elapsed,configuration:program!,placement,anchor,
      availableClipIds:state.mimicryAvailableClipIdsV275,existingDeviceCount:count});
    if (!result.ok) { announce(state,"Son indisponible ou placement invalide ; charge conservée.",2); return; }
    state.traps.push(result.trap);
  }
  // The device owns its later pulses. No legacy circle or immediate lure at the hunter.
  state.arsenal = removeGearEffect(used.state,used.event.id);
  queueSound(state,"weapon-switch");
  announce(state,`${GEAR_BY_ID[kind].name} ${placement === "throw" ? "lancé" : "posé"} · ${used.state.slots[slotIndex].charges} charge(s).`,2,"routine");
}

function activateGearSlot(
  state: GameState,
  slotIndex: 0 | 1,
): void {
  if (state.paused || state.player.health <= 0 || state.phase === "dead" || state.phase === "finished") return;
  const player = state.player;
  const origin = {
    x: player.x + player.width / 2,
    y: player.y + player.height * 0.48,
  };
  const requestedTarget = player.aiming
    ? player.aimPoint
    : {
        x: origin.x + player.facing * 360,
        y: state.world.floorY - 18,
      };
  const slot = state.arsenal.slots[slotIndex];
  if (slot.gearId === "audio-decoy" || slot.gearId === "snare" || slot.gearId === "motion-sensor") {
    deployHuntDeviceV275(state,slotIndex,origin,requestedTarget); return;
  }
  if (isFieldGadgetV1(slot.gearId)) {
    const context = nativeFieldGadgetContextV1(state);
    const field = state.fieldGadgetsV1 ?? createFieldGadgetsV1(context.runId, context.missionId);
    if (context.suspended) return;
    const kind = slot.gearId === "wolf-trace-syringe" ? "sample" : "clean";
    const trace = nearestHuntFieldGadgetTraceV1(context, kind);
    if (!field.operation && !trace) {
      announce(state, kind === "sample" ? "Approche une trace fraîche et visible, biomask actif." :
        "Approche des restes accessibles ; récupère d’abord leur trophée.", 2.4);
      return;
    }
    const result = commandFieldGadgetV1(field, field.operation ? { kind: "cancel" } : { kind, targetId: trace!.id },
      { ...context, slots: [slot] });
    state.fieldGadgetsV1 = result.state;
    if (result.message) announce(state, result.message, 2.4);
    return;
  }
  if (state.fieldGadgetsV1?.operation) state.fieldGadgetsV1 = { ...state.fieldGadgetsV1, operation: null };
  const targetEnemy = nearestActiveEnemy(
        state,
        requestedTarget,
        Math.max(180, GEAR_BY_ID[slot.gearId].rangePx),
      );
  const arsenalBeforeDeploymentV275=state.arsenal;
  const result = activateArsenalGearSlot(state.arsenal, slotIndex, {
    origin,
    aim: targetEnemy
      ? {
          x: targetEnemy.x + targetEnemy.width / 2,
          y: targetEnemy.y + targetEnemy.height / 2,
        }
      : requestedTarget,
    targetId: targetEnemy?.id ?? null,
  });
  state.arsenal = result.state;
  if (!result.ok) {
    announce(
      state,
      result.failure === "depleted"
        ? `${GEAR_BY_ID[slot.gearId].name} : charges épuisées.`
        : `${GEAR_BY_ID[slot.gearId].name} : recharge en cours.`,
      1.6,
    );
    return;
  }

  const event = result.event;
  if(event.gearId === "netgun"){
    if(!fireHuntNetV275(state,event.origin,event.target,event.durationSeconds,event.rangePx,
      state.reserveCaptureV2 ? event.id : undefined)){
      state.arsenal=arsenalBeforeDeploymentV275;announce(state,"Aucun tir de filet possible ; charge conservée.",2);return;
    }
    state.arsenal=removeGearEffect(state.arsenal,event.id);
    queueSound(state,"netgun");announce(state,`Filet lancé · ${state.arsenal.slots[slotIndex].charges} charge(s).`,2,"routine");
    return;
  }
  if (event.kind === "reveal") {
    const revealed = revealWithinEffect(state, event);
    queueSound(state, "scan");
    announce(
      state,
      `${GEAR_BY_ID[event.gearId].name} : ${revealed} signature${
        revealed === 1 ? "" : "s"
      } révélée${revealed === 1 ? "" : "s"}.`,
      2.2,
      "routine",
    );
    return;
  }

  const trapKind =
    event.gearId === "audio-decoy"
      ? "audio-decoy"
      : "snare";
  const position = trapPositionForEffect(state, event);
  state.traps.push(
    createHuntTrap({
      id: event.id,
      ownerId: "hunter",
      kind: trapKind,
      position,
      facing: player.facing,
      concealment: trapKind === "snare" ? 0.82 : 0.4,
      durationSeconds: event.durationSeconds,
    }),
  );
  queueSound(
    state,
    trapKind === "snare" ? "snare" : "enemy-alert",
  );
  announce(
    state,
    `${GEAR_BY_ID[event.gearId].name} déployé · ${slot.charges - 1 < 0 ? 0 : result.state.slots[slotIndex].charges} charge(s).`,
    2,
    "routine",
  );
}

/** Projectile caller truncates its segment at the first wall/actor. */
function hitHuntDeviceV275(state: GameState, from: {x:number;y:number}, to: {x:number;y:number}): {x:number;y:number} | null {
  const devices = [
    ...state.traps.filter(isMimicryTrapV275).filter(trap=>mimicryTrapActiveV275(trap) && trap.mimicryV275.phase !== "flying"),
    ...state.motionSensorsV275.filter(device=>motionDetectorActiveV275(device) && device.phase !== "flying"),
  ];
  const hit = devices.map(device=>({device,time:sweptProjectileImpactTime(from,to,3,
    {x:device.x-12,y:device.y-10,width:24,height:16})})).filter(item=>item.time !== null)
    .sort((a,b)=>a.time!-b.time!)[0];
  if (!hit) return null;
  state.traps = state.traps.flatMap(trap=>trap.id === hit.device.id && isMimicryTrapV275(trap)
    ? [] : [trap]);
  state.motionSensorsV275 = state.motionSensorsV275.filter(device=>device.id !== hit.device.id);
  state.mimicryAudioEventsV275 = state.mimicryAudioEventsV275.filter(event=>event.deviceId !== hit.device.id);
  state.arsenal = removeGearEffect(state.arsenal,hit.device.id);
  const impact={x:from.x+(to.x-from.x)*hit.time!,y:from.y+(to.y-from.y)*hit.time!};
  state.mimicryCaptionV275={label:"Dispositif neutralisé",until:state.elapsed+1.6};
  return impact;
}

function updateHuntTraps(state: GameState, delta: number): void {
  if (state.paused || delta <= 0 || state.phase === "dead" || state.phase === "finished") return;
  const targets = [...state.enemies.filter(enemy => enemy.active), ...(state.boss.active ? [state.boss] : [])];
  const targetPoints = targets.map(enemy => ({ id: enemy.id, kind: enemy.kind,
    x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, alive: enemy.alive,
    speed: Math.abs(enemy.velocityX),
    trapResistance: enemy.boss ? .82 : enemy.kind === "beast" ? .48 : enemy.kind === "yautja" ? .62 : .22 }));
  const deviceWorld=huntDeviceWorldV275(state);
  const flightCollision = (from: {x:number;y:number},to: {x:number;y:number}) => mimicryFlightCollisionV275(from,to,deviceWorld);
  state.motionRevealsV275 = Object.fromEntries(Object.entries(state.motionRevealsV275).filter(([,mark]) => mark.until > state.elapsed));
  state.motionSensorsV275 = state.motionSensorsV275.flatMap(device => {
    if(device.phase !== "flying"){
      if(!motionDetectorActiveV275(device))return [];
      const fallingDelta=Math.min(delta,Math.max(0,state.elapsed-device.lastSteppedAtSeconds));
      if(fallingDelta === 0)return [device];
      const settling=settleDeviceV275(device,fallingDelta,deviceWorld);
      if(settling.lost)return [];
      if(settling.falling){
        const falling={...cloneMotionDetectorV275(device),...settling.position,lastSteppedAtSeconds:state.elapsed};
        if(device.phase === "active"){
          falling.remainingSeconds=Math.max(0,device.remainingSeconds-fallingDelta);
          falling.pulseInSeconds=Math.max(0,device.pulseInSeconds-fallingDelta);
          if(falling.remainingSeconds === 0)return [];
        }else{
          falling.phase="arming";falling.armingRemainingSeconds=.45;
        }
        // A live detector retains its consumed pulse ledger during a fall.
        return [falling];
      }
    }
    const result = stepMotionDetectorV275(device,{deltaSeconds:delta,elapsedSeconds:state.elapsed,targets:targetPoints,
      flightCollision,canDetect:(source,target) => huntDeviceLineClearV275(state,source,target)});
    for (const detected of result.detections) state.motionRevealsV275[detected.targetId] = {x:detected.x,y:detected.y,until:detected.revealedUntil};
    return motionDetectorActiveV275(result.device) ? [result.device] : [];
  });
  const anchors = huntMimicryAnchorsV275(state), next: HuntTrap[] = [];
  for (const trap of state.traps) {
    const programmable = isMimicryTrapV275(trap);
    if(programmable && trap.mimicryV275.phase !== "flying" && trap.mimicryV275.placement !== "corpse" && !trap.targetId){
      if(!mimicryTrapActiveV275(trap))continue;
      const fallingDelta=Math.min(delta,Math.max(0,state.elapsed-trap.mimicryV275.lastSteppedAtSeconds));
      if(fallingDelta === 0){next.push(trap);continue;}
      const settling=settleDeviceV275(trap,fallingDelta,deviceWorld);
      if(settling.lost)continue;
      if(settling.falling){
        const falling=cloneMimicryTrapV275(trap);Object.assign(falling,settling.position);
        const playback=falling.mimicryV275;
        if(trap.armed || playback.pulseSerial > 0){
          falling.remainingSeconds=Math.max(0,trap.remainingSeconds-fallingDelta);
          if(falling.remainingSeconds === 0)continue;
        }
        if(playback.pulseSerial > 0){
          // Never rewind an emitted call to first arming: that invalidates the
          // checkpoint phase and can replay a voice after a support disappears.
          playback.playbackRemainingSeconds=Math.max(0,playback.playbackRemainingSeconds-fallingDelta);
          playback.nextPulseInSeconds=Math.max(0,playback.nextPulseInSeconds-fallingDelta);
          if(playback.playbackRemainingSeconds === 0){
            if(falling.kind === "audio-decoy" && playback.configuration.trigger !== "repeat")continue;
            playback.phase="armed";
          }
        }else if(playback.phase === "arming"){
          falling.armed=false;playback.armingRemainingSeconds=.55;
        }
        playback.lastSteppedAtSeconds=state.elapsed;
        next.push(falling);continue;
      }
    }
    const stepped: ReturnType<typeof stepHuntTrap> & {audio?:MimicryTrapAudioV275|null} = programmable ? stepMimicryTrapV275(trap,{deltaSeconds:delta,elapsedSeconds:state.elapsed,
      targets:targetPoints,anchors,flightCollision,canTrigger:(device,target) => huntDeviceLineClearV275(state,device,target)})
      : stepHuntTrap(trap,targetPoints,delta,state.elapsed);
    if (stepped.noise && state.world.missionId !== ACHERON_VACUUM_MISSION) state.noiseEvents.push(stepped.noise);
    if (stepped.audio && state.world.missionId !== ACHERON_VACUUM_MISSION) {
      state.mimicryAudioEventsV275.push(stepped.audio);
      if (Math.hypot(stepped.audio.x-state.player.x,stepped.audio.y-state.player.y) <= 460)
        state.mimicryCaptionV275 = {label:`Leurre · ${mimicryClipV275(stepped.audio.clipId)?.label ?? "Appel"}`,
          until:state.elapsed+Math.min(4,stepped.audio.playbackSeconds)};
    }
    if (stepped.restrainedTargetId) {
      const enemy = targets.find(candidate => candidate.id === stepped.restrainedTargetId);
      if (enemy) {
        enemy.restrainedUntil = Math.max(enemy.restrainedUntil,state.elapsed+stepped.restraintSeconds);
        enemy.velocityX = 0;
        // Pre-projectile checkpoints retain their actual paid, physical trap.
        // New netgun shots reach the source witness only at projectile impact.
        const capture = state.reserveCaptureV2;
        if (trap.kind === 'netgun' && capture && enemy.id === capture.config.actorId && enemy.alive && enemy.health > 0) {
          const nextCapture = recordHuntCaptureNetV2(capture, { trapId: trap.id, tick: huntCaptureTickV2(state.elapsed),
            expiresTick: huntCaptureTickV2(state.elapsed + stepped.restraintSeconds), targetHealth: enemy.health,
            targetMaxHealth: enemy.maxHealth, x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 });
          if (nextCapture) state.reserveCaptureV2 = nextCapture;
        }
        announce(state,`${enemy.boss ? "Cible Apex" : "Proie"} entravée pendant ${stepped.restraintSeconds.toFixed(1)} s.`,2);
      }
      state.arsenal = removeGearEffect(state.arsenal,trap.id);
    }
    if (isMimicryTrapV275(stepped.trap) ? mimicryTrapActiveV275(stepped.trap) : stepped.trap.armed && stepped.trap.remainingSeconds > 0)
      next.push(stepped.trap);
    else state.arsenal = removeGearEffect(state.arsenal,trap.id);
  }
  state.traps = next;
}

function updateHuntSignals(
  state: GameState,
  mission: MissionDefinition,
  delta: number,
): void {
  const player = state.player;
  const centerX = player.x + player.width / 2;
  const footY = player.y + player.height;
  const surface = activeSurface(state, centerX);
  const heatIntensity = mission.biome === "volcano" ? 0.9 : 0;
  state.mud = stepMudState(state.mud, {
    deltaSeconds: delta,
    mudDepth: surface.mudDepth,
    inWater: surface.material === "water",
    heatIntensity,
    speedRatio: clamp(Math.abs(player.velocityX) / 300, 0, 1),
  });

  const inVacuum = mission.id === ACHERON_VACUUM_MISSION;
  if (inVacuum) {
    state.scentNodes = [];
    state.noiseEvents = [];
    activeAcheronCues(state).detected = null;
  } else {
    state.scentNodes = [
      ...advanceScentField(
        state.scentNodes,
        delta,
        (x) => sampleWind(state.world.wind, state.elapsed, x),
        surface.scentRetention,
      ),
    ].slice(-80);
    state.noiseEvents = state.noiseEvents.filter(
      (noise) => state.elapsed - noise.createdAtSeconds <= noise.durationSeconds,
    ).slice(-48);
  }
  state.tracks = [
    ...(ageTracks(
      state.tracks,
      state.elapsed,
    ) as readonly ObservedTrackMark[]),
  ].slice(-240);

  if (
    player.grounded &&
    Math.abs(player.velocityX) > 28 &&
    (Math.abs(centerX - state.lastTrackX) >= 30 ||
      state.elapsed - state.lastTrackAt >= 0.38)
  ) {
    if (surface.footprintPersistenceSeconds > 0) {
      const strideIndex = state.nextSignalId;
      const mark = createTrackMark({
        id: `track-${state.nextSignalId++}`,
        sourceId: "hunter",
        position: { x: centerX, y: footY },
        facing: player.facing,
        velocityX: player.velocityX,
        elapsedSeconds: state.elapsed,
        surface,
        mud: state.mud,
      });
      state.tracks.push({
        ...mark,
        ownerId: "hunter",
        ownerLabel: "Chasseur",
        ownerSpecies: "hunter",
        strideIndex,
      });
    }
    emitNoise(
      state,
      "footstep",
      clamp(
        surface.baseNoise + Math.abs(player.velocityX) / 780,
        0.08,
        1,
      ),
      170 + surface.baseNoise * 360,
      { x: centerX, y: footY },
    );
    queueSound(state, "footstep");
    state.lastTrackX = centerX;
    state.lastTrackAt = state.elapsed;
  }

  if (!inVacuum && state.elapsed >= state.nextScentAt) {
    state.scentNodes.push(
      createScentNode({
        id: `scent-${state.nextSignalId++}`,
        sourceId: "hunter",
        position: {
          x: centerX,
          y: player.y + player.height * 0.55,
        },
        strength:
          (player.cloaked ? 0.38 : 0.62) * state.mud.scentMultiplier,
        radius: 85,
        lifetimeSeconds: 9 + surface.scentRetention * 9,
      }),
    );
    state.nextScentAt = state.elapsed + 0.42;
  }

  let activeHazardDamage = 0;
  for (const hazard of state.world.hazards) {
    if (
      !isHazardActive(hazard, state.elapsed) ||
      !overlaps(player, hazard)
    ) {
      continue;
    }
    activeHazardDamage += hazard.damagePerSecond;
    if (hazard.revealsCloak && player.cloaked) {
      forceDecloak(state, /flash-flood|tidal-surge|rogue-wave/.test(hazard.kind) ? "water" : "damage");
      announce(state, "Le danger environnemental révèle le camouflage.", 1.8);
    }
    if (
      hazard.noisePerSecond > 0 &&
      Math.floor(state.elapsed) !== Math.floor(state.elapsed - delta)
    ) {
      emitNoise(
        state,
        "hazard",
        hazard.noisePerSecond,
        260 + hazard.noisePerSecond * 320,
        { x: centerX, y: footY },
      );
    }
  }
  const extractionProtected = trophyExtractionProtected(state);
  state.environmentDamage = extractionProtected
    ? 0
    : state.environmentDamage + activeHazardDamage * delta;
  if (
    !extractionProtected &&
    state.environmentDamage >= 1 &&
    player.invulnerability <= 0
  ) {
    const damage = state.environmentDamage;
    state.environmentDamage = 0;
    hurtPlayer(state, damage, mission);
  } else if (activeHazardDamage <= 0) {
    state.environmentDamage = Math.max(0, state.environmentDamage - delta * 3);
  }
}

/** Emit a persistent, identified footprint for every moving prey. */
function emitEnemyFootprint(state: GameState, enemy: EnemyState): void {
  // Authored species have no reviewed footprint anatomy in the legacy atlas.
  // Their placed observation sites supply evidence without labelling Yautja tracks as Amengi.
  if (enemy.authoredActorIdV1) return;
  if (!enemy.alive || !enemy.active || Math.abs(enemy.velocityX) < 20) return;
  const centerX = enemy.x + enemy.width / 2;
  const spacing = enemy.kind === "beast" ? 42 : 34;
  const interval = enemy.kind === "beast" ? 0.32 : 0.42;
  if (
    Math.abs(centerX - enemy.lastTrackX) < spacing &&
    state.elapsed - enemy.lastTrackAt < interval
  ) {
    return;
  }
  const surface = activeSurface(state, centerX);
  if (surface.footprintPersistenceSeconds <= 0) return;
  const strideIndex = state.nextSignalId;
  const mark = createTrackMark({
    id: `track-${enemy.id}-${state.nextSignalId++}`,
    sourceId: enemy.id,
    position: { x: centerX, y: enemy.y + enemy.height },
    facing: enemy.facing,
    velocityX: enemy.velocityX,
    elapsedSeconds: state.elapsed,
    surface,
    mud: {
      coating: clamp(
        surface.mudDepth * (enemy.kind === "beast" ? 0.72 : 0.5),
        0,
        1,
      ),
      wetness: surface.material === "water" ? 0.8 : surface.mudDepth,
      thermalVisibility: 1,
      cloakShimmer: 0,
      footprintMultiplier:
        enemy.kind === "beast" ? 0.92 : enemy.kind === "yautja" ? 0.72 : 0.58,
      scentMultiplier: 1,
    },
  });
  state.tracks.push({
    ...mark,
    lifetimeSeconds:
      mark.lifetimeSeconds *
      (enemy.kind === "beast" ? 1.24 : enemy.kind === "yautja" ? 1.12 : 1),
    intensity: clamp(
      mark.intensity *
        (enemy.kind === "beast" ? 1.25 : enemy.kind === "yautja" ? 1.1 : 0.95),
      0,
      1,
    ),
    ownerId: enemy.id,
    ownerLabel:
      state.customLevel?.roster?.speciesLabels?.[enemy.archetype] ??
      ecologyV8EnemyForId(enemy.archetype)?.name ??
      enemyV7ForId(enemy.archetype)?.name ??
      enemy.archetype,
    ownerSpecies: enemy.kind,
    strideIndex,
  });
  if (state.tracks.length > 240) state.tracks.splice(0, state.tracks.length - 240);
  enemy.lastTrackX = centerX;
  enemy.lastTrackAt = state.elapsed;
}

function trophyExtractionProtected(state: GameState): boolean {
  return isTrophyExtractionProtected({
    phase: state.phase,
    trophySecured: state.trophyClaim !== null,
    victoryPoseActive: Boolean(
      state.trophyVictory && !state.trophyVictory.complete,
    ),
    dropShipPhase: state.dropShip?.phase ?? null,
  });
}

function hurtPlayer(
  state: GameState,
  amount: number,
  mission: MissionDefinition,
  incomingXOrPressure: number | boolean = false,
  authoredAttackIdV1?: string,
): void {
  // The legacy boolean denotes continuous decompression; directional weapon hits supply a coordinate.
  const continuousPressureV13 = incomingXOrPressure === true;
  const incomingX = typeof incomingXOrPressure === "number" ? incomingXOrPressure : undefined;
  const player = state.player;
  const healthBeforeV1 = player.health;
  let shieldAbsorbedV1 = false;
  if (
    !Number.isFinite(amount) || amount <= 0 ||
    (!continuousPressureV13 && player.invulnerability > 0) ||
    state.phase === "dead" ||
    trophyExtractionProtected(state)
  ) {
    return;
  }
  if (incomingX !== undefined && player.weaponMechanics?.shieldRemainingSeconds) {
    const block = resolveWeaponShieldBlock(player.weaponMechanics, amount, player.energy,
      player.x + player.width / 2, player.facing, incomingX);
    player.weaponMechanics = block.state;
    player.energy = block.energy;
    shieldAbsorbedV1 = block.blocked;
    amount = block.damage;
    if (block.overloaded) announce(state, "Bouclier surchargé : garde rompue.", 1.5);
    else if (block.blocked) queueSound(state, "slash");
    if (amount <= 0) return;
  }
  const crackedV146 = heavyHitPieceV146(amount, player.maxHealth, state.heavyWearHitsV146?.length ?? 0,
    piece => armorWearPieceIsWornV172(piece, state.harvestArmorIdV112, player.maskOn));
  if (crackedV146) state.heavyWearHitsV146 = [...(state.heavyWearHitsV146 ?? []), crackedV146];
  player.health -= amount;
  state.goreParticles = appendHuntBloodV270(state.goreParticles, createHuntBloodBurstV270({
    x: player.x + player.width * .5, y: player.y + player.height * .48,
    width: player.width, height: player.height, source: "yautja", intensity: "hit",
    seed: Math.round(state.elapsed * 1000 + state.damageTaken * 13), direction: player.facing,
    reducedGore: state.reducedGore, reducedMotion: state.reducedMotionV270,
  }));
  if(state.huntRites?.carryingCorpseId)state.huntRites={...state.huntRites,carryingCorpseId:null};
  if (!continuousPressureV13) player.invulnerability = 0.55;
  forceDecloak(state, "damage");
  state.damageTaken += amount;
  if (state.trophyExtracting) {
    state.trophyExtracting = false;
    state.trophyExtraction = 0;
    state.trophyRitual = null;
    state.regularTrophyDropId = null;
  }
  if (state.screenShakeEnabled) {
    state.screenShake = Math.min(18, 6 + amount * 0.24);
  }
  announce(state, `Impact subi : -${Math.round(amount)} intégrité`, 1.4);
  queueSound(state, "hit");
  triggerHuntFaceCue(state, "pain", state.elapsed);
  queueSound(state, "yautja-pain");
  if (player.medicompTreatment) interruptPlayerMedicomp(state);

  if (player.health > 0) return;
  if (!state.secondWindUsed && player.medicomps > 0) {
    state.secondWindUsed = true;
    player.medicomps -= 1;
    player.health = player.maxHealth * 0.3;
    player.energy = Math.max(player.energy, player.maxEnergy * 0.2);
    player.invulnerability = 2;
    addHonor(
      state,
      "second-wind",
      "Soin d’urgence au médicomp",
      0,
      "objective",
    );
    announce(state, "SECOND WIND — le Medicomp te maintient dans la chasse.", 4);
    if (!state.playerAnatomicalTraumaV1) {
      const observed = observePlayerAnatomicalTraumaV1({ enabled: state.playerTraumaEnabledV1,
        customLevel: !!state.customLevel, missionId: mission.id, attackId: authoredAttackIdV1,
        encounterRun: Number(state.huntRites.runId.slice(mission.id.length + 1)), mode: state.playerInjuryModeV1,
        elapsed: state.elapsed, healthBefore: healthBeforeV1, appliedDamage: amount, maxHealth: player.maxHealth,
        shieldAbsorbed: shieldAbsorbedV1, secondWindTriggered: true });
      if (observed) {
        state.playerAnatomicalTraumaV1 = observed;
        announce(state, observed.severity === "severed"
          ? "Bras d’arme perdu — assistance du médicomp active. Reconstruction gratuite au retour."
          : "Bras d’arme gravement blessé — actions essentielles préservées. Soins gratuits au retour.", 5);
      }
    }
    return;
  }

  player.health = 0;
  delete player.medicompTreatment;
  state.phase = "dead";
  hunterDeathVisionAtV269.set(state, state.elapsed);
  state.paused = true;
  forceDecloak(state);
  addHonor(state, "hunt-failed", `Défaite sur ${mission.planetName}`, -15, "violation");
}

function spawnGore(
  state: GameState,
  enemy: EnemyState,
  intensity: "hit" | "kill" | "trophy",
): void {
  // The reused tactical controller establishes no Amengi blood biology.
  if (enemy.authoredActorIdV1) return;
  const definition = ecologyV8EnemyForId(enemy.archetype) ?? enemyV7ForId(enemy.archetype);
  state.goreParticles = appendHuntBloodV270(state.goreParticles, createHuntBloodBurstV270({
    x: enemy.x + enemy.width * .5, y: enemy.y + enemy.height * .48,
    width: enemy.width, height: enemy.height,
    source: { kind: enemy.kind, archetype: enemy.archetype, category: definition?.category },
    intensity, seed: Math.round(state.elapsed * 1000 + enemy.x * 17 + enemy.health * 11),
    direction: state.player.facing, reducedGore: state.reducedGore, reducedMotion: state.reducedMotionV270,
  }));
}


function riteSourceLabelV77(id:string):string {
  return ecologyV8EnemyForId(id)?.name ?? enemyV7ForId(id)?.name ?? id;
}
function huntFieldLoadV112(state: GameState): ReturnType<typeof fieldLoadV112> {
  const carried = state.huntRites?.corpses.find(corpse =>
    corpse.id === state.huntRites.carryingCorpseId && !corpse.erased && !corpse.supportId);
  return fieldLoadV112(carriedFieldSpecimensV112(state.huntRites),
    state.harvestArmorIdV112 ?? "hunter", carried ? (carried.massKg ?? 70) : 0);
}
function riteRuntimeOptionsV112(state:GameState) {
  const actor={x:state.player.x+state.player.width/2,y:state.player.y+state.player.height};
  const uses=state.huntRites.completedEventIds.filter(id=>id.startsWith('flay:')||id.startsWith('harvest-')).length;
  const carried=state.enemies.find(e=>e.id===state.huntRites.carryingCorpseId);
  // Evaluate current stock on every preview and completion, never a captured
  // start-of-gesture capacity. Acceptance keeps the existing three checks.
  const specimenPreview=(item:import("./systems/harvestInventoryV112").FieldSpecimenV112)=>{
    const items=carriedFieldSpecimensV112(state.huntRites),armor=state.harvestArmorIdV112??'hunter';
    const projectedLoad=fieldLoadV112([...items,item],armor);
    const pickup=tryCarrySpecimenV112(items,item,armor);
    const depotAvailable=items.length<(state.harvestDepotFreeV112??HARVEST_DEPOT_LIMIT_V112);
    const fieldAvailable=(state.huntRites.specimensV112??[]).length<64;
    const accepted=depotAvailable&&fieldAvailable&&pickup.ok;
    const limitingDimension=projectedLoad.massKg/projectedLoad.capacityMassKg>=projectedLoad.volumeUnits/projectedLoad.capacityVolumeUnits
      ?'Masse maximale du sac dépassée.':'Volume maximal du sac dépassé.';
    const reason=!depotAvailable?'Dépôt de campagne plein : ranger des prises montées au vaisseau.':
      !fieldAvailable?'Registre de terrain plein : 64 prises déjà prélevées dans cette chasse.':
      !pickup.ok?(projectedLoad.overloaded?limitingDimension+' La partie reste sur la proie.':pickup.reason):'';
    return {accepted,reason,projectedLoad};
  };
  const toolCondition = toolConditionAfterUsesV112(state.riteToolInitialConditionV112 ?? 100, uses, state.riteToolReinforcedV112);
  return {flayingToolOwned:state.flayingToolOwned,maximumSpecimens:state.harvestDepotFreeV112,world:state.world,
    grounded:state.player.grounded,climbing:state.player.climbing,toolCondition,
    reinforcedTool:state.riteToolReinforcedV112,
    worksiteBlocked:(corpse:{x:number;y:number})=>Boolean(huntStructuralBarrierV94(
      {x:actor.x,y:actor.y-Math.min(48,state.player.height*.4)},
      {x:corpse.x,y:corpse.y-12},state.world.platforms)),
    worksiteReachable:(corpse:{id:string;sourceEnemyId:string;x:number;y:number})=>{
      const body=state.enemies.find(enemy=>enemy.id===corpse.id&&enemy.archetype===corpse.sourceEnemyId&&
        !enemy.alive&&enemy.active&&enemy.health===0);
      const appearance = state.fieldWorkAppearanceV270;
      return !!body&&huntFieldWorkReachableV112({player:state.player,
        corpse:{...corpse,width:body.width,height:body.height}}, appearance?.userVariant
          ? frame => retargetUserHunterRigFrame(appearance, frame) : undefined);
    },
    toolWorkMultiplier:flayingToolWorkMultiplierV112(toolCondition),
    supports:carcassSupportsForWorldV112(state.world).filter(s=>carcassSupportAccessibleV112(actor,s,state.world)&&(!carried||carcassFitsSocketV112(carried,s,state.world))),
    fieldLoad:()=>fieldLoadV112(carriedFieldSpecimensV112(state.huntRites),state.harvestArmorIdV112??'hunter'),
    specimenPreview,acceptSpecimen:(item:import("./systems/harvestInventoryV112").FieldSpecimenV112)=>specimenPreview(item).accepted};
}
function syncCarcassTransportV112(state:GameState,delta=0):void {
  const carriedId=state.huntRites.carryingCorpseId;
  if(carriedId&&(state.player.health<=0||!state.player.grounded||state.player.climbing)){
    state.huntRites={...state.huntRites,carryingCorpseId:null};
  }
  const supports=carcassSupportsForWorldV112(state.world);
  for(const corpse of state.huntRites.corpses){
    const enemy=state.enemies.find(e=>e.id===corpse.id&&!e.alive&&e.active&&e.health===0&&e.archetype===corpse.sourceEnemyId);
    if(!enemy)continue;
    if(corpse.supportId){
      const support=supports.find(s=>s.id===corpse.supportId&&s.suitable&&s.maximumMass>=(corpse.massKg??70));
      if(!support||!carcassFitsSocketV112(enemy,support,state.world)){corpse.supportId=null;corpse.hangingAt=null;enemy.riteFallVelocity=0;continue;}
      enemy.x=support.x-enemy.width/2;enemy.y=support.y+CARCASS_HANG_DROP_V112-enemy.height;enemy.riteFallVelocity=0;
      corpse.x=support.x;corpse.y=support.y+CARCASS_HANG_DROP_V112;
      // Geometry owns the current socket. Keep the cable, corpse and drip
      // emitter together when that structure moves or is restored elsewhere.
      if(corpse.hangingAt?.x!==support.x||corpse.hangingAt?.y!==support.y)corpse.hangingAt={x:support.x,y:support.y};
    }else if(state.huntRites.carryingCorpseId===corpse.id){
      const desired={...enemy,x:state.player.x+state.player.width/2+state.player.facing*38-enemy.width/2,y:state.player.y+state.player.height-enemy.height};
      const target={...enemy,...stepCarcassTransportV277(enemy,desired,delta)};
      // The wanted grip must remain reachable even during a zero-time sync;
      // the bounded intermediate body also needs clear space for its width.
      if(overlapsSolidPlatform(desired,state.world.platforms)||overlapsSolidPlatform(target,state.world.platforms)||huntStructuralBarrierV94({x:enemy.x+enemy.width/2,y:enemy.y+enemy.height/2},{x:desired.x+desired.width/2,y:desired.y+desired.height/2},state.world.platforms)){
        state.huntRites={...state.huntRites,carryingCorpseId:null};
        announce(state,'Carcasse déposée : espace de portage obstrué.',2);
      }else {enemy.x=target.x;enemy.y=target.y;enemy.riteFallVelocity=0;corpse.x=enemy.x+enemy.width/2;corpse.y=enemy.y+enemy.height;}
    }
  }
}
function riteContextV77(state:GameState) {
  return riteRuntimeContextV77(state.huntRites,state.player,state.enemies,riteSourceLabelV77,
    state.paused||state.phase==='dead'||state.phase==='finished', riteRuntimeOptionsV112(state));
}
function ritePersistenceKeyV77(state:RitesOfHuntV77):string {
  return state.corpses.length+':'+state.completedEventIds.length+':'+state.corpses.reduce((count,c)=>count+c.witnesses.length,0)+':'+(state.carryingCorpseId??'')+':'+state.corpses.map(c=>c.supportId??'').join(',');
}
function updateHuntRitesV77(state:GameState,delta:number):void {
  const hangingCorpse = state.huntRites.operation?.action === "hang"
    ? state.huntRites.corpses.find(corpse => corpse.id === state.huntRites.operation?.corpseId) : undefined;
  const feedbackBefore = { operation: state.huntRites.operation, completedEventIds: state.huntRites.completedEventIds,
    // Transport mutates physical anchors below; keep the actual prior attachment
    // so a completed re-hoist can latch audibly without a second ritual receipt.
    corpses: hangingCorpse ? [{ id: hangingCorpse.id, supportId: hangingCorpse.supportId }] : undefined };
  // Only this simulation pass advances a carried body. Receipt/menu syncs may
  // reconcile attachments, but cannot move it a second time in the same tick.
  syncCarcassTransportV112(state,delta);
  state.huntRites=stepFieldStashesV112(state.huntRites,state.world,delta);
  state.huntRites=followRiteCorpseAnchorsV77(state.huntRites,state.enemies);
  if (state.phase!=='tracking'&&state.phase!=='target'||state.trophyExtracting) {
    state.riteMenuCorpseId=null;
    if(state.huntRites.operation)state.huntRites={...state.huntRites,operation:null};
    state.riteOperationDamageStart=null;
  }
  if(state.huntRites.operation&&(state.riteOperationDamageStart===null||state.damageTaken>state.riteOperationDamageStart)){
    state.huntRites={...state.huntRites,operation:null};state.riteOperationDamageStart=null;
    announce(state,'Rite interrompu par les dégâts ; aucun geste confirmé.',2.8);
  }
  const context=riteContextV77(state);
  let before=state.huntRites.operation;
  if(before&&(before.action==='flay'||before.action==='hang'||before.action.startsWith('harvest-'))){
    const corpseId=before.corpseId;
    const corpse=state.huntRites.corpses.find(entry=>entry.id===corpseId);
    if(!corpse||!state.player.grounded||state.player.climbing||
      huntStructuralBarrierV94({x:context.actor.x,y:context.actor.y-Math.min(48,state.player.height*.4)},{x:corpse.x,y:corpse.y-12},state.world.platforms)){
      const interruption=before.action==='flay'?'Dépeçage interrompu':
        before.action==='hang'?'Suspension interrompue':'Prélèvement interrompu';
      state.huntRites={...state.huntRites,operation:null};
      state.riteOperationDamageStart=null;
      before=null;
      announce(state,`${interruption} : garde un appui dégagé près de la proie.`,2.8);
    }
  }
  const workBefore = before && (before.action === "flay" || before.action.startsWith("harvest-"))
    ? currentHuntFieldWorkV112(state) : null;
  const stepped=stepHuntRiteV77(state.huntRites,delta,context);
  state.huntRites={...stepped.state,elapsed:state.elapsed};
  for (const sound of huntFieldWorkSoundsV112(feedbackBefore, state.huntRites)) {
    // Cutting sounds share the blade's contact markers below. The existing
    // helper still owns hauling strokes and the single confirmed-work cue.
    if (sound !== "field-work" || !workBefore) queueSound(state, sound);
  }
  const operationAfter = state.huntRites.operation;
  if (before && workBefore) {
    const completed = stepped.accepted && state.huntRites.completedEventIds.includes(`${before.action}:${before.corpseId}`);
    const workAfter = operationAfter?.corpseId === before.corpseId && operationAfter.action === before.action
      ? currentHuntFieldWorkV112(state)
      : completed ? { ...workBefore, progress: 1, elapsed: workBefore.duration } : null;
    const cuts = huntFieldWorkCutEventsV272({ corpseId: before.corpseId, work: workBefore },
      workAfter ? { corpseId: before.corpseId, work: workAfter } : null);
    const corpse = state.huntRites.corpses.find(entry => entry.id === before.corpseId);
    if (corpse && cuts.length) {
      queueSound(state, "field-work");
      const source = ecologyV8EnemyForId(corpse.sourceEnemyId) ?? enemyV7ForId(corpse.sourceEnemyId);
      const seed = Array.from(`${before.corpseId}/${before.action}`).reduce(
        (value, character) => Math.imul(value ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261);
      for (const cut of cuts) {
        // The incision and separation own these effects. Repainting, settling
        // the receipt or lifting the held head cannot create another cut.
        state.goreParticles = appendHuntBloodV270(state.goreParticles, createHuntBloodBurstV270({
          ...cut.point, source: { kind: corpse.kind, archetype: corpse.sourceEnemyId, category: source?.category },
          intensity: cut.kind === "release" ? "trophy" : "flay", seed: seed ^ ((cut.index + 1) * 65537),
          direction: workBefore.facing, reducedGore: state.reducedGore, reducedMotion: state.reducedMotionV270,
        }));
      }
    }
  }
  syncCarcassTransportV112(state);
  // A finite drip phase follows a successful hoist; rendering and pauses create no particles.
  if (!state.reducedGore && Math.floor(state.elapsed * 1.5) > Math.floor(Math.max(0, state.elapsed - delta) * 1.5)) {
    for (const corpse of state.huntRites.corpses) {
      if (!corpse.supportId || !corpse.flayed || corpse.suspendedAtV270 === undefined || state.elapsed - corpse.suspendedAtV270 > 12) continue;
      const body = state.enemies.find(enemy => enemy.id === corpse.id && !enemy.alive && enemy.active);
      if (!body) continue;
      const pose = describeSuspendedCorpseV270({ corpse, width: body.width, height: body.height,
        elapsed: state.elapsed, reducedMotion: state.reducedMotionV270 });
      if (!pose) continue;
      state.goreParticles = appendHuntBloodV270(state.goreParticles, createHuntBloodBurstV270({
        ...(huntCorpseSkullRemovedV274(state, corpse.id) ? pose.neck : pose.head),
        source: { kind: corpse.kind, archetype: corpse.sourceEnemyId,
          category: (ecologyV8EnemyForId(corpse.sourceEnemyId) ?? enemyV7ForId(corpse.sourceEnemyId))?.category }, intensity: "drip",
        seed: Math.round(state.elapsed * 1000 + corpse.x), reducedMotion: state.reducedMotionV270,
      }));
    }
  }
  if(!state.huntRites.operation)state.riteOperationDamageStart=null;
  if(stepped.accepted||before&&!state.huntRites.operation)announce(state,stepped.message,2.8);
  if(state.riteMenuCorpseId&&!huntRiteMenuSnapshotV77(state.huntRites,context.actor,state.riteMenuCorpseId,true,riteRuntimeOptionsV112(state))?.open)state.riteMenuCorpseId=null;
  updateCorpseDiscoveryV112(state);
}
/** Radio is part of these campaign factions' equipment, not a species sense. */
function enemyUsesContactRadio(enemy: EnemyState): boolean {
  if (enemy.authoredActorIdV1) return false;
  const group = enemyCoordinationGroup(enemy.archetype, enemy.kind);
  return enemy.kind !== "beast" && (group === "human" || group === "bad-blood" || group === "automaton");
}

function discoveryActorsV112(enemies:readonly EnemyState[]):DiscoveryActorV112[] {
  return enemies.map(enemy=>{
    const definition=ecologyV8EnemyForId(enemy.archetype);
    return {id:enemy.id,kind:enemy.kind,factionId:enemy.factionId,
      x:enemy.x+enemy.width/2,y:enemy.y+enemy.height/2,
      alive:enemy.alive,active:enemy.active,boss:enemy.boss,
      radio:enemyUsesContactRadio(enemy),
      animalResponse:animalCorpseResponseV112(definition?definition.role+" "+definition.name:enemy.archetype)};
  });
}
/** Discovery consumes the real corpse anchor and occlusion. It only shares the
 * body's position; no report fabricates sight of the hunter or combat contact. */
function updateCorpseDiscoveryV112(state:GameState):void {
  const actors=discoveryActorsV112(state.enemies);
  const covers=state.world.covers.filter(c=>!state.brokenPillarIds.has(c.id));
  const update=stepCorpseDiscoveryV112(state.ecosystem??createCorpseDiscoveryV112(state.huntRites.runId),{
    now:state.elapsed,corpses:state.huntRites.corpses,actors,
    canSee:(actor,corpse)=>{
      const enemy=state.enemies.find(e=>e.id===actor.id);
      if(!enemy)return false;
      const occlusion=calculateLineOfSightOcclusion(actor,corpse,covers);
      if(actor.kind!=="beast")return riteWitnessCanSeeV77(enemy,corpse,state.world.platforms,occlusion);
      const distance=Math.hypot(actor.x-corpse.x,actor.y-corpse.y);
      return distance<=480&&(distance<=90||(corpse.x>=actor.x?1:-1)===enemy.facing)&&
        occlusion<=.15&&riteLineOfSightV77(actor,corpse,state.world.platforms);
    },
    canSmell:(actor,corpse)=>riteLineOfSightV77(actor,corpse,state.world.platforms)&&
      calculateLineOfSightOcclusion(actor,corpse,covers)<=.5,
  });
  state.ecosystem=update.state;
  let audibleAlert=false;
  const context=riteContextV77(state);
  for(const observation of update.observations){
    const witness=state.enemies.find(e=>e.id===observation.actorId),corpse=state.huntRites.corpses.find(c=>c.id===observation.corpseId);
    if(!witness||!corpse)continue;
    if(witness.kind!=="beast"){
      if(observation.channel==="visual"||observation.channel==="staged"){
        const discovery=discoverHuntRiteV77(state.huntRites,corpse.id,{id:witness.id,kind:witness.kind,
          position:{x:witness.x+witness.width/2,y:witness.y+witness.height/2},alive:witness.alive&&witness.active,lineOfSight:true},context);
        if(discovery.accepted)state.huntRites=discovery.state;
      }
      const brain=state.aiBrains[witness.id]??createAiBrain(witness.id,witness.kind);
      state.aiBrains[witness.id]=observation.channel==="radio"
        ? {...brain,suspicion:Math.max(brain.suspicion,.12),mode:brain.mode==="patrol"?"suspicion":brain.mode,
            timeInMode:brain.mode==="patrol"?0:brain.timeInMode}
        : reactToRiteWitnessV77(brain);
      witness.riteInvestigate={x:corpse.x,y:corpse.y,until:state.elapsed+6};
      if(Math.hypot(witness.x-state.player.x,witness.y-state.player.y)<=720)audibleAlert=true;
    }
  }
  if(audibleAlert)queueSound(state,"enemy-alert");
}
/** Native death cell measured once. Legacy art without a real death pose gets
 * a sober inert silhouette, never a rotated alive character or explicit gore. */
const riteDeathCellsV77=new WeakMap<HTMLImageElement,{left:number;top:number;width:number;height:number;pivotX:number;pivotY:number}|null>();
function riteDeathCellV77(image:HTMLImageElement) {
  if(riteDeathCellsV77.has(image))return riteDeathCellsV77.get(image)??null;
  if(!image.naturalWidth||image.naturalWidth%6||!image.naturalHeight)return null;
  let result:null|{left:number;top:number;width:number;height:number;pivotX:number;pivotY:number}=null;
  try {const width=image.naturalWidth/6,height=image.naturalHeight,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;const context=canvas.getContext('2d',{willReadFrequently:true});
    if(context){context.drawImage(image,width*5,0,width,height,0,0,width,height);const data=context.getImageData(0,0,width,height).data;
      let left=width,top=height,right=-1,bottom=-1,clear=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=data[(y*width+x)*4+3];if(a===0)clear++;if(a<24)continue;
        left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
      if(right>=left&&bottom>=top&&clear>32)result={left,top,width:right-left+1,height:bottom-top+1,pivotX:(left+right+1)/2,pivotY:bottom+1};
    }
  }catch{/* Unavailable or opaque cell: the nonexplicit fallback remains visible. */}
  riteDeathCellsV77.set(image,result);return result;
}
function enemyVisionSignature(enemy: EnemyState, elapsed: number, defeatedAt?: number | null): VisionSignature {
  // This generic game signal carries no human/Yautja material or technology tag.
  const signature: VisionSignature = enemy.authoredActorIdV1
    ? { material: 'terrain', heat: .64, electrical: 0, predtech: 0, life: 1 }
    : inferVisionSignature(enemy.archetype);
  if ((ecologyV8EnemyForId(enemy.archetype) ?? enemyV7ForId(enemy.archetype))?.category === "flora") signature.material = "vegetation";
  else if (!enemy.authoredActorIdV1 && signature.material === "terrain") signature.material = enemy.kind === "human" ? "human"
    : enemy.kind === "yautja" ? "yautja" : "fauna";
  signature.alive = enemy.alive;
  if (!enemy.alive) signature.deadFor = Math.max(0, elapsed - (defeatedAt ?? enemy.riteDefeatedAt ?? elapsed - .85 + enemy.deathAnimation));
  return signature;
}

/** Held anatomy shares the hunter's solved frame, but keeps the dead prey's
 * vision signature. The caller draws its front hand again to close the grip. */
function drawHarvestedSkullInHandV270(context: CanvasRenderingContext2D, state: GameState, assets: AssetBank,
  frame: HunterRigFrame, work: HuntFieldWorkV112): boolean {
  const operation = state.huntRites.operation;
  if (work.action !== "harvest-skull" || work.progress < .44 || operation?.action !== "harvest-skull") return false;
  const corpse = state.huntRites.corpses.find(entry => entry.id === operation.corpseId && !entry.erased);
  if (!corpse) return false;
  const enemy = state.enemies.find(entry => entry.id === corpse.id && !entry.alive && entry.active && entry.health === 0 &&
    entry.archetype === corpse.sourceEnemyId);
  if (!enemy || huntBloodProfileV270({ kind: corpse.kind, archetype: corpse.sourceEnemyId,
    category: (ecologyV8EnemyForId(corpse.sourceEnemyId) ?? enemyV7ForId(corpse.sourceEnemyId))?.category }).id !== "human") return false;
  const hand = frame.anchors.handGrip, size = 62;
  context.save();
  // Vertebrae that have not yet cleared the body stay below its ground plane.
  context.beginPath(); context.rect(corpse.x - 240, corpse.y - 240, 480, 236); context.clip();
  withVisionSignature(context, enemyVisionSignature(enemy, state.elapsed, corpse.defeatedAt), () => {
    if (!state.reducedGore && assets.humanSkullV270) {
      drawArticulatedTrophyV270(context,
        { skull: assets.humanSkullV270, spine: assets.hunterTrophies["trophy-spine"] }, {
          anchor: { x: hand.x, y: hand.y + size * .34 * .72 }, size,
          elapsed: state.elapsed, progress: work.progress, facing: work.facing,
          reducedMotion: state.reducedMotionV270, partId: "skull-and-spine",
          skullSource: HUMAN_SKULL_ART_V270.source, neckSource: HUMAN_SKULL_ART_V270.neckSource,
        });
    } else {
      context.fillStyle = "#9ba791"; context.strokeStyle = "#d2d7be"; context.lineWidth = 1.2;
      context.beginPath(); context.ellipse(hand.x, hand.y + 8, 6, 8, 0, 0, Math.PI * 2); context.fill(); context.stroke();
    }
  });
  context.restore();
  return true;
}

function drawHuntRiteCorpsesV77(context:CanvasRenderingContext2D,state:GameState,assets:AssetBank,pass?:HuntCorpseRenderPassV277):void {
  const occluders = pass === 'front' ? [
    ...state.world.platforms.filter(platform => platform.collision === 'solid'),
    ...state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id)),
  ] : undefined;
  for(const support of pass === 'front' ? [] : carcassSupportsForWorldV112(state.world)){
    if(Math.abs(support.x-state.player.x)>520)continue;
    context.save();context.strokeStyle='#d3bd8d';context.lineWidth=3;
    context.beginPath();context.moveTo(support.x-15,support.y-12);context.lineTo(support.x,support.y-12);
    context.lineTo(support.x,support.y+8);context.arc(support.x-5,support.y+8,5,0,Math.PI);context.stroke();
    context.font='10px monospace';context.textAlign='center';context.fillStyle='#f1dfbc';
    context.fillText('CROCHET · '+support.maximumMass+' kg',support.x,support.y-20);context.restore();
  }
  for(const corpse of state.huntRites.corpses){
    if(pass && huntCorpseRenderPassV277(corpse,state.huntRites.operation)!==pass)continue;
    if(corpse.erased)continue;const enemy=state.enemies.find(e=>e.id===corpse.id&&!e.alive&&e.active&&e.health===0&&e.archetype===corpse.sourceEnemyId);
    if(!enemy)continue;
    const v8=ecologyV8EnemyForId(enemy.archetype),v7=enemyV7ForId(enemy.archetype);
    const human = huntBloodProfileV270({ kind: corpse.kind, archetype: corpse.sourceEnemyId, category: (v8 ?? v7)?.category }).id === "human";
    const skullRemoved = huntCorpseSkullRemovedV274(state, corpse.id);
    const nativeFlayedBody = human && corpse.flayed && !state.reducedGore && assets.flayedHumanV270;
    const image=v8?assets.enemyV8[v8.id]:v7?assets.enemyV7[v7.id]:null,cell=image?riteDeathCellV77(image):null;
    const operation = state.huntRites.operation?.corpseId === corpse.id && state.huntRites.operation.action === "hang"
      ? state.huntRites.operation : null;
    const support = operation ? carcassSupportsForWorldV112(state.world).find(entry => entry.id === operation.supportId) : null;
    const suspended = describeSuspendedCorpseV270({ corpse, width: enemy.width, height: enemy.height,
      elapsed: state.elapsed, reducedMotion: state.reducedMotionV270,
      hoist: support && operation ? { support, progress: operation.elapsed / riteOperationSecondsV77("hang", corpse.sourceEnemyId),
        dropHeight: CARCASS_HANG_DROP_V112 } : undefined });
    context.save();
    if (!suspended || suspended.opacity < 1) {
      context.save(); context.globalAlpha = .86 * (1 - (suspended?.opacity ?? 0));
      withVisionSignature(context, enemyVisionSignature(enemy, state.elapsed, corpse.defeatedAt), () => {
        if (nativeFlayedBody) {
          const length = Math.min(92, enemy.height * .8);
          context.save(); context.translate(corpse.x - length / 2, corpse.y - 7); context.rotate(-Math.PI / 2);
          drawFlayedHumanBodyV270(context, nativeFlayedBody, length, skullRemoved); context.restore();
        } else if(image&&cell&&!skullRemoved){const sourceWidth=image.naturalWidth/6,scale=Math.min(enemy.width/cell.width,enemy.height/cell.height);
          context.drawImage(image,sourceWidth*5,0,sourceWidth,image.naturalHeight,
            corpse.x-cell.pivotX*scale,corpse.y-cell.pivotY*scale,sourceWidth*scale,image.naturalHeight*scale);
        }else{context.fillStyle='#24312ee6';context.strokeStyle='#879183';context.lineWidth=1;
          context.beginPath();context.ellipse(corpse.x,corpse.y-7,Math.max(15,enemy.width*.4),7,0,0,Math.PI*2);context.fill();context.stroke();}
        const prepared = describePreparedCorpseV112(corpse, state.huntRites.completedEventIds);
        drawPreparedCorpseV112(context, nativeFlayedBody ? { ...prepared, prepared: false } : prepared,
          { x: corpse.x - enemy.width / 2, y: corpse.y - Math.min(50, enemy.height), width: enemy.width, height: Math.min(50, enemy.height) });
      });
      context.restore();
    }
    if (suspended) {
      withVisionSignature(context, enemyVisionSignature(enemy, state.elapsed, corpse.defeatedAt), () =>
        drawSuspendedCorpseV270(context, suspended, { kind: corpse.kind, flayed: corpse.flayed,
          reducedGore: state.reducedGore, humanImage: assets.flayedHumanV270, skullRemoved, occluders,
          profile: huntBloodProfileV270({ kind: corpse.kind, archetype: corpse.sourceEnemyId, category: (v8 ?? v7)?.category }) }));
    } else if (state.huntRites.carryingCorpseId === corpse.id) {
      context.strokeStyle='#d7c39c';context.lineWidth=2;context.beginPath();
      context.moveTo(state.player.x+state.player.width/2,state.player.y+state.player.height*.55);context.lineTo(corpse.x,corpse.y-12);context.stroke();
      context.fillStyle='#f1dfbc';context.font='10px monospace';context.textAlign='center';context.fillText('CORPS PORTÉ',corpse.x,corpse.y-34);
    }
    if(corpse.marked){context.strokeStyle='#e5c282';context.lineWidth=2;context.beginPath();
      context.moveTo(corpse.x-8,corpse.y-15);context.lineTo(corpse.x,corpse.y-25);context.lineTo(corpse.x+8,corpse.y-15);
      context.moveTo(corpse.x,corpse.y-25);context.lineTo(corpse.x,corpse.y-9);context.stroke();}
    if(corpse.analyzed){context.strokeStyle='#8eb4a7';context.lineWidth=1;context.setLineDash([3,3]);context.strokeRect(corpse.x-18,corpse.y-30,36,30);context.setLineDash([]);}
    context.restore();
  }
}

function targetHydraHead(state: GameState, mission: MissionDefinition, head: HydraHead): boolean {
  if (mission.id !== "swamp-hydra" || state.paused || state.player.health <= 0 || !state.boss.active || !state.boss.alive) return false;
  const heads = state.boss.hydraHeads ?? initialHydraVitals(state.boss.health);
  if (!heads[head]) return false;
  state.boss.hydraHeads = { ...heads, target: head };
  return true;
}

function damageEnemy(
  state: GameState,
  mission: MissionDefinition,
  enemy: EnemyState,
  amount: number,
  source: KillSourceV147,
  attacker: "player" | "hound" | ExpeditionMemberId = source === "hound" ? "hound" : "player",
  struckHead?: HydraHead,
): void {
  if (!enemy.alive || !enemy.active) return;
  if (struckHead && enemy.boss && mission.id === "swamp-hydra" && !enemy.hydraHeads?.[struckHead]) return;
  const appliedAmount =
    amount * (enemy.boss ? state.bossVulnerabilityMultiplier : 1);
  // Keep the existing tissue-damage balance for bites; attribution is a separate fact.
  enemy.riteIntegrityLossV112=applyAnatomyDamageV112(enemy.riteIntegrityLossV112,appliedAmount,enemy.health,enemy.maxHealth,source === "hound" ? "weapon" : source);
  if (enemy.boss && mission.id === "swamp-hydra") {
    const previousHeads = enemy.hydraHeads ?? initialHydraVitals(enemy.health);
    enemy.hydraHitHead = struckHead ?? previousHeads.target;
    const heads = strikeHydraHead(struckHead ? { ...previousHeads, target: struckHead } : previousHeads, appliedAmount);
    if (struckHead && heads[previousHeads.target] > 0) heads.target = previousHeads.target;
    enemy.hydraHeads = heads;
    if (enemy.weaponBleed?.targetPart && !heads[enemy.weaponBleed.targetPart]) delete enemy.weaponBleed;
    if (enemy.weaponBurnV275?.targetPart && !heads[enemy.weaponBurnV275.targetPart]) delete enemy.weaponBurnV275;
    enemy.health = heads.morsure + heads.feinte + heads.bile;
    if (enemy.pendingAttackId && !hydraAttackAvailable(heads, enemy.pendingAttackId)) {
      enemy.pendingAttackId = null;
      enemy.telegraph = 0;
    }
  } else {
    enemy.health -= appliedAmount;
  }
  if (enemy.boss && appliedAmount > 0) state.lastBossHitAtV209 = state.elapsed;
  if (enemy.boss && appliedAmount > 0) state.preyReengagedV1 = true;
  enemy.hitFlash = 0.12;
  spawnGore(state, enemy, "hit");

  if (enemy.boss && !enemy.scanned && !state.rangedBossViolation) {
    state.rangedBossViolation = true;
    const studyRule = mission.honorRules.find(
      (rule) => rule.condition === "target-scanned-before-strike",
    );
    if (studyRule) {
      addHonor(
        state,
        honorRuleEventId(studyRule),
        `Code rompu : ${studyRule.label}`,
        -studyRule.violationPenalty,
        "violation",
      );
    }
  }
  if (enemy.health > 0) return;

  enemy.health = 0;
  enemy.alive = false;
  delete enemy.weaponBleed;
  delete enemy.weaponBurnV275;
  delete enemy.nettedUntilV275;
  const companion = expeditionMember(attacker);
  if (enemy.authoredActorIdV1) {
    enemy.telegraph = 0; enemy.pendingAttackId = null; enemy.deathAnimation = .85;
    if (companion) state.supportKills += 1;
    else state.kills += 1;
    if (enemy.boss) { state.bossDefeatedAt = state.elapsed; state.preyFlightV1 = null; state.energyWeaponsLocked = false; }
    const actor = authoredActorForV1(state, enemy);
    announce(state, `${actor?.label ?? 'Adversaire Amengi'} : menace neutralisée.`, 2.4, 'tactical');
    // No generic species identity, rite, trophy or honour is inferred here.
    return;
  }
  // Hunt code: an unarmed, disarmed or surrendered human is no prey — no honour,
  // no trophy (neither drop nor field rite), and a violation named for the tribunal.
  const defenselessKill = isDefenselessHumanV1(enemy, HUNT_HONOR_CODE);
  if(!enemy.boss&&!defenselessKill){enemy.riteDefeatedAt=state.elapsed;enemy.riteFallVelocity=0;
    if(companion)enemy.riteClaimantV18=companion.id;
    const context=riteContextV77(state),proof=context.prey.find(p=>p.id===enemy.id);
    if(proof)state.huntRites=registerRitePreyV77(state.huntRites,proof,context).state;
  }
  enemy.deathAnimation =
    ecologyV8EnemyForId(enemy.archetype) || enemyV7ForId(enemy.archetype)
      ? 0.85
      : 0;
  spawnGore(state, enemy, "kill");
  if (companion && !enemy.boss) {
    // The party cleared this threat, but the hunter did not make this kill.
    // Keep a factual report through the existing checkpoint/result journal;
    // no personal trophy, rite or kill statistic is inferred from that support.
    state.supportKills += 1;
    addHonor(state, `companion-kill-${enemy.id}`,
      `${companion.name} a abattu ${riteSourceLabelV77(enemy.archetype)}.`, 0, "objective");
    return;
  }
  state.kills += 1;
  const killHonor = killHonorV147({ enemyId: enemy.id, boss: enemy.boss,
    targetName: mission.targetName, source: attacker === "hound" ? "hound" : source });
  if (enemy.boss) {
    // A real lethal hit overrides a pending escape. No stale flight warning,
    // imaginary escaped target or post-mort return is allowed.
    state.preyFlightV1 = null;
    state.energyWeaponsLocked = false;
    state.bossDefeatedAt = state.elapsed;
    state.phase = "trophy";
    completeObjective(
      state,
      mission,
      objectiveByKind(mission, "boss")?.id,
    );
    addHonor(state, killHonor.id, killHonor.label, killHonor.value, killHonor.kind);
    announce(
      state,
      `${mission.targetName} est vaincu. Intégrité du trophée ${anatomyIntegrityV112(enemy.riteIntegrityLossV112)} %. Réclame le trophée avec [E].`,
      6,
    );
  } else if (defenselessKill) {
    const violation = defenselessKillViolationV1(enemy.id, HUNT_HONOR_CODE);
    addHonor(state, violation.id, violation.label, violation.value, violation.kind);
    announce(state, `${violation.label}. Ni honneur ni trophée ; l'acte sera jugé.`, 3);
  } else {
    const trophy = enemyTrophyGameplayForEnemyId(enemy.archetype);
    const enemyDefinition =
      ecologyV8EnemyForId(enemy.archetype) ??
      enemyV7ForId(enemy.archetype);
    if (state.phase !== "extraction" && trophy && enemyDefinition) {
      const integrity=anatomyIntegrityV112(enemy.riteIntegrityLossV112);
      const condition: TrophyClaim["condition"] = !enemy.scanned||integrity<55
        ? "damaged"
        : integrity>=85 ? "pristine" : "intact";
      const threat = enemyDefinition.threat;
      const quality: TrophyQuality =
        condition === "damaged"
          ? "worthy"
          : condition === "pristine"
            ? threat >= 4
              ? "flawless"
              : threat >= 3
                ? "elite"
                : threat >= 2
                  ? "blooded"
                  : "worthy"
            : threat >= 4
              ? "elite"
              : threat >= 3
                ? "blooded"
                : "worthy";
      state.regularTrophyDrops.push({
        id: `regular-trophy-${enemy.id}`,
        enemyRuntimeId: enemy.id,
        sourceEnemyId: enemy.archetype,
        name: trophy.name,
        ...trophyHarvestPoint(enemy),
        claim: {
          id: uniqueTrophyClaimId(state, mission, enemy.id),
          definitionId: trophy.id,
          sourceEnemyId: enemy.archetype,
          targetName: enemyDefinition.name,
          targetKind: enemy.kind,
          partId: trophy.partId,
          quality,
          condition,
        },
        collected: false,
      });
    }
    state.supportKills += 1;
    addHonor(state, killHonor.id, killHonor.label, killHonor.value, killHonor.kind);
  }
}

function playerMelee(
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  appearance?: HunterAppearance,
): void {
  const player = state.player;
  const activeWeaponId = equippedWeapon(
    loadout,
    player.activeWeaponSlot,
  ).id;
  const meleeWeaponId = weaponModelMeleeWeaponFor(activeWeaponId, player.weaponAmmo[player.activeWeaponSlot],
    selectedProducedArsenal(appearance ?? state.fieldWorkAppearanceV270 ?? {}, activeWeaponId)?.id);
  const meleeStats = effectiveWeaponStats(
    meleeWeaponId,
    inventory.weaponUpgrades[meleeWeaponId],
  );
  const modelId = appearance ? selectedProducedArsenal(appearance, meleeWeaponId)?.id : undefined;
  const meleeAttack = modelId ? resolveWeaponModelAttack(meleeWeaponId, meleeStats, 0, modelId)
    : resolveHunterWeaponAttack(meleeWeaponId, meleeStats);
  const riposteTargetId = player.grounded && meleeWeaponId === "wristblades"
    ? player.melee.riposte?.targetId
    : undefined;
  const riposteTarget = riposteTargetId === undefined
    ? null
    : [state.boss, ...state.enemies].find((enemy) =>
      enemy.id === riposteTargetId && enemy.alive && enemy.active,
    ) ?? null;
  const staminaCost = meleeAttack.staminaCost *
    huntMeleeStaminaMultiplier(riposteTarget ? "riposte" : "light");
  if (
    player.stamina < staminaCost ||
    state.phase === "dead" ||
    state.phase === "finished"
  ) {
    return;
  }
  const armor = effectiveArmorStats(
    loadout.armorId,
    inventory.armorUpgrades[loadout.armorId],
  );
  const attackProfile = {
    weaponId: meleeWeaponId,
    ...(modelId ? { modelId, deploymentSeconds: weaponMeleeDeploymentSeconds(player.weaponMechanics,
      resolveWeaponModelGameplay(meleeWeaponId, modelId)) } : {}),
    damage: meleeAttack.damage * armor.meleeDamageMultiplier,
    cooldownSeconds: meleeAttack.cooldownSeconds,
    reachPx: meleeAttack.meleeReachPx,
    maxTargetHits: meleeAttack.maxTargetHits,
    noiseLoudness: meleeAttack.noiseLoudness,
    noiseRadius: meleeAttack.noiseRadius,
  };
  let facing = player.facing;
  if (riposteTarget) {
    const playerCenterX = player.x + player.width / 2;
    const targetCenterX = riposteTarget.x + riposteTarget.width / 2;
    facing = targetCenterX < playerCenterX ? -1 : 1;
  }
  const request = riposteTarget
    ? requestHuntMeleeRiposte(player.melee, attackProfile, facing, riposteTarget.id)
    : requestHuntMeleeAttack(player.melee, attackProfile, facing);
  if (!request.accepted) return;
  if (modelId) {
    const mechanism = requestWeaponMechanismFire(player.weaponMechanics,
      resolveWeaponModelGameplay(meleeWeaponId, modelId), -1, 0, true);
    player.weaponMechanics = mechanism.state;
    if (!mechanism.accepted) { announce(state, weaponMechanismMessage(mechanism.reason), 1.4); return; }
  }

  disturbCloak(state, "melee");
  player.stamina = Math.max(0, player.stamina - staminaCost);
  if (riposteTarget) player.facing = facing;
  player.melee = request.state;
  player.meleeCooldown = request.state.phaseRemainingSeconds;
}

function nearestHuntMeleeTarget(
  state: GameState,
  maximumGapPx: number,
): EnemyState | null {
  const player = state.player;
  const playerCenterX = player.x + player.width / 2;
  const playerCenterY = player.y + player.height / 2;
  const candidates = [
    ...state.enemies.filter((enemy) => enemy.alive && enemy.active),
    ...(state.boss.active && state.boss.alive ? [state.boss] : []),
  ]
    .map((enemy) => {
      const enemyCenterX = enemy.x + enemy.width / 2;
      const enemyCenterY = enemy.y + enemy.height / 2;
      const forwardDistance = (enemyCenterX - playerCenterX) * player.facing;
      const horizontalGap = Math.max(
        0,
        Math.abs(enemyCenterX - playerCenterX) -
          (player.width + enemy.width) / 2,
      );
      return {
        enemy,
        forwardDistance,
        horizontalGap,
        verticalDistance: Math.abs(enemyCenterY - playerCenterY),
      };
    })
    .filter(
      ({ enemy, forwardDistance, horizontalGap, verticalDistance }) =>
        forwardDistance >= -Math.min(18, enemy.width * 0.18) &&
        horizontalGap <= maximumGapPx &&
        verticalDistance <= (player.height + enemy.height) * 0.62 &&
        !huntStructuralBarrierV94(
          { x: playerCenterX, y: playerCenterY },
          { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 },
          state.world.platforms,
        ),
    )
    .sort((left, right) => {
      if (left.horizontalGap !== right.horizontalGap) {
        return left.horizontalGap - right.horizontalGap;
      }
      return left.enemy.id < right.enemy.id
        ? -1
        : left.enemy.id > right.enemy.id
          ? 1
          : 0;
    });
  return candidates[0]?.enemy ?? null;
}

function playerMeleeTechnique(
  state: GameState,
  loadout: Loadout,
  inventory: PlayerInventory,
  actionKind: HuntMeleeTechniqueKind,
  target: EnemyState | null,
  appearance?: HunterAppearance,
): void {
  const player = state.player;
  const activeWeaponId = equippedWeapon(
    loadout,
    player.activeWeaponSlot,
  ).id;
  const meleeWeaponId = weaponModelMeleeWeaponFor(activeWeaponId, player.weaponAmmo[player.activeWeaponSlot],
    selectedProducedArsenal(appearance ?? state.fieldWorkAppearanceV270 ?? {}, activeWeaponId)?.id);
  const meleeStats = effectiveWeaponStats(
    meleeWeaponId,
    inventory.weaponUpgrades[meleeWeaponId],
  );
  const modelId = appearance ? selectedProducedArsenal(appearance, meleeWeaponId)?.id : undefined;
  const meleeAttack = modelId ? resolveWeaponModelAttack(meleeWeaponId, meleeStats, 0, modelId)
    : resolveHunterWeaponAttack(meleeWeaponId, meleeStats);
  const armor = effectiveArmorStats(
    loadout.armorId,
    inventory.armorUpgrades[loadout.armorId],
  );
  const staminaCost =
    meleeAttack.staminaCost * huntMeleeStaminaMultiplier(actionKind);
  if (
    player.stamina < staminaCost ||
    state.phase === "dead" ||
    state.phase === "finished"
  ) {
    if (player.stamina < staminaCost) {
      announce(state, "Endurance insuffisante pour cette technique.", 1.4);
    }
    return;
  }

  const request = requestHuntMeleeTechniqueAttack(
    player.melee,
    {
      weaponId: meleeWeaponId,
      ...(modelId ? { modelId, deploymentSeconds: weaponMeleeDeploymentSeconds(player.weaponMechanics,
        resolveWeaponModelGameplay(meleeWeaponId, modelId)) } : {}),
      damage: meleeAttack.damage * armor.meleeDamageMultiplier,
      cooldownSeconds: meleeAttack.cooldownSeconds,
      reachPx: meleeAttack.meleeReachPx,
      maxTargetHits: meleeAttack.maxTargetHits,
      noiseLoudness: meleeAttack.noiseLoudness,
      noiseRadius: meleeAttack.noiseRadius,
    },
    player.facing,
    actionKind,
    {
      grounded: player.grounded,
      targetId: target?.id ?? null,
      targetHealthRatio: target ? target.health / target.maxHealth : null,
      targetIsBoss: target?.boss ?? false,
      targetInRange: target !== null,
      targetTelegraphing: Boolean(
        target && (target.telegraph > 0 || target.pendingAttackId),
      ),
    },
  );
  if (!request.accepted) return;
  if (modelId) {
    const mechanism = requestWeaponMechanismFire(player.weaponMechanics,
      resolveWeaponModelGameplay(meleeWeaponId, modelId), -1, 0, true);
    player.weaponMechanics = mechanism.state;
    if (!mechanism.accepted) { announce(state, weaponMechanismMessage(mechanism.reason), 1.4); return; }
  }

  disturbCloak(state, "melee");
  player.stamina = Math.max(0, player.stamina - staminaCost);
  player.melee = request.state;
  player.meleeCooldown = request.state.phaseRemainingSeconds;
  if (actionKind === "aerial" && player.climbing) {
    player.climbing = false;
    player.climbZoneId = null;
    player.velocityY = Math.max(player.velocityY, 90);
  }
  const labels: Readonly<Record<HuntMeleeTechniqueKind, string>> = {
    heavy: "Attaque lourde armée.",
    aerial: "Frappe aérienne engagée.",
    "guard-break": "Garde adverse brisée.",
    throw: "Projection verrouillée.",
    execution: "Exécution rituelle engagée.",
  };
  announce(state, labels[actionKind], 1.1, "routine");
}

function playerMeleeParry(state: GameState): void {
  const staminaCost = 8;
  if (state.player.stamina < staminaCost) {
    announce(state, "Endurance insuffisante pour parer.", 1.2);
    return;
  }
  const request = requestHuntMeleeParry(state.player.melee);
  if (!request.accepted) return;
  forceDecloak(state);
  state.player.stamina -= staminaCost;
  state.player.weaponChargeSeconds = 0;
  state.plasmaLock = null;
  state.player.melee = request.state;
  announce(state, "Parade armée : réponds pendant l'impact.", 1.1, "routine");
}

function playerMeleeDodge(
  state: GameState,
  direction: -1 | 1,
): void {
  const staminaCost = 10;
  if (state.player.stamina < staminaCost) {
    announce(state, "Endurance insuffisante pour esquiver.", 1.2);
    return;
  }
  const request = requestHuntMeleeDodge(state.player.melee, direction);
  if (!request.accepted) return;
  forceDecloak(state);
  state.player.stamina -= staminaCost;
  state.player.weaponChargeSeconds = 0;
  state.plasmaLock = null;
  state.player.melee = request.state;
  state.player.invulnerability = Math.max(
    state.player.invulnerability,
    HUNT_MELEE_DODGE_INVULNERABILITY_SECONDS,
  );
  state.player.velocityX = huntMeleeDodgeVelocity(request.state);
  state.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(state);
  announce(state, "Esquive de chasse.", 0.8, "routine");
}

function resolvePlayerMeleeParry(
  state: GameState,
  attacker: EnemyState,
): boolean {
  if (!canHuntMeleeParry(state.player.melee)) return false;
  state.player.melee = consumeHuntMeleeParry(state.player.melee, attacker.id);
  const playerCenterX = state.player.x + state.player.width / 2;
  const attackerCenterX = attacker.x + attacker.width / 2;
  const pushDirection: -1 | 1 = attackerCenterX >= playerCenterX ? 1 : -1;
  const reactionScale = attacker.boss ? 0.55 : 1;
  attacker.hitStunSeconds = Math.max(
    attacker.hitStunSeconds,
    0.52 * reactionScale,
  );
  attacker.knockbackVelocityX = pushDirection * 340 * reactionScale;
  attacker.velocityX = attacker.knockbackVelocityX;
  attacker.hitFlash = Math.max(attacker.hitFlash, 0.18);
  attacker.telegraph = 0;
  attacker.pendingAttackId = null;
  attacker.attackCooldown = Math.max(attacker.attackCooldown, 0.65);
  queueSound(state, "slash");
  if (state.screenShakeEnabled) state.screenShake = Math.max(state.screenShake, 5);
  const result = attacker.boss && !state.customLevel ? "Parade Apex réussie." : "Parade parfaite.";
  announce(state, `${result} Relâche la visée et frappe avec les lames.`, 1.2, "routine");
  return true;
}

function updatePlayerMeleeCombat(
  state: GameState,
  mission: MissionDefinition,
  delta: number,
  cancelled: boolean,
): void {
  const player = state.player;
  if (cancelled) {
    player.melee = cancelHuntMeleeAttack(player.melee);
    player.meleeCooldown = 0;
    player.attackFlash = 0;
    return;
  }

  const meleeStep = stepHuntMeleeCombat(player.melee, delta);
  player.melee = meleeStep.state;
  if (isHuntMeleeDodgeInvulnerable(player.melee)) {
    player.invulnerability = Math.max(
      player.invulnerability,
      delta + Number.EPSILON * 8,
    );
  }
  player.meleeCooldown =
    player.melee.phase === "idle" ? 0 : player.melee.phaseRemainingSeconds;
  player.attackFlash =
    player.melee.phase === "active"
      ? Math.max(player.attackFlash, 0.045)
      : Math.max(0, player.attackFlash - delta);

  for (const comboIndex of meleeStep.startedComboIndexes) {
    announce(
      state,
      `Enchainement de lames ${comboIndex + 1}/${huntMeleeComboLengthV275(player.melee.profile)}.`,
      0.7,
      "routine",
    );
  }

  if (player.melee.phase !== "active") return;

  const attack = currentHuntMeleeAttack(player.melee);
  const hitbox = resolveHuntMeleeHitbox(player.melee, player);
  if (!attack || !hitbox || !player.melee.profile) return;

  if (
    meleeStep.enteredActiveActionIds.includes(player.melee.actionSequence)
  ) {
    queueSound(state, "slash");
    emitNoise(
      state,
      "melee",
      player.melee.profile.noiseLoudness,
      player.melee.profile.noiseRadius,
      {
        x: hitbox.x + hitbox.width / 2,
        y: hitbox.y + hitbox.height / 2,
      },
    );
  }

  const playerCenterX = player.x + player.width / 2;
  const activeContactCovers = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const targets = [
    ...state.enemies.filter((enemy) => enemy.alive && enemy.active),
    ...(state.boss.active && state.boss.alive ? [state.boss] : []),
  ]
    .filter(
      (enemy) =>
        canHuntMeleeHitTarget(player.melee, enemy.id) &&
        huntMeleeHitboxOverlaps(hitbox, enemy) &&
        !huntStructuralBarrierV94(
          { x: playerCenterX, y: player.y + player.height / 2 },
          { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 },
          state.world.platforms,
        ) &&
        calculateLineOfSightOcclusion(
          { x: playerCenterX, y: player.y + player.height / 2 },
          { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 },
          activeContactCovers,
        ) < 0.5,
    )
    .sort((left, right) => {
      const leftDistance = Math.abs(left.x + left.width / 2 - playerCenterX);
      const rightDistance = Math.abs(right.x + right.width / 2 - playerCenterX);
      if (leftDistance !== rightDistance) return leftDistance - rightDistance;
      return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
    });

  let connected = false;
  for (const enemy of targets) {
    if (!canHuntMeleeHitTarget(player.melee, enemy.id)) break;
    connected = true;
    const resolvedDamage = attack.isExecution
      ? Math.max(attack.damage, enemy.health)
      : attack.damage;
    const healthBeforeContact = enemy.health;
    const contactProfile = player.melee.profile;
    damageEnemy(state, mission, enemy, resolvedDamage, "melee");
    if (enemy.alive && enemy.health < healthBeforeContact && !attack.isThrow && contactProfile) {
      const targetPart = enemy.boss && mission.id === "swamp-hydra" ? enemy.hydraHitHead : undefined;
      const bleeding = targetPart && !enemy.hydraHeads?.[targetPart] ? null :
        applyWeaponBleed(enemy.weaponBleed, contactProfile.weaponId as WeaponId, contactProfile.modelId, targetPart);
      if (bleeding) enemy.weaponBleed = bleeding;
      const burning = targetPart && !enemy.hydraHeads?.[targetPart] ? null :
        applyWeaponBurnV275(enemy.weaponBurnV275, contactProfile.weaponId as WeaponId, contactProfile.modelId, "blade", targetPart);
      if (burning) enemy.weaponBurnV275 = burning;
    }
    if (mission.id === ACHERON_VACUUM_MISSION && enemy.boss && enemy.alive) {
      const cues = activeAcheronCues(state);
      cues.contactedEnemy = enemy.id;
      cues.contactUntil = state.elapsed + 0.75;
    }
    player.melee = registerHuntMeleeTargetHit(player.melee, enemy.id);
    if (!enemy.alive) continue;

    const reactionScale = enemy.boss ? 0.48 : 1;
    enemy.hitStunSeconds = Math.max(
      enemy.hitStunSeconds,
      attack.hitStunSeconds * reactionScale,
    );
    enemy.knockbackVelocityX =
      player.melee.facing * attack.knockbackSpeed * reactionScale;
    if (Math.abs(enemy.knockbackVelocityY) <= 0.01) {
      enemy.knockbackRestY = enemy.y;
    }
    enemy.knockbackVelocityY =
      attack.verticalKnockbackSpeed * reactionScale;
    enemy.velocityX = enemy.knockbackVelocityX;
    enemy.hitFlash = Math.max(enemy.hitFlash, enemy.hitStunSeconds);
    enemy.telegraph = 0;
    enemy.pendingAttackId = null;
    if (player.melee.profile?.weaponId === "whip" || player.melee.profile?.modelId) {
      applyProducedWeaponImpactControl(state, enemy, player.melee.profile.weaponId as WeaponId,
        player.melee.profile.modelId);
    }
  }
  if (connected && attack.kind === "aerial") {
    player.velocityY = Math.min(player.velocityY, -285);
    player.aerialBoostUsed = false;
  }
  if (connected && attack.isExecution) {
    announce(state, "Exécution accomplie : adversaire abattu.", 1.8);
  } else if (connected && attack.kind === "riposte") {
    announce(state, "Riposte des lames réussie.", 1.2, "routine");
  }
  if (connected && state.screenShakeEnabled) {
    const impactShake =
      attack.isExecution || attack.isThrow
        ? 12
        : attack.kind === "heavy" || attack.breaksGuard
          ? 9
          : attack.kind === "riposte" || player.melee.comboIndex === 2
            ? 8
            : 5;
    state.screenShake = Math.max(state.screenShake, impactShake);
  }
}

function stepEnemyMeleeHitReaction(
  enemy: EnemyState,
  delta: number,
  minimumX: number,
  maximumX: number,
  world: WorldBlueprint,
): boolean {
  const hitStunSeconds = Number.isFinite(enemy.hitStunSeconds)
    ? Math.max(0, enemy.hitStunSeconds)
    : 0;
  const knockbackVelocityX = Number.isFinite(enemy.knockbackVelocityX)
    ? enemy.knockbackVelocityX
    : 0;
  const knockbackVelocityY = Number.isFinite(enemy.knockbackVelocityY)
    ? enemy.knockbackVelocityY
    : 0;
  const knockbackRestY = Number.isFinite(enemy.knockbackRestY)
    ? enemy.knockbackRestY
    : enemy.y;
  const airborne = enemy.y < knockbackRestY - 0.01;
  if (
    hitStunSeconds <= 0 &&
    Math.abs(knockbackVelocityX) <= 0.01 &&
    Math.abs(knockbackVelocityY) <= 0.01 &&
    !airborne
  ) {
    enemy.hitStunSeconds = 0;
    enemy.knockbackVelocityX = 0;
    enemy.knockbackVelocityY = 0;
    enemy.y = knockbackRestY;
    return false;
  }

  if (!Number.isFinite(delta) || delta <= 0) return true;
  const reactionDelta = delta;
  const ecologyDefinition = ecologyV8EnemyForId(enemy.archetype);
  const returnsToFlightAltitude = ecologyDefinition !== null &&
    ecologyV8RuntimeProfile(ecologyDefinition).mobility === "flying";
  // Grounded species must reach an actual support after being pushed off an
  // edge. Flying species retain their authored altitude of recovery.
  const verticalReaction = stepHuntMeleeVerticalReaction(
    {
      y: enemy.y,
      velocityY: knockbackVelocityY,
      restY: returnsToFlightAltitude ? knockbackRestY : world.floorY - enemy.height,
    },
    reactionDelta,
  );
  // Sweep both axes together: a ceiling stops the rise, a one-way underside
  // stays passable, and a descending body lands on its first real support.
  const motion = resolvePlatformMotion(
    { ...enemy, velocityX: knockbackVelocityX, velocityY: verticalReaction.state.velocityY },
    { x: clamp(enemy.x + knockbackVelocityX * reactionDelta, minimumX, maximumX), y: verticalReaction.state.y },
    world.platforms,
    world.floorY,
  );
  enemy.x = motion.x;
  enemy.y = motion.y;
  enemy.knockbackVelocityX = motion.hitWall
    ? 0 : knockbackVelocityX * Math.exp(-8.5 * reactionDelta);
  enemy.knockbackVelocityY = motion.velocityY;
  enemy.knockbackRestY = motion.grounded ? motion.y : verticalReaction.state.restY;
  enemy.velocityX = enemy.knockbackVelocityX;
  enemy.hitStunSeconds = Math.max(0, hitStunSeconds - delta);
  enemy.telegraph = 0;
  enemy.pendingAttackId = null;
  enemy.attackCooldown = Math.max(
    Number.isFinite(enemy.attackCooldown) ? enemy.attackCooldown : 0,
    0.22,
  );
  return true;
}

function playerWeapon(
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  appearance?: HunterAppearance,
): void {
  const player = state.player;
  const slotIndex = player.activeWeaponSlot;
  const weaponDefinition = equippedWeapon(loadout, slotIndex);
  if (state.customLevel?.restrictions?.grapplingHook === false && weaponDefinition.id === 'grappling-hook') {
    announce(state, 'Le grappin moderne ne fait pas partie de cette mémoire. Utilise les appuis et les prises du lieu.', 3, 'routine');
    return;
  }
  const weapon = effectiveWeaponStats(
    weaponDefinition.id,
    inventory.weaponUpgrades[weaponDefinition.id],
  );
  const modelId = selectedProducedArsenal(appearance ?? state.fieldWorkAppearanceV270 ?? {}, weapon.id)?.id;
  const profile = resolveWeaponModelGameplay(weapon.id, modelId);
  if (state.phase === "dead" || state.phase === "finished") return;
  if (weaponDefinition.id === "smart-disc" || weaponDefinition.id === "grappling-hook") {
    const disc = state.projectiles.find(projectile =>
      !projectile.hostile && !projectile.spentPickup && projectile.life > 0 && projectile.weaponId === weaponDefinition.id &&
      projectile.recovery === "return" && projectile.weaponSlotIndex === slotIndex,
    );
    if (disc) {
      if (!disc.returning) {
        disc.returning = true;
        disc.outboundSeconds = 0;
        announce(state, weaponDefinition.id === "grappling-hook" ? "Rappel du grappin." : "Rappel du Smart Disc.", 1.2, "routine");
      }
      return;
    }
  }
  if (player.weaponCooldown > 0) return;
  if (hunterModelUsesWristAimV275(weapon.id, appearance) && wristCannonActionBlocked(state)) return;
  // Produced firearms require the same authored launch point as their visible model.
  if ((weapon.id === "rifle" || weapon.id === "energy-rifle" || weapon.id === "spear-gun" || weapon.id === "wrist-cannon" || modelId === "oni-chain-whip-phg") &&
    !producedArsenalVisualFor(appearance ?? {}, weapon.id)?.muzzle) return;
  if (weaponDefinition.attackType === "melee" && !profile.rangedPrimary) {
    playerMelee(state, mission, loadout, inventory, appearance);
    return;
  }
  if (weapon.id === "laser-mine" && (state.paused || state.player.health <= 0 || wristCannonActionBlocked(state) ||
    !modelId || !nativeLaserMineAsset(modelId))) return;
  const attack = resolveWeaponModelAttack(weapon.id, weapon, player.weaponChargeSeconds, modelId);
  if (profile.requiresGrounded && !player.grounded) {
    announce(state, weaponMechanismMessage("grounded-required"), 1.5);
    return;
  }
  if ((profile.mechanism === "sonic" || profile.mechanism === "targeting") && wristCannonActionBlocked(state)) return;
  if (state.energyWeaponsLocked && attack.energyCost > 0) {
    announce(
      state,
      mission.id === "ruins-ancient-guardian"
        ? "Champ du Gardien : plasma brouillé. Utilise une arme cinétique, un couvert ou la distance."
        : "Impulsion du sanctuaire : arme énergétique verrouillée.",
      1.8,
    );
    return;
  }
  if (attack.energyCost > 0 && player.energy < attack.energyCost) {
    announce(state, "Énergie insuffisante.", 1.5);
    return;
  }
  if (attack.staminaCost > 0 && player.stamina < attack.staminaCost) {
    announce(state, "Endurance insuffisante.", 1.5);
    return;
  }
  if (attack.ammoCost > 0 && player.weaponAmmo[slotIndex] <= 0) {
    announce(state, "Munitions épuisées.", 1.5);
    return;
  }
  if (profile.mechanism === "stabilizer" && !loadout.weaponIds.includes("plasma-caster")) {
    announce(state, "Équipe un canon d’épaule avec ce bras articulé.", 1.5);
    return;
  }
  const mineFrame = weapon.id === "laser-mine" ? solvePlayerRigFrame(state, player,
    player.aiming ? player.aimAngle : undefined, undefined, appearance) : null;
  const mineLaunch = mineFrame ? requestLaserMineThrow(state.laserMineNetwork, {
    origin: hunterWeaponProjectileOrigin(mineFrame, "laser-mine", player.aimAngle, appearance)!,
    angle: player.aimAngle, speed: attack.projectileSpeedPx, slot: slotIndex,
    damage: attack.damage, ammo: player.weaponAmmo[slotIndex],
  }, laserMineWorldFor(state.world, state.brokenPillarIds, player.height)) : null;
  if (mineLaunch && !mineLaunch.accepted) {
    announce(state, mineLaunch.reason === "empty" ? "Cinq mines au maximum. Récupère une mine posée à proximité."
      : "Lancer bloqué par la surface : dégage la main avant de poser la mine.", 2);
    return;
  }
  const scoutWorld = profile.mechanism === "recon" ? huntScoutWorldV1(state) : null;
  const scoutKind = isHuntScoutKindV1(profile.modelId) ? profile.modelId : null;
  if (profile.mechanism === "recon" && state.supportLeaseV2 &&
      (state.supportLeaseV2.kind !== scoutKind || !scoutKind || !player.weaponMechanics?.scoutsV1?.[scoutKind])) {
    announce(state, "Aucun soutien de ce modèle n’a été préparé pour cette sortie. Rejoins la volière ou la baie de reconnaissance.", 2.8);
    return;
  }
  const scoutDeployment = scoutWorld && scoutKind ? commandHuntScoutV1(
    player.weaponMechanics?.scoutsV1?.[scoutKind] ?? createHuntScoutV1(scoutKind, scoutWorld.owner),
    { type: "deploy" }, scoutWorld) : null;
  if (profile.mechanism === "recon" && !scoutDeployment?.accepted) {
    announce(state, huntScoutCommandMessageV1(scoutDeployment?.reason ?? "invalid-order"), 1.8);
    return;
  }
  const mechanism = requestWeaponMechanismFire(player.weaponMechanics, profile,
    player.weaponAmmo[slotIndex], attack.chargeRatio, false, { grounded: player.grounded });
  player.weaponMechanics = mechanism.state;
  if (!mechanism.accepted) {
    player.weaponChargeSeconds = 0;
    announce(state, weaponMechanismMessage(mechanism.reason), 1.5);
    return;
  }

  disturbCloak(state, weaponDefinition.id);
  player.weaponCooldown = attack.cooldownSeconds;
  player.weaponChargeSeconds = 0;
  if (hunterModelUsesWristAimV275(weapon.id, appearance) || profile.mechanism === "sonic") player.wristCannonFirePoseSeconds = 0.18;
  player.energy = Math.max(0, player.energy - attack.energyCost);
  player.stamina = Math.max(0, player.stamina - attack.staminaCost);
  if (attack.ammoCost > 0) player.weaponAmmo[slotIndex] -= 1;
  if (mineLaunch?.accepted) {
    state.laserMineNetwork = mineLaunch.state;
    state.playerUsedRangedWeapon = true; state.playerUsedEnergyWeapon = true;
    emitNoise(state, "weapon", attack.noiseLoudness, attack.noiseRadius, mineFrame!.anchors.handGrip);
    queueSound(state, "weapon-switch");
    announce(state, "Mine lancée : ancrage puis armement. Deux mines reliées activent le réseau laser.", 2.4);
    return;
  }
  if (["targeting", "sonic", "shield", "stabilizer", "recon"].includes(profile.mechanism)) {
    if (profile.mechanism === "recon") {
      if (scoutDeployment?.accepted && scoutKind) {
        player.weaponMechanics.scoutsV1 = { ...player.weaponMechanics.scoutsV1, [scoutKind]: scoutDeployment.state };
        player.weaponMechanics.droneModelId = null;
        player.weaponMechanics.droneRemainingSeconds = 0;
        player.weaponMechanics.dronePulseRemainingSeconds = 0;
        announce(state, HUNT_SCOUT_PROFILES_V1[scoutKind].label + " déployé. Ordres de reconnaissance disponibles.", 2);
      }
    } else if (profile.mechanism === "shield") {
      player.weaponMechanics.shieldModelId = profile.modelId;
      player.weaponMechanics.shieldRemainingSeconds = 1.4;
      announce(state, "Bouclier déployé : garde frontale, absorption contre énergie.", 1.5);
    } else if (profile.mechanism === "stabilizer") {
      player.weaponMechanics.stabilizerModelId = profile.modelId;
      player.weaponMechanics.stabilizerRemainingSeconds = 8;
      announce(state, "Bras stabilisé : sélectionne le plasmacaster. Visée assistée pendant huit secondes.", 2);
    } else {
      const centerOrigin = { x: player.x + player.width / 2, y: player.y + player.height * 0.4 };
      const origin = profile.mechanism === "sonic" ? hunterWeaponProjectileOrigin(
        solvePlayerRigFrame(state, player, undefined, wristCannonAimAngle(state), appearance), weapon.id,
        wristCannonAimAngle(state), appearance) ?? centerOrigin : centerOrigin;
      const targets = [...state.enemies, state.boss].filter(enemy => enemy.active && enemy.alive)
        .map(enemy => ({ enemy, center: { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 } }))
        .filter(({ center }) => weaponSonicConeContains(origin, center, player.aimAngle, attack.rangePx,
          profile.mechanism === "targeting" ? Math.PI / 3 : Math.PI / 5) &&
          !huntStructuralBarrierV94(origin, center, state.world.platforms) &&
          calculateLineOfSightOcclusion(origin, center, state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id))) < 0.5)
        .sort((a, b) => distance(origin, a.center) - distance(origin, b.center)).slice(0, attack.maxTargetHits);
      for (const { enemy } of targets) {
        if (profile.mechanism === "sonic") {
          damageEnemy(state, mission, enemy, attack.damage, "weapon");
          applyProducedWeaponImpactControl(state, enemy, weapon.id, modelId);
        } else enemy.scanned = true;
      }
      state.scanPulse = profile.mechanism === "sonic" ? 0.35 : 0.55;
      announce(state, profile.mechanism === "sonic" ? `Onde sonique : ${targets.length} cible(s) touchée(s).`
        : `Repérage du gantelet : ${targets.length} signature(s) relevée(s).`, 1.5);
      emitNoise(state, "weapon", attack.noiseLoudness, attack.noiseRadius, origin);
    }
    queueSound(state, profile.mechanism === "sonic" ? "plasma" : profile.mechanism === "targeting" ? "scan" : "weapon-switch");
    return;
  }
  const speed = Math.max(420, attack.projectileSpeedPx);
  const nativeBowMuzzle = weapon.id === "yautja-bow" && !!producedArsenalVisualFor(appearance ?? {}, weapon.id)?.muzzle;
  const rigFrame = solvePlayerRigFrame(
    state,
    player,
    weapon.id === "yautja-bow" && !nativeBowMuzzle || ((hunterWeaponUsesHandAim(weapon.id) || profile.rangedPrimary) && player.aiming)
      ? player.aimAngle : undefined,
    hunterModelUsesWristAimV275(weapon.id, appearance) ? wristCannonAimAngle(state) : undefined,
    appearance,
  );
  const projectileOrigin = hunterWeaponProjectileOrigin(rigFrame, weapon.id,
    player.aiming || hunterModelUsesWristAimV275(weapon.id, appearance) ? player.aimAngle : undefined, appearance)!;
  const plasmaLock = weapon.id === "plasma-caster" && player.aiming && player.maskOn
    ? state.plasmaLock
    : null;
  const angle = plasmaLock?.progress === 1
    ? Math.atan2(plasmaLock.point.y - projectileOrigin.y, plasmaLock.point.x - projectileOrigin.x)
    : player.aimAngle;
  for (let burstIndex = 0; burstIndex < profile.burstCount; burstIndex += 1) state.projectiles.push({
    id: state.nextProjectileId++,
    x: projectileOrigin.x,
    y: projectileOrigin.y,
    velocityX: Math.cos(angle) * speed,
    velocityY: Math.sin(angle) * speed + (weapon.id === "yautja-bow" && !nativeBowMuzzle ? -15 : 0),
    radius: attack.projectileRadius,
    damage: attack.damage / profile.burstCount,
    hostile: false,
    // V146 lights: the player's plasma colour, else the weapon's authored colour.
    color: weapon.id === "plasma-caster" && state.plasmaColorV146 ? state.plasmaColorV146 : weaponDefinition.color,
    life:
      attack.recovery === "return"
        ? Math.max(4, (attack.rangePx / Math.max(1, speed)) * 3)
        : Math.max(0.8, attack.rangePx / Math.max(1, speed)),
    source: "weapon",
    weaponId: weapon.id,
    ...(modelId ? { weaponModelId: modelId } : {}),
    ...(burstIndex > 0 ? { launchDelaySeconds: burstIndex * profile.burstIntervalSeconds } : {}),
    coverGraceSeconds: 0.14,
    weaponSlotIndex: slotIndex,
    maximumAmmo: weaponModelAmmunitionCapacity(weapon.id, modelId, weapon.ammo) ?? undefined,
    recovery: attack.recovery,
    spentPickup: false,
    hitEnemyIds: [],
    maxTargetHits: attack.maxTargetHits,
    splashRadius: attack.splashRadius,
    returning: false,
    outboundSeconds:
      attack.recovery === "return"
        ? Math.max(0.5, (attack.rangePx / Math.max(1, speed)) * 0.72)
        : undefined,
    flightSpeed: speed,
  });
  queueSound(
    state,
    attack.energyCost > 0 ? "plasma" : "weapon-switch",
  );
  if (attack.energyCost > 0 && appearance) requestHunterMaskFlash(state, appearance, "weapon");
  state.playerUsedRangedWeapon = true;
  state.playerUsedEnergyWeapon = attack.energyCost > 0;
  if (mission.id === ACHERON_VACUUM_MISSION && state.playerUsedEnergyWeapon) {
    activeAcheronCues(state).plasmaUntil = state.elapsed + 2;
  }
  emitNoise(
    state,
    "weapon",
    attack.noiseLoudness,
    attack.noiseRadius,
    projectileOrigin,
  );
  if (attack.chargeRatio >= 0.95) {
    announce(
      state,
      weapon.id === "plasma-caster"
        ? "Plasmacaster : charge maximale."
        : weapon.id === "energy-rifle"
          ? "Fusil énergétique : charge maximale."
        : "Arc Yautja : tension maximale.",
      1.2,
    );
    if (state.screenShakeEnabled && attack.energyCost > 0) {
      state.screenShake = Math.max(state.screenShake, (player.weaponMechanics.stabilizerRemainingSeconds > 0 ? 3 : 6));
    }
  }
}

function playerScan(state: GameState, mission: MissionDefinition): void {
  const player = state.player;
  if (state.customLevel?.authoredScene) {
    if (player.scanCooldown > 0) return;
    const observed = stepAuthoredHuntV1(state, mission, 0, 'scan');
    player.scanCooldown = .5;
    for (const enemy of [...state.enemies, ...(state.boss.authoredActorIdV1 ? [state.boss] : [])]) {
      if (enemy.active && enemy.alive && !enemy.scanned &&
        distance({ x: player.x + player.width / 2, y: player.y + player.height / 2 },
          { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 }) <= 230) {
        enemy.scanned = true; state.scans += 1;
      }
    }
    if (observed) state.scans += 1;
    else announce(state, 'Approche un repère d’observation encore actif, sur son appui.', 2.2, 'routine');
    return;
  }
  const scan = WRISTCOMP_SCAN.signatures;
  if (player.scanCooldown > 0 || player.energy < scan.cost) return;
  player.scanCooldown = scan.recoverySeconds;
  player.energy -= scan.cost;
  state.scanPulse = 0.55;
  queueSound(state, "scan");
  let discovered = 0;
  const observations: WristcompEntry[] = [];
  const center = {
    x: player.x + player.width / 2,
    y: player.y + player.height / 2,
  };

  for (const [index, node] of state.scanNodes.entries()) {
    if (distance(center, node) > scan.traceRange) continue;
    observations.push({
      id: `signature:${node.id}`, kind: "signature", label: `Signature ${index + 1}`,
      x: node.x, y: node.y, observedAt: state.elapsed,
    });
    if (!node.scanned) {
      node.scanned = true;
      state.scans += 1;
      discovered += 1;
      addHonor(
        state,
        `scan-${node.id}`,
        "Signature étudiée",
        3,
        "scan",
      );
    }
  }
  for (const enemy of [
    ...state.enemies,
    ...(state.boss.active ? [state.boss] : []),
  ]) {
    const contact = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
    if (!enemy.alive || !enemy.active || distance(center, contact) > scan.contactRange) continue;
    const label = enemy.boss ? mission.targetName : riteSourceLabelV77(enemy.archetype);
    observations.push({
      ...contact, id: `contact:${enemy.id}`, kind: "contact", label, observedAt: state.elapsed,
    });
    if (!enemy.scanned) {
      enemy.scanned = true;
      state.scans += 1;
      discovered += 1;
      if (enemy.boss) {
        const studyRule = mission.honorRules.find(
          (rule) => rule.condition === "target-scanned-before-strike",
        );
        addHonor(
          state,
          studyRule ? honorRuleEventId(studyRule) : "scan-primary-target",
          studyRule?.label ?? `Analyse de ${mission.targetName}`,
          studyRule?.bonus ?? 5,
          "scan",
        );
      }
    }
  }
  // The previous encounter's source-bound marker is evidence only if the
  // hunter has physically reached its terrain and paid for a real biomask scan.
  // One historical reading must not mint honor, kill count or a new trophy.
  const oldEvidence = state.preyPreviousV1?.lastSeenR4 && !state.customLevel &&
    !state.wristcomp?.journal.some(entry => entry.id === OLD_PREY_EVIDENCE_ID_R4)
    ? oldPreyEvidenceScanR4({
        missionId: mission.id, targetId: mission.trophy.id, phase: state.phase,
        lastSeen: state.preyPreviousV1.lastSeenR4,
        targetAlreadyScanned: state.boss.scanned,
        hunter: center, bossWidth: state.boss.width,
        floorY: state.world.floorY, scanRange: scan.traceRange,
        elapsedSeconds: state.elapsed,
      })
    : null;
  if (oldEvidence) observations.push(oldEvidence);
  state.wristcomp = recordWristcompReading(state.wristcomp ?? EMPTY_WRISTCOMP, "signatures", observations);
  const analyzedBoss = observations.some(entry => entry.id === `contact:${state.boss.id}`);
  announce(
    state,
    analyzedBoss
      ? `${mission.targetName} · ${describeBossAudioDecoy(state.bossMechanics)}`
      : oldEvidence
        ? "Ancienne piste de Vey analysée. Dernier passage vérifié dans le wristcomp ; ce n'est pas sa position actuelle."
        : discovered > 0
        ? `${discovered} signature${discovered > 1 ? "s" : ""} analysée${
            discovered > 1 ? "s" : ""
          }.`
        : "Aucune nouvelle signature dans la portée du biomask.",
    analyzedBoss ? 3.5 : 2,
    analyzedBoss ? "tactical" : "routine",
  );
}

function playerTrackSurvey(state: GameState): void {
  const player = state.player;
  const scan = WRISTCOMP_SCAN.tracks;
  if (player.scanCooldown > 0 || player.energy < scan.cost) return;
  player.energy -= scan.cost;
  player.scanCooldown = scan.recoverySeconds;
  state.wristcompTrackPulse = scan.pulseSeconds;
  const center = { x: player.x + player.width / 2, y: player.y + player.height / 2 };
  const result = surveyWristcompTrack(state.tracks, center, state.elapsed,
    point => Boolean(huntStructuralBarrierV94(center, { x: point.x, y: point.y - 5 }, state.world.platforms)));
  state.wristcomp = recordWristcompReading(state.wristcomp ?? EMPTY_WRISTCOMP, "tracks", result ? [result] : []);
  queueSound(state, "scan");
  announce(state, result ? `Piste de ${result.label} enregistrée.` : "Aucune piste exploitable à proximité.", 2.2, "routine");
}

function canTreatWithMedicomp(state: GameState): boolean {
  const player = state.player;
  return player.health > 0 && player.grounded && !player.climbing &&
    player.melee.phase === "idle" && player.melee.defensePhase === "neutral" &&
    state.phase !== "dead" && state.phase !== "finished" &&
    !state.trophyExtracting && (!state.trophyVictory || state.trophyVictory.complete) &&
    !state.huntRites?.operation && !state.huntRites?.carryingCorpseId && !state.riteMenuCorpseId &&
    state.dropShip?.phase !== "boarding" && state.dropShip?.phase !== "departure";
}

function interruptPlayerMedicomp(state: GameState): void {
  const treatment = state.player.medicompTreatment;
  if (!treatment || treatment.interrupted) return;
  treatment.interrupted = true;
  announce(state, treatment.phase === "application"
    ? "Soin interrompu. Dose engagée, reprise possible."
    : "Préparation interrompue. Charge intacte.", 2.6, "tactical");
}

function playerHeal(state: GameState, busy: boolean): void {
  if (state.customLevel?.restrictions?.medicomp === false) {
    announce(state, 'Le Medicomp n’appartient pas à ce souvenir.', 2.8, 'tactical');
    return;
  }
  const player = state.player;
  const treatment = player.medicompTreatment;
  if (busy || !canTreatWithMedicomp(state)) {
    announce(state, "Medicomp indisponible. Immobilise-toi sur un appui dégagé.", 2, "tactical");
    return;
  }
  if (treatment && !treatment.interrupted) {
    interruptPlayerMedicomp(state);
    return;
  }
  if (treatment?.phase !== "application") {
    if (player.health >= player.maxHealth) {
      delete player.medicompTreatment;
      announce(state, "Intégrité maximale.", 1.5, "routine");
      return;
    }
    if (player.medicomps <= 0) {
      delete player.medicompTreatment;
      announce(state, "Aucune charge de Medicomp.", 1.5, "tactical");
      return;
    }
    if (player.healCooldown > 0) {
      announce(state, "Le Medicomp se réinitialise.", 1.5, "routine");
      return;
    }
  }
  if (treatment) treatment.interrupted = false;
  else player.medicompTreatment = {
    phase: "preparation",
    remainingSeconds: MEDICOMP_PHASE_SECONDS.preparation,
    interrupted: false,
  };
  // Admission has cleared active movement. Plant the feet before this tick's
  // displacement instead of carrying residual running inertia into the grip.
  player.velocityX = 0;
  player.aiming = false;
  forceDecloak(state);
}

function stepPlayerMedicomp(state: GameState, delta: number): void {
  const player = state.player;
  const treatment = player.medicompTreatment;
  if (!treatment || treatment.interrupted) return;
  if (!canTreatWithMedicomp(state)) {
    interruptPlayerMedicomp(state);
    return;
  }
  player.aiming = false;
  const remaining = treatment.remainingSeconds - delta;
  if (medicompPainCueCrossedV270(treatment, remaining)) {
    triggerHuntFaceCue(state, "pain", state.elapsed);
    queueSound(state, "yautja-pain");
    emitNoise(state, "vocalization", .68, 420,
      { x: player.x + player.width / 2, y: player.y + player.height * .2 });
  }
  if (remaining > 0) {
    treatment.remainingSeconds = remaining;
    return;
  }
  if (treatment.phase === "preparation") {
    if (player.medicomps <= 0 || player.health >= player.maxHealth) {
      delete player.medicompTreatment;
      announce(state, player.medicomps <= 0 ? "Aucune charge de Medicomp." : "Intégrité maximale.", 1.7);
      return;
    }
    player.medicomps -= 1;
    player.medicompTreatment = { phase: "application", remainingSeconds: MEDICOMP_PHASE_SECONDS.application, interrupted: false };
    queueSound(state, "medicomp");
    emitNoise(state, "medicomp", 0.38, 270, { x: player.x + player.width / 2, y: player.y + player.height / 2 });
    return;
  }
  delete player.medicompTreatment;
  player.health = Math.min(player.maxHealth, player.health + player.maxHealth * 0.46);
  player.healCooldown = 2;
  announce(state, "Soin terminé. Intégrité restaurée.", 2.5);
}

function medicompPersistenceKey(player: PlayerState): string {
  const treatment = player.medicompTreatment;
  return treatment ? `${treatment.phase}:${treatment.interrupted}` : "idle";
}

function uniqueTrophyClaimId(
  state: GameState,
  mission: MissionDefinition,
  sourceId = "apex",
): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return `${mission.id}-${sourceId}-${uuid}`;
  const sequence = state.nextSignalId++;
  return `${mission.id}-${sourceId}-${Date.now().toString(36)}-${sequence.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`.slice(0, 128);
}

/** Secondary positions are checkpoint-compatible, but their live source owns the anchor. */
function syncSecondaryTrophyAnchorsV111(state: GameState): void {
  for (const drop of state.regularTrophyDrops) {
    const source = trophyHarvestSourceForDrop(drop, state.enemies);
    if (source) Object.assign(drop, trophyHarvestPoint(source));
  }
}

function activeTrophyHarvestTargetV111(state: GameState): { point: Vec2; reach: number } | null {
  if (state.regularTrophyDropId) {
    const drop = state.regularTrophyDrops.find(entry => entry.id === state.regularTrophyDropId);
    const source = drop ? trophyHarvestSourceForDrop(drop, state.enemies) : null;
    return source ? { point: trophyHarvestPoint(source), reach: SECONDARY_TROPHY_REACH } : null;
  }
  return state.phase === "trophy" && state.boss.active && !state.boss.alive &&
    state.boss.health === 0 && !state.trophyClaim
    ? { point: trophyHarvestPoint(state.boss, 52), reach: APEX_TROPHY_REACH } : null;
}

function canContinueTrophyHarvestV111(state: GameState): boolean {
  const target = activeTrophyHarvestTargetV111(state);
  return target !== null && trophyHarvestInReach(
    state.player, target.point, state.world.platforms, target.reach,
  );
}

function interruptTrophyHarvestV111(state: GameState): void {
  state.trophyExtracting = false;
  state.trophyExtraction = 0;
  state.trophyRitual = null;
  state.ritualAssistV112 = undefined;
  state.regularTrophyDropId = null;
  announce(state, "Prélèvement interrompu : reste en appui près de la proie, sans obstacle.", 2.8);
}

/** Old V18 part IDs also classify human equipment as skulls. Only inspected
 * anatomical object kinds on non-human prey use that secondary cutting burst;
 * the dedicated harvest-skull rite owns the human anatomical presentation. */
function secondaryTrophyCutsAnatomyV270(source: EnemyState, partId: string): boolean {
  if (source.kind === "human" || partId === "mask" || partId === "insignia") return false;
  const art = enemyTrophyGameplayForEnemyId(source.archetype);
  return art?.objectKind === "hard-anatomy" || art?.objectKind === "soft-anatomy";
}

function finishTrophyExtraction(
  state: GameState,
  mission: MissionDefinition,
): void {
  // The final gesture rechecks the same real source and physical reach.
  if (!state.trophyExtracting || state.trophyRitual?.status !== "complete" ||
      !canContinueTrophyHarvestV111(state)) {
    interruptTrophyHarvestV111(state);
    return;
  }
  if (state.regularTrophyDropId) {
    const drop = state.regularTrophyDrops.find(
      (entry) => entry.id === state.regularTrophyDropId,
    );
    state.trophyExtracting = false;
    state.trophyExtraction = 0;
    state.trophyRitual = null;
    state.regularTrophyDropId = null;
    if (!drop || drop.collected) {
      announce(state, "Cette prise n’est plus disponible.", 1.6);
      return;
    }
    drop.collected = true;
    const sourceEnemy = state.enemies.find(
      (enemy) => enemy.id === drop.enemyRuntimeId,
    );
    if (
      sourceEnemy &&
      secondaryTrophyCutsAnatomyV270(sourceEnemy, drop.claim.partId)
    ) spawnGore(state, sourceEnemy, "trophy");
    queueSound(state, "trophy");
    addHonor(
      state,
      `secondary-trophy-${drop.id}`,
      `Prise secondaire : ${drop.name}`,
      2,
      "objective",
    );
    announce(
      state,
      `${drop.name} prélevé et scellé. La chasse continue.`,
      3.2,
      "narrative",
    );
    return;
  }

  const elapsedSinceBoss =
    state.bossDefeatedAt === null
      ? Number.POSITIVE_INFINITY
      : state.elapsed - state.bossDefeatedAt;
  const healthRatio = state.player.health / state.player.maxHealth;
  const quality: TrophyQuality =
    elapsedSinceBoss <= mission.boss.trophyWindowSeconds * 0.45 &&
    healthRatio >= 0.75 &&
    !state.secondWindUsed
      ? "flawless"
      : elapsedSinceBoss <= mission.boss.trophyWindowSeconds &&
          healthRatio >= 0.5
        ? "elite"
        : healthRatio >= 0.25
          ? "blooded"
          : "worthy";
  const trophyIntegrity=anatomyIntegrityV112(state.boss.riteIntegrityLossV112);
  const condition: TrophyClaim["condition"] = trophyIntegrity>=85 ? "pristine" : trophyIntegrity>=55 ? "intact" : "damaged";

  state.trophyQuality = quality;
  state.trophyClaimedAt = state.elapsed;
  state.trophyExtracting = false;
  state.trophyExtraction = 1;
  state.trophyCarried = true;
  state.trophyRitual = null;
  state.trophyVictory = createTrophyVictory();
  state.dropShip = state.customLevel?.id.startsWith("ship-boarding-") ? null : createDropShipArrival();
  state.trophyClaim = {
    id: uniqueTrophyClaimId(state, mission),
    definitionId: mission.trophy.id,
    targetName: mission.targetName,
    targetKind: mission.targetKind,
    partId: mission.trophy.partId,
    quality,
    condition,
  };
  state.phase = "extraction";
  spawnExtractionThreat(state, mission);
  if (mission.trophy.partId !== "mask" && mission.trophy.partId !== "insignia") {
    spawnGore(state, state.boss, "trophy");
  }
  queueSound(state, "trophy");
  addHonor(
    state,
    "trophy-claimed",
    mission.trophy.name,
    12,
    "objective",
  );
  announce(
    state,
    `${mission.trophy.name} : prise récupérée et scellée. Le chasseur célèbre sa victoire ; vaisseau en approche.`,
    5,
    "narrative",
  );
}

/**
 * SYS-01: request a physical retreat. Does not grant mission success, trophy,
 * cargo or honor. The player still has to traverse the level and board alive.
 * This follows the same hostile extraction, boarding and companion rules as
 * a successful Apex hunt.
 */
function orderHuntRetreatV1(state: GameState): string | null {
  if (state.customLevel?.authoredScene?.extractionMode === 'memory')
    return 'Ce souvenir se clôt au seuil de sortie ; tu peux aussi abandonner le fragment.';
  // A ship already being boarded has an explicitly authored reverse route
  // back to its original airlock; spawning a planetary drop ship *inside*
  // an enemy hull would violate both geometry and cultural continuity.
  if (state.customLevel?.id.startsWith("ship-boarding-")) {
    return "À bord d'une coque ennemie, choisis le repli par les coursives vers ton sas d'amarrage.";
  }
  const refusal = huntRetreatRefusalV1({
    phase: state.phase,
    health: state.player.health,
    isHarvesting: state.trophyExtracting,
    hasFieldOperation: Boolean(state.huntRites?.operation || state.huntRites?.carryingCorpseId || state.riteMenuCorpseId),
    carriesApexTrophy: state.trophyCarried,
    dropShipPhase: state.dropShip?.phase ?? null,
  });
  if (refusal) return refusal;
  state.retreatRequestedV1 = true;
  state.phase = "extraction";
  state.dropShip = createDropShipArrival();
  return null;
}

const EXTRACTION_BEACON_REACH = 115;

function hasExtractionFootingV112(state: GameState): boolean {
  const { player, world } = state;
  return player.grounded && !player.climbing &&
    Math.abs(player.y + player.height - world.extraction.y) <= 24;
}

function interact(
  state: GameState,
  mission: MissionDefinition,
): void {
  if (state.customLevel?.authoredScene && state.phase !== 'extraction') {
    if (stepAuthoredHuntV1(state, mission, 0, 'interact')) return;
    const actor = state.customLevel.authoredScene.actors.find(actor => actor.disposition === 'neutral' &&
      (!actor.enabledAfter || state.completedObjectives.has(actor.enabledAfter)) &&
      Math.abs(state.player.x + state.player.width / 2 - actor.x) <= 100 &&
      Math.abs(state.player.y + state.player.height - actor.y) <= 68 && state.player.grounded);
    if (actor?.dialogue) { announce(state, actor.dialogue, 4, 'narrative'); return; }
  }
  const source = state.reserveCaptureV2;
  if (source && !source.secure) {
    const actor = state.enemies.find(enemy => enemy.id === source.config.actorId);
    if (actor?.alive && actor.active && actor.health > 0 && actor.restrainedUntil > state.elapsed && source.net) {
      const hunterX = state.player.x + state.player.width / 2, hunterY = state.player.y + state.player.height / 2;
      const event = { tick: huntCaptureTickV2(state.elapsed), targetHealth: actor.health, hunterX, hunterY,
        targetX: clamp(hunterX, actor.x, actor.x + actor.width), targetY: clamp(hunterY, actor.y, actor.y + actor.height) };
      if (Math.hypot(event.hunterX - event.targetX, event.hunterY - event.targetY) <= HUNT_CAPTURE_REACH_V2) {
        const secured = secureHuntCaptureV2(source, event);
        if (!secured) { announce(state, 'Le rôle de cet individu ne permet pas encore une capture : observe une hostilité réelle avant de le sécuriser.', 4); return; }
        state.reserveCaptureV2 = secured; actor.active = false; actor.waveActivationAt = null;
        actor.velocityX = 0; actor.pendingAttackId = null; actor.telegraph = 0;
        const refusal = orderHuntRetreatV1(state);
        if (refusal) { state.reserveCaptureV2 = source; actor.active = true; announce(state, refusal, 4); return; }
        const profile = reserveCaptureDefinitionV2(source.config.profileSource, source.config.profileDefinitionId)!;
        announce(state, profile.name + ' sécurisé' + (profile.bodyKind === 'synthetic' || profile.bodyKind === 'flora' ? ' intact en confinement.' : ' vivant au filet.') +
          ' Une prise à bord du harnais. Rejoins la balise et embarque avec [E].', 7, 'narrative');
        queueSound(state, 'field-secure'); return;
      }
    }
  }
  if (state.boardingCaptivesV10?.length) {
    const freed=freeBoardingCaptiveV10(state.boardingCaptivesV10,
      state.player,state.world);
    if(freed){
      const actor=state.boardingCaptivesV10.find(c=>c.id===freed);
      announce(state,(actor?.name ?? "Captif")+" libéré de ses entraves. Accompagne-le jusqu'au sas.",4,"narrative");
      queueSound(state,"field-secure");
      return;
    }
  }
  // The return console, valve and hatch own this interaction. Weapon, cloak,
  // movement and all combat controls still use the same native input hub.
  if (state.boardingReturnV13?.phase === "return") return;
  syncSecondaryTrophyAnchorsV111(state);
  if (!state.customLevel && isExplorationMission(mission.id) && !state.trophyExtracting) {
    const interaction = interactWithExplorationRegion(mission.id, state.exploration, state.player);
    if (interaction) {
      if (interaction.changed) {
        const previousBonus = explorationBonuses(state.exploration).maxEnergy;
        state.exploration = interaction.progress;
        const bonusGained = explorationBonuses(state.exploration).maxEnergy - previousBonus;
        state.player.maxEnergy += bonusGained;
        state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + bonusGained);
        state.world = applyExplorationWorld(state.world, state.exploration);
        queueSound(state, "objective");
      }
      announce(state, interaction.message, 4, interaction.changed ? "narrative" : "routine");
      return;
    }
  }
  const playerCenter = {
    x: state.player.x + state.player.width / 2,
    y: state.player.y + state.player.height / 2,
  };
  if (
    state.bossMechanics.missionId === "volcano-bad-blood" &&
    state.bossMechanics.purgeSeconds !== null &&
    !state.bossMechanics.purgeResolved
  ) {
    const purgeConsole = state.purgeConsoleNodes.find(
      (node) => !node.recovered && distance(playerCenter, node) <= 110,
    );
    if (purgeConsole) {
      purgeConsole.recovered = true;
      state.disabledConsoleId = purgeConsole.id;
      emitNoise(state, "melee", 0.42, 270, purgeConsole);
      announce(
        state,
        `Console ${purgeConsole.id.slice(-1).toUpperCase()} neutralisée.`,
        2,
      );
      return;
    }
  }
  if (state.phase === "target") {
    const nearby = state.recoveryNodes.find(
      (node) => !node.recovered && distance(playerCenter, node) <= 105,
    );
    if (nearby) {
      nearby.recovered = true;
      addHonor(
        state,
        `recover-${nearby.id}`,
        "Technologie du clan sécurisée",
        5,
        "objective",
      );
      announce(state, "Technologie récupérée.", 2, "narrative");
      return;
    }
  }
  if (
    (state.phase === "tracking" || state.phase === "target") &&
    !state.trophyExtracting
  ) {
    const nearbyDrop = state.regularTrophyDrops
      .filter(
        (drop) =>
          trophyHarvestSourceForDrop(drop, state.enemies) !== null &&
          trophyHarvestInReach(state.player, drop, state.world.platforms),
      )
      .reduce<RegularTrophyDrop | null>(
        (nearest, drop) =>
          !nearest ||
          distance(playerCenter, drop) < distance(playerCenter, nearest)
            ? drop
            : nearest,
        null,
      );
    if (nearbyDrop) {
      state.regularTrophyDropId = nearbyDrop.id;
      state.trophyExtracting = true;
      state.trophyExtraction = 0;
      state.ritualAssistV112 = undefined;
      // Secondary claims use a shorter three-gesture field rite and never
      // trigger the Apex victory pose, shuttle or mission phase transition.
      state.trophyRitual = createTrophyRitual(
        `${mission.id}:${nearbyDrop.sourceEnemyId}:${nearbyDrop.id}`,
        3,
      );
      forceDecloak(state);
      announce(
        state,
        `Prise secondaire : ${nearbyDrop.name}. Observe puis suis les trois glyphes.`,
        3,
      );
      return;
    }
  }
  if (
    state.phase === "trophy" &&
    state.boss.active && !state.boss.alive && state.boss.health === 0 &&
    trophyHarvestInReach(state.player, trophyHarvestPoint(state.boss, 52),
      state.world.platforms, APEX_TROPHY_REACH)
  ) {
    if (
      state.bossMechanics.missionId === "volcano-bad-blood" &&
      !state.bossMechanics.purgeResolved &&
      (state.bossMechanics.purgeSeconds !== null ||
        state.boss.health / state.boss.maxHealth <= 0.18)
    ) {
      announce(
        state,
        "Le trophée sera détruit : neutralise d’abord les trois consoles.",
        2.5,
      );
      return;
    }
    if (!state.trophyExtracting) {
      state.regularTrophyDropId = null;
      state.trophyExtracting = true;
      state.trophyExtraction = 0;
      state.ritualAssistV112 = undefined;
      state.trophyRitual = createTrophyRitual(
        `${mission.id}:${mission.trophy.id}`,
      );
      forceDecloak(state);
      announce(
        state,
        "Rite du trophée : suis la séquence GAUCHE, DROITE, LAMES et VALIDER au rythme du cercle.",
        3.2,
      );
    }
    return;
  }
  if (
    state.phase === "extraction" &&
    Math.abs(playerCenter.x - state.world.extraction.x) <= EXTRACTION_BEACON_REACH
  ) {
    if (state.trophyVictory && !state.trophyVictory.complete) {
      announce(state, "Achève le rite de victoire avant l’embarquement.", 1.8);
      return;
    }
    if (!hasExtractionFootingV112(state)) {
      announce(state, "Rejoins le sol au pied de la balise avant d’embarquer.", 2.6);
      return;
    }
    if (state.customLevel?.authoredScene?.extractionMode === 'memory') {
      if (huntAuthoredReadyForExtractionV1(state.customLevel.authoredScene, state.completedObjectives))
        state.authoredMemoryExitRequestedV1 = true;
      return;
    }
    if (state.customLevel?.id.startsWith("ship-boarding-")) {
      // Fin de l'aller : l'équipe reste physiquement sur cette coque.
      // L'extraction du groupe aura lieu dans l'instance de retour, et non
      // dans un faisceau de dropship sur un pont hostile.
      state.boardingExitRequestedV6 = true;
      announce(state, "Objectif rempli. Le sas de retour s'ouvre par les coursives.", 3, "tactical");
      return;
    }
    state.dropShip ??= createDropShipArrival();
    const missing = state.insertion ? missingHuntCompanions(state.insertion, state.world) : [];
    if (missing.length) {
      announce(state, `Triade incomplète : ${missing.map(member => expeditionMember(member.id)!.name).join(', ')}. ` +
        'Rassemble-les à la balise, stabilise un blessé à portée, ou choisis « Extraire sans lui » dans les ordres.', 5);
      return;
    }
    if (!requestHuntSupportExitV2(state, "extraction")) return;
    const shipStep = stepDropShip(state.dropShip, {
      deltaSeconds: 0,
      playerAtBeacon: true,
      requestBoarding: true,
    });
    state.dropShip = shipStep.state;
    if (shipStep.boardingAccepted) {
      if (state.insertion) beginHuntCompanionBoarding(state.insertion, state.world);
      forceDecloak(state);
      state.player.invulnerability = Math.max(
        state.player.invulnerability,
        5,
      );
      announce(state, "Faisceau verrouillé. Hissage vers la soute.", 2.4);
    } else if (state.dropShip.phase === "approach") {
      announce(state, "Vaisseau en approche : maintiens la zone sûre.", 1.8);
    }
    return;
  }
  const heritageField = heritageFieldHuntsV152.get(state);
  if (heritageField?.active() && canReadHuntHeritageFieldV152(state, heritageField.marker)) {
    const result = heritageField.read();
    if (result.ok) queueSound(state, "objective");
    announce(state, result.message, 5, result.ok ? "narrative" : "routine");
    return;
  }
  if (recoverPlayerLaserMine(state)) return;
  announce(state, "Rien à activer à portée.", 1.4, "routine");
}

function updateObjectiveFlow(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
): void {
  if (state.customLevel?.authoredScene) return;
  if (state.reserveCaptureV2) {
    state.boss.active = false;
    const actor = state.enemies.find(enemy => enemy.id === state.reserveCaptureV2!.config.actorId);
    if (actor && !actor.alive && state.phase === 'target') {
      orderHuntRetreatV1(state);
      announce(state, 'La cible est morte. Le retour ne pourra fournir aucune prise pour la Réserve.', 6, 'narrative');
    }
    return;
  }
  const scanObjective = objectiveByKind(mission, "scan");
  const recoverObjective = objectiveByKind(mission, "recover");
  const huntObjective = objectiveByKind(mission, "hunt");

  if (
    state.phase === "tracking" &&
    state.scanNodes.every((node) => node.scanned)
  ) {
    completeObjective(state, mission, scanObjective?.id);
    state.phase = "target";
    spawnEligibleWaves(
      state,
      mission,
      difficulty,
      "objective",
      scanObjective?.id ?? null,
    );
    const rememberedSector = state.preyPreviousV1?.lastSeenR4
      ? preySectorLabelR4(state.preyPreviousV1.lastSeenR4.sectorId) : null;
    announce(state, rememberedSector
      ? `Piste retrouvée : ${mission.targetName} a été suivi vers ${rememberedSector}.`
      : `${mission.targetName} peut désormais être pisté.`, 4, "narrative");
  }

  if (state.phase !== "target") return;
  if (
    recoverObjective &&
    state.recoveryNodes.length > 0 &&
    state.recoveryNodes.every((node) => node.recovered)
  ) {
    completeObjective(state, mission, recoverObjective.id);
    spawnEligibleWaves(
      state,
      mission,
      difficulty,
      "objective",
      recoverObjective.id,
    );
  }
  if (
    huntObjective &&
    state.supportKills >= huntObjective.targetCount
  ) {
    completeObjective(state, mission, huntObjective.id);
    spawnEligibleWaves(
      state,
      mission,
      difficulty,
      "objective",
      huntObjective.id,
    );
  }

  const supportReady =
    (!recoverObjective || state.completedObjectives.has(recoverObjective.id)) &&
    (!huntObjective || state.completedObjectives.has(huntObjective.id));
  const waveSpawnsPending = state.enemies.some(
    (enemy) => !enemy.active && enemy.waveActivationAt !== null,
  );
  if (supportReady && !waveSpawnsPending && !state.boss.active) {
    state.boss.active = true;
    if (!state.boss.alive && state.preyPreviousV1?.disposition === "unclaimed") {
      // Previously defeated body: complete the usual terrain and supporting
      // objectives before allowing the rite, without killing it a second time.
      state.phase = "trophy";
      state.bossDefeatedAt = 0;
      completeObjective(state, mission, objectiveByKind(mission, "boss")?.id);
      announce(state,
        "La dépouille non récupérée est retrouvée. Rejoins-la pour le rite du trophée.", 5, "narrative");
      return;
    }
    if (mission.id === "swamp-hydra") state.boss.hydraSurface = { kind: "emergence", at: state.elapsed };
    announce(
      state,
      state.customLevel ? `Cible détectée : ${mission.boss.name}.` : `Cible Apex détectée : ${mission.boss.name}.`,
      4,
      "narrative",
    );
  }
}

function selectWeaponSlot(
  state: GameState,
  loadout: Loadout,
  slotIndex: 0 | 1,
  appearance?: HunterAppearance,
): void {
  if (state.player.activeWeaponSlot === slotIndex) return;
  if (state.fieldGadgetsV1?.operation) state.fieldGadgetsV1 = { ...state.fieldGadgetsV1, operation: null };
  state.plasmaLock = null;
  state.player.activeWeaponSlot = slotIndex;
  state.player.weaponChargeSeconds = 0;
  const weapon = equippedWeapon(loadout, slotIndex);
  if (state.player.weaponMechanics) {
    const modelId = selectedProducedArsenal(appearance ?? {}, weapon.id)?.id;
    state.player.weaponMechanics = selectWeaponMechanism(state.player.weaponMechanics,
      resolveWeaponModelGameplay(weapon.id, modelId), state.player.weaponAmmo[slotIndex]);
  }
  queueSound(state, "weapon-switch");
  announce(state, `${weapon.name} sélectionné.`, 1.2, "routine");
}

function updateAimState(
  state: GameState,
  input: InputHub,
  loadout: Loadout,
  delta: number,
  inventory: PlayerInventory,
  appearance: HunterAppearance,
): void {
  const player = state.player;
  player.aiming = isHeld(input, "aim");
  const activeWeaponId = equippedWeapon(
    loadout,
    player.activeWeaponSlot,
  ).id;
  const plasmaSelected = activeWeaponId === "plasma-caster";
  const activeModelId = selectedProducedArsenal(appearance, activeWeaponId)?.id;
  const energySelected = resolveWeaponModelAttack(activeWeaponId,
    effectiveWeaponStats(activeWeaponId, inventory.weaponUpgrades[activeWeaponId]), 0, activeModelId).energyCost > 0;
  const plasmaBlocked = state.trophyExtracting ||
    Boolean(state.trophyVictory && !state.trophyVictory.complete) ||
    state.dropShip?.phase === "boarding" || state.dropShip?.phase === "departure" ||
    (player.melee?.phase ?? "idle") !== "idle" ||
    (player.melee?.defensePhase ?? "neutral") !== "neutral" ||
    Boolean(player.medicompTreatment && !player.medicompTreatment.interrupted);
  const plasmaAiming = player.aiming && plasmaSelected && !plasmaBlocked;
  if (
    player.aiming &&
    (!energySelected || (!plasmaBlocked && !state.energyWeaponsLocked)) &&
    player.weaponCooldown <= 0 &&
    weaponModelChargeRatio(activeWeaponId, 2, activeModelId) > 0
  ) {
    player.weaponChargeSeconds = Math.min(
      2,
      player.weaponChargeSeconds + Math.max(0, delta),
    );
  } else {
    player.weaponChargeSeconds = 0;
  }
  const handWeaponId = selectedHandWeapon(
    loadout,
    player.activeWeaponSlot,
  );
  const frame = solvePlayerRigFrame(
    state,
    player,
    handWeaponId && (hunterWeaponUsesHandAim(handWeaponId) ||
      resolveWeaponModelGameplay(handWeaponId, selectedProducedArsenal(appearance, handWeaponId)?.id).rangedPrimary) && player.aiming
      ? player.aimAngle
      : undefined,
    hunterModelUsesWristAimV275(activeWeaponId, appearance) ? wristCannonAimAngle(state) : undefined,
    appearance,
  );
  const origin = hunterModelUsesWristAimV275(activeWeaponId, appearance)
    ? hunterWeaponProjectileOrigin(frame, activeWeaponId, wristCannonAimAngle(state), appearance) ?? frame.anchors.handGrip
    : handWeaponId
    ? hunterWeaponProjectileOrigin(frame, handWeaponId, player.aiming ? player.aimAngle : undefined, appearance) ?? frame.anchors.handGrip
    : hunterWeaponProjectileOrigin(frame, activeWeaponId, player.aiming ? player.aimAngle : undefined, appearance) ?? frame.anchors.muzzle;
  const targets = [
    ...state.enemies.filter((enemy) => enemy.alive && enemy.active),
    ...(state.boss.active && state.boss.alive ? [state.boss] : []),
  ];
  // The latched gamepad aim still owns targeting after the trigger is released.
  const usingGamepadAim = input.gamepadHeld.has("aim") ||
    (input.accessibility?.aimInput === "toggle" && input.gamepadAimToggleV112 === true);
  const pointer = player.aiming && !usingGamepadAim ? input.pointerScreen : null;
  let aimPoint: Vec2 | null = null;
  if (pointer) {
    const minimumAimY = !state.customLevel && state.world.missionId === PILOT_MISSION_ID
      ? OSERIS_VERTICAL_BOUNDS.minY
      : state.customLevel ? (state.world.minY ?? 0) + 18 : 18;
    aimPoint = {
      x: clamp(pointer.x + state.cameraX, 0, state.world.width),
      y: clamp(pointer.y + (state.cameraY ?? 0), minimumAimY, state.world.floorY - 18),
    };
  }

  if (plasmaAiming) {
    const weapon = effectiveWeaponStats("plasma-caster", inventory.weaponUpgrades["plasma-caster"]);
    state.plasmaLock = player.maskOn && hunterInitialMaskState(appearance) && !state.energyWeaponsLocked
      ? stepHuntPlasmaLock(state.plasmaLock, {
          origin,
          aimPoint,
          maximumRange: weapon.rangePx,
          targets: state.bossThermalVisibility >= 0.3 ? targets : targets.filter(enemy => !enemy.boss),
          deltaSeconds: delta * ((player.weaponMechanics?.stabilizerRemainingSeconds ?? 0) > 0 ? 1.4 : 1),
          isBlocked: (from, to) => huntStructuralBarrierV94(from, to, state.world.platforms) ||
            state.world.covers.some(cover => !state.brokenPillarIds.has(cover.id) &&
              sweptProjectileImpactTime(from, to, 0, cover) !== null),
        })
      : null;
    if (state.plasmaLock && (!aimPoint || state.plasmaLock.progress === 1)) {
      aimPoint = state.plasmaLock.point;
    }
  } else {
    state.plasmaLock = null;
    if (!aimPoint) {
      const nearest = targets
        .map((enemy) => ({
          enemy,
          range: distance(origin, {
            x: enemy.x + enemy.width / 2,
            y: enemy.y + enemy.height / 2,
          }),
        }))
        .filter((entry) => entry.range <= 920)
        .sort((a, b) => a.range - b.range)[0]?.enemy;
      if (nearest) aimPoint = { x: nearest.x + nearest.width / 2, y: nearest.y + nearest.height * 0.42 };
    }
  }
  player.aimPoint.x = aimPoint?.x ?? origin.x + player.facing * 780;
  player.aimPoint.y = aimPoint?.y ?? origin.y;

  const dx = player.aimPoint.x - origin.x;
  const dy = player.aimPoint.y - origin.y;
  if (
    player.aiming &&
    Math.abs(dx) > 18 &&
    (player.melee?.phase ?? "idle") === "idle"
  ) {
    player.facing = dx >= 0 ? 1 : -1;
  }
  player.aimAngle = Math.atan2(dy, dx);
  const activeVisual = producedArsenalVisualFor(appearance, activeWeaponId);
  if (player.aiming && (activeWeaponId === "rifle" || activeWeaponId === "energy-rifle" || activeWeaponId === "spear-gun"
    || (activeWeaponId === "plasma-caster" || activeWeaponId === "yautja-bow" || hunterModelUsesWristAimV275(activeWeaponId, appearance) ||
      activeVisual?.registration.anchor === "shoulder-cannon") && !!activeVisual?.muzzle)) {
    player.aimAngle = solveProducedWeaponAim(state, activeWeaponId, appearance);
  }
}

function updateHunterRig(player: PlayerState, delta: number, extracting: boolean, scanning = false): void {
  const gauntletTarget = extracting || scanning ? 1 : 0;
  const bladesTarget =
    extracting ||
    player.attackFlash > 0 ||
    (player.melee?.phase ?? "idle") !== "idle"
      ? 1
      : 0;
  player.gauntletOpen +=
    (gauntletTarget - player.gauntletOpen) * Math.min(1, delta * 11);
  player.bladeExtension +=
    (bladesTarget - player.bladeExtension) * Math.min(1, delta * 18);

  const dreads = stepHunterDreadsV63({ angles: player.dreadAngles, velocities: player.dreadVelocities, drive: player.dreadDriveV1 },
    delta, player.velocityX * player.facing, player.velocityY, { facing: player.facing, x: player.x, y: player.y });
  player.dreadAngles = dreads.angles;
  player.dreadVelocities = dreads.velocities;
  player.dreadDriveV1 = dreads.drive;
}

function currentPredatorLeapWorld(state: GameState): PredatorLeapWorld {
  return {
    platforms: state.world.platforms, floorY: state.world.floorY, minY: state.world.minY ?? 0,
    minX: 0, maxX: !state.customLevel?.authoredScene && !state.boss.active && state.phase !== "extraction"
      ? Math.min(state.world.width - state.player.width, state.world.bossArena.x - 90)
      : state.world.width - state.player.width,
    gravity: GRAVITY,
  };
}

/** Apply one decision from the shared jump controller to the live actor. */
function applyPlayerJump(
  state: GameState, result: JumpAssistResult, direction: -1 | 1 = state.player.facing,
  holdTransferGrip = false,
): void {
  const player = state.player;
  state.jumpAssist = result.state;
  player.velocityY = result.jump
    ? result.velocityY * (state.fieldLoadV112?.jumpMultiplier ?? 1)
    : result.velocityY;
  if (!result.jump) return;
  const origin = { x: player.x + player.width / 2, y: player.y + player.height / 2 };
  player.grounded = false;
  if (result.jump === "climb") {
    const support = state.world.climbables.find(zone => zone.id === player.climbZoneId);
    const flexible = support?.kind === "vine" || support?.kind === "rope" || support?.kind === "chain";
    player.facing = direction;
    player.climbing = false;
    player.climbZoneId = null;
    player.climbReattachSeconds = CLIMB_TRAVERSAL.releaseSeconds;
    state.canopyTransfer = support
      ? { departedSupportId: support.id, remainingSeconds: 0, holdUntilReleased: holdTransferGrip }
      : undefined;
    if (player.canopySwing) {
      const release = releaseCanopySwingV112(player.canopySwing);
      player.velocityX = release.velocityX;
      player.velocityY = release.velocityY;
      player.canopySwing = null;
    } else {
      player.velocityX = direction * (flexible
        ? CLIMB_TRAVERSAL.flexibleLaunchSpeed
        : CLIMB_TRAVERSAL.rigidLaunchSpeed) * (state.fieldLoadV112?.movementMultiplier ?? 1);
    }
    emitNoise(state, "landing", 0.24, 210, origin);
  } else if (result.jump === "boost") {
    player.aerialBoostUsed = true;
    emitNoise(state, "landing", 0.42, 340, origin);
  } else emitNoise(state, "footstep", 0.3, 230, origin);
  queueSound(state, "jump");
}

function updatePlayerJump(state: GameState, input: InputHub, delta: number, actionLocked: boolean): void {
  const pressed = consume(input, "jump");
  const player = state.player;
  const canBoost = !player.aerialBoostUsed && state.exploration.abilityIds.includes("aerial-boost");
  const landingSoon = pressed && canBoost && !player.grounded && !player.climbing && player.velocityY >= 0 &&
    predictLandingWithinBuffer(player, state.world.platforms, state.world.floorY, GRAVITY);
  const moveRight = isHeld(input, "right"), moveLeft = isHeld(input, "left");
  const holdTransferGrip = moveRight !== moveLeft && isHeld(input, "up") && !isHeld(input, "down") &&
    input.accessibility?.gripInput !== "toggle";
  applyPlayerJump(state, stepJumpAssist(state.jumpAssist ?? freshJumpAssistState(), {
    deltaSeconds: delta, pressed, held: isHeld(input, "jump"), grounded: player.grounded,
    climbing: player.climbing, canBoost, velocityY: player.velocityY, landingSoon, actionLocked,
  }), moveRight === moveLeft ? player.facing : moveRight ? 1 : -1, holdTransferGrip);
}

/** Scout sensors and flight use the same visible solid geometry as the hunt. */
function huntScoutWorldV1(state: GameState): HuntScoutWorldV1 {
  const player = state.player;
  return {
    owner: { x: player.x + player.width / 2, y: player.y + player.height * 0.22, facing: player.facing },
    ownerAlive: player.health > 0 && state.phase !== "dead" && state.phase !== "finished",
    signalJammed: state.energyWeaponsLocked,
    targets: [...state.enemies, state.boss].filter(enemy => enemy.active && enemy.alive)
      .map(enemy => ({ id: enemy.id, x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2, alive: true })),
    obstacles: [...state.world.platforms.filter(platform => platform.collision === "solid"),
      ...state.world.covers.filter(cover => cover.protection >= 0.5 && !state.brokenPillarIds.has(cover.id))]
      .map(rect => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })),
    groundY: state.world.floorY,
    bounds: { minX: 0, maxX: state.world.width, minY: -1200, maxY: state.world.floorY },
  };
}

function selectedHuntScoutKindV1(appearance: HunterAppearance): HuntScoutKindV1 | null {
  const model = selectedProducedArsenal(appearance, "recon-drone")?.id;
  return isHuntScoutKindV1(model) ? model : null;
}

type HuntScoutTargetRequestV4 = { type: "begin"; order: "scout" | "patrol" } |
  { type: "point" | "pointer"; point: Vec2 } | { type: "cancel" } | { type: "center" } | { type: "reselect" };

function clearHuntScoutTargetV4(state: GameState): void {
  state.scoutTargetV4 = undefined;
  state.scoutTargetPreviewsV4 = undefined;
  state.scoutTargetPreviewAtV4 = undefined;
}

/** Planning is bounded to the native route-refresh interval, outside React. */
function refreshHuntScoutTargetV4(state: GameState, force = false): void {
  const target = state.scoutTargetV4;
  if (!target) return;
  if (state.paused || state.player.health <= 0 || state.phase === "dead" || state.phase === "finished") {
    clearHuntScoutTargetV4(state); return;
  }
  if (!force && state.scoutTargetPreviewAtV4 !== undefined && state.elapsed - state.scoutTargetPreviewAtV4 < 0.6) return;
  const scout = state.player.weaponMechanics?.scoutsV1?.[target.kind];
  state.scoutTargetPreviewAtV4 = state.elapsed;
  state.scoutTargetPreviewsV4 = scout ? Object.fromEntries((["scout", "patrol"] as const).map(type =>
    [type, previewHuntScoutOrderV4(scout, { type, point: target.point }, huntScoutWorldV1(state))])) : undefined;
}

/** A canvas click only edits a point. The normal simulation consumes the later
 * explicit order, against current resources, ownership and world geometry. */
function requestHuntScoutTargetV4(state: GameState, loadout: Loadout, appearance: HunterAppearance,
  request: HuntScoutTargetRequestV4): boolean {
  if (request.type === "cancel") { clearHuntScoutTargetV4(state); return true; }
  const kind = selectedHuntScoutKindV1(appearance);
  if (!kind || !loadout.weaponIds.includes("recon-drone") || state.paused || state.player.health <= 0 ||
    state.phase === "dead" || state.phase === "finished" || state.riteMenuCorpseId || state.huntRites?.operation ||
    state.trophyExtracting || state.supportLeaseV2 && state.supportLeaseV2.kind !== kind) return false;
  const world = huntScoutWorldV1(state), current = state.scoutTargetV4;
  if (request.type === "begin" || request.type === "center") {
    const target = beginHuntScoutTargetV4(kind, request.type === "begin" ? request.order : current?.order ?? "scout",
      world, { x: state.cameraX, y: state.cameraY ?? 0, width: VIEW_WIDTH, height: VIEW_HEIGHT });
    if (!target) return false;
    state.scoutTargetV4 = request.type === "center" ? { ...target, selecting: false } : target;
  } else {
    if (!current || current.kind !== kind) return false;
    if (request.type === "reselect") state.scoutTargetV4 = reselectHuntScoutTargetV4(current);
    else {
      if (request.type === "pointer" && !current.selecting) return false;
      const point = request.type === "pointer" ? {
        x: request.point.x + state.cameraX, y: request.point.y + (state.cameraY ?? 0),
      } : request.point;
      const selected = setHuntScoutTargetPointV4(current, point, world);
      if (selected === current) return false;
      state.scoutTargetV4 = selected;
    }
  }
  refreshHuntScoutTargetV4(state, true);
  return true;
}

function drawHuntScoutTargetV4(context: CanvasRenderingContext2D, state: GameState): void {
  const target = state.scoutTargetV4;
  if (!target || state.paused || state.phase === "dead" || state.phase === "finished") return;
  const preview = state.scoutTargetPreviewsV4?.[target.order];
  context.save(); context.strokeStyle = preview?.accepted ? "#9de9ca" : "#efb578";
  context.lineWidth = 2; context.setLineDash([6, 5]);
  const route = preview?.route ?? [];
  if (route.length) {
    const scout = state.player.weaponMechanics?.scoutsV1?.[target.kind];
    context.beginPath(); if (scout) context.moveTo(scout.x, scout.y);
    for (const point of route) context.lineTo(point.x, point.y);
    context.stroke();
  }
  context.setLineDash([]); const { x, y } = target.point;
  context.beginPath(); context.arc(x, y, 13, 0, Math.PI * 2);
  context.moveTo(x - 21, y); context.lineTo(x + 21, y);
  context.moveTo(x, y - 21); context.lineTo(x, y + 21); context.stroke();
  context.restore();
}

/** The stable sortie owner is independent of the renewed browser session ID. */
function fieldSupplyCheckpointMatchesV3(state: Pick<GameState, "fieldSupplyFlightV3">, checkpoint: MissionCheckpointPayload): boolean {
  if (!state.fieldSupplyFlightV3) return checkpoint.fieldSupplyFlightV3 === undefined;
  return !!checkpoint.fieldSupplyFlightV3 && isFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3) &&
    sameFieldSupplyFlightV3(state.fieldSupplyFlightV3, checkpoint.fieldSupplyFlightV3) &&
    !!fieldSupplyReportFromArsenalV3(state.fieldSupplyFlightV3, checkpoint.arsenal, "abandoned");
}
function huntSupportCheckpointMatchesV2(state: Pick<GameState, "supportLeaseV2">, checkpoint: MissionCheckpointPayload): boolean {
  if (!state.supportLeaseV2) return checkpoint.supportLeaseV2 === undefined;
  return !!checkpoint.supportLeaseV2 && sameHuntSupportSortieLeaseV2(state.supportLeaseV2, checkpoint.supportLeaseV2) &&
    isHuntSupportFlightConfigurationV2({ version: 2, lease: checkpoint.supportLeaseV2, scoutsV1: checkpoint.player.weaponMechanics?.scoutsV1 },
      state.supportLeaseV2.ownerCreatedAt, state.supportLeaseV2.missionId);
}
function huntSupportReportV2(state: GameState, outcome: HuntSupportSortieReportV2["outcome"]): HuntSupportSortieReportV2 | undefined {
  if (!state.supportLeaseV2) return undefined;
  const kind = state.supportLeaseV2.kind, scout = kind ? state.player.weaponMechanics?.scoutsV1?.[kind] : null;
  return { lease: { ...state.supportLeaseV2 }, outcome, scout: scout ? cloneHuntScoutV1(scout) : null };
}
function supportRetryPayloadV2(state: GameState, insertionCheckpoint: MissionCheckpointPayload): HuntPersistencePayload | null {
  if (!state.supportLeaseV2 && !state.fieldSupplyFlightV3) return null;
  const retry = state.lastCheckpoint ?? insertionCheckpoint;
  if (!huntSupportCheckpointMatchesV2(state, retry) || !fieldSupplyCheckpointMatchesV3(state, retry)) return null;
  const serialized = serializeActiveHuntCheckpoint(retry, state.lastCheckpoint ? state.nextCheckpointIndex : 0);
  return serialized ? { snapshot: serialized, retryCheckpoint: serialized, elapsed: retry.elapsed } : null;
}
function requestHuntSupportExitV2(state: GameState, intent: "extraction" | "abandon"): boolean {
  const kind = state.supportLeaseV2?.kind;
  if (!kind || !HUNT_SCOUT_PROFILES_V1[kind].reusable) return true;
  const scout = state.player.weaponMechanics?.scoutsV1?.[kind];
  if (scout?.phase === "docked") return true;
  if (state.supportExitConfirmedV2?.kind === kind && state.supportExitConfirmedV2.deploymentSerial === (scout?.deploymentSerial ?? -1)) return true;
  state.supportExitPromptV2 = { intent, label: HUNT_SCOUT_PROFILES_V1[kind].label };
  state.paused = true;
  return false;
}
function confirmHuntSupportExitV2(state: GameState, accept: boolean): "extraction" | "abandon" | null {
  const prompt = state.supportExitPromptV2;
  if (!prompt) return null;
  const kind = state.supportLeaseV2?.kind;
  state.supportExitConfirmedV2 = accept && kind ? { kind, deploymentSerial: state.player.weaponMechanics?.scoutsV1?.[kind]?.deploymentSerial ?? -1 } : null;
  state.supportExitPromptV2 = null;
  state.paused = state.phase === "dead" || state.phase === "finished";
  return accept ? prompt.intent : null;
}

/** Commands are consumed by the simulation, never executed from a React render. */
function issueHuntScoutCommandV1(state: GameState, mission: MissionDefinition, loadout: Loadout,
  inventory: PlayerInventory, appearance: HunterAppearance,
  request: { kind: HuntScoutKindV1; command: HuntScoutCommandV1 }): void {
  if (state.paused || state.player.health <= 0 || state.phase === "dead" || state.phase === "finished" ||
    !loadout.weaponIds.includes("recon-drone") || selectedHuntScoutKindV1(appearance) !== request.kind ||
    state.trophyExtracting || state.huntRites?.operation) return;
  if (state.supportLeaseV2 && (state.supportLeaseV2.kind !== request.kind || !state.player.weaponMechanics?.scoutsV1?.[request.kind])) return;
  if (request.command.type === "deploy") {
    const originalSlot = state.player.activeWeaponSlot;
    state.player.activeWeaponSlot = loadout.weaponIds.indexOf("recon-drone") as 0 | 1;
    playerWeapon(state, mission, loadout, inventory, appearance);
    state.player.activeWeaponSlot = originalSlot;
    return;
  }
  const scout = state.player.weaponMechanics?.scoutsV1?.[request.kind];
  if (!scout) return;
  const result = commandHuntScoutV1(scout, request.command, huntScoutWorldV1(state));
  if (result.accepted) {
    state.player.weaponMechanics!.scoutsV1![request.kind] = result.state;
    const labels: Record<HuntScoutCommandV1["type"], string> = { deploy: "Déploiement", recall: request.kind === "witch-scout-drone-phg" ? "Désactivation" : "Retour", hold: "Observation sur place", follow: "Accompagnement", recover: "Récupération", scout: "Reconnaissance", patrol: "Patrouille" };
    announce(state, HUNT_SCOUT_PROFILES_V1[request.kind].label + " : " + labels[request.command.type] + ".", 1.5);
    queueSound(state, "weapon-switch");
  } else announce(state, huntScoutCommandMessageV1(result.reason), 1.8);
}

/** Relevés expire with the scout's simulation clock; they do not grant permanent scans. */
function updateReconDrone(state: GameState, loadout: Loadout, appearance: HunterAppearance, delta: number): void {
  const mechanics = state.player.weaponMechanics;
  if (!mechanics || !Number.isFinite(delta) || delta <= 0 || state.paused) return;
  const world = huntScoutWorldV1(state);
  if (state.scoutTargetV4 && state.scoutTargetV4.kind !== selectedHuntScoutKindV1(appearance)) clearHuntScoutTargetV4(state);
  refreshHuntScoutTargetV4(state);
  // Old six-second checkpoints retain their remaining battery without a second player-energy debit.
  const legacyKind = mechanics.droneModelId;
  if (!state.supportLeaseV2 && isHuntScoutKindV1(legacyKind) && !mechanics.scoutsV1?.[legacyKind] && (mechanics.droneRemainingSeconds ?? 0) > 0) {
    const legacy = commandHuntScoutV1(createHuntScoutV1(legacyKind, world.owner), { type: "deploy" }, world);
    if (legacy.accepted) {
      legacy.state.resource = Math.min(1, (mechanics.droneRemainingSeconds ?? 0) / HUNT_SCOUT_PROFILES_V1[legacyKind].enduranceSeconds);
      mechanics.scoutsV1 = { ...mechanics.scoutsV1, [legacyKind]: legacy.state };
    }
    mechanics.droneModelId = null; mechanics.droneRemainingSeconds = 0; mechanics.dronePulseRemainingSeconds = 0;
  }
  const equippedKind = loadout.weaponIds.includes("recon-drone") ? selectedHuntScoutKindV1(appearance) : null;
  for (const [kind, current] of Object.entries(mechanics.scoutsV1 ?? {})) {
    if (!current || !isHuntScoutKindV1(kind)) continue;
    if (state.supportLeaseV2 && state.supportLeaseV2.kind !== kind) continue;
    let scout = current;
    if (kind !== equippedKind && ["following", "holding", "scouting", "patrolling"].includes(scout.phase)) {
      const recalled = commandHuntScoutV1(scout, { type: "recall" }, world);
      if (recalled.accepted) scout = recalled.state;
    }
    const result = tickHuntScoutV1(scout, delta, world);
    mechanics.scoutsV1![kind] = result.state;
    for (const event of result.events) {
      if (event.type === "returned") announce(state, HUNT_SCOUT_PROFILES_V1[kind].label + " revenu au portage.", 1.5, "routine");
      else if (event.type === "link-lost") announce(state, "Liaison de reconnaissance perdue : retour autonome.", 1.6, "routine");
      else if (event.type === "landed") announce(state, "Éclaireur posé : approche pour le récupérer.", 1.8, "routine");
      else if (event.type === "spent") announce(state, "Drone jetable désactivé. Unité consommée.", 1.6, "routine");
    }
  }
}

function updatePlayerWeaponMechanics(state: GameState, loadout: Loadout, appearance: HunterAppearance, delta: number): void {
  const player = state.player;
  const inFlightMelee = player.melee.phase !== "idle" && player.melee.profile?.modelId &&
    Object.hasOwn(WEAPON_BY_ID, player.melee.profile.weaponId) ? player.melee.profile : null;
  const activeId = (inFlightMelee?.weaponId as WeaponId | undefined) ?? equippedWeapon(loadout, player.activeWeaponSlot).id;
  const activeModelId = inFlightMelee?.modelId ?? selectedProducedArsenal(appearance, activeId)?.id;
  const activeProfile = resolveWeaponModelGameplay(activeId, activeModelId);
  const ammoByModel = Object.fromEntries(loadout.weaponIds.map((id, index) =>
    [resolveWeaponModelGameplay(id, selectedProducedArsenal(appearance, id)?.id).modelId, player.weaponAmmo[index]]));
  player.weaponMechanics = tickWeaponMechanics(selectWeaponMechanism(player.weaponMechanics,
    activeProfile, player.weaponAmmo[player.activeWeaponSlot]), delta, ammoByModel);
  updateReconDrone(state, loadout, appearance, delta);
}

function updatePlayer(
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  appearance: HunterAppearance,
  difficulty: DifficultyId,
  input: InputHub,
  delta: number,
  finish: (result: MissionResult) => void,
): void {
  const player = state.player;
  updatePlayerWeaponMechanics(state, loadout, appearance, delta);
  const armor = effectiveArmorStats(
    loadout.armorId,
    inventory.armorUpgrades[loadout.armorId],
  );
  const wasGrounded = player.grounded;
  const movementSurface = activeSurface(
    state,
    player.x + player.width / 2,
  );
  // Floor materials affect contact with that surface. A branch above mud
  // and an airborne hunter must not inherit drag from the distant ground.
  const feetY = player.y + player.height;
  const surfaceMovementMultiplier = player.grounded &&
    feetY >= movementSurface.y - 8 &&
    feetY <= movementSurface.y + movementSurface.height + 8
    ? movementSurface.movementMultiplier : 1;
  const hazardMovementMultiplier = state.world.hazards.reduce(
    (multiplier, hazard) =>
      isHazardActive(hazard, state.elapsed) && overlaps(player, hazard)
        ? Math.min(multiplier, hazard.movementMultiplier)
        : multiplier,
    1,
  );
  const moveAxis =
    (isHeld(input, "right") ? 1 : 0) - (isHeld(input, "left") ? 1 : 0);
  const climbAxis =
    (isHeld(input, "down") ? 1 : 0) - (isHeld(input, "up") ? 1 : 0);
  const medicompBusy = (player.medicompTreatment !== undefined || input.pressed.has("heal")) &&
    (moveAxis !== 0 || climbAxis !== 0 || isHeld(input, "aim") ||
      MEDICOMP_INTERRUPTING_ACTIONS.some(action => input.pressed.has(action)));
  if (medicompBusy && player.medicompTreatment) interruptPlayerMedicomp(state);
  // Preparing a body occupies the hunter until they deliberately act again.
  // Preserve the input edge: its normal handler must still pay its cost once.
  if (state.huntRites?.operation && (state.huntRites.operation.action === "flay" || state.huntRites.operation.action === "hang" || state.huntRites.operation.action.startsWith("harvest-"))) {
    const interruptingActions: readonly Action[] = [
      "melee", "weapon", "weaponOne", "weaponTwo", "weaponNext", "aim",
      "heal", "gearOne", "gearTwo", "cloak", "mask", "scan", "interact", "jump", "leap",
    ];
    if (moveAxis !== 0 || climbAxis !== 0 ||
      interruptingActions.some(action => input.pressed.has(action) || isHeld(input, action))) {
      const action = state.huntRites.operation.action;
      const interruption = action === "flay" ? "Dépeçage interrompu" :
        action === "hang" ? "Suspension interrompue" : "Prélèvement interrompu";
      state.huntRites = { ...state.huntRites, operation: null };
      state.riteOperationDamageStart = null;
      // The menu of the body closes too: an open menu would still refuse the action that interrupted it (the Medicomp
      // is refused while a body menu is open), and the hunter could not resume it at its ordinary cost.
      state.riteMenuCorpseId = null;
      announce(state, `${interruption} : le chasseur reprend son action.`, 2.4);
    }
  }
  if(state.huntRites?.carryingCorpseId && (climbAxis!==0 ||
    (['jump','leap','melee','weapon','aim','gearOne','gearTwo','heal','cloak'] as const).some(action=>input.pressed.has(action)||isHeld(input,action)))){
    state.huntRites={...state.huntRites,carryingCorpseId:null};
    announce(state,'Carcasse déposée avant l’action ; aucune prise perdue.',2);
  }
  const meleeInputQueued = input.pressed.has("melee");
  const dodgeRequested =
    player.grounded &&
    isHeld(input, "down") &&
    input.pressed.has("jump");
  if (consume(input, "weaponOne")) {
    selectWeaponSlot(state, loadout, 0, appearance);
  }
  if (consume(input, "weaponTwo")) {
    selectWeaponSlot(state, loadout, 1, appearance);
  }
  if (consume(input, "weaponNext")) {
    selectWeaponSlot(
      state,
      loadout,
      player.activeWeaponSlot === 0 ? 1 : 0,
      appearance,
    );
  }
  if (consume(input, "mask")) toggleHunterMask(state, appearance);
  if (consume(input, "vision")) {
    if (state.customLevel?.restrictions?.equippedVision === false) announce(state, 'Cette mémoire se lit à vue nue ; les visions équipées sont indisponibles.', 2.4);
    else if (!player.maskOn) announce(state, "Équipe le biomask pour changer de vision.", 1.8);
    else {
      const mode = setSessionVisionMode(state, cycleVisionMode(getSessionVisionMode(state)));
      requestHunterMaskFlash(state, appearance, "scan");
      announce(state, `Vision ${VISION_MODES.find(item => item.id === mode)!.label.toLowerCase()}.`, 1.4);
      queueSound(state, "scan");
    }
  }
  if (consume(input, "maskFlash") && state.customLevel?.restrictions?.equippedVision !== false && player.maskOn && yautjaMaskHasLensesV267(appearance.biomaskId)) {
    if (requestHunterMaskFlash(state, appearance, "manual")) queueSound(state, "mask-flash");
  }
  for (const [action, cue, sound] of [
    ["yautjaClick", "click", "yautja-click"],
    ["yautjaGrowl", "growl", "yautja-growl"],
    ["yautjaRoar", "roar", "yautja-roar"],
  ] as const) if (consume(input, action)) {
    triggerHuntFaceCue(state, cue, state.elapsed);
    queueSound(state, sound);
  }
  updateAimState(state, input, loadout, delta, inventory, appearance);

  syncSecondaryTrophyAnchorsV111(state);
  if (state.trophyExtracting && state.trophyRitual && !canContinueTrophyHarvestV111(state)) {
    interruptTrophyHarvestV111(state);
  }
  if (state.trophyExtracting && state.trophyRitual) {
    const ritualActions: readonly TrophyRitualAction[] = [
      "left",
      "right",
      "melee",
      "interact",
    ];
    let ritualAction =
      ritualActions.find((action) => input.pressed.has(action)) ?? null;
    if(state.huntAccessibility) {
      const ritual=state.trophyRitual;
      const assisted=stepRitualAssistV112(state.ritualAssistV112??freshRitualAssistV112(),{
        cueKey:ritual.seed+":"+ritual.cueIndex,phase:ritual.phase,cueElapsedSeconds:ritual.cueElapsedSeconds,
        deltaSeconds:delta,mode:state.huntAccessibility.ritualConfirm,timing:state.huntAccessibility.ritualTiming,
        event:input.ritualAssistEventV112??null,
      });
      input.ritualAssistEventV112=null;state.ritualAssistV112=assisted.state;
      if(assisted.confirm)ritualAction=ritual.sequence[ritual.cueIndex]??null;
    }
    // Consume every ritual key so a valid lunge cannot also move or attack.
    for (const action of ritualActions) input.pressed.delete(action);
    const ritualStep = stepTrophyRitual(
      state.trophyRitual,
      delta,
      ritualAction,
      state.huntAccessibility?.ritualTiming ?? "normal",
    );
    state.trophyRitual = ritualStep.state;
    const previousExtraction = state.trophyExtraction;
    state.trophyExtraction = trophyRitualProgress(ritualStep.state);
    if (previousExtraction < .65 && state.trophyExtraction >= .65) {
      const drop = state.regularTrophyDropId ? state.regularTrophyDrops.find(entry => entry.id === state.regularTrophyDropId) : null;
      const partId = drop?.claim.partId ?? mission.trophy.partId;
      const body = drop ? state.enemies.find(enemy => enemy.id === drop.enemyRuntimeId) : state.boss;
      if (body && (drop ? secondaryTrophyCutsAnatomyV270(body, partId) :
        partId !== "mask" && partId !== "insignia")) spawnGore(state, body, "trophy");
    }
    player.velocityX *= Math.pow(0.0001, delta);
    forceDecloak(state);
    if (ritualStep.state.status === "complete") {
      finishTrophyExtraction(state, mission);
    } else if (ritualStep.state.status === "failed") {
      state.trophyExtracting = false;
      state.trophyExtraction = 0;
      state.trophyRitual = null;
      state.regularTrophyDropId = null;
      announce(
        state,
        "Rite rompu après trois erreurs. Reprends ton souffle puis relance [E].",
        3,
      );
    } else if (ritualStep.mistakeAdded) {
      announce(
        state,
        `Rythme manqué · ${ritualStep.state.mistakes}/${TROPHY_RITUAL_TIMING.maximumMistakes} erreurs.`,
        1.25,
      );
    }
  }
  if (!state.trophyExtracting) {
    input.pressed.delete("left");
    input.pressed.delete("right");
  }

  if (state.trophyVictory && !state.trophyVictory.complete) {
    state.trophyVictory = stepTrophyVictory(state.trophyVictory, delta);
    player.velocityX *= Math.pow(0.0001, delta);
    forceDecloak(state);
  }

  if (state.phase === "extraction" && state.dropShip) {
    const playerAtBeacon = hasExtractionFootingV112(state) &&
      Math.abs(player.x + player.width / 2 - state.world.extraction.x) <= EXTRACTION_BEACON_REACH;
    const shipStep = stepDropShip(state.dropShip, {
      deltaSeconds: delta,
      playerAtBeacon,
      requestBoarding: false,
    });
    state.dropShip = shipStep.state;
    if (shipStep.completed) {
      if (state.insertion) completeHuntCompanionBoarding(state.insertion);
      // The named campaign ledger reserves its extraction proof for completed
      // missions. A physical retreat is still an abandoned attempt, never a win.
      if (!state.customLevel?.authoredScene || !state.retreatRequestedV1) completeObjective(
        state,
        mission,
        objectiveByKind(mission, "extract")?.id,
      );
      state.phase = "finished";
      state.paused = true;
      finish(resultFor(state, mission, difficulty, state.retreatRequestedV1 ? "abandoned" : "success"));
      return;
    }
  }

  const victoryLocked = Boolean(
    state.trophyVictory && !state.trophyVictory.complete,
  );
  const boardingLocked =
    state.dropShip?.phase === "boarding" ||
    state.dropShip?.phase === "departure";
  if (boardingLocked && state.dropShip) {
    const visual = dropShipVisual(
      state.dropShip,
      state.world.extraction.x,
    );
    player.x +=
      (state.world.extraction.x - player.width / 2 - player.x) *
      Math.min(1, delta * 7);
    player.y =
      state.world.floorY -
      player.height -
      visual.boardingProgress * 335;
    player.velocityX = 0;
    player.velocityY = 0;
    player.grounded = false;
    player.climbing = false;
    player.climbZoneId = null;
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(state);
    updateHunterRig(player, delta, false);
    input.pressed.clear();
    return;
  }
  const actionLocked = state.trophyExtracting || victoryLocked;
  const previousClimbSupport = player.climbing ? player.climbZoneId : null;
  if (!player.climbing || actionLocked) player.canopySwing = null;
  // Hosted-level mounts (homeworldHuntMountV1.ts): E at the mount to ride / anywhere to dismount,
  // melee while riding charges; climb, cloak, leaving the zone or a V153 panic force a dismount.
  let mountSpeedV1 = 1;
  let mountAxisV1 = 0;
  if (state.customLevel?.mounts && state.customLevel.mounts.zones.length > 0) {
    const mounts = state.customLevel.mounts;
    const centreX = player.x + player.width / 2;
    const ride = state.mountV1;
    const zone = ride && ride.state.phase !== "on-foot"
      ? mounts.zones.find(item => item.id === ride.state.zoneId) ?? mounts.zones[0]
      : homeworldHuntMountZoneAtV1(mounts.zones, centreX) ??
        mounts.zones.find(item => item.id === ride?.state.zoneId) ??
        mounts.zones.find(item => item.x1 >= centreX) ?? mounts.zones[mounts.zones.length - 1];
    const prior = ride && ride.state.zoneId === zone.id ? ride.state : createHomeworldHuntMountStateV1(zone);
    const baseHeight = ride?.baseHeight ?? player.height;
    const inSaddle = prior.phase === "mounted" || prior.phase === "charging";
    const atMount = prior.phase === "on-foot" && !actionLocked &&
      Math.abs(centreX - prior.mountX) <= HOMEWORLD_HUNT_MOUNT_TUNING_V1.postReach;
    const frame = stepHomeworldHuntMountV1(prior, zone, mounts.rider, {
      deltaSeconds: delta,
      interact: (atMount || prior.phase === "mounted") && consume(input, "interact"),
      charge: inSaddle && !actionLocked && consume(input, "melee"),
      hunterX: centreX, facing: player.facing, climbing: player.climbing, cloaked: player.cloaked,
      hazardKinds: state.world.hazards.filter(hazard => isHazardActive(hazard, state.elapsed) && overlaps(player, hazard))
        .map(hazard => hazard.kind),
    });
    let rideState = frame.state;
    if (rideState.phase === "charging") {
      const struck = homeworldHuntChargeHitsV1(rideState,
        { x: player.x, y: player.y, width: player.width, height: player.height, facing: player.facing },
        state.enemies.filter(enemy => enemy.active && enemy.alive)
          .map(enemy => ({ id: enemy.id, x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height })));
      rideState = struck.state;
      for (const id of struck.hits) {
        const enemy = state.enemies.find(item => item.id === id);
        if (enemy) damageEnemy(state, mission, enemy, struck.damage, "melee");
      }
      if (struck.hits.length > 0 && state.screenShakeEnabled) state.screenShake = Math.max(state.screenShake, 6);
    }
    state.mountV1 = { state: rideState, baseHeight, image: ride?.image };
    // The panic throw hurts first, so its own "Impact subi" line does not cover the mount's message.
    if (frame.hunterDamage > 0) hurtPlayer(state, frame.hunterDamage, mission);
    for (const event of frame.events) {
      const line = homeworldHuntMountMessageV1(event, mounts.rider);
      if (line) announce(state, line, 2.4, "tactical");
    }
    // Taller rider body for collision, feet kept where they are.
    const riderHeight = baseHeight + frame.heightBonus;
    if (player.height !== riderHeight) {
      player.y += player.height - riderHeight;
      player.previousY = player.y;
      player.height = riderHeight;
    }
    mountSpeedV1 = frame.blockedDirection !== 0 && Math.sign(moveAxis || frame.chargeDirection) === frame.blockedDirection
      ? 0 : frame.speedMultiplier;
    mountAxisV1 = frame.blockedDirection !== 0 ? 0 : frame.chargeDirection;
  }
  updatePlayerMeleeCombat(state, mission, delta, actionLocked);

  state.fieldLoadV112 = huntFieldLoadV112(state);
  const fieldLoad = state.fieldLoadV112;
  const leapPressed = consume(input, "leap");
  const leapControl = updatePredatorLeap(state, {
    deltaSeconds: delta, pressed: leapPressed, held: isHeld(input, "leap"),
    grounded: player.grounded, climbing: player.climbing, stamina: player.stamina,
    actionLocked: actionLocked || !!state.mountV1 && state.mountV1.state.phase !== "on-foot" ||
      player.aiming || input.leapCancelled === true ||
      player.melee.phase !== "idle" || player.melee.defensePhase !== "neutral" ||
      meleeInputQueued || input.pressed.has("weapon") || input.pressed.has("heal"),
  }, player, currentPredatorLeapWorld(state), {
    facing: moveAxis === 0 ? player.facing : moveAxis > 0 ? 1 : -1,
    aim: input.keyboardHeld.has("leap") && input.pointerScreen
      ? { x: input.pointerScreen.x + state.cameraX, y: input.pointerScreen.y + (state.cameraY ?? 0) }
      : undefined,
    movementMultiplier: fieldLoad.movementMultiplier * armor.moveSpeedMultiplier,
    jumpMultiplier: fieldLoad.jumpMultiplier,
  });
  input.leapCancelled = false;
  if (leapControl.launch && leapControl.plan) {
    player.stamina = Math.max(0, player.stamina - leapControl.staminaCost);
    player.velocityX = leapControl.plan.velocityX; player.velocityY = leapControl.plan.velocityY;
    player.facing = player.velocityX < 0 ? -1 : 1;
    player.grounded = false; player.climbing = false; player.climbZoneId = null; player.canopySwing = null;
    player.climbReattachSeconds = CLIMB_TRAVERSAL.releaseSeconds;
    state.canopyTransfer = undefined;
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
    queueSound(state, "jump");
    emitNoise(state, "footstep", 0.46, 320, { x: player.x + player.width / 2, y: player.y + player.height });
  }
  if (leapControl.reason) announce(state, leapControl.reason === "stamina"
    ? "Endurance insuffisante pour ce bond." : leapControl.reason === "landing"
      ? "Bond refusé : choisis une réception dégagée." : leapControl.reason === "support"
        ? "Prends appui au sol ou sur un arbre pour bondir." : "Bond interrompu par l’action en cours.", 2);
  const leapPreparing = leapControl.state.phase === "aim";
  const leapFlying = leapControl.state.phase === "flight";
  const leapRecovering = leapControl.state.phase === "land";
  const leapBusy = leapPreparing || leapFlying || leapRecovering;
  if (leapPreparing) player.velocityX = 0;
  const dodgeVelocity = huntMeleeDodgeVelocity(player.melee);
  const lungeVelocity = !actionLocked && !leapBusy && player.grounded
    ? huntMeleeLungeVelocityV275(player.melee) : 0;
  const targetVelocity =
    dodgeVelocity !== 0
      ? dodgeVelocity *
        armor.moveSpeedMultiplier *
        surfaceMovementMultiplier *
        hazardMovementMultiplier * fieldLoad.movementMultiplier
      : lungeVelocity !== 0
        ? lungeVelocity * armor.moveSpeedMultiplier * surfaceMovementMultiplier * hazardMovementMultiplier * fieldLoad.movementMultiplier
      : playerRecoveryVelocityV1((actionLocked || leapPreparing || leapRecovering ? 0 : mountAxisV1 || moveAxis) *
        300 * mountSpeedV1 *
        huntMeleeMovementMultiplier(player.melee) *
        armor.moveSpeedMultiplier *
        surfaceMovementMultiplier *
        hazardMovementMultiplier * fieldLoad.movementMultiplier, state.playerRecoverySpeedV1);
  const transfer = state.canopyTransfer;
  if (transfer) {
    if (actionLocked || meleeInputQueued || player.grounded || player.climbGripExhausted ||
        input.gripReleaseV112 || input.accessibility?.gripInput === "toggle" || state.riteMenuCorpseId) {
      state.canopyTransfer = undefined;
    } else {
      // A held approach stays active for this flight only. Releasing Up gives
      // control back to the ordinary grip command, including a deliberate return.
      transfer.holdUntilReleased = transfer.holdUntilReleased && climbAxis < 0;
      transfer.remainingSeconds = Math.max(0, transfer.remainingSeconds - delta);
      if (input.pressed.has("up") && (player.climbReattachSeconds ?? 0) > 0) {
        transfer.remainingSeconds = CLIMB_TRAVERSAL.transferBufferSeconds;
      }
      if (!activeCanopyTransferOriginV112(transfer) && (player.climbReattachSeconds ?? 0) <= 0) {
        state.canopyTransfer = undefined;
      }
    }
  }
  const transferOriginId = activeCanopyTransferOriginV112(state.canopyTransfer);
  player.climbReattachSeconds = Math.max(0,
    (Number.isFinite(player.climbReattachSeconds)
      ? Math.min(CLIMB_TRAVERSAL.releaseSeconds, player.climbReattachSeconds ?? 0)
      : 0) - delta);
  if (player.grounded) player.climbGripExhausted = false;
  const preserveClimbMomentum =
    !actionLocked && !player.grounded && (Boolean(player.canopySwing) || player.climbReattachSeconds > 0) &&
    (moveAxis === 0 || Math.sign(moveAxis) === Math.sign(player.velocityX));
  if (!preserveClimbMomentum && !leapFlying) {
    player.velocityX +=
      (targetVelocity - player.velocityX) * Math.min(1, delta * 13);
  }
  if (
    !actionLocked &&
    moveAxis !== 0 &&
    !player.aiming &&
    player.melee.phase === "idle" &&
    player.melee.defensePhase === "neutral"
  ) {
    player.facing = moveAxis > 0 ? 1 : -1;
  }
  if (Math.abs(moveAxis) < 0.1 && !preserveClimbMomentum && !leapFlying) {
    player.velocityX *= Math.pow(0.0008, delta);
  }

  // Keep the active support before considering overlapping neighbours.
  const activeClimbZone = player.climbing
    ? state.world.climbables.find(zone => zone.id === player.climbZoneId &&
      canopySupportReachableV112(player, zone, state.world.platforms, player.canopySwing))
    : undefined;
  const currentClimbZone = activeClimbZone ?? selectCanopyEntrySupportV112(player, state.world.climbables,
    zone => zone.id !== transferOriginId && canopySupportReachableV112(player, zone, state.world.platforms));
  if (player.climbing && (input.gripReleaseV112 || !activeClimbZone || player.stamina <= 0)) {
    if (input.gripReleaseV112) {
      player.climbReattachSeconds = CLIMB_TRAVERSAL.releaseSeconds;
      if (player.canopySwing) {
        const release = releaseCanopySwingV112(player.canopySwing);
        player.velocityX = release.velocityX;
        player.velocityY = release.velocityY;
      }
    }
    player.canopySwing = null;
    if (player.stamina <= 0) {
      player.climbGripExhausted = true;
      announce(state, "Prise épuisée : rejoins le sol pour reprendre appui.", 2);
    }
    player.climbing = false;
    player.climbZoneId = null;
  }
  if (
    !actionLocked &&
    !meleeInputQueued &&
    !dodgeRequested &&
    (climbAxis !== 0 || transferOriginId ||
      input.accessibility?.gripInput === "toggle" && input.holdTogglesV112?.upLatched) &&
    !input.gripReleaseV112 &&
    currentClimbZone &&
    !player.climbGripExhausted &&
    (player.climbReattachSeconds ?? 0) <= 0 &&
    (player.climbing || player.stamina >= CLIMB_TRAVERSAL.minimumGripStamina)
  ) {
    player.climbing = true;
    player.climbZoneId = currentClimbZone.id;
    player.grounded = false;
    state.canopyTransfer = undefined;
  }
  const climbJumpRequested = input.pressed.has("jump") ||
    (state.jumpAssist?.bufferSeconds ?? 0) > 0;
  if (player.climbing && currentClimbZone && !player.canopySwing &&
    !climbJumpRequested && Math.abs(moveAxis) > 0.5) {
    player.canopySwing = attachCanopySwingV112(player, currentClimbZone, state.world.platforms);
    if (player.canopySwing) announce(state, "Balancement : direction pour pomper, Haut/Bas pour la longueur, Saut pour lâcher.", 3);
  }
  if (
    player.climbing &&
    Math.abs(moveAxis) > 0.5 &&
    climbAxis === 0 &&
    !player.canopySwing &&
    !transferOriginId &&
    !(input.accessibility?.gripInput==="toggle"&&input.holdTogglesV112?.upLatched) &&
    !climbJumpRequested
  ) {
    player.climbing = false;
    player.climbZoneId = null;
  }

  if (!actionLocked && !leapBusy && dodgeRequested) {
    consume(input, "jump");
    const dodgeDirection: -1 | 1 =
      moveAxis === 0 ? (player.facing === 1 ? -1 : 1) : moveAxis > 0 ? 1 : -1;
    playerMeleeDodge(state, dodgeDirection);
  } else if (leapBusy) {
    consume(input, "jump");
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
  } else {
    updatePlayerJump(state, input, delta, actionLocked);
  }

  if (consume(input, "melee") && !actionLocked) {
    if (player.aiming && player.grounded) {
      playerMeleeParry(state);
    } else if (!player.grounded) {
      playerMeleeTechnique(
        state,
        loadout,
        inventory,
        "aerial",
        null,
        appearance,
      );
    } else {
      const activeWeaponId = equippedWeapon(
        loadout,
        player.activeWeaponSlot,
      ).id;
      const meleeWeaponId = weaponModelMeleeWeaponFor(activeWeaponId, player.weaponAmmo[player.activeWeaponSlot],
        selectedProducedArsenal(appearance, activeWeaponId)?.id);
      const contextualMeleeStats = effectiveWeaponStats(
        meleeWeaponId,
        inventory.weaponUpgrades[meleeWeaponId],
      );
      const contextualReach = resolveWeaponModelAttack(
        meleeWeaponId,
        contextualMeleeStats,
        0,
        selectedProducedArsenal(appearance, meleeWeaponId)?.id,
      ).meleeReachPx;
      const closeTarget = nearestHuntMeleeTarget(
        state,
        contextualReach * 0.62,
      );
      const guardTarget = nearestHuntMeleeTarget(
        state,
        contextualReach * 0.96,
      );
      if (isHeld(input, "up")) {
        playerMeleeTechnique(
          state,
          loadout,
          inventory,
          "throw",
          closeTarget?.boss ? null : closeTarget,
          appearance,
        );
      } else if (isHeld(input, "down")) {
        if (
          closeTarget &&
          !closeTarget.boss &&
          closeTarget.health / closeTarget.maxHealth <=
            HUNT_MELEE_EXECUTION_HEALTH_RATIO
        ) {
          playerMeleeTechnique(
            state,
            loadout,
            inventory,
            "execution",
            closeTarget,
            appearance,
          );
        } else if (
          guardTarget &&
          (guardTarget.telegraph > 0 || guardTarget.pendingAttackId)
        ) {
          playerMeleeTechnique(
            state,
            loadout,
            inventory,
            "guard-break",
            guardTarget,
            appearance,
          );
        } else {
          playerMeleeTechnique(
            state,
            loadout,
            inventory,
            "heavy",
            null,
            appearance,
          );
        }
      } else {
        playerMelee(state, mission, loadout, inventory, appearance);
      }
    }
  }
  if (
    consume(input, "weapon") &&
    !actionLocked &&
    player.melee.phase === "idle" &&
    player.melee.defensePhase === "neutral"
  ) {
    playerWeapon(state, mission, loadout, inventory, appearance);
  }
  if (consume(input, "scan") && !actionLocked) {
    const scanBefore = state.scanPulse;
    playerScan(state, mission);
    if (state.scanPulse > scanBefore && player.maskOn) requestHunterMaskFlash(state, appearance, "scan");
  }
  if (consume(input, "wristcompTrack") && !actionLocked) {
    if (state.customLevel?.restrictions?.observationOnly) announce(state, 'Observe les repères du terrain : aucun ordinateur de poignet moderne dans ce fragment.', 2.6);
    else playerTrackSurvey(state);
  }
  if (consume(input, "heal") && !actionLocked) playerHeal(state, medicompBusy);
  if (consume(input, "gearOne") && !actionLocked) {
    activateGearSlot(state, 0);
  }
  if (consume(input, "gearTwo") && !actionLocked) {
    activateGearSlot(state, 1);
  }
  if (consume(input, "cloak") && !actionLocked) {
    if (state.customLevel?.restrictions?.cloak === false) {
      forceDecloak(state);
      announce(state, 'Le camouflage moderne est indisponible dans cette mémoire. Les couverts restent utilisables.', 2.6, 'routine');
    } else if (player.cloaked) {
      forceDecloak(state);
      announce(state, "Camouflage désactivé.", 1.2, "routine");
    } else if (player.energy >= 20) {
      player.cloaked = true;
      transitionHunterCloak(state, true, selectedYautjaCloakProfile(appearance), state.elapsed);
      announce(state, "Camouflage actif.", 1.2, "routine");
      queueSound(state, "cloak-on");
    } else {
      announce(state, "Énergie insuffisante pour le camouflage.", 1.8);
    }
  }
  if (consume(input, "interact")) {
    interact(state, mission);
  }

  const motionStart = { x: player.x, y: player.y };
  player.previousY = player.y;
  let swingMotion: PlatformMotionResult | null = null;
  let leapImpactVelocity: number | null = null;
  if (leapFlying && !player.climbing) {
    const flight = advancePredatorLeapMotion(player, delta, currentPredatorLeapWorld(state));
    player.x = flight.x; player.y = flight.y;
    player.velocityX = flight.velocityX; player.velocityY = flight.velocityY;
    player.grounded = flight.grounded;
    leapImpactVelocity = flight.impactVelocity;
    swingMotion = flight;
  } else if (player.climbing && currentClimbZone && player.canopySwing) {
    const swing = stepCanopySwingV112(player.canopySwing, player, currentClimbZone,
      {moveAxis, climbAxis}, delta, state.world.platforms, state.world.floorY,
      fieldLoad.climbStaminaMultiplier, fieldLoad.movementMultiplier);
    player.canopySwing = swing.swing;
    player.x = swing.body.x; player.y = swing.body.y;
    player.velocityX = swing.body.velocityX; player.velocityY = swing.body.velocityY;
    player.stamina = Math.max(0, player.stamina - swing.staminaCost);
    swingMotion = {x:player.x,y:player.y,velocityX:player.velocityX,velocityY:player.velocityY,
      grounded:swing.grounded,hitWall:swing.detached,hitCeiling:false};
    player.grounded = swing.grounded;
    if (swing.detached || player.stamina <= 0) {
      if (player.stamina <= 0) {
        player.climbGripExhausted = true;
        announce(state, "Prise épuisée : rejoins un appui pour reprendre.", 2);
      }
      player.climbing = false; player.climbZoneId = null; player.canopySwing = null;
      player.climbReattachSeconds = CLIMB_TRAVERSAL.releaseSeconds;
    }
  } else if (player.climbing && currentClimbZone) {
    const flexibleClimb =
      currentClimbZone.kind === "vine" ||
      currentClimbZone.kind === "rope" ||
      currentClimbZone.kind === "chain";
    const climbCenterX =
      currentClimbZone.x + currentClimbZone.width / 2 - player.width / 2;
    player.x +=
      (climbCenterX - player.x) *
      Math.min(1, delta * (flexibleClimb ? 6 : 9));
    player.velocityX *= Math.pow(0.001, delta);
    player.velocityY +=
      (climbAxis * 235 * currentClimbZone.climbSpeedMultiplier * fieldLoad.movementMultiplier -
        player.velocityY) *
      Math.min(1, delta * 14);
    player.stamina = Math.max(
      0,
      player.stamina - currentClimbZone.staminaPerSecond * delta * fieldLoad.climbStaminaMultiplier,
    );
    player.y = clamp(
      player.y + player.velocityY * delta,
      currentClimbZone.y - player.height * 0.38,
      currentClimbZone.y + currentClimbZone.height - player.height * 0.58,
    );
    player.grounded = false;
    if (player.stamina <= 0) {
      player.climbGripExhausted = true;
      player.climbing = false;
      player.climbZoneId = null;
      announce(state, "Prise épuisée : rejoins le sol pour reprendre appui.", 2);
    }
  } else {
    player.velocityY += GRAVITY * delta;
    player.x += player.velocityX * delta;
    player.y += player.velocityY * delta;
    player.grounded = false;
  }

  const impactVelocity = leapImpactVelocity ?? player.velocityY;
  const motion = swingMotion ?? resolvePlatformMotion(
    { ...player, ...motionStart },
    { x: player.x, y: player.y },
    state.customLevel && state.brokenPillarIds.size > 0
      ? state.world.platforms.filter(platform => (!player.climbing || platform.collision === "solid") &&
        !state.brokenPillarIds.has(platform.id.replace(/--cover-block$/, "")))
      : player.climbing ? state.world.platforms.filter(platform => platform.collision === "solid") : state.world.platforms,
    // Hosted pits: a body that fits inside a gap has no floor under it.
    state.world.pits?.some(pit => motionStart.x >= pit.x && motionStart.x + player.width <= pit.x + pit.width)
      ? state.world.floorY + 2000 : state.world.floorY,
  );
  player.x = motion.x;
  player.y = motion.y;
  player.velocityX = motion.velocityX;
  player.velocityY = motion.velocityY;
  const minimumPlayerY = state.world.minY ?? 0;
  const swingClippedAtCeiling = Boolean(player.canopySwing) && player.y < minimumPlayerY;
  if (player.y < minimumPlayerY) {
    player.y = minimumPlayerY;
    player.velocityY = Math.max(0, player.velocityY);
  }
  player.grounded = motion.grounded;
  if (state.world.pits && player.y + player.height > state.world.floorY + 1) {
    // Below the floor line the gap's walls hold the body; deep enough, the fall resolves.
    const pitHeld = state.world.pits.find(pit => player.x + player.width / 2 >= pit.x - player.width &&
      player.x + player.width / 2 <= pit.x + pit.width + player.width);
    if (pitHeld) player.x = clamp(player.x, pitHeld.x, pitHeld.x + pitHeld.width - player.width);
    if (pitHeld && player.y > state.world.floorY + 60) {
      const backX = player.facing === 1 ? pitHeld.x - player.width - 48 : pitHeld.x + pitHeld.width + 48;
      player.x = clamp(backX, 0, state.world.width - player.width);
      player.y = state.world.floorY - player.height;
      player.previousY = player.y;
      player.velocityX = 0;
      player.velocityY = 0;
      player.grounded = true;
      player.climbing = false;
      player.climbZoneId = null;
      player.canopySwing = null;
      player.invulnerability = 0;
      hurtPlayer(state, pitHeld.lethal ? player.health + player.maxHealth : pitHeld.damage, mission);
      if (state.phase !== "dead") {
        announce(state, `Chute dans ${pitHeld.label ?? "le vide"} : -${Math.round(pitHeld.lethal ? 0 : pitHeld.damage)} intégrité, retour au bord.`, 2.6);
      }
    }
  }
  if (player.grounded) {
    player.aerialBoostUsed = false;
    player.climbGripExhausted = false;
    player.climbReattachSeconds = 0;
    state.canopyTransfer = undefined;
  }
  if (!wasGrounded && player.grounded && impactVelocity > 180) {
    if (mission.id === ACHERON_VACUUM_MISSION) {
      activeAcheronCues(state).impactUntil = state.elapsed + 0.42;
      queueSound(state, "vacuum-impact");
    }
    emitNoise(
      state,
      "landing",
      clamp(impactVelocity / 900, 0.25, 1),
      260 + impactVelocity * 0.3,
      {
        x: player.x + player.width / 2,
        y: player.y + player.height,
      },
    );
  }

  if (player.grounded && state.jumpAssist.bufferSeconds > 0) {
    applyPlayerJump(state, stepJumpAssist(state.jumpAssist, {
      deltaSeconds: 0, pressed: false, held: isHeld(input, "jump"), grounded: true,
      climbing: false, canBoost: false, velocityY: player.velocityY, actionLocked,
    }));
  }

  let maximumX = state.world.width - player.width;
  if (!state.customLevel?.authoredScene && !state.boss.active && state.phase !== "extraction") {
    maximumX = state.world.bossArena.x - 90;
  }
  const boundedX = clamp(player.x, 0, maximumX);
  if (boundedX !== player.x || swingClippedAtCeiling || player.grounded) {
    if (player.climbing && !player.grounded) player.climbReattachSeconds = CLIMB_TRAVERSAL.releaseSeconds;
    player.climbing = false;
    player.climbZoneId = null;
    player.canopySwing = null;
  }
  player.x = boundedX;
  const currentClimbSupport = player.climbing ? player.climbZoneId : null;
  if (currentClimbSupport !== previousClimbSupport) {
    if (previousClimbSupport) queueSound(state, "canopy-release");
    if (currentClimbSupport) queueSound(state, "canopy-grab");
  }
  updateHunterRig(player, delta, state.trophyExtracting, state.scanPulse > 0 || Boolean(state.wristcompTrackPulse));

  player.invulnerability = Math.max(0, player.invulnerability - delta);
  player.weaponCooldown = Math.max(0, player.weaponCooldown - delta);
  if (player.wristCannonFirePoseSeconds !== undefined) {
    player.wristCannonFirePoseSeconds = Math.max(0, player.wristCannonFirePoseSeconds - delta);
  }
  player.scanCooldown = Math.max(0, player.scanCooldown - delta);
  player.healCooldown = Math.max(0, player.healCooldown - delta);
  player.stamina = Math.min(
    player.maxStamina,
    player.stamina +
      (player.climbing || leapBusy ? 0 : player.grounded ? 24 : 14) * delta,
  );
  const cloakFlicker = huntCloakDisturbance.get(state);
  if (cloakFlicker !== undefined) {
    const remaining = stepCloakDisturbanceV1(cloakFlicker, delta);
    if (remaining > 0 && player.cloaked) huntCloakDisturbance.set(state, remaining);
    else huntCloakDisturbance.delete(state);
  }
  if (player.cloaked) {
    player.energy -= 16 * delta;
    if (player.energy <= 0) {
      player.energy = 0;
      forceDecloak(state, "energy");
      announce(state, "Camouflage rompu : réserve épuisée.", 2);
    }
  } else {
    player.energy = Math.min(
      player.maxEnergy,
      player.energy + 10 * armor.energyRegenMultiplier * delta,
    );
  }
}

function fireHostileProjectile(
  state: GameState,
  enemy: EnemyState,
  damage: number,
  speed: number,
  color: string,
  source: "enemy" | "boss",
  vertical = 0,
  target: Vec2 = { x: state.player.x + state.player.width / 2, y: state.player.y + state.player.height * 0.4 },
  origin?: Vec2,
  payloadV276?: "plasma",
): void {
  const originX = origin?.x ?? enemy.x + enemy.width / 2;
  const originY = origin?.y ?? enemy.y + enemy.height * 0.35;
  const targetX = target.x;
  const targetY = target.y;
  const angle = Math.atan2(targetY - originY, targetX - originX);
  state.projectiles.push({
    id: state.nextProjectileId++,
    x: originX,
    y: originY,
    velocityX: Math.cos(angle) * speed,
    velocityY: Math.sin(angle) * speed + vertical,
    radius: source === "boss" ? 9 : 5,
    damage,
    hostile: true,
    color,
    life: 2.2,
    source,
    weaponId: null,
    coverGraceSeconds: 0.14,
    ...(payloadV276 && source === "boss" ? { payloadV276 } : {}),
  });
  emitNoise(
    state,
    "weapon",
    source === "boss" ? 1 : 0.78,
    source === "boss" ? 860 : 640,
    { x: originX, y: originY },
    enemy.id,
  );
}

const REGULAR_RANGED_ATTACK_ID = "regular-ranged";
const REGULAR_MELEE_ATTACK_ID = "regular-melee";

function regularEnemyAttackRequest(
  enemy: EnemyState,
  attackId: typeof REGULAR_RANGED_ATTACK_ID | typeof REGULAR_MELEE_ATTACK_ID,
) {
  let signature = 0;
  for (const character of `${enemy.id}:${enemy.archetype}`) {
    signature = (signature * 31 + character.charCodeAt(0)) >>> 0;
  }
  const timingVariation = (signature % 5) * 0.035;
  const ranged = attackId === REGULAR_RANGED_ATTACK_ID;
  return {
    attackId,
    telegraphSeconds:
      (ranged ? 0.55 : enemy.kind === "beast" ? 0.42 : 0.48) +
      timingVariation,
    cooldownSeconds: ranged
      ? 1.35 + (signature % 8) * 0.09
      : enemy.kind === "beast"
        ? 1.05
        : 1.2,
  };
}

/** A nearby object is a ranged threat only while its visible flight approaches this body. */
function perceivesIncomingProjectileV19(
  state: GameState,
  enemy: EnemyState,
  covers: WorldBlueprint["covers"],
): boolean {
  const self = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
  return state.projectiles.some((projectile) => {
    if (projectile.hostile || projectile.spentPickup || projectile.damage <= 0 || projectile.life <= 0) return false;
    const range = distance(self, projectile);
    if (range > 260 || ((projectile.x - self.x) * enemy.facing < 0 && range > 145) ||
        calculateLineOfSightOcclusion(self, projectile, covers) >= .9 ||
        huntStructuralBarrierV94(self, projectile, state.world.platforms)) return false;
    const horizon = Math.min(.5, projectile.life);
    // The existing swept hitbox also rejects shots passing above or away from
    // the observer. The small margin allows a reaction to a visible near miss.
    return sweptProjectileImpactTime(projectile, {
      x: projectile.x + projectile.velocityX * horizon,
      y: projectile.y + projectile.velocityY * horizon,
    }, projectile.radius + 20, enemy) !== null;
  });
}

/** A transferred marine body stays in its real hosted water strip. Native
 * depth and 3D steering are projected into a shallow capture approach; it
 * never receives walking motion or an invented land attack. */
function updateAquaticReserveCaptureV2(state: GameState, enemy: EnemyState, mission: MissionDefinition, delta: number): void {
  const water = state.customLevel?.terrain?.waters?.[0];
  if (!water) return;
  const left = water.x + 12, right = water.x + water.width - enemy.width - 12;
  enemy.x = clamp(enemy.x, left, right);
  enemy.y = state.world.floorY - enemy.height * 0.65 + Math.sin(state.elapsed * 1.8 + enemy.id.length) * 4;
  enemy.knockbackRestY = enemy.y;
  enemy.knockbackVelocityX = 0; enemy.knockbackVelocityY = 0;
  enemy.hitFlash = Math.max(0, enemy.hitFlash - delta);
  enemy.hitStunSeconds = Math.max(0, (enemy.hitStunSeconds ?? 0) - delta);
  if (enemy.restrainedUntil > state.elapsed || enemy.hitStunSeconds > 0) {
    enemy.velocityX = 0; enemy.pendingAttackId = null; enemy.pendingAttackTargetId = undefined; enemy.telegraph = 0; return;
  }
  const playerX = state.player.x + state.player.width / 2, selfX = enemy.x + enemy.width / 2;
  const hunterInWater = playerX >= water.x && playerX <= water.x + water.width && state.player.y + state.player.height >= state.world.floorY - 40;
  const range = Math.abs(playerX - selfX), harmless = enemy.damage === 0;
  const direction = range < 340 && (harmless || hunterInWater) ? (Math.sign(playerX - selfX) || 1) * (harmless ? -1 : 1)
    : enemy.x <= left + 1 ? 1 : enemy.x >= right - 1 ? -1 : enemy.facing;
  enemy.facing = direction < 0 ? -1 : 1;
  enemy.velocityX = enemy.facing * enemy.moveSpeed;
  enemy.x = clamp(enemy.x + enemy.velocityX * delta, left, right);
  const reach = enemy.width * 0.8 + state.player.width * 0.55 + 52;
  const step = stepRegularAttackTelegraph({ cooldownSeconds: enemy.attackCooldown, telegraphSeconds: enemy.telegraph,
    pendingAttackId: enemy.pendingAttackId }, { deltaSeconds: delta, cancelled: harmless || !hunterInWater,
    request: !harmless && hunterInWater && range < reach ? regularEnemyAttackRequest(enemy, REGULAR_MELEE_ATTACK_ID) : null });
  enemy.attackCooldown = step.state.cooldownSeconds; enemy.telegraph = step.state.telegraphSeconds;
  enemy.pendingAttackId = step.state.pendingAttackId;
  if (step.executedAttackId && hunterInWater && range < reach && !resolvePlayerMeleeParry(state, enemy))
    hurtPlayer(state, enemy.damage, mission, selfX);
}

function updateRegularEnemy(
  state: GameState,
  enemy: EnemyState,
  mission: MissionDefinition,
  delta: number,
): void {
  if (!enemy.active) {
    if (
      enemy.waveActivationAt === null ||
      state.elapsed < enemy.waveActivationAt
    ) {
      return;
    }
    enemy.active = true;
    enemy.waveActivationAt = null;
  }
  if (!enemy.alive) {
    enemy.telegraph = 0;
    enemy.pendingAttackId = null;
    enemy.pendingAttackTargetId = undefined;
    enemy.deathAnimation = Math.max(0, enemy.deathAnimation - delta);
    if(enemy.riteDefeatedAt!==undefined&&!state.huntRites.corpses.some(c=>c.id===enemy.id&&c.supportId)&&state.huntRites.carryingCorpseId!==enemy.id){
      const velocity=Math.min(1200,(enemy.riteFallVelocity??0)+GRAVITY*delta);
      const landed=resolvePlatformMotion({...enemy,velocityX:0,velocityY:velocity},
        {x:enemy.x,y:enemy.y+velocity*delta},state.world.platforms,state.world.floorY);
      enemy.x=landed.x;enemy.y=landed.y;enemy.riteFallVelocity=landed.grounded?0:landed.velocityY;
    }
    return;
  }
  const captureProfile = state.reserveCaptureV2?.config.actorId === enemy.id
    ? reserveCaptureDefinitionV2(state.reserveCaptureV2.config.profileSource, state.reserveCaptureV2.config.profileDefinitionId) : null;
  if (captureProfile?.sourcePhysical.waterOnly) { updateAquaticReserveCaptureV2(state, enemy, mission, delta); return; }
  const captureMobility = captureProfile?.sourcePhysical.mobility;
  enemy.hitFlash = Math.max(0, enemy.hitFlash - delta);
  if (
    ((enemy.hitStunSeconds ?? 0) > 0 ||
      Math.abs(enemy.knockbackVelocityX ?? 0) > 0.01 ||
      Math.abs(enemy.knockbackVelocityY ?? 0) > 0.01 ||
      enemy.y < (enemy.knockbackRestY ?? enemy.y) - 0.01) &&
    stepEnemyMeleeHitReaction(
      enemy,
      delta,
      Math.max(0, enemy.patrolLeft - 90),
      Math.min(state.world.width - enemy.width, enemy.patrolRight + 90),
      state.world,
    )
  ) {
    return;
  }
  if (enemy.restrainedUntil > state.elapsed) {
    const cancelledAttack = stepRegularAttackTelegraph(
      {
        cooldownSeconds: enemy.attackCooldown,
        telegraphSeconds: enemy.telegraph,
        pendingAttackId: enemy.pendingAttackId,
      },
      {
        deltaSeconds: delta,
        request: null,
        cancelled: true,
      },
    );
    enemy.attackCooldown = cancelledAttack.state.cooldownSeconds;
    enemy.telegraph = cancelledAttack.state.telegraphSeconds;
    enemy.pendingAttackId = cancelledAttack.state.pendingAttackId;
    enemy.pendingAttackTargetId = undefined;
    enemy.velocityX = 0;
    return;
  }

  if (captureProfile?.bodyKind === 'animal' && (captureProfile.sourcePhysical.damage === 0 || captureProfile.sourcePhysical.behavior === 'flee')) {
    // Harmless native fauna keeps its original flight behaviour and zero
    // damage. A capture requires restraint and transport, never an invented fight.
    const toward = state.player.x + state.player.width / 2 - enemy.x - enemy.width / 2;
    enemy.velocityX = Math.abs(toward) < 310 ? -Math.sign(toward || 1) * enemy.moveSpeed : 0;
    const nextX = clamp(enemy.x + enemy.velocityX * delta, enemy.patrolLeft, enemy.patrolRight);
    if (captureMobility === 'flying') {
      enemy.x = nextX; enemy.y = state.world.floorY - enemy.height - 92 + Math.sin(state.elapsed * 2.1 + enemy.id.length * 0.47) * 18;
      enemy.knockbackRestY = enemy.y;
    } else {
      const moved = resolvePlatformMotion({ ...enemy, velocityY: 0 }, { x: nextX, y: enemy.y }, state.world.platforms, state.world.floorY);
      enemy.x = moved.x; enemy.y = moved.y;
    }
    enemy.facing = enemy.velocityX < 0 ? -1 : 1;
    enemy.pendingAttackId = null; enemy.telegraph = 0; return;
  }

  let targetCompanion = state.insertion ? visibleHuntCompanionTarget(state, enemy) : null;
  let lostCompanionTarget = false;
  const lockedTargetId = enemy.pendingAttackId ? enemy.pendingAttackTargetId : undefined;
  if (lockedTargetId === 'hunter') targetCompanion = null;
  else if (lockedTargetId) {
    const locked = state.insertion?.companions.find(member => member.id === lockedTargetId);
    const visible = locked && locked.status === 'active' &&
      boardingNativePassengerOnDeckV13(state.boardingReturnV13, "crew", locked.id) && huntInsertionLineOfSight(
      { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 },
      { x: locked.x + locked.width / 2, y: locked.y + locked.height / 2 }, state.world,
      state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id)));
    targetCompanion = visible ? locked : null;
    lostCompanionTarget = !visible;
  }
  const player = targetCompanion ? companionPlayerState(state.player, targetCompanion) : state.player;
  const ecologyDefinition = ecologyV8EnemyForId(enemy.archetype);
  const ecologyProfile = ecologyDefinition
    ? ecologyV8RuntimeProfile(ecologyDefinition)
    : null;
  const { selfPosition, targetPosition, targetDistance, detectionMultiplier,
    intactCovers, visualContact, thermalContact, vacuumSignal, cloakVisibility, structuralOcclusion } =
    regularEnemyContactV20(state, enemy, player, !!targetCompanion);
  const rangedAttack = captureProfile?.sourcePhysical.attackStyle
    ? captureProfile.sourcePhysical.attackStyle === 'ranged' : enemy.kind === "human" || ecologyProfile?.attackStyle === "ranged";
  const mobility = captureMobility ?? ecologyProfile?.mobility;
  const meleeRange = enemy.width * 0.8 + player.width * 0.55 + 52;
  const defaultAiConfig = DEFAULT_AI_CONFIG[enemy.kind];
  const aiConfig = rangedAttack ? defaultAiConfig : {
    ...defaultAiConfig,
    // The approach stop must be inside the actual strike envelope. A melee
    // hunter must not hold permanently beyond the reach of its own blades.
    preferredRange: Math.min(defaultAiConfig.preferredRange, meleeRange / 1.2),
  };
  const wind = sampleWind(state.world.wind, state.elapsed, selfPosition.x);
  let heardNoise: ReturnType<typeof perceivedNoise> = null;
  for (const noise of state.noiseEvents) {
    const podNoise = noise.sourceId.startsWith('pod-recovery:') && state.insertion?.podRecovery?.phase === 'destroyed';
    if (noise.sourceId !== "hunter" && !podNoise) continue;
    const perception = perceivedNoise(noise, {
      position: selfPosition,
      elapsedSeconds: state.elapsed,
      hearingMultiplier:
        (enemy.kind === "beast"
          ? 1.28
          : enemy.kind === "yautja"
            ? 1.15
            : 1) * detectionMultiplier,
      // The sound stays where it was emitted even after its owner moves.
      occlusion: Math.max(calculateLineOfSightOcclusion(selfPosition, noise, intactCovers),
        huntStructuralBarrierV94(selfPosition, noise, state.world.platforms) ? 1 : 0),
      wind,
    });
    if (
      perception &&
      (!heardNoise || perception.strength > heardNoise.strength)
    ) {
      heardNoise = perception;
    }
  }
  const scent = sampleScentAt(selfPosition, state.scentNodes);
  const track = sampleTracksAt(
    selfPosition,
    state.tracks.filter((candidate) => candidate.ownerId === "hunter"),
    enemy.kind === "beast" ? 280 : 190,
    state.elapsed,
  );
  const senderUsesRadio = enemyUsesContactRadio(enemy);
  const contactCall: NoiseEvent = {
    id: `contact-call:${enemy.id}:${state.elapsed}`,
    sourceId: enemy.id,
    kind: "vocalization",
    ...selfPosition,
    loudness: 0.62,
    radius: 520,
    createdAtSeconds: state.elapsed,
    durationSeconds: 0.8,
    highFrequency: 0.5,
  };
  const alliesInRange = state.enemies
    .filter(
      (ally) =>
        ally.id !== enemy.id &&
        ally.active &&
        ally.alive &&
        ally.factionId === enemy.factionId &&
        distance(selfPosition, {
          x: ally.x + ally.width / 2,
          y: ally.y + ally.height / 2,
        }) <= 540,
    )
    .filter((ally) => {
      if (senderUsesRadio && enemyUsesContactRadio(ally)) return true;
      if (state.world.missionId === ACHERON_VACUUM_MISSION) return false;
      const position = { x: ally.x + ally.width / 2, y: ally.y + ally.height / 2 };
      return perceivedNoise(contactCall, {
        position,
        elapsedSeconds: state.elapsed,
        hearingMultiplier: (ally.kind === "beast" ? 1.28 : ally.kind === "yautja" ? 1.15 : 1) * detectionMultiplier,
        occlusion: Math.max(calculateLineOfSightOcclusion(selfPosition, position, intactCovers),
          huntStructuralBarrierV94(selfPosition, position, state.world.platforms) ? 1 : 0),
        wind: sampleWind(state.world.wind, state.elapsed, position.x),
      }) !== null;
    })
    .map((ally) => ally.id);
  const nearbyCovers = state.world.covers
    .filter(
      (cover) =>
        !state.brokenPillarIds.has(cover.id) &&
        Math.abs(cover.x + cover.width / 2 - selfPosition.x) <= 620,
    )
    .map((cover) => {
      const position = {
        x: cover.x + cover.width / 2,
        y: cover.y + cover.height / 2,
      };
      return {
        id: cover.id,
        position,
        protection: cover.protection,
        distance: distance(selfPosition, position),
        occupied: state.enemies.some(
          (ally) =>
            ally.id !== enemy.id &&
            ally.active &&
            ally.alive &&
            ally.factionId === enemy.factionId &&
            Math.abs(ally.x + ally.width / 2 - position.x) < 42,
        ),
      };
    });
  let previousBrain =
    state.aiBrains[enemy.id] ?? createAiBrain(enemy.id, enemy.kind);
  // The insertion supplies a fixed place to investigate. Actual sight, scent,
  // tracks or noise can supersede it; merely moving the player cannot.
  const recovery = state.insertion?.podRecovery;
  const searchingPods = recovery?.phase === 'destroyed' && recovery.destroyedAt !== null &&
    state.elapsed < recovery.destroyedAt + HUNT_POD_RECOVERY.investigationSeconds && recovery.alertedIds.includes(enemy.id);
  const nearestPod = searchingPods ? huntPodAnchors(state.insertion.plan, state.world)
    .sort((a, b) => distance(a, selfPosition) - distance(b, selfPosition))[0] : null;
  const investigationPoint = nearestPod ? { x: nearestPod.x, y: nearestPod.y - 60 }
    : { x: state.insertion?.origin.x ?? 0, y: (state.insertion?.origin.y ?? 0) - 60 };
  const insertionSearchActive = !!state.insertion && state.elapsed < state.insertion.searchUntil && state.insertion.alertedIds.includes(enemy.id);
  const investigatingInsertion = (insertionSearchActive || !!nearestPod) && ['patrol', 'suspicion', 'search'].includes(previousBrain.mode) &&
    visualContact < .34 && thermalContact < .34 && !heardNoise && track.strength < .18 && scent.strength < .18 &&
    (!previousBrain.lastKnownTarget || Math.abs(previousBrain.lastKnownTarget.x - investigationPoint.x) < (nearestPod ? 100 : 1));
  if (investigatingInsertion) previousBrain = { ...previousBrain, mode: 'search',
    suspicion: Math.max(previousBrain.suspicion, nearestPod ? .72 : planetInsertionPressure(state.insertion.plan).initialSuspicion),
    lastKnownTarget: investigationPoint };
  // Predators (xenomorph hive, catalogue hunters) sense a near hunter through low cover and behind
  // them — never through walls. Same formula as ecologyV8PredatorContact (kept inline: this function
  // is sliced into tests without imports); 420 = ECOLOGY_V8_PREDATOR_SENSE_RANGE.
  // Hosted custom levels only (2026-12-06 decision): campaign balance keeps the historical beast perception.
  const predatorContact = state.customLevel && ecologyProfile?.aggression === "predator" && !structuralOcclusion
    ? clamp(1 - targetDistance / (420 * Math.max(0.25, detectionMultiplier)), 0, 1) * clamp(cloakVisibility, 0, 1)
    : 0;
  const aiStep = stepAiBrain(previousBrain, {
    deltaSeconds: delta,
    elapsedSeconds: state.elapsed,
    self: selfPosition,
    target: targetPosition,
    healthRatio: enemy.health / enemy.maxHealth,
    visualContact: Math.max(visualContact, vacuumSignal?.strength ?? 0),
    predatorContact: predatorContact > 0 ? predatorContact : undefined,
    thermalContact,
    heardNoise,
    scentStrength: scent.strength,
    scentDirection: scent.direction,
    trackStrength: track.strength,
    trackPosition: track.newest
      ? { x: track.newest.x, y: track.newest.y }
      : null,
    underRangedThreat: perceivesIncomingProjectileV19(state, enemy, intactCovers),
    alliesInRange,
    alliesEngaged: alliesInRange.filter(
      (allyId) => state.aiBrains[allyId]?.mode === "engage",
    ).length,
    nearbyCovers,
  }, aiConfig);
  state.aiBrains[enemy.id] = aiStep.brain;

  if (aiStep.raisedAlert) {
    if (state.customLevel?.id.startsWith("ship-boarding-")) {
      state.boardingRaisedAlertIdsV13 ??= [];
      if (!state.boardingRaisedAlertIdsV13.includes(enemy.id)) state.boardingRaisedAlertIdsV13.push(enemy.id);
    }
  }
  if (aiStep.raisedAlert && aiStep.brain.lastKnownTarget) {
    if (!enemy.authoredActorIdV1) queueSound(state, "enemy-alert");
    emitNoise(
      state,
      "vocalization",
      0.62,
      520,
      selfPosition,
      enemy.id,
    );
    for (const allyId of aiStep.brain.alertedAllyIds) {
      const ally = state.enemies.find((candidate) => candidate.id === allyId);
      if (!ally) continue;
      const allyBrain = state.aiBrains[allyId] ?? createAiBrain(allyId, ally.kind);
      state.aiBrains[allyId] = receiveAiAlert(
        allyBrain,
        // A radio report carries the sender's last observation. A local cry
        // only draws an unequipped receiver toward the caller, not hidden prey.
        senderUsesRadio && enemyUsesContactRadio(ally)
          ? aiStep.brain.lastKnownTarget
          : selfPosition,
        aiStep.brain.alertedAllyIds,
      );
    }
  }

  const ecosystemReaction=corpseDiscoveryReactionV112(state.ecosystem,enemy.id,state.elapsed);
  const discoveryCorpse=ecosystemReaction?state.huntRites?.corpses.find(c=>c.id===ecosystemReaction.corpseId&&!c.erased):null;
  const riteInvestigation=discoveryCorpse&&ecosystemReaction
    ? {x:discoveryCorpse.x,y:discoveryCorpse.y,until:ecosystemReaction.until}
    : enemy.riteInvestigate;
  const inspectingRite=!!riteInvestigation&&(riteInvestigation.until>state.elapsed||
    aiStep.brain.lastKnownTarget===null&&(aiStep.brain.mode==='suspicion'||aiStep.brain.mode==='search'))&&visualContact<.34&&thermalContact<.34
    &&!heardNoise&&track.strength<.18&&scent.strength<.18;
  const localCorpseFear=corpseZoneFearV112(state.ecosystem,{
    id:enemy.id,kind:enemy.kind,factionId:enemy.factionId,x:selfPosition.x,y:selfPosition.y,
    alive:enemy.alive,active:enemy.active,boss:enemy.boss,radio:false,animalResponse:"avoid",
  },state.huntRites?.corpses??[],state.elapsed);
  const discoveryDirection=riteInvestigation?riteInvestigation.x>selfPosition.x?1:-1:0;
  const discoveryDistance=riteInvestigation?Math.abs(riteInvestigation.x-selfPosition.x):0;
  const discoveryAway:-1|0|1=discoveryDirection===0?0:discoveryDirection===1?-1:1;
  const discoveryMove:-1|0|1=ecosystemReaction?.response==="avoid" ? discoveryDistance<220?discoveryAway:0
    : ecosystemReaction?.response==="guard" ? discoveryDistance<90?discoveryAway:discoveryDistance>160?discoveryDirection:0
    : discoveryDistance<38?0:discoveryDirection;
  if(riteInvestigation&&riteInvestigation.until<=state.elapsed&&aiStep.brain.mode==='patrol')enemy.riteInvestigate=undefined;
  const moveIntent = mobility === "stationary" ? 0 : inspectingRite
    ? discoveryMove
    : investigatingInsertion ? Math.abs(selfPosition.x - investigationPoint.x) < 80 ? 0 : investigationPoint.x < selfPosition.x ? -1 : 1
    : aiStep.intent.moveX;
  if (moveIntent !== 0) {
    enemy.facing = moveIntent;
  }
  enemy.velocityX =
    moveIntent * enemy.moveSpeed * (inspectingRite ? ecosystemReaction?.response==="avoid" ? .7 : .3 : aiStep.intent.speedMultiplier) *
    (1-localCorpseFear*.4);
  const attackTargetVisible = aiStep.hasDirectContact;
  const wantsAttack = !inspectingRite && !investigatingInsertion && !lostCompanionTarget && attackTargetVisible && (
    aiStep.intent.action === "attack" ||
    aiStep.intent.action === "suppress");
  const requestedAttackId =
    wantsAttack && rangedAttack && targetDistance < 650
      ? REGULAR_RANGED_ATTACK_ID
      : wantsAttack && !rangedAttack && targetDistance < meleeRange
        ? REGULAR_MELEE_ATTACK_ID
        : null;
  const wasPendingAttack = Boolean(enemy.pendingAttackId);
  const attackStep = stepRegularAttackTelegraph(
    {
      cooldownSeconds: enemy.attackCooldown,
      telegraphSeconds: enemy.telegraph,
      pendingAttackId: enemy.pendingAttackId,
    },
    {
      deltaSeconds: delta,
      cancelled: inspectingRite || investigatingInsertion || lostCompanionTarget || !attackTargetVisible || aiStep.intent.action === "retreat",
      request: requestedAttackId
        ? regularEnemyAttackRequest(enemy, requestedAttackId)
        : null,
    },
  );
  enemy.attackCooldown = attackStep.state.cooldownSeconds;
  enemy.telegraph = attackStep.state.telegraphSeconds;
  enemy.pendingAttackId = attackStep.state.pendingAttackId;
  if (enemy.authoredActorIdV1 && attackStep.executedAttackId) enemy.authoredAttackAtV1 = state.elapsed;
  if (enemy.pendingAttackId && !wasPendingAttack)
    enemy.pendingAttackTargetId = targetCompanion?.id ?? 'hunter';
  else if (!enemy.pendingAttackId) enemy.pendingAttackTargetId = undefined;
  if (attackStep.immobilized) {
    enemy.velocityX = 0;
  }

  if (attackStep.executedAttackId === REGULAR_RANGED_ATTACK_ID) {
    // Leaving the acquisition envelope during the warning produces a clean
    // whiff. The cooldown already started with the telegraph.
    if (targetDistance < 650) {
      const projectileColor =
        ecologyDefinition?.category === "flora"
          ? "#b8ff6a"
          : ecologyDefinition?.id.includes("xeno")
            ? "#d5ff8c"
            : ecologyDefinition?.category === "bad-blood"
              ? "#ff5f55"
              : ecologyDefinition?.category === "fauna"
                ? "#ffd36b"
                : "#78e5ff";
      fireHostileProjectile(
        state,
        enemy,
        enemy.damage,
        560,
        projectileColor,
        "enemy",
        0,
        targetPosition,
      );
      if (!targetCompanion && state.reserveCaptureV2?.config.actorId === enemy.id && !state.reserveCaptureV2.hostility)
        state.reserveCaptureV2.hostility = { actorId: enemy.id, target: 'player', tick: huntCaptureTickV2(state.elapsed) };
    }
  } else if (
    attackStep.executedAttackId === REGULAR_MELEE_ATTACK_ID
  ) {
    if (targetDistance < meleeRange &&
        !huntStructuralBarrierV94(selfPosition, targetPosition, state.world.platforms)) {
      if (!targetCompanion && state.reserveCaptureV2?.config.actorId === enemy.id && !state.reserveCaptureV2.hostility)
        state.reserveCaptureV2.hostility = { actorId: enemy.id, target: 'player', tick: huntCaptureTickV2(state.elapsed) };
      if (targetCompanion) {
        hurtHuntCompanion(targetCompanion, enemy.damage);
      } else if (!resolvePlayerMeleeParry(state, enemy)) {
        hurtPlayer(state, enemy.damage, mission, enemy.x + enemy.width / 2);
      }
      emitNoise(state, "melee", 0.6, 360, selfPosition, enemy.id);
    }
  }

  const movementLeash = resolveAiMovementLeash(
    aiStep.brain.mode,
    enemy.patrolLeft,
    enemy.patrolRight,
    state.world.width,
    enemy.width,
  );
  const nextX = clamp(enemy.x + enemy.velocityX * delta,
    investigatingInsertion ? Math.min(movementLeash.left, investigationPoint.x - enemy.width / 2) : movementLeash.left,
    investigatingInsertion ? Math.max(movementLeash.right, investigationPoint.x + enemy.width / 2) : movementLeash.right);
  // Hosted pits: ground fauna stops at the lip and turns back instead of walking on air.
  const pitAheadOfEnemy = mobility !== "flying" && state.world.pits?.some(pit =>
    nextX + enemy.width / 2 > pit.x && nextX + enemy.width / 2 < pit.x + pit.width);
  if (pitAheadOfEnemy) {
    enemy.velocityX = 0;
    state.aiBrains[enemy.id] = { ...state.aiBrains[enemy.id],
      searchDirection: nextX > enemy.x ? -1 : 1 };
  } else if (investigatingInsertion || !mobility || mobility === "ground") {
    const fallVelocity = enemy.authoredActorIdV1
      ? Math.min(1200, Math.max(0, enemy.authoredFallVelocityV1 ?? 0) + GRAVITY * delta) : 0;
    const moved = resolvePlatformMotion({ ...enemy, velocityY: fallVelocity },
      { x: nextX, y: enemy.y + fallVelocity * delta }, state.world.platforms, state.world.floorY);
    enemy.x = moved.x; enemy.velocityX = moved.velocityX;
    if (enemy.authoredActorIdV1) {
      enemy.y = moved.y; enemy.authoredFallVelocityV1 = moved.velocityY;
      if (moved.grounded) enemy.knockbackRestY = enemy.y;
    }
    if (moved.hitWall && aiStep.brain.mode === "patrol") {
      state.aiBrains[enemy.id] = { ...state.aiBrains[enemy.id], searchDirection: moveIntent > 0 ? -1 : 1 };
    }
  } else enemy.x = nextX;
  if (mobility === "flying") {
    const flightPhase = state.elapsed * 2.1 + enemy.id.length * 0.47;
    enemy.y =
      (captureProfile ? state.world.floorY : FLOOR_Y) - enemy.height - 92 - (enemy.id.length % 4) * 14 +
      Math.sin(flightPhase) * 24;
    if (captureProfile) enemy.knockbackRestY = enemy.y;
  } else if (mobility === "burrowing") {
    const burrowPhase = (state.elapsed * 0.7 + enemy.id.length * 0.13) % 4;
    const depth = burrowPhase < 1 ? Math.sin(burrowPhase * Math.PI) * 0.42 : 0;
    enemy.y = (captureProfile ? state.world.floorY : FLOOR_Y) - enemy.height + enemy.height * depth;
  }
  if (!mobility || mobility === "ground") {
    emitEnemyFootprint(state, enemy);
  }
  if (
    (enemy.x <= movementLeash.left + 1 && aiStep.intent.moveX < 0) ||
    (enemy.x >= movementLeash.right - 1 && aiStep.intent.moveX > 0)
  ) {
    state.aiBrains[enemy.id] = {
      ...state.aiBrains[enemy.id],
      searchDirection: aiStep.intent.moveX < 0 ? 1 : -1,
    };
  }
}

function spawnBossSupport(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
  count: number,
  groupId: string,
): void {
  if (state.customLevel?.authoredScene) return;
  const difficultyDef = DIFFICULTY_BY_ID[difficulty];
  const support =
    mission.id === "jungle-vey"
      ? {
          archetype: "heavy",
          health: 150,
          damage: 14,
          moveSpeed: 90,
        }
      : mission.id === "ice-cryostalker"
        ? {
            archetype: "cryostalker-runner",
            health: 70,
            damage: 14,
            moveSpeed: 190,
          }
        : {
            archetype: "bad-blood-initiate",
            health: 130,
            damage: 18,
            moveSpeed: 150,
          };
  for (let index = 0; index < count; index += 1) {
    const enemy = makeEnemy(
      `${groupId}-${state.nextSignalId++}-${index}`,
      state.customLevel?.roster?.waveSpecies?.[mission.enemyWaves[0]?.id ?? ""] ?? support.archetype,
      mission.id,
      clamp(
        state.boss.x + (index % 2 === 0 ? -260 : 270),
        state.world.bossArena.x + 30,
        state.world.bossArena.x + state.world.bossArena.width - 130,
      ),
      state.world.width,
      support.health,
      support.damage,
      support.moveSpeed,
      difficultyDef.enemyHealthMultiplier,
      difficultyDef.enemyDamageMultiplier,
    );
    enemy.patrolLeft = state.world.bossArena.x;
    enemy.patrolRight =
      state.world.bossArena.x + state.world.bossArena.width - enemy.width;
    state.enemies.push(enemy);
    state.aiBrains[enemy.id] = createAiBrain(enemy.id, enemy.kind);
  }
}

function executeBossAttack(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
  attackId: string,
  damageMultiplier: number,
): void {
  const boss = state.boss;
  const player = state.player;
  const attack = mission.boss.attacks.find((entry) => entry.id === attackId);
  if (!attack) return;
  if (mission.id === "swamp-hydra") boss.hydraMotion = hydraAttackMotion(attackId, state.elapsed);
  const difficultyDef = DIFFICULTY_BY_ID[difficulty];
  const bossCenter = {
    x: boss.x + boss.width / 2,
    y: boss.y + boss.height / 2,
  };
  const playerCenter = {
    x: player.x + player.width / 2,
    y: player.y + player.height / 2,
  };
  const dx = playerCenter.x - bossCenter.x;
  const dy = playerCenter.y - bossCenter.y;
  const coverOcclusion = calculateLineOfSightOcclusion(
    bossCenter,
    playerCenter,
    state.world.covers.filter(
      (cover) => !state.brokenPillarIds.has(cover.id),
    ),
  );
  const damage =
    attack.damage *
    difficultyDef.enemyDamageMultiplier *
    damageMultiplier;
  emitNoise(
    state,
    attack.behavior === "area" ? "hazard" : "weapon",
    1,
    920,
    { x: boss.x + boss.width / 2, y: boss.y + boss.height / 2 },
    boss.id,
  );

  const structuralBarrier = huntStructuralBarrierV94(bossCenter, playerCenter, state.world.platforms);
  // A missed melee telegraph must whiff, never fall through to a ranged attack.
  if (attack.behavior === "melee") {
    if (Math.abs(dx) < 165 && Math.abs(dy) < 135 && !structuralBarrier &&
        !resolvePlayerMeleeParry(state, boss)) {
      hurtPlayer(state, damage, mission, boss.x + boss.width / 2, attack.id);
    }
  } else if (attack.behavior === "charge") {
    boss.velocityX = boss.facing * 760;
    if (Math.abs(dx) < 230 && Math.abs(dy) < 150 && !structuralBarrier) {
      hurtPlayer(state, damage, mission);
    }
  } else if (attack.behavior === "area") {
    const verticalReach = Math.max(
      155,
      Math.min(270, attack.rangePx * 0.45),
    );
    if (
      Math.abs(dx) < attack.rangePx &&
      Math.abs(dy) < verticalReach &&
      !structuralBarrier &&
      coverOcclusion < 0.8
    ) {
      hurtPlayer(
        state,
        damage * (1 - coverOcclusion * 0.7),
        mission,
      );
      forceDecloak(state);
    }
    if (state.screenShakeEnabled) state.screenShake = 14;
  } else if (attack.behavior === "burst") {
    for (let burst = 0; burst < 3; burst += 1) {
      fireHostileProjectile(
        state,
        boss,
        damage * 0.6,
        620,
        mission.palette.danger,
        "boss",
        (burst - 1) * 38,
      );
    }
  } else {
    fireHostileProjectile(
      state,
      boss,
      damage,
      attack.behavior === "disc" ? 720 : 650,
      attack.behavior === "plasma" ? "#ff4838" : mission.boss.color,
      "boss", 0, undefined, attackId === "hydra-spit" ? adultHydraBileOrigin(boss, state.elapsed) : undefined,
      attack.behavior === "plasma" ? "plasma" : undefined,
    );
  }
}

function drawGuardianAdaptiveField(
  context: CanvasRenderingContext2D,
  state: GameState,
  palette: MissionDefinition["palette"],
  reducedMotion: boolean,
): void {
  if (state.bossMechanics.missionId !== "ruins-ancient-guardian" ||
    !state.boss.active || !state.boss.alive) return;
  const adaptation = state.bossMechanics.guardianAdaptation;
  if (!adaptation || (adaptation.warningSeconds <= 0 && adaptation.fieldSeconds <= 0)) return;
  const warning = adaptation.warningSeconds > 0;
  const center = { x: state.boss.x + state.boss.width / 2, y: state.boss.y + state.boss.height / 2 };
  if (!warning && !reducedMotion) drawAcheronRefraction(context, center, GUARDIAN_ADAPTATION.rangePx, state.elapsed);
  context.save();
  context.strokeStyle = warning ? palette.danger : palette.accent;
  context.fillStyle = context.strokeStyle;
  context.lineWidth = warning ? 3 : 2;
  context.globalAlpha = warning ? (reducedMotion ? 0.65 : 0.55 + Math.sin(state.elapsed * 10) * 0.2) : 0.42;
  context.setLineDash(warning ? [12, 8] : [4, 8]);
  context.beginPath();
  context.arc(center.x, center.y, GUARDIAN_ADAPTATION.rangePx, 0, Math.PI * 2);
  context.stroke();
  if (warning) {
    context.beginPath();
    context.moveTo(center.x, center.y);
    context.lineTo(state.player.x + state.player.width / 2, state.player.y + state.player.height / 2);
    context.stroke();
  }
  context.setLineDash([]);
  context.globalAlpha = 1;
  context.font = "700 13px system-ui, sans-serif";
  context.textAlign = "center";
  context.fillText(
    warning ? `CHAMP DANS ${adaptation.warningSeconds.toFixed(1)} S` : `CHAMP ${adaptation.fieldSeconds.toFixed(1)} S`,
    center.x, state.boss.y - 24,
  );
  context.restore();
}

function currentGuardianArena(state: GameState) {
  if (state.bossMechanics.missionId !== ACHERON_VACUUM_MISSION ||
    state.bossMechanics.guardianArenaSeconds === undefined) return null;
  const arena = guardianArenaView(state.bossMechanics.guardianArenaSeconds);
  return state.boss.alive ? arena : { ...arena, warning: null };
}

function updateGuardianArena(state: GameState, delta: number): void {
  const mechanics = state.bossMechanics;
  if (mechanics.missionId !== ACHERON_VACUUM_MISSION || !state.boss.active ||
    !state.boss.alive || state.boss.health > state.boss.maxHealth * 0.25) return;
  const previous = mechanics.guardianArenaSeconds;
  if (previous === GUARDIAN_ARENA_MAX_SECONDS) return;
  const elapsed = Math.min(GUARDIAN_ARENA_MAX_SECONDS, (previous ?? 0) + delta);
  mechanics.guardianArenaSeconds = elapsed;
  if (previous === undefined) {
    announce(state, "Effacement de la cité. Quitte les appuis qui clignotent.", 3, "tactical");
  }
  if (guardianArenaView(elapsed).removed !== guardianArenaView(previous ?? 0).removed) {
    state.world = applyGuardianArenaCollapse(state.world, elapsed);
  }
}

const BOSS_EFFECTS_PRESERVED_DURING_HIT_STUN = new Set<BossEffectKind>([
  "purge-started",
  "purge-console-disabled",
  "purge-cancelled",
  "purge-detonated",
  "guardian-adaptive-warning",
  "guardian-adaptive-evaded",
  "guardian-adaptive-field",
]);

function heardBossAudioDecoys(state: GameState, position: { x: number; y: number }) {
  const reaction = state.bossMechanics.audioDecoy;
  if (reaction?.target && reaction.untilSeconds > state.elapsed) return [];
  const pulses = state.noiseEvents.filter((noise) => noise.decoyDeviceId);
  if (pulses.length === 0) return [];
  const wind = sampleWind(state.world.wind, state.elapsed, position.x);
  const covers = state.world.covers.filter((cover) => !state.brokenPillarIds.has(cover.id));
  return pulses.flatMap((pulse) => {
    if (!pulse.decoyDeviceId || huntStructuralBarrierV94(position, pulse, state.world.platforms)) return [];
    const heard = perceivedNoise(pulse, {
      position,
      elapsedSeconds: state.elapsed,
      hearingMultiplier: state.boss.kind === "beast" ? 1.28 : 1,
      occlusion: calculateLineOfSightOcclusion(position, pulse, covers),
      wind,
    });
    return heard ? [{ deviceId: pulse.decoyDeviceId, x: pulse.x, y: pulse.y, strength: heard.strength }] : [];
  });
}

/** The Pariah retains his authored combat phases, but needs an actual sensor or sound cue. */
function pariahHunterContactV19(state: GameState, delta: number) {
  const boss = state.boss, player = state.player;
  const self = { x: boss.x + boss.width / 2, y: boss.y + boss.height / 2 };
  const target = { x: player.x + player.width / 2, y: player.y + player.height / 2 };
  const range = distance(self, target);
  const detection = DIFFICULTY_BY_ID[state.arsenal.difficultyId].detectionMultiplier;
  const visionRange = 680 * detection;
  const covers = state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id));
  const occlusion = calculateLineOfSightOcclusion(self, target, covers);
  const blocked = occlusion >= .9 || huntStructuralBarrierV94(self, target, state.world.platforms);
  const inFront = (target.x - self.x) * boss.facing >= 0;
  const cloakVisibility = player.cloaked
    ? clamp(.04 + state.mud.cloakShimmer + Math.abs(player.velocityX) / 1350, .04, .68)
    : 1;
  const visualContact = blocked ? 0 : clamp(1 - range / visionRange, 0, 1) * cloakVisibility *
    (player.cloaked ? 1 : state.camouflageV146 ?? 1) * (inFront ? 1 : range <= 145 ? .52 : .18) *
    (1 - occlusion * .9);
  const thermalContact = blocked ? 0 : clamp(1 - range / (visionRange * 1.15), 0, 1) *
    state.mud.thermalVisibility * (inFront ? 1 : .42) * (1 - occlusion * .66);
  let heardNoise: ReturnType<typeof perceivedNoise> = null;
  const wind = sampleWind(state.world.wind, state.elapsed, self.x);
  for (const noise of state.noiseEvents) {
    if (noise.sourceId !== "hunter") continue;
    const heard = perceivedNoise(noise, { position: self, elapsedSeconds: state.elapsed,
      hearingMultiplier: 1.15 * detection, wind,
      occlusion: Math.max(calculateLineOfSightOcclusion(self, noise, covers),
        huntStructuralBarrierV94(self, noise, state.world.platforms) ? 1 : 0) });
    if (heard && (!heardNoise || heard.strength > heardNoise.strength)) heardNoise = heard;
  }
  const contact = stepAiBrain(state.aiBrains[boss.id] ?? createAiBrain(boss.id, "yautja"), {
    deltaSeconds: delta, elapsedSeconds: state.elapsed, self, target,
    healthRatio: boss.health / boss.maxHealth, visualContact, thermalContact, heardNoise,
    scentStrength: 0, scentDirection: 0, trackStrength: 0, trackPosition: null,
    underRangedThreat: false, alliesInRange: [], alliesEngaged: 0, nearbyCovers: [],
  }, { ...DEFAULT_AI_CONFIG.yautja, fleeHealthRatio: 0 });
  // This existing checkpoint-owned record keeps the last observation on resume.
  // His low-health duel/purge commitment remains the local encounter's decision.
  state.aiBrains[boss.id] = contact.brain;
  return contact;
}

function movePariahOnGroundV19(state: GameState, desiredX: number): void {
  const boss = state.boss;
  const moved = resolvePlatformMotion({ ...boss, velocityY: 0 }, {
    x: clamp(desiredX, boss.patrolLeft, boss.patrolRight), y: boss.y,
  }, state.world.platforms, state.world.floorY);
  boss.x = moved.x;
  boss.velocityX = moved.velocityX;
  emitEnemyFootprint(state, boss);
}

/** Named humanoid encounters use their authored physical attacks. The registry
 * mission is only a host: its sand-worm mechanics and identity never run here. */
function updateAuthoredBossV1(state: GameState, mission: MissionDefinition,
  difficulty: DifficultyId, delta: number): void {
  const boss = state.boss;
  if (!boss.active) return;
  if (!boss.alive) {
    boss.telegraph = 0; boss.pendingAttackId = null; boss.authoredChargeV1 = undefined;
    boss.deathAnimation = Math.max(0, boss.deathAnimation - delta);
    const velocity = Math.min(1200, Math.max(0, boss.riteFallVelocity ?? 0) + GRAVITY * delta);
    const landed = resolvePlatformMotion({ ...boss, velocityX: 0, velocityY: velocity },
      { x: boss.x, y: boss.y + velocity * delta }, state.world.platforms, state.world.floorY);
    boss.y = landed.y; boss.riteFallVelocity = landed.grounded ? 0 : landed.velocityY;
    return;
  }
  boss.hitFlash = Math.max(0, boss.hitFlash - delta);
  const reacting = ((boss.hitStunSeconds ?? 0) > 0 || Math.abs(boss.knockbackVelocityX ?? 0) > .01 ||
    Math.abs(boss.knockbackVelocityY ?? 0) > .01 || boss.y < (boss.knockbackRestY ?? boss.y) - .01) &&
    stepEnemyMeleeHitReaction(boss, delta, boss.patrolLeft, boss.patrolRight, state.world);
  if (reacting || boss.restrainedUntil > state.elapsed) {
    boss.telegraph = 0; boss.pendingAttackId = null; boss.authoredChargeV1 = undefined;
    boss.velocityX = 0; boss.attackCooldown = Math.max(.45, boss.attackCooldown);
    return;
  }
  const phase = activeBossPhase(mission, boss);
  const contact = regularEnemyContactV20(state, boss, state.player, false);
  const brain = stepAiBrain(state.aiBrains[boss.id] ?? createAiBrain(boss.id, boss.kind), {
    deltaSeconds: delta, elapsedSeconds: state.elapsed, self: contact.selfPosition,
    target: contact.targetPosition, healthRatio: boss.health / boss.maxHealth,
    visualContact: contact.visualContact, thermalContact: 0, heardNoise: null,
    scentStrength: 0, scentDirection: 0, trackStrength: 0, trackPosition: null,
    underRangedThreat: false, alliesInRange: [], alliesEngaged: 0, nearbyCovers: [],
  }, { ...DEFAULT_AI_CONFIG[boss.kind], fleeHealthRatio: 0, preferredRange: 125 });
  state.aiBrains[boss.id] = brain.brain;
  state.bossThermalVisibility = 1; state.bossVulnerabilityMultiplier = 1; state.energyWeaponsLocked = false;
  boss.attackCooldown = Math.max(0, boss.attackCooldown - delta);
  const direction = brain.brain.lastKnownTarget && brain.brain.lastKnownTarget.x < contact.selfPosition.x ? -1 : 1;
  if (boss.telegraph > 0) {
    boss.velocityX = 0;
    boss.telegraph = Math.max(0, boss.telegraph - delta);
    if (boss.telegraph === 0 && boss.pendingAttackId) {
      const attack = mission.boss.attacks.find(item => item.id === boss.pendingAttackId);
      boss.pendingAttackId = null;
      if (attack) {
        boss.authoredAttackAtV1 = state.elapsed;
        boss.attackCooldown = attack.cooldownSeconds / (phase?.speedMultiplier ?? 1);
        if (attack.behavior === 'charge') {
          boss.authoredChargeV1 = { until: state.elapsed + .38, attackId: attack.id, hit: false };
          boss.velocityX = boss.facing * 500;
        } else if (brain.hasDirectContact) executeBossAttack(state, mission, difficulty, attack.id, phase?.damageMultiplier ?? 1);
      }
    }
  } else if (boss.authoredChargeV1 && boss.authoredChargeV1.until > state.elapsed) {
    boss.velocityX = boss.facing * 500;
  } else {
    boss.authoredChargeV1 = undefined;
    const attack = brain.hasDirectContact && boss.attackCooldown <= 0
      ? mission.boss.attacks.find(item => item.behavior === (contact.targetDistance > 180 ? 'charge' : 'melee') &&
        contact.targetDistance <= item.rangePx && Math.abs(contact.selfPosition.y - contact.targetPosition.y) < 150)
      : undefined;
    if (attack) {
      boss.facing = direction; boss.pendingAttackId = attack.id;
      boss.telegraph = Math.max(.12, attack.telegraphMs / 1000); boss.velocityX = 0;
    } else {
      const move = brain.intent.moveX;
      if (move) boss.facing = move;
      boss.velocityX = move * boss.moveSpeed * (phase?.speedMultiplier ?? 1) * brain.intent.speedMultiplier;
    }
  }
  const velocityY = Math.min(1200, Math.max(0, boss.authoredFallVelocityV1 ?? 0) + GRAVITY * delta);
  const moved = resolvePlatformMotion({ ...boss, velocityY }, {
    x: clamp(boss.x + boss.velocityX * delta, boss.patrolLeft, boss.patrolRight),
    y: boss.y + velocityY * delta,
  }, state.world.platforms, state.world.floorY);
  boss.x = moved.x; boss.y = moved.y; boss.velocityX = moved.velocityX; boss.authoredFallVelocityV1 = moved.velocityY;
  if (moved.grounded) boss.knockbackRestY = boss.y;
  const charge = boss.authoredChargeV1;
  if (charge && !charge.hit && overlaps(boss, state.player)) {
    const attack = mission.boss.attacks.find(item => item.id === charge.attackId);
    if (attack) hurtPlayer(state, attack.damage * DIFFICULTY_BY_ID[difficulty].enemyDamageMultiplier *
      (phase?.damageMultiplier ?? 1), mission, boss.x + boss.width / 2, attack.id);
    charge.hit = true;
  }
  if (moved.hitWall) boss.authoredChargeV1 = undefined;
}

function updateBoss(
  state: GameState,
  mission: MissionDefinition,
  difficulty: DifficultyId,
  delta: number,
): void {
  const boss = state.boss;
  if (boss.authoredActorIdV1) {
    updateAuthoredBossV1(state, mission, difficulty, delta);
    return;
  }
  if (!boss.active) return;
  const pendingBadBloodPurge =
    mission.id === "volcano-bad-blood" &&
    state.bossMechanics.missionId === "volcano-bad-blood" &&
    !state.bossMechanics.purgeResolved &&
    (state.bossMechanics.purgeSeconds !== null ||
      boss.health / boss.maxHealth <= 0.18);
  if (!boss.alive) {
    // A target defeated during knockback settles on the same real platforms as regular prey.
    const previousFall = Number.isFinite(boss.riteFallVelocity) ? Math.max(0, boss.riteFallVelocity ?? 0) : 0;
    const velocity = Math.min(1200, previousFall + GRAVITY * delta);
    const landed = resolvePlatformMotion({ ...boss, velocityX: 0, velocityY: velocity },
      { x: boss.x, y: boss.y + velocity * delta }, state.world.platforms, state.world.floorY);
    boss.x = landed.x;
    boss.y = landed.y;
    boss.riteFallVelocity = landed.grounded ? 0 : landed.velocityY;
    if (!pendingBadBloodPurge) return;
  }

  // Resolve an interrupting melee reaction before advancing any boss decision.
  // Only an armed purge or an already-running Guardian field may keep ticking:
  // both are persistent world hazards that must not be frozen by hit chaining.
  boss.hitFlash = Math.max(0, boss.hitFlash - delta);
  const bossReacting =
    ((boss.hitStunSeconds ?? 0) > 0 ||
      Math.abs(boss.knockbackVelocityX ?? 0) > 0.01 ||
      Math.abs(boss.knockbackVelocityY ?? 0) > 0.01 ||
      boss.y < (boss.knockbackRestY ?? boss.y) - 0.01) &&
    stepEnemyMeleeHitReaction(
      boss,
      delta,
      boss.patrolLeft,
      boss.patrolRight,
      state.world,
    );
  const guardianAdaptation =
    state.bossMechanics.missionId === "ruins-ancient-guardian"
      ? state.bossMechanics.guardianAdaptation
      : null;
  const persistentHazardNeedsTick =
    pendingBadBloodPurge ||
    Boolean(
      guardianAdaptation &&
        (guardianAdaptation.warningSeconds > 0 ||
          guardianAdaptation.fieldSeconds > 0),
    );
  if (bossReacting && !persistentHazardNeedsTick) return;

  const preyRestrainedV1 = boss.restrainedUntil > state.elapsed;
  // A net/restriction must genuinely interrupt the running escape, not leave
  // an invisible timer advancing while the physical target is immobilized.
  // SYS-01 R3: two source-compatible prey types can withdraw visibly. The
  // warning and run consume real frames; the player may kill the prey before
  // it reaches the arena boundary. Other Apex mechanics are unchanged.
  const preyFlight = stepPreyFlightV1(state.preyFlightV1 ?? null, {
    missionId: mission.id,
    enabled: !state.customLevel && boss.alive && boss.active &&
      (state.phase === "target" || state.preyFlightV1 !== null),
    damagedAfterContact: state.preyReengagedV1 === true && !preyRestrainedV1,
    escapeCount: state.preyEscapeCountV1 ?? 0,
    healthFraction: boss.health / boss.maxHealth,
    x: boss.x, left: boss.patrolLeft, right: boss.patrolRight,
    speed: boss.moveSpeed, deltaSeconds: preyRestrainedV1 ? 0 : delta,
    // Only Vey has a reviewed, on-foot link in the existing world-screen graph.
    // Cryostalker retains its R3 escape until a distinct geological route exists.
    routeR4: state.preyFlightV1 ? null :
      intersectorRouteForPreyR4(mission.id, boss.x + boss.width / 2),
  });
  state.preyFlightV1 = preyFlight.state;
  if (preyFlight.started && preyFlight.state?.routeR4) {
    const targetX = preyFlight.state.routeR4.destinationX;
    boss.patrolLeft = Math.min(boss.patrolLeft, targetX - 60);
    boss.patrolRight = Math.max(boss.patrolRight, targetX + 60);
  }
  if (preyFlight.crossedSectorR4 && preyFlight.state?.routeR4) {
    const destination = preySectorLabelR4(preyFlight.state.routeR4.toScreenId) ??
      preyFlight.state.routeR4.toScreenId;
    announce(state, `La cible franchit le passage vers ${destination}. Suis ses empreintes !`,
      4, "narrative");
  }
  if (preyFlight.started) announce(state,
    mission.id === "jungle-vey"
      ? "La commandante cherche une issue : intercepte sa retraite avant le périmètre."
      : "La créature blessée prépare sa fuite. Bloque sa route avant le terrier.",
    3.5, "tactical");
  if (preyFlight.state?.phase === "warning" || preyFlight.state?.phase === "running") {
    boss.pendingAttackId = null;
    boss.telegraph = 0;
    boss.velocityX = delta > 0 ? preyFlight.moveX / delta : 0;
    if (preyFlight.moveX !== 0) {
      boss.x += preyFlight.moveX;
      boss.facing = preyFlight.state.direction;
      emitEnemyFootprint(state, boss);
    }
    if (preyFlight.escaped) {
      state.preyEscapeCountV1 = Math.min(2, (state.preyEscapeCountV1 ?? 0) + 1);
      boss.active = false;
      state.retreatRequestedV1 = true;
      state.phase = "extraction";
      state.dropShip ??= createDropShipArrival();
      announce(state,
        "La proie s'est échappée du secteur de combat. Rejoins le vaisseau : sa piste restera dans les archives.",
        5, "narrative");
    }
    return;
  }

  const difficultyDef = DIFFICULTY_BY_ID[difficulty];
  const bossRestrained = preyRestrainedV1;
  if (bossRestrained) {
    boss.velocityX = 0;
  }
  const player = state.player;
  const bossCenter = {
    x: boss.x + boss.width / 2,
    y: boss.y + boss.height / 2,
  };
  const playerCenter = {
    x: player.x + player.width / 2,
    y: player.y + player.height / 2,
  };
  const pariahContact = state.bossMechanics.missionId === "volcano-bad-blood" && boss.alive
    ? pariahHunterContactV19(state, delta) : null;
  const pariahContactLost = pariahContact !== null && !pariahContact.hasDirectContact;
  const knownTarget = pariahContact ? pariahContact.brain.lastKnownTarget : playerCenter;
  const dx = knownTarget ? knownTarget.x - bossCenter.x : 0;
  const bossCoverOcclusion = calculateLineOfSightOcclusion(
    bossCenter,
    playerCenter,
    state.world.covers.filter(
      (cover) => !state.brokenPillarIds.has(cover.id),
    ),
  );
  const inAcheronVacuum = mission.id === ACHERON_VACUUM_MISSION;
  const guardianSignal = inAcheronVacuum
    ? detectAcheronHunter(state, boss,
      bossCoverOcclusion >= 0.72 || huntStructuralBarrierV94(bossCenter, playerCenter, state.world.platforms))
    : null;
  const guardianContactLost = inAcheronVacuum && !guardianSignal;
  const bossMechanicsBeforeStep = state.bossMechanics;
  const mechanicStep = stepBossMechanics(state.bossMechanics, {
    deltaSeconds: delta,
    elapsedSeconds: state.elapsed,
    healthRatio: boss.health / boss.maxHealth,
    disabledHydraAttacks: boss.hydraHeads ? disabledHydraAttacks(boss.hydraHeads) : undefined,
    distanceToPlayer: knownTarget ? distance(bossCenter, knownTarget) : Infinity,
    lineOfSight: pariahContact ? pariahContact.hasDirectContact :
      !guardianContactLost &&
      Math.abs(dx) < 900 &&
      bossCoverOcclusion < 0.72 &&
      !player.cloaked,
    guardianHasSignal: !guardianContactLost,
    playerCloaked: player.cloaked,
    playerOnHighGround:
      player.y + player.height < state.world.floorY - 70,
    playerUsedRangedWeapon: state.playerUsedRangedWeapon,
    playerUsedEnergyWeapon: state.playerUsedEnergyWeapon,
    bossHitPillar: state.bossHitPillar,
    heardAudioDecoys: heardBossAudioDecoys(state, bossCenter),
    disabledConsoleId: state.disabledConsoleId,
    activeSupportCount: state.enemies.filter(
      (enemy) => enemy.alive && enemy.active,
    ).length,
  });
  state.bossMechanics = bossReacting || bossRestrained
    ? ({
        ...mechanicStep.state,
        attackCooldownSeconds: Math.max(
          bossMechanicsBeforeStep.attackCooldownSeconds,
          0.35,
        ),
        sequence: bossMechanicsBeforeStep.sequence,
      } as BossMechanicState)
    : pariahContactLost
      ? ({ ...mechanicStep.state,
          attackCooldownSeconds: Math.max(0, bossMechanicsBeforeStep.attackCooldownSeconds - delta),
          sequence: bossMechanicsBeforeStep.sequence,
        } as BossMechanicState)
      : mechanicStep.state;
  state.bossVulnerabilityMultiplier =
    mechanicStep.decision.vulnerabilityMultiplier;
  state.bossThermalVisibility = mechanicStep.decision.thermalVisibility;
  state.energyWeaponsLocked = mechanicStep.decision.energyWeaponsLocked;
  state.bossHitPillar = false;
  state.disabledConsoleId = null;

  for (const effect of mechanicStep.effects) {
    if (
      (bossReacting || bossRestrained) &&
      !BOSS_EFFECTS_PRESERVED_DURING_HIT_STUN.has(effect.kind)
    ) {
      continue;
    }
    switch (effect.kind) {
      case "audio-decoy-pursuit":
        announce(state, `${mission.targetName} suit le leurre audio · ${effect.value} s.`, 2.4, "tactical");
        break;
      case "spawn-support":
        spawnBossSupport(
          state,
          mission,
          difficulty,
          Math.max(1, Math.round(effect.value)),
          effect.id ?? "boss-support",
        );
        announce(state, "La cible appelle des renforts dans l’arène.", 3);
        break;
      case "reveal-cloak":
        forceDecloak(state);
        announce(state, state.customLevel
          ? state.customLevel.text?.revealAnnouncement ?? `Une fusée de ${mission.targetName} révèle ta signature.`
          : mission.presentation?.revealAnnouncement ?? "La fusée de Vey révèle ta signature.", 2.5);
        break;
      case "armor-plate-broken":
        {
          const armorRule = mission.honorRules.find(
            (rule) => rule.condition === "environmental-armor-break",
          );
          if (armorRule) {
            addHonor(
              state,
              honorRuleEventId(armorRule),
              armorRule.label,
              armorRule.bonus,
              "objective",
            );
          }
        }
        announce(state, "Impact réussi : une plaque de l’Alpha cède.", 2.4);
        break;
      case "burrow-warning":
        announce(state, "La glace se fissure sous tes pieds.", 1.4);
        break;
      case "falling-ice":
        if (
          player.x >= state.world.bossArena.x &&
          player.x <=
            state.world.bossArena.x + state.world.bossArena.width &&
          player.grounded
        ) {
          hurtPlayer(state, 8 * difficultyDef.enemyDamageMultiplier, mission);
        }
        break;
      case "energy-lock":
        if (mission.id === "volcano-bad-blood" && effect.id === "sanctum-pulse") {
          state.sanctumPulse = { x: boss.x + boss.width / 2, y: boss.y + boss.height / 2, startedAt: state.elapsed };
        }
        announce(
          state,
          "Impulsion du sanctuaire : armes énergétiques verrouillées.",
          3,
        );
        break;
      case "duel-violation":
        {
          const duelRule = mission.honorRules.find(
            (rule) => rule.condition === "duel-kept",
          );
          addHonor(
            state,
            duelRule
              ? honorRuleEventId(duelRule)
              : effect.id ?? "bad-blood-duel-broken",
            duelRule
              ? `Code rompu : ${duelRule.label}`
              : "Duel final rompu par une arme à distance",
            -(duelRule?.violationPenalty ?? Math.abs(effect.value)),
            "violation",
          );
        }
        break;
      case "purge-started":
        announce(
          state,
          state.customLevel
            ? state.customLevel.text?.purgeAnnouncement ?? "PURGE ENCLENCHÉE : neutralise les trois consoles avec [E]."
            : "AUTODESTRUCTION : neutralise les trois consoles avec [E].",
          5,
        );
        break;
      case "purge-console-disabled":
        announce(
          state,
          `Purge interrompue : ${Math.round(effect.value)}/3 consoles.`,
          2,
        );
        break;
      case "purge-cancelled":
        {
          const purgeRule = mission.honorRules.find(
            (rule) => rule.condition === "purge-stopped",
          );
          addHonor(
            state,
            purgeRule
              ? honorRuleEventId(purgeRule)
              : "bad-blood-purge-stopped",
            purgeRule?.label ?? "Purge du sanctuaire interrompue",
            purgeRule?.bonus ?? 20,
            "objective",
          );
        }
        announce(state, "Purge annulée. Le trophée est préservé.", 4);
        break;
      case "purge-detonated":
        addHonor(
          state,
          "bad-blood-purge-failed",
          "Purge du sanctuaire non interrompue",
          -25,
          "violation",
        );
        hurtPlayer(state, player.maxHealth * 2, mission);
        break;
      case "hydra-tidal-surge": {
        boss.hydraSurface = { kind: "maree", at: state.elapsed };
        if (
          Math.abs(playerCenter.y - bossCenter.y) >= 205 ||
          bossCoverOcclusion >= 0.8
        ) {
          announce(
            state,
            "La marée de l’Hydre passe sous ton appui protégé.",
            2.2,
          );
          break;
        }
        const surgeDirection = dx >= 0 ? 1 : -1;
        player.stamina = Math.max(0, player.stamina - effect.value);
        player.velocityX = surgeDirection * 430;
        player.velocityY = Math.min(player.velocityY, -120);
        forceDecloak(state);
        if (state.screenShakeEnabled) state.screenShake = 11;
        announce(
          state,
          "La marée de l'Hydre arrache l'appui et épuise ton endurance.",
          3,
        );
        break;
      }
      case "sandmaw-burrow": {
        const emergeDirection = dx >= 0 ? -1 : 1;
        boss.x = clamp(
          player.x + emergeDirection * effect.value,
          boss.patrolLeft,
          boss.patrolRight,
        );
        boss.velocityX = 0;
        boss.telegraph = Math.max(boss.telegraph, 0.7);
        if (state.screenShakeEnabled) state.screenShake = 13;
        announce(
          state,
          "Le Sandmaw plonge puis émerge sur ton flanc.",
          2.6,
        );
        break;
      }
      case "leviathan-rogue-wave": {
        if (
          Math.abs(playerCenter.y - bossCenter.y) >= 225 ||
          bossCoverOcclusion >= 0.8
        ) {
          announce(
            state,
            "La vague du Léviathan se brise sous ta position.",
            2.2,
          );
          break;
        }
        const waveDirection = dx >= 0 ? 1 : -1;
        hurtPlayer(
          state,
          effect.value * difficultyDef.enemyDamageMultiplier,
          mission,
        );
        player.velocityX = waveDirection * 560;
        player.velocityY = -310;
        player.grounded = false;
        forceDecloak(state);
        announce(
          state,
          "La vague du Léviathan balaie la plateforme.",
          2.8,
        );
        break;
      }
      case "hivemind-spore-pulse":
        player.energy = Math.max(0, player.energy - effect.value);
        player.scanCooldown = Math.max(player.scanCooldown, 2.5);
        state.mud.cloakShimmer = Math.max(state.mud.cloakShimmer, 0.92);
        forceDecloak(state);
        announce(
          state,
          "Les spores-mémoires brouillent le masque et drainent l'énergie.",
          3.2,
        );
        break;
      case "guardian-adaptive-warning":
        queueSound(state, "vacuum-field-warning");
        boss.pendingAttackId = null;
        boss.telegraph = effect.value;
        boss.velocityX = 0;
        announce(
          state,
          `Le Gardien prépare son champ : ${effect.value.toFixed(1)} s pour rompre sa ligne de vue ou quitter le cercle.`,
          effect.value,
        );
        break;
      case "guardian-adaptive-evaded":
        queueSound(state, "vacuum-field-clear");
        boss.telegraph = 0;
        boss.pendingAttackId = null;
        announce(state, "Verrouillage déjoué : le Gardien a perdu ta signature.", 2.5);
        break;
      case "guardian-adaptive-field":
        queueSound(state, "vacuum-field-active");
        // The persistent lock comes from bossMechanics, not a one-frame flag.
        // Preserve kinetic ammunition, returning discs and distant plasma shots.
        state.projectiles = state.projectiles.filter(
          (projectile) => projectile.hostile || projectile.weaponId !== "plasma-caster" ||
            distance(projectile, bossCenter) > GUARDIAN_ADAPTATION.rangePx ||
            calculateLineOfSightOcclusion(bossCenter, projectile, state.world.covers.filter(
              (cover) => !state.brokenPillarIds.has(cover.id),
            )) >= 0.72,
        );
        player.energy = Math.max(0, player.energy - 24);
        announce(
          state,
          `Champ adaptatif actif : plasma brouillé pendant ${effect.value.toFixed(1)} s. Les armes cinétiques restent utilisables.`,
          3,
        );
        break;
      case "suppression-zone":
        if (state.screenShakeEnabled) {
          state.screenShake = Math.max(state.screenShake, 3);
        }
        break;
      case "mud-camouflage":
        break;
    }
  }

  if (!boss.alive) return;
  if (bossReacting) return;
  if (bossRestrained) {
    boss.velocityX = 0;
    return;
  }
  const decoyTarget = mechanicStep.decision.decoyTarget;
  if (decoyTarget) {
    boss.telegraph = 0;
    boss.pendingAttackId = null;
    const targetX = clamp(decoyTarget.x - boss.width / 2, boss.patrolLeft, boss.patrolRight);
    const speed = boss.moveSpeed * mechanicStep.decision.speedMultiplier;
    const offset = targetX - boss.x;
    const movement = clamp(offset, -speed * delta, speed * delta);
    if (Math.abs(offset) > 1) boss.facing = offset > 0 ? 1 : -1;
    boss.velocityX = delta > 0 ? movement / delta : 0;
    boss.x += movement;
    emitEnemyFootprint(state, boss);
    return;
  }
  if (pariahContactLost) {
    boss.pendingAttackId = null;
    boss.telegraph = 0;
    const targetX = knownTarget ? knownTarget.x - boss.width / 2 : boss.x;
    const offset = targetX - boss.x;
    const movement = clamp(offset, -boss.moveSpeed * .58 * delta, boss.moveSpeed * .58 * delta);
    if (Math.abs(offset) > 1) boss.facing = offset > 0 ? 1 : -1;
    boss.velocityX = delta > 0 ? movement / delta : 0;
    movePariahOnGroundV19(state, boss.x + movement);
    return;
  }
  if (guardianContactLost && boss.pendingAttackId) {
    boss.pendingAttackId = null;
    boss.telegraph = 0;
  }
  const wasTelegraphing = boss.telegraph > 0;
  let executedAttackId: string | null = null;
  boss.telegraph = Math.max(0, boss.telegraph - delta);
  if (
    wasTelegraphing &&
    boss.telegraph <= 0 &&
    boss.pendingAttackId
  ) {
    executedAttackId = boss.pendingAttackId;
    executeBossAttack(
      state,
      mission,
      difficulty,
      boss.pendingAttackId,
      mechanicStep.decision.damageMultiplier,
    );
    boss.pendingAttackId = null;
  }
  if (
    mechanicStep.decision.attackId &&
    !guardianContactLost &&
    boss.telegraph <= 0 &&
    !boss.pendingAttackId
  ) {
    const attack = mission.boss.attacks.find(
      (entry) => entry.id === mechanicStep.decision.attackId,
    );
    if (attack) {
      boss.pendingAttackId = attack.id;
      boss.telegraph = Math.max(0.12, attack.telegraphMs / 1_000);
      if (state.playerTraumaEnabledV1 && !state.customLevel && mission.id === PLAYER_ANATOMICAL_ATTACK_V1.missionId &&
        attack.id === PLAYER_ANATOMICAL_ATTACK_V1.attackId) {
        boss.telegraph = Math.max(boss.telegraph, PLAYER_ANATOMICAL_ATTACK_V1.telegraphSeconds);
        announce(state, PLAYER_ANATOMICAL_ATTACK_V1.warning, boss.telegraph + 0.5);
      }
    }
  }

  if (guardianContactLost) {
    boss.velocityX = 0;
    return;
  }
  boss.facing = dx >= 0 ? 1 : -1;
  if (boss.telegraph > 0) {
    boss.velocityX *= 0.78;
  } else if (
    executedAttackId &&
    mission.boss.attacks.find((attack) => attack.id === executedAttackId)
      ?.behavior === "charge"
  ) {
    // The charge velocity is set by executeBossAttack and must survive this tick.
  } else {
    const direction = dx >= 0 ? 1 : -1;
    switch (mechanicStep.decision.movement) {
      case "approach":
        boss.velocityX =
          direction *
          boss.moveSpeed *
          mechanicStep.decision.speedMultiplier;
        break;
      case "retreat":
        boss.velocityX =
          -direction *
          boss.moveSpeed *
          mechanicStep.decision.speedMultiplier *
          0.82;
        break;
      case "flank":
        boss.velocityX =
          (state.bossMechanics.sequence % 2 === 0 ? direction : -direction) *
          boss.moveSpeed *
          mechanicStep.decision.speedMultiplier;
        break;
      case "charge":
        if (Math.abs(boss.velocityX) < 500) {
          boss.velocityX =
            direction *
            boss.moveSpeed *
            mechanicStep.decision.speedMultiplier;
        }
        break;
      case "burrow":
        boss.velocityX =
          direction *
          boss.moveSpeed *
          mechanicStep.decision.speedMultiplier *
          1.25;
        break;
      case "hold":
        boss.velocityX *= 0.72;
        break;
    }
  }

  if (pariahContact) {
    movePariahOnGroundV19(state, boss.x + boss.velocityX * delta);
  } else {
    boss.x = clamp(boss.x + boss.velocityX * delta, boss.patrolLeft, boss.patrolRight);
    emitEnemyFootprint(state, boss);
  }
  if (
    mission.id === "ice-cryostalker" &&
    Math.abs(boss.velocityX) > 500
  ) {
    // Hosted region trails add their own breakable pillars (huntCodeV1.isArmorBreakPillarV1).
    const pillar = state.world.covers.find(
      (cover) =>
        isArmorBreakPillarV1(cover, Boolean(state.customLevel)) &&
        !state.brokenPillarIds.has(cover.id) &&
        overlaps(boss, cover),
    );
    if (pillar) {
      state.brokenPillarIds.add(pillar.id);
      state.bossHitPillar = true;
      boss.velocityX *= -0.18;
      if (state.screenShakeEnabled) state.screenShake = 16;
    }
  }
  if (
    Math.abs(dx) < (boss.width + player.width) * 0.45 &&
    Math.abs(boss.velocityX) > 500
  ) {
    hurtPlayer(
      state,
      24 * difficultyDef.enemyDamageMultiplier,
      mission,
    );
  }
}

/** Gear stock is committed by activateGearSlot; this only creates a bounded physical net. */
function fireHuntNetV275(state: GameState, origin: Vec2, aim: Vec2, durationSeconds = 4, rangePx = 430,
  captureEffectIdV2?: string): boolean {
  if (state.paused || state.phase === "dead" || state.phase === "finished" || state.player.health <= 0 ||
    ![origin.x, origin.y, aim.x, aim.y, durationSeconds, rangePx].every(Number.isFinite)) return false;
  const dx = aim.x - origin.x, dy = aim.y - origin.y;
  const angle = Math.hypot(dx, dy) > 0.001 ? Math.atan2(dy, dx) : state.player.facing > 0 ? 0 : Math.PI;
  state.projectiles.push({ id: state.nextProjectileId++, x: origin.x, y: origin.y,
    velocityX: Math.cos(angle) * 860, velocityY: Math.sin(angle) * 860, radius: 18,
    damage: 0, hostile: false, color: "#d7e8df", life: clamp(rangePx, 80, 900) / 860,
    source: "weapon", weaponId: null, coverGraceSeconds: 0, recovery: "none", hitEnemyIds: [], maxTargetHits: 1,
    netCaptureV275: { durationSeconds: clamp(durationSeconds, 0.75, 12),
      ...(captureEffectIdV2 ? { captureEffectIdV2 } : {}) } });
  return true;
}

function applyHuntNetCaptureV275(state: GameState, enemy: EnemyState, durationSeconds: number,
  captureEffectIdV2?: string): void {
  const resistance = enemy.boss ? 0.82 : enemy.kind === "beast" ? 0.48 : enemy.kind === "yautja" ? 0.62 : 0.22;
  const seconds = Math.max(0.75, durationSeconds * (1 - resistance * 0.65) *
    (1 - clamp(Math.abs(enemy.velocityX) / 500, 0, 1) * 0.12));
  enemy.restrainedUntil = Math.max(enemy.restrainedUntil ?? 0, state.elapsed + seconds);
  enemy.nettedUntilV275 = Math.max(enemy.nettedUntilV275 ?? 0, state.elapsed + seconds);
  enemy.velocityX = 0; enemy.knockbackVelocityX = 0;
  enemy.telegraph = 0; enemy.pendingAttackId = null; enemy.pendingAttackTargetId = undefined;
  const capture = state.reserveCaptureV2;
  if (captureEffectIdV2 && capture && enemy.id === capture.config.actorId && enemy.alive && enemy.health > 0) {
    const nextCapture = recordHuntCaptureNetV2(capture, { trapId: captureEffectIdV2, tick: huntCaptureTickV2(state.elapsed),
      expiresTick: huntCaptureTickV2(state.elapsed + seconds), targetHealth: enemy.health,
      targetMaxHealth: enemy.maxHealth, x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 });
    if (nextCapture) state.reserveCaptureV2 = nextCapture;
  }
  announce(state, `${enemy.boss ? "Cible Apex" : "Proie"} prise dans le filet · ${seconds.toFixed(1)} s.`, 1.8);
}

function restoreProjectileAmmo(
  state: GameState,
  projectile: ProjectileState,
  message: string,
): void {
  if (
    projectile.weaponSlotIndex === undefined ||
    projectile.maximumAmmo === undefined
  ) {
    return;
  }
  const slotIndex = projectile.weaponSlotIndex;
  const previousAmmo = state.player.weaponAmmo[slotIndex];
  state.player.weaponAmmo[slotIndex] = Math.min(
    projectile.maximumAmmo,
    previousAmmo + 1,
  );
  if (state.player.weaponAmmo[slotIndex] > previousAmmo) {
    queueSound(state, "weapon-switch");
    announce(state, message, 1.2, "routine");
  }
}

/** Control is applied at a confirmed hit, using the existing reaction integrator. */
function applyProducedWeaponImpactControl(state: GameState, enemy: EnemyState, weaponId: WeaponId, modelId?: string): void {
  if (!enemy.alive) return;
  const control = modelId ? weaponModelImpactControl(weaponId, modelId)
    : { ...hunterWeaponImpactControl(weaponId), pushSpeedPx: 0 };
  if (control.restrainSeconds <= 0 && control.pushSpeedPx <= 0) return;
  const reactionScale = enemy.boss ? 0.48 : 1;
  enemy.restrainedUntil = Math.max(enemy.restrainedUntil ?? 0,
    state.elapsed + control.restrainSeconds * reactionScale);
  enemy.telegraph = 0;
  enemy.pendingAttackId = null;
  enemy.pendingAttackTargetId = undefined;
  if (control.pullSpeedPx > 0 || control.pushSpeedPx > 0) {
    const towardHunter = Math.sign(state.player.x + state.player.width / 2 - enemy.x - enemy.width / 2);
    enemy.knockbackVelocityX = towardHunter * (control.pullSpeedPx - control.pushSpeedPx) * reactionScale;
    enemy.velocityX = enemy.knockbackVelocityX;
    enemy.knockbackRestY = enemy.knockbackRestY ?? enemy.y;
    enemy.knockbackVelocityY = enemy.knockbackVelocityY ?? 0;
    enemy.hitStunSeconds = Math.max(enemy.hitStunSeconds ?? 0, control.restrainSeconds * reactionScale);
  }
}

function settleRecoverableProjectile(
  state: GameState,
  projectile: ProjectileState,
): void {
  projectile.x = clamp(
    projectile.x,
    projectile.radius + 12,
    state.world.width - projectile.radius - 12,
  );
  // Keep the impact point; only an old/out-of-bounds shot is clamped to the
  // global floor. The spent projectile falls onto its actual support below.
  projectile.y = Math.min(projectile.y, state.world.floorY - projectile.radius);
  projectile.velocityX = 0;
  projectile.velocityY = 0;
  projectile.damage = 0;
  projectile.life = 120;
  projectile.coverGraceSeconds = 0;
  projectile.spentPickup = true;
}

/** LLH fallback: a disc that cannot physically return remains a single recoverable world object. */
function settleSmartDiscReturnV277(state: GameState, projectile: ProjectileState): void {
  settleRecoverableProjectile(state, projectile);
  projectile.recovery = "pickup";
  projectile.returning = false;
  projectile.outboundSeconds = 0;
  announce(state, "Smart Disc immobilisé : rejoins-le pour le récupérer.", 2.2, "routine");
}

function updateProjectiles(
  state: GameState,
  mission: MissionDefinition,
  delta: number,
): void {
  if (!Number.isFinite(delta) || delta <= 0) return;
  const next: ProjectileState[] = [];
  for (const projectile of state.projectiles) {
    let flightDelta = delta;
    if ((projectile.launchDelaySeconds ?? 0) > 0) {
      if (state.phase === "dead" || state.phase === "finished") continue;
      const remaining = projectile.launchDelaySeconds!;
      projectile.launchDelaySeconds = Math.max(0, remaining - delta);
      if (projectile.launchDelaySeconds > 0) { next.push(projectile); continue; }
      flightDelta = Math.max(0, delta - remaining);
    }
    if (projectile.spentPickup) {
      const fallVelocity = Math.min(1200, Math.max(0, projectile.velocityY) + GRAVITY * flightDelta);
      const diameter = projectile.radius * 2;
      const pickupMotion = resolvePlatformMotion(
        { x: projectile.x - projectile.radius, y: projectile.y - projectile.radius,
          width: diameter, height: diameter, velocityX: 0, velocityY: fallVelocity },
        { x: projectile.x - projectile.radius, y: projectile.y - projectile.radius + fallVelocity * flightDelta },
        [...state.world.platforms, ...state.world.covers
          .filter(cover => cover.protection >= 0.5 && !state.brokenPillarIds.has(cover.id))
          .map(cover => ({ ...cover, collision: "solid" as const }))],
        state.world.floorY,
      );
      projectile.x = pickupMotion.x + projectile.radius;
      projectile.y = pickupMotion.y + projectile.radius;
      projectile.velocityX = 0;
      projectile.velocityY = pickupMotion.velocityY;
      const pickupBox = {
        x: projectile.x - projectile.radius - 5,
        y: projectile.y - projectile.radius - 5,
        width: projectile.radius * 2 + 10,
        height: projectile.radius * 2 + 10,
      };
      const pickupOrigin = { x: state.player.x + state.player.width / 2,
        y: state.player.y + state.player.height / 2 };
      const reachable = overlaps(pickupBox, state.player) && state.player.health > 0 &&
        state.phase !== "dead" && state.phase !== "finished" &&
        !huntStructuralBarrierV94(pickupOrigin, projectile, state.world.platforms) &&
        !state.world.covers.some(cover => cover.protection >= 0.5 && !state.brokenPillarIds.has(cover.id) &&
          sweptProjectileImpactTime(pickupOrigin, projectile, 0, cover) !== null);
      if (reachable) {
        const recoveryMessage =
          projectile.weaponId === "smart-disc"
            ? "Smart Disc récupéré."
            : projectile.weaponId === "yautja-bow"
            ? "Flèche Yautja récupérée."
            : projectile.weaponId === "spear-gun"
              ? "Projectile de fusil-lance récupéré."
              : projectile.weaponId === "shuriken"
                ? "Shuriken récupéré."
              : projectile.weaponModelId === "gladiator-trident-phg"
                ? "Trident récupéré."
            : "Combistick récupéré.";
        restoreProjectileAmmo(
          state,
          projectile,
          recoveryMessage,
        );
      } else {
        next.push(projectile);
      }
      continue;
    }

    if (projectile.netCaptureV275 || projectile.weaponId === "smart-disc") {
      flightDelta = Math.min(flightDelta, Math.max(0, projectile.life));
    }
    const movementStart = { x: projectile.x, y: projectile.y };
    let catchAfterCollisionV277 = false;
    if (
      (projectile.weaponId === "smart-disc" || projectile.weaponId === "grappling-hook") &&
      projectile.recovery === "return"
    ) {
      const hunterPosition = {
        x: state.player.x + state.player.width / 2,
        y: state.player.y + state.player.height * 0.45,
      };
      const flight = stepSmartDiscFlight(
        {
          x: projectile.x,
          y: projectile.y,
          velocityX: projectile.velocityX,
          velocityY: projectile.velocityY,
          outboundSeconds: projectile.outboundSeconds ?? 0,
          returning: projectile.returning ?? false,
        },
        {
          deltaSeconds: flightDelta,
          hunterPosition,
          speedPxPerSecond:
            projectile.flightSpeed ??
            Math.hypot(projectile.velocityX, projectile.velocityY),
          catchRadius: state.player.width * 0.42,
          steeringAngle: projectile.weaponId === "smart-disc" && !projectile.hostile && projectile.weaponSlotIndex === state.player.activeWeaponSlot &&
            state.player.aiming
            ? state.player.aimAngle
            : undefined,
        },
      );
      projectile.x = flight.state.x;
      projectile.y = flight.state.y;
      projectile.velocityX = flight.state.velocityX;
      projectile.velocityY = flight.state.velocityY;
      projectile.outboundSeconds = flight.state.outboundSeconds;
      projectile.returning = flight.state.returning;
      // The guidance solver only proposes a catch. Its final segment must still
      // clear the same covers, devices and solid surfaces as the rest of the flight.
      catchAfterCollisionV277 = flight.caught;
    } else {
      const guide = projectile.weaponModelId === "feral-crossbolt-gun-phg" &&
        !projectile.hostile && projectile.weaponSlotIndex === state.player.activeWeaponSlot &&
        state.player.maskOn && state.player.aiming && !state.energyWeaponsLocked &&
        !huntStructuralBarrierV94(movementStart, state.player.aimPoint, state.world.platforms) &&
        calculateLineOfSightOcclusion(movementStart, state.player.aimPoint,
          state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id))) < 0.5
        ? state.player.aimPoint : null;
      const flight = stepWeaponModelProjectileV275(projectile, flightDelta, guide);
      projectile.velocityX = flight.velocityX;
      projectile.velocityY = flight.velocityY;
      projectile.x += projectile.velocityX * flightDelta;
      projectile.y += projectile.velocityY * flightDelta;
    }
    projectile.life -= flightDelta;
    projectile.coverGraceSeconds = Math.max(
      0,
      projectile.coverGraceSeconds - flightDelta,
    );
    let consumed = false;
    let turnedAfterHit = false;
    const movementEnd = { x: projectile.x, y: projectile.y };
    const placeAtImpact = (time: number) => {
      projectile.x = movementStart.x + (movementEnd.x - movementStart.x) * time;
      projectile.y = movementStart.y + (movementEnd.y - movementStart.y) * time;
    };
    // Sweep the complete fixed step and choose the first obstacle in space,
    // not the first entry in an authored array. Thin covers remain solid.
    const coverImpact = [...state.world.covers.map(cover => ({ ...cover, structural: false })),
          ...(projectile.recovery === "pickup" || projectile.weaponId === "smart-disc" || projectile.netCaptureV275 ? [{ id: "recoverable-world-floor", x: 0,
            y: state.world.floorY, width: state.world.width, height: 1,
            protection: 1, destructible: false, structural: true }] : []),
          ...(state.world.platforms ?? []).filter(platform => platform.collision === "solid")
            .map(platform => ({ ...platform, protection: 1, destructible: false, structural: true }))]
          .filter(cover => !state.brokenPillarIds.has(cover.id))
          .filter(cover => {
            if (projectile.coverGraceSeconds <= 0 ||
              sweptProjectileImpactTime(movementStart, movementStart, projectile.radius, cover) === null) return true;
            // Launch grace only permits leaving the containing cover. It never
            // disables a different obstacle farther along the shot's path.
            if (!cover.structural && !(projectile.weaponId === "smart-disc" && projectile.returning)) return false;
            // A returning disc/claw may start exactly on the wall it just hit.
            // Permit outward/tangent motion there, but not a shot inside a wall.
            const r = projectile.radius, epsilon = 1e-6;
            const leavesSurface =
              movementStart.x <= cover.x - r + epsilon && movementEnd.x <= movementStart.x ||
              movementStart.x >= cover.x + cover.width + r - epsilon && movementEnd.x >= movementStart.x ||
              movementStart.y <= cover.y - r + epsilon && movementEnd.y <= movementStart.y ||
              movementStart.y >= cover.y + cover.height + r - epsilon && movementEnd.y >= movementStart.y;
            return !leavesSurface;
          })
          .map(cover => ({ cover, time: sweptProjectileImpactTime(movementStart, movementEnd, projectile.radius, cover) }))
          .filter((hit): hit is { cover: typeof hit.cover; time: number } => hit.time !== null)
          .sort((a, b) => a.time - b.time)[0];
    const blockingCover = coverImpact?.cover;
    const firstCoverTime = coverImpact?.time ?? Infinity;
    let deviceSweepStartTimeV275 = 0;
    const strikeDeviceBeforeV275 = (time: number): boolean => {
      if ((!projectile.hostile && projectile.coverGraceSeconds > 0) || projectile.damage <= 0) return false;
      const stopTime = Math.min(1, firstCoverTime, time);
      if (stopTime < deviceSweepStartTimeV275) return false;
      const start = { x: movementStart.x + (movementEnd.x - movementStart.x) * deviceSweepStartTimeV275,
        y: movementStart.y + (movementEnd.y - movementStart.y) * deviceSweepStartTimeV275 };
      const end = { x: movementStart.x + (movementEnd.x - movementStart.x) * stopTime,
        y: movementStart.y + (movementEnd.y - movementStart.y) * stopTime };
      deviceSweepStartTimeV275 = stopTime;
      const hit = hitHuntDeviceV275(state, start, end);
      if (!hit) return false;
      projectile.x = hit.x; projectile.y = hit.y;
      if (projectile.recovery === "pickup") {
        settleRecoverableProjectile(state, projectile);
        next.push(projectile);
      } else if (projectile.recovery === "return") {
        if (projectile.returning && projectile.weaponId === "smart-disc") {
          settleSmartDiscReturnV277(state, projectile);
          next.push(projectile);
        } else if (projectile.returning) restoreProjectileAmmo(state, projectile, "Arme rappelée après contact avec le dispositif.");
        else {
          projectile.returning = true; projectile.outboundSeconds = 0; projectile.coverGraceSeconds = 0.18;
          next.push(projectile);
        }
      }
      return true;
    };
    if (!consumed && projectile.hostile) {
      // V12: a captive is the same physical body as on the outward hunt.
      // Stray hostile fire uses the common sweep and nearest-impact rule;
      // wounded/inactive actors follow the companions' non-target contract.
      const impacts = [
        { kind: "hunter" as const, body: state.player },
        ...(state.insertion?.companions ?? []).filter(member => member.status === 'active' &&
          boardingNativePassengerOnDeckV13(state.boardingReturnV13, "crew", member.id))
          .map(member => ({ kind: "companion" as const, body: member })),
        ...(state.boardingCaptivesV10 ?? [])
          .filter(captive => captive.health > 0 && (captive.status === "restrained" || captive.status === "freed") &&
            boardingNativePassengerOnDeckV13(state.boardingReturnV13, "captive", captive.id))
          .map(captive => ({ kind: "captive" as const, body: captive })),
        ...Object.values(state.player.weaponMechanics?.scoutsV1 ?? {}).filter((scout): scout is HuntScoutStateV1 =>
          !!scout && scout.health > 0 && !["docked", "spent"].includes(scout.phase)).map(scout => {
            const radius = HUNT_SCOUT_PROFILES_V1[scout.kind].radius;
            return { kind: "scout" as const, scout, body: { x: scout.x - radius, y: scout.y - radius, width: radius * 2, height: radius * 2 } };
          }),
      ].map(target => ({ ...target, time: sweptProjectileImpactTime(movementStart, movementEnd, projectile.radius, target.body) }))
        .filter((hit): hit is typeof hit & { time: number } => hit.time !== null && hit.time < firstCoverTime)
        .sort((a, b) => a.time - b.time);
      const impact = impacts[0];
      if (strikeDeviceBeforeV275(impact?.time ?? firstCoverTime)) consumed = true;
      else if (impact) {
        placeAtImpact(impact.time);
        if (impact.kind === "scout") {
          const damaged = damageHuntScoutV1(impact.scout, projectile.damage);
          state.player.weaponMechanics!.scoutsV1![impact.scout.kind] = damaged.state;
          if (damaged.events.some(event => event.type === "damaged")) announce(state,
            HUNT_SCOUT_PROFILES_V1[impact.scout.kind].label + " hors service : retour au clan nécessaire.", 2);
        } else if (impact.kind === "companion") hurtHuntCompanion(impact.body, projectile.damage);
        else if (impact.kind === "captive") hurtBoardingCaptiveV12(impact.body, projectile.damage);
        else hurtPlayer(state, projectile.damage, mission, movementStart.x);
        consumed = true;
      }
    } else if (!consumed &&
      (projectile.hitEnemyIds?.length ?? 0) < (projectile.maxTargetHits ?? 1) &&
      !(projectile.weaponId === "grappling-hook" && projectile.returning)) {
      const targets = [
        ...state.enemies.filter((enemy) => enemy.alive && enemy.active),
        ...(state.boss.active && state.boss.alive ? [state.boss] : []),
      ];
      const targetImpacts = targets
        .filter(enemy => !projectile.hitEnemyIds?.includes(enemy.id))
        .map(enemy => ({ enemy, time: sweptProjectileImpactTime(movementStart, movementEnd, projectile.radius, enemy) }))
        .filter((hit): hit is { enemy: EnemyState; time: number } => hit.time !== null && hit.time < firstCoverTime)
        .sort((a, b) => a.time - b.time);
      for (const { enemy, time } of targetImpacts) {
        if (strikeDeviceBeforeV275(time)) { consumed = true; break; }
        if (enemy.alive) {
          placeAtImpact(time);
          if (projectile.netCaptureV275) {
            applyHuntNetCaptureV275(state, enemy, projectile.netCaptureV275.durationSeconds,
              projectile.netCaptureV275.captureEffectIdV2);
            projectile.hitEnemyIds = [enemy.id]; consumed = true; break;
          }
          if (projectile.weaponId === "plasma-caster") {
            recordPlasmaRestraintViolation(state, mission, enemy);
          }
          const healthBeforeContact = enemy.health;
          damageEnemy(state, mission, enemy, projectile.damage, "weapon");
          if (enemy.alive && enemy.health < healthBeforeContact && projectile.weaponId) {
            const targetPart = enemy.boss && mission.id === "swamp-hydra" ? enemy.hydraHitHead : undefined;
            const burning = targetPart && !enemy.hydraHeads?.[targetPart] ? null : applyWeaponBurnV275(
              enemy.weaponBurnV275, projectile.weaponId, projectile.weaponModelId, "projectile", targetPart);
            if (burning) enemy.weaponBurnV275 = burning;
          }
          if (projectile.weaponId === "grappling-hook" || projectile.weaponModelId === "oni-chain-whip-phg") {
            applyProducedWeaponImpactControl(state, enemy, projectile.weaponId!, projectile.weaponModelId);
          }
          projectile.hitEnemyIds = [
            ...(projectile.hitEnemyIds ?? []),
            enemy.id,
          ];
          if (
            (projectile.weaponId === "plasma-caster" || projectile.weaponId === "energy-rifle") &&
            (projectile.splashRadius ?? 0) > 0
          ) {
            const impact = { x: projectile.x, y: projectile.y };
            const activeCovers = state.world.covers.filter(
              (cover) => !state.brokenPillarIds.has(cover.id),
            );
            for (const nearby of targets) {
              if (nearby.id === enemy.id || !nearby.alive) continue;
              const nearbyCenter = {
                x: nearby.x + nearby.width / 2,
                y: nearby.y + nearby.height / 2,
              };
              if (
                distance(impact, nearbyCenter) <=
                (projectile.splashRadius ?? 0) &&
                !huntStructuralBarrierV94(impact, nearbyCenter, state.world.platforms)
              ) {
                const splashOcclusion = calculateLineOfSightOcclusion(
                  impact,
                  nearbyCenter,
                  activeCovers,
                );
                const splashDamage = resolveHunterSplashDamage(
                  projectile.damage,
                  splashOcclusion,
                );
                if (splashDamage <= projectile.damage * 0.025) continue;
                if (projectile.weaponId === "plasma-caster") recordPlasmaRestraintViolation(state, mission, nearby);
                damageEnemy(
                  state,
                  mission,
                  nearby,
                  splashDamage,
                  "weapon",
                );
              }
            }
          }
          const reachedHitLimit =
            projectile.hitEnemyIds.length >=
            (projectile.maxTargetHits ?? 1);
          if (projectile.recovery === "pickup" && reachedHitLimit) {
            settleRecoverableProjectile(state, projectile);
            next.push(projectile);
            consumed = true;
            break;
          }
          if (projectile.recovery === "return") {
            if (reachedHitLimit) {
              projectile.returning = true;
              projectile.outboundSeconds = 0;
              turnedAfterHit = true;
              break;
            }
            continue;
          }
          if (reachedHitLimit) {
            consumed = true;
            break;
          }
        }
      }
    }
    if (consumed) continue;
    if (!turnedAfterHit && strikeDeviceBeforeV275(firstCoverTime)) continue;
    if (!turnedAfterHit) {
      projectile.x = movementEnd.x;
      projectile.y = movementEnd.y;
    }
    if (blockingCover && !turnedAfterHit) {
      placeAtImpact(coverImpact!.time);
      const breakThreshold = 18 + blockingCover.protection * 34;
      if (
        blockingCover.destructible &&
        projectile.damage >= breakThreshold
      ) {
        state.brokenPillarIds.add(blockingCover.id);
        if (state.screenShakeEnabled) state.screenShake = 7;
      }
      if (projectile.recovery === "pickup") {
        settleRecoverableProjectile(state, projectile);
        next.push(projectile);
        continue;
      }
      if (projectile.recovery === "return") {
        if (projectile.returning) {
          if (projectile.weaponId === "smart-disc") {
            settleSmartDiscReturnV277(state, projectile);
            next.push(projectile);
          } else restoreProjectileAmmo(state, projectile, "Grappin rappelé après trajectoire bloquée.");
          continue;
        }
        projectile.returning = true;
        projectile.outboundSeconds = 0;
        projectile.coverGraceSeconds = 0.18;
        next.push(projectile);
        continue;
      } else {
        consumed = true;
      }
    }

    if (consumed) continue;

    if (catchAfterCollisionV277 && !turnedAfterHit) {
      restoreProjectileAmmo(state, projectile, projectile.weaponId === "grappling-hook"
        ? "Grappin revenu en main." : "Smart Disc revenu au gant.");
      continue;
    }

    const minimumProjectileY = !state.customLevel && mission.id === PILOT_MISSION_ID
      ? OSERIS_VERTICAL_BOUNDS.minY - 100
      : state.customLevel ? (state.world.minY ?? 0) - 100 : -100;
    const maximumProjectileY = !state.customLevel && mission.id === PILOT_MISSION_ID
      ? OSERIS_VERTICAL_BOUNDS.maxY + 100
      : VIEW_HEIGHT + 100;
    const withinWorld =
      projectile.x > -50 &&
      projectile.x < state.world.width + 50 &&
      projectile.y > minimumProjectileY &&
      projectile.y < maximumProjectileY;
    if (projectile.life <= 0 || !withinWorld) {
      if (projectile.recovery === "pickup") {
        settleRecoverableProjectile(state, projectile);
        next.push(projectile);
      } else if (projectile.recovery === "return") {
        if (projectile.returning) {
          if (projectile.weaponId === "smart-disc") {
            settleSmartDiscReturnV277(state, projectile);
            next.push(projectile);
          } else restoreProjectileAmmo(state, projectile, "Grappin rappelé par sécurité.");
        } else {
          projectile.returning = true;
          projectile.outboundSeconds = 0;
          projectile.life = 2.5;
          next.push(projectile);
        }
      }
      continue;
    }
    if (
      !consumed &&
      projectile.life > 0 &&
      withinWorld
    ) {
      next.push(projectile);
    }
  }
  state.projectiles = next;
}

function updateGoreParticles(state: GameState, delta: number): void {
  if (!state.goreParticles.length) return;
  // Use the same intact cover geometry as projectiles. Prefix its identifiers
  // so a nearby platform cannot inherit a stain from a destroyed cover.
  const surfaces = [...state.world.platforms, ...state.world.covers
    .filter(cover => !state.brokenPillarIds.has(cover.id))
    .map(cover => ({ ...cover, id: `cover:${cover.id}`, collision: "solid" }))];
  state.goreParticles = stepHuntBloodV270(state.goreParticles, delta,
    { floorY: state.world.floorY, platforms: surfaces, reducedMotion: state.reducedMotionV270 });
}

function pollGamepad(input: InputHub): "focus-lost" | "gamepad-disconnected" | null {
  const previousDirections = new Set(input.gamepadHeld);
  input.gamepadPressedV112 = new Set();
  input.gamepadAddedPressedV112 = new Set();
  input.gamepadHoundOrderV147 = null;
  input.gamepadRiteActionsV112 ??= [];
  const pressFromGamepad = (action: Action) => {
    if(!input.pressed.has(action))input.gamepadAddedPressedV112!.add(action);
    input.gamepadPressedV112!.add(action);input.pressed.add(action);
  };
  input.gamepadHeld.clear();
  if (typeof document !== "undefined" && (document.hidden || !document.hasFocus())) {
    input.houndStickHeldV147 = null;
    input.previousGamepadButtons = [];
    input.gamepadNeedsNeutral = true;
    return "focus-lost";
  }
  let pads: (Gamepad | null)[] = [];
  try {
    if (typeof navigator !== "undefined" && navigator.getGamepads) {
      pads = Array.from(navigator.getGamepads());
    }
  } catch {
    // A browser policy can deny the API; keyboard and touch must remain usable.
  }
  const previousIndex = input.activeGamepadIndex;
  const existing = previousIndex === null ? null : pads.find(pad => pad?.connected && pad.index === previousIndex);
  const gamepad = existing ?? pads.find(pad => pad?.connected) ?? null;
  const disconnected = previousIndex !== null && !existing;
  if (!gamepad) {
    input.activeGamepadIndex = null;
    input.houndStickHeldV147 = null;
    input.previousGamepadButtons = [];
    input.gamepadNeedsNeutral = true;
    return disconnected ? "gamepad-disconnected" : null;
  }
  if (gamepad.index !== previousIndex) {
    input.activeGamepadIndex = gamepad.index;
    input.previousGamepadButtons = [];
    input.gamepadNeedsNeutral = true;
  }

  const left = gamepad.axes[0] < -0.25 || Boolean(gamepad.buttons[14]?.pressed);
  const right = gamepad.axes[0] > 0.25 || Boolean(gamepad.buttons[15]?.pressed);
  const up = gamepad.axes[1] < -0.3 || Boolean(gamepad.buttons[12]?.pressed);
  const down = gamepad.axes[1] > 0.3 || Boolean(gamepad.buttons[13]?.pressed);
  const buttons = input.accessibility?.gamepadButtons ?? DEFAULT_HUNT_GAMEPAD_V112;
  const aiming = (gamepad.buttons[buttons.aim]?.value ?? 0) > 0.25;
  const current = gamepad.buttons.map(button => button.pressed);
  const houndStick = houndStickOrderV147(gamepad.axes[2], gamepad.axes[3]);
  // A held control on reconnect, focus or retry cannot become a fresh action.
  if (input.gamepadNeedsNeutral) {
    input.previousGamepadButtons = current;
    input.houndStickHeldV147 = null;
    if (!left && !right && !up && !down && !aiming && !houndStick && !current.some(Boolean)) {
      input.gamepadNeedsNeutral = false;
    }
    return disconnected ? "gamepad-disconnected" : null;
  }
  const setDirection = (action: Action, held: boolean) => {
    if (!held) return;
    input.gamepadHeld.add(action);
    if ((action === "left" || action === "right" || action === "up") && !previousDirections.has(action)) {
      pressFromGamepad(action);
    }
  };
  setDirection("left", left);
  setDirection("right", right);
  setDirection("up", up);
  setDirection("down", down);
  if (houndStick && houndStick !== input.houndStickHeldV147) input.gamepadHoundOrderV147 = houndStick;
  input.houndStickHeldV147 = houndStick;
  if (aiming) input.gamepadHeld.add("aim");
  if (current[buttons.jump]) input.gamepadHeld.add("jump");

  if (input.gamepadDialogActions.length < 4) {
    // D-pad / stick left-right also step focus: the pause actions sit in one row.
    if ((up && !previousDirections.has("up")) || (left && !previousDirections.has("left"))) input.gamepadDialogActions.push("previous");
    if ((down && !previousDirections.has("down")) || (right && !previousDirections.has("right"))) input.gamepadDialogActions.push("next");
    if (current[0] && !input.previousGamepadButtons[0]) input.gamepadDialogActions.push("activate");
  }
  const actionButtons: ReadonlyArray<readonly [number, Action]> = [
    [buttons.jump, "jump"], [buttons.melee, "melee"], [buttons.weapon, "weapon"], [buttons.scan, "scan"],
    [buttons.cloak, "cloak"], [buttons.heal, "heal"], [buttons.interact, "interact"], [buttons.weaponNext, "weaponNext"],
    [buttons.gearOne, "gearOne"], [buttons.gearTwo, "gearTwo"], [buttons.pause, "pause"],
  ];
  for (const [index, action] of actionButtons) {
    if (current[index] && !input.previousGamepadButtons[index]) pressFromGamepad(action);
  }
  if(input.gamepadRiteActionsV112.length < 4) {
    if(up&&!previousDirections.has("up"))input.gamepadRiteActionsV112.push("previous");
    if(down&&!previousDirections.has("down"))input.gamepadRiteActionsV112.push("next");
    if(current[buttons.jump]&&!input.previousGamepadButtons[buttons.jump])input.gamepadRiteActionsV112.push("activate");
    if(current[buttons.interact]&&!input.previousGamepadButtons[buttons.interact])input.gamepadRiteActionsV112.push("close");
  }
  input.previousGamepadButtons = current;
  return disconnected ? "gamepad-disconnected" : null;
}

function navigateHuntDialogWithGamepad(
  dialog: HTMLElement | null,
  actions: readonly HuntDialogGamepadAction[],
): void {
  if (!dialog || actions.length === 0) return;
  const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
  if (buttons.length === 0) return;
  let index = Math.max(0, buttons.indexOf(dialog.ownerDocument.activeElement as HTMLButtonElement));
  for (const action of actions) {
    if (action === "activate") {
      buttons[index].click();
      return; // The click may replace or close this dialog.
    }
    index = (index + (action === "next" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[index].focus();
  }
}

/** Keep raw pad state for edge detection; the simulation receives a view with
 * only pad controls removed. Keyboard/touch edges already present survive. */
function routeCorpseRiteGamepadV112(state:GameState,input:InputHub):InputHub {
  const queue=input.gamepadRiteActionsV112??(input.gamepadRiteActionsV112=[]);
  const previousId=input.gamepadRiteMenuIdV112??null;
  const available=!state.paused&&(state.phase==="tracking"||state.phase==="target")&&!state.trophyExtracting&&state.player.health>0;
  const context=available?riteContextV77(state):null;
  const menu=context?huntRiteMenuSnapshotV77(state.huntRites,context.actor,state.riteMenuCorpseId,true,riteRuntimeOptionsV112(state)):null;
  const masked=()=>{
    input.gamepadHoundOrderV147 = null;
    for(const action of input.gamepadAddedPressedV112??[])if(action!=="pause")input.pressed.delete(action);
    return {...input,gamepadHeld:new Set<Action>(),holdTogglesV112:input.holdTogglesV112?
      {...input.holdTogglesV112,upLatched:input.gamepadGripToggleV112?false:input.holdTogglesV112.upLatched,
        aimLatched:input.gamepadAimToggleV112?false:input.holdTogglesV112.aimLatched}:undefined};
  };
  const close=()=>{
    state.riteMenuCorpseId=null;state.huntRites={...state.huntRites,operation:null};state.riteOperationDamageStart=null;
    input.gamepadRiteMenuIdV112=null;input.gamepadRiteNeedsRenderV112=true;input.gamepadRiteFocusPendingV112=true;
    input.gamepadNeedsNeutral=true;queue.length=0;input.gamepadDialogActions.length=0;
    if(input.holdTogglesV112){
      if(input.gamepadGripToggleV112)input.holdTogglesV112.upLatched=false;
      if(input.gamepadAimToggleV112)input.holdTogglesV112.aimLatched=false;
    }
    input.gamepadGripToggleV112=false;input.gamepadAimToggleV112=false;
  };
  if(menu?.open) {
    if(previousId!==menu.corpseId){input.gamepadRiteNeedsRenderV112=true;input.gamepadRiteFocusPendingV112=true;}
    input.gamepadRiteMenuIdV112=menu.corpseId;
    if(queue.includes("close"))close();
    return masked();
  }
  if(previousId!==null){close();return masked();}
  queue.length=0;
  if(menu&&input.gamepadHeld.has("down")&&input.gamepadPressedV112?.has("interact")){
    state.riteMenuCorpseId=menu.corpseId;input.gamepadRiteMenuIdV112=menu.corpseId;
    input.gamepadRiteNeedsRenderV112=true;input.gamepadRiteFocusPendingV112=true;
    input.gamepadDialogActions.length=0;
    return masked();
  }
  return input;
}
/** The frame routes pad navigation to the actual mounted corpse menu. Rendering
 * is requested first; queued edges wait for React to mount the matching body. */
function flushCorpseRiteGamepadV112(state:GameState,input:InputHub,root:HTMLElement|null,
  onUiChange:()=>void,onReturnToCanvas:()=>void):void {
  const queue=input.gamepadRiteActionsV112??[];
  if(state.paused||state.phase==="dead"||state.phase==="finished"){queue.length=0;return;}
  if(input.gamepadRiteNeedsRenderV112){input.gamepadRiteNeedsRenderV112=false;onUiChange();}
  if(!state.riteMenuCorpseId){
    queue.length=0;if(input.gamepadRiteFocusPendingV112){input.gamepadRiteFocusPendingV112=false;onReturnToCanvas();}return;
  }
  const menu=root?.querySelector<HTMLElement>('[data-hunt-rites-v77][data-rite-open-v112="true"]');
  if(!menu||menu.dataset.corpseId!==state.riteMenuCorpseId)return;
  if(input.gamepadRiteFocusPendingV112||(queue.length>0&&!menu.contains(menu.ownerDocument.activeElement))){
    const first=menu.querySelector<HTMLButtonElement>('[data-rite-action-v112]:not(:disabled)')??
      menu.querySelector<HTMLButtonElement>('button:not(:disabled)');
    first?.focus();input.gamepadRiteFocusPendingV112=false;
  }
  navigateHuntDialogWithGamepad(menu,queue.splice(0).filter((action):action is HuntDialogGamepadAction=>action!=="close"));
  for(const button of menu.querySelectorAll("[data-gamepad-focus-v112]"))button.removeAttribute("data-gamepad-focus-v112");
  const focused=menu.ownerDocument.activeElement;
  if(focused?.nodeName==="BUTTON"&&menu.contains(focused))focused.setAttribute("data-gamepad-focus-v112","true");
}

// ---------------------------------------------------------------------------
// V147: hunting hound in the field
// ---------------------------------------------------------------------------

interface HoundUiV147 {
  name: string;
  bond: number;
  aptitude?: HoundAptitudeV147;
  order: HoundOrderIdV147;
  orderDone: boolean;
  ordersCompleted: number;
  healthShare: number;
  wounded: boolean;
  dead: boolean;
  leashAttached: boolean;
  leashTension: number;
  leashObstructed: boolean;
  leashDistance: number;
  leashCanAttach: boolean;
  leashLength: number;
  tracking?: HoundTrackingUiV4;
}

function attachHoundV147(state: GameState, hound: HoundV147): void {
  // Field coordinates are at ground level (feet), like the hunter's and the prey's.
  const at = { x: state.player.x + state.player.width / 2 - 40, y: state.world.floorY };
  state.houndFieldV147 = createHoundFieldV147(hound, at);
  state.houndV147 = { name: hound.name, bond: hound.bond, appearance: hound.appearance, catalogueId: hound.catalogueId };
  state.houndMarkV147 = null;
  state.houndTrackingV4 = undefined;
  state.houndMotionV4 = undefined;
}

/** Checkpoint field of the same hound; otherwise the live one (old checkpoints). */
function restoredHoundFieldV147(
  state: GameState, checkpoint: MissionCheckpointPayload, mode: "retry" | "resume",
): HoundFieldV147 | undefined {
  if (!state.houndFieldV147) return undefined;
  if (!checkpoint.houndFieldV147) return state.houndFieldV147;
  const field = restoreHoundFieldV147(checkpoint.houndFieldV147);
  const original = state.houndFieldV147;
  if (!field || field.houndId !== original.houndId || (field.aptitude && field.aptitude !== original.aptitude)) return original;
  if (!field.aptitude && original.aptitude) field.aptitude = original.aptitude;
  // A cold resume restores the recorded commands and health. Restarting an
  // earlier checkpoint in the same hunt cannot undo a real wound or death.
  return mode === "retry" ? retainHoundInjuryV147(field, original) : field;
}

/** Validate evidence before the resume gate authorises a live scene. A typed
 * archive can still name an invented point, another hound or a cleaned trace. */
function houndTrackingCheckpointMatchesV4(state: GameState, checkpoint: MissionCheckpointPayload): boolean {
  if (checkpoint.houndTrackingV4 === undefined) return true;
  const field = restoredHoundFieldV147(state, checkpoint, "resume");
  if (!field) return false;
  return !!restoreHuntHoundTrackingV4(checkpoint.houndTrackingV4, {
    ...state, elapsed: checkpoint.elapsed, phase: checkpoint.phase, paused: true,
    player: checkpoint.player, tracks: checkpoint.tracks, enemies: checkpoint.enemies, boss: checkpoint.boss,
    insertion: checkpoint.insertion ?? state.insertion,
    huntRites: checkpoint.huntRites ?? state.huntRites, fieldGadgetsV1: checkpoint.fieldGadgetsV1,
    world: applyExplorationWorld(worldBlueprintFor(state.world.missionId), normalizeExplorationProgress(checkpoint.exploration)),
    brokenPillarIds: new Set(checkpoint.brokenPillarIds),
  }, field);
}

/** Height above the floor a hound can still reach with a bite or a push (proposé). */
const HOUND_REACH_ABOVE_FLOOR_V147 = 60;
/** Ground body beneath the existing 54 px silhouette; this controller cannot climb. */
const HOUND_GROUND_BODY_V147 = { width: 60, height: 54 };

function houndSightV147(state: GameState, target: { x: number; y: number },
  from = state.houndFieldV147 && { x: state.houndFieldV147.x, y: state.houndFieldV147.y - 27 }): boolean {
  return !!from && distance(from, target) <= HOUND_TARGET_RANGE_V147 &&
    huntInsertionLineOfSight(from, target, state.world,
      state.world.covers.filter(cover => !state.brokenPillarIds.has(cover.id)));
}

function resolveHoundMotionV147(state: GameState, from: { x: number; y: number },
  desired: { x: number; y: number }): { x: number; y: number } {
  const { width, height } = HOUND_GROUND_BODY_V147;
  const body = { x: from.x - width / 2, y: from.y - height, width, height,
    velocityX: desired.x - from.x, velocityY: 0 };
  const motion = resolvePlatformMotion(body,
    { x: clamp(desired.x, width / 2, state.world.width - width / 2) - width / 2,
      y: state.world.floorY - height }, state.world.platforms, state.world.floorY);
  return { x: motion.x + width / 2, y: motion.y + height };
}

/**
 * Prey the hound may work on. The hound stays on the ground: every position
 * is projected onto the floor, and only observed prey standing near the floor
 * can be driven or bitten. Tracking uses observed footprints through V4 and
 * never calls this combat target adapter. The mission target remains reserved
 * for the hunter by this campaign's support rules.
 */
function houndPreyV147(state: GameState, attackTargetId: string | null = null): FieldPreyV147[] {
  const floor = state.world.floorY;
  return state.enemies.flatMap((enemy): FieldPreyV147[] => {
    if (!enemy.active || !enemy.alive && enemy.id !== attackTargetId || enemy.boss) return [];
    const center = { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 };
    if (!houndSightV147(state, center) ||
        Math.abs(floor - (enemy.y + enemy.height)) > HOUND_REACH_ABOVE_FLOOR_V147) return [];
    return [{ id: enemy.id, x: center.x, y: floor, alive: enemy.alive, trailAge: 0 }];
  });
}

const houndOrderDefinitionV147 = (order: HoundOrderIdV147, aptitude?: HoundAptitudeV147) =>
  houndOrdersV147(aptitude).find(entry => entry.id === order);

function houndPresentationV4(state: GameState) {
  return huntHoundPoseV4({ motion: state.houndMotionV4, dead: state.houndFieldV147?.dead,
    biteCooldown: state.houndFieldV147?.biteCooldown, trackingPhase: state.houndTrackingV4?.phase });
}

function nativeHoundCollarOffsetV4(state: GameState, facing: -1 | 1): Vec2 {
  return huntHoundCollarMetadataOffsetV4(state.houndV147?.catalogueId, {
    phase: houndPresentationV4(state), facing, gaitDistance: state.houndMotionV4?.distance,
  }) ?? houndCollarOffsetV1(state.houndV147?.catalogueId, facing);
}

/** Only closed solids obstruct the chain; one-way platforms remain traversable. */
function nativeHoundLeashEnvironmentV1(state: GameState, appearance?: HunterAppearance): HoundLeashEnvironmentV1 & { collarOffset: { x: number; y: number } } {
  const houndX = state.houndFieldV147?.x ?? state.player.x;
  const facing = state.houndFacingV147 ?? (state.player.x + state.player.width / 2 >= houndX ? 1 : -1);
  return {
    hand: solvePlayerRigFrame(state, state.player, undefined, undefined, appearance).anchors.handGrip,
    collarOffset: nativeHoundCollarOffsetV4(state, facing),
    obstacles: [
      ...state.world.platforms.filter(platform => platform.collision === "solid"),
      ...state.world.covers.filter(cover => cover.protection >= 0.5 && !state.brokenPillarIds.has(cover.id)),
      { x: 0, y: state.world.floorY, width: state.world.width, height: 2000 },
    ],
  };
}

/** Final rig reconciliation only: no hound movement, combat, or physics time is advanced. */
function finalizeHoundLeashNativeV1(state: GameState, field: HoundFieldV147, appearance?: HunterAppearance): HoundFieldV147 {
  if (field.leashV1?.attached) {
    const tether = field.leashV1;
    const surfaces = [
      ...state.world.platforms,
      ...state.world.covers.filter(cover => cover.protection >= 0.5 && !state.brokenPillarIds.has(cover.id))
        .map(cover => ({ ...cover, collision: "solid" as const })),
    ];
    let corrected = false;
    // Stopping a pull changes the rig from run/jump to idle/fall. Reproject that
    // real pose as well: otherwise its new hand can silently add chain length.
    // Four bounded passes allow the body, velocity and rig pose to agree.
    for (let pass = 0; pass < 4; pass++) {
      const actual = nativeHoundLeashEnvironmentV1(state, appearance);
      // A turned body moves its neck socket even when the hunter hand is still.
      const collar = { x: field.x + actual.collarOffset.x, y: field.y + actual.collarOffset.y };
      const allowed = constrainHoundLeashHandV1({ ...tether, collar }, actual.hand, actual.obstacles, state.player.grounded ? "horizontal" : "both");
      const correction = { x: allowed.position.x - actual.hand.x, y: allowed.position.y - actual.hand.y };
      if (Math.hypot(correction.x, correction.y) <= 0.00001) break;
      corrected = true;
      const motion = resolvePlatformMotion(state.player, {
        x: clamp(state.player.x + correction.x, 0, state.world.width - state.player.width),
        y: state.player.y + correction.y,
      }, surfaces, state.world.floorY);
      state.player.x = motion.x; state.player.y = motion.y;
      if (Math.abs(correction.x) > 0.00001) state.player.velocityX = 0;
      if (Math.abs(correction.y) > 0.00001) state.player.velocityY = 0;
      state.player.grounded = motion.grounded;
    }
    const actual = nativeHoundLeashEnvironmentV1(state, appearance);
    const collar = { x: field.x + actual.collarOffset.x, y: field.y + actual.collarOffset.y };
    if (corrected || Math.hypot(actual.hand.x - tether.hand.x, actual.hand.y - tether.hand.y) > 0.00001 ||
      Math.hypot(collar.x - tether.collar.x, collar.y - tether.collar.y) > 0.00001) {
      // A render reanchor is accepted only at the real hand and only within the
      // available chain length. It does not consume another simulation tick.
      const anchored = reanchorHoundLeashV1(tether, actual.hand, collar, actual.obstacles);
      if (anchored) field.leashV1 = anchored;
      else {
        // If a moving solid or changed rig pose makes the constraint impossible,
        // release the handle visibly; never teleport an actor through a wall.
        const released = issueHoundLeashV1(field, false, actual);
        if (released.ok) field = released.field;
        announce(state, "Poignée libérée : le point d’accroche est bloqué.", 2);
      }
    }
    state.houndLeashHandV1 = actual.hand;
  }
  if (!field.leashV1?.attached) state.houndLeashHandV1 = nativeHoundLeashEnvironmentV1(state, appearance).hand;
  return field;
}

function updateHoundV147(
  state: GameState, mission: MissionDefinition, input: InputHub, delta: number,
  /** Order chosen directly in the HUD or with the right stick. */
  directOrder: HoundOrderIdV147 | null = null,
  directLeash: boolean | null = null,
  appearance?: HunterAppearance,
  directLeashLength: number | null = null,
): void {
  let field = state.houndFieldV147;
  const hound = state.houndV147;
  if (!field || !hound || state.paused || state.player.health <= 0 || state.phase === "dead" || state.phase === "finished") {
    input.pressed.delete("houndOrder"); return;
  }
  const leash = nativeHoundLeashEnvironmentV1(state, appearance);
  state.houndLeashHandV1 = leash.hand;
  if (directLeash !== null) {
    const issued = issueHoundLeashV1(field, directLeash, leash);
    if (issued.ok) {
      field = issued.field;
      announce(state, directLeash ? `${hound.name} est en laisse.` : `${hound.name} est libre.`, 1.6);
    } else announce(state, issued.reason === "too-far" ? "Rapproche-toi du collier pour fixer la chaîne."
      : issued.reason === "dead" ? `${hound.name} est mort.`
      : issued.reason === "blocked" ? "Le point d’accroche est bloqué. Rapproche-toi sans obstacle."
      : "Cette longueur de laisse n’est pas disponible.", 2);
  }
  if (directLeashLength !== null && !field.dead) {
    const adjusted = field.leashV1 && resizeHoundLeashV1(field.leashV1, directLeashLength, {
      hand: leash.hand,
      collar: { x: field.x + leash.collarOffset.x, y: field.y + leash.collarOffset.y },
      obstacles: leash.obstacles,
    });
    if (adjusted?.ok) {
      field = { ...field, leashV1: adjusted.state };
      const label = directLeashLength === HOUND_LEASH_V1.minLength ? "courte"
        : directLeashLength === HOUND_LEASH_V1.maxLength ? "longue" : "standard";
      announce(state, `Chaîne ${label} réglée.`, 1.6);
    } else announce(state, !adjusted || adjusted.reason === "not-attached" ? "Attache la laisse avant de régler sa longueur."
      : adjusted.reason === "too-short" ? "Rappelle le chien ou rapproche-toi : cette longueur ne suffit pas au trajet de la chaîne."
      : adjusted.reason === "blocked" ? "Le trajet de la chaîne est bloqué. Le réglage est conservé."
      : "Cette longueur de laisse n’est pas disponible.", 2.4);
  }
  const player = { x: state.player.x + state.player.width / 2, y: state.world.floorY };
  const cycled = consume(input, "houndOrder");
  let restartTracking = false;
  if (cycled || directOrder) {
    let next = directOrder ?? nextHoundOrderV147(field.order, hound.bond, true, field.aptitude);
    // Only attack selection reads combat positions. Pister, including through
    // the cycle, relies exclusively on the native evidence adapter below.
    const target = houndOrderModeV147(next, field.aptitude) === "attack" ? pickHoundTargetV147(
      { x: player.x, y: player.y, facing: state.player.facing }, houndPreyV147(state)
        .filter(prey => {
          const enemy = state.enemies.find(entry => entry.id === prey.id)!;
          return houndSightV147(state, { x: enemy.x + enemy.width / 2, y: enemy.y + enemy.height / 2 },
            { x: player.x, y: state.player.y + state.player.height / 2 });
        })) : null;
    if (!directOrder && houndOrderModeV147(next, field.aptitude) === "attack" && !target)
      next = nextHoundOrderV147(field.order, hound.bond, false, field.aptitude);
    const definition = houndOrderDefinitionV147(next, field.aptitude);
    const needsPrey = houndOrderModeV147(next, field.aptitude) === "attack";
    const issued = issueHoundOrderV147(field, next, hound.bond, needsPrey ? target?.id ?? null : null);
    if (issued.ok) {
      field = issued.field;
      restartTracking = houndOrderModeV147(field.order, field.aptitude) === "track";
      if (restartTracking) state.houndMarkV147 = null;
      announce(state, `${hound.name} : ${definition?.label ?? next}.`, 1.6);
    } else {
      announce(state, issued.reason === "dead" ? `${hound.name} est mort.`
        : issued.reason === "wounded" ? `${hound.name} est blessé : il ne répond qu’au rappel.`
        : issued.reason === "locked"
          ? `${definition?.label ?? next} : lien ${definition?.bond ?? "?"} requis (${hound.bond}).`
        : issued.reason === "no-target" ? `${hound.name} : aucune proie au sol à portée.`
        : `${hound.name} ne peut pas exécuter cet ordre.`, 1.8);
    }
  }
  const wasWounded = field.wounded, wasDead = field.dead, fromX = field.x;
  const mode = houndOrderModeV147(field.order, field.aptitude);
  const prey = mode === "track" ? [] : houndPreyV147(state, mode === "attack" ? field.targetId : null);
  const step = stepHuntHoundTrackingV4(state, field, { dt: delta, player, prey, leash, restart: restartTracking,
    resolveMotion: (from, desired) => resolveHoundMotionV147(state, from, desired) });
  field = step.field;
  state.houndTrackingV4 = step.state;
  if (mode === "track") state.houndMarkV147 = null;
  for (const event of step.events) {
    const enemy = "preyId" in event ? state.enemies.find(entry => entry.id === event.preyId) : undefined;
    if (event.type === "push" && enemy && enemy.alive) {
      const motion = resolvePlatformMotion({ ...enemy, velocityY: 0 },
        { x: clamp(enemy.x + event.dx, 0, state.world.width - enemy.width), y: enemy.y },
        state.world.platforms, state.world.floorY);
      enemy.x = motion.x;
    } else if (event.type === "bite" && enemy && enemy.alive && enemy.active) {
      damageEnemy(state, mission, enemy, event.damage, "hound");
      // The prey fights back while it stands (provisional value, proposé).
      if (enemy.alive) field = damageHoundFieldV147(field, Math.max(1, enemy.damage * 0.35));
    } else if (event.type === "marked" && enemy) {
      state.houndMarkV147 = {
        houndId: field.houndId, preyId: enemy.id,
        until: state.elapsed + (event.visibleSeconds ?? HOUND_MARK_SECONDS_V147),
      };
      announce(state, `${hound.name} marque une proie.`, 1.6);
    } else if (event.type === "trail-found") {
      announce(state, `${hound.name} a retrouvé une trace. La proie reste hors de vue.`, 2.4);
    } else if (event.type === "driven") {
      announce(state, `${hound.name} a rabattu la proie vers toi.`, 1.6);
    } else if (event.type === "returned") {
      announce(state, `${hound.name} est au pied.`, 1.6);
    } else if (event.type === "attack-done") {
      announce(state, "Proie neutralisée.", 1.6);
    } else if (event.type === "target-lost") {
      announce(state, `${hound.name} a perdu la proie.`, 1.6);
    }
  }
  if (field.dead && !wasDead) announce(state, `${hound.name} est mort. Il ne reviendra pas.`, 4);
  else if (field.wounded && !wasWounded) announce(state, `${hound.name} est blessé et revient au pied.`, 3);
  if (Math.abs(field.x - fromX) > 0.5) state.houndFacingV147 = field.x > fromX ? 1 : -1;
  const previousMotion = state.houndMotionV4;
  state.houndMotionV4 = stepHuntHoundMotionV4(previousMotion, {
    houndId: field.houndId, x: field.x, y: field.y, deltaSeconds: delta, dead: field.dead,
  });
  state.houndFieldV147 = field;
  // Pose-dependent neck socket must be constrained after motion and damage.
  field = finalizeHoundLeashNativeV1(state, field, appearance);
  state.houndMovingV1 = !!state.houndMotionV4?.moving;
  for (const event of step.trackingEvents) {
    if (event.type === "evidence-reached") announce(state, `${hound.name} a retrouvé une empreinte.`, 1.6, "routine");
    else if (event.type === "trail-lost") announce(state, `${hound.name} a perdu la piste. Cherche de nouvelles traces.`, 2.4, "routine");
    else if (event.type === "trail-blocked") announce(state, event.reason === "leash"
      ? `${hound.name} est retenu par la laisse.` : `${hound.name} ne peut pas traverser cet obstacle.`, 2, "routine");
  }
  if (state.houndMarkV147) {
    const marked = state.enemies.find(enemy => enemy.id === state.houndMarkV147?.preyId && enemy.active && enemy.alive);
    if (field.dead || state.houndMarkV147.until <= state.elapsed || !marked ||
        !houndSightV147(state, { x: marked.x + marked.width / 2, y: marked.y + marked.height / 2 },
          { x: field.x, y: field.y - 27 })) state.houndMarkV147 = null;
  }
  state.houndFieldV147 = field;
}

function houndUiV147(state: GameState): HoundUiV147 | null {
  const field = state.houndFieldV147, hound = state.houndV147;
  if (!field || !hound) return null;
  const environment = nativeHoundLeashEnvironmentV1(state);
  const hand = state.houndLeashHandV1 ?? environment.hand;
  const collar = { x: field.x + environment.collarOffset.x, y: field.y + environment.collarOffset.y };
  const leashDistance = Math.hypot(hand.x - collar.x, hand.y - collar.y);
  return { name: hound.name, bond: hound.bond, aptitude: field.aptitude, order: field.order, orderDone: field.orderDone,
    ordersCompleted: field.ordersCompleted, healthShare: field.health / field.maxHealth,
    wounded: field.wounded, dead: field.dead,
    tracking: houndTrackingUiV4(state.houndTrackingV4),
    leashAttached: !!field.leashV1?.attached, leashTension: field.leashV1?.tension ?? 0,
    leashObstructed: !!field.leashV1?.obstructed, leashDistance,
    leashLength: field.leashV1?.length ?? HOUND_LEASH_V1.length,
    leashCanAttach: !field.dead && leashDistance <= HOUND_LEASH_V1.attachDistance &&
      isHoundLeashSegmentClearV1(hand, collar, environment.obstacles),
  };
}

function drawHoundV147(
  context: CanvasRenderingContext2D, state: GameState,
  portrait?: HTMLImageElement | null, entry?: HoundCatalogueEntryV147,
  supportArt: HuntSupportAssetBankV1 = {},
): void {
  const field = state.houndFieldV147;
  if (!field) return;
  const evidence = state.houndTrackingV4?.target;
  if (!field.dead && evidence) {
    context.save(); context.strokeStyle = "#d2bd86"; context.lineWidth = 2;
    context.setLineDash([3, 3]); context.beginPath();
    context.ellipse(evidence.x, evidence.y - 3, 13, 5, 0, 0, Math.PI * 2); context.stroke();
    context.restore();
  }
  const mark = state.houndMarkV147;
  if (mark) {
    const prey = state.enemies.find(entry => entry.id === mark.preyId && entry.alive);
    if (prey && houndSightV147(state, { x: prey.x + prey.width / 2, y: prey.y + prey.height / 2 })) {
      const x = prey.x + prey.width / 2, y = prey.y - 18;
      context.save();
      context.strokeStyle = "#ffb347"; context.lineWidth = 2;
      context.beginPath(); context.moveTo(x - 8, y - 10); context.lineTo(x, y); context.lineTo(x + 8, y - 10); context.stroke();
      context.restore();
    }
  }
  if ((field.x < state.cameraX - 120 || field.x > state.cameraX + VIEW_WIDTH + 120) && !field.leashV1?.attached) return;
  const facing = state.houndFacingV147 ?? (state.player.x + state.player.width / 2 >= field.x ? 1 : -1);
  const groundY = field.y;
  const nativeBody = drawHuntHoundV1(context, supportArt, state.houndV147?.catalogueId, {
    x: field.x, y: groundY, facing, clockSeconds: state.elapsed, appearance: state.houndV147?.appearance,
    phase: houndPresentationV4(state), gaitDistance: state.houndMotionV4?.distance,
  });
  if (!nativeBody && !huntHoundIdentityV1(state.houndV147?.catalogueId)) {
  context.save();
  context.translate(field.x, groundY);
  if (field.dead) { context.rotate(facing * Math.PI / 2.4); context.globalAlpha = 0.7; }
  context.scale(entry?.facing === "left" ? -facing : facing, 1);
  if (portrait?.naturalWidth && portrait.naturalHeight) {
    const [left, top, right, bottom] = entry?.alphaBounds ?? [0, 0, portrait.naturalWidth, portrait.naturalHeight];
    const sourceWidth = right - left;
    const sourceHeight = bottom - top;
    const height = 54;
    const width = height * sourceWidth / sourceHeight;
    const appearance = state.houndV147?.appearance;
    const painted = appearance && renderAnimalAppearance(portrait, appearance, entry);
    if (painted) context.drawImage(painted, -width / 2, -height, width, height);
    else context.drawImage(portrait, left, top, sourceWidth, sourceHeight, -width / 2, -height, width, height);
  } else {
    context.fillStyle = "#2a1d17";
    context.strokeStyle = "#0d0907";
    context.lineWidth = 2;
    // Body, neck and head.
    context.beginPath();
    context.ellipse(0, -26, 30, 12, 0, 0, Math.PI * 2);
    context.moveTo(22, -30); context.lineTo(38, -46); context.lineTo(54, -40); context.lineTo(48, -30); context.lineTo(28, -22);
    context.fill(); context.stroke();
    // Legs (four, alternating with movement).
    const stride = field.dead || !state.houndMovingV1 ? 0 : Math.sin((state.houndMotionV4?.distance ?? 0) / 36 * Math.PI) * 5;
    context.lineWidth = 4;
    for (const [x, phase] of [[-20, 1], [-12, -1], [14, -1], [22, 1]] as const) {
      context.beginPath(); context.moveTo(x, -18); context.lineTo(x + stride * phase, 0); context.stroke();
    }
    // Dorsal quills (hounds of Predators, 2010).
    context.fillStyle = "#4b2f22";
    for (let i = 0; i < 5; i++) {
      const qx = -18 + i * 9;
      context.beginPath(); context.moveTo(qx, -36); context.lineTo(qx + 4, -50 - (i % 2) * 5); context.lineTo(qx + 8, -36); context.fill();
    }
  }
  context.restore();
  }
  drawHoundLeashV1(context, supportArt, field, facing, nativeHoundCollarOffsetV4(state, facing),
    huntHoundCollarRotationV4(state.houndV147?.catalogueId, {
      phase: houndPresentationV4(state), facing, gaitDistance: state.houndMotionV4?.distance,
    }) ?? -0.95 * facing);
  if (!field.dead) {
    context.save();
    context.fillStyle = "#07100fd9"; context.fillRect(field.x - 26, groundY - 62, 52, 4);
    context.fillStyle = field.wounded ? "#ff7e6a" : "#c9a24a";
    context.fillRect(field.x - 26, groundY - 62, 52 * field.health / field.maxHealth, 4);
    context.restore();
  }
}

/**
 * Hosted-level V1.2 terrain primitives, right after the player update. Applies the pure
 * `stepHuntTerrainV1` frame: scales this step's own walk (sand, mud, tide, dune), weakens a jump
 * that started this step, adds wind and canopy carry (never into a solid platform), lifts in steam,
 * caps falls in deep water and the head under a low ceiling, pushes the hunter back out of closed
 * doors, gates and glass (to the side it came from), and accumulates floor damage like hazards do.
 * Hostiles are held at the same barriers (and tall ones under low ceilings) in the step after their own update.
 */
function stepHuntCustomTerrainV1(state: GameState, mission: MissionDefinition, delta: number, xBefore: number, groundedBefore: boolean): void {
  const primitives = state.customLevel?.terrain?.primitives;
  if (!primitives) return;
  const player = state.player;
  const runtime = state.customTerrainV1 ??= { state: createHuntTerrainStateV1(), footDepth: 0 };
  const frame = stepHuntTerrainV1(runtime.state, primitives, {
    body: { x: player.x, y: player.y, width: player.width, height: player.height, grounded: player.grounded, velocityX: player.velocityX, velocityY: player.velocityY },
    floorY: state.world.floorY, elapsed: state.elapsed, deltaSeconds: delta });
  runtime.state = frame.state;
  runtime.footDepth = frame.footDepth;
  if (!player.climbing) {
    if (frame.movementMultiplier < 1) player.x = xBefore + (player.x - xBefore) * frame.movementMultiplier;
    if (groundedBefore && !player.grounded && player.velocityY < 0 && frame.jumpMultiplier < 1) player.velocityY *= frame.jumpMultiplier;
    const shove = frame.pushX * delta + frame.carryX;
    if (shove !== 0 && !state.world.platforms.some(platform => platform.collision === "solid" &&
      player.x + shove < platform.x + platform.width && player.x + shove + player.width > platform.x &&
      player.y < platform.y + platform.height && player.y + player.height > platform.y + 1)) player.x += shove;
    if (frame.liftSpeed !== null) { player.velocityY = Math.min(player.velocityY, -frame.liftSpeed); player.grounded = false; }
    if (frame.fallCap !== null) player.velocityY = Math.min(player.velocityY, frame.fallCap);
  }
  if (frame.cabinSupported && !player.climbing) {
    // The cabin has a real moving deck, not a rising wind column.
    // Carry the hunter vertically in the fixed physics step and keep footing
    // through the upper/lower dwell, until a jump or horizontal exit.
    player.y += frame.carryY;
    player.velocityY = 0;
    player.grounded = true;
  }
  if (frame.ceilingY !== null && player.y < frame.ceilingY && player.y + player.height > frame.ceilingY + 8) {
    player.y = frame.ceilingY;
    player.velocityY = Math.max(0, player.velocityY);
  }
  for (const barrier of frame.barriers) {
    if (player.x < barrier.x + barrier.width && player.x + player.width > barrier.x && player.y + player.height > barrier.topY + 2) {
      player.x = xBefore + player.width / 2 <= barrier.x + barrier.width / 2 ? barrier.x - player.width : barrier.x + barrier.width;
      player.velocityX = 0;
    }
  }
  player.x = clamp(player.x, 0, state.world.width - player.width);
  const pressureAtHunter = state.customLevel?.shipInterior
    ? shipPressureAtWorldX_V8(
        state.customLevel.shipInterior,
        shipPressureNetworkV8(state.customLevel.shipInterior,primitives,frame.state.openedAt,state.elapsed),
        player.x+player.width/2,
      )
    : null;
  const totalEnvironmentalDamage=frame.damagePerSecond+(pressureAtHunter?.respiratoryDamagePerSecond??0);
  if (totalEnvironmentalDamage > 0 && !trophyExtractionProtected(state)) {
    state.environmentDamage += totalEnvironmentalDamage * delta;
    if (state.environmentDamage >= 1 && player.invulnerability <= 0) {
      const damage = state.environmentDamage;
      state.environmentDamage = 0;
      hurtPlayer(state, damage, mission);
    }
  }
  if (frame.events.includes("plate-pressed")) queueSound(state, "enemy-alert");
  if (frame.events.includes("door-opened")) announce(state, "Plaque enfoncée : la porte scellée s’ouvre.", 2.6, "tactical");
  if (frame.events.includes("pressure-sealed")) announce(state, "Vanne de secours fermée : fuite atmosphérique colmatée.", 3.2, "tactical");
  if (frame.events.includes("gate-opened")) announce(state, "La grille de l’enclos se lève.", 2.4, "tactical");
  if (frame.events.includes("sink-max")) announce(state, "Le sable t’avale : saute pour t’en arracher.", 2.4, "tactical");
  if (frame.events.includes("gust")) announce(state, "Rafale : tiens-toi au sol.", 1.4, "routine");
}

/**
 * Hosted-level V1.1 runtime step (escort and boss motion), after the boss update.
 * Escort: hostiles are every alive, active enemy and the boss (centre x). Boss motion moves
 * the body vertically (and steers a swoop), freezes it in its grounded/surfaced window,
 * keeps a swimmer inside its water band and scales the host's vulnerability multiplier.
 */
function stepHuntCustomExtensionsV1(state: GameState, mission: MissionDefinition, delta: number, bossXBefore: number): void {
  const level = state.customLevel;
  if (!level) return;
  const runtime = state.customRuntimeV1 ??= {
    escort: level.escort ? createHuntEscortStateV1(level.escort) : null, escortEvents: [],
    bossMotion: level.bossMotion ? createHuntBossMotionStateV1(level.bossMotion) : null, bossPhase: null,
  };
  if (level.escort && runtime.escort && (!level.authoredScene?.escortStartsAfter ||
    state.completedObjectives.has(level.authoredScene.escortStartsAfter))) {
    const threatXs: number[] = [];
    for (const enemy of state.enemies) if (enemy.active && enemy.alive) threatXs.push(enemy.x + enemy.width / 2);
    if (state.boss.active && state.boss.alive) threatXs.push(state.boss.x + state.boss.width / 2);
    const stepped = stepHuntEscortV1(runtime.escort, level.escort, {
      hunterX: state.player.x + state.player.width / 2, threatXs, deltaSeconds: delta });
    if (stepped.state !== runtime.escort) {
      const before = runtime.escort;
      runtime.escort = stepped.state;
      runtime.escortEvents.push(...stepped.events);
      if (stepped.events.includes("checkpoint")) announce(state, `${level.escort.convoy?.label ?? "Convoi"} : relais atteint.`, 2.6, "tactical");
      if (stepped.events.includes("convoy-arrived")) announce(state, `${level.escort.convoy?.label ?? "Convoi"} arrivé à destination.`, 3.2, "tactical");
      if (stepped.events.includes("point-held")) announce(state, `${level.escort.holds?.label ?? "Point"} tenu : évacuation faite.`, 3.2, "tactical");
      if (stepped.events.includes("casualty")) announce(state, "Un évacué tombe sous le feu.", 2.4, "tactical");
      if (stepped.events.includes("failed")) {
        announce(state, stepped.state.failure === "convoy-lost"
          ? `${level.escort.convoy?.label ?? "Le convoi"} est perdu.` : "Le point d’évacuation est submergé.", 4.2, "tactical");
      }
      if (before.convoyMotion !== "halted" && stepped.state.convoyMotion === "halted") queueSound(state, "enemy-alert");
    }
  }
  const motion = level.bossMotion;
  const boss = state.boss;
  if (motion && runtime.bossMotion && boss.active && boss.alive) {
    const floorY = state.world.floorY;
    const frame = stepHuntBossMotionV1(runtime.bossMotion, motion, {
      deltaSeconds: delta, hunterX: state.player.x + state.player.width / 2, bodyHeight: boss.height,
      stunned: boss.restrainedUntil > state.elapsed });
    runtime.bossMotion = frame.state;
    runtime.bossPhase = frame.state.phase;
    if (frame.hold) { boss.x = bossXBefore; boss.velocityX = 0; }
    if (frame.steerToX !== null) {
      const offset = frame.steerToX - (boss.x + boss.width / 2);
      const step = 560 * delta;
      boss.x += clamp(offset, -step, step);
      if (Math.abs(offset) > 2) boss.facing = offset > 0 ? 1 : -1;
    }
    const band = motion.mode === "swimming"
      ? motion.waterBand ?? { x: state.world.bossArena.x, width: state.world.bossArena.width } : null;
    boss.x = band ? clamp(boss.x, band.x, Math.max(band.x, band.x + band.width - boss.width))
      : clamp(boss.x, Math.min(boss.patrolLeft, state.world.bossArena.x), Math.max(boss.patrolRight, state.world.bossArena.x + state.world.bossArena.width - boss.width));
    boss.y = floorY - boss.height - frame.lift;
    boss.knockbackRestY = boss.y;
    state.bossVulnerabilityMultiplier *= frame.vulnerability;
    if (frame.events.includes("swoop")) announce(state, `${mission.boss.name} plonge sur toi.`, 1.8, "tactical");
    if (frame.events.includes("landed")) announce(state, `${mission.boss.name} est au sol : frappe maintenant.`, 2.2, "tactical");
    if (frame.events.includes("surfacing")) announce(state, `${mission.boss.name} remonte.`, 1.6, "tactical");
    if (frame.events.includes("surfaced")) announce(state, `${mission.boss.name} est hors de l’eau : il est vulnérable.`, 2.2, "tactical");
    if (frame.strike) {
      const player = state.player;
      const bossCenterX = boss.x + boss.width / 2;
      const playerCenterX = player.x + player.width / 2;
      const reach = motion.mode === "flying" ? (boss.width + player.width) * 0.5 : 170;
      if (Math.abs(bossCenterX - playerCenterX) <= reach && player.y + player.height >= floorY - 140) {
        hurtPlayer(state, 20 * DIFFICULTY_BY_ID[state.arsenal.difficultyId].enemyDamageMultiplier, mission);
      }
      if (state.screenShakeEnabled) state.screenShake = Math.max(state.screenShake, 8);
    }
  }
}

/** Durable ownership belongs to the boarding host, never to the planetary sidecar. */
const boardingNativePersistenceV13 = new WeakMap<GameState, () => boolean>();

interface BoardingNativeHuntLifecycleV14 {
  checkpoint: (payload: HuntPersistencePayload) => boolean;
  finish: (report: MissionResult) => void;
  elapsed: number;
  key: string | null;
  finished: boolean;
}
const boardingNativeHuntLifecycleV14 = new WeakMap<GameState, BoardingNativeHuntLifecycleV14>();

/** Only a route-owned native hunt opts into irreversible combat and outbound saves. */
function attachBoardingNativeHuntLifecycleV14(state: GameState,
  checkpoint: BoardingNativeHuntLifecycleV14["checkpoint"],
  finish: BoardingNativeHuntLifecycleV14["finish"]): boolean {
  if (!state.nativeBoardingV13 || !state.customLevel?.id.startsWith("ship-boarding-")) return false;
  boardingNativeHuntLifecycleV14.set(state, { checkpoint, finish, elapsed: state.elapsed, key: null, finished: false });
  return true;
}

/** Discrete combat changes are saved immediately; motion and cooling clocks use the periodic save. */
function boardingNativeHuntPersistenceKeyV14(state: GameState): string {
  return JSON.stringify([
    state.phase, state.damageTaken, state.kills, state.scans, state.supportKills, state.secondWindUsed,
    state.player.health, state.player.medicomps, state.player.weaponAmmo,
    medicompPersistenceKey(state.player), state.nextProjectileId, state.arsenal.sequence,
    state.arsenal.slots.map(slot => slot.charges), state.nextCheckpointIndex,
    [...state.completedObjectives], state.boardingRaisedAlertIdsV13,
    state.enemies.map(enemy => [enemy.id, enemy.health, enemy.alive, enemy.active, enemy.scanned]),
    [state.boss.health, state.boss.alive, state.boss.active, state.boss.scanned],
    state.insertion.companions.map(member => [member.id, member.health, member.status, member.order]),
    state.boardingCaptivesV10?.map(actor => [actor.id, actor.health, actor.status]),
    state.trophyCarried, state.trophyClaim?.id,
    state.regularTrophyDrops.map(drop => [drop.id, drop.collected]),
  ]);
}

/** Refusal freezes these exact actors. A retry records them without healing or rebuilding the hull. */
function checkpointBoardingNativeHuntV14(state: GameState, force = false): boolean {
  const lifecycle = boardingNativeHuntLifecycleV14.get(state);
  if (!lifecycle || lifecycle.finished || state.phase === "dead" || state.phase === "finished") return false;
  if (state.boardingReturnV13) return true;
  if (state.boardingCheckpointBlockedV13 && !force) return false;
  const key = boardingNativeHuntPersistenceKeyV14(state);
  if (!force && lifecycle.key === key && state.elapsed - lifecycle.elapsed < 15) return true;
  const payload = persistencePayloadFor(state);
  let accepted = false;
  try { accepted = payload !== null && lifecycle.checkpoint(payload) === true; } catch { /* Treat a failed write as a refusal. */ }
  if (accepted) {
    lifecycle.key = key;
    lifecycle.elapsed = state.elapsed;
    state.boardingCheckpointBlockedV13 = false;
  } else {
    state.boardingCheckpointBlockedV13 = true;
    state.paused = true;
    announce(state, "Point de reprise refusé. Réessaie l'enregistrement avant de reprendre l'abordage.", 8, "tactical");
  }
  return accepted;
}

function retryBoardingNativeCheckpointV13(state: GameState): boolean {
  if ((!state.boardingReturnV13 && !boardingNativeHuntLifecycleV14.has(state)) || !state.boardingCheckpointBlockedV13 ||
      state.phase === "dead" || state.phase === "finished") return false;
  const accepted = state.boardingReturnV13 ? boardingNativePersistenceV13.get(state)?.() !== false
    : checkpointBoardingNativeHuntV14(state, true);
  if (!accepted) return false;
  state.boardingCheckpointBlockedV13 = false;
  state.paused = true;
  announce(state, state.boardingReturnV13
    ? "Point de reprise confirmé. Reprends l'évacuation lorsque tu es prêt."
    : "Point de reprise confirmé. Reprends l'abordage lorsque tu es prêt.", 5, "tactical");
  return true;
}

function beginBoardingDecisionV13(state: GameState, outcome: "success" | "abandoned"): boolean {
  if (!state.nativeBoardingV13 || !state.customLevel?.id.startsWith("ship-boarding-") ||
      state.player.health <= 0 || state.boardingReturnV13) return false;
  state.boardingExitRequestedV6 = false;
  state.boardingReturnV13 = { version: 1, phase: "decision", outcome, decision: null, escape: null };
  state.phase = "extraction";
  state.paused = true;
  state.lastCheckpoint = null;
  state.dropShip = null;
  state.trophyExtracting = false;
  state.trophyRitual = null;
  state.riteMenuCorpseId = null;
  if (state.huntRites?.operation) state.huntRites = { ...state.huntRites, operation: null };
  state.riteOperationDamageStart = null;
  return true;
}

function boardingDecisionReportV13(state: GameState, mission: MissionDefinition, difficulty: DifficultyId): MissionResult {
  // Success rules are previewed without prematurely recording a kept rule.
  // The actual return can still break it; only its final report settles honor.
  return resultFor({ ...state, honorEvents: state.honorEvents.map(event => ({ ...event })) },
    mission, difficulty, state.boardingReturnV13?.outcome ?? "abandoned");
}

function beginBoardingReturnV13(state: GameState, request: BoardingNativeReturnRequestV13): boolean {
  const previous = state.boardingReturnV13;
  if (!state.nativeBoardingV13 || previous?.phase !== "decision" || !Number.isSafeInteger(request.id) ||
      request.initial.status !== "running" || request.initial.sabotageArmed || request.initial.hatchSealed ||
      request.initial.shipSeparation !== 0 || request.initial.distance !== state.world.width ||
      (previous.outcome === "abandoned") !== (request.decision === "withdraw") ||
      (request.decision === "sabotage") !== (request.initial.mission === "sabotage")) return false;
  const session: BoardingNativeSessionV13 = {
    ...previous, phase: "return", decision: request.decision,
    // Doors/guards are already real world actors. Legacy abstract route
    // obstacles must neither block native travel nor be marked falsely cleared.
    escape: projectBoardingNativeEscapeV13({ ...request.initial, hazards: [], cleared: [] }, state),
  };
  if (!validBoardingNativeSessionV13(session)) return false;
  state.boardingReturnV13 = session;
  if (boardingNativePersistenceV13.get(state)?.() === false) {
    state.boardingReturnV13 = previous;
    state.paused = true;
    return false;
  }
  state.boardingCheckpointBlockedV13 = false;
  state.paused = false;
  state.boardingFinishReportedV13 = false;
  return true;
}

function boardingNativeCommitKeyV13(escape: BoardingEscapeStateV2): string {
  return `${escape.sabotageArmed}|${escape.reactorDisarmedV5 === true}|${escape.hatchSealed}|` +
    `${escape.sealedBreaches.join(",")}|` +
    `${escape.crewV6?.map(actor => `${actor.id}:${actor.status}`).join(",")}|` +
    `${escape.captivesV10?.map(actor => `${actor.id}:${actor.status}`).join(",")}`;
}

/** Threat decisions and their display read the same native bodies, intact
 * cover and active atmosphere. No tactical state is added to an archive. */
function boardingProtectionContextV17(state: GameState): BoardingProtectionContextV17 | undefined {
  return state.nativeBoardingV13 ? {
    enemies: state.enemies, projectiles: state.projectiles, brokenCoverIds: state.brokenPillarIds,
    unsafeAreas: boardingBreachRegionsV17(state.boardingReturnV13?.escape, state.world),
  } : undefined;
}

function stepBoardingNativeReturnV13(
  state: GameState, mission: MissionDefinition, difficulty: DifficultyId,
  input: BoardingNativeInputV13, delta: number, finish: (result: MissionResult) => void,
): void {
  const session = state.boardingReturnV13;
  if (session?.phase !== "return" || !session.escape || state.boardingFinishReportedV13) return;
  const before = session.escape;
  const sourceBeforeLeave = state.insertion.companions.map(member => ({
    id: member.id, status: member.status, velocityX: member.velocityX,
    velocityY: member.velocityY, climbing: member.climbing,
  }));
  const captiveBeforeLeave = (state.boardingCaptivesV10 ?? []).map(actor => ({
    id: actor.id, velocityX: actor.velocityX, velocityY: actor.velocityY,
  }));
  const passengers = commandBoardingNativePassengersV13(before, state, input);
  const stepped = stepBoardingNativeSystemsV13({ ...passengers, progress: before.progress }, input,
    delta, boardingNativePhysicalV13(passengers, state));
  let escape = stepped.state;
  if (stepped.pressureDamagePercent > 0) {
    hurtPlayer(state, stepped.pressureDamagePercent * state.player.maxHealth / 100, mission, true);
  }
  // Pressure is the only new damage source; existing platform hazards and all
  // combat already ran once on these very bodies in the native update above.
  if (!before.hatchSealed) {
    escape = { ...escape,
      ...(escape.crewV6 ? { crewV6: escape.crewV6.map(actor => {
        const source = state.insertion.companions.find(member => member.id === actor.id)!;
        if (actor.status !== "active" || source.health <= 0) return actor;
        const old = before.crewV6?.find(member => member.id === actor.id);
        const exposure = boardingNativePressureExposureV13(escape, old?.at ?? actor.at, actor.at, delta);
        const amount = (old?.damageRemainderV8 ?? 0) + exposure.damage;
        const damage = Math.floor(amount);
        if (damage > 0) {
          source.health = Math.max(0, source.health - damage);
          if (source.health === 0) { source.status = "downed"; source.velocityX = 0; source.climbing = false; }
        }
        return { ...actor, damageRemainderV8: amount - damage };
      }) } : {}),
      ...(escape.captivesV10 ? { captivesV10: escape.captivesV10.map(actor => {
        const source = state.boardingCaptivesV10!.find(captive => captive.id === actor.id)!;
        if ((actor.status !== "freed" && actor.status !== "restrained") || source.health <= 0) return actor;
        const old = before.captivesV10?.find(captive => captive.id === actor.id);
        const at = actor.body.x + actor.body.width / 2;
        const previousAt = old ? old.body.x + old.body.width / 2 : at;
        const exposure = boardingNativePressureExposureV13(escape, previousAt, at, delta);
        const amount = (old?.damageRemainder ?? 0) + exposure.damage;
        const damage = Math.floor(amount);
        hurtBoardingCaptiveV12(source, damage);
        return { ...actor, damageRemainder: amount - damage };
      }) } : {}),
    };
  }
  if (stepped.pressureDamagePercent > 0 && escape.integrity <= 0 && state.player.health > 0) {
    // A native Second Wind is real. The scalar projection cannot kill that
    // surviving body a second time after its medicomp was consumed.
    escape = { ...escape, status: "running", event: state.message };
  }
  escape = projectBoardingNativeEscapeV13(escape, state);
  if (state.player.health <= 0) escape = { ...escape, status: "lost",
    event: "Le chasseur tombe dans la coque. Aucun retour sûr n'est confirmé." };
  state.boardingReturnV13 = { ...session,
    decision: before.mission === "sabotage" && escape.mission === "return" ? "leave" : session.decision,
    escape,
  };
  if (escape.status === "running" && boardingNativeCommitKeyV13(before) !== boardingNativeCommitKeyV13(escape) &&
      boardingNativePersistenceV13.get(state)?.() === false) {
    // The only deliberately abandoned bodies must remain recoverable when
    // their durable receipt is refused. Combat and already received wounds
    // from this frame are not rewound.
    if (input.leaveCrew || input.leaveCaptives) {
      for (const old of sourceBeforeLeave) {
        const member = state.insertion.companions.find(actor => actor.id === old.id)!;
        if (input.leaveCrew && member.status === "left-behind" && old.status !== "left-behind") {
          Object.assign(member, old, { status: member.health <= 0 ? "downed" : old.status });
        }
      }
      if (input.leaveCaptives) for (const old of captiveBeforeLeave) {
        const actor = state.boardingCaptivesV10!.find(captive => captive.id === old.id)!;
        actor.velocityX = old.velocityX; actor.velocityY = old.velocityY;
      }
      const rolledBack = { ...escape,
        ...(input.leaveCrew && escape.crewV6 ? { crewV6: escape.crewV6.map(actor =>
          actor.status === "left-behind" ? { ...actor, status: before.crewV6?.find(old => old.id === actor.id)?.status ?? actor.status } : actor) } : {}),
        ...(input.leaveCaptives && escape.captivesV10 ? { captivesV10: escape.captivesV10.map(actor =>
          actor.status === "left-behind" ? { ...actor, status: before.captivesV10?.find(old => old.id === actor.id)?.status ?? actor.status } : actor) } : {}),
      };
      state.boardingReturnV13 = { ...state.boardingReturnV13, escape: projectBoardingNativeEscapeV13(rolledBack, state) };
    }
    state.boardingCheckpointBlockedV13 = true;
    state.paused = true;
    announce(state, "Point de reprise refusé. Réessaie l'enregistrement avant de reprendre l'évacuation.", 8, "tactical");
    return;
  }
  if (escape.status !== "running") {
    state.boardingFinishReportedV13 = true;
    state.failureReported = true;
    if (escape.status === "docked" && session.outcome === "success")
      completeObjective(state, mission, objectiveByKind(mission, "extract")?.id);
    state.phase = state.player.health <= 0 ? "dead" : "finished";
    state.paused = true;
    finish(resultFor(state, mission, difficulty, escape.status === "docked" ? session.outcome : "failed"));
  }
}

function interruptPlayerWeapons(state: GameState, endHunt = false): void {
  state.player.weaponChargeSeconds = 0;
  if (state.player.weaponMechanics) state.player.weaponMechanics = interruptWeaponMechanics(state.player.weaponMechanics, endHunt);
  if (endHunt) state.projectiles = state.projectiles.filter(projectile => !(projectile.launchDelaySeconds && projectile.launchDelaySeconds > 0));
  if (endHunt && state.laserMineNetwork) state.laserMineNetwork.online = false;
}

function recoverPlayerLaserMine(state: GameState): boolean {
  if (state.paused || state.player.health <= 0 || wristCannonActionBlocked(state) || !state.laserMineNetwork?.mines.length) return false;
  const result = recoverLaserMine(state.laserMineNetwork, state.player, state.player.weaponAmmo,
    laserMineWorldFor(state.world, state.brokenPillarIds, state.player.height));
  if (!result.recovered) return false;
  state.laserMineNetwork = result.state;
  state.player.weaponAmmo[result.recovered.slot] += 1;
  queueSound(state, "weapon-switch");
  announce(state, "Mine récupérée. Une charge rendue à son emplacement d’origine.", 1.8);
  return true;
}

/** Injectable world geometry is used only by technical fixtures while the native artwork is pending. */
function updateLaserMines(state: GameState, mission: MissionDefinition, delta: number,
  previousTargets: ReadonlyMap<string, LaserMineRect> = new Map(),
  world?: LaserMineWorld): void {
  if (!state.laserMineNetwork?.mines.length || state.paused || state.phase === "dead" || state.phase === "finished" ||
    state.player.health <= 0 || !Number.isFinite(delta) || delta <= 0) return;
  const targets = [...state.enemies, state.boss].filter(enemy => enemy.active && enemy.alive);
  const result = stepLaserMineNetwork(state.laserMineNetwork,
    world ?? laserMineWorldFor(state.world, state.brokenPillarIds, state.player.height), { deltaSeconds: delta,
    energy: state.player.energy, jammed: state.energyWeaponsLocked,
    targets: targets.map(enemy => ({ id: enemy.id, x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height,
      previous: previousTargets.get(enemy.id) })),
  });
  state.laserMineNetwork = result.state; state.player.energy = result.energy;
  for (const hit of result.hits) {
    const enemy = targets.find(target => target.id === hit.targetId);
    if (!enemy?.alive) continue;
    damageEnemy(state, mission, enemy, hit.damage, "weapon");
    state.playerUsedRangedWeapon = true; state.playerUsedEnergyWeapon = true;
  }
}

/** Wound pulses use the normal damage/death path for trophies, honor and one-time kill credit. */
function updateWeaponBleeding(state: GameState, mission: MissionDefinition, delta: number): void {
  if (state.paused || state.phase === "dead" || state.phase === "finished" || state.player.health <= 0 ||
    !Number.isFinite(delta) || delta <= 0) return;
  for (const enemy of [...state.enemies, state.boss]) {
    if (enemy.nettedUntilV275 !== undefined && (!enemy.alive || enemy.nettedUntilV275 <= state.elapsed)) delete enemy.nettedUntilV275;
    if (!enemy.weaponBleed) continue;
    if (!enemy.alive) { delete enemy.weaponBleed; continue; }
    if (!enemy.active) continue;
    const targetPart = enemy.weaponBleed.targetPart;
    if (targetPart && (!enemy.boss || mission.id !== "swamp-hydra" || !enemy.hydraHeads?.[targetPart])) {
      delete enemy.weaponBleed; continue;
    }
    const pulse = tickWeaponBleed(enemy.weaponBleed, delta);
    if (pulse.state) enemy.weaponBleed = pulse.state;
    else delete enemy.weaponBleed;
    if (pulse.damage > 0) damageEnemy(state, mission, enemy, pulse.damage, "melee", undefined, targetPart);
    if (targetPart && !enemy.hydraHeads?.[targetPart]) delete enemy.weaponBleed;
  }
  for (const enemy of [...state.enemies, state.boss]) {
    if (!enemy.weaponBurnV275) continue;
    if (!enemy.alive) { delete enemy.weaponBurnV275; continue; }
    if (!enemy.active) continue;
    const targetPart = enemy.weaponBurnV275.targetPart;
    if (targetPart && (!enemy.boss || mission.id !== "swamp-hydra" || !enemy.hydraHeads?.[targetPart])) {
      delete enemy.weaponBurnV275; continue;
    }
    const source = enemy.weaponBurnV275.weaponId === "sword" ? "melee" : "weapon";
    const pulse = tickWeaponBurnV275(enemy.weaponBurnV275, delta);
    if (pulse.state) enemy.weaponBurnV275 = pulse.state;
    else delete enemy.weaponBurnV275;
    if (pulse.damage > 0) damageEnemy(state, mission, enemy, pulse.damage, source, undefined, targetPart);
    if (targetPart && !enemy.hydraHeads?.[targetPart]) delete enemy.weaponBurnV275;
  }
}

function stepGame(
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  appearance: HunterAppearance,
  difficulty: DifficultyId,
  input: InputHub,
  delta: number,
  finish: (result: MissionResult) => void,
  loyaltyPledgedIds?: ReadonlySet<ExpeditionMemberId>,
  masteryCombatV22?: Readonly<Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>>>,
  trainingDoctrineV23?: Readonly<Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>>>,
  cooperationDamageBonusV23?: ReadonlyMap<ExpeditionMemberId, number>,
): void {
  state.fieldWorkAppearanceV270 = appearance;
  const lifecycle = boardingNativeHuntLifecycleV14.get(state);
  if (lifecycle && !state.boardingReturnV13 && lifecycle.key === null &&
      (state.boardingCheckpointBlockedV13 || !checkpointBoardingNativeHuntV14(state, true))) {
    input.pressed.clear();
    return;
  }
  stepHuntSimulation(state, mission, loadout, inventory, appearance, difficulty, input, delta, finish,
    loyaltyPledgedIds, masteryCombatV22, trainingDoctrineV23, cooperationDamageBonusV23);
  if (!lifecycle || state.boardingReturnV13 || lifecycle.finished) return;
  if (state.phase === "dead") {
    // Second Wind has already run in hurtPlayer. This encounter cannot be rewound to a living archive.
    lifecycle.finished = true;
    state.failureReported = true;
    state.paused = true;
    lifecycle.finish(resultFor(state, mission, difficulty, "failed"));
    return;
  }
  checkpointBoardingNativeHuntV14(state);
}

function stepHuntSimulation(
  state: GameState,
  mission: MissionDefinition,
  loadout: Loadout,
  inventory: PlayerInventory,
  appearance: HunterAppearance,
  difficulty: DifficultyId,
  input: InputHub,
  delta: number,
  finish: (result: MissionResult) => void,
  loyaltyPledgedIds?: ReadonlySet<ExpeditionMemberId>,
  masteryCombatV22?: Readonly<Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>>>,
  trainingDoctrineV23?: Readonly<Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>>>,
  cooperationDamageBonusV23?: ReadonlyMap<ExpeditionMemberId, number>,
): void {
  // An exit decision owns the pause until one of its explicit choices closes
  // the dialog. Escape/Start must not resume a live hunt behind that modal.
  if (state.supportExitPromptV2) state.paused = true;
  const wasPaused = state.paused;
  const interruption = pollGamepad(input);
  if (wasPaused || interruption || input.pressed.has("pause")) {
    clearHuntScoutTargetV4(state);
    input.gamepadHoundOrderV147 = null;
    input.houndLeashCommandV1 = null;
    input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
  }
  if (state.phase === "dead" || state.phase === "finished") {
    clearHuntScoutTargetV4(state);
    input.houndLeashCommandV1 = null;
    input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
  }
  if(input.accessibility) {
    const physical={up:input.keyboardHeld.has("up")||input.touchHeld.has("up")||(!state.riteMenuCorpseId&&input.gamepadHeld.has("up")),
      aim:input.keyboardHeld.has("aim")||input.touchHeld.has("aim")||(!state.riteMenuCorpseId&&input.gamepadHeld.has("aim"))};
    const previousGrip=input.holdTogglesV112?.upLatched;
    if(physical.up&&!input.holdTogglesV112?.upPhysical)input.gamepadGripToggleV112=!input.keyboardHeld.has("up")&&!input.touchHeld.has("up");
    if(physical.aim&&!input.holdTogglesV112?.aimPhysical)input.gamepadAimToggleV112=!input.keyboardHeld.has("aim")&&!input.touchHeld.has("aim");
    input.holdTogglesV112=stepHoldTogglesV112(input.holdTogglesV112,physical,!!interruption||state.paused||input.pressed.has("pause"));
    input.gripReleaseV112=input.accessibility.gripInput==="toggle"&&previousGrip===true&&!input.holdTogglesV112.upLatched;
    if(interruption||state.paused||input.pressed.has("pause")) {
      input.ritualAssistEventV112=null;state.ritualAssistV112=freshRitualAssistV112();
    }
  }
  if (state.phase === "dead" || state.phase === "finished") {
    interruptPlayerWeapons(state, true);
    updateHuntPodRecovery(state, 0);
    input.pressed.clear();
    return;
  }
  if (state.boardingReturnV13?.phase === "decision" || state.boardingCheckpointBlockedV13) {
    state.paused = true;
    input.pressed.clear();
    return;
  }
  if (interruption) {
    interruptPlayerWeapons(state);
    state.paused = true;
    state.canopyTransfer = undefined;
    state.plasmaLock = null;
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(state);
    input.pressed.clear();
    if (!wasPaused) announce(state, interruption === "gamepad-disconnected"
      ? "Manette déconnectée — chasse en pause."
      : "Chasse en pause après perte de focus.", 3);
    return;
  }
  // Pad B (the interact button) backs out of the pause menu, like Échap; Start toggles as before.
  if (wasPaused && input.gamepadPressedV112?.has("interact")) input.pressed.add("pause");
  if (consume(input, "pause") && !state.supportExitPromptV2) {
    state.paused = !state.paused;
    announce(state, state.paused ? "Chasse en pause." : "Chasse reprise.", 1.3);
  }
  if (state.paused) {
    interruptPlayerWeapons(state);
    state.canopyTransfer = undefined;
    state.plasmaLock = null;
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(state);
    input.pressed.clear();
    if(input.gamepadRiteActionsV112)input.gamepadRiteActionsV112.length=0;
    return;
  }
  if (wasPaused) {
    state.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(state);
    input.pressed.clear();
    input.gamepadHeld.clear();
    input.gamepadNeedsNeutral = true;
    input.gamepadDialogActions.length = 0;
  }

  const playerInput=routeCorpseRiteGamepadV112(state,input);
  const boardingInput: BoardingNativeInputV13 = {
    ...state.boardingInputV13,
    interact: isHeld(input, "interact") || input.pressed.has("interact") || state.boardingInputV13?.interact,
    forward: isHeld(input, "right") || state.boardingInputV13?.forward,
    sprint: (state.boardingReturnV13?.escape?.hatchSealed && isHeld(input, "aim")) || state.boardingInputV13?.sprint,
  };
  state.elapsed += delta;
  if (state.boardingReturnV13?.escape?.hatchSealed) {
    // The pilot is aboard their own vessel. Keep the same session and clock,
    // but no actor or projectile on the sealed hostile hull runs another tick.
    stepBoardingNativeReturnV13(state, mission, difficulty, boardingInput, delta, finish);
    input.pressed.clear();
    return;
  }
  state.messageTimer = Math.max(0, state.messageTimer - delta);
  state.scanPulse = Math.max(0, state.scanPulse - delta);
  if (state.wristcompTrackPulse) state.wristcompTrackPulse = Math.max(0, state.wristcompTrackPulse - delta);
  state.screenShake = Math.max(0, state.screenShake - delta * 30);
  state.arsenal = tickArsenalRuntime(state.arsenal, delta);
  updateRevealEffects(state);
  updateWeaponBleeding(state, mission, delta);

  const terrainXBeforeV1 = state.player.x;
  const terrainGroundedBeforeV1 = state.player.grounded;
  const previousMineTargets = new Map<string, LaserMineRect>(state.laserMineNetwork?.mines.length
    ? [...state.enemies, state.boss].filter(enemy => enemy.active && enemy.alive).map(enemy => [enemy.id,
      { x: enemy.x, y: enemy.y, width: enemy.width, height: enemy.height }]) : []);

  const scoutRequestV1 = input.scoutCommandV1;
  input.scoutCommandV1 = null;
  if (scoutRequestV1 && !state.riteMenuCorpseId) issueHuntScoutCommandV1(state, mission, loadout, inventory, appearance, scoutRequestV1);
  updatePlayer(
    state,
    mission,
    loadout,
    inventory,
    appearance,
    difficulty,
    playerInput,
    delta,
    finish,
  );
  if (state.authoredMemoryExitRequestedV1 && state.customLevel?.authoredScene &&
      state.phase === 'extraction' && state.player.health > 0 &&
      huntAuthoredReadyForExtractionV1(state.customLevel.authoredScene, state.completedObjectives)) {
    completeObjective(state, mission, state.customLevel.authoredScene.extractionObjectiveId);
    state.phase = 'finished'; state.paused = true;
    finish(resultFor(state, mission, difficulty, 'success'));
    return;
  }
  if (state.reserveCaptureV2?.secure) {
    const carried = state.enemies.find(enemy => enemy.id === state.reserveCaptureV2!.config.actorId);
    if (carried) {
      carried.x = state.player.x + state.player.width / 2 - state.player.facing * (carried.width / 2 + 55) - carried.width / 2;
      carried.y = state.player.y + state.player.height - carried.height;
      carried.facing = state.player.facing;
    }
  }
  if (state.paused) {
    if (state.boardingReturnV13?.phase === "return" && state.player.health <= 0)
      stepBoardingNativeReturnV13(state, mission, difficulty, boardingInput, delta, finish);
    return;
  }
  if (state.boardingExitRequestedV6 && state.customLevel?.id.startsWith("ship-boarding-")) {
    if (beginBoardingDecisionV13(state, "success")) {
      input.pressed.clear();
      return;
    }
    // The enemy-hull hunt is done, but no companion is "extracted" here.
    // Physically escort them through the reverse route before any payout.
    state.boardingExitRequestedV6 = false;
    completeObjective(state, mission, objectiveByKind(mission, "extract")?.id);
    state.phase = "finished";
    state.paused = true;
    finish(resultFor(state, mission, difficulty, "success"));
    return;
  }
  if (state.customLevel?.terrain?.primitives) stepHuntCustomTerrainV1(state, mission, delta, terrainXBeforeV1, terrainGroundedBeforeV1);
  if (state.insertion?.companions.length) updateHuntInsertionCompanions(state, mission, delta, loyaltyPledgedIds, masteryCombatV22, trainingDoctrineV23, cooperationDamageBonusV23);
  if (state.boardingCaptivesV10?.length)
    stepBoardingCaptivesV10(state.boardingCaptivesV10.filter(actor =>
      boardingNativePassengerOnDeckV13(state.boardingReturnV13, "captive", actor.id)),
    state.world,state.player,state.elapsed,delta,boardingProtectionContextV17(state));
  if (consume(playerInput, 'podSelfDestruct')) commandHuntPod(state);
  updateHuntPodRecovery(state, delta);
  updateHuntTraps(state, delta);
  updateHuntSignals(state, mission, delta);
  if (state.player.health <= 0) {
    if (state.boardingReturnV13?.phase === "return")
      stepBoardingNativeReturnV13(state, mission, difficulty, boardingInput, delta, finish);
    return;
  }
  const enemyXsBeforeV1 = state.customLevel?.terrain?.primitives ? state.enemies.map(enemy => enemy.x) : null;
  for (const enemy of state.enemies) {
    updateRegularEnemy(state, enemy, mission, delta);
  }
  // Hosted-level V1.2 barriers hold hostiles too (huntCustomRuntimeV1.ts): closed sealed doors and
  // enclosure gates, observation glass, and low ceilings for bodies taller than the clearance.
  if (enemyXsBeforeV1 && state.customLevel?.terrain?.primitives) {
    const enemyBarriersV1 = huntTerrainEnemyBarriersV1(state.customTerrainV1?.state ?? createHuntTerrainStateV1(),
      state.customLevel.terrain.primitives, state.world.floorY, state.elapsed);
    if (enemyBarriersV1.length > 0) state.enemies.forEach((enemy, index) => {
      if (!enemy.alive) return;
      const held = huntTerrainHoldBodyV1(enemy, enemyXsBeforeV1[index] ?? enemy.x, enemyBarriersV1);
      if (held.heldBy !== null) { enemy.x = held.x; enemy.velocityX = 0; }
    });
  }
  const directHoundOrder = state.riteMenuCorpseId
    ? null : input.houndDirectOrderV147 ?? input.gamepadHoundOrderV147 ?? null;
  const directLeash = state.riteMenuCorpseId ? null : input.houndLeashCommandV1 ?? null;
  const directLeashLength = state.riteMenuCorpseId ? null : input.houndLeashLengthCommandV1 ?? null;
  input.houndDirectOrderV147 = null;
  input.houndLeashCommandV1 = null;
  input.houndLeashLengthCommandV1 = null;
  input.gamepadHoundOrderV147 = null;
  updateHoundV147(state, mission, playerInput, delta, directHoundOrder, directLeash, appearance, directLeashLength);
  const bossXBeforeUpdate = state.boss.x;
  updateBoss(state, mission, difficulty, delta);
  if (state.customLevel?.escort || state.customLevel?.bossMotion) {
    stepHuntCustomExtensionsV1(state, mission, delta, bossXBeforeUpdate);
  }
  if (mission.id === "ruins-ancient-guardian") updateGuardianArena(state, delta);
  state.playerUsedRangedWeapon = false;
  state.playerUsedEnergyWeapon = false;
  updateProjectiles(state, mission, delta);
  updateLaserMines(state, mission, delta, previousMineTargets);
  updateGoreParticles(state, delta);
  if(state.huntRites)updateHuntRitesV77(state, delta);
  updateFieldGadgetsV1(state);
  if (state.customLevel?.authoredScene) stepAuthoredHuntV1(state, mission, delta);
  updateObjectiveFlow(state, mission, difficulty);
  if (state.player.medicompTreatment && state.player.health > 0) stepPlayerMedicomp(state, delta);
  if (state.boardingReturnV13?.phase === "return") {
    stepBoardingNativeReturnV13(state, mission, difficulty, boardingInput, delta, finish);
    if (state.paused || state.boardingFinishReportedV13) { input.pressed.clear(); return; }
  }
  if (!state.paused && state.player.health > 0 && state.houndFieldV147) {
    // Field work or an objective may have changed the final modular hand pose.
    state.houndFieldV147 = finalizeHoundLeashNativeV1(state, state.houndFieldV147, appearance);
  }

  const currentWorldScreen = getWorldScreenAtX(
    mission.id,
    state.player.x + state.player.width / 2,
  );
  if (currentWorldScreen.id !== state.worldScreenId) {
    state.worldScreenId = currentWorldScreen.id;
    state.visitedScreenIds = discoverWorldScreen(
      mission.id, state.visitedScreenIds, state.player.x + state.player.width / 2,
    );
    if (!state.customLevel) announce(
      state,
      `${currentWorldScreen.label} — ${currentWorldScreen.objectiveCue}`,
      4.2,
      "narrative",
    );
  }

  // Include a sector discovered on this frame in the same checkpoint.
  if (!state.customLevel && isExplorationMission(mission.id)) {
    state.exploration = discoverExplorationRooms(mission.id, state.exploration, state.player);
  }
  updateMissionCheckpoint(state);
  const desiredCamera = clamp(
    state.player.x - VIEW_WIDTH * 0.38,
    0,
    state.world.width - VIEW_WIDTH,
  );
  state.cameraX +=
    (desiredCamera - state.cameraX) * Math.min(1, delta * 6);
  const desiredCameraY = Boolean(state.customLevel)
    ? clamp(state.player.y + state.player.height / 2 - VIEW_HEIGHT * 0.55, Math.min(0, state.world.minY ?? 0), 0)
    : targetOserisCameraY(
    mission.id,
    state.player.y + state.player.height / 2,
    VIEW_HEIGHT,
  );
  state.cameraY +=
    (desiredCameraY - state.cameraY) * Math.min(1, delta * 5);
}

export interface ModularHunterCanvasFrame {
  seconds: number;
  paused?: boolean;
  /** Observer's effective vision; the rendered hunter's own mask does not gate it. */
  visionMode?: VisionMode;
  mud?: number;
  alive?: boolean;
  deadFor?: number;
  weaponChargeSeconds?: number;
  weaponHeat?: number;
  plasmaHeat?: number;
  pose: HunterRigPose;
  phase?: number;
  speed?: number;
  verticalVelocity?: number;
  facing?: -1 | 1;
  maskWorn?: boolean;
  aiming?: boolean;
  aimAngle?: number;
  bladeExtension?: number;
  weaponSlot?: 0 | 1;
  faceCue?: { cue: YautjaFaceCueV267; at: number };
  faceIntent?: YautjaFaceIntentV269;
  vocalReceipt?: YautjaVocalReceipt | null;
  maskFlashAt?: number;
  /** Remote optics' observer monotonic seconds; omitted for scene-time local flashes. */
  maskFlashNow?: number;
  /** Shared rig solvers can supply their leap frame without a second sprite pipeline. */
  rigFrame?: HunterRigFrame;
}

/** Native modular compositor shared by the hunt and The Isles' depth-tested billboard.
 * Owns only a visual session. It never advances combat, writes saves or awards progression.
 */
export async function createModularHunterCanvasRenderer(options: {
  appearance: HunterAppearance; loadout: Loadout; reducedMotion?: boolean;
  gauntletVariantId?: string; heavyWearV146?: CustomizationV146["heavyWear"];
}) {
  const appearance = structuredClone(options.appearance), loadout = structuredClone(options.loadout);
  const bank = createEmptyHunterAssetBank();
  const tasks: Promise<void>[] = [];
  const missingAssets: string[] = [];
  let disposed = false;
  const queue = (path: string, assign: (image: HTMLImageElement | null) => void) => {
    tasks.push(loadImage(path).then(image => { if (!image) missingAssets.push(path); if (!disposed) assign(image); }));
  };
  const accessory = (path: string, assign: (image: HTMLImageElement | null) => void) => {
    tasks.push(loadHunterNativeAccessory(appearance.bodyMorphId, path, loadImage).then(image => {
      if (!image) missingAssets.push(path); if (!disposed) assign(image);
    }));
  };
  queueProducedArsenalRuntime(appearance, loadout, bank, queue);
  queueUserHunterVariantRuntime(appearance, bank, queue);
  queue(hunterBodyFullPath(appearance.bodyMorphId), image => { bank.hunterBodyFull = image; });
  for (const id of HUNTER_BODY_PART_IDS) {
    queue(hunterBodyPartPath(appearance.bodyMorphId, id, appearance.headStyleId), image => { bank.hunterBodyParts[id] = image; });
    if (hunterBodyPartHasNet(appearance.bodyMorphId, id)) queue(hunterNetPartPath(appearance.bodyMorphId, id), image => { bank.hunterNetParts[id] = image; });
  }
  queue(hunterDreadPath(appearance.dreadStyleId), image => { bank.hunterDreads = image; });
  if (appearance.biomaskId) {
    queue(hunterMaskRigPath(appearance.biomaskId), image => { bank.hunterMask = image; });
    const open = hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId);
    const covered = hunterBodyPartPath(appearance.bodyMorphId, "head", appearance.headStyleId, appearance.biomaskId);
    if (open !== covered) queue(covered, image => { bank.hunterCoveredHead = image; });
  }
  for (const [id, piece, side] of [
    ["chest", hunterArmorPlate(appearance, "chest"), "front"], ["shoulder", hunterArmorPlate(appearance, "shoulder"), "front"],
    ["belt", "belt", "front"], ["bracer", "bracer", "front"], ["thigh", "thigh", "front"], ["knee", "knee", "front"],
    ["thighLower", "thigh-lower", "front"], ["shin", "shin", "front"],
    ["thighLowerBack", "thigh-lower", "back"], ["shinBack", "shin", "back"],
  ] as const) queue(hunterNativeArmorAsset(appearance.bodyMorphId, piece, side).src, image => { bank.hunterArmor[id] = image; });
  for (const [id, path] of Object.entries(HUNTER_EQUIPMENT_V3.plasma)) {
    if (id !== "laser") accessory(path, image => { bank.hunterPlasma[id as HunterPlasmaAssetId] = image; });
  }
  for (const [id, path] of Object.entries(HUNTER_EQUIPMENT_V3.wristblades)) accessory(path, image => { bank.hunterWristblades[id as HunterWristbladeAssetId] = image; });
  const gauntletColors = gauntletRigColorsV139(appearance);
  for (const [id, fallback] of Object.entries(HUNTER_EQUIPMENT_V3.gauntlet) as [HunterGauntletAssetId, string][]) {
    tasks.push(loadGauntletRigPartV141(options.gauntletVariantId ?? "jungle-hunter", id,
      source => loadHunterNativeAccessory(appearance.bodyMorphId, source, loadImage), fallback, gauntletColors)
      .then(image => { if (!disposed) bank.hunterGauntlet[id] = image; }));
  }
  for (const id of HUNTER_WEAPON_VISUAL_IDS) {
    const equipped = id === "combistick-folded" ? "combistick" : id === "arrow" ? "yautja-bow" : id;
    if (loadout.weaponIds.includes(equipped)) queue(hunterRegisteredAssetPath("weapons", id), image => { bank.hunterWeapons[id] = image; });
  }
  for (const id of loadout.gearIds) queue(hunterRegisteredAssetPath("gear", id), image => { bank.hunterGear[id] = image; });
  await Promise.all(tasks);
  const canvas = document.createElement("canvas"); canvas.width = 384; canvas.height = 512;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Le rendu du chasseur modulaire demande Canvas 2D.");
  // The Isles keeps optical emission after refracting the physical mask. The same
  // registered contours and head transform are rendered into this separate layer.
  const maskOpticsCanvas = document.createElement("canvas"); maskOpticsCanvas.width = canvas.width; maskOpticsCanvas.height = canvas.height;
  const opticsContext = maskOpticsCanvas.getContext("2d");
  if (!opticsContext) throw new Error("Le rendu des optiques du chasseur demande Canvas 2D.");
  let maskOpticsIntensity = 0;
  const defaults = defaultSave("2026-12-08T00:00:00.000Z");
  const game = makeGameState(MISSIONS[0], loadout, defaults.inventory, "hunter", appearance, true, false, "visual-compositor");
  const visualAppearance = hunterAppearanceForLoadedVariant(appearance, bank);
  const player = game.player;
  Object.assign(player, { x: 64, y: 70, width: 256, height: 384, gauntletOpen: 0 });
  let lastTime = 0;
  let lastCue: ModularHunterCanvasFrame["faceCue"];
  let lastReceipt: YautjaVocalReceipt | undefined;
  return {
    canvas,
    maskOpticsCanvas,
    get maskOpticsIntensity() { return maskOpticsIntensity; },
    /** Ground anchor in top-left texture coordinates, independent of the current pose. */
    footAnchor: { x: .5, y: 436 / 512 },
    missingAssets,
    render(frame: ModularHunterCanvasFrame) {
      if (disposed) return;
      const seconds = !frame.paused && Number.isFinite(frame.seconds) ? Math.max(0, frame.seconds) : lastTime;
      const delta = Math.min(.05, Math.max(0, seconds - lastTime)); lastTime = seconds; game.elapsed = seconds;
      game.paused = frame.paused ?? false;
      if (frame.alive !== undefined) game.phase = frame.alive ? "tracking" : "dead";
      player.velocityX = frame.speed ?? 0; player.velocityY = frame.verticalVelocity ?? 0;
      player.facing = frame.facing ?? 1; player.maskOn = (frame.maskWorn ?? true) && hunterAppearanceHasMask(visualAppearance);
      bindHunterMask(game, {maskId: visualAppearance.biomaskId, worn: player.maskOn, now: seconds, opticsNow: frame.maskFlashNow});
      player.aiming = frame.aiming ?? false; player.aimAngle = frame.aimAngle ?? (player.facing > 0 ? 0 : Math.PI);
      player.bladeExtension = frame.bladeExtension ?? 0; player.activeWeaponSlot = frame.weaponSlot ?? 0;
      player.weaponChargeSeconds = Number.isFinite(frame.weaponChargeSeconds) ? Math.max(0, frame.weaponChargeSeconds!) : 0;
      player.grounded = frame.pose !== "jump" && frame.pose !== "fall"; player.climbing = frame.pose === "climb";
      const dreads = stepHunterDreadsV63({ angles: player.dreadAngles, velocities: player.dreadVelocities }, delta, player.velocityX * player.facing, player.velocityY);
      player.dreadAngles = dreads.angles; player.dreadVelocities = dreads.velocities;
      if (lastReceipt && lastReceipt !== frame.vocalReceipt) releaseHuntFaceVoice(game);
      if (frame.faceCue && !(frame.faceCue.cue === "idle" && frame.vocalReceipt?.cue === "breath") &&
          (frame.faceCue.at !== lastCue?.at || frame.faceCue.cue !== lastCue?.cue))
        triggerHuntFaceCue(game, frame.faceCue.cue, frame.faceCue.at, frame.vocalReceipt ?? null);
      else if (!frame.faceCue && lastCue && !frame.vocalReceipt) releaseHuntFaceVoice(game);
      if (frame.vocalReceipt) attachHuntVocalReceipt(game, frame.vocalReceipt);
      lastCue = frame.faceCue; lastReceipt = frame.vocalReceipt ?? undefined;
      setHuntFaceIntent(game, frame.faceIntent ?? hunterFaceIntentForPlayer(player));
      if (frame.maskFlashAt !== undefined) adoptHunterMaskFlash(game, {token: frame.maskFlashAt, at: frame.maskFlashAt, now: seconds});
      if (frame.paused || frame.alive === false) clearHunterMask(game);
      externalHunterFrames.set(game, frame.rigFrame ?? solveHunterRig({ pose: frame.pose, phase: frame.phase ?? seconds * (frame.pose === "run" ? 1.8 : .25),
        facing: player.facing, speed: player.velocityX, verticalVelocity: player.velocityY, scale: 1,
        aimAngle: player.aiming ? player.aimAngle : undefined, worldX: 64, worldY: 70 }));
      context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, canvas.width, canvas.height);
      const vision = normalizeVisionMode(frame.visionMode);
      const spectral = createVisionCanvasContext(context, vision);
      drawHunterLayered(spectral, game, loadout, visualAppearance, bank, 1, options.reducedMotion, options.heavyWearV146,
        { mud: frame.mud, alive: frame.alive, deadFor: frame.deadFor,
          weaponHeat: frame.weaponHeat, plasmaHeat: frame.plasmaHeat });
      markVisionProcessed(canvas, vision);
      opticsContext.setTransform(1, 0, 0, 1, 0, 0); opticsContext.clearRect(0, 0, maskOpticsCanvas.width, maskOpticsCanvas.height);
      maskOpticsIntensity = 0;
      // Other visions already include the emissive material in the spectral body
      // texture. User variant masks need their own registered optical contours.
      if (vision === "normal" && !frame.paused && frame.alive !== false && bank.hunterMask && !normalizeUserHunterVariant(visualAppearance.userVariant)) {
        maskOpticsIntensity = drawHuntMaskLenses(opticsContext, game, visualAppearance, externalHunterFrames.get(game)!, options.reducedMotion ?? false);
      }
    },
    dispose() { if (disposed) return; disposed = true; externalHunterFrames.delete(game); hunterDeathVisionAtV269.delete(game); clearHuntFacePerformance(game); canvas.width = 1; canvas.height = 1; maskOpticsCanvas.width = 1; maskOpticsCanvas.height = 1; maskOpticsIntensity = 0; },
  };
}

function createEmptyHunterAssetBank(): AssetBank {
  return {
    huntEffectsV209: {},
    hunterCoveredHead: null,
    background: null,
    farLake: null,
    hunterBodyFull: null,
    hunterBodyParts: Object.fromEntries(
      HUNTER_BODY_PART_IDS.map((partId) => [partId, null]),
    ) as Record<HunterBodyPartId, HTMLImageElement | null>,
    hunterNetParts: Object.fromEntries(
      HUNTER_BODY_PART_IDS.map((partId) => [partId, null]),
    ) as Record<HunterBodyPartId, HTMLImageElement | null>,
    hunterDreads: null,
    hunterMask: null,
    hunterArmor: {
      chest: null,
      shoulder: null,
      belt: null,
      bracer: null,
      thigh: null,
      knee: null,
      thighLower: null,
      shin: null,
      thighLowerBack: null,
      shinBack: null,
    },
    hunterPlasma: {
      mount: null,
      upperArm: null,
      lowerArm: null,
      yoke: null,
      cannon: null,
      barrel: null,
      muzzle: null,
    },
    hunterGauntlet: {
      base: null,
      lid: null,
    },
    hunterWristblades: {
      housing: null,
      blades: null,
    },
    hunterWeapons: Object.fromEntries(
      HUNTER_WEAPON_VISUAL_IDS.map((weaponId) => [weaponId, null]),
    ) as Record<HunterWeaponVisualId, HTMLImageElement | null>,
    hunterProducedArsenal: {},
    hunterUserVariants: {},
    hunterGear: {
      netgun: null,
      "motion-sensor": null,
      "audio-decoy": null,
      snare: null,
      "wolf-trace-syringe": null,
      "wolf-cleaner": null,
    },
    hunterTrophies: Object.fromEntries(
      HUNTER_TROPHY_VISUAL_IDS.map((trophyId) => [trophyId, null]),
    ) as Record<HunterTrophyVisualId, HTMLImageElement | null>,
    flayedHumanV270: null,
    humanSkullV270: null,
    treeTrunk: null,
    vineLadder: null,
    platformRoot: null,
    platformStone: null,
    pilotModule: null,
    iceRegionTextures: { ice: null, metal: null, relay: null },
    expansionDeviceTextures: { module: null, bindings: null },
    platformCrown: null,
    platformExpedition: null,
    foregroundFerns: null,
    foregroundVines: null,
    foregroundReeds: null,
    enemyV4: Object.fromEntries(
      ENEMY_V4_SPRITE_IDS.map((spriteId) => [spriteId, null]),
    ) as Record<EnemyV4SpriteId, HTMLImageElement | null>,
    enemyV7: {},
    enemyV8: {},
    enemyTrophies: {},
    campaignTrophies: {},
    mercenary: null,
    cryostalker: null,
    badBlood: null,
    shipsAtlas: null,
    preyAtlas: null,
    masksTrophiesAtlas: null,
    ranksLasersAtlas: null,
    environmentProps: {},
  };
}

// ---------------------------------------------------------------------------
// React shell, semantic HUD and lifecycle
// ---------------------------------------------------------------------------

export default function HuntCanvas({
  playerRecoverySpeedV1 = 1,
  playerInjuryModeV1 = "standard",
  playerTraumaEnabledV1 = false,
  firstHuntGuideEnabled = false,
  externallyPaused = false,
  mission,
  customLevel,
  reserveCaptureV2,
  boardingCaptivesV10,
  nativeBoardingV13 = false,
  boardingDecksV16,
  boardingReturnRequestV13,
  boardingInputV13,
  onBoardingDecisionV13,
  onBoardingStateV13,
  onBoardingCheckpointV13,
  onBoardingFinishV13,
  onBoardingSuspendV13,
  onBoardingHuntCheckpointV14,
  onBoardingHuntFinishV14,
  encounterRun,
  insertionPlan,
  insertionRunId,
  insertionShipId,
  preyContinuityV1,
  companionBracersV24,
  loyaltyPledgedIds,
  loyaltyCombatV26,
  companionWardrobesV21,
  companionMasteryV22,
  companionTrainingV23,
  loadout,
  inventory,
  difficulty,
  controlBindings,
  huntAccessibility,
  appearance,
  heavyWearV146,
  gauntletVariantId,
  houndV147,
  supportSortieV2,
  fieldSupplyFlightV3,
  reducedGore,
  screenShake,
  highContrastVision,
  onSound,
  createYautjaVocalAudio,
  createSceneAudio,
  mimicryCompletedV275,
  mimicryProfileV276,
  onPersistMimicryProgramV276,
  onMusicContext,
  explorationProgress,
  onExplorationProgress,
  heritageFieldRoute,
  onHeritageFieldReading,
  onFinish,
  onAbort,
  onBoardingTerrainV12,
  resumeSnapshot,
  resumeRetryCheckpoint,
  onPersistHunt,
  onSuspendHunt,
  onInvalidateHunt,
  onResumeFailure,
  hardcore = false,
  onHardcoreDeath,
  hostAbortRequest,
  onCustomEscortV1,
}: HuntCanvasProps) {
  const inheritedFieldAudioV275=useHuntFieldAudioV275();
  const effectiveSceneAudioV275=createSceneAudio ?? inheritedFieldAudioV275?.createSceneAudio;
  const effectiveVocalAudioV275=createYautjaVocalAudio ?? inheritedFieldAudioV275?.createYautjaVocalAudio;
  // Freeze the model for the current hunt. An external-tab cosmetic preference
  // update must not restart the same simulation or replace assets mid-combat.
  const [gauntletVisualId]=useState(()=>gauntletVariantId ?? "jungle-hunter");
  const [frozenHeavyWear] = useState(() => ({ ...heavyWearV146 }));
  const [frozenPlayerRecoverySpeedV1] = useState(() => normalizePlayerRecoverySpeedV1(playerRecoverySpeedV1));
  const [frozenPlayerInjuryModeV1] = useState(() => normalizePlayerInjuryModeV1(playerInjuryModeV1));
  const [frozenPlayerTraumaEnabledV1] = useState(() => playerTraumaEnabledV1 === true);
  const [frozenCustomLevel] = useState(() => customLevel ?? null);
  const isAuthoredMemory = frozenCustomLevel?.authoredScene?.extractionMode === 'memory';
  const [frozenReserveCaptureV2] = useState(() => {
    if (!reserveCaptureV2) return undefined;
    const config = readHuntCaptureConfigV2(reserveCaptureV2);
    if (!config) throw new TypeError('Invalid reserve capture expedition configuration');
    return config;
  });
  const [frozenBoardingCaptivesV10] = useState(() =>
    boardingCaptivesV10?.map(actor=>({...actor})) ?? []);
  const isShipBoardingHost = frozenCustomLevel?.id.startsWith("ship-boarding-") === true;
  const [frozenNativeBoardingV13] = useState(() => nativeBoardingV13 && isShipBoardingHost);
  const [frozenBoardingDecksV16] = useState(() => frozenNativeBoardingV13
    ? boardingDecksV16?.map(deck => ({ ...deck })) ?? [] : []);
  const [frozenNativeHuntV14] = useState(() => frozenNativeBoardingV13 && !!onBoardingHuntCheckpointV14);
  const [frozenPreyContinuityV1] = useState(() => preyContinuityV1 ?? null);
  const [frozenInsertion] = useState(() => normalizePlanetInsertionPlan(insertionPlan) ?? { ...DEFAULT_PLAN });
  const [frozenHound] = useState(() => {
    if (!houndV147 || houndV147.condition !== "ready") return null;
    if (houndV147.catalogueId !== BRECHE_HOUND_ID_V147) return houndV147;
    return frozenInsertion.team !== "triad" && mission.id !== ACHERON_VACUUM_MISSION ? houndV147 : null;
  });
  const [frozenInsertionShipId] = useState(insertionShipId);
  const [frozenLoyaltyPledges] = useState(() => {
    const selected=new Set<ExpeditionMemberId>(expeditionMemberIds(frozenInsertion));
    // The verified campaign projection takes precedence over legacy callers,
    // including when it explicitly has zero eligible pledges.
    if(loyaltyCombatV26){
      if(loyaltyCombatV26.proof!=="companion-residence-field-receipts")
        return new Set<ExpeditionMemberId>();
      const sworn=new Set(loyaltyCombatV26.members
        .filter(item=>item.pledged && item.confirmedChapters===6).map(item=>item.id));
      return new Set<ExpeditionMemberId>(loyaltyCombatV26.pledgedIds.filter(id=>
        selected.has(id) && sworn.has(id)));
    }
    return new Set<ExpeditionMemberId>((loyaltyPledgedIds??[]).filter(id=>selected.has(id)));
  });
  const [frozenLoyaltyMasteryV26] = useState(() => {
    const selected=new Set<ExpeditionMemberId>(expeditionMemberIds(frozenInsertion));
    const stats=new Map<ExpeditionMemberId,number>();
    if(loyaltyCombatV26?.proof!=="companion-residence-field-receipts")return stats;
    for(const entry of loyaltyCombatV26.members){
      if(!selected.has(entry.id) || stats.has(entry.id) ||
        !Number.isSafeInteger(entry.damageCandidate) ||
        entry.damageCandidate<1 || entry.damageCandidate>3)continue;
      stats.set(entry.id,entry.damageCandidate);
    }
    return stats;
  });
  const preflightFieldRecordsV26 = loyaltyCombatV26
    ? loyaltyCombatV26.proof==="companion-residence-field-receipts"
      ? loyaltyCombatV26.fieldRecords ?? []
      : []
    : companionMasteryV22 ?? [];
  const [frozenCompanionWardrobesV21] = useState<CompanionWardrobeRecordV21[]>(() =>
    (companionWardrobesV21 ?? []).filter(record =>
      isOriginalYautjaWardrobeEligibleV21(record.id) &&
      normalizeCompanionWardrobeStyleV21(record.style) !== null)
      .map(record => ({ id: record.id, style: { ...record.style } })));
  const [frozenMasteryCombatV22] = useState<Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>>>(() => {
    const effects: Partial<Record<ExpeditionMemberId, CompanionMasteryCombatV22>> = {};
    for (const record of preflightFieldRecordsV26) {
      if (isCompanionMasteryEligibleV22(record.id))
        effects[record.id] = companionMasteryCombatV22(record);
    }
    return effects;
  });
  const [frozenMasteryLevelsV22] = useState<Partial<Record<ExpeditionMemberId, CompanionMasterySnapshotV22>>>(() => {
    const snapshots: Partial<Record<ExpeditionMemberId, CompanionMasterySnapshotV22>> = {};
    for (const record of preflightFieldRecordsV26) {
      if (isCompanionMasteryEligibleV22(record.id))
        snapshots[record.id] = companionMasterySnapshotV22(record.id, record);
    }
    return snapshots;
  });
  const [frozenCadetDoctrineV23] = useState<Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>>>(() => {
    const known: Partial<Record<ExpeditionMemberId, CadetDrillSpecialtyV23>> = {};
    for (const record of companionTrainingV23 ?? []) {
      if (!isCadetDrillV23(record.id)) continue;
      const doctrine = cadetTrainingDoctrineV23(record);
      if (doctrine) known[record.id] = doctrine;
    }
    return known;
  });
  const [frozenCompanionBracersV24] = useState(() =>
    (companionBracersV24??[]).map(record=>({...record})));
  const [frozenSupportSortieV2] = useState(() => {
    if (supportSortieV2 === undefined) return undefined;
    if (!isHuntSupportFlightConfigurationV2(supportSortieV2, undefined, mission.id)) throw new TypeError("Invalid support departure configuration");
    return cloneHuntSupportFlightConfigurationV2(supportSortieV2);
  });
  const [frozenFieldSupplyFlightV3] = useState(() => {
    if (fieldSupplyFlightV3 === undefined) return undefined;
    if (!isFieldSupplyFlightV3(fieldSupplyFlightV3, undefined, mission.id)) throw new TypeError("Invalid field supply departure configuration");
    return cloneFieldSupplyFlightV3(fieldSupplyFlightV3);
  });
  const activeBindings = controlBindings ?? DEFAULT_CONTROL_BINDINGS;
  const activeAccessibility = huntAccessibility ?? DEFAULT_HUNT_ACCESSIBILITY_CANVAS_V112;
  const externallyPausedRef=useRef(externallyPaused);
  const pauseForHostRef=useRef<()=>void>(()=>undefined);
  const huntRootRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const huntDialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const finishRef = useRef(onFinish);
  const boardingTerrainRefV12=useRef(onBoardingTerrainV12);
  const nativeBoardingCallbacksRefV13 = useRef({ onBoardingDecisionV13, onBoardingStateV13,
    onBoardingCheckpointV13, onBoardingFinishV13, onBoardingSuspendV13,
    onBoardingHuntCheckpointV14, onBoardingHuntFinishV14 });
  const nativeBoardingInputRefV13 = useRef(boardingInputV13);
  const nativeBoardingPendingReturnRefV13 = useRef(boardingReturnRequestV13);
  const nativeBoardingRequestSeenRefV13 = useRef<number | null>(null);
  const beginBoardingReturnRefV13 = useRef<((request: BoardingNativeReturnRequestV13) => void) | null>(null);
  const retryBoardingCheckpointRefV13 = useRef<() => void>(() => undefined);
  const customEscortRefV1 = useRef(onCustomEscortV1);
  const abortRef = useRef(onAbort);
  const explorationProgressRef = useRef(onExplorationProgress);
  const heritageFieldRef = useRef({ route: heritageFieldRoute, read: onHeritageFieldReading });
  const persistHuntRef = useRef(onPersistHunt);
  const suspendHuntRef = useRef(onSuspendHunt);
  const invalidateHuntRef = useRef(onInvalidateHunt);
  // Frozen for the hunt: the mode is fixed at campaign creation.
  const [hardcoreHunt] = useState(hardcore);
  const hardcoreDeathRef = useRef(onHardcoreDeath);
  const resumeFailureRef = useRef(onResumeFailure);
  const soundRef = useRef(onSound);
  const [frozenMimicryClipIdsV275] = useState(() => availableMimicryClipsV275(mimicryCompletedV275 ?? inheritedFieldAudioV275?.mimicryCompletedV275 ?? []).map(clip => clip.id));
  const sceneAudioFactoryRefV275 = useRef(effectiveSceneAudioV275);
  useEffect(() => { sceneAudioFactoryRefV275.current = effectiveSceneAudioV275; }, [effectiveSceneAudioV275]);
  const [frozenMimicryProfileV276] = useState(() => {
    const profile = mimicryProfileV276 ?? inheritedFieldAudioV275?.mimicryProfileV276;
    return normalizeMimicryProfileV276(profile, { owner: profile?.owner ?? "", availableClipIds: frozenMimicryClipIdsV275 });
  });
  const mimicryWriterV276 = onPersistMimicryProgramV276 ?? inheritedFieldAudioV275?.commitMimicryProgramV276;
  const mimicryWriterRefV276 = useRef(mimicryWriterV276);
  useEffect(() => { mimicryWriterRefV276.current = mimicryWriterV276; }, [mimicryWriterV276]);
  const [mimicryPersistenceErrorV276, setMimicryPersistenceErrorV276] = useState<string | null>(null);
  const pendingMimicryProgramRefV276 = useRef<MimicryProgramV275 | null>(null);
  const mimicryProgramActionRefV275 = useRef<(value:MimicryProgramV275)=>void>(()=>undefined);
  const mimicryDeviceActionRefV276 = useRef<(deviceId: string, action: HuntDeviceActionV276) => void>(() => undefined);
  const mimicryPreviewActionRefV277 = useRef<(clipId: string) => void>(() => undefined);
  const [mimicryPreviewStateV277, setMimicryPreviewStateV277] = useState<Readonly<MimicryPreviewStateV277>>({ clipId: null, status: "idle" });
  const vocalFactoryRef = useRef(effectiveVocalAudioV275);
  useEffect(() => { vocalFactoryRef.current = effectiveVocalAudioV275; }, [effectiveVocalAudioV275]);
  const restartRef = useRef<() => void>(() => undefined);
  const togglePauseRef = useRef<() => void>(() => undefined);
  const reportFailureRef = useRef<() => void>(() => undefined);
  const requestAbortRef = useRef<() => void>(() => undefined);
  const requestRetreatRefV1 = useRef<() => void>(() => undefined);
  const requestSuspendRef = useRef<() => void>(() => undefined);
  const supportExitChoiceRefV2 = useRef<(accept: boolean) => void>(() => undefined);
  const ritualAssistRefV112 = useRef<(event:RitualAssistEventV112|"abort")=>void>(()=>undefined);
  const fieldPackActionRefV112=useRef<(action:"drop"|"take",id:string)=>void>(()=>undefined);
  const hydraTargetRef = useRef<(head: HydraHead) => void>(() => undefined);
  const companionCommandRef = useRef<(id: ExpeditionMemberId, command: HuntCompanionCommand) => void>(() => undefined);
  const podCommandRef = useRef<() => void>(() => undefined);
  const wristcompPinRef = useRef<(id: string | null) => void>(() => undefined);
  const scoutTargetActionRefV4 = useRef<(request: HuntScoutTargetRequestV4) => boolean>(() => false);
  const riteMenuActionRef = useRef<(action:HuntRiteActionV77|'open'|'close'|'next-corpse')=>void>(()=>undefined);
  const dismissMissionOpeningRef = useRef<() => void>(() => undefined);
  const missionOpeningActiveRef = useRef(false);
  const openingSeenRunRef = useRef<string | null>(null);
  const inputRef = useRef<InputHub>({
    keyboardHeld: new Set(),
    touchHeld: new HuntHeldControls<Action>(),
    gamepadHeld: new Set(),
    pressed: new Set(),
    previousGamepadButtons: [],
    activeGamepadIndex: null,
    gamepadNeedsNeutral: true,
    gamepadDialogActions: [],
    pointerScreen: null,
  });
  const [ui, setUi] = useState<UiSnapshot>(EMPTY_UI);
  const [assetsReady, setAssetsReady] = useState(false);
  const [authoredAssetErrorsV1, setAuthoredAssetErrorsV1] = useState<readonly string[]>([]);
  const [surfaceShipReady, setSurfaceShipReady] = useState(false);
  const [podAssetsReady, setPodAssetsReady] = useState(false);
  const [userVariantStatus, setUserVariantStatus] = useState<"legacy" | "loading" | "modular" | "asset-error-legacy-fallback">("legacy");
  const [missionOpeningOpen, setMissionOpeningOpen] = useState(false);
  const [openingHint, setOpeningHint] = useState<FirstHuntHint | null>(null);
  const [openingGuideCollapsed, setOpeningGuideCollapsed] = useState(true);

  useEffect(()=>{
    externallyPausedRef.current=externallyPaused;
    if(externallyPaused)pauseForHostRef.current();
  },[externallyPaused]);
  // Audio observes simulation snapshots; no combat or timing depends on playback.
  useEffect(() => {
    onMusicContext?.(externallyPaused || missionOpeningOpen || ui.paused || ui.phase === "dead" || ui.phase === "finished" ? null : ui.musicContext);
  }, [onMusicContext, ui.musicContext, ui.paused, ui.phase, missionOpeningOpen, externallyPaused]);

  useEffect(() => {
    finishRef.current = onFinish;
  }, [onFinish]);
  useEffect(() => {
    boardingTerrainRefV12.current=onBoardingTerrainV12;
  }, [onBoardingTerrainV12]);

  useEffect(() => {
    nativeBoardingCallbacksRefV13.current = { onBoardingDecisionV13, onBoardingStateV13,
      onBoardingCheckpointV13, onBoardingFinishV13, onBoardingSuspendV13,
      onBoardingHuntCheckpointV14, onBoardingHuntFinishV14 };
    nativeBoardingInputRefV13.current = boardingInputV13;
  }, [onBoardingDecisionV13, onBoardingStateV13, onBoardingCheckpointV13, onBoardingFinishV13,
    onBoardingSuspendV13, onBoardingHuntCheckpointV14, onBoardingHuntFinishV14, boardingInputV13]);
  useEffect(() => {
    nativeBoardingPendingReturnRefV13.current = boardingReturnRequestV13;
    if (!boardingReturnRequestV13 || !beginBoardingReturnRefV13.current ||
        nativeBoardingRequestSeenRefV13.current === boardingReturnRequestV13.id) return;
    nativeBoardingRequestSeenRefV13.current = boardingReturnRequestV13.id;
    beginBoardingReturnRefV13.current(boardingReturnRequestV13);
  }, [boardingReturnRequestV13]);

  const hostAbortSeenRef = useRef(hostAbortRequest);
  useEffect(() => {
    if (hostAbortRequest === hostAbortSeenRef.current) return;
    hostAbortSeenRef.current = hostAbortRequest;
    requestAbortRef.current();
  }, [hostAbortRequest]);

  useEffect(() => {
    abortRef.current = onAbort;
  }, [onAbort]);

  useEffect(() => {
    customEscortRefV1.current = onCustomEscortV1;
  }, [onCustomEscortV1]);

  useEffect(() => {
    explorationProgressRef.current = onExplorationProgress;
  }, [onExplorationProgress]);

  useEffect(() => {
    heritageFieldRef.current = { route: heritageFieldRoute, read: onHeritageFieldReading };
  }, [heritageFieldRoute, onHeritageFieldReading]);

  useEffect(() => {
    persistHuntRef.current = onPersistHunt;
  }, [onPersistHunt]);

  useEffect(() => {
    suspendHuntRef.current = onSuspendHunt;
  }, [onSuspendHunt]);

  useEffect(() => {
    invalidateHuntRef.current = onInvalidateHunt;
  }, [onInvalidateHunt]);
  useEffect(() => {
    hardcoreDeathRef.current = onHardcoreDeath;
  }, [onHardcoreDeath]);

  useEffect(() => {
    resumeFailureRef.current = onResumeFailure;
  }, [onResumeFailure]);

  useEffect(() => {
    soundRef.current = onSound;
  }, [onSound]);

  const huntDialogOpen = !externallyPaused && (
    !!ui.supportExitPromptV2 ||
    (missionOpeningOpen && assetsReady) ||
    (!missionOpeningOpen && ui.paused && ui.phase !== "dead" && ui.phase !== "finished") ||
    (ui.phase === "dead" && !frozenNativeHuntV14));

  useEffect(() => {
    if (!huntDialogOpen) return;
    const dialog = huntDialogRef.current;
    const root = huntRootRef.current;
    if (!dialog || !root) return;
    const fallbackFocusTarget = canvasRef.current;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const focusableSelector =
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
    const focusables = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
    const backdrop = dialog.closest<HTMLElement>("[data-hunt-dialog-backdrop]");
    const inertTargets = [
      ...Array.from(root.children).filter(
        (child): child is HTMLElement =>
          child instanceof HTMLElement && !child.contains(backdrop),
      ),
      ...(backdrop?.parentElement
        ? Array.from(backdrop.parentElement.children).filter(
            (child): child is HTMLElement =>
              child instanceof HTMLElement && child !== backdrop,
          )
        : []),
    ];
    const newlyInert = inertTargets.filter(
      (target) => !target.hasAttribute("inert"),
    );
    newlyInert.forEach((target) => target.setAttribute("inert", ""));

    const frame = window.requestAnimationFrame(() => {
      focusables()[0]?.focus({ preventScroll: true });
    });
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const controls = focusables();
      if (controls.length === 0) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", trapFocus);
      newlyInert.forEach((target) => target.removeAttribute("inert"));
      const previous = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (previous?.isConnected) {
        previous.focus({ preventScroll: true });
      } else {
        fallbackFocusTarget?.focus({ preventScroll: true });
      }
    };
  }, [huntDialogOpen, missionOpeningOpen, ui.boardingCheckpointBlockedV13, ui.supportExitPromptV2?.intent, ui.supportExitPromptV2?.label, ui.phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    let alive = true;
    let assetsLoaded = false;
    let runtimeAppearance = appearance;
    let vocalAudio: YautjaVocalAudio | null = null;
    const makeMimicryAudioV275 = () => createMimicryAudioV275({
      createSceneAudio: () => sceneAudioFactoryRefV275.current?.() ?? null,
      createYautjaVocalAudio: () => vocalFactoryRef.current?.() ?? null,
    });
    let mimicryAudioV275 = makeMimicryAudioV275();
    const mimicryPreviewV277 = createMimicryPreviewV277({
      availableClipIds: frozenMimicryClipIdsV275,
      createSceneAudio: () => sceneAudioFactoryRefV275.current?.() ?? null,
      createYautjaVocalAudio: () => vocalFactoryRef.current?.() ?? null,
    });
    let publishedMimicryPreviewV277: Readonly<MimicryPreviewStateV277> | null = null;
    const publishMimicryPreviewV277 = (next: Readonly<MimicryPreviewStateV277>) => {
      if (publishedMimicryPreviewV277?.clipId === next.clipId && publishedMimicryPreviewV277.status === next.status) return;
      publishedMimicryPreviewV277 = next;
      setMimicryPreviewStateV277(next);
    };
    const stopMimicryPreviewV277 = () => publishMimicryPreviewV277(mimicryPreviewV277.stop());
    const stopVocals = () => { vocalAudio?.stop(); mimicryAudioV275.stop(); game.mimicryAudioEventsV275.length=0; releaseHuntFaceVoice(game); clearHunterMask(game); };
    let frameId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let lastUiPush = 0;
    let deviceScale = clamp(window.devicePixelRatio || 1, 1, 2);
    const ecologyRunSeed = encounterRun;
    const fieldMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let game = makeGameState(
      mission,
      loadout,
      inventory,
      difficulty,
      appearance,
      reducedGore,
      screenShake,
      ecologyRunSeed,
      explorationProgress,
      frozenInsertion,
      insertionRunId,
      frozenInsertionShipId,
      frozenCustomLevel,
      frozenPreyContinuityV1,
      frozenBoardingCaptivesV10,
      frozenPlayerRecoverySpeedV1,
      frozenSupportSortieV2,
      frozenFieldSupplyFlightV3,
      frozenPlayerInjuryModeV1,
      frozenPlayerTraumaEnabledV1,
      frozenReserveCaptureV2,
    );
    game.nativeBoardingV13 = frozenNativeBoardingV13;
    game.mimicryAvailableClipIdsV275 = frozenMimicryClipIdsV275;
    game.mimicryProgramV275 = resolveMimicryProgramV276({ mode: "new", profile: frozenMimicryProfileV276,
      availableClipIds: frozenMimicryClipIdsV275 });
    game.huntAccessibility=normalizeHuntAccessibilityV112(activeAccessibility);
    if (frozenHound) attachHoundV147(game, frozenHound);
    const insertionRetryCheckpointV2 = captureCheckpoint(game, "retry");
    const restoredHunt = deserializeActiveHuntCheckpoint(resumeSnapshot, frozenCustomLevel);
    const restoredRetry = deserializeActiveHuntCheckpoint(
      resumeRetryCheckpoint,
      frozenCustomLevel,
    );
    const invalidResume =
      (resumeSnapshot != null && !restoredHunt) ||
      (resumeRetryCheckpoint != null && !restoredRetry) ||
      [restoredHunt, restoredRetry].some(saved => saved && (
        (frozenReserveCaptureV2 !== undefined && (!saved.checkpoint.reserveCaptureV2 ||
          !normalizeHuntCaptureRuntimeV2(saved.checkpoint.reserveCaptureV2, frozenReserveCaptureV2))) ||
        (frozenReserveCaptureV2 === undefined && saved.checkpoint.reserveCaptureV2 !== undefined) ||
        (saved.checkpoint.playerAnatomicalTraumaV1 !== undefined && (!game.playerTraumaEnabledV1 ||
          !isPlayerAnatomicalTraumaV1(saved.checkpoint.playerAnatomicalTraumaV1, mission.id, encounterRun, game.playerInjuryModeV1))) ||
        !huntSupportCheckpointMatchesV2(game, saved.checkpoint) ||
        !fieldSupplyCheckpointMatchesV3(game, saved.checkpoint) ||
        !houndTrackingCheckpointMatchesV4(game, saved.checkpoint) ||
        !restoreHuntInsertion(saved.checkpoint.insertion, game.insertion.runId, game.world) ||
        !samePlanetInsertion(saved.checkpoint.insertion?.plan, game.insertion.plan))) ||
      (restoredHunt && !restoreRitesRuntimeV77(restoredHunt.checkpoint.huntRites,game.huntRites.runId,mission.id,
        restoredHunt.checkpoint.enemies,restoredHunt.checkpoint.elapsed,riteSourceLabelV77,{flayingToolOwned:game.flayingToolOwned,maximumSpecimens:game.harvestDepotFreeV112,harvestArmorId:game.harvestArmorIdV112,...carcassGeometryV112(game.world)})) ||
      (restoredRetry && !restoreRitesRuntimeV77(restoredRetry.checkpoint.huntRites,game.huntRites.runId,mission.id,
        restoredRetry.checkpoint.enemies,restoredRetry.checkpoint.elapsed,riteSourceLabelV77,{flayingToolOwned:game.flayingToolOwned,maximumSpecimens:game.harvestDepotFreeV112,harvestArmorId:game.harvestArmorIdV112,...carcassGeometryV112(game.world)}));
    if (restoredHunt && !invalidResume) {
      game = restoreCheckpoint(game, restoredHunt.checkpoint, "resume");
      game.mimicryProgramV275 = resolveMimicryProgramV276({ mode: "resume", profile: frozenMimicryProfileV276,
        checkpointProgram: restoredHunt.checkpoint.mimicryProgramV275, availableClipIds: frozenMimicryClipIdsV275 });
      game.nextCheckpointIndex = Math.min(
        restoredHunt.nextCheckpointIndex,
        game.checkpointPositions.length,
      );
      game.lastCheckpoint = restoredRetry?.checkpoint ?? null;
    } else if (invalidResume) {
      game.paused = true;
      window.queueMicrotask(() => resumeFailureRef.current?.());
    }
    mimicryProgramActionRefV275.current = value => {
      if (!game.paused || game.phase === "dead" || game.phase === "finished") return;
      const program = normalizeMimicryProgramV275(value, game.mimicryAvailableClipIdsV275);
      let confirmed = true;
      try { confirmed = mimicryWriterRefV276.current?.(program) ?? true; } catch { confirmed = false; }
      if (!confirmed) {
        pendingMimicryProgramRefV276.current = program;
        setMimicryPersistenceErrorV276("Enregistrement non confirmé. Les réglages actifs sont conservés ; réessaie pour mémoriser ta proposition.");
        return;
      }
      pendingMimicryProgramRefV276.current = null; setMimicryPersistenceErrorV276(null);
      game.mimicryProgramV275 = program;
      setUi(snapshot(game,mission));
    };
    mimicryDeviceActionRefV276.current = (deviceId, action) => {
      if (manageNativeHuntDeviceV276(game, deviceId, action)) mimicryAudioV275.update(mimicryAudioFrameV275());
      setUi(snapshot(game, mission));
    };
    const mimicryAudioFrameV275 = () => ({elapsedSeconds:game.elapsed,
      listener:{x:game.player.x+game.player.width/2,y:game.player.y+game.player.height*.48},
      sources:game.traps.filter(isMimicryTrapV275).map(trap=>({id:trap.id,x:trap.x,y:trap.y})),
      obstacles:[...game.world.covers.filter(cover=>!game.brokenPillarIds.has(cover.id)),
        ...game.world.platforms.filter(platform=>platform.collision === "solid").map(platform=>({...platform,protection:1}))],
      paused:game.paused,alive:game.player.health>0&&game.phase!=="dead"&&game.phase!=="finished",hidden:document.hidden,
    });
    // The presentation gate never advances the simulation. Native boarding first records its real insertion.
    // Any native/legacy resume (including a passage checkpoint) skips this briefing.
    const openingRunId = `${mission.id}:${encounterRun}`;
    let openingActive = !invalidResume && resumeSnapshot == null &&
      resumeRetryCheckpoint == null && openingSeenRunRef.current !== openingRunId;
    let openingInterruptedV14 = false;
    if (resumeSnapshot != null || resumeRetryCheckpoint != null) openingSeenRunRef.current = openingRunId;
    missionOpeningActiveRef.current = openingActive;
    setMissionOpeningOpen(openingActive);
    const mimicryPreviewFrameV277 = () => ({ nowSeconds: performance.now() / 1000,
      paused: game.paused && !openingActive && !externallyPausedRef.current &&
        !game.boardingCheckpointBlockedV13 && !game.supportExitPromptV2,
      alive: game.player.health > 0 && game.phase !== "dead" && game.phase !== "finished",
      hidden: document.hidden,
    });
    mimicryPreviewActionRefV277.current = clipId => {
      publishMimicryPreviewV277(mimicryPreviewV277.toggle(clipId, mimicryPreviewFrameV277()));
    };
    dismissMissionOpeningRef.current = () => {
      if (!openingActive || game.boardingCheckpointBlockedV13) return;
      openingActive = false;
      openingSeenRunRef.current = openingRunId;
      missionOpeningActiveRef.current = false;
      input.pressed.clear();
      input.keyboardHeld.clear();
      input.touchHeld.clear();
      input.gamepadHeld.clear();
      input.previousGamepadButtons = [];
      input.gamepadNeedsNeutral = true;
      input.gamepadDialogActions = [];
      input.houndDirectOrderV147 = null;
      input.houndLeashCommandV1 = null;
      input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
      input.gamepadHoundOrderV147 = null;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(game);
      lastTime = performance.now();
      accumulator = 0;
      // Preserve a real focus-loss pause instead of silently resuming after a blur.
      setUi(snapshot(game, mission));
      setMissionOpeningOpen(false);
    };
    let heritageFieldRecorded = false;
    const heritageFieldActive = () => !heritageFieldRecorded &&
      heritageFieldRef.current.route?.missionId === mission.id && heritageFieldRef.current.route?.stage === "travel";
    const attachHeritageField = () => {
      if (!heritageFieldActive()) return;
      const marker = heritageFieldMarkerV152(game.world);
      if (!marker) return;
      heritageFieldHuntsV152.set(game, { marker, active: heritageFieldActive, read: () => {
        const { route, read } = heritageFieldRef.current;
        if (!route || !read || !heritageFieldActive()) return { ok: false, message: "Relevé de lignée indisponible." };
        const result = read({ missionId: route.missionId, definitionId: route.definitionId });
        heritageFieldRecorded = result.ok;
        return result;
      } });
    };
    attachHeritageField();
    const guideEnabled = firstHuntGuideEnabled && mission.id === "jungle-vey";
    let guideLearning = createFirstHuntLearning(firstHuntObservation(game), Boolean(restoredHunt));
    setOpeningHint(guideEnabled ? firstHuntHint(guideLearning) : null);
    let lastExplorationKey = JSON.stringify(normalizeExplorationProgress(explorationProgress));
    const emitExploration = () => {
      if (frozenCustomLevel || !isExplorationMission(mission.id)) return;
      const key = JSON.stringify(game.exploration);
      if (key === lastExplorationKey) return;
      lastExplorationKey = key;
      explorationProgressRef.current?.(normalizeExplorationProgress(game.exploration));
    };
    let lastPersistedElapsed = game.elapsed;
    let lastRitePersistenceKey = ritePersistenceKeyV77(game.huntRites);
    let lastPersistedWristcomp = game.wristcomp;
    let lastPodPersistenceKey = huntPodRecoveryPersistenceKey(game.insertion.podRecovery);
    let lastMedicompPersistenceKey = medicompPersistenceKey(game.player);
    let lastPersistedCheckpointIndex = game.nextCheckpointIndex;
    const assets = createEmptyHunterAssetBank();
    const input = inputRef.current;
    input.accessibility=normalizeHuntAccessibilityV112(activeAccessibility);
    input.holdTogglesV112=stepHoldTogglesV112(undefined,{up:false,aim:false},true);
    input.ritualAssistEventV112=null;
    input.keyboardHeld.clear();
    input.touchHeld.clear();
    input.gamepadHeld.clear();
    input.pressed.clear();
    input.houndDirectOrderV147 = null;
    input.houndLeashCommandV1 = null;
    input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
    input.previousGamepadButtons = [];
    input.activeGamepadIndex = null;
    input.gamepadNeedsNeutral = true;
    input.gamepadDialogActions = [];
    input.pointerScreen = null;
    setAssetsReady(false);
    setAuthoredAssetErrorsV1([]);
    setUserVariantStatus(normalizeUserHunterVariant(appearance.userVariant) ? "loading" : "legacy");
    setSurfaceShipReady(false);
    setUi(snapshot(game, mission));

    const resize = () => {
      deviceScale = clamp(window.devicePixelRatio || 1, 1, 2);
      const width = Math.round(VIEW_WIDTH * deviceScale);
      const height = Math.round(VIEW_HEIGHT * deviceScale);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const loadTasks: Promise<void>[] = [];
    const queueImage = (
      path: string,
      assign: (image: HTMLImageElement | null) => void,
    ) => {
      loadTasks.push(
        loadImage(path).then((image) => {
          if (alive) assign(image);
        }),
      );
    };
    const queueAccessoryImage = (
      morph: HunterAppearance["bodyMorphId"], path: string,
      assign: (image: HTMLImageElement | null) => void,
    ) => {
      loadTasks.push(loadHunterNativeAccessory(morph, path, loadImage).then(image => {
        if (alive) assign(image);
      }));
    };
    queueHuntEffectsV209(mission.id, assets.huntEffectsV209, queueImage);
    if (!reducedGore) queueImage("/game/rituals/v270/flayed-human.png", image => { assets.flayedHumanV270 = image; });
    if (!reducedGore) queueImage("/game/rituals/v270/human-skull.png", image => { assets.humanSkullV270 = image; });
    const environmentPropLoads = new Map<string, Promise<void>>();
    const worldScreenLayout = worldScreensFor(mission.id);
    let lastEnvironmentPreloadScreenId = "";
    const preloadEnvironmentAroundScreen = (screenId: string) => {
      // Named scenes load their declared backdrop/actors/props below; their
      // geometry never draws the host campaign's sector prop assignments.
      if (game.customLevel?.authoredScene) return;
      if (lastEnvironmentPreloadScreenId === screenId) return;
      lastEnvironmentPreloadScreenId = screenId;
      const activeIndex = worldScreenLayout.screens.findIndex(
        (screen) => screen.id === screenId,
      );
      if (activeIndex < 0) return;
      const sectors = worldScreenLayout.screens.slice(
        Math.max(0, activeIndex - 1),
        Math.min(worldScreenLayout.screens.length, activeIndex + 2),
      );
      for (const sector of sectors) {
        for (const url of environmentPropRuntimeUrlsForSector(
          mission.id,
          sector.id,
          encounterRun,
        )) {
          if (
            Object.hasOwn(assets.environmentProps, url) ||
            environmentPropLoads.has(url)
          ) {
            continue;
          }
          const pending = loadImage(url).then((image) => {
            if (alive) assets.environmentProps[url] = image;
          });
          environmentPropLoads.set(url, pending);
        }
      }
    };
    preloadEnvironmentAroundScreen(game.worldScreenId);
    if (mission.id === "volcano-bad-blood") {
      queueImage("/game/interface/v208/campaign-signals/chiffres-purge.webp", image => { assets.purgeGlyphAtlas = image; });
    }
    if (frozenNativeBoardingV13) {
      const hasAuthoredCaptive = frozenBoardingCaptivesV10.some(actor =>
        actor.id === "barge-ecorcheuse-captive-01" && actor.origin === "project-original");
      for (const url of [...boardingArtRuntimeUrlsV16(hasAuthoredCaptive), ...boardingArtRuntimeUrlsV17(hasAuthoredCaptive)]) {
        queueImage(url, image => { assets.environmentProps[url] = image; });
      }
    }
    if (mission.id === "volcano-bad-blood" && CINDER_FALLEN_HUNTER_MARKER_V19) {
      const { runtimeUrl } = CINDER_FALLEN_HUNTER_MARKER_V19;
      queueImage(runtimeUrl, (image) => { assets.environmentProps[runtimeUrl] = image; });
    }

    // Reuse the exact available V15 cutout for extraction and hand carry.
    const campaignTrophyVisual = trophyHuntVisualForDefinitionId(mission.trophy.id);
    if (campaignTrophyVisual) {
      queueImage(campaignTrophyVisual.runtimeUrl, (image) => {
        assets.campaignTrophies[campaignTrophyVisual.definitionId] = image;
      });
    }

    if (frozenHound) {
      queueImage(FIELD_HOUND_SPRITE_V147, image => { assets.houndPortraitV147 ??= image; });
      const catalogueId = frozenHound.catalogueId ?? (frozenHound.id === BRECHE_HOUND_ID_V147 ? null : frozenHound.id);
      const visual = houndCatalogueEntryV147(catalogueId);
      if (visual) queueImage(visual.imagePath, image => {
        if (image?.naturalWidth === visual.width && image.naturalHeight === visual.height) {
          assets.houndPortraitV147 = image;
          assets.houndPortraitEntryV147 = visual;
        }
      });
    }

    queueImage(backgroundPath(mission), (image) => {
      assets.background = image;
    });
    if (!mission.presentation) {
      queueImage(
        "/game/assets/v2/environments/jungle/layers/far-lake.webp",
        (image) => {
          assets.farLake = image;
        },
      );
    }

    function queueCoveredHead(look: HunterAppearance, bank: AssetBank) {
      if (!look.biomaskId) return;
      const open = hunterBodyPartPath(look.bodyMorphId, "head", look.headStyleId);
      const covered = hunterBodyPartPath(look.bodyMorphId, "head", look.headStyleId, look.biomaskId);
      if (covered !== open) queueImage(covered, image => { bank.hunterCoveredHead = image; });
    }
    queueCoveredHead(appearance, assets);
    queueProducedArsenalRuntime(appearance, loadout, assets, queueImage);
    assets.huntSupportV1 = {};
    const scoutKindsV1 = new Set<HuntScoutKindV1>(Object.values(game.player.weaponMechanics?.scoutsV1 ?? {})
      .filter((scout): scout is HuntScoutStateV1 => !!scout && scout.phase !== "spent" && scout.phase !== "docked")
      .map(scout => scout.kind));
    const equippedScoutV1 = loadout.weaponIds.includes("recon-drone") ? selectedHuntScoutKindV1(appearance) : null;
    if (equippedScoutV1) scoutKindsV1.add(equippedScoutV1);
    const houndPrefixV1 = frozenHound?.catalogueId === "tracker-hound-2010" ? "tracker-hound-2010-"
      : frozenHound?.catalogueId === "user-preddog-2018" ? "assassin-hound-2018-" : null;
    for (const sprite of HUNT_SUPPORT_ART_V1) {
      const needed = scoutKindsV1.has("falconer-drone") && sprite.id.startsWith("falconer-")
        || scoutKindsV1.has("witch-scout-drone-phg") && sprite.id === "witch-scout-drone-phg"
        || scoutKindsV1.has("clan-wing-scout-original") && sprite.id.startsWith("clan-wing-")
        || !!houndPrefixV1 && sprite.id.startsWith(houndPrefixV1)
        || !!frozenHound && /^(chain-|hound-collar)/.test(sprite.id)
        || loadout.gearIds.includes("wolf-trace-syringe") && sprite.id === "wolf-trace-syringe"
        || loadout.gearIds.includes("wolf-cleaner") && sprite.id === "wolf-cleaner";
      if (needed) queueImage(sprite.src, image => {
        assets.huntSupportV1![sprite.id] = image?.naturalWidth === sprite.width && image.naturalHeight === sprite.height ? image : null;
      });
    }
    queueUserHunterVariantRuntime(appearance, assets, queueImage);
    queueImage(hunterBodyFullPath(appearance.bodyMorphId), (image) => {
      assets.hunterBodyFull = image;
    });
    for (const partId of HUNTER_BODY_PART_IDS) {
      queueImage(
        hunterBodyPartPath(appearance.bodyMorphId, partId, appearance.headStyleId),
        (image) => {
          assets.hunterBodyParts[partId] = image;
        },
      );
      if (hunterBodyPartHasNet(appearance.bodyMorphId, partId)) {
        queueImage(
          hunterNetPartPath(appearance.bodyMorphId, partId),
          (image) => {
            assets.hunterNetParts[partId] = image;
          },
        );
      }
    }
    queueImage(hunterDreadPath(appearance.dreadStyleId), (image) => {
      assets.hunterDreads = image;
    });
    if (appearance.biomaskId) {
      queueImage(hunterMaskRigPath(appearance.biomaskId), (image) => {
        assets.hunterMask = image;
      });
    }

    if (game.insertion.plan.method === 'ship' && game.insertionShipId) {
      queueImage(shipProfileAssetPath(game.insertionShipId), image => { assets.insertionShip = image; });
    }
    if (game.insertion.podRecovery) {
      const podArt = { hull: null, hatchInterior: null, core: null, pressure: null, scorch: null,
        fragment: null, vapor: null } as NonNullable<AssetBank['insertionPod']>;
      assets.insertionPod = podArt;
      queueImage(wolfCastleRuntimeAsset(PLANET_ARRIVAL_ART.podGround), image => { podArt.hull = image; });
      queueImage(ARRIVAL_COMPLETION_ART.podDoorInterior, image => { podArt.hatchInterior = image; });
      for (const key of Object.keys(POD_DESTRUCTION_ART) as (keyof typeof POD_DESTRUCTION_ART)[]) {
        queueImage(POD_DESTRUCTION_ART[key], image => { podArt[key] = image; });
      }
    }
    // Each original campaign companion owns its anatomy/armor bank. Sharing the
    // player's appearance would turn a save or equipment change into an identity swap.
    assets.insertionCompanions = {};
    for (const member of game.insertion.companions) {
      const base = expeditionMemberAppearance(member.id);
      const look = acolyteBracerAppearanceV24(companionWardrobeAppearanceV21(base,
        isOriginalYautjaWardrobeEligibleV21(member.id)
          ? companionWardrobeForV21({ wardrobesV21: frozenCompanionWardrobesV21 }, member.id) : null),
        frozenCompanionBracersV24.find(record=>record.memberId===member.id));
      const kit = expeditionMemberLoadout(member.id);
      const bank: AssetBank = { ...assets, insertionCompanions: undefined, hunterBodyFull: null, hunterCoveredHead: null, hunterMask: null, hunterDreads: null,
        hunterBodyParts: { ...assets.hunterBodyParts }, hunterNetParts: { ...assets.hunterNetParts },
        hunterArmor: { ...assets.hunterArmor }, hunterGauntlet: { base: null, lid: null },
        hunterPlasma: { ...assets.hunterPlasma }, hunterWristblades: { ...assets.hunterWristblades },
        hunterProducedArsenal: {}, hunterUserVariants: {}, hunterWeapons: { ...assets.hunterWeapons }, hunterGear: { ...assets.hunterGear } };
      assets.insertionCompanions[member.id] = { appearance: look, loadout: kit, assets: bank };
      queueProducedArsenalRuntime(look, kit, bank, queueImage);
      queueUserHunterVariantRuntime(look, bank, queueImage);
      queueCoveredHead(look, bank);
      queueImage(hunterBodyFullPath(look.bodyMorphId), image => { bank.hunterBodyFull = image; });
      for (const partId of HUNTER_BODY_PART_IDS) {
        queueImage(hunterBodyPartPath(look.bodyMorphId, partId, look.headStyleId), image => { bank.hunterBodyParts[partId] = image; });
        if (hunterBodyPartHasNet(look.bodyMorphId, partId))
          queueImage(hunterNetPartPath(look.bodyMorphId, partId), image => { bank.hunterNetParts[partId] = image; });
      }
      queueImage(hunterDreadPath(look.dreadStyleId), image => { bank.hunterDreads = image; });
      if (look.biomaskId) queueImage(hunterMaskRigPath(look.biomaskId), image => { bank.hunterMask = image; });
      const paths: Record<HunterArmorAssetId, string> = {
        chest: hunterNativeArmorAsset(look.bodyMorphId, hunterArmorPlate(look, "chest")).src,
        shoulder: hunterNativeArmorAsset(look.bodyMorphId, hunterArmorPlate(look, "shoulder")).src,
        belt: hunterNativeArmorAsset(look.bodyMorphId, "belt").src, bracer: hunterNativeArmorAsset(look.bodyMorphId, "bracer").src,
        thigh: hunterNativeArmorAsset(look.bodyMorphId, "thigh").src, knee: hunterNativeArmorAsset(look.bodyMorphId, "knee").src,
        thighLower: hunterNativeArmorAsset(look.bodyMorphId, "thigh-lower").src, shin: hunterNativeArmorAsset(look.bodyMorphId, "shin").src,
        thighLowerBack: hunterNativeArmorAsset(look.bodyMorphId, "thigh-lower", "back").src,
        shinBack: hunterNativeArmorAsset(look.bodyMorphId, "shin", "back").src };
      for (const [part, path] of Object.entries(paths) as [HunterArmorAssetId, string][])
        queueImage(path, image => { bank.hunterArmor[part] = image; });
      for (const [part, path] of Object.entries(HUNTER_EQUIPMENT_V3.gauntlet) as [HunterGauntletAssetId, string][])
        queueAccessoryImage(look.bodyMorphId, path, image => { bank.hunterGauntlet[part] = image; });
      for (const [part, path] of Object.entries(HUNTER_EQUIPMENT_V3.plasma))
        if (part !== "laser") queueAccessoryImage(look.bodyMorphId, path, image => { bank.hunterPlasma[part as HunterPlasmaAssetId] = image; });
      for (const [part, path] of Object.entries(HUNTER_EQUIPMENT_V3.wristblades) as [HunterWristbladeAssetId, string][])
        queueAccessoryImage(look.bodyMorphId, path, image => { bank.hunterWristblades[part] = image; });
      for (const weapon of ['combistick', 'combistick-folded'] as const)
        queueImage(hunterRegisteredAssetPath('weapons', weapon), image => { bank.hunterWeapons[weapon] = image; });
      for (const gear of kit.gearIds)
        queueImage(hunterRegisteredAssetPath('gear', gear), image => { bank.hunterGear[gear] = image; });
    }

    const armorPaths: Record<HunterArmorAssetId, string> = {
      chest: hunterNativeArmorAsset(appearance.bodyMorphId, hunterArmorPlate(appearance, "chest")).src,
      shoulder: hunterNativeArmorAsset(appearance.bodyMorphId, hunterArmorPlate(appearance, "shoulder")).src,
      belt: hunterNativeArmorAsset(appearance.bodyMorphId, "belt").src,
      bracer: hunterNativeArmorAsset(appearance.bodyMorphId, "bracer").src,
      thigh: hunterNativeArmorAsset(appearance.bodyMorphId, "thigh").src,
      knee: hunterNativeArmorAsset(appearance.bodyMorphId, "knee").src,
      thighLower: hunterNativeArmorAsset(appearance.bodyMorphId, "thigh-lower").src,
      shin: hunterNativeArmorAsset(appearance.bodyMorphId, "shin").src,
      thighLowerBack: hunterNativeArmorAsset(appearance.bodyMorphId, "thigh-lower", "back").src,
      shinBack: hunterNativeArmorAsset(appearance.bodyMorphId, "shin", "back").src,
    };
    for (const [moduleId, path] of Object.entries(armorPaths) as Array<
      [HunterArmorAssetId, string]
    >) {
      queueImage(path, (image) => {
        assets.hunterArmor[moduleId] = image;
      });
    }

    for (const [moduleId, path] of Object.entries(HUNTER_EQUIPMENT_V3.plasma) as Array<
      [keyof typeof HUNTER_EQUIPMENT_V3.plasma, string]
    >) {
      if (moduleId === "laser") continue;
      queueAccessoryImage(appearance.bodyMorphId, path, (image) => {
        assets.hunterPlasma[moduleId] = image;
      });
    }
    const gauntletColors = gauntletRigColorsV139(appearance);
    for (const [moduleId, legacyPath] of Object.entries(
      HUNTER_EQUIPMENT_V3.gauntlet,
    ) as Array<[HunterGauntletAssetId, string]>) {
      // Draws the same registered source as HunterRigPreview. Only a missing
      // image falls back to the V3 generic; never mutate PlayerState / stats.
      loadTasks.push(
        loadGauntletRigPartV141(gauntletVisualId,moduleId,
          source => loadHunterNativeAccessory(appearance.bodyMorphId, source, loadImage), legacyPath, gauntletColors)
          .then(image=>{if(alive) assets.hunterGauntlet[moduleId]=image;}),
      );
    }
    for (const [moduleId, path] of Object.entries(
      HUNTER_EQUIPMENT_V3.wristblades,
    ) as Array<[HunterWristbladeAssetId, string]>) {
      queueAccessoryImage(appearance.bodyMorphId, path, (image) => {
        assets.hunterWristblades[moduleId] = image;
      });
    }

    for (const slotIndex of [0, 1] as const) {
      const handWeaponId = selectedHandWeapon(loadout, slotIndex);
      if (!handWeaponId) continue;
      if (handWeaponId === "yautja-bow") {
        queueImage(
          hunterRegisteredAssetPath("weapons", "arrow"),
          (image) => {
            assets.hunterWeapons.arrow = image;
          },
        );
      }
      if (selectedProducedArsenal(appearance, handWeaponId)) continue;
      if (handWeaponId !== "combistick" && handWeaponId !== "smart-disc" && handWeaponId !== "yautja-bow") continue;
      queueImage(
        hunterRegisteredAssetPath("weapons", handWeaponId),
        (image) => {
          assets.hunterWeapons[handWeaponId] = image;
        },
      );
      if (handWeaponId === "combistick") {
        queueImage(
          hunterRegisteredAssetPath("weapons", "combistick-folded"),
          (image) => {
            assets.hunterWeapons["combistick-folded"] = image;
          },
        );
      }
    }
    if (mission.id === ICE_MISSION_ID) {
      for (const key of ["ice", "metal", "relay"] as const) {
        queueImage(ICE_REGION_TEXTURE_PATHS[key], image => { assets.iceRegionTextures[key] = image; });
      }
    }
    if (isExpansionExplorationMission(mission.id)) {
      for (const key of ["module", "bindings"] as const) {
        queueImage(EXPANSION_DEVICE_TEXTURE_PATHS[key], image => { assets.expansionDeviceTextures[key] = image; });
      }
    }
    if (mission.id === PILOT_MISSION_ID) {
      queueImage("/game/assets/v3/actors/yautja/hunter/gear/motion-sensor.webp", image => { assets.pilotModule = image; });
    }
    for (const gearId of loadout.gearIds) {
      if (isFieldGadgetV1(gearId)) continue; // Real PNGs are queued by the support/produced art loaders.
      queueImage(
        hunterRegisteredAssetPath("gear", gearId),
        (image) => {
          assets.hunterGear[gearId] = image;
        },
      );
    }
    for (const trophyId of HUNTER_TROPHY_VISUAL_IDS) {
      queueImage(
        hunterRegisteredAssetPath("trophies", trophyId),
        (image) => {
          assets.hunterTrophies[trophyId] = image;
        },
      );
    }
    const environmentAssets: Array<
      [string, (image: HTMLImageElement | null) => void]
    > = [
      [
        "/game/props/v4/tree-trunk.png",
        (image) => {
          assets.treeTrunk = image;
        },
      ],
      [
        "/game/assets/v2/environments/jungle/climbables/vine-ladder.webp",
        (image) => {
          assets.vineLadder = image;
        },
      ],
      [
        "/game/props/v4/root-platform.png",
        (image) => {
          assets.platformRoot = image;
        },
      ],
      [
        "/game/props/v4/ruin-platform.png",
        (image) => {
          assets.platformStone = image;
        },
      ],
      [
        "/game/props/v4/crown-platform.png",
        (image) => {
          assets.platformCrown = image;
        },
      ],
      [
        "/game/props/v4/expedition-platform.png",
        (image) => {
          assets.platformExpedition = image;
        },
      ],
      [
        "/game/props/v4/foreground-ferns.png",
        (image) => {
          assets.foregroundFerns = image;
        },
      ],
      [
        "/game/sprites/mercenary.webp",
        (image) => {
          assets.mercenary = image;
        },
      ],
      [
        "/game/sprites/cryostalker.webp",
        (image) => {
          assets.cryostalker = image;
        },
      ],
      [
        "/game/sprites/bad-blood.webp",
        (image) => {
          assets.badBlood = image;
        },
      ],
      [
        "/game/sprites/v6/ships-atlas.png",
        (image) => {
          assets.shipsAtlas = image;
        },
      ],
      [
        "/game/sprites/v6/prey-atlas.png",
        (image) => {
          assets.preyAtlas = image;
        },
      ],
      [
        "/game/sprites/v6/masks-trophies-atlas.png",
        (image) => {
          assets.masksTrophiesAtlas = image;
        },
      ],
      [
        "/game/sprites/v6/ranks-lasers-atlas.png",
        (image) => {
          assets.ranksLasersAtlas = image;
        },
      ],
    ];
    for (const [path, assign] of environmentAssets) {
      queueImage(path, assign);
    }
    for (const spriteId of ENEMY_V4_SPRITE_IDS) {
      queueImage(`/game/sprites/v4/${spriteId}.png`, (image) => {
        assets.enemyV4[spriteId] = image;
      });
    }
    const queuedEnemyTrophyIds = new Set<string>();
    const queueEnemyTrophy = (enemyId: string, initialLoad = true) => {
      const trophy = enemyTrophyGameplayForEnemyId(enemyId);
      if (!trophy || queuedEnemyTrophyIds.has(trophy.id)) return;
      queuedEnemyTrophyIds.add(trophy.id);
      const task = loadImage(trophy.runtimeUrl).then((image) => {
        if (alive) assets.enemyTrophies[trophy.id] = image;
      });
      if (initialLoad) loadTasks.push(task);
    };
    let observedTrophyDrops: readonly RegularTrophyDrop[] | undefined;
    let observedTrophyDropCount = 0;
    const preloadFieldTrophyDrops = (initialLoad = false) => {
      const drops = game.regularTrophyDrops;
      if (drops === observedTrophyDrops && drops.length === observedTrophyDropCount) return;
      observedTrophyDrops = drops;
      observedTrophyDropCount = drops.length;
      for (const drop of drops) {
        if (!drop.collected) queueEnemyTrophy(drop.sourceEnemyId, initialLoad);
      }
    };
    if (game.ecologyDeck.length === 0) {
      for (const enemyId of enemyV7IdsForMission(mission.id)) {
        queueImage(ENEMY_V7_BY_ID[enemyId].sheetPath, (image) => {
          assets.enemyV7[enemyId] = image;
        });
        queueEnemyTrophy(enemyId);
      }
    }
    const plannedRegularSpawns = mission.enemyWaves.reduce(
      (total, wave) => total + wave.count,
      0,
    );
    const ecologyAssetIds = new Set(
      game.ecologyDeck
        .slice(0, plannedRegularSpawns)
        .map((enemy) => enemy.id),
    );
    if (game.reserveCaptureV2) {
      const captureProfile = reserveCaptureDefinitionV2(game.reserveCaptureV2.config.profileSource, game.reserveCaptureV2.config.profileDefinitionId)!;
      queueImage(captureProfile.art.src, image => {
        assets.reserveCaptureArtV2 = image;
        if (captureProfile.source === 'hunt-ecology-v8') assets.enemyV8[captureProfile.definitionId] = image;
        if (captureProfile.source === 'hunt-legacy-v7') assets.enemyV7[captureProfile.definitionId as EnemyV7Id] = image;
      });
    }
    if (mission.id === "swamp-hydra") {
      queueImage(ADULT_HYDRA_ATLAS, image => { assets.adultHydra = image; });
    }
    const v8BossAssetId = ECOLOGY_V8_BOSS_ENEMY_IDS[mission.id];
    if (v8BossAssetId) ecologyAssetIds.add(v8BossAssetId);
    // Hosted level: its declared wave species, boss species and backdrop panorama.
    const hostedRoster = game.customLevel?.roster;
    for (const speciesId of Object.values(hostedRoster?.waveSpecies ?? {})) ecologyAssetIds.add(speciesId);
    if (hostedRoster?.bossSpecies) ecologyAssetIds.add(hostedRoster.bossSpecies);
    const fixturePathsV5 = new Set(
      game.customLevel?.shipInterior?.fixtures.map(item => shipBoardingFixtureArtV5(item.kind)?.path)
        .filter((path): path is string => !!path) ?? [],
    );
    if (fixturePathsV5.size) {
      assets.shipBoardingInteriorV5 = {};
      for (const path of fixturePathsV5) {
        queueImage(path, image => {
          if (assets.shipBoardingInteriorV5) assets.shipBoardingInteriorV5[path] = image;
        });
      }
    }
    const hostedBackdropImage = game.customLevel?.backdrop?.image;
    if (hostedBackdropImage) {
      queueImage(hostedBackdropImage, (image) => {
        assets.customBackdropV1 = image;
      });
    }
    const authoredSpritesV1 = game.customLevel?.authoredScene ? huntAuthoredAssetsV1(game.customLevel.authoredScene) : [];
    if (authoredSpritesV1.length) {
      assets.authoredSpritesV1 = {};
      for (const sprite of authoredSpritesV1) queueImage(sprite.src, image => {
        assets.authoredSpritesV1![sprite.src] = image?.naturalWidth === sprite.width && image.naturalHeight === sprite.height ? image : null;
      });
    }
    for (const enemyId of ecologyAssetIds) {
      const enemy = ecologyV8EnemyForId(enemyId);
      if (!enemy) continue;
      queueImage(enemy.sheetPath, (image) => {
        assets.enemyV8[enemy.id] = image;
      });
      queueEnemyTrophy(enemy.id);
    }
    preloadFieldTrophyDrops(true);
    Promise.all(loadTasks).then(() => {
      if (alive) {
        const missing = authoredSpritesV1.filter(sprite => !assets.authoredSpritesV1?.[sprite.src]).map(sprite => sprite.src);
        if (missing.length) {
          game.paused = true; assetsLoaded = false;
          setAuthoredAssetErrorsV1(missing);
          setUi(snapshot(game, mission));
          return;
        }
        runtimeAppearance = hunterAppearanceForLoadedVariant(appearance, assets);
        game.fieldWorkAppearanceV270 = runtimeAppearance;
        // A restored checkpoint cannot wear a mask absent from the loaded appearance.
        if (!hunterAppearanceHasMask(runtimeAppearance)) game.player.maskOn = false;
        input.pressed.clear(); input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
        input.gamepadNeedsNeutral = true;
        interruptPredatorLeap(game);
        assetsLoaded = true;
        lastTime = performance.now();
        accumulator = 0;
        setAssetsReady(true);
        const replacesBackpack = feralBackpackSelectedV253(appearance);
        const selectedUserParts = userHunterVariantParts(appearance).filter(part => !replacesBackpack || part.slot !== "backpack");
        setUserVariantStatus(selectedUserParts.length ? selectedUserParts.every(part => assets.hunterUserVariants[part.id])
          ? "modular" : "asset-error-legacy-fallback" : "legacy");
        setSurfaceShipReady(Boolean(assets.insertionShip));
        setPodAssetsReady(Boolean(assets.insertionPod && Object.values(assets.insertionPod).every(Boolean)));
      }
    });

    const restart = () => {
      if (frozenReserveCaptureV2) return;
      // V155: a Hardcore death is final; the retry and relay are never offered.
      if (hardcoreHunt && game.phase === "dead") return;
      if (game.boardingReturnV13 || boardingNativeHuntLifecycleV14.has(game)) return;
      if (game.customLevel?.authoredScene) game.lastCheckpoint = null;
      const retryFromCheckpoint = Boolean(game.lastCheckpoint);
      stopMimicryPreviewV277();
      mimicryAudioV275.dispose();mimicryAudioV275=makeMimicryAudioV275();
      const previousMimicryProgramV275=game.mimicryProgramV275;
      const houndBeforeRetry = game.houndFieldV147;
      const visitedBeforeRetry = game.visitedScreenIds;
      const explorationBeforeRetry = game.exploration;
      const anatomicalTraumaBeforeRetryV1 = game.playerAnatomicalTraumaV1;
      game = game.lastCheckpoint
        ? restoreCheckpoint(game, game.lastCheckpoint)
        : makeGameState(
            mission,
            loadout,
            inventory,
            difficulty,
            appearance,
            reducedGore,
            screenShake,
            ecologyRunSeed,
            explorationBeforeRetry,
            game.insertion.plan,
            game.insertionRunId,
            game.insertionShipId,
            game.customLevel,
            frozenPreyContinuityV1,
            frozenBoardingCaptivesV10,
            frozenPlayerRecoverySpeedV1,
            frozenSupportSortieV2,
            frozenFieldSupplyFlightV3,
            frozenPlayerInjuryModeV1,
            frozenPlayerTraumaEnabledV1,
            frozenReserveCaptureV2,
          );
      game.mimicryAvailableClipIdsV275=frozenMimicryClipIdsV275;
      game.mimicryProgramV275 = resolveMimicryProgramV276({ mode: "retry", profile: frozenMimicryProfileV276,
        currentProgram: previousMimicryProgramV275, checkpointProgram: game.mimicryProgramV275,
        availableClipIds: frozenMimicryClipIdsV275 });
      if (anatomicalTraumaBeforeRetryV1) {
        game.playerAnatomicalTraumaV1 = { ...anatomicalTraumaBeforeRetryV1 };
        game.secondWindUsed = true;
      }
      game.nativeBoardingV13 = frozenNativeBoardingV13;
      attachNativeBoardingPersistenceV13();
      nativeDecisionNotifiedV13 = false;
      if (!retryFromCheckpoint && frozenHound) {
        attachHoundV147(game, frozenHound);
        if (game.houndFieldV147 && houndBeforeRetry) {
          game.houndFieldV147 = retainHoundInjuryV147(game.houndFieldV147, houndBeforeRetry);
        }
      }
      if(input.accessibility){
        game.huntAccessibility=input.accessibility;
        game.ritualAssistV112=freshRitualAssistV112();
        input.holdTogglesV112=stepHoldTogglesV112(input.holdTogglesV112,{up:false,aim:false},true);
      }
      if (!hunterAppearanceHasMask(runtimeAppearance)) game.player.maskOn = false;
      game.fieldWorkAppearanceV270 = runtimeAppearance;
      attachHeritageField();
      guideLearning = createFirstHuntLearning(firstHuntObservation(game), retryFromCheckpoint);
      setOpeningHint(guideEnabled ? firstHuntHint(guideLearning) : null);
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(game);
      game.visitedScreenIds = discoverWorldScreen(
        mission.id,
        [...visitedBeforeRetry, ...game.visitedScreenIds],
        game.player.x + game.player.width / 2,
      );
      lastTime = performance.now();
      accumulator = 0;
      input.pressed.clear();
      input.houndDirectOrderV147 = null;
      input.houndLeashCommandV1 = null;
      input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
      input.keyboardHeld.clear();
      input.touchHeld.clear();
      input.gamepadHeld.clear();
      input.previousGamepadButtons = [];
      input.gamepadNeedsNeutral = true;
      input.gamepadDialogActions = [];
      setUi(snapshot(game, mission));
      lastObservedPhase = game.phase;
      lastPersistedElapsed = game.elapsed;
      lastPersistedCheckpointIndex = game.nextCheckpointIndex;
      emitPersistence(persistHuntRef.current);
    };
    restartRef.current = restart;
    let lastObservedPaused = game.paused;
    let lastObservedPhase = game.phase;
    let lastCapturePersistenceKeyV2 = '';
    const capturePersistenceKeyV2 = () => game.reserveCaptureV2 ? JSON.stringify([game.reserveCaptureV2, game.dropShip?.phase ?? null,
      game.arsenal.sequence, game.arsenal.recoveredDevicesV276 ?? []]) : '';
    let nativeDecisionNotifiedV13 = false;
    const attachNativeBoardingPersistenceV13 = () => {
      if (!game.nativeBoardingV13) return;
      if (frozenNativeHuntV14 && !invalidResume) attachBoardingNativeHuntLifecycleV14(game, payload => {
        const accepted = nativeBoardingCallbacksRefV13.current.onBoardingHuntCheckpointV14?.(payload) === true;
        if (accepted) {
          lastRitePersistenceKey = ritePersistenceKeyV77(game.huntRites);
          lastPersistedWristcomp = game.wristcomp;
          lastPodPersistenceKey = huntPodRecoveryPersistenceKey(game.insertion.podRecovery);
          lastMedicompPersistenceKey = medicompPersistenceKey(game.player);
          lastPersistedElapsed = game.elapsed;
          lastPersistedCheckpointIndex = game.nextCheckpointIndex;
        }
        return accepted;
      }, report => {
        (nativeBoardingCallbacksRefV13.current.onBoardingHuntFinishV14 ?? finishRef.current)(report);
      });
      boardingNativePersistenceV13.set(game, () => {
        const session = game.boardingReturnV13;
        if (!session) return checkpointBoardingNativeHuntV14(game, true);
        const payload = persistencePayloadFor(game);
        if (!payload) return false;
        const accepted = nativeBoardingCallbacksRefV13.current.onBoardingCheckpointV13?.(payload, session) !== false;
        if (accepted) {
          lastPersistedElapsed = game.elapsed;
          lastPersistedCheckpointIndex = game.nextCheckpointIndex;
        }
        return accepted;
      });
    };
    attachNativeBoardingPersistenceV13();
    const publishNativeDecisionV13 = () => {
      const session = game.boardingReturnV13;
      if (session?.phase !== "decision" || nativeDecisionNotifiedV13) return;
      const persistence = persistencePayloadFor(game);
      if (!persistence) return;
      nativeDecisionNotifiedV13 = true;
      input.pressed.clear(); input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true; input.gamepadDialogActions.length = 0;
      nativeBoardingCallbacksRefV13.current.onBoardingDecisionV13?.({
        report: boardingDecisionReportV13(game, mission, difficulty), persistence,
      });
      nativeBoardingCallbacksRefV13.current.onBoardingStateV13?.(session, game.paused);
      setUi(snapshot(game, mission));
    };
    beginBoardingReturnRefV13.current = request => {
      if (externallyPausedRef.current && game.boardingReturnV13?.phase !== "decision") return;
      const accepted = beginBoardingReturnV13(game, request);
      input.pressed.clear(); input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true; input.gamepadDialogActions.length = 0;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      game.plasmaLock = null;
      lastTime = performance.now(); accumulator = 0;
      if (!accepted) announce(game, "Le départ attend un point de reprise confirmé. Réessaie ton choix.", 6, "tactical");
      if (game.boardingReturnV13) nativeBoardingCallbacksRefV13.current.onBoardingStateV13?.(game.boardingReturnV13, game.paused);
      setUi(snapshot(game, mission));
    };
    retryBoardingCheckpointRefV13.current = () => {
      const accepted = retryBoardingNativeCheckpointV13(game);
      if (accepted && openingActive && !openingInterruptedV14) {
        game.paused = false;
        lastObservedPaused = false;
      }
      input.pressed.clear(); input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true; input.gamepadDialogActions.length = 0;
      if (game.boardingReturnV13) nativeBoardingCallbacksRefV13.current.onBoardingStateV13?.(game.boardingReturnV13, game.paused);
      setUi(snapshot(game, mission));
    };
    const emitPersistence = (
      handler: ((payload: HuntPersistencePayload) => void | boolean) | undefined,
    ) => {
      emitExploration();
      if (game.boardingReturnV13 || boardingNativeHuntLifecycleV14.has(game)) {
        if (game.phase === "dead" || game.phase === "finished") return;
        if (game.boardingCheckpointBlockedV13) return;
        if (boardingNativePersistenceV13.get(game)?.() === false) {
          game.boardingCheckpointBlockedV13 = true;
          game.paused = true;
          announce(game, "Point de reprise refusé. Réessaie l'enregistrement avant de reprendre l'abordage.", 8, "tactical");
          setUi(snapshot(game, mission));
          return;
        }
      } else {
        const payload = persistencePayloadFor(game);
        if (!payload) return;
        if (handler?.(payload) === false && game.reserveCaptureV2) {
          game.paused = true;
          announce(game, 'La preuve de capture attend sa sauvegarde. Réessaie l’enregistrement avant de poursuivre cette même expédition.', 8, 'tactical');
          setUi(snapshot(game, mission)); return;
        }
      }
      lastRitePersistenceKey = ritePersistenceKeyV77(game.huntRites);
      lastPersistedWristcomp = game.wristcomp;
      lastPodPersistenceKey = huntPodRecoveryPersistenceKey(game.insertion.podRecovery);
      lastMedicompPersistenceKey = medicompPersistenceKey(game.player);
      lastPersistedElapsed = game.elapsed;
      lastPersistedCheckpointIndex = game.nextCheckpointIndex;
      lastCapturePersistenceKeyV2 = capturePersistenceKeyV2();
    };
    if (resumeSnapshot == null && !restoredHunt) {
      emitPersistence(persistHuntRef.current);
    }
    togglePauseRef.current = () => {
      if (game.phase === "dead" || game.phase === "finished" || game.boardingCheckpointBlockedV13 || game.supportExitPromptV2 ||
          game.boardingReturnV13?.phase === "decision") return;
      input.pressed.clear();
      input.houndDirectOrderV147 = null;
      input.houndLeashCommandV1 = null;
      input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
      game.paused = !game.paused;
      stopMimicryPreviewV277();
      if (game.paused) stopVocals();
      if (!game.paused) {
        input.gamepadHeld.clear();
        input.gamepadNeedsNeutral = true;
        input.gamepadDialogActions.length = 0;
      }
      game.plasmaLock = null;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(game);
      lastObservedPaused = game.paused;
      setUi(snapshot(game, mission));
      emitPersistence(persistHuntRef.current);
    };
    reportFailureRef.current = () => {
      if (game.failureReported) return;
      game.failureReported = true;
      finishRef.current(resultFor(game, mission, difficulty, "failed"));
    };
    requestAbortRef.current = () => {
      // V155: abandoning cannot turn a Hardcore death into an interrupted hunt.
      if (hardcoreHunt && game.phase === "dead") return;
      if (game.boardingCheckpointBlockedV13 || boardingNativeHuntLifecycleV14.has(game) && game.phase === "dead") return;
      if (game.boardingReturnV13) return;
      input.pressed.clear();
      if (!requestHuntSupportExitV2(game, "abandon")) { setUi(snapshot(game, mission)); return; }
      if (game.player.cloaked) {
        game.player.cloaked = false;
        soundRef.current?.("cloak-off");
      }
      if (beginBoardingDecisionV13(game, "abandoned")) {
        publishNativeDecisionV13();
        return;
      }
      abortRef.current(
        resultFor(game, mission, difficulty, "abandoned"),
      );
    };
    requestRetreatRefV1.current = () => {
      if (!game.paused || openingActive || game.supportExitPromptV2 || game.phase === "dead" || game.phase === "finished") return;
      if (game.customLevel?.authoredScene?.extractionMode === 'memory') {
        announce(game, 'Ce souvenir se clôt au seuil de sortie ; tu peux aussi abandonner le fragment.', 3.2);
        setUi(snapshot(game, mission));
        return;
      }
      const refusal = orderHuntRetreatV1(game);
      if (refusal) {
        announce(game, refusal, 3.2);
        setUi(snapshot(game, mission));
        return;
      }
      input.pressed.clear();
      input.keyboardHeld.clear();
      input.touchHeld.clear();
      input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true;
      input.gamepadDialogActions.length = 0;
      game.plasmaLock = null;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      game.paused = false;
      lastObservedPaused = false;
      announce(game, "Repli ordonné : rejoins la balise. Seules les prises embarquées seront conservées.", 4.5, "narrative");
      setUi(snapshot(game, mission));
      emitPersistence(persistHuntRef.current);
    };
    supportExitChoiceRefV2.current = accept => {
      const intent = confirmHuntSupportExitV2(game, accept);
      input.pressed.clear(); input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true; input.gamepadDialogActions.length = 0;
      if (intent === "abandon") requestAbortRef.current();
      else if (intent === "extraction") interact(game, mission);
      setUi(snapshot(game, mission));
      if (!intent) canvas.focus({ preventScroll: true });
    };
    requestSuspendRef.current = () => {
      if (game.phase === "dead" || game.phase === "finished") return;
      input.pressed.clear();
      input.keyboardHeld.clear(); input.touchHeld.clear(); input.gamepadHeld.clear();
      input.gamepadNeedsNeutral = true; input.gamepadDialogActions.length = 0;
      game.paused = true;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(game);
      lastObservedPaused = true;
      if (game.nativeBoardingV13) {
        if (!game.boardingReturnV13 && !boardingNativeHuntLifecycleV14.has(game)) return;
        const accepted = boardingNativePersistenceV13.get(game)?.() !== false;
        game.boardingCheckpointBlockedV13 = !accepted;
        setUi(snapshot(game, mission));
        if (accepted) nativeBoardingCallbacksRefV13.current.onBoardingSuspendV13?.();
        return;
      }
      emitPersistence(suspendHuntRef.current);
    };
    hydraTargetRef.current = head => {
      if (openingActive || !targetHydraHead(game, mission, head)) return;
      setUi(snapshot(game, mission));
      canvas.focus({ preventScroll: true });
    };
    companionCommandRef.current = (id, command) => {
      if (openingActive || !commandHuntCompanion(game, id, command)) return;
      input.pressed.clear();
      setUi(snapshot(game, mission));
      emitPersistence(persistHuntRef.current);
    };
    wristcompPinRef.current = id => {
      if (openingActive || game.phase === "dead" || game.phase === "finished" || !game.wristcomp) return;
      const next = changeWristcompPin(game.wristcomp, id);
      if (next === game.wristcomp) return;
      game.wristcomp = next;
      setUi(snapshot(game, mission));
      emitPersistence(persistHuntRef.current);
    };
    podCommandRef.current = () => {
      if (openingActive || game.paused) return;
      commandHuntPod(game);
      setUi(snapshot(game, mission));
      emitPersistence(persistHuntRef.current);
    };

    ritualAssistRefV112.current=(event)=>{
      if(game.paused||game.phase==="dead"||game.phase==="finished"||!game.trophyExtracting||!game.trophyRitual)return;
      if(event==="abort"){interruptTrophyHarvestV111(game);input.ritualAssistEventV112=null;game.ritualAssistV112=freshRitualAssistV112();setUi(snapshot(game,mission));return;}
      input.ritualAssistEventV112=event;
    };
    fieldPackActionRefV112.current=(action,id)=>{
      if(!game.paused||game.phase==="dead"||game.phase==="finished"||game.player.health<=0)return;
      const moved=moveFieldSpecimenV112(game.huntRites,action,id,game.player,game.world,game.harvestArmorIdV112??"hunter",
        {suspended:false,operationActive:!!game.huntRites.operation||!!game.huntRites.carryingCorpseId||game.trophyExtracting,depotFreeSlots:game.harvestDepotFreeV112??256});
      if(moved.accepted)game.huntRites=moved.state;
      announce(game,moved.message,4);setUi(snapshot(game,mission));emitPersistence(persistHuntRef.current);
    };
    riteMenuActionRef.current = (action) => {
      if(game.paused||game.phase!=='tracking'&&game.phase!=='target'||game.trophyExtracting||game.player.health<=0)return;
      const context=riteContextV77(game),menu=huntRiteMenuSnapshotV77(game.huntRites,context.actor,game.riteMenuCorpseId,true,riteRuntimeOptionsV112(game));
      if(action==='close'){game.riteMenuCorpseId=null;game.huntRites={...game.huntRites,operation:null};game.riteOperationDamageStart=null;}
      else if(action==='open'){if(menu)game.riteMenuCorpseId=menu.corpseId;}
      else if(action==='next-corpse'){
        if(!menu?.nextCorpseId)return;
        game.riteMenuCorpseId=menu.nextCorpseId;
        setUi(snapshot(game,mission));
        return;
      }
      else if(menu&&menu.open){
        if(action==='hang'&&!menu.canHang) {announce(game,menu.hangReason,3);return;}
        if(action==='flay'&&!menu.canFlay) {announce(game,menu.flayLockedReason??'Dépeçage indisponible.',3);return;}
        const corpse=game.huntRites.corpses.find(entry=>entry.id===menu.corpseId);
        if((action==='flay'||action==='hang'||action==='carry'||action.startsWith('harvest-'))&&(!corpse||!game.player.grounded||game.player.climbing||
          huntStructuralBarrierV94({x:context.actor.x,y:context.actor.y-Math.min(48,game.player.height*.4)},{x:corpse.x,y:corpse.y-12},game.world.platforms))){
          announce(game,'Rejoins la proie sur un appui dégagé.',3);return;
        }
        const started=startHuntRiteV77(game.huntRites,menu.corpseId,action,context,{supportId:menu.hangSupportId??undefined});
        game.huntRites=started.state;
        syncCarcassTransportV112(game);
        if(started.accepted&&started.state.operation){
          game.riteOperationDamageStart=game.damageTaken;
          if(action==='flay'||action==='hang'||action.startsWith('harvest-'))forceDecloak(game);
        }
        announce(game,started.message,3);
        if(action==='leave'&&started.accepted)game.riteMenuCorpseId=null;
      }
      setUi(snapshot(game,mission));emitPersistence(persistHuntRef.current);
    };
    const isInteractiveControl = (target: EventTarget | null) =>
      target instanceof Element &&
      Boolean(
        target.closest(
          'button, a, input, select, textarea, [contenteditable]:not([contenteditable="false"])',
        ) || target.closest("summary"),
      );
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const modifierKey =
        event.code.startsWith("Control") ||
        event.code.startsWith("Alt") ||
        event.code.startsWith("Meta");
      if ((event.ctrlKey || event.metaKey || event.altKey) && !modifierKey) return;
      const actions = matchingControlActions(
        "hunt",
        event,
        activeBindings,
      )
        .map((actionId) => HUNT_CONTROL_ACTIONS[actionId])
        .filter((action): action is Action => action !== undefined);
      if (actions.length === 0) return;
      if (
        isInteractiveControl(event.target) &&
        (event.key === "Enter" || event.key === " ")
      ) {
        return;
      }
      if (
        isInteractiveControl(event.target) &&
        !(event.target instanceof Element && (
          event.target.closest("[data-hunt-rites-v77], [data-hound-current-order]") ||
          (event.target.closest("[data-hunt-wristcomp]") && (actions.includes("scan") || actions.includes("wristcompTrack")))
        )) &&
        !actions.includes("pause")
      ) {
        return;
      }
      event.preventDefault();
      for (const action of actions) {
        if (isHeldKeyboardAction(action)) {
          input.keyboardHeld.add(action);
          if (
            !event.repeat &&
            (action === "left" || action === "right" || action === "jump" || action === "leap" || action === "up")
          ) {
            input.pressed.add(action);
          }
        } else if (!event.repeat) {
          input.pressed.add(action);
        }
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const actions = matchingControlActions(
        "hunt",
        event,
        activeBindings,
      )
        .map((actionId) => HUNT_CONTROL_ACTIONS[actionId])
        .filter((action): action is Action => action !== undefined);
      for (const action of actions) {
        if (isHeldKeyboardAction(action)) {
          input.keyboardHeld.delete(action);
        }
      }
    };
    const onBlur = () => {
      stopMimicryPreviewV277();
      stopVocals();
      if (openingActive) openingInterruptedV14 = true;
      clearHuntScoutTargetV4(game);
      game.plasmaLock = null;
      game.jumpAssist = freshJumpAssistState({ requireRelease: true });
      interruptPredatorLeap(game);
      input.gamepadDialogActions = [];
      input.previousGamepadButtons = [];
      input.gamepadNeedsNeutral = true;
      input.keyboardHeld.clear();
      input.gamepadHeld.clear();
      input.touchHeld.clear();
      input.pressed.clear();
      input.houndDirectOrderV147 = null;
      input.houndLeashCommandV1 = null;
      input.houndLeashLengthCommandV1 = null;
    input.scoutCommandV1 = null;
      if(input.accessibility){
        input.holdTogglesV112=stepHoldTogglesV112(input.holdTogglesV112,{up:false,aim:false},true);
        input.ritualAssistEventV112=null;game.ritualAssistV112=freshRitualAssistV112();
      }
      if (
        game.phase !== "dead" &&
        game.phase !== "finished" &&
        !game.paused
      ) {
        game.paused = true;
        lastObservedPaused = true;
        setUi(snapshot(game, mission));
      }
      emitPersistence(persistHuntRef.current);
    };
    pauseForHostRef.current=onBlur;
    if(externallyPausedRef.current)onBlur();
    const onVisibility = () => {
      if (document.hidden) onBlur();
    };
    const onGamepadDisconnected = (event: GamepadEvent) => {
      if (event.gamepad.index !== input.activeGamepadIndex) return;
      input.activeGamepadIndex = null;
      announce(game, "Manette déconnectée — chasse en pause.", 3);
      onBlur();
    };
    // Native briefing buttons own Enter/Space/Tab; bindings resume after consent.
    const onGameplayKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && game.scoutTargetV4) {
        event.preventDefault(); clearHuntScoutTargetV4(game); setUi(snapshot(game, mission)); return;
      }
      if (assetsLoaded && !externallyPausedRef.current && !openingActive) onKeyDown(event);
    };
    scoutTargetActionRefV4.current = request => {
      if (!assetsLoaded || externallyPausedRef.current || openingActive) return false;
      const accepted = requestHuntScoutTargetV4(game, loadout, runtimeAppearance, request);
      if (accepted) {
        if (request.type === "begin") input.pressed.clear();
        setUi(snapshot(game, mission));
      }
      return accepted;
    };
    window.addEventListener("keydown", onGameplayKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pagehide", onBlur);
    window.addEventListener("gamepaddisconnected", onGamepadDisconnected);
    document.addEventListener("visibilitychange", onVisibility);

    const fixedStep = 1 / 60;
    let lastCustomEscortKeyV1 = "";
    const frame = (time: number) => {
      if (!alive) return;
      game.boardingInputV13 = nativeBoardingInputRefV13.current;
      // Browser QA only: a harness that sets `window.__HUNT_QA_EXPOSE__ = true` before load can read the
      // live simulation (`canvas.__huntQaState`). Never set by the game; costs one property check per frame.
      if ((window as unknown as { __HUNT_QA_EXPOSE__?: boolean }).__HUNT_QA_EXPOSE__ === true) {
        (canvas as unknown as { __huntQaState?: GameState }).__huntQaState = game;
      }
      game.reducedMotionV270 = fieldMotionPreference.matches;
      if (!assetsLoaded) {
        lastTime = time;
        frameId = requestAnimationFrame(frame);
        return;
      }
      publishNativeDecisionV13();
      if (game.boardingCheckpointBlockedV13 && game.boardingInputV13?.retryCheckpoint) {
        retryBoardingCheckpointRefV13.current();
      }
      if(externallyPausedRef.current){
        // The host keeps this canvas mounted. No simulation/input polling runs beneath its overlay.
        stopMimicryPreviewV277();
        lastTime=time;accumulator=0;
        input.pressed.clear();input.gamepadDialogActions.length=0;
        renderGame(context,game,mission,loadout,runtimeAppearance,assets,encounterRun,deviceScale,fieldMotionPreference.matches,frozenHeavyWear, frozenBoardingDecksV16);
        frameId=requestAnimationFrame(frame);return;
      }
      if (openingActive) {
        // Keep the authored insertion visible, but freeze AI, damage and all clocks.
        lastTime = time;
        accumulator = 0;
        const interruption = pollGamepad(input);
        if (interruption && !game.paused) {
          openingInterruptedV14 = true;
          game.paused = true;
          lastObservedPaused = true;
          setUi(snapshot(game, mission));
          emitPersistence(persistHuntRef.current);
        }
        navigateHuntDialogWithGamepad(huntDialogRef.current, input.gamepadDialogActions.splice(0));
        input.pressed.clear();
        input.gamepadHoundOrderV147 = null;
        renderGame(context, game, mission, loadout, runtimeAppearance, assets, encounterRun, deviceScale, fieldMotionPreference.matches, frozenHeavyWear, frozenBoardingDecksV16);
        if (time - lastUiPush >= 100) {
          lastUiPush = time;
          setUi(snapshot(game, mission));
        }
        frameId = requestAnimationFrame(frame);
        return;
      }
      const frameDelta = clamp((time - lastTime) / 1_000, 0, 0.05);
      lastTime = time;
      accumulator = Math.min(0.12, accumulator + frameDelta);
      while (accumulator >= fixedStep) {
        stepGame(
          game,
          mission,
          loadout,
          inventory,
          runtimeAppearance,
          difficulty,
          input,
          fixedStep,
          (result) => {
            // The owning boarding screen gets only verified local terrain
            // openings BEFORE it opens the return scene. No other hunt
            // receives this sidecar or an extra save payload.
            if(result.outcome==="success"&&game.customLevel?.shipInterior){
              boardingTerrainRefV12.current?.(snapshotBoardingTerrainV12(
                game.customTerrainV1?.state.openedAt??{},
                {
                  healthRatio:game.player.maxHealth>0?
                    clamp(game.player.health/game.player.maxHealth,0,1):1,
                  staminaRatio:game.player.maxStamina>0?
                    clamp(game.player.stamina/game.player.maxStamina,0,1):1,
                  energyRatio:game.player.maxEnergy>0?
                    clamp(game.player.energy/game.player.maxEnergy,0,1):1,
                  cloaked:game.player.cloaked,
                },
              ));
            }
            const escape = game.boardingReturnV13?.escape;
            if (escape && nativeBoardingCallbacksRefV13.current.onBoardingFinishV13) {
              nativeBoardingCallbacksRefV13.current.onBoardingStateV13?.(game.boardingReturnV13!, game.paused);
              nativeBoardingCallbacksRefV13.current.onBoardingFinishV13({ report: result, escape });
            } else finishRef.current(result);
          },
          frozenLoyaltyPledges,
          frozenMasteryCombatV22,
          frozenCadetDoctrineV23,
          frozenLoyaltyMasteryV26,
        );
        if (guideEnabled) guideLearning = observeFirstHunt(guideLearning, firstHuntObservation(game));
        const deviceAudioFrame = mimicryAudioFrameV275();
        mimicryAudioV275.update(deviceAudioFrame);
        for (const event of game.mimicryAudioEventsV275.splice(0)) mimicryAudioV275.play(event,deviceAudioFrame);
        for (const sound of game.soundEvents.splice(0)) {
          if (sound.startsWith("yautja-")) {
            vocalAudio ??= vocalFactoryRef.current?.() ?? null;
            const cue = sound.slice(7) as YautjaVocalCue;
            const receipt = vocalAudio?.cue(cue, {maskClosed: game.player.maskOn && hunterMaskCoversFace(runtimeAppearance)}) ?? null;
            if (vocalAudio) attachHuntVocalReceipt(game, receipt);
            else soundRef.current?.(sound);
          } else soundRef.current?.(sound);
        }
        accumulator -= fixedStep;
      }
      publishNativeDecisionV13();
      mimicryAudioV275.update(mimicryAudioFrameV275());
      publishMimicryPreviewV277(mimicryPreviewV277.update(mimicryPreviewFrameV277()));
      emitExploration();
      const customRuntime = game.customRuntimeV1;
      if (customRuntime?.escort) {
        // Report on change of anything a host shows (not every float step of the convoy).
        const e = customRuntime.escort;
        const key = `${e.phase}|${e.convoyStage}|${e.convoyMotion}|${Math.ceil(e.integrity)}|${Math.round(e.convoyX / 8)}|` +
          `${e.holdIndex}|${Math.floor(e.heldSeconds * 4)}|${e.casualties}|${e.onPoint}|${e.underFire}`;
        if (key !== lastCustomEscortKeyV1 || customRuntime.escortEvents.length > 0) {
          lastCustomEscortKeyV1 = key;
          customEscortRefV1.current?.(e, customRuntime.escortEvents.splice(0));
        }
      }
      flushCorpseRiteGamepadV112(game,input,huntRootRef.current,()=>setUi(snapshot(game,mission)),()=>canvas.focus({preventScroll:true}));
      const dialogActions = input.gamepadDialogActions.splice(0);
      if (game.paused || game.phase === "dead" || game.phase === "finished") {
        stopVocals();
        navigateHuntDialogWithGamepad(huntDialogRef.current, dialogActions);
      }
      if (game.phase !== lastObservedPhase) {
        lastObservedPhase = game.phase;
        if (game.phase === "dead") {
          if (!boardingNativeHuntLifecycleV14.has(game)) {
          if ((game.supportLeaseV2 || game.fieldSupplyFlightV3) && !hardcoreHunt) {
            const retryPayload = supportRetryPayloadV2(game, insertionRetryCheckpointV2);
            if (retryPayload) persistHuntRef.current?.(retryPayload);
          }
          invalidateHuntRef.current?.(hardcoreHunt ? huntSupportReportV2(game, "failed") : undefined,
            hardcoreHunt && game.fieldSupplyFlightV3 ? fieldSupplyReportFromArsenalV3(game.fieldSupplyFlightV3, game.arsenal, "failed") ?? undefined : undefined);
          // The sidecar is retired first; the session still knows the mission.
          }
          // Route-owned boarding settles its own archive and support reports.
          if (hardcoreHunt) hardcoreDeathRef.current?.();
        }
      }
      if (game.paused !== lastObservedPaused) {
        lastObservedPaused = game.paused;
        emitPersistence(persistHuntRef.current);
      } else if (
        capturePersistenceKeyV2() !== lastCapturePersistenceKeyV2 ||
        ritePersistenceKeyV77(game.huntRites) !== lastRitePersistenceKey ||
        huntPodRecoveryPersistenceKey(game.insertion.podRecovery) !== lastPodPersistenceKey ||
        medicompPersistenceKey(game.player) !== lastMedicompPersistenceKey ||
        game.wristcomp !== lastPersistedWristcomp ||
        game.nextCheckpointIndex !== lastPersistedCheckpointIndex ||
        game.elapsed - lastPersistedElapsed >= 15
      ) {
        emitPersistence(persistHuntRef.current);
      }
      preloadEnvironmentAroundScreen(game.worldScreenId);
      preloadFieldTrophyDrops();
      renderGame(
        context,
        game,
        mission,
        loadout,
        runtimeAppearance,
        assets,
        encounterRun,
        deviceScale,
        fieldMotionPreference.matches,
        frozenHeavyWear,
        frozenBoardingDecksV16,
      );
      if (time - lastUiPush >= 100) {
        lastUiPush = time;
        setUi(snapshot(game, mission));
        setOpeningHint(guideEnabled ? firstHuntHint(guideLearning) : null);
        if (game.boardingReturnV13) nativeBoardingCallbacksRefV13.current.onBoardingStateV13?.(game.boardingReturnV13, game.paused);
      }
      frameId = requestAnimationFrame(frame);
    };
    // A resumed decision may be clicked while this lazy Canvas is still mounting.
    // Consume its request only after the actual restored world and callbacks exist.
    const pendingNativeReturnV13 = nativeBoardingPendingReturnRefV13.current;
    if (!invalidResume && pendingNativeReturnV13 &&
        nativeBoardingRequestSeenRefV13.current !== pendingNativeReturnV13.id) {
      publishNativeDecisionV13();
      nativeBoardingRequestSeenRefV13.current = pendingNativeReturnV13.id;
      beginBoardingReturnRefV13.current(pendingNativeReturnV13);
    }
    frameId = requestAnimationFrame(frame);

    return () => {
      alive = false;
      vocalAudio?.dispose();mimicryAudioV275.dispose();clearHuntFacePerformance(game);
      mimicryPreviewV277.dispose();
      mimicryPreviewActionRefV277.current = () => undefined;
      mimicryProgramActionRefV275.current=()=>undefined;
      mimicryDeviceActionRefV276.current=()=>undefined;
      dismissMissionOpeningRef.current = () => undefined;
      missionOpeningActiveRef.current = false;
      fieldPackActionRefV112.current=()=>undefined;
      riteMenuActionRef.current=()=>undefined;
      ritualAssistRefV112.current=()=>undefined;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("keydown", onGameplayKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onBlur);
      window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
      document.removeEventListener("visibilitychange", onVisibility);
      input.keyboardHeld.clear();
      input.touchHeld.clear();
      input.gamepadHeld.clear();
      input.pressed.clear();
      input.previousGamepadButtons = [];
      input.pointerScreen = null;
      restartRef.current = () => undefined;
      togglePauseRef.current = () => undefined;
      reportFailureRef.current = () => undefined;
      requestAbortRef.current = () => undefined;
      requestRetreatRefV1.current = () => undefined;
      requestSuspendRef.current = () => undefined;
      beginBoardingReturnRefV13.current = null;
      retryBoardingCheckpointRefV13.current = () => undefined;
      boardingNativePersistenceV13.delete(game);
      supportExitChoiceRefV2.current = () => undefined;
      hydraTargetRef.current = () => undefined;
      boardingNativeHuntLifecycleV14.delete(game);
      pauseForHostRef.current = () => undefined;
      companionCommandRef.current = () => undefined;
      podCommandRef.current = () => undefined;
      wristcompPinRef.current = () => undefined;
      scoutTargetActionRefV4.current = () => false;
    };
  }, [
    firstHuntGuideEnabled,
    frozenMimicryClipIdsV275,
    frozenMimicryProfileV276,
    gauntletVisualId,
    frozenInsertion,
    frozenInsertionShipId,
    frozenCompanionWardrobesV21,
    frozenCompanionBracersV24,
    frozenSupportSortieV2,
    frozenFieldSupplyFlightV3,
    frozenHound,
    frozenMasteryCombatV22,
    frozenCadetDoctrineV23,
    frozenLoyaltyMasteryV26,
    frozenLoyaltyPledges,
    frozenHeavyWear,
    frozenCustomLevel,
    frozenReserveCaptureV2,
    frozenNativeBoardingV13,
    frozenBoardingDecksV16,
    frozenNativeHuntV14,
    frozenBoardingCaptivesV10,
    frozenPreyContinuityV1,
    frozenPlayerRecoverySpeedV1,
    frozenPlayerInjuryModeV1,
    frozenPlayerTraumaEnabledV1,
    hardcoreHunt,
    insertionRunId,
    activeBindings,
    activeAccessibility,
    appearance,
    difficulty,
    encounterRun,
    explorationProgress,
    inventory,
    loadout,
    mission,
    reducedGore,
    resumeRetryCheckpoint,
    resumeSnapshot,
    screenShake,
  ]);

  const pressAction = useCallback((action: Action) => {
    if (!assetsReady || missionOpeningActiveRef.current) return;
    inputRef.current.pressed.add(action);
  }, [assetsReady]);

  const beginTouchHold = useCallback((action: Action, source: HuntHoldSource) => {
    if (!assetsReady || missionOpeningActiveRef.current || !inputRef.current.touchHeld.hold(action, source)) return;
    if (action === "left" || action === "right" || action === "jump" || action === "leap" || action === "up") pressAction(action);
  }, [assetsReady, pressAction]);

  const endTouchHold = useCallback((action: Action, source: HuntHoldSource) => {
    inputRef.current.touchHeld.release(action, source);
  }, []);

  const makeHoldHandlers = useCallback(
    (action: Action) => ({
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        beginTouchHold(action, event.pointerId);
      },
      onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => {
        event.preventDefault();
        endTouchHold(action, event.pointerId);
      },
      onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (action === "leap" && inputRef.current.touchHeld.hasSource(action, event.pointerId)) inputRef.current.leapCancelled = true;
        endTouchHold(action, event.pointerId);
      },
      onLostPointerCapture: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (action === "leap" && inputRef.current.touchHeld.hasSource(action, event.pointerId)) inputRef.current.leapCancelled = true;
        endTouchHold(action, event.pointerId);
      },
      onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        if (!event.repeat) beginTouchHold(action, event.key);
      },
      onKeyUp: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (event.key !== " " && event.key !== "Enter") return;
        event.preventDefault();
        endTouchHold(action, event.key);
      },
      onBlur: () => {
        if (action === "leap" && (inputRef.current.touchHeld.hasSource(action, " ") || inputRef.current.touchHeld.hasSource(action, "Enter"))) {
          inputRef.current.leapCancelled = true;
        }
        endTouchHold(action, " ");
        endTouchHold(action, "Enter");
      },
    }),
    [beginTouchHold, endTouchHold],
  );

  const updatePointerScreen = useCallback(
    (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      inputRef.current.pointerScreen = {
        x: clamp(
          ((event.clientX - rect.left) / Math.max(1, rect.width)) * VIEW_WIDTH,
          0,
          VIEW_WIDTH,
        ),
        y: clamp(
          ((event.clientY - rect.top) / Math.max(1, rect.height)) * VIEW_HEIGHT,
          0,
          VIEW_HEIGHT,
        ),
      };
    },
    [],
  );

  const weapon = equippedWeapon(loadout, ui.activeWeaponSlot);
  const weaponGameplay = resolveWeaponModelGameplay(weapon.id, selectedProducedArsenal(appearance, weapon.id)?.id);
  const mechanism = ui.weaponMechanics?.models[weaponGameplay.modelId];
  const plasmaShot = weapon.id === "plasma-caster" && ui.aiming && !ui.paused
    ? resolveWeaponModelAttack(weapon.id, effectiveWeaponStats(weapon.id, inventory.weaponUpgrades[weapon.id]), ui.plasmaChargeSeconds,
        weaponGameplay.modelId)
    : null;
  const maskAvailable = userVariantStatus === "asset-error-legacy-fallback"
    ? appearance.biomaskId !== null : hunterAppearanceHasMask(appearance);
  const plasmaTargeting = ui.plasmaJammed ? "jammed"
    : !ui.maskOn || !maskAvailable ? "manual"
      : ui.plasmaLock?.progress === 1 ? "locked"
        : ui.plasmaLock ? "acquiring" : "searching";
  const plasmaTargetingLabel = {
    jammed: "Brouillage énergétique",
    manual: "Visée libre · biomask retiré",
    locked: "Cible verrouillée",
    acquiring: "Acquisition de la cible",
    searching: "Recherche de cible",
  }[plasmaTargeting];
  const opening = missionOpeningV78(mission);
  const viewportDialogStyle = {
    "--hunt-accent": mission.palette.accent,
    "--hunt-danger": mission.palette.danger,
    "--hunt-sky": mission.palette.sky,
    color: styles.shell.color,
    fontFamily: styles.shell.fontFamily,
    // Boarding handoffs own layer 2147483000. Their body portal must sit just
    // above that owner, while planetary dialogs retain the stylesheet layer.
    ...(isShipBoardingHost ? { zIndex: 2_147_483_001 } : {}),
  } as CSSProperties;
  const hasLocalMap = mission.id === PILOT_MISSION_ID || mission.id === ICE_MISSION_ID ||
    isExpansionExplorationMission(mission.id);
  // Authored region graphs belong to campaign terrain, never to a hosted custom level.
  const localMapAvailableV1 = hasLocalMap && !frozenCustomLevel;
  const dispatchCompanionCommand = useCallback((id: ExpeditionMemberId, command: HuntCompanionCommand) => {
    companionCommandRef.current(id, command);
  }, []);
  const companionOrders = () => ui.insertion.members.length > 0 ? (
    <div role="group" aria-label="Ordres de la triade" data-hunt-trio="true" style={{ display: 'grid', gap: 12, margin: '12px 0' }}>
      {ui.insertion.members.map(member => {
        const definition = expeditionMember(member.id)!;
        const cadetDoctrine = isCadetDrillV23(member.id) ? frozenCadetDoctrineV23[member.id] : null;
        const closeKitV27=companionCloseCombatKitV27(member.id,member.order);
        const masteryHud = isCompanionMasteryEligibleV22(member.id)
          ? frozenMasteryLevelsV22[member.id] ?? companionMasterySnapshotV22(member.id, null) : null;
        const totalMasteryV26 = combineCompanionCombatBonusesV251({
          fieldMasteryDamage: frozenMasteryCombatV22[member.id]?.damageBonus ?? 0,
          loyaltyMasteryDamage: frozenLoyaltyMasteryV26.get(member.id),
          pledged: frozenLoyaltyPledges.has(member.id),
        });
        const unavailable = !assetsReady || missionOpeningOpen || ui.phase === 'dead' || ui.phase === 'finished' ||
          ui.dropShipPhase === 'boarding' || ui.dropShipPhase === 'departure';
        const stateLabel = member.status === 'downed' ? 'À stabiliser' : member.status === 'boarding' ? 'Embarque' :
          member.status === 'extracted' ? 'Évacué' : member.status === 'left-behind' ? 'Laissé sur place' :
          member.blockedSeconds > 1 ? 'Passage bloqué' :
          member.order === 'hold' ? 'Tient la position' :
          member.order === 'guard' ? 'Couvre le chasseur' :
          member.order === 'regroup' ? 'Se regroupe' :
          member.order === 'extract' ? 'Rejoint la balise' : 'Te suit';
        return <div key={member.id} data-hunt-companion-id={member.id} data-hunt-companion-status={member.status}
          data-hunt-companion-health={member.health} data-hunt-companion-x={member.x} data-hunt-companion-y={member.y}
          data-hunt-companion-order={member.order} style={{ borderLeft: `3px solid ${definition.color}`, paddingLeft: 10 }}>
          <strong style={{ color: definition.color }}>{definition.name}</strong>{' · '}{stateLabel}{' · '}
          {Math.ceil(member.health)}/{member.maxHealth}{' · '}{member.distance <= 125 ? 'à portée' : member.distance < 350 ? 'près de toi' : 'éloigné'}
          <p data-hunt-companion-close-kit-v27={member.id} style={{ margin: '4px 0', fontSize: 12 }}>
            Mêlée : {companionCloseCombatLabelV27(closeKitV27)}
            {' '}· portée {closeKitV27.reach}.
          </p>
          <CompanionMeleeStatusV27 id={member.id} readiness={member.meleeV27} />
          {masteryHud && <p data-hunt-companion-mastery-v22={member.id} style={{ margin: '4px 0', fontSize: 12 }}>
            Maîtrise niveau {masteryHud.level}/50 · {masteryHud.xp} XP · +{masteryHud.damageBonus} frappe ·
            cadence ×{masteryHud.attackCooldownMultiplier.toFixed(2)}
          </p>}
          {cadetDoctrine && <p data-hunt-cadet-doctrine-v23={member.id} style={{ margin:'4px 0',fontSize:12 }}>
            Entraînement validé · {cadetDoctrine === 'tracking' ? 'Piste : suivi accéléré' : 'Garde : interception de couloir'}
          </p>}
          {totalMasteryV26.total>0 && <p data-hunt-companion-total-bonus-v26={member.id}
            style={{ margin: '4px 0', fontSize: 12 }}>
            Dégâts de maîtrise : +{totalMasteryV26.earned} (terrain / loyauté, meilleur des deux)
            {totalMasteryV26.pledged>0 ? ' · serment +'+totalMasteryV26.pledged : ''}
            {' '}· total +{totalMasteryV26.total} / 6 maximum.
          </p>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 7 }}>
            <button type="button" style={styles.secondaryButton} disabled={unavailable || member.status !== 'active'}
              aria-label={`${definition.name} : suivre`} aria-pressed={member.order === 'follow'}
              onClick={() => dispatchCompanionCommand(member.id, 'follow')}>Suivre</button>
            <button type="button" style={styles.secondaryButton} disabled={unavailable || member.status !== 'active'}
              aria-label={`${definition.name} : tenir la position`} aria-pressed={member.order === 'hold'}
              onClick={() => dispatchCompanionCommand(member.id, 'hold')}>Tenir</button>
            {(['guard','regroup','extract'] as const).map(order=>
              <button key={order} type="button" style={styles.secondaryButton}
                data-hunt-tactical-order-v25={member.id+':'+order}
                disabled={unavailable || member.status !== 'active' ||
                  (order === 'extract' && ui.phase !== 'extraction')}
                aria-label={definition.name+' : '+HUNT_TACTICAL_LABELS_V25[order]}
                aria-pressed={member.order===order}
                onClick={()=>dispatchCompanionCommand(member.id,order)}>
                {HUNT_TACTICAL_LABELS_V25[order]}
              </button>)}
            {member.health < member.maxHealth && member.status !== 'left-behind' && <button type="button" style={styles.secondaryButton}
              disabled={unavailable || !member.canAid} onClick={() => dispatchCompanionCommand(member.id, 'aid')}
              aria-label={`Stabiliser ${definition.name} : une charge de médicomp`}>Stabiliser · 1 médicomp</button>}
            {member.canLeave && <button type="button" style={styles.ghostButton} disabled={unavailable}
              aria-label={`Extraire sans ${definition.name} : le laisser sur place`}
              onClick={() => dispatchCompanionCommand(member.id, 'leave')}>Extraire sans lui</button>}
          </div>
          {member.order === 'extract' && member.status === 'active' && <p data-tactical-extraction-v25={member.id}
            style={{ margin: '6px 0', fontSize: 12 }}>
            Il rejoint la balise, puis attend l’embarquement pour être évacué.
          </p>}
          {member.status === 'downed' && <p style={{ margin: '6px 0', fontSize: 12 }}>Rejoins-le sur un appui dégagé et utilise une charge pour le remettre en mouvement.</p>}
          {member.blockedSeconds > 1 && member.status === 'active' && <p style={{ margin: '6px 0', fontSize: 12 }}>Il attend devant l’obstacle. Reviens vers un passage praticable pour le guider.</p>}
          {member.canLeave && <p style={{ margin: '6px 0', fontSize: 12 }}>Partir sans lui le laisse indisponible. Un rapatriement devra être organisé au vaisseau.</p>}
        </div>;
      })}
    </div>
  ) : null;


  const treatment = ui.medicompTreatment;
  const medicompPresentation = sampleMedicompV270(treatment);
  const medicompLabel = treatment?.interrupted ? "Reprendre le soin" : treatment ? "Interrompre le soin" : "Medicomp";
  const phaseLabel =
    ui.phase === "tracking"
      ? "TRAQUE"
      : ui.phase === "target"
        ? "CIBLE"
        : ui.phase === "trophy"
          ? "TROPHÉE"
          : ui.phase === "extraction"
            ? "EXTRACTION"
            : ui.phase === "dead"
              ? "CHASSE INTERROMPUE"
              : "RITE ACCOMPLI";

  return (
    <section
      ref={huntRootRef}
      className="screen hunt-screen"
      data-hunt-host-paused={externallyPaused}
      data-gamepad-scene-v1={externallyPaused ? undefined : "hunt"}
      data-hunt-native-elapsed={ui.elapsed}
      data-hunt-native-x={ui.playerX}
      data-hunt-native-y={ui.playerY}
      data-hunt-native-facing={ui.scoutOwnerV1.facing}
      data-hunt-native-health={ui.health}
      data-hunt-native-cloaked={ui.cloaked}
      data-hunt-authored-mission={ui.authoredV1?.missionKey}
      data-hunt-authored-objective={ui.authoredV1?.objectiveId ?? undefined}
      data-hunt-authored-completed={ui.authoredV1?.completedIds.join(',')}
      data-hunt-authored-sites={ui.authoredV1 ? JSON.stringify(ui.authoredV1.sites) : undefined}
      data-hunt-authored-actors={ui.authoredV1 ? JSON.stringify(ui.authoredV1.actors) : undefined}
      data-hunt-authored-assets-ready={frozenCustomLevel?.authoredScene ? assetsReady : undefined}
      data-hunt-authored-asset-errors={authoredAssetErrorsV1.length || undefined}
      data-hunt-escort-phase={ui.customEscortV1?.phase}
      data-hunt-escort-convoy-x={ui.customEscortV1 && Math.round(ui.customEscortV1.convoyX)}
      data-hunt-escort-integrity={ui.customEscortV1 && Math.round(ui.customEscortV1.integrity)}
      data-hunt-escort-motion={ui.customEscortV1?.convoyMotion}
      data-hunt-escort-hold-index={ui.customEscortV1?.holdIndex}
      data-hunt-escort-held-seconds={ui.customEscortV1 && Math.round(ui.customEscortV1.heldSeconds * 10) / 10}
      data-hunt-escort-casualties={ui.customEscortV1?.casualties}
      data-hunt-boss-motion={ui.customBossPhaseV1 ?? undefined}
      data-hunt-terrain-open={ui.customTerrainOpenV1 ?? undefined}
      data-hunt-weapon-model={weaponGameplay.modelId}
      data-hunt-weapon-heat={mechanism?.heat ?? 0}
      data-hunt-weapon-reload={mechanism?.reloadRemainingSeconds ?? 0}
      data-screen-focus
      tabIndex={-1}
      aria-label={`Mission ${mission.title} sur ${mission.planetName}`}
      data-hunt-hud={activeAccessibility.hudStyle ?? "biomask"}
      data-hunt-insertion-method={ui.insertion.method}
      data-hunt-insertion-team={ui.insertion.team}
      data-hunt-insertion-run-id={ui.insertion.runId}
      data-hunt-insertion-ship-id={ui.insertion.shipId ?? undefined}
      data-hunt-surface-ship-ready={surfaceShipReady}
      data-hunt-pod-state={ui.podRecovery?.phase ?? 'absent'}
      data-hunt-pod-safety={ui.podRecovery?.reason ?? 'unavailable'}
      data-hunt-pod-distance={ui.podRecovery ? Math.round(ui.podRecovery.nearestDistance) : undefined}
      data-hunt-pod-radio-distance={ui.podRecovery ? Math.round(ui.podRecovery.radioDistance) : undefined}
      data-hunt-pod-remaining={ui.podRecovery?.remainingSeconds ?? 0}
      data-hunt-pod-count={ui.podRecovery?.count ?? 0}
      data-hunt-pod-assets-ready={podAssetsReady}
      data-hunt-user-variant={normalizeUserHunterVariant(appearance.userVariant)?.variantId}
      data-hunt-user-variant-status={userVariantStatus}
      style={{
        ...styles.shell,
        "--hunt-accent": mission.palette.accent,
        "--hunt-danger": mission.palette.danger,
        "--hunt-sky": mission.palette.sky,
      } as CSSProperties}
    >
      {userVariantStatus === "asset-error-legacy-fallback" && <p role="status" data-user-variant-error
        style={{ position: "absolute", top: "5rem", left: "1rem", right: "1rem", zIndex: 30,
          background: "#16241ee8", color: "#ffe2ac", padding: ".6rem", fontSize: ".85rem" }}>
        Une pièce de la variante n’a pas pu être chargée. Apparence habituelle affichée ; sélection conservée.
      </p>}
      {/* Bloc : statut de mission et ressources du biomask. */}
      <header className={`hunt-top-bar ${presentationStyles.fieldHeader}`} style={styles.topBar}>
        <div style={styles.identity}>
          <span style={{ ...styles.phaseTag, color: mission.palette.accent }}>
            {phaseLabel}
          </span>
          <strong style={styles.missionTitle}>{mission.title}</strong>
          <span style={styles.planet}>{mission.planetName}</span>
        </div>

        <div
          className="hunt-resource-grid"
          style={styles.resourceGrid}
          role="group"
          aria-label="État du chasseur"
        >
          <ResourceMeter
            label="Intégrité"
            glyph="integrity"
            value={ui.health}
            maximum={ui.maxHealth}
            color={mission.palette.danger}
          />
          <ResourceMeter
            label="Endurance"
            glyph="endurance"
            value={ui.stamina}
            maximum={ui.maxStamina}
            color="#e4cf84"
          />
          <ResourceMeter
            label="Énergie"
            glyph="energy"
            value={ui.energy}
            maximum={ui.maxEnergy}
            color={mission.palette.accent}
          />
        </div>

        <button
          type="button"
          className="hunt-pause-button"
          onClick={() => togglePauseRef.current()}
          style={styles.iconButton}
          aria-label={ui.paused ? "Reprendre la chasse" : "Mettre en pause, consulter la carte et le sac"}
        >
          {ui.paused ? "▶" : "Ⅱ"}
        </button>
      </header>

      {isAuthoredMemory ? <div className={presentationStyles.fieldLoadV112} data-hunt-memory-readout>
        Souvenir ancestral · {mission.title} · {formatTime(ui.elapsed)}
      </div> : <HuntFieldReadout classic={activeAccessibility.hudStyle === "classic"} maskOn={ui.maskOn}
        maskId={appearance.biomaskId} cloaked={ui.cloaked} clock={formatTime(ui.elapsed)}
        missionId={mission.id} playerX={ui.playerX} visits={ui.visitedScreenIds} pin={ui.wristcomp.pin} />}

      {treatment && <section aria-label="Backpack Medicomp" data-hunt-medicomp-phase={treatment.phase}
        data-hunt-medicomp-interrupted={treatment.interrupted} data-hunt-medicomp-charges={ui.medicomps}
        className={presentationStyles.fieldLoadV112}>
        <div role="status" aria-atomic="true">
          <HuntGlyph name="medicomp" /> <strong>{treatment.interrupted ? "Soin interrompu" : medicompPresentation?.label ?? "Application du Medicomp"}</strong>
          {" · "}{treatment.phase === "preparation" ? "Charge intacte" : "Dose engagée"}
          {" · "}{ui.medicomps} {ui.medicomps === 1 ? "charge restante" : "charges restantes"}
        </div>
        <progress aria-label={treatment.phase === "preparation" ? "Progression de la préparation" : "Progression de l’application"}
          max={MEDICOMP_PHASE_SECONDS[treatment.phase]} value={MEDICOMP_PHASE_SECONDS[treatment.phase] - treatment.remainingSeconds} />
        {!huntDialogOpen && <button type="button" style={styles.ghostButton} onClick={() => pressAction("heal")}>
          {medicompLabel} <kbd style={styles.kbd}>{controlActionShortcut("hunt.heal", activeBindings)}</kbd>
        </button>}
      </section>}

      {!isAuthoredMemory && (ui.insertion.members.length > 0 || ui.insertion.method === 'ship' || ui.podRecovery) && <details className={presentationStyles.fieldLoadV112}
        open={ui.phase === 'extraction' || ui.podRecovery?.phase === 'countdown' ? true : undefined}>
        <summary>{ui.insertion.method === 'ship' ? 'Vaisseau posé' : 'Capsules au sol'}{' · '}
          {ui.insertion.members.length > 0 ? 'Triade · ordres et état' : 'Chasseur seul'}
          {ui.insertion.searchRemaining > 0 ? ` · Point d’insertion recherché ${Math.ceil(ui.insertion.searchRemaining)} s` : ''}</summary>
        {!huntDialogOpen && companionOrders()}
        {ui.podRecovery && <div data-hunt-pod-panel>
          <p role="status" aria-live="polite" aria-atomic="true">
            {ui.podRecovery.phase === 'countdown'
              ? `Autodestruction dans ${Math.ceil(ui.podRecovery.remainingSeconds)} s · reste à l’écart.`
              : huntPodSafetyText(ui.podRecovery.reason, ui.podRecovery.blockedMemberId)}
          </p>
          {ui.podRecovery.phase !== 'destroyed' && <button type="button" data-hunt-pod-command
            style={styles.secondaryButton}
            disabled={huntDialogOpen || ui.paused || ui.podRecovery.phase !== 'countdown' && !ui.podRecovery.canArm}
            onClick={() => podCommandRef.current()}>
            {ui.podRecovery.phase === 'countdown' ? 'Annuler l’autodestruction'
              : ui.podRecovery.count > 1 ? 'Autodestruction des capsules' : 'Autodestruction du pod'}
            {' · '}{controlActionShortcut('hunt.podSelfDestruct', activeBindings)}
          </button>}
          {ui.podRecovery.phase !== 'destroyed' && <p>La télécommande annule la séquence si un chasseur revient en danger
            ou si la liaison radio est perdue. {mission.id === ACHERON_VACUUM_MISSION
              ? "Les sentinelles peuvent repérer l’éclair de détonation."
              : "Le souffle signale le site aux ennemis proches."}</p>}
        </div>}
      </details>}

      <details className={presentationStyles.fieldLoadV112}>
        <summary>Emport {ui.fieldLoadV112.massKg.toFixed(1)} / {ui.fieldLoadV112.capacityMassKg} kg
          {" · "}{ui.fieldLoadV112.volumeUnits.toFixed(1)} / {ui.fieldLoadV112.capacityVolumeUnits} volumes
          {" · "}Outil {ui.toolConditionV112}/100</summary>
        <p>Déplacement −{Math.round((1 - ui.fieldLoadV112.movementMultiplier) * 100)} %
          {" · "}Saut −{Math.round((1 - ui.fieldLoadV112.jumpMultiplier) * 100)} %
          {" · "}Effort d’escalade +{Math.round((ui.fieldLoadV112.climbStaminaMultiplier - 1) * 100)} %
          {" · "}Bruit des pas et réceptions +{Math.round((ui.fieldLoadV112.noiseMultiplier - 1) * 100)} %.
          {" "}Les carcasses se déplacent au sol et sont déposées avant un saut, une prise ou le combat.</p>
      </details>
      {!isAuthoredMemory && !huntDialogOpen && ui.phase !== "finished" && <HuntWristcomp
        state={ui.wristcomp} elapsed={ui.elapsed} playerX={ui.playerX} playerY={ui.playerY}
        trackShortcut={controlActionShortcut("hunt.wristcompTrack", activeBindings)}
        trackUnavailable={ui.wristcompTrackUnavailable}
        onSurvey={() => pressAction("wristcompTrack")} onPin={id => wristcompPinRef.current(id)}
      />}
      {!frozenCustomLevel && activeAccessibility.fieldGuide && <HuntFieldGuideV112 bindings={activeBindings} gamepadButtons={activeAccessibility.gamepadButtons}
        phase={ui.phase} climbing={ui.climbing} grounded={ui.grounded} stamina={ui.stamina} corpseNearby={!!ui.huntRiteMenu}
        gripExhausted={ui.gripExhaustedV112} toolOwned={ownsFieldToolV111(inventory,"flaying-tool")}
        toolCondition={ui.toolConditionV112} fieldLoad={ui.fieldLoadV112}
        navigation={ui.canopyNavigationV112} gripInput={activeAccessibility.gripInput} rite={ui.huntRiteMenu}/>}
      {/* Bloc : objectif courant annoncé aux lecteurs d’écran. */}
      <div style={styles.objectiveBar}>
        <div aria-live="polite" aria-atomic="true">
          <span style={styles.objectiveKicker}>{ui.objectiveGlyph && <span aria-hidden="true" style={{
            display: "inline-block", width: 22, height: 22, marginRight: 6, verticalAlign: "middle",
            background: `url(/game/hud/v202/objective-${ui.objectiveGlyph}.webp) center / contain no-repeat`,
          }} />}OBJECTIF ACTIF</span>
          <strong style={styles.objectiveTitle}>{ui.objective}</strong>
          <span style={styles.objectiveDetail}>{missionActionTextV78(ui.objectiveDetail, {
            scan: `${controlActionShortcut("hunt.scan", activeBindings)} / LB`,
            interact: `${controlActionShortcut("hunt.interact", activeBindings)} / B`,
          })}</span>
          {mission.id === ACHERON_VACUUM_MISSION && (
            <span style={styles.objectiveDetail} data-acheron-signal={ui.acheronSignal ?? "clear"}>
              <HuntGlyph name={`sentinel-${ui.acheronSignal ?? "clear"}`} /> {ui.acheronSignal ? ACHERON_SIGNAL_LABELS[ui.acheronSignal]
                : "Vide d’Achéron · le sol transmet les appuis ; le scan et le plasma révèlent ta signature."}
            </span>
          )}
          {ui.guardianArena && (
            <span style={styles.objectiveDetail} data-acheron-erased={ui.guardianArena.removed}>
              {ui.guardianArena.warning ? ui.guardianArena.warning + " instable · regagne un appui bas."
                : "Effacement · " + ui.guardianArena.removed + "/2 appuis perdus. Le sol mène toujours à l’extraction."}
            </span>
          )}
          {ui.heritageField && heritageFieldRoute?.stage === "travel" && assetsReady && !huntDialogOpen && (
            <span style={{ ...styles.objectiveDetail, color: "#ffd68b" }} data-heritage-field-marker={ui.heritageField.readable ? "near" : "away"}>
              {ui.heritageField.readable
                ? `Balise de lignée à portée · ${controlActionShortcut("hunt.interact", activeBindings)} / B`
                : `Balise de lignée · avance ${ui.heritageField.x > ui.playerX ? "vers la droite" : "vers la gauche"} jusqu’au repère au sol.`}
            </span>
          )}
          {ui.pilotHint && <span style={{ ...styles.objectiveDetail, color: "#d9f1ad" }}>
            {ui.pilotHint}{ui.pilotHintInteractive && ` · Interaction ${controlActionShortcut("hunt.interact", activeBindings)}`}
          </span>}
        </div>
        <details className={presentationStyles.missionStats}>
          <summary>Détails · {formatTime(ui.elapsed)}</summary>
          <div style={styles.stats}>
          <span>Honneur {ui.honor >= 0 ? "+" : ""}{ui.honor}</span>
          <span>Éliminations {ui.kills}</span>
          <span>Scans {ui.scans}</span>
          <span>{ui.checkpointLabel}</span>
          <span>
            Masque{" "}
            {!maskAvailable ? "AUCUN" : ui.maskOn ? "ACTIF" : "RETIRÉ"}
          </span>
          <span data-hunt-vision={ui.visionMode}>Vision {VISION_MODES.find(mode => mode.id === ui.visionMode)?.label}</span>
          <span>{ui.aiming ? "VISÉE CADRÉE" : "VISÉE LIBRE"}</span>
          <span>{ui.climbing ? "GRIMPE" : ui.grounded ? "AU SOL" : "EN L’AIR"}</span>
          <span data-predator-leap-status={ui.leap?.phase ?? "idle"}>Bond {ui.leap?.phase === "aim"
            ? `${Math.round(ui.leap.charge * 100)} % · ${ui.leap.valid ? Math.ceil(ui.leap.cost) + " endurance" : "réception bloquée"}`
            : ui.leap?.phase === "flight" ? "EN VOL" : ui.leap?.phase === "land" ? "RÉCEPTION" : "PRÊT"}</span>
          {ui.exploration.abilityIds.includes("aerial-boost") && <span>
            Impulsion {ui.aerialBoostUsed ? "À RECHARGER AU SOL" : "PRÊTE"} · {controlActionShortcut("hunt.jump", activeBindings)}
          </span>}
          <span>{formatTime(ui.elapsed)}</span>
          </div>
        </details>
      </div>

      {ui.bossName ? (
        <div style={styles.bossBar} aria-label={frozenCustomLevel ? `Cible ${ui.bossName}` : `Cible Apex ${ui.bossName}`}>
          {mission.id === "swamp-hydra" ? (
            <HydraBossSignature name={ui.bossName} phase={ui.bossPhase} bileIncoming={ui.hydraBileIncoming} />
          ) : (
            <div style={styles.bossLabels}>
              <strong>{ui.bossName}</strong>
              <span>{ui.bossPhase}</span>
            </div>
          )}
          <meter
            min={0}
            max={ui.bossMaxHealth}
            value={ui.bossHealth}
            aria-label={`Santé de ${ui.bossName}`}
            style={{ ...styles.meter, accentColor: mission.palette.danger }}
          />
          {ui.hydraHeads && <HydraCombatHeads vitals={ui.hydraHeads} maximum={ui.bossMaxHealth}
            onTarget={head => hydraTargetRef.current(head)} />}
        </div>
      ) : null}

      {/* Bloc : scène Canvas. Toute action reste doublée par un bouton DOM. */}
      <div style={styles.canvasFrame}>
        {firstHuntGuideEnabled && assetsReady && !missionOpeningOpen && !ui.paused && openingHint && <FirstHuntGuide hint={openingHint} bindings={activeBindings} collapsed={openingGuideCollapsed} onToggle={() => setOpeningGuideCollapsed(value => !value)} onReturnToPlay={() => canvasRef.current?.focus()} />}
        <div style={{ position: "relative", width: styles.canvas.width, margin: "0 auto" }}>
        <canvas
          ref={canvasRef}
          className="hunt-canvas"
          role="img"
          aria-label={`Vue latérale de la chasse sur ${mission.planetName}. ${ui.objective}`}
          tabIndex={0}
          onPointerMove={updatePointerScreen}
          onPointerDown={(event) => {
            event.currentTarget.focus();
            updatePointerScreen(event);
            if (event.button === 0 && inputRef.current.pointerScreen &&
              scoutTargetActionRefV4.current({ type: "pointer", point: inputRef.current.pointerScreen })) {
              event.preventDefault(); return;
            }
            if (event.button === 0) pressAction("melee");
            if (event.button === 2) {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              beginTouchHold("aim", event.pointerId);
            }
          }}
          onPointerUp={(event) => {
            updatePointerScreen(event);
            endTouchHold("aim", event.pointerId);
          }}
          onPointerCancel={event => endTouchHold("aim", event.pointerId)}
          onLostPointerCapture={event => endTouchHold("aim", event.pointerId)}
          onAuxClick={(event) => {
            if (event.button === 2) event.preventDefault();
          }}
          onContextMenu={(event) => event.preventDefault()}
          style={{
            ...styles.canvas,
            cursor: ui.scoutTargetV4?.selecting ? "crosshair" : styles.canvas.cursor,
            width: "100%",
            filter: highContrastVision
              ? "contrast(1.38) saturate(1.26) brightness(1.06)"
              : undefined,
          }}
        >
          Jeu de chasse en vue latérale. Utilise {controlActionShortcut("hunt.moveLeft", activeBindings)}
          {" et "}{controlActionShortcut("hunt.moveRight", activeBindings)} pour te déplacer,
          {" "}{controlActionShortcut("hunt.jump", activeBindings)} pour sauter et
          {" "}{controlActionShortcut("hunt.melee", activeBindings)} pour les lames.
          Les directions et la visée combinées aux lames déclenchent les techniques avancées.
        </canvas>
        {ui.fieldEdge && assetsReady && !missionOpeningOpen && !huntDialogOpen &&
          ui.phase !== "dead" && ui.phase !== "finished" && <HuntFieldEdge kind={ui.fieldEdge} highContrast={highContrastVision} />}
        </div>

        {!assetsReady ? (
          <div style={styles.loading} role="status" aria-live="polite">
            {authoredAssetErrorsV1.length ? <><p>Les images de ce parcours sont indisponibles. Le départ reste suspendu.</p>
              <button type="button" style={styles.secondaryButton} onClick={() => requestAbortRef.current()}>Revenir au briefing</button></>
              : frozenCustomLevel?.restrictions?.observationOnly ? 'Ouverture du fragment…' : 'Synchronisation du biomask…'}
          </div>
        ) : null}

        {ui.mimicryCaptionV275 && !ui.paused && <div role="status" aria-live="polite" data-mimicry-caption-v275
          style={{position:"absolute",left:"50%",bottom:86,transform:"translateX(-50%)",padding:"7px 14px",borderRadius:6,
            background:"#071311df",color:"#c2efdf",fontSize:13,pointerEvents:"none",maxWidth:"85%",textAlign:"center"}}>
          {ui.mimicryCaptionV275}
        </div>}
        {ui.message ? (
          <div style={styles.message} aria-live="polite">
            {missionActionTextV78(ui.message, {
              scan: `${controlActionShortcut("hunt.scan", activeBindings)} / LB`,
              interact: `${controlActionShortcut("hunt.interact", activeBindings)} / B`,
            })}
          </div>
        ) : null}

        <HuntRitesMenuV77 menu={assetsReady?ui.huntRiteMenu:null} gamepadButtons={activeAccessibility.gamepadButtons}
          onOpen={()=>riteMenuActionRef.current('open')} onClose={()=>riteMenuActionRef.current('close')}
          onNextCorpse={()=>riteMenuActionRef.current('next-corpse')} onAction={action=>riteMenuActionRef.current(action)}/>

        {ui.trophySeconds !== null || ui.trophyCue !== null ? (
          <div style={{...styles.trophyTimer,pointerEvents:ui.trophyCue?"auto":"none",maxWidth:"min(92%, 380px)",maxHeight:"calc(100% - 32px)",overflowY:"auto",boxSizing:"border-box"}}>
            {ui.trophyCue ? (
              <>
                <span>
                  RITE {ui.trophyCueIndex + 1}/{ui.trophyCueCount} · ERREURS {ui.trophyMistakes}/{TROPHY_RITUAL_TIMING.maximumMistakes}
                </span>
                <strong className={activeAccessibility.largeGlyphs?accessStyles.glyph:undefined} style={{...styles.trophyCueLabel,fontSize:activeAccessibility.largeGlyphs?"clamp(22px, 4vw, 32px)":18}} aria-live="polite" aria-atomic="true">
                  <HuntGlyph name={`rite-${ui.trophyCue}`} size={activeAccessibility.largeGlyphs ? 32 : 22} /> {trophyCueLabel(ui.trophyCue)}
                </strong>
                <span className={accessStyles.ritualHelp}>{activeAccessibility.ritualTiming==="unlimited"?"Sans limite par glyphe":activeAccessibility.ritualTiming==="generous"?"Fenêtre large · 0,36–1,68 s":"Fenêtre · 0,18–0,84 s"}. {activeAccessibility.ritualConfirm==="hold"?"Maintenir 0,35 s pour ce geste.":activeAccessibility.ritualConfirm==="toggle"?"Un appui arme ce geste ; le suivant le désarme.":"Appuyer dans la fenêtre ou utiliser la touche du glyphe."}</span>
                <button type="button" className={accessStyles.confirm} disabled={ui.paused} aria-pressed={activeAccessibility.ritualConfirm==="toggle"?ui.trophyAssistArmedV112:undefined}
                  onPointerDown={event=>{if(activeAccessibility.ritualConfirm==="hold"){event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);ritualAssistRefV112.current("down");}}}
                  onPointerUp={()=>{if(activeAccessibility.ritualConfirm==="hold")ritualAssistRefV112.current("up");}}
                  onPointerCancel={()=>ritualAssistRefV112.current("cancel")} onLostPointerCapture={()=>{if(activeAccessibility.ritualConfirm==="hold")ritualAssistRefV112.current("up");}}
                  onKeyDown={event=>{if(activeAccessibility.ritualConfirm==="hold"&&(event.key===" "||event.key==="Enter")){event.preventDefault();if(!event.repeat)ritualAssistRefV112.current("down");}}}
                  onKeyUp={event=>{if(activeAccessibility.ritualConfirm==="hold"&&(event.key===" "||event.key==="Enter")){event.preventDefault();ritualAssistRefV112.current("up");}}}
                  onBlur={()=>ritualAssistRefV112.current("cancel")}
                  onClick={()=>{if(activeAccessibility.ritualConfirm!=="hold")ritualAssistRefV112.current("press");}}>
                  {ui.trophyAssistArmedV112?"Geste armé · appuyer pour désarmer":"Confirmer ce glyphe"}
                </button>
                <button type="button" className={accessStyles.cancel} onClick={()=>ritualAssistRefV112.current("abort")}>Annuler le prélèvement</button>
                <HuntRitualMeterV112 progress={ui.trophyCueTiming} mode={activeAccessibility.ritualTiming}/>
              </>
            ) : (
              `FENÊTRE DE TROPHÉE · ${Math.ceil(ui.trophySeconds ?? 0)} s`
            )}
          </div>
        ) : null}

        {!externallyPaused && ui.supportExitPromptV2 ? (
          <HuntViewportDialogV79>
            <div className={presentationStyles.pauseBackdrop} style={viewportDialogStyle} data-hunt-dialog-backdrop>
              <div ref={huntDialogRef} role="dialog" aria-modal="true" aria-labelledby="hunt-support-exit-title"
                tabIndex={-1} style={styles.modal} data-hunt-support-exit={ui.supportExitPromptV2.intent}>
                <span style={styles.modalKicker}>SOUTIEN ENCORE SUR LE TERRAIN</span>
                <h2 id="hunt-support-exit-title" style={styles.modalTitle}>Partir sans {ui.supportExitPromptV2.label} ?</h2>
                <p style={styles.modalCopy}>Cet éclaireur n’est pas revenu au portage. Si tu quittes la chasse maintenant,
                  il sera déclaré manquant et ne pourra recevoir ni soins ni réparation à distance. Son remplacement au vaisseau sera payant.</p>
                <div style={styles.modalActions}>
                  <button type="button" style={styles.primaryButton} onClick={() => supportExitChoiceRefV2.current(false)}>
                    {ui.phase === "dead" ? "Revenir au choix de reprise" : "Rester pour rappeler ou récupérer"}
                  </button>
                  <button type="button" style={styles.secondaryButton} onClick={() => supportExitChoiceRefV2.current(true)}>
                    {ui.supportExitPromptV2.intent === "abandon" ? "Abandonner sans ce soutien" : "Extraire sans ce soutien"}
                  </button>
                </div>
              </div>
            </div>
          </HuntViewportDialogV79>
        ) : null}

        {!externallyPaused && !ui.supportExitPromptV2 && ui.paused && !missionOpeningOpen && ui.phase !== "dead" && ui.phase !== "finished" ? (
          <HuntViewportDialogV79>
          <div className={presentationStyles.pauseBackdrop} style={viewportDialogStyle} data-hunt-dialog-backdrop>
            <div
              ref={huntDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="hunt-pause-title"
              tabIndex={-1}
              style={{ ...styles.modal, width: "min(100%, 760px)", maxHeight: "calc(100svh - 32px)", overflowY: "auto", boxSizing: "border-box" }}
            >
              <span style={styles.modalKicker}>BIOMASK EN VEILLE</span>
              <h2 id="hunt-pause-title" style={styles.modalTitle}>Chasse en pause · Carte et sac</h2>
              <p style={styles.modalCopy}>
                Les systèmes sont figés. Reprends quand tu es prêt à honorer le
                rite.
              </p>
              {ui.boardingCheckpointBlockedV13 && <p role="alert" style={styles.modalCopy}>
                Le point de reprise n’a pas été enregistré. Réessaie la sauvegarde avant de reprendre l’abordage.
              </p>}
              <FieldPackV112 {...ui.fieldPackV112} onAction={(action,id)=>fieldPackActionRefV112.current(action,id)}/>
              {(ui.mimicryDeviceCountV275 > 0 || ui.gearSlots.some(slot=>slot.gearId === "audio-decoy" || slot.gearId === "snare" || slot.gearId === "motion-sensor")) &&
                <HuntMimicryControlsV275 value={ui.mimicryProgramV275} availableClipIds={frozenMimicryClipIdsV275}
                  activeDeviceCount={ui.mimicryDeviceCountV275} onChange={value=>mimicryProgramActionRefV275.current(value)}
                  onPreview={clipId => mimicryPreviewActionRefV277.current(clipId)}
                  previewClipIdV277={mimicryPreviewStateV277.clipId}
                  previewStatusV277={mimicryPreviewStateV277.status === "unavailable"
                    ? "Écoute indisponible. Réactive le son puis réessaie ; aucun réglage n’a été modifié."
                    : mimicryPreviewStateV277.clipId ? `Écoute · ${mimicryClipV275(mimicryPreviewStateV277.clipId)?.label ?? "Voix mémorisée"}` : undefined}
                  programPersistence={mimicryPersistenceErrorV276 ? "failed" : mimicryWriterV276 ? "campaign" : "session"}
                  persistenceStatusV276={mimicryPersistenceErrorV276}
                  onRetryPersistenceV276={() => { if (pendingMimicryProgramRefV276.current) mimicryProgramActionRefV275.current(pendingMimicryProgramRefV276.current); }}
                  deployedDevices={ui.mimicryDevicesV276}
                  onDeviceAction={(id, action) => mimicryDeviceActionRefV276.current(id, action)} />}
              {companionOrders()}
              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => togglePauseRef.current()}
                  style={styles.primaryButton}
                  disabled={ui.boardingCheckpointBlockedV13}
                >
                  Reprendre
                </button>
                {ui.boardingCheckpointBlockedV13 && <button type="button"
                  data-native-boarding-retry-v13
                  onClick={() => retryBoardingCheckpointRefV13.current()}
                  style={styles.primaryButton}>
                  Réessayer la sauvegarde
                </button>}
                {(!frozenNativeBoardingV13 || (ui.boardingReturnActiveV13 || frozenNativeHuntV14) && !!onBoardingSuspendV13) && <button
                  type="button"
                  onClick={() => requestSuspendRef.current()}
                  style={styles.secondaryButton}
                >
                  Suspendre et sauvegarder
                </button>}
                {!isShipBoardingHost && !isAuthoredMemory && <button
                  type="button"
                  onClick={() => requestRetreatRefV1.current()}
                  style={styles.secondaryButton}
                  disabled={ui.phase === "extraction"}
                >
                  Ordonner le repli vers le vaisseau
                </button>}
                {!ui.boardingReturnActiveV13 && <button
                  type="button"
                  onClick={() => requestAbortRef.current()}
                  style={styles.ghostButton}
                  disabled={ui.boardingCheckpointBlockedV13}
                >
                  {isShipBoardingHost ? "Décrocher et regagner le sas d'amarrage" : "Abandonner la chasse"}
                </button>}
              </div>
              {!isAuthoredMemory && <HuntWristcomp
                expanded state={ui.wristcomp} elapsed={ui.elapsed} playerX={ui.playerX} playerY={ui.playerY}
                onPin={id => wristcompPinRef.current(id)}
              />}
              {frozenCustomLevel?.authoredScene && <section aria-label="Parcours de la mission">
                <h3>{frozenCustomLevel.world.routes[0]?.label ?? mission.title}</h3>
                <ol>{mission.objectives.map(objective => <li key={objective.id}>
                  {ui.authoredV1?.completedIds.includes(objective.id) ? '✓ ' : ''}{objective.label}
                </li>)}</ol>
              </section>}
              {!isShipBoardingHost && !frozenCustomLevel?.authoredScene && <>
                {localMapAvailableV1 && <div className={presentationStyles.mapLegend} role="note" data-hunt-map-scale="local">
                  <strong>Plan local · salles, étages et passages</strong>
                  <p>Cette vue détaille les connexions et la hauteur des salles autour de toi. Plusieurs salles ou étages peuvent appartenir au même secteur de chasse.</p>
                </div>}
                {mission.id === PILOT_MISSION_ID && (
                  <PilotExplorationMap progress={ui.exploration} playerX={ui.playerX} playerY={ui.playerY} />
                )}
                {mission.id === ICE_MISSION_ID && (
                  <IceExplorationMap progress={ui.exploration} playerX={ui.playerX} playerY={ui.playerY} />
                )}
                {isExpansionExplorationMission(mission.id) && (
                  <ExpansionExplorationMap
                    missionId={mission.id}
                    progress={ui.exploration}
                    playerX={ui.playerX}
                    playerY={ui.playerY}
                  />
                )}
                <div className={presentationStyles.mapLegend} role="note" data-hunt-map-scale="regional">
                  <strong>Vue régionale · secteurs du trajet</strong>
                  <p>Cette vue situe ton avancée d’ouest en est dans la zone de chasse. Elle regroupe les lieux par secteur sans représenter leurs étages.</p>
                  {localMapAvailableV1 && <p>Les deux repères suivent la même position réelle : le nom précis d’une salle et celui de son secteur peuvent donc différer. Les « ? » désignent des lieux encore inexplorés ; aucune carte ne téléporte le chasseur.</p>}
                </div>
                <ExplorationMap
                  missionId={mission.id}
                  playerX={ui.playerX}
                  visitedScreenIds={ui.visitedScreenIds}
                  objectiveLabel={ui.objective}
                  fieldPin={ui.wristcomp.pin}
                />
              </>}
            </div>
          </div>
          </HuntViewportDialogV79>
        ) : null}

        {!externallyPaused && !ui.supportExitPromptV2 && ui.phase === "dead" && !frozenNativeHuntV14 ? (
          <div style={styles.modalBackdrop} data-hunt-dialog-backdrop>
            <div
              ref={huntDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="hunt-dead-title"
              tabIndex={-1}
              style={styles.modal}
            >
              <span style={{ ...styles.modalKicker, color: mission.palette.danger }}>
                SIGNAL VITAL PERDU
              </span>
              {hardcoreHunt ? <>
              <h2 id="hunt-dead-title" style={styles.modalTitle}>Mort définitive</h2>
              <p style={styles.modalCopy} data-hardcore-death>
                Chronique Hardcore : la mort ne se reprend pas. Transmets le rapport ; la clôture de la chronique et le legs au mausolée te seront demandés ensuite.
              </p>
              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => reportFailureRef.current()}
                  style={styles.primaryButton}
                >
                  Rapport de mort
                </button>
              </div>
              </> : <>
              <h2 id="hunt-dead-title" style={styles.modalTitle}>Le rite n’est pas terminé</h2>
              <p style={styles.modalCopy}>
                {ui.checkpointLabel.startsWith("Relais")
                  ? "Le dernier relais du biomask est intact. Reprends la chasse avec les objectifs, adversaires et charges enregistrés."
                  : "Reprends la chasse depuis l’insertion, ou accepte ce résultat dans les archives du clan."}
              </p>
              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => restartRef.current()}
                  style={styles.primaryButton}
                  disabled={!!frozenReserveCaptureV2}
                >
                  {frozenReserveCaptureV2 ? 'Clôturer cette sortie avant un nouveau départ' : ui.checkpointLabel.startsWith("Relais")
                    ? "Reprendre au relais"
                    : "Réessayer"}
                </button>
                <button
                  type="button"
                  onClick={() => reportFailureRef.current()}
                  style={styles.secondaryButton}
                >
                  Rapport d’échec
                </button>
                <button
                  type="button"
                  onClick={() => requestAbortRef.current()}
                  style={styles.ghostButton}
                >
                  Abandonner
                </button>
              </div>
              </>}
            </div>
          </div>
        ) : null}
      </div>

      {assetsReady && plasmaShot && !huntDialogOpen && !missionOpeningOpen &&
        ui.phase !== "dead" && ui.phase !== "finished" && (
          <div style={styles.plasmaReadout} role="group" aria-label="Visée du Plasmacaster"
            data-plasma-targeting={plasmaTargeting} data-plasma-target={ui.plasmaJammed ? undefined : ui.plasmaLock?.targetId}>
            <strong role="status"><HuntGlyph name={`target-${plasmaTargeting}`} /> {plasmaTargetingLabel}</strong>
            {!ui.plasmaJammed && <>
              <label>
                Charge {Math.round(plasmaShot.chargeRatio * 100)} %
                <meter min={0} max={1} value={plasmaShot.chargeRatio}
                  style={styles.meter} aria-label="Charge du Plasmacaster" />
              </label>
              <span>
                {ui.plasmaCooldownSeconds > 0 ? "Récupération · " : ""}
                Tir suivant {Math.ceil(plasmaShot.energyCost)} énergie
                {ui.energy < plasmaShot.energyCost ? " · énergie insuffisante" : ""}
              </span>
            </>}
          </div>
        )}
      {assetsReady && !frozenCustomLevel && ui.canopyNavigationV112 && !huntDialogOpen && !missionOpeningOpen &&
        ui.phase !== "dead" && ui.phase !== "finished" && <HuntCanopyHudV112
          navigation={ui.canopyNavigationV112} bindings={activeBindings}
          gamepadButtons={activeAccessibility.gamepadButtons} gripInput={activeAccessibility.gripInput}/>}

      {assetsReady && ui.houndV147 && !missionOpeningOpen && !huntDialogOpen && !ui.huntRiteMenu?.open && <HoundOrdersV147
        hound={ui.houndV147} disabled={ui.paused || ui.phase === "dead" || ui.phase === "finished"}
        shortcut={controlActionShortcut("hunt.houndOrder", activeBindings)}
        onOrder={order => { inputRef.current.houndDirectOrderV147 = order; }}
        onLeash={attached => { inputRef.current.houndLeashCommandV1 = attached; }}
        onLeashLength={length => { inputRef.current.houndLeashLengthCommandV1 = length; }} />}

      {assetsReady && loadout.weaponIds.includes("recon-drone") && selectedHuntScoutKindV1(appearance) &&
        !missionOpeningOpen && !huntDialogOpen && !ui.huntRiteMenu?.open && <>
        {frozenSupportSortieV2 && frozenSupportSortieV2.lease.kind !== selectedHuntScoutKindV1(appearance) &&
          <p role="status" style={{ ...styles.modalCopy, fontSize: 12, margin: "6px 0" }}>Aucun soutien de ce modèle affecté à cette sortie. Prépare-le à la volière ou à la baie de reconnaissance.</p>}
        <HuntScoutOrdersV1
          kind={selectedHuntScoutKindV1(appearance)!}
          scout={ui.weaponMechanics?.scoutsV1?.[selectedHuntScoutKindV1(appearance)!] ?? null}
          owner={ui.scoutOwnerV1} disabled={ui.paused || ui.phase === "dead" || ui.phase === "finished" ||
            !!frozenSupportSortieV2 && frozenSupportSortieV2.lease.kind !== selectedHuntScoutKindV1(appearance)}
          target={ui.scoutTargetV4?.selecting === false ? ui.scoutTargetV4.point : null}
          orderPreviews={ui.scoutTargetPreviewsV4}
          onRequestTarget={order => { scoutTargetActionRefV4.current({ type: "begin", order }); canvasRef.current?.focus(); }}
          onCommand={command => { inputRef.current.scoutCommandV1 = { kind: selectedHuntScoutKindV1(appearance)!, command }; }} />
        {ui.scoutTargetV4 && ui.scoutTargetBoundsV4 && <HuntScoutTargetV4 state={ui.scoutTargetV4}
          bounds={ui.scoutTargetBoundsV4} preview={ui.scoutTargetPreviewsV4?.[ui.scoutTargetV4.order]}
          disabled={ui.paused || ui.phase === "dead" || ui.phase === "finished"}
          onPoint={point => { scoutTargetActionRefV4.current({ type: "point", point }); }}
          onCancel={() => { scoutTargetActionRefV4.current({ type: "cancel" }); canvasRef.current?.focus(); }}
          onChooseCanvas={() => { scoutTargetActionRefV4.current({ type: "reselect" }); canvasRef.current?.focus(); }}
          onViewCenter={() => { scoutTargetActionRefV4.current({ type: "center" }); }} />}
        </>}

      {/* Bloc : contrôles tactiles et aide clavier/manette. */}
      {assetsReady && ui.fieldGadgetsV1 && !huntDialogOpen && !missionOpeningOpen &&
        ui.phase !== "dead" && ui.phase !== "finished" && <div role="status" aria-live="polite"
          style={{ margin: "8px 0", padding: "10px 14px", border: "1px solid #547f86", borderRadius: 8, background: "#091c24", color: "#d2f3ed" }}>
          <strong>{ui.fieldGadgetsV1.label}</strong> · {ui.fieldGadgetsV1.remaining.toFixed(1)} s
          {ui.fieldGadgetsV1.label === "Signature calibrée"
            ? <span> · {ui.fieldGadgetsV1.observations} trace(s) relevée(s)</span>
            : <><progress value={ui.fieldGadgetsV1.progress} max={1} aria-label="Manipulation du gadget" style={{ margin: "0 12px" }} />
              <span>Reste immobile. Appuie à nouveau sur le gadget pour annuler.</span></>}
        </div>}
      <div className={presentationStyles.controls}>
        <div className={presentationStyles.moveControls} style={styles.moveControls} role="group" aria-label="Déplacement tactile">
          <button
            type="button"
            {...makeHoldHandlers("left")}
            style={styles.controlButton}
            aria-label="Aller à gauche"
          >
            ◀
          </button>
          <button
            type="button"
            {...makeHoldHandlers("up")}
            style={styles.controlButton}
            aria-label="Grimper — maintenir avec Lames pour projeter"
          >
            ⇧
          </button>
          <button
            type="button"
            {...makeHoldHandlers("right")}
            style={styles.controlButton}
            aria-label="Aller à droite"
          >
            ▶
          </button>
          <button
            type="button"
            {...makeHoldHandlers("down")}
            style={styles.controlButton}
            aria-label="Descendre — maintenir avec Lames pour lourde ou exécution, avec Saut pour esquiver"
          >
            ⇩
          </button>
          <button
            type="button"
            {...makeHoldHandlers("jump")}
            style={styles.controlButton}
            aria-label="Sauter — maintenir pour monter plus haut"
          >
            ⤒
          </button>
          <button type="button" {...makeHoldHandlers("leap")} style={styles.controlButton}
            data-predator-leap-button aria-label="Préparer le bond — maintenir puis relâcher pour lancer"
            disabled={ui.paused || ui.phase === "dead" || ui.phase === "finished"}>
            Bond <small>{controlActionShortcut("hunt.leap", activeBindings)}</small>
          </button>
        </div>

        <div className={presentationStyles.actionControls} role="group" aria-label="Actions tactiles">
          {mechanism && (weaponGameplay.heatPerUse > 0 || weaponGameplay.magazineCapacity > 0) &&
            <small data-weapon-mechanism={weaponGameplay.mechanism} aria-live="polite">
              {weaponGameplay.heatPerUse > 0 && (mechanism.overheated
                ? `Ventilation · ${Math.round(mechanism.heat)} % de chaleur`
                : `Chaleur ${Math.round(mechanism.heat)} %`)}
              {weaponGameplay.magazineCapacity > 0 && (mechanism.reloadRemainingSeconds > 0
                ? `Rechargement ${mechanism.reloadRemainingSeconds.toFixed(1)} s`
                : `Chargeur ${mechanism.magazineRemaining}/${weaponGameplay.magazineCapacity} · tirer à vide pour recharger`)}
            </small>}
          {(ui.weaponMechanics?.shieldRemainingSeconds ?? 0) > 0 && <small data-weapon-guard="active">
            Garde frontale · {ui.weaponMechanics!.shieldRemainingSeconds.toFixed(1)} s
          </small>}
          {(ui.weaponMechanics?.stabilizerRemainingSeconds ?? 0) > 0 && <small data-weapon-stabilizer="active">
            Visée stabilisée · {ui.weaponMechanics!.stabilizerRemainingSeconds.toFixed(1)} s
          </small>}
          {(ui.weaponMechanics?.droneRemainingSeconds ?? 0) > 0 && <small data-weapon-drone="deployed">
            Drone en reconnaissance · {ui.weaponMechanics!.droneRemainingSeconds!.toFixed(1)} s
          </small>}
          {ui.laserMines && <small data-weapon-laser-network={ui.laserMines.online ? "online" : "offline"}>
            Mines {ui.laserMines.deployed}/5 · {ui.laserMines.armed} armées · {ui.laserMines.links} liaison(s)
            {ui.laserMines.online ? " actives" : ui.plasmaJammed ? " · brouillage" : " · réseau en attente"}
            {" · "}{controlActionShortcut("hunt.interact", activeBindings)} à proximité pour récupérer
          </small>}
          {weapon.id === "smart-disc" && ui.smartDiscFlight && <small data-smart-disc-flight={ui.smartDiscFlight}>
            {ui.smartDiscFlight === "returning" ? "Disque en retour" : "Disque en vol · maintenir la visée pour le diriger"}
          </small>}
          <div className={presentationStyles.quickControls}>
          <ActionButton
            label="Lames"
            shortcut={controlActionShortcut("hunt.melee", activeBindings)}
            onPress={() => pressAction("melee")}
          />
          <ActionButton
            weaponIcon={sanctuaryWeapon(mission.id, ui.plasmaJammed, weapon.id, appearance)}
            label={weapon.id === "smart-disc" && ui.smartDiscFlight === "outbound"
              ? "Rappeler le disque" : `${weapon.shortName}${ui.ammo >= 0 ? ` · ${ui.ammo}` : ""}`}
            shortcut={controlActionShortcut("hunt.weaponPrimary", activeBindings)}
            onPress={() => pressAction("weapon")}
          />
          {!isAuthoredMemory && <ActionButton
            label={`Vision · ${VISION_MODES.find(mode => mode.id === ui.visionMode)?.label}`}
            shortcut={controlActionShortcut("hunt.cycleVision", activeBindings)}
            disabled={!ui.maskOn || ui.paused || ui.phase === "dead" || ui.phase === "finished"}
            onPress={() => pressAction("vision")}
          />}
          <ActionButton
            label={isAuthoredMemory ? 'Observer' : 'Scan'}
            shortcut={controlActionShortcut("hunt.scan", activeBindings)}
            onPress={() => pressAction("scan")}
          />
          <ActionButton
            label="Interagir"
            shortcut={controlActionShortcut("hunt.interact", activeBindings)}
            onPress={() => pressAction("interact")}
          />
          </div>
        </div>
        <details className={presentationStyles.equipmentTray}>
          <summary>Équipement et techniques</summary>
          <div className={presentationStyles.secondaryControls}>
          {loadout.weaponIds.map((weaponId, index) => (
            <ActionButton
              key={`${weaponId}-${index}`}
              weaponIcon={sanctuaryWeapon(mission.id, ui.plasmaJammed, weaponId, appearance)}
              label={`Arme ${index + 1} · ${WEAPON_BY_ID[weaponId].shortName}`}
              shortcut={controlActionShortcut(
                index === 0
                  ? "hunt.selectWeaponOne"
                  : "hunt.selectWeaponTwo",
                activeBindings,
              )}
              active={ui.activeWeaponSlot === index}
              onPress={() =>
                pressAction(index === 0 ? "weaponOne" : "weaponTwo")
              }
            />
          ))}
          <button
            type="button"
            {...makeHoldHandlers("aim")}
            style={{
              ...styles.actionButton,
              ...(ui.aiming ? styles.actionButtonActive : null),
            }}
            aria-pressed={ui.aiming}
            aria-label="Maintenir la visée cadrée"
          >
            <span>Viser</span>
              <kbd style={styles.kbd}>
                {controlActionShortcut("hunt.aim", activeBindings)}/LT
              </kbd>
          </button>
          {(!isAuthoredMemory || maskAvailable) && <ActionButton
            label={ui.maskOn ? "Retirer masque" : "Mettre masque"}
            shortcut={controlActionShortcut("hunt.toggleMask", activeBindings)}
            active={ui.maskOn}
            onPress={() => pressAction("mask")}
          />}
          {!isAuthoredMemory && <ActionButton
            label={ui.cloaked ? "Visible" : "Camouflage"}
            shortcut={controlActionShortcut("hunt.toggleCloak", activeBindings)}
            active={ui.cloaked}
            onPress={() => pressAction("cloak")}
          />}
          {!isAuthoredMemory && <ActionButton label="Flash biomask" shortcut="" active={false}
            disabled={!ui.maskOn || !yautjaMaskHasLensesV267(appearance.biomaskId) || ui.paused || ui.phase === "dead" || ui.phase === "finished"}
            onPress={() => pressAction("maskFlash")} />}
          <ActionButton label="Cliquetis" shortcut="" active={false}
            onPress={() => pressAction("yautjaClick")} />
          <ActionButton label="Growl" shortcut="" active={false}
            onPress={() => pressAction("yautjaGrowl")} />
          <ActionButton label="Rugissement" shortcut="" active={false}
            onPress={() => pressAction("yautjaRoar")} />
          {ui.gearSlots.map((slot, index) => {
            const cooling = slot.cooldownRemainingSeconds > 0;
            return (
              <ActionButton
                key={`${slot.gearId}-${index}`}
                label={`${slot.name} ${slot.charges}/${slot.maxCharges}${
                  cooling
                    ? ` · ${slot.cooldownRemainingSeconds.toFixed(1)} s`
                    : ""
                }`}
                shortcut={controlActionShortcut(
                  index === 0 ? "hunt.useGearOne" : "hunt.useGearTwo",
                  activeBindings,
                )}
                disabled={slot.charges <= 0 || cooling}
                onPress={() =>
                  pressAction(index === 0 ? "gearOne" : "gearTwo")
                }
              />
            );
          })}
          {ui.gearSlots.some(slot=>slot.gearId === "audio-decoy" || slot.gearId === "snare") &&
            <ActionButton label="Programmer les pièges" shortcut="Pause" disabled={ui.phase === "dead" || ui.phase === "finished"}
              onPress={()=>{if(!ui.paused)togglePauseRef.current();}} />}
          {frozenCustomLevel?.restrictions?.medicomp !== false && <ActionButton
            label={medicompLabel}
            shortcut={controlActionShortcut("hunt.heal", activeBindings)}
            onPress={() => pressAction("heal")}
          />}
          </div>
        </details>
      </div>

      <details className={presentationStyles.commandHelp}>
      <summary>Commandes clavier et manette</summary>
      <footer style={styles.help}>
        <span>{controlActionShortcut("hunt.moveLeft", activeBindings)}/{controlActionShortcut("hunt.moveRight", activeBindings)} · déplacement</span>
        <span>{controlActionShortcut("hunt.moveUp", activeBindings)}/{controlActionShortcut("hunt.moveDown", activeBindings)} · grimper ; Haut pour rattraper un support</span>
        <span>{controlActionShortcut("hunt.jump", activeBindings)} · saut (maintenir : plus haut)</span>
        <span>{controlActionShortcut("hunt.leap", activeBindings)} · maintenir pour préparer le bond, viser une réception avec la souris ou les directions, relâcher pour lancer · annulation par visée</span>
        <span>{controlActionShortcut("hunt.moveLeft", activeBindings)}/{controlActionShortcut("hunt.moveRight", activeBindings)} + {controlActionShortcut("hunt.jump", activeBindings)} · bond entre arbres, lianes et cordes</span>
        <span>{controlActionShortcut("hunt.melee", activeBindings)}/clic · lames légères ou aériennes</span>
        <span>{controlActionShortcut("hunt.moveDown", activeBindings)} + {controlActionShortcut("hunt.melee", activeBindings)} · lourde, brise-garde ou exécution contextuelle</span>
        <span>{controlActionShortcut("hunt.moveUp", activeBindings)} + {controlActionShortcut("hunt.melee", activeBindings)} · projection rapprochée</span>
        <span>{controlActionShortcut("hunt.aim", activeBindings)} + {controlActionShortcut("hunt.melee", activeBindings)} · parade</span>
        <span>{controlActionShortcut("hunt.melee", activeBindings)} · riposter avec les lames après une parade réussie, visée relâchée</span>
        <span>{controlActionShortcut("hunt.moveDown", activeBindings)} + {controlActionShortcut("hunt.jump", activeBindings)} · esquive</span>
        <span>{controlActionShortcut("hunt.aim", activeBindings)}/clic droit/LT · viser</span>
        <span>{controlActionShortcut("hunt.selectWeaponOne", activeBindings)}/{controlActionShortcut("hunt.selectWeaponTwo", activeBindings)} · sélectionner l’arme</span>
        <span>{controlActionShortcut("hunt.weaponPrimary", activeBindings)}/RT · utiliser {weapon.name}</span>
        {isAuthoredMemory ? <span>{controlActionShortcut("hunt.scan", activeBindings)}/LB · observer le repère à portée</span> : <>
          <span>{controlActionShortcut("hunt.toggleMask", activeBindings)} · biomask</span>
          <span>{controlActionShortcut("hunt.cycleVision", activeBindings)} · vision naturelle, thermique, électromagnétique et technologie Yautja</span>
          <span>{controlActionShortcut("hunt.scan", activeBindings)}/LB · scan ({WRISTCOMP_SCAN.signatures.cost} énergie)</span>
          <span>{controlActionShortcut("hunt.wristcompTrack", activeBindings)} · relevé de piste ({WRISTCOMP_SCAN.tracks.cost} énergie)</span>
          <span>{controlActionShortcut("hunt.toggleCloak", activeBindings)} · camouflage</span>
        </>}
        <span>{controlActionShortcut("hunt.useGearOne", activeBindings)}/{controlActionShortcut("hunt.useGearTwo", activeBindings)} · équipements</span>
        {frozenCustomLevel?.restrictions?.medicomp !== false && <span>{controlActionShortcut("hunt.heal", activeBindings)} · Medicomp ({ui.medicomps} charges). S’immobiliser sur un appui pour appliquer le soin.</span>}
        {ui.houndV147 && <span>{controlActionShortcut("hunt.houndOrder", activeBindings)} · ordre suivant au chien</span>}
        <span>{controlActionShortcut("hunt.interact", activeBindings)} · interaction</span>
        <span>{controlActionShortcut("hunt.pause", activeBindings)} · pause</span>
        <span>Manette compatible</span>
      </footer>
      </details>

      {!externallyPaused && missionOpeningOpen && assetsReady ? (
        <HuntViewportDialogV79>
        <div className={presentationStyles.openingBackdrop} style={viewportDialogStyle} data-hunt-dialog-backdrop data-mission-opening-v78>
          <div ref={huntDialogRef} className={presentationStyles.openingPanel}
            role="dialog" aria-modal="true" aria-labelledby="hunt-opening-title" tabIndex={-1}>
            <span className={presentationStyles.openingKicker}>INSERTION · {opening.location}</span>
            <h2 id="hunt-opening-title">{opening.title}</h2>
            <p className={presentationStyles.openingSubtitle}>{opening.subtitle}</p>
            <p>{opening.context}</p>
            <ol>{opening.steps.map(step => <li key={step.id}>{step.label}</li>)}</ol>
            <p className={presentationStyles.openingHint}>Prends le temps de lire. La chasse et son horloge attendent ton départ.</p>
            {ui.boardingCheckpointBlockedV13 && <p role="alert">
              Le point de reprise initial n’a pas été enregistré. Réessaie la sauvegarde pour commencer l’abordage.
            </p>}
            <div className={presentationStyles.openingActions}>
              {ui.boardingCheckpointBlockedV13 && <button type="button" data-native-boarding-retry-v14
                style={styles.primaryButton} onClick={() => retryBoardingCheckpointRefV13.current()}>Réessayer la sauvegarde</button>}
              <button type="button" style={styles.primaryButton} disabled={ui.boardingCheckpointBlockedV13}
                onClick={() => dismissMissionOpeningRef.current()}>Commencer la chasse</button>
              <button type="button" style={styles.ghostButton} disabled={ui.boardingCheckpointBlockedV13}
                onClick={() => dismissMissionOpeningRef.current()}>Passer le briefing</button>
            </div>
          </div>
        </div>
        </HuntViewportDialogV79>
      ) : null}
    </section>
  );
}

/** Screen transitions keep a transform even after their animation ends. Mount
 * viewport dialogs outside that containing block; direct focus/gamepad refs and
 * the existing inert/restore effect still own the same dialog elements. These
 * overlays open only after browser effects have loaded the hunt assets. */
function HuntViewportDialogV79({ children }: { children: ReactNode }) {
  return typeof document === "undefined" ? null : createPortal(children, document.body);
}

/** Derived from the same evaluation as combat; never advances a cooldown. */
function CompanionMeleeStatusV27({ id, readiness }: {
  id: ExpeditionMemberId; readiness: CompanionMeleeReadoutV27;
}) {
  if (readiness.reason === 'inactive') return null;
  const labels = {
    watching: 'Surveille les environs.',
    'out-of-reach': 'Cible hors de portée.',
    'player-in-lane': 'Dégage sa trajectoire pour le laisser frapper.',
    'ally-in-lane': 'Attend que son équipier dégage la trajectoire.',
    ready: 'Prêt à frapper.',
  };
  const label = readiness.reason === 'recovering'
    ? `Reprend sa garde · ${readiness.cooldownSeconds.toFixed(1).replace('.', ',')} s`
    : labels[readiness.reason];
  return <p data-hunt-companion-melee-status-v27={id} data-melee-reason={readiness.reason}
    style={{ margin: '4px 0', fontSize: 12 }}>{label}</p>;
}

function ResourceMeter({
  glyph,
  label,
  value,
  maximum,
  color,
}: {
  label: string;
  value: number;
  maximum: number;
  color: string;
  glyph: "integrity" | "endurance" | "energy";
}) {
  return (
    <label style={styles.resource}>
      <span style={styles.resourceLabel}>
        <span className={presentationStyles.resourceIdentity}><HuntGlyph name={glyph} size={16} />{label}</span>
        <span>{Math.ceil(value)}/{Math.ceil(maximum)}</span>
      </span>
      <meter className={presentationStyles.fieldMeter}
        min={0}
        max={maximum}
        value={value}
        aria-label={label}
        style={{ ...styles.meter, accentColor: color }}
      />
    </label>
  );
}

function sanctuaryWeapon(missionId: MissionDefinition["id"], jammed: boolean, weaponId: WeaponId,
  appearance?: Pick<HunterAppearance, "producedArsenalSelections">) {
  if (missionId !== "volcano-bad-blood") return undefined;
  return { id: weaponId, shotLocked: jammed && WEAPON_BY_ID[weaponId].energyCost > 0, appearance };
}

function ActionButton({
  weaponIcon,
  label,
  shortcut,
  active = false,
  disabled = false,
  onPress,
}: {
  label: string;
  shortcut: string;
  active?: boolean;
  disabled?: boolean;
  weaponIcon?: { id: WeaponId; shotLocked: boolean; appearance?: Pick<HunterAppearance, "producedArsenalSelections"> };
  onPress(): void;
}) {
  return (
    <button
      type="button"
      className={presentationStyles.actionButton}
      data-weapon-control={weaponIcon ? true : undefined}
      onClick={onPress}
      disabled={disabled}
      style={{
        ...styles.actionButton,
        ...(weaponIcon ? { display: "grid", gridTemplateColumns: "auto minmax(0,1fr)", gap: "3px 6px", textAlign: "left" as const } : null),
        ...(active ? styles.actionButtonActive : null),
        ...(disabled ? styles.actionButtonDisabled : null),
      }}
      aria-pressed={active || undefined}
      aria-label={`${label}${weaponIcon?.shotLocked ? ", lancement brouillé" : ""}${shortcut ? `, raccourci ${shortcut}` : ""}`}
    >
      {weaponIcon && <HuntWeaponIcon {...weaponIcon} />}
      <span>{label}{weaponIcon?.shotLocked && <small className={presentationStyles.shotLocked}>Lancement brouillé</small>}</span>
      {shortcut && <kbd style={styles.kbd}>{shortcut}</kbd>}
    </button>
  );
}

function HoundOrdersV147({ hound, disabled, shortcut, onOrder, onLeash, onLeashLength }: {
  hound: HoundUiV147;
  disabled: boolean;
  shortcut: string;
  onOrder(order: HoundOrderIdV147): void;
  onLeash(attached: boolean): void;
  onLeashLength(length: number): void;
}) {
  const condition = hound.dead ? "Mort" : hound.wounded ? "Blessé" :
    houndOrderDefinitionV147(hound.order, hound.aptitude)?.label ?? hound.order;
  return <section className={presentationStyles.houndOrdersV147} aria-label={`Ordres de ${hound.name}`}
    data-hound-current-order={hound.order} data-hound-orders-completed={hound.ordersCompleted}>
    <div className={presentationStyles.houndStatusV147}>
      <strong>{hound.name}</strong>
      <span role="status">{condition}{!hound.dead && !hound.orderDone ? " · en cours" : ""}</span>
      <meter min={0} max={1} value={hound.healthShare} aria-label={`Santé de ${hound.name}`} />
    </div>
    {!hound.dead && hound.tracking && hound.tracking.phase !== "idle" &&
      <p role="status" data-hound-tracking-phase={hound.tracking.phase} style={{ margin: "6px 0", fontSize: 12 }}>
        <strong>{hound.tracking.label}</strong> · {hound.tracking.detail}
      </p>}
    {!hound.dead && <div className={presentationStyles.houndButtonsV147} role="group" aria-label="Ordres du chien">
      {houndOrdersV147(hound.aptitude).filter(order => order.defined).map(order => {
        const unlocked = hound.bond >= order.bond;
        return <button type="button" key={order.id} data-hound-field-order={order.id}
          aria-pressed={hound.order === order.id} title={order.effect}
          disabled={disabled || !unlocked || hound.wounded && order.id !== "recall"} onClick={() => onOrder(order.id)}>
          {order.label}{!unlocked && <small>Lien {order.bond}</small>}
        </button>;
      })}
      <small>{shortcut} · ordre suivant · Stick droit</small>
    </div>}
    {!hound.dead && <div className={presentationStyles.houndButtonsV147} role="group" aria-label="Laisse du chien"
      data-hound-leash-attached={hound.leashAttached} data-hound-leash-tension={hound.leashTension.toFixed(3)}
      data-hound-leash-distance={hound.leashDistance.toFixed(1)} data-hound-leash-length={hound.leashLength}>
      <button type="button" data-hound-leash-toggle aria-pressed={hound.leashAttached}
        disabled={disabled || !hound.leashAttached && !hound.leashCanAttach}
        onClick={() => onLeash(!hound.leashAttached)}
        title={hound.leashAttached ? "Libérer la poignée et laisser le chien partir." : "Fixer la chaîne au collier quand le chien est au pied."}>
        {hound.leashAttached ? "Libérer la laisse" : "Attacher la laisse"}
      </button>
      {hound.leashAttached ? <>
        <div className={presentationStyles.houndLeashLengthsV1} role="group" aria-label="Longueur de la chaîne">
          {[["Courte", HOUND_LEASH_V1.minLength], ["Standard", HOUND_LEASH_V1.length], ["Longue", HOUND_LEASH_V1.maxLength]]
            .map(([label, length]) => <button type="button" key={length} data-hound-leash-length-choice={length}
              disabled={disabled} aria-pressed={hound.leashLength === length}
              title="Le réglage est refusé si la chaîne ne peut pas suivre le trajet actuel."
              onClick={() => onLeashLength(Number(length))}>{label}</button>)}
        </div>
        <meter min={0} max={1} value={hound.leashTension} aria-label="Tension de la laisse" />
        <small>{hound.leashObstructed ? "Chaîne retenue par un obstacle" : hound.leashTension > 0.85 ? "Laisse tendue" : "Laisse souple"}</small>
      </> : !hound.leashCanAttach && <small>Rapproche-toi du collier pour fixer la chaîne.</small>}
    </div>}
  </section>;
}

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  return `${String(minutes).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Base presentation stays local; the scoped module owns responsive controls
// and the briefing overlay without changing global game layouts.
// ---------------------------------------------------------------------------

const styles: Record<string, CSSProperties> = {
  shell: {
    width: "100%",
    maxWidth: 1440,
    margin: "0 auto",
    color: "#e8f7f1",
    fontFamily:
      '"Arial Narrow", "Roboto Condensed", "Segoe UI", system-ui, sans-serif',
    userSelect: "none",
  },
  topBar: {
    display: "grid",
    gridTemplateColumns: "minmax(120px, 1fr) minmax(0, 1.5fr) auto",
    alignItems: "center",
    gap: "clamp(6px, 1.4vw, 18px)",
    padding: "clamp(8px, 1.2vw, 12px) clamp(8px, 1.2vw, 14px)",
    background: "linear-gradient(180deg, #07100fcc, #030706f2)",
    border: "1px solid #7ab79e44",
    borderBottom: 0,
    borderRadius: "16px 16px 0 0",
  },
  identity: {
    minWidth: 0,
    display: "grid",
    gap: 2,
  },
  phaseTag: {
    fontSize: 10,
    fontWeight: 900,
    letterSpacing: "0.2em",
  },
  missionTitle: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontSize: 17,
    letterSpacing: "0.04em",
  },
  planet: {
    color: "#a7bbb4",
    fontSize: 12,
    letterSpacing: "0.1em",
  },
  plasmaReadout: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "6px 18px",
    padding: "8px 14px",
    fontSize: 13,
    background: "#0b1717",
    borderInline: "1px solid #7ab79e44",
  },
  resourceGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(76px, 1fr))",
    gap: 10,
  },
  resource: {
    display: "grid",
    gap: 3,
    minWidth: 0,
  },
  resourceLabel: {
    display: "flex",
    justifyContent: "space-between",
    gap: 6,
    color: "#b5c8c1",
    fontSize: 10,
    letterSpacing: "0.04em",
  },
  meter: {
    width: "100%",
    height: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    border: "1px solid #8ed1b766",
    borderRadius: 10,
    background: "#11201bcc",
    color: "#e8f7f1",
    fontSize: 18,
    cursor: "pointer",
  },
  // V202 — lecture du masque : bandeau translucide aux coins taillés, glyphes rouges du tri-laser,
  // la scène reste visible derrière ; le détail reste lisible mais compact.
  objectiveBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 20,
    minHeight: 54,
    padding: "7px 16px",
    background: "linear-gradient(90deg, #050b0ee6, #050b0ea6 60%, #050b0e66)",
    borderTop: "1px solid #e4472f66",
    clipPath: "polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))",
    boxShadow: "inset 3px 0 0 #e4472f",
  },
  objectiveKicker: {
    display: "block",
    marginBottom: 2,
    color: "#ff8a6a",
    fontSize: 9,
    fontWeight: 900,
    letterSpacing: "0.22em",
    textShadow: "0 0 6px #e4472f88",
  },
  objectiveTitle: {
    display: "block",
    fontSize: 15,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
    color: "#ffe3cf",
  },
  objectiveDetail: {
    display: "block",
    maxWidth: 680,
    marginTop: 2,
    color: "#c8b8a6",
    fontSize: 11,
    lineHeight: 1.35,
  },
  stats: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: "4px 14px",
    color: "#c8d9d3",
    fontSize: 10,
    letterSpacing: "0.04em",
  },
  bossBar: {
    display: "grid",
    gridTemplateColumns: "minmax(170px, auto) 1fr",
    alignItems: "center",
    gap: 16,
    padding: "7px 16px",
    background: "#160b0be8",
    borderInline: "1px solid #ff655944",
    borderTop: "1px solid #ff655933",
  },
  bossLabels: {
    display: "grid",
    gap: 1,
    fontSize: 12,
    letterSpacing: "0.06em",
  },
  canvasFrame: {
    position: "relative",
    width: "100%",
    overflow: "hidden",
    background: "#020504",
    border: "1px solid #7ab79e44",
    boxShadow: "0 22px 70px #00000099",
  },
  canvas: {
    display: "block",
    width: "min(100%, calc(177.7778svh - 298.6667px))",
    height: "auto",
    margin: "0 auto",
    aspectRatio: "16 / 9",
    touchAction: "none",
    cursor: "crosshair",
  },
  loading: {
    position: "absolute",
    inset: 0,
    display: "grid",
    placeItems: "center",
    background: "#020706cc",
    color: "var(--hunt-accent)",
    fontSize: 13,
    fontWeight: 800,
    letterSpacing: "0.16em",
    pointerEvents: "none",
  },
  message: {
    position: "absolute",
    left: "50%",
    bottom: 18,
    transform: "translateX(-50%)",
    maxWidth: "min(84%, 760px)",
    padding: "9px 14px",
    border: "1px solid #9de8ca55",
    borderRadius: 9,
    background: "#06100ee8",
    color: "#eafbf4",
    boxShadow: "0 10px 30px #00000088",
    textAlign: "center",
    fontSize: 12,
    letterSpacing: "0.03em",
    pointerEvents: "none",
  },
  trophyTimer: {
    position: "absolute",
    top: 16,
    left: "50%",
    transform: "translateX(-50%)",
    minWidth: "min(82%, 320px)",
    display: "grid",
    gap: 4,
    padding: "8px 14px",
    border: "1px solid var(--hunt-accent)",
    borderRadius: 8,
    background: "#06100eee",
    color: "var(--hunt-accent)",
    fontSize: 12,
    fontWeight: 900,
    letterSpacing: "0.12em",
    textAlign: "center",
    pointerEvents: "none",
  },
  trophyCueLabel: {
    color: "#f4fff9",
    fontSize: 18,
    letterSpacing: "0.18em",
  },
  trophyRhythmTrack: {
    height: 6,
    overflow: "hidden",
    border: "1px solid #bcefdc66",
    borderRadius: 999,
    background: "#020504",
  },
  trophyRhythmFill: {
    display: "block",
    height: "100%",
    background:
      "linear-gradient(90deg, #d9664f 0 16%, #73d8a6 18% 78%, #d9664f 84%)",
  },
  modalBackdrop: {
    position: "absolute",
    inset: 0,
    zIndex: 5,
    display: "grid",
    placeItems: "center",
    padding: 22,
    background: "#010302d9",
    backdropFilter: "blur(5px)",
  },
  modal: {
    width: "min(100%, 580px)",
    maxHeight: "calc(100% - 16px)",
    overflowY: "auto",
    padding: "24px",
    border: "1px solid #9de8ca55",
    borderRadius: 16,
    background:
      "linear-gradient(155deg, #11211df7, #050908f7 72%)",
    boxShadow: "0 24px 70px #000000cc",
    textAlign: "center",
  },
  modalKicker: {
    color: "var(--hunt-accent)",
    fontSize: 10,
    fontWeight: 900,
    letterSpacing: "0.18em",
  },
  modalTitle: {
    margin: "8px 0 7px",
    color: "#f1fff9",
    fontSize: "clamp(22px, 4vw, 34px)",
    lineHeight: 1.05,
  },
  modalCopy: {
    margin: "0 auto 20px",
    color: "#afc1ba",
    fontSize: 13,
    lineHeight: 1.55,
  },
  modalActions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 9,
  },
  primaryButton: {
    minHeight: 42,
    padding: "9px 18px",
    border: "1px solid var(--hunt-accent)",
    borderRadius: 9,
    background: "var(--hunt-accent)",
    color: "#04100c",
    fontWeight: 900,
    cursor: "pointer",
  },
  secondaryButton: {
    minHeight: 42,
    padding: "9px 18px",
    border: "1px solid #9de8ca77",
    borderRadius: 9,
    background: "#12241ed9",
    color: "#e6f7f0",
    fontWeight: 800,
    cursor: "pointer",
  },
  ghostButton: {
    minHeight: 42,
    padding: "9px 14px",
    border: 0,
    borderRadius: 9,
    background: "transparent",
    color: "#a8bbb3",
    cursor: "pointer",
  },
  controls: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    padding: "12px 0",
  },
  moveControls: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 52px)",
    gridAutoRows: 52,
    alignContent: "start",
    gap: 7,
  },
  controlButton: {
    minWidth: 48,
    minHeight: 48,
    border: "1px solid #9de8ca55",
    borderRadius: 12,
    background: "#0b1714e8",
    color: "#eafff7",
    fontSize: 19,
    fontWeight: 900,
    touchAction: "none",
    cursor: "pointer",
  },
  actionControls: {
    display: "flex",
    flex: 1,
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 7,
  },
  actionButton: {
    minHeight: 48,
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 10px",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "#769e8e55",
    borderRadius: 10,
    background: "#0a1311e8",
    color: "#dcebe5",
    fontSize: 11,
    fontWeight: 800,
    touchAction: "manipulation",
    cursor: "pointer",
  },
  actionButtonActive: {
    borderColor: "var(--hunt-accent)",
    background: "#15342b",
    color: "var(--hunt-accent)",
    boxShadow: "inset 0 0 18px #5ee8b822",
  },
  actionButtonDisabled: {
    opacity: 0.48,
    cursor: "not-allowed",
    filter: "grayscale(0.45)",
  },
  kbd: {
    minWidth: 22,
    padding: "3px 5px",
    border: "1px solid #9de8ca44",
    borderRadius: 5,
    background: "#020504",
    color: "#9eb2aa",
    fontFamily: "inherit",
    fontSize: 9,
    textAlign: "center",
  },
  help: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: "5px 15px",
    padding: "8px 12px 16px",
    color: "#859991",
    fontSize: 10,
    letterSpacing: "0.03em",
  },
};
