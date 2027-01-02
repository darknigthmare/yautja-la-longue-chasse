"use client";
/** The Isles V1 · open-world mode (docs/campagne/MODE_THE_ISLES_20261121.md, section 15.2):
 * the view prototype on the test island, the reverse hunt on Verdant, solo against the AI,
 * and Verdant in free hunt (step 4). The free hunt keeps its progress in its own `islesV1`
 * profile; nothing here touches the campaign. */
import {useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type RefObject, type SetStateAction} from "react";
import { GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import { defaultSave } from "./save";
import { GameAudio } from "./sound";
import { selectedProducedArsenal } from "./producedArsenal";
import { PHG_CROSSBOLT_V282 } from "./systems/phgCrossboltV282";
import {huntProjectileVisionV276} from "./systems/huntWeaponEffectsV276";
import { hunterBodyPartPath } from "./hunterVisuals";
import {stepHoldTogglesV112,normalizeHuntAccessibilityV112} from "./systems/huntAccessibilityV112";
import {anatomyBodyMassV112} from "./systems/anatomyHarvestV112";
import { effectiveArmorStats } from "./systems/arsenal";
import { hunterMeleeWeaponFor, resolveHunterWeaponAttack } from "./systems/huntSystems";
import { resolveWeaponModelGameplay } from "./systems/weaponModelGameplay";
import type {GearId} from "./types";
import type { YautjaVocalCue, YautjaVocalReceipt } from "./systems/yautjaVocalAudio";
import { cycleVisionMode, type VisionMode, type VisionRenderMode } from "./visionMaterials";
import { biomaskConditionLabelV1, biomaskOnlineV1, biomaskWornV1, type BiomaskCommandV1, type BiomaskLifecycleV1 } from "./systems/biomaskLifecycleV1";
import { sampleBiomaskPresentationV1 } from "./biomaskPresentationV1";
import { biomaskVisionLabelV1 } from "./biomaskVisionV1";
import { createIslesBiomaskV1, commandIslesBiomaskV1, stepIslesBiomaskV1, damageIslesBiomaskV1, damageIslesGroundBiomaskV5,
  exportIslesBiomasksV1, islesGroundBiomaskV1, islesBiomaskCanvasStateV1, islesBiomaskVisionV1, islesBiomaskContactSessionV5,
  type IslesBiomaskInputV1, type IslesBiomaskResultV1 } from "./isles/islesBiomaskV1";
import { mitigateIslesBiomaskHitV3 } from "./isles/islesBiomaskCombatV3";
import { createIslesGroundMaskSurfaceV5, type IslesGroundMaskContactV5 } from "./isles/islesGroundMaskGeometryV5";
import { createIslesLocalGroundMaskAudioV5 } from "./isles/islesLocalGroundMaskAudioV5";
import { islesShotTargetV3, type IslesShotContactV3 } from "./isles/islesShotContactV3";
import { freshPredatorLeapState, stepPredatorLeap, suspendPredatorLeap } from "./systems/predatorLeap";
import { solvePredatorLeapRig } from "./hunterLeapPose";
import {ISLES_FAUNA_SENSES_V2, islesBossTelegraphGainV2, islesBossTelegraphV2, islesFaunaWithSensesV2, islesPeopleWithReactionsV2, islesScentAirV2, islesScentNoteV2, islesWindGustV2,
  ISLES_PEOPLE_SCENT_V2, islesPeopleScentNoteV2, islesPeopleWithScentV2} from "./isles/islesActorSensesV2";
import {islesEcosystemWindV1} from "./isles/islesEcosystemSensesV1";
import {islesFaunaWithBehaviourV1} from "./isles/islesFaunaTacticsV1";
import {ISLES_BOSS_TACTICS_V1, islesBossFightPoseV1, islesBossRulesWithTacticsV1} from "./isles/islesBossTacticsV1";
import {createIslesHunterMotionV1, islesHunterRigFrameV1, stepIslesHunterMotionV1} from "./isles/islesHunterMotionV1";
import { sampleYautjaCloakV267, normalizeYautjaEffectsPreferences, yautjaCloakStyleForMaskV267, yautjaMaskHasLensesV267, type YautjaCloakRupture } from "./biomaskStealthEffectsV267";
import { islesHunterLoadoutV268, type IslesHunterLoadoutV268 } from "./isles/islesHunterLoadoutV268";
import { createIslesEquipmentV268, stepIslesEquipmentV268, suspendIslesEquipmentV268, confirmIslesWeaponHitV268,
  islesWeaponLoadedV283, islesWeaponModelIdV283, islesMeleeWeaponForV283, islesWeaponHeatV283,
  damageIslesReconV284,islesReconStateV284,islesObservedTargetsV284,islesWeaponAssistanceV284,type IslesWeaponHitV268,type IslesArsenalTargetV268 } from "./isles/islesEquipmentV268";
import {createIslesWeaponStatusesV284,confirmIslesWeaponStatusContactV284,stepIslesWeaponStatusesV284,
  islesWeaponStatusViewsV284,clearIslesWeaponStatusesV284} from "./isles/islesWeaponStatusesV284";
import {createIslesWeaponFeedbackV284,recordIslesWeaponActivationsV284,sampleIslesWeaponFeedbackV284} from "./isles/islesWeaponFeedbackV284";
import {stepIslesPlasmaLockV284,type IslesPlasmaLockV284} from "./isles/islesPlasmaLockV284";
import {islesProjectileSegmentClearV283} from "./isles/islesProjectileCollisionV283";
import { islesGamepadCodesV268, islesKeyboardCodesV268 } from "./isles/islesInputV268";
import {collectIslesSubjectsV268} from "./isles/islesSessionSubjectsV268";
import type {IslesCompanionTargetV268} from "./isles/islesCompanionTargetV268";
import {createIslesFieldcraftV268,stepIslesFieldcraftV268,commandIslesFieldcraftV268,islesFieldcraftViewV268,exportIslesFieldcraftV268,recordIslesFieldcraftDamageV268,
  type IslesFieldcraftInputV268,type IslesFieldcraftCommandV268,type IslesFieldcraftResultV268} from "./isles/islesFieldcraftV268";
import {createIslesHunterSupportV268,stepIslesHunterSupportV268,commandIslesHoundV268,commandIslesCompanionV268,damageIslesHunterSupportV268,resolveIslesSupportHitV268,requestIslesHunterTechniqueV268,
  createIslesHunterReactionsV268,applyIslesHunterReactionV268,stepIslesHunterReactionsV268,type IslesHunterSupportInputV268} from "./isles/islesHunterSupportV268";
import {IslesFieldPanelV268,IslesSupportPanelV268,islesSupportRefusalV268,type IslesSupportCommandV268} from "./isles/IslesFieldPanelsV268";
import {houndOrdersV147} from "./systems/huntingHoundsV147";
import {convoquerIslesCompagnonV1,createIslesCompagnonsV1,damageIslesCompagnonV1,islesCompagnonCibleDepuisSujetV1,islesCompagnonFonctionContextuelleV1,islesCompagnonLegendaireProcheV1,
  islesCompagnonsVueV1,renvoyerIslesCompagnonV1,stepIslesCompagnonsV1,type IslesCompagnonsContexteV1,type IslesCompagnonsRulesV1,type IslesCompagnonsVueV1} from "./isles/islesCompagnonsV1";
import compagnonsJson from "./data/islesCompagnonsV1.json";
import {expeditionMemberAppearance,expeditionMemberLoadout,type ExpeditionMemberId} from "./systems/planetInsertion";
import { previewIslesLeapV268 } from "./isles/islesLeapV268";
import type {ModularHunterCanvasFrame} from "./HuntCanvas";
import {buildIslesHunterAppearanceV269,type IslesHunterPresentationFrameV269} from "./isles/islesHunterPresentationV269";
import {createIslesRemoteHuntersV269,type IslesRemoteHunterInputV269} from "./isles/islesRemoteHunterV269";
import {createIslesRemoteAudioV270,type IslesRemoteAudioPeerV270} from "./isles/islesRemoteAudioV270";
import {sampleIslesVocalOcclusionV281} from "./isles/islesVocalOcclusionV281";
import {createIslesRemoteBiomaskAudioV4,type IslesRemoteBiomaskPeerV4} from "./isles/islesRemoteBiomaskAudioV4";
import {islesBiomaskSfxEventV4} from "./isles/islesBiomaskSfxV4";
import {publishIslesVocalOnsetV272} from "./isles/islesVocalOnsetV272";
import {createIslesFrameSchedulerV277, createIslesLocalHandshakeV277} from "./isles/islesFrameSchedulerV277";
import {createIslesQaFlashYieldV277} from "./isles/islesQaFlashYieldV277";
import {createYautjaMaskOpticsV270,type YautjaMaskFlashCauseV270} from "./biomaskOpticsV270";
import {createIslesWorldClockV269} from "./isles/islesWorldClockV269";
import {createIslesNetClientV1,islesRoomUrlV1} from "./isles/islesNetClientV1";
import tuningJson from "./data/islesTuningV1.json";
import wolfToolsJson from "./data/islesWolfToolsV1.json";
import {createIslesWolfV1, islesWolfCleanTargetV1, islesWolfSampleTargetV1, islesWolfSampledV1, islesWolfSpeciesV1, islesWolfTrailTextV1, islesWolfTrailV1, type IslesWolfRulesV1} from "./isles/islesWolfToolsV1";
import testMapJson from "./data/islesMapTestV1.json";
import verdantMapJson from "./data/islesMapVerdantV1.json";
import rulesJson from "./data/islesReverseHuntV1.json";
import reverseMapsJson from "./data/islesReverseHuntMapsV1.json";
import reverseMapsV2Json from "./data/islesReverseHuntV2Maps.json";
import frostIsleReverseJson from "./data/islesReverseHuntV2MapFrostIsle.json";
import gullPierReverseJson from "./data/islesReverseHuntV2MapGullPier.json";
import ashgroveReverseJson from "./data/islesReverseHuntV2MapAshgrove.json";
import {createReverseHazardsV2, reverseHazardGaugesV2, reverseMapHazardsV2, reverseMapsWithV2, stepReverseHazardsV2, type ReverseMapsFileV2} from "./isles/islesReverseHuntV2Maps";
import tallgrassMapJson from "./data/islesMapTallgrassV1.json";
import saltmarshMapJson from "./data/islesMapSaltmarshV1.json";
import hollowpineMapJson from "./data/islesMapHollowpineV1.json";
import calderDocksMapJson from "./data/islesMapCalderDocksV1.json";
import dustwaterMapJson from "./data/islesMapDustwaterV1.json";
import {ISLES_HUD_MARKER_PANELS_V1,layoutIslesWorldMarkersV1,type IslesHudRectV1} from "./isles/hud/islesHudMarkerLayoutV1";
import freeRulesJson from "./data/islesFreeHuntV1.json";
import verdantWorldJson from "./data/islesVerdantWorldV1.json";
import modelsJson from "./data/islesModelsV1.json";
import {altarFragments, nearbyAltarFragments, recordAltarFragment, recoveredAltarCount} from "./isles/islesAltarFragmentsV211";
import archipelagoBaseJson from "./data/islesArchipelagoV1.json";
import {createArchipelagoWorldV1, type IslesArchipelagoSourceV1, type IslesArchipelagoWorldV1, type IslesLivingSourceV1} from "./isles/islesArchipelagoGenV1";
import livingBaseJson from "./data/islesLivingWorldV1.json";
import meteoSaisonsJson from "./data/islesMeteoSaisonsV1.json";
import {createIslesFilV1, exportIslesFilV1, ISLES_FIL_RULES_V1, islesFilDenouementDuV1, islesFilVueV1, stepIslesFilV1, type IslesFilEvenementV1, type IslesFilVueV1} from "./isles/islesFilDeChasseV1";
import {IslesFilDeChassePanelV1} from "./isles/IslesFilDeChassePanelV1";
import lieuxMobilierJson from "./data/islesLieuxMobilierV1.json";
import {islesLieuxLivingV1, type IslesLieuxMobilierV1} from "./isles/islesLieuxMobilierV1";
import verticaliteJson from "./data/islesVerticaliteV1.json";
import {islesVerticaliteClimbMaxV1, islesVerticaliteLivingV1, islesVerticalitePercheV1, islesVerticalitePrisesClimbV1, type IslesVerticaliteV1} from "./isles/islesVerticaliteV1";
import traverseeJson from "./data/islesTraverseeV1.json";
import {createIslesLevelDesignPlayHostV1} from "./isles/islesLevelDesignPlayHostV1";
import {islesTraverseeCouloirV1, islesTraverseeIndiceV1, islesTraverseeSpeedV1, islesTraverseeWeatherV1, type IslesTraverseeHereV1, type IslesTraverseeRulesV1} from "./isles/islesTraverseeV1";
import lieuxMondeJson from "./data/islesLieuxMondeV1.json";
import {islesLieuxMondeKeepRightV1, islesLieuxMondeLivingV1, type IslesLieuxMondeV1} from "./isles/islesLieuxMondeV1";
import bibleWorldJson from "./data/islesBibleWorldV1.json";
import bibleNihonJson from "./data/islesBibleWorldNihonV1.json";
import bibleLifeJson from "./data/islesBibleWorldLifeV1.json";
import {islesBibleAnchorV1, islesBibleGeneratorV1, islesBibleLivingWithNihonV1, islesBiblePlaceAtV1, islesBibleSourceWithNihonV1, islesBibleWorldWithNihonV1, type IslesBibleNihonV1, type IslesBibleWorldV1} from "./isles/islesBibleWorldZonesV1";
import {islesBibleLivingWithLifeV1, type IslesBibleLifeV1} from "./isles/islesBibleWorldLifeV1";
import natureJson from "./data/islesTerrainNatureV1.json";
import builtInteriorsJson from "./data/islesBuiltInteriorsV1.json";
import {ISLES_VIE_DIVE_CLEARANCE_V1, ISLES_VIE_DRAWN_DEPTH_V1, ISLES_VIE_FAR_REACH_V1, ISLES_VIE_SHORE_REACH_V1, islesVieDiveReadingV1, islesVieSeaCellV1, islesVieShoreMetersV1} from "./isles/islesVieSeaV1";
import {islesTerrainWrecksV1, type IslesTerrainSeaCellV1, type IslesTerrainSeabedRulesV1} from "./isles/islesTerrainSeabedV1";
import {islesCellHashV1} from "./isles/islesTerrainSurfaceV1";
import {islesTerrainTideBoundsV1, islesTerrainTideStateV1, type IslesTerrainTideRulesV1} from "./isles/islesTerrainTidesV1";
import type {IslesPropFacingRulesV1} from "./isles/islesPropsV1";
import livingLookJson from "./data/islesLivingLookV1.json";
import ecosystemJson from "./data/islesEcosystemV1.json";
import ecosystemeV2Json from "./data/islesEcosystemeV2.json";
import {createIslesEcosystemeRulesV2, createIslesEcosystemeV2, exportIslesEcosystemeV2, islesEcosystemeGroupPresentV2, islesEcosystemeKillV2, islesEcosystemeReactV2,
  islesEcosystemeSiteFromTilesV2, islesEcosystemeSteerV2, stepIslesEcosystemeV2, type IslesEcosystemeDataV2, type IslesEcosystemeEventV2} from "./isles/islesEcosystemeV2";
import {createIslesVieFaunaV1, createIslesVieRulesV1, exportIslesViePopulationV1, islesVieFaunaRulesV1, islesVieFormPartsV1, islesVieKillV1, islesVieLabelV1, islesVieMemberV1,
  islesVieNearestTrackV1, stepIslesVieFaunaV1} from "./isles/islesVieFaunaV1";
import type {IslesEcosystemDataV1, IslesEcosystemLivingV1} from "./isles/islesEcosystemV1";
import trafficVieJson from "./data/islesTrafficV1.json";
import residentsVieJson from "./data/islesResidentsV1.json";
import {createIslesCivilsMemoireV1, ISLES_CIVILS_MEMOIRE_V1, islesCivilsPeopleRulesV1, islesCivilsZoneAtV1, islesZoneIncidentV1, islesZoneMemoryTextV1,
  stepIslesCivilsMemoireV1, type IslesCivilsResidentsV1} from "./isles/islesCivilsMemoireV1";
import {createIslesRumeursV1, ISLES_RUMEURS_V1, islesRumeurKindOfTypeV1, islesRumeursFromSaveV1, islesRumeursPeopleRulesV1, islesRumeursSaveV1, islesRumeurSignalTextV1,
  islesRumeurVisitorsDueV1, stepIslesRumeursV1, type IslesRumeurVisitorKindV1} from "./isles/islesRumeursV1";
import {createIslesVieRoadV1, islesVieRoadSignsV1, createIslesVieSeaBuildV1, islesVieBoatsV1, islesVieRoadSignalsV1, islesVieRoadViewV1, stepIslesVieRoadV1, type IslesVieRoadRulesV1, type IslesVieSeaBuildV1} from "./isles/islesVieTrafficV1";
import type {IslesSeaRulesV1, IslesSeaV1} from "./isles/islesTrafficSeaV1";
import {createIslesVieResidentsV1, exportIslesVieResidentsV1, islesVieBindV1, islesVieCardV1, islesVieChildWitnessV1, islesVieNotorietyTextV1, islesVieOutfitV1,
  islesViePeopleRulesV1, islesVieResidentDiedV1, islesVieServicesTextV1, islesVieSitesV1, islesVieWitnessV1, stepIslesVieResidentsV1, type IslesVieResidentsDataV1, type IslesVieResidentsStateV1} from "./isles/islesVieResidentsV1";
import {createIslesLookCacheV1, type IslesLivingLookRulesV1} from "./isles/islesLivingLookV1";
import {animalHasBodyV1} from "./isles/islesAnimalBodyV1";
import {islesLightningAtV1, islesWeatherAtV1, islesWeatherStopsV1, type IslesWeatherRulesV1, type IslesWeatherV1} from "./isles/islesWeatherV1";
import {islesSaisonAtV1, islesSaisonFaunaRulesV1, islesSaisonMeteoRulesV1, islesSaisonSnowLineV1, islesSaisonTeinteCssV1, islesSaisonTeinteV1, islesSolEffetV1,
  islesSolHistoriqueV1, islesSolV1, type IslesMeteoSaisonsRulesV1, type IslesSolEffetV1, type IslesSolV1} from "./isles/islesMeteoSaisonsV1";
import {clearDeliveredIslesBossSpoilsV1, openExpiredIslesBossSpoilsV1, registerIslesBossSpoilKillsV1, rememberIslesBossSpoilV1, restoreIslesBossSpoilsV1, visibleIslesBossSpoilsV1} from "./isles/islesBossSpoilsV1";
import {createIslesTrophyStateV1, deliverIslesTrophiesV1, dropIslesTrophiesV1, islesTrophyTargetV1, recordIslesKillV1, stepIslesTrophyV1} from "./isles/islesTrophyV1";
import {createIslesFaunaV1, damageIslesFaunaV1, islesFaunaRemoteDeathV1, islesFaunaLegendaryDayV1, islesFaunaSpawnLegendaryV1, islesFaunaSpawnMissionPreyV1, islesFaunaViewV1, stepIslesFaunaV1, type IslesFaunaLegendaryV1,
  type IslesFaunaRulesV1} from "./isles/islesFaunaV1";
import missionsJson from "./data/islesMissionsV1.json";
import missionsIlesJson from "./data/islesMissionsIlesV1.json";
import bossesJson from "./data/islesBossesV1.json";
import interactPriorityJson from "./data/islesInteractPriorityV1.json";
import {createIslesDamageLedgerV1, islesBossChoiceCarriedAwayV1, islesDamageSharesV1, islesInteractAmbientV1, islesInteractMissionClaimV1, recordIslesDamageV1, type IslesInteractPriorityRulesV1} from "./isles/islesInteractPriorityV1";
import {createIslesBossObserverV1} from "./isles/islesBossAppearanceV1";
import {createIslesBossV1, createIslesHeatV1, islesBossChoiceV1, islesBossHitTargetV1, islesHeatBlizzardV1, islesHeatExposedV1, islesHeatNearSourceV1, islesHeatSourcesV1, stepIslesBossV1,
  stepIslesHeatV1, type IslesBossEffectsV1, type IslesBossesRulesV1, type IslesBossStateV1, type IslesBossWeaponV1} from "./isles/islesBossV1";
import {createIslesMissionStateV1, islesMissionBossV1, islesMissionCuesV1, islesMissionPointV1, islesMissionPopulationV1, islesMissionsGrandesV1, islesMissionsMergeV1,
  islesMissionTargetIdV1, stepIslesMissionV1, type IslesMissionsRulesV1, islesMissionsWithSignatureV1, islesMissionLegendaryV1, islesMissionWantsBeastV1, islesMissionPreyV1, islesMissionCueInReachV1} from "./isles/islesMissionsV1";
import huntJson from "./data/islesArchipelagoHuntV1.json";
import {createIslesHuntBoardV1, islesHuntBoardContractsV1, islesHuntBoardPlaceV1, islesHuntBountyPointV1, islesHuntBountyRadioV1, islesHuntBountySpawnsV1, islesHuntBountyZoneV1, islesHuntClaimBountyV1,
  islesHuntClockV1, islesHuntContractsV1, islesHuntHonorV1, islesHuntKillTargetV1, islesHuntKillV1, islesHuntNewDayV1, islesHuntOpenBountiesV1, islesHuntPeopleRulesV1, islesHuntReadV1,
  islesHuntSourcesV1, islesHuntViewV1, type IslesHuntRulesV1, type IslesHuntSourcesV1, type IslesHuntViewV1} from "./isles/islesArchipelagoHuntV1";
import {ISLES_UNDERGROUND_REACH_V1, islesSouterrainsV2NetworksV1, islesUndergroundPlacesV1} from "./isles/islesUndergroundRegistryV1";
import souterrainsV2Json from "./data/islesSouterrainsV2.json";
import {islesSouterrainFloodV2, type IslesSouterrainsRulesV2} from "./isles/islesSouterrainsV2";
import {islesSouterrainAccessesV2, islesSouterrainHereV2, islesSouterrainHudLineV2, islesSouterrainMarkersV2, islesSouterrainNearAccessV2, islesSouterrainPassageV2,
  islesSouterrainPlayRulesV2, type IslesSouterrainHereV2} from "./isles/islesSouterrainsPlayV2";
import {islesUndergroundEntrancesV1, islesUndergroundOriginV1, islesUndergroundSpawnV1, type IslesUndergroundKindV1} from "./isles/islesUndergroundV1";
import {islesActiveEventsV1, islesEventHazardDamageV1, islesEventsKeyV1, islesEventWeatherV1, islesPeopleRulesWithEventsV1, type IslesActiveEventV1,
  type IslesEventsRulesV1} from "./isles/islesEventsV1";
import {createIslesPeopleV1, ISLES_PEOPLE_TUNING_V1, islesPeopleDayV1, damageIslesPeopleV1, islesDriverReactionsV1, islesPeopleRepopulateZonesV1, islesPeopleRemoteDeathV1, islesPeopleSpawnNamedV1, islesPeopleAfterDeathV1, islesPeopleAlertV1, islesPeopleClearAlertV1, islesPeopleTrespassV1, islesPeopleForceServiceV1, islesPeopleDissolveBodyV1, islesPeopleViewV1, stepIslesPeopleV1, type IslesPeopleRulesV1, type IslesPeopleStateV1} from "./isles/islesPeopleV1";
import {createIslesTransportNetworkV1, islesNearestStopV1, islesRideStepV1, islesVehicleDeckV1, islesVehicleDelaysStepV1, islesVehiclesAtV1, withIslesLinePathV1,
  islesTrainCarsV1, type IslesLivingTransportV1, type IslesVehicleDelayV1, type IslesVehicleV1} from "./isles/islesTransportV1";
import {nearestWalkableV1} from "./isles/islesPathV1";
import {screenToWorldMoveV1, stepCameraLeadV1, viewBasisV1, type IslesCameraTuningV1} from "./isles/islesCameraV1";
import {groundAtV1, heightAtV1, kindAtV1, isWalkableV1, isTreeKindV1, markerV1, parseIslesMapV1, tileAtV1, tileCenterV1, type IslesMapSourceV1, type IslesMapV1} from "./isles/islesMapV1";
import {createIslesActorV1, stepIslesActorV1, type IslesActorV1, type IslesCloakTuningV1, type IslesMovementTuningV1, type IslesMoveInputV1} from "./isles/islesMovementV1";
import {applyReverseWeaponHitV268, createReverseHuntV1, reverseHumanConcealedV1, reverseLabelsV1, reversePhaseLabelV1, stepReverseHuntV1, type ReverseHuntRulesV1, type ReverseHuntStateV1, type ReverseRoleIdV1, type ReversePieceIdV1} from "./isles/islesReverseHuntV1";
import {reverseMapDefV1, reverseMapListV1, reverseMapRulesV1, type ReverseMapsFileV1} from "./isles/islesReverseHuntMapsV1";
import {reverseTrainingMatchRulesV1} from "./isles/islesReverseHuntTrainingV1";
import {islesBossArenaInsideV1, islesBossArenaKeepOutV1, islesBossArenaV1, type IslesBossArenaDefV1, type IslesBossArenaV1} from "./isles/islesBossArenaV1";
import {createIslesReverseTrainingHostV1, islesReverseTrainingChoicesV1, ISLES_REVERSE_TRAINING_HOST_RULES_V1, type IslesReverseTrainingViewV1} from "./isles/islesReverseTrainingHostV1";
import {applyFreeHuntWeaponHitV268, atVerdantRack, prepareVerdantWeapon, createFreeHuntV1, freeHuntClockV1, freeHuntReputationV1, stepFreeHuntV1, type FreeHuntRulesV1, type FreeHuntStateV1, type FreeHuntWorldV1, lineOfSightFreeV1} from "./isles/islesFreeHuntV1";
import {isIslesBossSpoilKindV1, islesReputationV1, loadIslesProfileV1, recordIslesAsymMatchV1, saveIslesProfileV1, type IslesReadyWeapon, type IslesProfileV1, type IslesStorageV1} from "./isles/islesSaveV1";
import {generateIslesWorldV1, type IslesWorldSourceV1} from "./isles/islesWorldGenV1";
import {decorKitDataV1} from "./isles/islesDecorKitV1";
import {createIslesSceneV1, type IslesModelSpecV1, type IslesSceneV1, type IslesViewEntityV1} from "./isles/islesSceneV1";
import {islesFirstPersonMoveV1,islesFirstPersonRayV1} from "./isles/islesFirstPersonV1";
import {aimIslesFpsV1,createIslesFpsControlV1,islesFpsAimViewV1,islesFpsStickLookV1,islesFpsEyeHeightV1,islesFpsViewV1,lookIslesFpsV1,releaseMovedIslesPostV1,selectIslesPresentationV1,type IslesPresentationV1} from "./isles/islesFpsControlsV1";
import {drawFpsHandsV1,fpsHandsAssetPathsV1,resolveFpsHandsLayoutV1,projectFpsHandsPointV1,type FpsHandsFrameV1} from "./fps/fpsHandsV1";
import {drawFpsImmersionMeterV1,fpsImmersionV1} from "./fps/fpsImmersionV1";
import {drawFpsRiteHandsV1} from "./fps/fpsRiteHandsV1";
import {clearFpsGripV1,observeFpsGripV1} from "./fps/fpsGripGestureV1";
import {riteOperationSecondsV77} from "./systems/ritesOfHuntV77";
import {islesHandSurfaceV1,islesHumanBladeContactV1} from "./fps/fpsHandSurfaceV1";
import { clearFpsHudBottomOcclusionV1, fpsHandsDiagnosticsV1, fpsHudBottomOcclusionV1,
  measureFpsHudBottomOcclusionV1 } from "./fps/fpsHandsDiagnosticsV1";
import {fpsArsenalAssetPathsV1,resolveFpsArsenalItemV1,type FpsActiveItemV1} from "./fps/fpsArsenalV1";
import {stepIslesFpsPlasmaLockV1,type IslesFpsPlasmaLockV1} from "./isles/islesFpsPlasmaTargetingV1";
import {resolveFpsTargetingPresentationV1,type FpsTargetingPoseV1} from "./fps/fpsTargetingPresentationV1";
import {currentHuntMeleeAttack} from "./systems/huntMeleeCombat";
import {weaponModelChargeRatio,resolveWeaponModelAttack} from "./systems/weaponModelGameplay";
import {drawFpsBiomaskHudV1,fpsBiomaskHudChargeBarV1,fpsBiomaskHudReadoutBottomV1,type FpsBiomaskHudFrameV1} from "./fps/fpsBiomaskHudV1";
import {hunterLaserHex} from "./hunterLaserOptics";
import cloudConfigJson from "./data/cloudAccountConfigV71.json";
import {CLOUD_SESSION_KEY_V71, parseCloudSessionV71} from "./systems/cloudAccountRestV71";
import {ISLES_RETURN_MARKS_RULES_V1, createIslesReturnMarksControllerV1, createIslesReturnMarksRpcV1, islesReturnLobbyMarksV1, islesReturnMarksModeV1,
  islesReturnSettlementV1} from "./isles/islesReturnMarksV1";
import {createIslesRealtimeClientV1, islesRoomChatV1, islesRoomChatViewV1, islesRoomCodeParseV1, islesRoomCodeV1, islesRoomMarkersV1, islesRoomMissionV1, islesRoomSeedV1,
  islesRoomTrophyShareV1, ISLES_REALTIME_TIMING_V1, ISLES_ROOM_NO_MISSION_V1, ISLES_ROOM_RULES_V1, type IslesRealtimeClientV1, type IslesRealtimeMessageV1, type IslesRealtimeOutgoingV1,
  type IslesRoomChatLineV1, type IslesSocketV1} from "./isles/islesRealtimeV1";
import {createIslesInfestationRoomLinkV1, islesInfestationRoomHudV1, islesInfestationRoomViewOfWorldV1, ISLES_INFESTATION_ROOM_LEADING_V1,
  type IslesInfestationRoomFrameV1, type IslesInfestationRoomLinkV1} from "./isles/islesInfestationRoomLinkV1";
import type {InfestationRoomActV1} from "./isles/islesInfestationRoomV1";
import cordonJson from "./data/islesCordonV1.json";
import grayCordonJson from "./data/islesGrayhavenCordonV1.json";
import pvpJson from "./data/islesHunterPvpV1.json";
import roomModesJson from "./data/islesRoomModesV1.json";
import bibleModesJson from "./data/islesBibleModesV1.json";
import seasonsRulesJson from "./data/islesSeasonsV1.json";
import {createIslesBibleModeV1, islesBibleModeCanStartV1, islesBibleModeEventV1, islesBibleModeStandingsV1, stepIslesBibleModeV1, type IslesBibleModeIdV1, type IslesBibleModesRulesV1,
  type IslesBibleModeStateV1} from "./isles/islesBibleModesV1";
import {createIslesLeaderboardV1, type IslesLeaderboardBoardV1, type IslesLeaderboardRulesV1} from "./isles/islesSeasonLeaderboardV1";
import {islesSeasonAtV1, type IslesSeasonsRulesV1} from "./isles/islesSeasonsV1";
import {answerIslesHunterDuelV1, challengeIslesHunterDuelV1, createIslesHunterPvpV1, islesHunterRoomCombatLabelV1, normalizeIslesHunterRoomCombatV1, resolveIslesHunterHitV1, setIslesHunterRoomCombatV1, stepIslesHunterPvpV1, yieldIslesHunterDuelV1, type IslesHunterPvpRulesV1} from "./isles/islesHunterPvpV1";
import {answerIslesHonorChallengeV1, createIslesAsymGateV1, createIslesAsymLobbyV1, createIslesAsymMatchV1, createIslesHonorChallengesV1, islesAsymCanStartV1, islesAsymEscapeV1, islesAsymExitV1,
  islesAsymHitV1, islesAsymKnifeDrawV1, islesAsymMatchOfSnapV1, islesAsymOutcomeTextV1, islesAsymOutcomeV1, islesAsymRevealV1, islesAsymSettleV1, islesAsymSnapOfV1, islesAsymSurrenderV1,
  islesAsymTakeoverV1, islesAsymFallV1, islesAsymReturnV1, islesAsymReturnHuntHonorV1, stepIslesAsymMatchV1, type IslesAsymMatchV1, type IslesAsymOutcomeKindV1, type IslesAsymPointV1, type IslesAsymRevealMeansV1, type IslesAsymSideV1, type IslesAsymSnapV1, islesAsymLobbyFollowV1, islesAsymLobbyPresenceV1, islesAsymSeatV1,
  islesRivalryBoardV1, islesRivalryRecordV1, islesRoomModeCanStartV1, islesRoomModeHitV1, normalizeIslesRoomModeV1, proposeIslesHonorChallengeV1, recordIslesHonorChallengesV1, setIslesRoomModeV1,
  stepIslesHonorChallengesV1, withdrawIslesHonorChallengeV1, type IslesAsymRoleIdV1, type IslesHonorChallengeEventV1, type IslesHonorChallengeKindV1, type IslesRivalTrophyV1,
  type IslesRoomModeIdV1, type IslesRoomModesRulesV1} from "./isles/islesRoomModesV1";
import grayContaminationJson from "./data/islesGrayhavenContaminationV1.json";
import grayCampaignJson from "./data/islesGrayhavenCampaignV1.json";
import badBloodJson from "./data/islesHunterBadBloodStatusV1.json";
import honorStyleJson from "./data/islesHonorStyleV1.json";
import {createIslesHonorStyleMemoryV1, islesHonorStyleNoteV1, judgeIslesHonorStyleV1, type IslesHonorStyleRulesV1} from "./isles/islesHonorStyleV1";
import echecJson from "./data/islesEchecDifficulteV1.json";
import {chooseIslesGameOverV1, islesGameOverTrophiesV1, islesGameOverViewV1, openIslesGameOverV1, restoreIslesFallSnapshotV1, stepIslesGameOverV1, takeIslesFallSnapshotV1,
  type IslesFallSnapshotV1, type IslesGameOverChoiceV1, type IslesGameOverRulesV1, type IslesGameOverStateV1, type IslesGameOverViewV1} from "./isles/islesGameOverV1";
import {islesAiFaunaRulesV1, islesAiMultipliersV1, islesAiPeopleRulesV1, isIslesAiPresetV1, islesAiPresetV1, setIslesAiSliderV1} from "./isles/islesAiDifficultyV1";
import IslesGameOverScreenV1 from "./isles/IslesGameOverScreenV1";
import annexActorsJson from "./data/islesBibleAnnexActorsV1.json";
import {createIslesAnnexActorsV1, islesAnnexActorsActiveV1, islesAnnexActorsToWaterV1, stepIslesAnnexActorsV1, type IslesAnnexActorRulesV1, type IslesAnnexActorV1} from "./isles/islesBibleAnnexActorsV1";
import {ISLES_HUNTER_ENFORCER_BOSS_V1, islesHunterEnforcerBossRulesV1, islesHunterEnforcerGoesV1, islesHunterEnforcerSpawnPointV1, islesHunterEnforcerTrailV1, stepIslesHunterEnforcerV1,
  type IslesHunterBadBloodRulesV1} from "./isles/islesHunterBadBloodStatusV1";
import {islesGrayhavenCordonFallenV1, islesGrayhavenCordonMissionDoneV1, islesGrayhavenCordonProgressV1, islesGrayhavenCordonRulesV1, islesGrayhavenCordonTextV1, type IslesGrayhavenCordonRulesV1} from "./isles/islesGrayhavenCordonV1";
import {islesGrayhavenBiomaskViewV1, islesGrayhavenCloakShowsV1, islesGrayhavenExposureV1, islesGrayhavenGaugeTextV1, stepIslesGrayhavenContaminationV1, type IslesGrayhavenContaminationRulesV1} from "./isles/islesGrayhavenContaminationV1";
import {createIslesGrayhavenMaraV1, islesGrayhavenBossRulesV1, islesGrayhavenGiveItemV1, islesGrayhavenMaraOptionsV1, islesGrayhavenReadTraceV1, islesGrayhavenRetryV1, islesGrayhavenSentenceV1,
  islesGrayhavenTraceNearV1, stepIslesGrayhavenJudgementV1, stepIslesGrayhavenMaraV1, stepIslesGrayhavenV1, type IslesGrayhavenEffectsV1, type IslesGrayhavenMaraStateV1, type IslesGrayhavenRulesV1,
  type IslesGrayhavenSentenceV1} from "./isles/islesGrayhavenCampaignV1";
import grayBeastJson from "./data/islesGrayhavenBeastV1.json";
import {islesGrayhavenBeastSpawnsV1, islesGrayhavenFaunaWithoutBeastV1, stepIslesGrayhavenBeastV1, type IslesGrayhavenBeastRulesV1, type IslesGrayhavenBeastStateV1} from "./isles/islesGrayhavenBeastV1";
import {islesContaminationFromSaveV1, islesGrayhavenFromSaveV1, islesGrayhavenToSaveV1} from "./isles/islesBibleSaveV1";
import siegeJson from "./data/islesSiegeIronhookV1.json";
import {createIslesSquadsV1, islesDetectionPeopleWeatherV1, islesSquadsMarksV1, ISLES_SQUADS_RULES_V1, stepIslesSquadsV1} from "./isles/islesSquadsV1";
import {createIslesCordonSabotageV1, islesCordonClosedV1, islesCordonEnterV1, islesCordonLastStageV1, islesCordonMissionsV1, islesCordonNextTextV1, islesCordonOpenedTextV1,
  islesCordonOpenV1, islesCordonRoomStageV1, islesCordonSabotagePointV1, islesCordonSabotagePropsV1, islesCordonSabotagesOpenV1, islesCordonSaveV1, islesCordonStageV1, stepIslesCordonSabotageV1,
  type IslesCordonRulesV1} from "./isles/islesCordonV1";
import {islesSiegeAcceptHitsV1, islesSiegeBossRulesV1, islesSiegeMissionRulesV1, type IslesSiegeRemoteHitV1,
  type IslesSiegeRulesV1} from "./isles/islesSiegeIronhookV1";
import ambientJson from "./data/islesAmbientV1.json";
import {islesHelicopterModelV1, islesNightFactorV1, islesTrafficShowsV1, type IslesHelicopterRulesV1, type IslesTrafficRulesV1} from "./isles/islesAmbientV1";
import type {IslesAudioRulesV1} from "./isles/islesAudioV1";
import {IslesAudioV1, type IslesAudioMixV1} from "./isles/islesAudioEngineV1";
import styles from "./IslesModeV1.module.css";
import IslesProfileAtlas from "./IslesProfileAtlas";
import IslesSeasonAtlas from "./IslesSeasonAtlas";
import IslesBiblePanel, {type IslesBibleHudV1, type IslesBibleCommandV1} from "./IslesBiblePanel";
import storyBibleJson from "./data/islesStoryV2.json";
// Decor of the trial sets given back their relief (ISLES-BIBLE-SUITE-2): wheel of Ashgrove, upper cable line, stadium masts.
import suiteSetsJson from "./data/islesBibleSuiteSetsV1.json";
import {ISLES_BIBLE_SUITE_ROOM_SECONDS_V1, applyIslesBibleSuiteRoomSnapV1, islesBibleSuiteRoomSnapV1} from "./isles/islesBibleSuiteRoomV1";
import {islesSuiteSetNearV1, islesSuiteSetPiecesV1, type IslesSuiteSetsRulesV1} from "./isles/islesBibleSuiteSetsV1";
// Camera shake of impacts and explosions under the « Secousses » setting, colour-blind ramp of the thermal vision only.
import suiteFeelJson from "./data/islesBibleSuiteFeelV1.json";
import {createIslesSuiteShakeV1, islesSuiteShakeExplosionV1, islesSuiteShakeImpactV1, islesSuiteShakeOffsetV1, islesSuiteThermalRampV1, stepIslesSuiteShakeV1,
  type IslesSuiteShakeRulesV1} from "./isles/islesBibleSuiteFeelV1";
import clingJson from "./data/islesHunterClingV1.json";
import swimGrappleJson from "./data/islesHunterSwimGrappleV1.json";
import {createIslesBibleRuntimeV1, islesBibleAltarOpenV1, islesBibleAlertCeilingV1, islesBibleBoardShipV1, islesBibleCallShipV1, islesBibleFlagsV1, islesBibleHonorGainV1, islesBibleLairAtV1,
  islesBibleRuntimeSaveV1, islesBibleSeasonHonorV1, islesBibleShipDestinationsV1, islesBibleTrophyRoomV1, islesBibleViewV1, stepIslesBibleRuntimeV1,
  type IslesBibleKillV1} from "./isles/islesBibleRuntimeV1";
// The Bible suite (phase 2b): rewards, trials, events, radio, rival hunters, Thar-Kesh, world infra, Grayhaven ruins,
// settings, onboarding, siege of Ironhook and island missions, behind one host (islesBibleSuiteHostV1.ts).
import {ISLES_BIBLE_SUITE_HOST_V1, createIslesBibleSuiteV1, islesBibleSuiteFilterOldSiegeV1, islesBibleSuiteSaveV1, islesBibleSuiteTargetableV1, islesBibleSuiteZonesV1,
  prepareIslesBibleSuiteWorldV1, startIslesBibleSuiteSiegeV1, stepIslesBibleSuiteV1, type IslesBibleSuiteKillV1, type IslesBibleSuiteOutV1,
  islesBibleSuiteSpottedV1, type IslesBibleSuiteStateV1, type IslesBibleSuiteWorldV1} from "./isles/islesBibleSuiteHostV1";
import {ISLES_BIBLE_SUITE_UI_V1, islesSuiteCacheLootV1, islesSuiteMarkerColorV1, islesSuiteOutlineV1, islesSuiteTradeableTrophyV1} from "./isles/islesBibleSuiteUiV1";
import {ISLES_SUITE_HUNTERS_RULES_V1, islesSuiteTharBossRulesV1} from "./isles/islesBibleSuiteHuntersV1";
// Thar-Kesh as a rival, his skirmishes and his ritual duel (Story ISLES-LOT-G, decision IA6).
import badBloodRivalJson from "./data/islesBadBloodRivalV1.json";
import {beginIslesBadBloodSortieV1, endIslesBadBloodEncounterV1, islesBadBloodEncounterEndV1, islesBadBloodRivalBossRulesV1, islesBadBloodRivalSaveV1,
  normalizeIslesBadBloodRivalV1, stepIslesBadBloodRivalV1, type IslesBadBloodRivalEventV1, type IslesBadBloodRivalRulesV1} from "./isles/islesBadBloodRivalV1";
import {ISLES_SUITE_EVENTS_V1} from "./isles/islesBibleSuiteEventsV1";
import {addIslesSuiteMaterialsV1} from "./isles/islesBibleSuiteRewardsV1";
// ISLES-LOT-L (GD3, GD5): armurerie, échanges entre clans et entretien du vaisseau (islesArmurerieEchangesV1).
import {ISLES_ARMURERIE_RULES_V1, echangerIslesClanV1, entretenirIslesVaisseauV1, equiperIslesPieceV1, fabriquerIslesPieceV1, islesArmurerieEffetsV1, islesArmurerieVideV1,
  islesArmurerieVueV1, islesVaisseauEtatV1, normalizeIslesArmurerieV1, retirerIslesPieceV1, servirIslesClanV1, synchroniserIslesArmurerieV1, vieillirIslesVaisseauV1,
  volIslesVaisseauV1, type IslesArmurerieSaveV1, type IslesArmurerieVueV1} from "./isles/islesArmurerieEchangesV1";
import {IslesArmureriePanelV1, type IslesArmurerieCommandV1} from "./isles/IslesArmureriePanelV1";
// ISLES-LOT-P: QA only, the helpers of the hooks qaReveal, perches and interiorOrigin (window.__islesV1).
import {islesQaInteriorOriginV1, islesQaPerchesV1, islesQaRevealV1} from "./isles/islesQaLotPV1";
import {createIslesBibleSuiteUiV1, islesBibleSuiteEntitiesV1, islesBibleSuitePanelViewV1, islesBibleSuiteUiStepV1, islesSuiteQualityV1, type IslesBibleSuiteHudV1,
  type IslesBibleSuitePanelViewV1, type IslesSuiteQualityV1} from "./isles/islesBibleSuiteUiV1";
import IslesBibleSuitePanel, {IslesBibleSuiteStrip, type IslesBibleSuiteCommandV1} from "./IslesBibleSuitePanel";
import {ISLES_SUITE_SIEGE_RULES_V1, type IslesSuiteSiegeEventV1} from "./isles/islesBibleSuiteSiegeV1";
import {ISLES_SUITE_GRAYHAVEN_RULES_V1} from "./isles/islesBibleSuiteGrayhavenV1";
import type {IslesOnboardingEventV1} from "./isles/islesBibleSuiteOnboardingV1";
import {ISLES_ACTIONS_V1, changeIslesDifficultyV1, defaultIslesBindingsV1, islesActionKeyLabelV1, islesKeyboardLogicalCodesV1, rebindIslesKeyV1} from "./isles/islesBibleSuiteSettingsV1";
import {createIslesSuitePadV1, stepIslesSuitePadV1} from "./isles/islesBibleSuitePadV1";
import {useIslesBibleSuiteLairServiceV1 as islesBibleSuiteLairServiceV1, upgradeIslesBibleSuiteLairV1, tradeIslesBibleSuiteMarketV1, startIslesBibleSuiteMissionV1, setIslesBibleSuiteSettingsV1} from "./isles/islesBibleSuiteHostV1";
import suiteInfraJson from "./data/islesBibleWorldInfraV1.json";
// Suite 2 of the Bible (docs/isles/bible-couverture-suite2.md): world event and legendaries of the season, rise at the last lair.
import seasonEventsJson from "./data/islesSeasonEventsV1.json";
import {ISLES_SUITE2_RULES_V1, createIslesSuite2RespawnV1, islesSuite2IsSeasonFacetV1, islesSuite2LairClearsAlertV1, islesSuite2LegendDueV1, islesSuite2RespawnV1,
  islesSuite2FloodCutsV1, islesSuite2FloodDecorV1, islesSuite2FloodDepthV1, islesSuite2FloodNoteV1, islesSuite2FloodWadeV1, islesSuite2FloodZonesV1,
  islesSuite2LegendLookV1, islesSuite2RespawnRestoreV1, islesSuite2RespawnSaveV1, type IslesSuite2FloodBarrierV1, type IslesSuite2FloodZoneV1,
  islesSuite2SeasonEventsV1, islesSuite2SeasonLegendsV1, islesSuite2SeasonLogV1, stepIslesSuite2RespawnV1, type IslesSuite2LairV1,
  type IslesSuite2SeasonEventsV1} from "./isles/islesBibleSuite2V1";
import type {IslesSeasonEventsRulesV1} from "./isles/islesSeasonEventsV1";
import suiteTravelJson from "./data/islesHunterTravelV1.json";
import type {IslesBibleInfraV1} from "./isles/islesBibleWorldInfraV1";
import {islesStoryBossRulesV2, islesStoryDecisivePreyBonusV2, islesStoryHuntRulesV2, islesStoryLegendaryHeldV2, islesStoryLegendaryHooksV2, type IslesStoryLegendaryHookV2, islesStoryMissionRulesV2, islesStoryVerdantContractsV2,
  type IslesStoryHuntRulesV2} from "./isles/islesStoryHuntV2";
import {islesStoryPeopleRulesV2, type IslesStoryAnnexesRulesV2} from "./isles/islesStoryAnnexesV2";
import annexBibleJson from "./data/islesStoryAnnexesV2.json";
import {grabIslesHunterClingV1, islesHunterClingAnchorsV1, islesHunterClingPointV1, stepIslesHunterClingV1, type IslesHunterClingRulesV1, type IslesHunterClingStateV1} from "./isles/islesHunterClingV1";
import {createIslesHunterGrappleV1, createIslesHunterSwimV1, fireIslesHunterGrappleV1, stepIslesHunterGrappleV1, stepIslesHunterSwimV1,
  type IslesHunterSwimGrappleRulesV1} from "./isles/islesHunterSwimGrappleV1";
import type {IslesStoryEventV2} from "./isles/islesStoryEventsV2";
import {createIslesStoryCableCarV2, islesStoryCabinPoseV2, islesStoryCableLineV2, islesStoryCableNetworkV2, islesStoryCableRouteV2, islesStoryCableSpansV2, stepIslesStoryCableCarV2, type IslesStoryCableCarRulesV2, type IslesStoryCableRouteV2} from "./isles/islesStoryCableCarV2";
import IslesVerdantRack from "./IslesVerdantRack";
import {IslesAlertMarks, IslesHudGlyph, ISLES_HUD_ICONS, isGlyphMapTone, type IslesMapTone} from "./IslesHudGlyph";
import {IslesBiomaskHudV1} from "./isles/hud/IslesBiomaskHudV1";
import {IslesLevelDesignPlayMapV1} from "./IslesLevelDesignPlayMapV1";
import type {IslesLevelDesignPlayMapPlanV1} from "./isles/islesLevelDesignPlayMapV1";
import {IslesHudSettingsV1} from "./isles/hud/IslesHudSettingsV1";
import {useIslesHudPrefsV1} from "./isles/hud/islesHudPrefsV1";
import {useIslesHudDeviceV2} from "./isles/hud/islesHudDeviceV2";
import {ISLES_HUD_DRAWERS_V2, islesHudAbilitiesShownV2, islesHudContextCardsV2, islesHudDrawerForCodeV2, islesHudTintV2, toggleIslesHudDrawerV2, type IslesHudDrawerV2} from "./isles/hud/islesHudLayoutV2";
import {ISLES_HUD_KEYS_V2, ISLES_HUD_MARKERS_V1, ISLES_HUD_PAD_V2} from "./isles/hud/islesHudTokensV1";
import {createIslesHudPadV2, islesHudPadDrawerV2, stepIslesHudPadV2} from "./isles/hud/islesHudPadV2";
import {createIslesHudFeedV1,islesEnemyStateMarksV1,islesHudFeedSnapshotV1,recordIslesIncomingHitV1,recordIslesOutgoingHitV1,type IslesHudFeedSnapshotV1} from "./isles/hud/islesHudFeedV1";
import {createIslesInfestationSessionV1, islesInfestationActV1, islesInfestationChildTypeV1, islesInfestationHudV1, islesInfestationHunterDiedV1, islesInfestationIslandsV1,
  islesInfestationSaveResumableV1, islesInfestationSessionSaveV1, islesInfestationStartV1, islesInfestationStrikeV1, islesInfestationStruggleV1, islesInfestationTargetsV1,
  islesInfestationViewV1, stepIslesInfestationSessionV1, ISLES_INFESTATION_PLAY_RULES_V1, type IslesInfestationHudV1, type IslesInfestationResinViewV1, type IslesInfestationSessionV1} from "./isles/islesInfestationPlayV1";
import {IslesInfestationAudioV1, ISLES_INFESTATION_AUDIO_RULES_V1, type InfestationVoiceV1} from "./isles/islesInfestationAudioV1";
import type {InfestationSettingsV1} from "./isles/islesInfestationCoreV1";
import {IslesInfestationCardV1, IslesInfestationCarnetPanelV1, IslesInfestationPanelV1, type IslesInfestationRoomCommandV1, type IslesInfestationSavedSummaryV1} from "./isles/IslesInfestationPanelsV1";
import {IslesNoteModePlayV1, IslesNoteModesCardV1} from "./isles/IslesNoteModesV1";
import {completeInfestationCampaignEntryV1, infestationCampaignQualifiesV1, infestationCordonStageV1, infestationCountsInEcosystemV1, infestationSeasonV1, infestationFreeHuntOngoingV1, infestationFreeHuntRollV1, infestationOutbreakApplyV1, infestationOutbreakOverV1, infestationOutbreakStartV1,
  ISLES_INFESTATION_CHRONOLOGY_RULES_V1, type InfestationOutbreakV1} from "./isles/islesInfestationKitChronologyV1";
import {infestationSpawnCreatureV1, ISLES_INFESTATION_RULES_V1} from "./isles/islesInfestationCoreV1";
// Lots I1 + I2 (Story ISLES-INFESTATION-I1-I2): the close of the rite (honour, career, trophies of the ship, cosmetics, bestiary).
import {closeIslesInfestationRiteV1, islesInfestationOutbreakSpoilsV1, createIslesInfestationWatchMemoryV1, infestationRoomLedgerV1, islesInfestationBestiaryOfV1, islesInfestationCarnetV1,
  islesInfestationCareerOfV1, islesInfestationParuresVueV1, islesInfestationWornLabelsV1, porterIslesInfestationParureV1, retirerIslesInfestationParureV1,
  observeIslesInfestationBestiaryV1, type IslesInfestationCarnetV1, type IslesInfestationRiteSummaryV1, type IslesInfestationWatchMemoryV1} from "./isles/islesInfestationRiteV1";
import {islesInfestationBestiaryCatalogV1, islesInfestationFormLabelOfV1} from "./isles/islesInfestationBestiaryV1";
import {ISLES_INFESTATION_REWARD_RULES_V1} from "./isles/islesInfestationRewardsV1";
import type {IslesNoteModeSettingsV1, IslesNoteModeSpecV1} from "./isles/islesNoteModePlayV1";
import {islesPeopleCellV1} from "./isles/islesPeopleV1";
import {islesFaunaCellV1, ISLES_FAUNA_TUNING_V1} from "./isles/islesFaunaV1";
// Story ISLES-LOT-C: signature prey of the islands, conduct and memory of the legendaries.
import legendRulesJson from "./data/islesLegendaryV1.json";
import type {IslesLegendaryRulesV1} from "./isles/islesLegendaryV1";
import {ISLES_LEGENDARY_MIND_RULES_V1 as LEGEND_MIND, islesLegendaryIslandDueV1, islesLegendaryIslandFaunaV1, islesLegendaryRelocatedNoteV1, islesLegendaryZoneV1, islesSignatureFaunaRulesV1, islesSignatureHonorV1, stepIslesLegendaryMindV1, type IslesLegendaryMindStateV1} from "./isles/islesLegendaryMindV1";
// Story ISLES-LOT-T: routine, den, ruses and look of the legendaries; the human legendary of Calder in the world.
import {ISLES_LEGENDARY_ROUTINE_RULES_V1 as LEGEND_ROUTINES, islesLegendaryDenNoteV1, islesLegendaryLookV1, islesLegendaryPlaceV1, islesLegendaryRuseNoteV1,
  stepIslesLegendaryPersonsV1, type IslesLegendaryPersonEntryV1} from "./isles/islesLegendaryRoutineV1";
import {islesLegendaryDayV1, islesLegendaryV1 as islesLegendaryByIdV1} from "./isles/islesLegendaryV1";
import {ISLES_BOUCHER_RULES_V1, islesBoucherApplyConductV1, islesBoucherRadioReportsV1, stepIslesBoucherConductV1, stepIslesBoucherCrimesV1, type IslesBoucherConductEntryV1} from "./isles/islesBoucherV1";
// ISLES-LOT-A (LD3, LD10): notches of the stands seen through the Bio-mask, cues of the hunt only in context.
import reperesJson from "./data/islesLieuxReperesV1.json";
import {islesAffutsDeChasseV1, islesEntailleCouleurV1, islesEntaillesV1, islesEntaillesVisiblesV1, islesInterieursGenresDuMondeV1, islesPorteInterieurGenereV1, islesRepereVisibleV1,
  type IslesEntailleV1, type IslesEntaillesRulesV1, type IslesInterieurZoneV1, type IslesInterieursGenresRulesV1, type IslesReperesV1} from "./isles/islesLieuxReperesV1";
// ISLES-LOT-Q: the generated insides of LD4 (buildings without a hand-made inside) join the registry of places.
import builtVolumesJson from "./data/islesBuiltVolumesV1.json";
import builtPlacesJson from "./data/islesBuiltPlacesV1.json";
import type {IslesBuiltInteriorRulesV1} from "./isles/islesBuiltInteriorsV1";
import type {IslesBuiltVolumeRulesV1} from "./isles/islesBuiltVolumesV1";
import type {IslesBuiltPlaceRulesV1} from "./isles/islesBuiltPlacesV1";
import {islesTerrainHuntingGroundsV1, type IslesTerrainHuntRulesV1} from "./isles/islesTerrainPlacesV1";

type PlayKind = "view" | "reverse" | "free" | "world" | "infestation";
/** The archipelago and the living world of the Bible (step B): Nihon added east of Calder, the fauna decisions and the
 * species of Nihon applied. The JSON files stay as they are; the rest of the mode reads these copies. */
const bibleNihon = bibleNihonJson as unknown as IslesBibleNihonV1;
const archipelagoJson = islesBibleSourceWithNihonV1(archipelagoBaseJson as unknown as IslesArchipelagoSourceV1, bibleNihon) as unknown as typeof archipelagoBaseJson;
/** Perches, holds and the look upwards of ISLES-VERTICALITE. */
const verticalite = verticaliteJson as unknown as IslesVerticaliteV1;
/** Traversal corridors of ISLES-LOT-B (LD5): canopy, power lines, streams. */
const traversee = traverseeJson as unknown as IslesTraverseeRulesV1;
/** Seed of the streamed archipelago (createArchipelagoWorldV1 below): it lays the power lines the corridors read. */
const ARCHIPELAGO_SEED_V1 = 900;
const livingJson = islesLieuxMondeLivingV1(islesVerticaliteLivingV1(islesLieuxLivingV1(islesBibleLivingWithLifeV1(islesBibleLivingWithNihonV1(livingBaseJson as unknown as IslesLivingSourceV1 & {relief: {islands: Record<string, unknown>}; islands: Record<string, {fauna?: string[]}>; species: Record<string, unknown>; speciesModels: {models: Record<string, string>}}, bibleNihon),
  bibleLifeJson as unknown as IslesBibleLifeV1), lieuxMobilierJson as unknown as IslesLieuxMobilierV1), verticalite), lieuxMondeJson as unknown as IslesLieuxMondeV1) as unknown as typeof livingBaseJson;
const bibleWorld = islesBibleWorldWithNihonV1(bibleWorldJson as unknown as IslesBibleWorldV1, bibleNihon);
/** Mode « Infestation » (islesInfestationPlayV1): the settings chosen in the menu, and whether the saved game is resumed. */
interface IslesInfestationPlayV1 { settings: InfestationSettingsV1; resume: boolean }
/** The islands of the archipelago that the Infestation menu offers. */
const infestationIslands = islesInfestationIslandsV1(archipelagoJson.islands as unknown as Parameters<typeof islesInfestationIslandsV1>[0]);
/** The real archipelago for the solo games of the four note modes: built once, on the first game, then kept. */
let noteModeWorld: Omit<IslesNoteModeSpecV1, "settings" | "seed"> | null = null;
const noteModeWorldV1 = (): Omit<IslesNoteModeSpecV1, "settings" | "seed"> => {
  if (noteModeWorld) return noteModeWorld;
  const built = createArchipelagoWorldV1(archipelagoJson as unknown as IslesArchipelagoSourceV1, 900, livingJson as unknown as IslesLivingSourceV1, islesUndergroundPlacesV1());
  const zoneCentre = (zoneId: string) => { const site = built.sites.find(item => item.id === zoneId); return site ? {x: site.x, z: site.z} : null; };
  noteModeWorld = {world: built as unknown as IslesNoteModeSpecV1["world"], islands: archipelagoJson.islands as unknown as IslesNoteModeSpecV1["islands"], scale: archipelagoJson.scale,
    entrances: built.underground ? islesUndergroundEntrancesV1(built.underground, zoneCentre) : []};
  return noteModeWorld;
};
/** The one hunter id of a solo game of Infestation (its lives are saved under it). */
const INFESTATION_HUNTER_ID = "chasseur";
const cameraTuning = tuningJson.camera as IslesCameraTuningV1;
const verdantRules = rulesJson as unknown as ReverseHuntRulesV1;
// Chasse inversée: the maps of the chooser (islesReverseHuntMapsV1.json) and their tile maps, by `mapData` name.
// Step B: Frost Isle, Gull Pier and Ashgrove (islesReverseHuntV2Maps.json) follow the first six, with their hazards.
const reverseMaps = reverseMapsWithV2(reverseMapsJson as unknown as ReverseMapsFileV1, reverseMapsV2Json as unknown as ReverseMapsFileV2) as unknown as ReverseMapsFileV1;
const REVERSE_MAP_SOURCES: Record<string, unknown> = {islesMapVerdantV1: verdantMapJson, islesMapTallgrassV1: tallgrassMapJson,
  islesMapSaltmarshV1: saltmarshMapJson, islesMapHollowpineV1: hollowpineMapJson, islesMapCalderDocksV1: calderDocksMapJson, islesMapDustwaterV1: dustwaterMapJson,
  islesReverseHuntV2MapFrostIsle: frostIsleReverseJson, islesReverseHuntV2MapGullPier: gullPierReverseJson, islesReverseHuntV2MapAshgrove: ashgroveReverseJson};
// The city maps (rules.city) run the people and the alert of the archipelago inside the match.
// ISLES-IA-ANIM-2: the people of the cities of the reverse hunt react like those of the archipelago (flinch, cries, cover).
const reversePeople = islesPeopleWithReactionsV2(livingJson.people as unknown as IslesPeopleRulesV1);
/** Coat, size and clothes by id (islesLivingLookV1): the same body looks the same on every client. */
// The ecosystem of the archipelago (islesVieFaunaV1): 162 species, their populations, families and tracks; their looks too.
const vieRules = createIslesVieRulesV1(livingJson as unknown as IslesEcosystemLivingV1, ecosystemJson as unknown as IslesEcosystemDataV1, livingLookJson as IslesLivingLookRulesV1);
const livingLooks = createIslesLookCacheV1(vieRules.look);
// Lot H (IA4): the ecosystem simulated by zones around the hunter (islesEcosystemeV2), on top of the populations by island.
const ecoV2Rules = createIslesEcosystemeRulesV2(ecosystemeV2Json as unknown as IslesEcosystemeDataV2, vieRules.eco);
// Road traffic of the streets around the hunter, boats at sea, residents and what each island knows (islesVieTrafficV1, islesVieResidentsV1).
const vieRoadRules = trafficVieJson.road as unknown as IslesVieRoadRulesV1;
const vieSeaRules = trafficVieJson.sea as unknown as IslesSeaRulesV1;
const vieResidents = residentsVieJson as unknown as IslesVieResidentsDataV1;
/** Colours of the private cars, by the hash of their id. */
const VIE_CAR_COLORS = ["#b8bcc2", "#2c3440", "#8a1f22", "#e8e6e0", "#1f4f7a", "#5a5f48", "#c9a227", "#3d3d3d"];
/** Time given to the building of the sea per simulation step (ms), until its fleet is complete. */
const VIE_SEA_BUILD_MS = 3;
const VIE_LIGHT_COLORS: Record<string, string> = {vert: "#3ee06a", orange: "#ffb02e", rouge: "#ff3b30"};
const freeRules = freeRulesJson as unknown as FreeHuntRulesV1;
const defaultFreeRulesV1 = freeRules;
// Helicopter variants, traffic by hour, night and the mode's sounds (app/game/data/islesAmbientV1.json, decisions of 6 December 2026).
const heliRules = ambientJson.helicopter as IslesHelicopterRulesV1;
const trafficRules = ambientJson.traffic as unknown as IslesTrafficRulesV1;
const audioRules = ambientJson.audio as unknown as IslesAudioRulesV1;
const DEFAULT_AUDIO_MIX: IslesAudioMixV1 = {masterVolume: 0.8, musicVolume: 0.65, effectsVolume: 0.85};
const WET_KINDS = new Set(["water", "ford"]), FOREST_KINDS = new Set(["jungle", "tree", "pine", "palm", "bush"]), BUILT_KINDS = new Set(["building", "roof", "wall", "road"]);
const models: Record<string, IslesModelSpecV1> = {...modelsJson.models, ...decorKitDataV1.vehicles};
/** The cars of a train, from its head: a vehicle of the network 60 to 160 m long is drawn car by car along its track. */
const trainCars: Record<string, {model: string; length: number; turned?: boolean; color?: string}[] | undefined> = decorKitDataV1.trains;
// Free hunt of the whole archipelago (islesArchipelagoHuntV1.ts): contracts of the day and bounties, on the rules of the free hunt of Verdant.
const huntBaseRules = huntJson as unknown as IslesHuntRulesV1;
const huntBaseSources = islesHuntSourcesV1(freeRules, livingJson as unknown as Parameters<typeof islesHuntSourcesV1>[1]);
// The sea zone and its rigs are cordon stages too: their names, never their ids, reach the player (QA recette 2026-12-06).
const islandNames = new Map<string, string>([...archipelagoJson.islands, archipelagoJson.chain, ...archipelagoJson.islets, archipelagoJson.seaZone, ...archipelagoJson.seaZone.rigs].map(land => [land.id, land.name] as [string, string]));
const SIM_DT = 1 / 60;
/** Members of each group of the fauna by the cells it remembers (a group's family needs its size). */
function faunaGroupSizes(fauna: {cells: Record<string, {key: string; members: unknown[]}[]>}): Map<string, number> {
  const sizes = new Map<string, number>();
  for (const groups of Object.values(fauna.cells)) for (const group of groups) sizes.set(group.key, group.members.length);
  return sizes;
}
// The cordon of ARGOS (islesCordonV1) and the siege of Ironhook (islesSiegeIronhookV1).
// Step B: the six sabotages of the cordon of Grayhaven (islesGrayhavenCordonV1) joined to the rules of the cordon.
const grayCordon = grayCordonJson as unknown as IslesGrayhavenCordonRulesV1;
const cordonRules = islesGrayhavenCordonRulesV1(cordonJson as unknown as IslesCordonRulesV1, grayCordon);
const grayContamination = grayContaminationJson as unknown as IslesGrayhavenContaminationRulesV1;
const grayCampaign = grayCampaignJson as unknown as IslesGrayhavenRulesV1;
const grayBeastRules = grayBeastJson as unknown as IslesGrayhavenBeastRulesV1;
const pvpRules = pvpJson as unknown as IslesHunterPvpRulesV1;
// The three modes of a room (lot O, GD6): cooperation, rivalry, humans against yautja (islesRoomModesV1).
const roomModesRules = roomModesJson as unknown as IslesRoomModesRulesV1;
/** What the room panel asks of the modes of the room: the consented duel, the honour challenges, the seats of the asymmetric lobby. */
type IslesRoomModeCommandV1 =
  | {type: "duel"; action: "challenge" | "accept" | "refuse" | "yield"}
  | {type: "challenge"; action: "propose"; kind: IslesHonorChallengeKindV1}
  | {type: "challenge"; action: "accept" | "refuse" | "withdraw"}
  | {type: "seat"; role: IslesAsymRoleIdV1 | "none"}
  | {type: "ready"}
  /** The eldest launches the asymmetric match (Story ISLES-LOT-O-ASYM). */
  | {type: "launch"};
// The modes of the Bible (islesBibleModesV1), played in a room; their scores go to a local leaderboard only (no network).
const bibleModes = bibleModesJson as unknown as IslesBibleModesRulesV1;
const leaderboardRules = (seasonsRulesJson as unknown as {leaderboard: IslesLeaderboardRulesV1}).leaderboard;
const localLeaderboard = () => createIslesLeaderboardV1({rules: leaderboardRules, transport: null, now: () => Date.now(),
  store: {read: key => { try { return window.localStorage.getItem(key); } catch { return null; } }, write: (key, value) => { try { window.localStorage.setItem(key, value); } catch { /* full or closed */ } }}});
/** Lot R: the missions of each island (islesMissionsIlesV1.json) added to those of the Hale arc. */
// Lot W: the signature prey of each island comes from the one list of lot C (islesLegendaryMindV1.json).
// ISLES-LOT-AD: the legendaries hooked from islesStoryV2.json (`legendaryHooks`: Vieille-Griffe at the end of I-IL-HP-01).
const ISLES_MISSIONS_V1 = islesStoryLegendaryHooksV2(islesMissionsWithSignatureV1(islesMissionsMergeV1(missionsJson as unknown as IslesMissionsRulesV1, missionsIlesJson as unknown as IslesMissionsRulesV1), LEGEND_MIND.islands),
  (storyBibleJson as unknown as {legendaryHooks?: {list: IslesStoryLegendaryHookV2[]}}).legendaryHooks);
/** Lot R (GD7): the great missions of the islands count as great targets in the drawer « Fil de chasse ». */
const ISLES_FIL_RULES_LIVE_V1 = {...ISLES_FIL_RULES_V1, grandesMissions: [...new Set([...ISLES_FIL_RULES_V1.grandesMissions, ...islesMissionsGrandesV1(ISLES_MISSIONS_V1)])]};
const seasonKeyNow = () => { const now = islesSeasonAtV1(seasonsRulesJson as unknown as IslesSeasonsRulesV1, Date.now()); return now.season.id + ":" + now.cycle; };
const siegeRules = siegeJson as unknown as IslesSiegeRulesV1;
const islandIds = new Map<string, string>([...islandNames].map(([id, name]) => [name, id] as [string, string]));
// The Bible suite: the road kinds of the living lines traced by the infra file (sea and air lines have no road).
/** Thar-Kesh as a boss of islesBossV1 (his real health and phases, for the boss bar). */
const badBloodRivalRules = badBloodRivalJson as unknown as IslesBadBloodRivalRulesV1;
const badBloodRivalBossIds = new Set([badBloodRivalRules.encounters.bossId, badBloodRivalRules.duel.bossId]);
const suiteTharDef = islesSuiteTharBossRulesV1(bossesJson as unknown as IslesBossesRulesV1, ISLES_SUITE_HUNTERS_RULES_V1.thar).bosses[ISLES_SUITE_HUNTERS_RULES_V1.thar.id];
/** Local key of the graphics quality of the suite's draw lists (a device preference, not a world's). */
const SUITE_QUALITY_KEY = "islesV1.suiteQuality";
const SUITE_ROUTE_OF_LINE: Readonly<Record<string, string>> = {bus: "road", camion: "road", pickup: "road", train: "rail", "train-fret": "rail", metro: "metro", motoneige: "track"};
/** Recette R1 (13 December 2026): a road link between two urban zones (stamp of islesArchipelagoV1.json) is traced as a
 * street, so it carries the street lamps of islesBibleWorldInfraV1.json (`lampEvery`); country roads stay unlit. */
const SUITE_URBAN_STAMPS: ReadonlySet<string> = new Set(["city", "town", "suburb"]);
/** The world of the Bible suite, prepared once per load of the archipelago: infra draw lists, road traces between the stops
 * of the living lines, zone points, and the places below to append to the underground registry (islesBibleSuiteHostV1). */
function prepareSuiteWorldV1(seed: number): IslesBibleSuiteWorldV1 {
  const source = archipelagoJson as unknown as IslesArchipelagoSourceV1;
  const links: {id: string; type: string; from: [number, number]; to: [number, number]}[] = [];
  const stampOf = new Map<string, string>(source.islands.flatMap(island => island.zones.map(zone => [zone.id, (zone as {stamp?: string}).stamp ?? ""] as [string, string])));
  for (const line of (livingJson as unknown as {lines: {id: string; kind: string; stops: string[]}[]}).lines) {
    const type = SUITE_ROUTE_OF_LINE[line.kind];
    if (!type) continue;
    for (let i = 1; i < line.stops.length; i++) {
      const a = islesBibleAnchorV1(source, bibleWorld, line.stops[i - 1]), b = islesBibleAnchorV1(source, bibleWorld, line.stops[i]);
      const urban = type === "road" && [line.stops[i - 1], line.stops[i]].every(id => SUITE_URBAN_STAMPS.has(stampOf.get(id) ?? ""));
      if (a && b && a.island === b.island) links.push({id: line.id + ":" + i, type: urban ? "street" : type, from: [a.x, a.z], to: [b.x, b.z]});
    }
  }
  return prepareIslesBibleSuiteWorldV1({source, world: bibleWorld, infra: suiteInfraJson as unknown as IslesBibleInfraV1, links, seed,
    lairs: (suiteTravelJson as unknown as {lairs: {id: string; zone: string}[]}).lairs});
}
// The Bible (step B, 13 December 2026): the decisive prey of I-MP-02 (Hale's Pride), the named people of the side missions,
// riding as a Yautja (he clings, he does not sit), the long swim and the grapple, the cable car of Mount Hollow.
const storyHuntRules = storyBibleJson as unknown as IslesStoryHuntRulesV2;
/** Story ISLES-LOT-S: every bounty of islesStoryV2.json with those of the archipelago (their people types are made once from it). */
const huntAllRules = islesStoryHuntRulesV2(huntBaseRules, storyHuntRules, {reputation: Number.MAX_SAFE_INTEGER, day: 0, night: true,
  flags: storyHuntRules.bounties.list.flatMap(bounty => bounty.requiresFlag ? [bounty.requiresFlag] : [])});
/** Story ISLES-LOT-S: the rules of the hunt of the day (islesStoryHuntRulesV2: bounties of the Bible and of the clan, contracts of the
 * clan by island, gated by reputation, night and flags), set again by the game loop when its context changes. */
let huntRules: IslesHuntRulesV1 = huntAllRules;
let huntSources: IslesHuntSourcesV1 = huntBaseSources;
let huntRulesKey = "";
function islesHuntRulesOfDayV1(ctx: {reputation: number; day: number; night: boolean; flags: readonly string[]}): void {
  const key = ctx.reputation + ":" + ctx.day + ":" + ctx.night + ":" + ctx.flags.join(",");
  if (key === huntRulesKey) return;
  huntRulesKey = key;
  huntRules = islesStoryHuntRulesV2(huntBaseRules, storyHuntRules, ctx);
  huntSources = {...huntBaseSources, free: {...huntBaseSources.free, contracts: islesStoryVerdantContractsV2(huntBaseSources.free.contracts, storyHuntRules, ctx.reputation)}};
}
const clingRules = clingJson as unknown as IslesHunterClingRulesV1;
const swimRules = swimGrappleJson as unknown as IslesHunterSwimGrappleRulesV1;
const cableRules = storyBibleJson.cableCar as unknown as IslesStoryCableCarRulesV2;

/** The combat profile also names the built-in weapon. Its synthetic key
 * never names a catalogue illustration. Only unwrap the exact family key. */
function islesFpsMeleeModelV1(weaponId: string, profileId?: string) {
  return profileId === "base-" + weaponId ? undefined : profileId;
}

type FpsGearReceipt = { id: GearId; startedAt: number };
const GEAR_GESTURE_SECONDS = .5;

/** During deployment the last device is still visible. Once released, keep the
 * empty slot selected for the HUD without painting a second copy in the hand. */
function islesFpsGearPoseV1(selected: GearId | undefined, charges: Readonly<Partial<Record<GearId, number>>>,
  receipt: FpsGearReceipt | null, seconds: number) {
  const elapsed = receipt ? seconds - receipt.startedAt : Infinity;
  const deploying = receipt && elapsed >= 0 && elapsed < GEAR_GESTURE_SECONDS;
  const id = deploying ? receipt.id : selected;
  if (!id) return null;
  const singleUse = id === "motion-sensor" || id === "snare" || id === "audio-decoy";
  return { id, held: !!deploying || !singleUse || (charges[id] ?? 0) > 0,
    attack: deploying ? Math.max(.001, elapsed / GEAR_GESTURE_SECONDS) : 0 };
}

const clock = (seconds: number) => {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};
const hourText = (hour: number) => String(Math.floor(hour)).padStart(2, "0") + " h " + String(Math.floor((hour % 1) * 60)).padStart(2, "0");
const STATUS_LABELS: Record<string, string> = {active: "debout", downed: "à terre", dead: "mort", trophy: "trophée pris", escaped: "parti"};
const OUTCOME_LABELS: Record<string, string> = {
  fuite: "Les humains ont fui l’île.", tenir: "Les humains ont tenu jusqu’à la fin.", abattu: "Le Yautja a été abattu.",
  autodestruction: "L’autodestruction a emporté des membres de l’équipe.", "autodestruction-parfaite": "Tous les humains sont sortis du rayon.",
  chasse: "Aucun humain n’a quitté l’île.", "chasse-parfaite": "Chasse parfaite : tous les trophées pris.", faute: "Faute grave : un humain rendu a été frappé.",
  duel: "Le dernier humain a gagné le duel et s’enfuit.",
};
const MISSION_STEPS: Record<string, string> = {
  camp: "Rejoindre le camp des braconniers, à l’ouest du fleuve.", traces: "Lire les trois traces du camp (G).", radio: "Écouter la radio du camp sans être vu.",
  chief: "Tuer le chef du camp (à la lame pour l’honneur).", contract: "Fouiller le corps du chef (G).",
};

function storage(): IslesStorageV1 | null {
  try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; }
}

interface FreeHudV1 {
  atRack: boolean; readyWeapon: IslesReadyWeapon;
  hour: number; day: number; night: boolean; moonless: boolean; alert: number; reputation: number; honor: number; health: number; heat: number; overheated: boolean;
  carried: string[]; trophyProgress: number | null; prompt: string; contracts: {text: string; reward: number; done: boolean; accepted: boolean}[];
  mission: string | null; trial: string | null; log: string[]; dead: boolean; lair: boolean; fragments: number; saved: string;
}

interface HudV1 {
  /** The game over screen while the hunter is down (lot J, islesGameOverV1); null otherwise. */
  gameOverV1?: IslesGameOverViewV1 | null;
  field:ReturnType<typeof islesFieldcraftViewV268>;
  support:{hound:{id:string;name:string;health:number;maxHealth:number;order:string;dead:boolean;wounded:boolean}|null;companions:{id:string;name:string;health:number;maxHealth:number;order:string;status:string}[];message:string;compagnons?:IslesCompagnonsVueV1};
  aiming:boolean;
  fps: number;
  actor: Pick<IslesActorV1, "cloaked" | "cloakEnergy" | "climbing" | "swimming" | "wading" | "running" | "y"> & {perched?: boolean};
  /** The dive under way (ISLES-VIE-B): depth, bed, floor, light and visibility; null at the surface. */
  dive?: ReturnType<typeof islesVieDiveReadingV1> | null;
  rotation: number;
  zoom: number;
  thermal: boolean;
  vision: VisionRenderMode;
  maskWorn: boolean;
  biomask: BiomaskLifecycleV1 | null;
  biomaskElsewhere: boolean;
  biomaskUnavailable: string | null;
  stamina: number; maxStamina: number;
  weapon: string; weaponId: string; meleeWeapon: {id: string; label: string}; ammo: number | null; medicomps: number; healing: number;
  magazine: number | null; magazineCapacity: number; reloading: number;
  drone:ReturnType<typeof islesReconStateV284>;
  shieldSeconds:number;stabilizerSeconds:number;
  plasmaLockProgress:number|null;
  gear: {label:string;charges:number}[];
  leap: string; leapCharge:number; leapValid:boolean; notice:string;
  scan: number; paused:boolean; heat:number; overheated:boolean;
  stats: {zones: number; terrainTriangles: number; instances: number; drawCalls: number; modelsReady: number; hunterReady: boolean; hunterMissing: number};
  reverse?: {
    remaining: number; phase: string; night: boolean; rain: boolean; fog: boolean; extractionText: string; health: number; heat: number; overheated: boolean; honor: number;
    jammed: boolean; trophy: number | null; selfDestruct: string; selfDestructTimer: number; duel: string; canTrophy: boolean; hazards: {label: string; value: number; alert: boolean}[];
    humans: {id: string; name: string; role: ReverseRoleIdV1; status: string; armed: boolean; surrendered: boolean; carrying: string | null; health: number}[];
    pieces: {id: ReversePieceIdV1; name: string; found: boolean; carried: boolean}[];
    extraction: ReverseHuntStateV1["extraction"]["phase"]; eta: number; log: string[]; outcome: ReverseHuntStateV1["outcome"]; seed: number;
    /** Lot AI: the training hunter of a match that is watched (islesReverseTrainingHostV1), null in an ordinary match. */
    training: IslesReverseTrainingViewV1 | null;
    /** Alert of a city map (rules.city), null elsewhere. */
    alert: {level: number; name: string} | null;
  };
  free?: FreeHudV1;
  /** ISLES-HUD-AAA combat feed: heading, received hits with direction, confirmed contacts, engaged bodies. */
  feedV1?: IslesHudFeedSnapshotV1;
  /** Mode « Infestation »: counter, seeder, grab, gestation, kit, tracker, end of the game (islesInfestationPlayV1). */
  infestation?: IslesInfestationHudV1 & {captions: string[]; yaw: number; rite?: IslesInfestationRiteSummaryV1 | null};
  /** Lot I2: the carnet of the Bio-mask, the bestiary of the rite (islesInfestationRiteV1), on the archipelago. */
  carnet?: IslesInfestationCarnetV1 | null;
  /** Lots I1 + I2: the cosmetics of the rite worn, read from the profile in every mode of The Isles. */
  parures?: string[];
  world?: {island: string; biome: string; zone: string | null; east: number; south: number; sizeKm: [number, number]; cached: number;
    hour: number; night: boolean; weather: string; weatherId: string;
    /** The tide of the island (islesTerrainTidesV1): its phase and the sea level against the datum. */
    tide?: string;
    /** Events under way on the island of the hunter. */
    events: string[];
    /** The mission under way: its title, the text of its step and the distance to its point. */
    mission: string | null; fog: number; flash: boolean; altitude: number;
    /** ISLES-LOT-B (LD5): the line of the worn Bio-mask in a traversal corridor; absent elsewhere (no permanent marker). */
    couloir?: string | null;
    /** ISLES-LOT-AE: the line of the level-design grid here (perch, alarm point, quiet traversal, extraction). */
    grille?: string | null;
    /** ISLES-LOT-AM: the plan of the island under the hunter for the map (the marks of the grid he knows, laid out). */
    grilleCarte?: IslesLevelDesignPlayMapPlanV1 | null;
    /** ISLES-LOT-D (GD8, LD8): the in-game season, the tint of the landscape and the ground under the hunter (mud, flood, snow). */
    saison?: string; saisonTeinte?: string; sol?: string;
    /** ISLES-LOT-N (GD1, GD7, GD9): the view of the drawer « Fil de chasse » (free hunt of the archipelago only). */
    fil?: IslesFilVueV1;
    stop: {label: string; distance: number; next: string[]} | null; riding: string | null; boardable: string | null; vehicles: number;
    /** G at a doorway: entering a place below or inside, or going out. */
    doorway: string | null; fragment: boolean;
    /** Below ground in a place of a network V2 (lot M, LD6): network, advised sight, water, escape route; null elsewhere. */
    souterrain?: string | null;
    /** The room of the hunt with others (islesRealtimeV1): its code, its state and the hunters in it. */
    room: string | null;
    hunters: string[];
    /** The mode of the room (lot O): its name, its lines (board, challenge, lobby) and what the panel may ask. */
    roomModes?: {mode: IslesRoomModeIdV1; label: string; lines: string[]; duelAsked: boolean; inDuel: boolean; challengeAsked: boolean; inChallenge: boolean;
      seat: IslesAsymRoleIdV1 | null; ready: boolean;
      /** Asymmetric: this hunter is the eldest and the lobby may start; a match is running. */
      canLaunch?: boolean; running?: boolean} | null;
    /** The boss under way: name, phase, health; and the warmth of the hunter on Frost Isle (0..1), null elsewhere. */
    boss: string | null; heat: number | null;
    /** The cordon of ARGOS: stage, whether the island here is closed, the next gate, the sabotage within reach. */
    cordon?: {stage: number; last: number; closedHere: boolean; next: string; sabotage: {prompt: string; progress: number} | null};
    /** The last phrases of the room (author, text). */
    chat: {name: string; text: string}[];
    /** The free hunt: contracts of the day, the bounty of the island with its distance, and whether the board can be read here (G). */
    hunt: (IslesHuntViewV1 & {boardName: string; bountyMeters: number | null; canRead: boolean}) | null;
    animals: number; people: number; alert: number; carried: number; kept: number; taking: number | null; trophyHere: boolean; honor: number; reputation: number; saved: string; health: number; log: string[];
    /** The systems of the Bible (islesBibleRuntimeV1): scene, side missions, judgement, standing, season, ship and trophy room, hold, swim, grapple. */
    bible?: IslesBibleHudV1 | null;
    /** The Bible suite (islesBibleSuiteHostV1): its HUD strip, and the data of its sub-panel while that is open. */
    suite?: {hud: IslesBibleSuiteHudV1; panel: IslesBibleSuitePanelViewV1 | null; quality: IslesSuiteQualityV1} | null;
    /** The nearest track read in words (islesVieFaunaV1), when the hunter stands on one. */
    track?: string | null;
    /** ISLES-LOT-L: the armoury, the trades with the neighbouring clans and the ship's wear (islesArmurerieEchangesV1). */
    armurerie?: IslesArmurerieVueV1 | null;
    /** The scan of the nearest resident, the shops of the zone and what the island knows of the hunter (islesVieResidentsV1). */
    vieLines?: string[]};
}

declare global {
  interface Window { __islesV1?: Record<string, unknown> }
}

/** Metres an aircraft in flight keeps above the ground under it. */
const AIR_CLEARANCE = 60;

/** Hull colour of a vehicle volume by transport class. */
const VEHICLE_COLORS: Record<string, string> = {rail: "#7d8794", route: "#c9a23a", mer: "#e8e6df", air: "#f2f2f2", "câble": "#b5483a"};

const MAP_COLORS: Record<string, [number, number, number]> = {
  water: [36, 84, 112], ford: [86, 126, 108], sand: [210, 190, 132], grass: [104, 146, 70], jungle: [58, 100, 48], mud: [118, 96, 66], road: [134, 124, 110],
  bush: [70, 116, 52], crate: [134, 102, 56], rock: [134, 132, 122], tree: [32, 66, 28], wall: [180, 168, 146], roof: [150, 76, 50], pillar: [164, 158, 146], ruin: [196, 186, 146],
  snow: [238, 244, 248], lava: [226, 84, 32], savanna: [194, 178, 100], pine: [28, 68, 52], palm: [84, 150, 74], building: [112, 116, 128],
  rail: [60, 54, 50], cactus: [70, 120, 70], deadtree: [60, 52, 46], reed: [150, 160, 90], crop: [190, 176, 80],
};

/** The island seen from above, for the map key (M). */
function drawIslandMap(canvas: HTMLCanvasElement, map: IslesMapV1, step: number, sampleKind: (tx: number, tz: number) => string = (tx, tz) => kindAtV1(map, tx, tz), depth = map.depth) {
  const width = Math.ceil(map.width / step), height = Math.ceil(depth / step);
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(width, height);
  for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) {
    const c = MAP_COLORS[sampleKind(Math.min(map.width - 1, x * step), Math.min(depth - 1, z * step))] ?? [0, 0, 0], o = (z * width + x) * 4;
    image.data[o] = c[0]; image.data[o + 1] = c[1]; image.data[o + 2] = c[2]; image.data[o + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

interface IslesMapMark { x: number; z: number; label: string; tone: IslesMapTone; radius?: number }

/** Sample streamed or authored terrain only when the hunter enters a new tile. */
function drawLocalTerrain(canvas: HTMLCanvasElement, map: IslesMapV1, centerX: number, centerZ: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = canvas.width, radius = Math.floor(size / 2);
  const pixels = ctx.createImageData(size, size);
  for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
    const color = MAP_COLORS[kindAtV1(map, centerX + x - radius, centerZ + z - radius)] ?? MAP_COLORS.water;
    const offset = (z * size + x) * 4;
    pixels.data[offset] = color[0];
    pixels.data[offset + 1] = color[1];
    pixels.data[offset + 2] = color[2];
    pixels.data[offset + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
}

/** The panel of the mode of the room (lot O): its lines, the consented duel, the honour challenges and the asymmetric seats. */
function IslesRoomModesPanelV1({view, onCommand}: {view: NonNullable<NonNullable<HudV1["world"]>["roomModes"]>; onCommand: (command: IslesRoomModeCommandV1) => void}) {
  return <div data-isles-room-modes={view.mode}><p>{view.label}</p>
    {view.lines.length > 0 && <ul>{view.lines.map((line, i) => <li key={i}>{line}</li>)}</ul>}
    {view.mode !== "asymetrique" && (view.duelAsked
      ? <><button type="button" data-isles-duel="accept" onClick={() => onCommand({type: "duel", action: "accept"})}>Accepter le duel</button>
        <button type="button" data-isles-duel="refuse" onClick={() => onCommand({type: "duel", action: "refuse"})}>Refuser</button></>
      : view.inDuel ? <button type="button" data-isles-duel="yield" onClick={() => onCommand({type: "duel", action: "yield"})}>S’agenouiller</button>
      : <button type="button" data-isles-duel="challenge" onClick={() => onCommand({type: "duel", action: "challenge"})}>Défier en duel le plus proche</button>)}
    {view.mode === "rivalite" && (view.challengeAsked
      ? <><button type="button" data-isles-honor="accept" onClick={() => onCommand({type: "challenge", action: "accept"})}>Accepter le défi</button>
        <button type="button" data-isles-honor="refuse" onClick={() => onCommand({type: "challenge", action: "refuse"})}>Refuser</button></>
      : view.inChallenge ? <button type="button" data-isles-honor="withdraw" onClick={() => onCommand({type: "challenge", action: "withdraw"})}>Abandonner le défi</button>
      : (Object.keys(roomModesRules.rivalry.challenges) as IslesHonorChallengeKindV1[]).map(kind => <button type="button" key={kind} data-isles-honor={kind}
        onClick={() => onCommand({type: "challenge", action: "propose", kind})}>{roomModesRules.rivalry.challenges[kind].label}</button>))}
    {view.mode === "asymetrique" && <>
      {(Object.keys(roomModesRules.asymmetric.roles) as IslesAsymRoleIdV1[]).map(role => <button type="button" key={role} data-isles-asym-role={role} aria-pressed={view.seat === role}
        onClick={() => onCommand({type: "seat", role})}>{roomModesRules.asymmetric.roles[role].label}</button>)}
      {!view.running && <button type="button" data-isles-asym-ready aria-pressed={view.ready} disabled={!view.seat} onClick={() => onCommand({type: "ready"})}>Prêt</button>}
      {view.canLaunch && <button type="button" data-isles-asym-launch onClick={() => onCommand({type: "launch"})}>Lancer la manche</button>}
    </>}
  </div>;
}

/** A hunt with others: the code of the room and the name of this hunter. */
/** A room of the archipelago; `friendlyFire` is the setting its creator chose (the eldest may change it). */
interface IslesRoomV1 { code: string; name: string; friendlyFire?: boolean; mode?: IslesBibleModeIdV1;
  /** The mode of the room chosen by its creator (lot O); the eldest holds it. */
  roomMode?: IslesRoomModeIdV1 }

/** Key shown on each ability button (ISLES-HUD-BIOMASK-V2); the Isles default bindings. */
const ISLES_ABILITY_KEY_LABELS_V2: Readonly<Record<string, string>> = Object.freeze({Space: "Espace", KeyB: "B", KeyE: "E", KeyF: "F", KeyK: "K", KeyU: "U", KeyC: "C", KeyX: "X", KeyO: "O",
  KeyN: "N", KeyH: "H", KeyP: "P", AltLeft: "Alt", KeyG: "G", KeyT: "T", KeyI: "I", KeyQ: "Q"});

function IslesPlayV1({kind: playKind, seed, reverseMap, training, room, onQuit, readProfileStorage, embedded, audioSettings, hunter, roomSocket, localRoom, infestation: infestationPlay}: {
  /** Mode « Infestation »: the chosen settings (the game runs on the archipelago, on the chosen island). */
  infestation?: IslesInfestationPlayV1;
  /** Saved volumes of the campaign (save.settings); the defaults of a new save when absent. */
  audioSettings?: IslesAudioMixV1;
  roomSocket?: (url:string)=>IslesSocketV1;
  localRoom?:{url:string;name:string};
  hunter: IslesHunterLoadoutV268;
  kind: PlayKind;
  seed: number;
  /** Chasse inversée: id of the map (islesReverseHuntMapsV1.json); Verdant when absent. */
  reverseMap?: string;
  /** Chasse inversée, lot AI: level of the training hunter (islesReverseHuntTrainingV1.json) of a match that is watched; absent, the player hunts. */
  training?: string;
  room?: IslesRoomV1;
  onQuit: () => void;
  readProfileStorage: () => IslesStorageV1 | null;
  embedded: boolean;
}) {
  // Infestation runs on the whole archipelago, with its game on top: every "world" path stays the same.
  const kind: Exclude<PlayKind, "infestation"> = playKind === "infestation" ? "world" : playKind;
  const infestationChoice = playKind === "infestation" ? infestationPlay ?? null : null;
  const roomCode = room?.code, roomName = room?.name ?? "";
  const armor=useMemo(()=>effectiveArmorStats(hunter.loadout.armorId,hunter.upgrades.armorUpgrades[hunter.loadout.armorId]??0),[hunter]);
  const movement=useMemo(()=>({...tuningJson.movement,walkSpeed:tuningJson.movement.walkSpeed*armor.moveSpeedMultiplier,runSpeed:tuningJson.movement.runSpeed*armor.moveSpeedMultiplier}) as IslesMovementTuningV1,[armor.moveSpeedMultiplier]);
  const cloak=useMemo(()=>({...tuningJson.cloak,capacity:armor.maxEnergy,regenPerSecond:tuningJson.cloak.regenPerSecond*armor.energyRegenMultiplier}) as IslesCloakTuningV1,[armor.maxEnergy,armor.energyRegenMultiplier]);
  // Island rules retain their populations, cover, extraction and weather; armour changes health only.
  const reverseDef = reverseMapDefV1(reverseMaps, reverseMap);
  const rules = useMemo(() => {
    const mapped=reverseMapRulesV1(verdantRules,reverseDef);
    // Lot AR: a training match keeps the life of the engine for its hunter (not the armour of the player who watches) and
    // plays with the values of the training (islesReverseHuntTrainingV1.json, `match`); the shared values stay for any other match.
    if(training)return reverseTrainingMatchRulesV1(mapped,training);
    return {...mapped,yautja:{...mapped.yautja,health:armor.maxHealth}};
  }, [reverseDef,armor.maxHealth,training]);
  const freeRules=useMemo<FreeHuntRulesV1>(()=>({...defaultFreeRulesV1,player:{...defaultFreeRulesV1.player,health:armor.maxHealth}}),[armor.maxHealth]);
  const [paused,setPaused]=useState(false);
  // ISLES-HUD-BIOMASK-V2: Bio-mask layout, one drawer at a time (F1–F4), ability bar on touch/gamepad or while ² is held.
  const hudPrefs=useIslesHudPrefsV1(),hudLayout=hudPrefs.layout,hudDevice=useIslesHudDeviceV2();
  const [hudDrawer,setHudDrawer]=useState<IslesHudDrawerV2|null>(null),[abilitiesHeld,setAbilitiesHeld]=useState(false),[abilitiesOpen,setAbilitiesOpen]=useState(false);
  const hudDrawerRef=useRef<IslesHudDrawerV2|null>(null),hudPausedRef=useRef(false);
  useEffect(()=>{hudDrawerRef.current=hudDrawer;},[hudDrawer]);
  useEffect(()=>{hudPausedRef.current=paused;},[paused]);
  useEffect(()=>{
    const typing=(event:KeyboardEvent)=>!!(event.target as HTMLElement)?.closest?.("input,textarea,select");
    const down=(event:KeyboardEvent)=>{
      if(typing(event))return;
      if(event.code==="Escape"&&hudDrawerRef.current&&!hudPausedRef.current){event.preventDefault();event.stopImmediatePropagation();setHudDrawer(null);return;}
      if(event.code===ISLES_HUD_KEYS_V2.abilities){event.preventDefault();if(!hudPausedRef.current)setAbilitiesHeld(true);return;}
      const drawer=islesHudDrawerForCodeV2(event.code);
      if(drawer){event.preventDefault();if(!event.repeat&&!hudPausedRef.current)setHudDrawer(open=>toggleIslesHudDrawerV2(open,drawer));}
    };
    const up=(event:KeyboardEvent)=>{if(event.code===ISLES_HUD_KEYS_V2.abilities)setAbilitiesHeld(false);};
    const blur=()=>setAbilitiesHeld(false);
    window.addEventListener("keydown",down,true);window.addEventListener("keyup",up,true);window.addEventListener("blur",blur);
    return ()=>{window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up,true);window.removeEventListener("blur",blur);};
  },[]);
  const abilitiesShown=islesHudAbilitiesShownV2({layout:hudLayout,device:hudDevice,held:abilitiesHeld,paused});
  const pauseRef=useRef<(value:boolean)=>void>(()=>{});
  const [presentation,setPresentation]=useState<IslesPresentationV1>("isometric");
  const presentationRef=useRef<(mode:IslesPresentationV1)=>void>(()=>{});
  const lockPointerRef=useRef<()=>void>(()=>{});
  const [fpsHeldObject,setFpsHeldObject]=useState<"weapon"|0|1>("weapon");
  const fpsHeldObjectRef=useRef<(slot:"weapon"|0|1)=>void>(()=>{});
  const fpsOverlayRef=useRef<HTMLCanvasElement>(null);
  const commandRef=useRef<(code:string,down:boolean,focusOnRelease?:boolean)=>void>(()=>{});
  const fieldCommandRef=useRef<(command:IslesFieldcraftCommandV268)=>void>(()=>{});
  const supportCommandRef=useRef<(command:IslesSupportCommandV268)=>void>(()=>{});
  const bibleCommandRef=useRef<(command:IslesBibleCommandV1)=>void>(()=>{});
  const gameOverCommandRef=useRef<(choice:IslesGameOverChoiceV1)=>void>(()=>{});
  const biomaskCommandRef=useRef<(command:BiomaskCommandV1)=>void>(()=>{});
  const biomaskSessionRef=useRef<unknown>(undefined);
  /** Infestation in a room: the buttons of the panel (ask for a creature or the queen, give it back, bite, leap). */
  const infestationRoomRef=useRef<(command:IslesInfestationRoomCommandV1)=>void>(()=>{});
  const roomModeRef=useRef<(command:IslesRoomModeCommandV1)=>void>(()=>{});
  const reconCommandRef=useRef<(command:"recall"|"hold"|"follow"|"recover"|"scout"|"patrol")=>void>(()=>{});
  const saveBeforeExitRef=useRef<()=>boolean>(()=>true);
  const discardExitSaveRef=useRef(false);
  const [blockedExitV3,setBlockedExitV3]=useState<"quit"|"restart"|null>(null);
  const [fieldOpen,setFieldOpen]=useState(false),[supportOpen,setSupportOpen]=useState(false);
  /** ISLES-LOT-L: the armoury panel (opened from the clan drawer) and its orders, applied by the play loop at a lair. */
  const [armurerieOpen,setArmurerieOpen]=useState(false);
  const armurerieCommandRef=useRef<(command:IslesArmurerieCommandV1)=>void>(()=>{});
  const resumeRef=useRef<HTMLButtonElement>(null);
  const photoWasPaused=useRef(false);
  useEffect(()=>{if(paused)resumeRef.current?.focus();},[paused]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fpsFooterRef = useRef<HTMLElement>(null);
  const playRootRef = useRef<HTMLDivElement>(null), topbarRef = useRef<HTMLElement>(null);
  /** Bornes du HUD isométrique : le panneau gauche tient entre la barre du haut (qui peut passer sur deux lignes) et la rangée de boutons du bas. */
  useEffect(() => {
    const root = playRootRef.current;
    if (!root) return;
    const measure = () => {
      const box = root.getBoundingClientRect(), top = topbarRef.current?.getBoundingClientRect(), foot = fpsFooterRef.current?.getBoundingClientRect();
      if (top) root.style.setProperty("--isles-hud-top", Math.ceil(top.bottom - box.top + 8) + "px");
      if (foot && foot.height > 0) root.style.setProperty("--isles-hud-bottom", Math.ceil(box.bottom - foot.top + 8) + "px");
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (topbarRef.current) observer.observe(topbarRef.current);
    if (fpsFooterRef.current) observer.observe(fpsFooterRef.current);
    measure();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const canvas = fpsOverlayRef.current;
    if (!canvas) return;
    const measure = () => measureFpsHudBottomOcclusionV1(canvas, [{ name: "footer", element: fpsFooterRef.current }]);
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    if (fpsFooterRef.current) observer.observe(fpsFooterRef.current);
    measure();
    return () => { observer.disconnect(); clearFpsHudBottomOcclusionV1(canvas); };
  }, []);
  const labelsRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLCanvasElement>(null);
  const localMapRef = useRef<HTMLCanvasElement>(null);
  const [hud, setHud] = useState<HudV1 | null>(null);
  const [failure, setFailure] = useState("");
  const [restart, setRestart] = useState(0);
  const leaveIslesV3=(action:"quit"|"restart")=>{
    if(!saveBeforeExitRef.current()){
      setBlockedExitV3(action);pauseRef.current(true);return;
    }
    setBlockedExitV3(null);
    if(action==="restart")setRestart(value=>value+1);else onQuit();
  };
  const discardIslesExitV3=(action:"quit"|"restart"|null)=>{
    if(!action)return;
    discardExitSaveRef.current=true;setBlockedExitV3(null);
    if(action==="restart")setRestart(value=>value+1);else onQuit();
  };
  const [mapOpen, setMapOpen] = useState(false);
  // The « Bible » sub-panel of the suite (lairs, market, trials, island missions, settings) and its commands.
  const [suitePanelOpen, setSuitePanelOpen] = useState(false);
  const suitePanelOpenRef = useRef(false);
  const suiteCommandRef = useRef<(command: IslesBibleSuiteCommandV1) => void>(() => {});
  useEffect(() => { suitePanelOpenRef.current = suitePanelOpen; }, [suitePanelOpen]);
  const [photo, setPhoto] = useState(false);
  const [photoNotice, setPhotoNotice] = useState("");
  const [inviteNotice, setInviteNotice] = useState("");
  const captureRequested = useRef(false);
  const prepareAtRack = useRef<(weapon: IslesReadyWeapon) => void>(() => {});
  const [mapMarks, setMapMarks] = useState<IslesMapMark[]>([]);
  const verdantMeters = verdantWorldJson.size * tuningJson.tileMeters;
  const [mapExtent, setMapExtent] = useState({x: verdantMeters, z: verdantMeters});
  const travelRef = useRef<(x: number, z: number) => void>(() => undefined);

  useEffect(() => runIslesPlayEffectV1({kind, seed, training, room, readProfileStorage, audioSettings, hunter, roomSocket, localRoom, infestationChoice, roomCode, roomName, armor, movement, cloak, reverseDef, rules, freeRules, pauseRef, presentationRef, lockPointerRef, fpsHeldObjectRef, fpsOverlayRef, commandRef, fieldCommandRef, supportCommandRef, bibleCommandRef, biomaskCommandRef, biomaskSessionRef, infestationRoomRef, roomModeRef, reconCommandRef, saveBeforeExitRef, discardExitSaveRef, canvasRef, labelsRef, mapRef, localMapRef, captureRequested, prepareAtRack, travelRef, suitePanelOpenRef, suiteCommandRef, gameOverCommandRef, armurerieCommandRef, setPaused, setPresentation, setFpsHeldObject, setFieldOpen, setSupportOpen, setHud, setFailure, setMapOpen, setPhotoNotice, setMapMarks, setMapExtent, setSuitePanelOpen, hudDrawerRef, setHudDrawer}),
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the saved volumes are read when the mode opens.
    [kind, seed, training, restart, readProfileStorage, roomCode, roomName, hunter, reverseDef, rules, movement, cloak, freeRules, roomSocket, localRoom, infestationChoice]);

  const r = hud?.reverse, f = hud?.free, w = hud?.world;
  const maskPresentation=hud?.biomask?sampleBiomaskPresentationV1(hud.biomask):null;
  const hudCards=islesHudContextCardsV2({prompt:!!(w?.riding||w?.doorway||w?.boardable||w?.fragment||w?.hunt?.canRead),
    target:!!hud&&(hud.plasmaLockProgress!==null||hud.leap==="aim"||hud.shieldSeconds>0||hud.stabilizerSeconds>0),boss:!!w?.boss,sabotage:!!w?.cordon?.sabotage,
    cordonClosed:!!w?.cordon?.closedHere,heat:w?.heat??null,mission:!!w?.mission,events:!!w?.events.length,stopMeters:w?.stop?.distance??null,
    bountyMeters:w?.hunt?.bounty?w.hunt.bountyMeters:null,dive:!!hud?.dive});
  const placeLabel=kind==="reverse"?reverseDef.island:kind==="free"?"Verdant en chasse libre":kind==="world"?"Archipel entier":"Île de test";
  const ariaLabel=`${placeLabel}, ${presentation==="isometric"?"vue isométrique":presentation==="fps-fixed"?"vue subjective au poste d’affût":"vue subjective mobile"}`;
  return <div ref={playRootRef} className={embedded ? `${styles.play} ${styles.embeddedPlay}` : styles.play} data-isles-play-v1={kind} data-isles-presentation={presentation} data-isles-photo={photo} data-isles-thermal={hud?.thermal ? "on" : "off"} data-isles-vision={hud?.vision??"normal"} data-isles-paused={paused?"true":"false"}
    data-isles-biomask-scramble={hud?.world?.bible?.grayhaven?.scramble ?? "off"}
    style={hud?.world?.suite ? {"--isles-blur": String(hud.world.suite.hud.effects.blur)} as CSSProperties : undefined}
    data-isles-biomask-location={hud?.biomask?.location??"absent"} data-isles-biomask-online={hud?.maskWorn??false} data-isles-biomask-condition={hud?.biomask?.condition}
    data-isles-hud-layout={hudLayout} data-isles-hud-drawer={hudDrawer??"none"} data-isles-hud-abilities={abilitiesShown?"shown":"hidden"} data-isles-hud-abilities-open={abilitiesOpen?"true":"false"} data-isles-hud-device={hudDevice} data-isles-hud-tint={islesHudTintV2(hud?.vision,hud?.thermal)}>
    {/* The colour-blind ramp of the thermal vision is applied in the scene's shaders (islesBibleSuiteFeelV1), not to the whole canvas. */}
    <canvas ref={canvasRef} className={styles.canvas} tabIndex={0} aria-label={ariaLabel}
      data-isles-thermal-ramp={hud?.vision === "thermal" && hud.world?.suite ? hud.world.suite.hud.colorMode : "standard"} />
    <canvas ref={fpsOverlayRef} className={styles.fpsOverlay} data-isles-first-person-overlay aria-hidden="true"/>
    {paused&&!photo&&<div className={styles.pauseOverlay} role="dialog" aria-modal="true" aria-label="Chasse en pause" onKeyDown={event=>{
      if(event.key!=="Tab")return;
      const buttons=event.currentTarget.querySelectorAll<HTMLButtonElement>("button"),first=buttons[0],last=buttons[buttons.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
      if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }}><h2>Chasse en pause</h2><p>{room?"Pause locale. Les autres chasseurs poursuivent la salle.":"La chasse et le son sont suspendus."}</p>
      <div className={styles.presentationControls} aria-label="Point de vue">{([["isometric","Vue isométrique"],["fps-mobile","FPS mobile"],["fps-fixed","Poste d’affût"]] as const).map(([mode,label])=><button type="button" key={mode} aria-pressed={presentation===mode} disabled={mode==="fps-fixed"&&!!room} onClick={()=>presentationRef.current(mode)}>{label}</button>)}</div>
      {hud?.notice&&<p role="status">{hud.notice}</p>}
      <IslesHudSettingsV1/>
      <button type="button" ref={resumeRef} onClick={()=>{setBlockedExitV3(null);pauseRef.current(false);}}>Reprendre la chasse</button><button type="button" onClick={()=>leaveIslesV3("quit")}>Retour aux Îles</button>
      {blockedExitV3&&<div role="alert" data-isles-save-blocked><p>L’enregistrement n’a pas été confirmé. L’état actuel de la chasse et du biomask est conservé ici.</p>
        <button type="button" onClick={()=>leaveIslesV3(blockedExitV3)}>Réessayer et {blockedExitV3==="restart"?"rejouer":"quitter"}</button>
        <button type="button" onClick={()=>discardIslesExitV3(blockedExitV3)}>{blockedExitV3==="restart"?"Rejouer":"Quitter"} sans enregistrer</button>
      </div>}
    </div>}
    {hud?.gameOverV1&&!photo?<IslesGameOverScreenV1 view={hud.gameOverV1} onChoose={choice=>gameOverCommandRef.current(choice)}/>:null}
    {presentation!=="isometric"&&!paused&&<div className={styles.fpsLookControls} aria-label="Regard subjectif">
      <button type="button" data-isles-pointer-lock onClick={()=>lockPointerRef.current()}>Visée souris</button>
      {[["Regarder à gauche","ArrowLeft","←"],["Regarder à droite","ArrowRight","→"],["Regarder en haut","ArrowUp","↑"],["Regarder en bas","ArrowDown","↓"],["Zoom du biomask","KeyV","Zoom"]].map(([label,code,glyph])=><button type="button" key={code} {...(code==="KeyV"?{"data-isles-zoom":true,"aria-disabled":!hud?.maskWorn}:{"data-isles-look":code})} aria-label={label} title={label}
        onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);commandRef.current(code,true);}}
        onPointerUp={event=>{commandRef.current(code,false);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
        onPointerCancel={()=>commandRef.current(code,false)} onLostPointerCapture={()=>commandRef.current(code,false)}
        onKeyDown={event=>{if((event.key==="Enter"||event.key===" ")&&!event.repeat){event.preventDefault();commandRef.current(code,true);}}}
        onKeyUp={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();commandRef.current(code,false,false);}}}
        onBlur={()=>commandRef.current(code,false,false)}>{glyph}</button>)}
      <span>{presentation==="fps-fixed"?"Poste d’affût · visée libre":"WASD : déplacement · glisser : regard"} · V : zoom du biomask</span>
    </div>}
    {hud&&!photo&&<IslesBiomaskHudV1 hud={hud} presentation={presentation} cloakMax={cloak.capacity} accessibility={hunter.settings.huntAccessibility}/>}
    {fieldOpen&&hud&&<IslesFieldPanelV268 value={hud.field} paused={paused} onCommand={command=>fieldCommandRef.current(command)} onClose={()=>setFieldOpen(false)} onPointerAction={()=>canvasRef.current?.focus({preventScroll:true})}/>}
    {hudDrawer==="fil"&&hud?.world?.fil?<IslesFilDeChassePanelV1 value={hud.world.fil} onClose={()=>setHudDrawer(null)} onPointerAction={()=>canvasRef.current?.focus({preventScroll:true})}/>:null}
    {supportOpen&&hud&&<IslesSupportPanelV268 value={hud.support} paused={paused} onCommand={command=>supportCommandRef.current(command)} onClose={()=>setSupportOpen(false)} onPointerAction={()=>canvasRef.current?.focus({preventScroll:true})}/>}
    {hud?.world?.saisonTeinte ? <div className={styles.saison} data-isles-saison={hud.world.saison} aria-hidden="true" style={{"--isles-saison": hud.world.saisonTeinte} as CSSProperties} /> : null}
    {hud?.world ? <div className={styles.weather} data-weather={hud.world.weatherId} data-volume={presentation !== "isometric" && hud.vision === "normal" ? "1" : undefined} data-night={hud.world.night ? "1" : "0"} data-flash={hud.world.flash && (hud.world.suite?.hud.effects.flashes ?? 1) > 0 ? "1" : "0"} aria-hidden="true"
      style={{"--isles-fog": String(hud.world.fog), "--isles-flash": String(hud.world.suite?.hud.effects.flashes ?? 1)} as CSSProperties} /> : null}
    <div ref={labelsRef} className={styles.labels} aria-hidden="true" />
    {r?.rain ? <div className={styles.rain} aria-hidden="true" /> : null}
    {w?.bible?.grayhaven?.scramble ? <div className={styles.scramble} data-isles-scramble-overlay={w.bible.grayhaven.scramble} aria-hidden="true" /> : null}
    {r?.fog ? <div className={styles.weather} data-weather="brouillard" data-isles-reverse-fog aria-hidden="true" style={{"--isles-fog": String(1 - (rules.fog?.rangeFactor ?? 1))} as CSSProperties} /> : null}
    {r?.jammed ? <div className={styles.jam} aria-hidden="true" /> : null}
    {failure ? <p role="alert" className={styles.failure}>{failure}</p> : null}
    {!hud && !failure ? <p role="status" className={styles.loading}>{kind === "free" ? "Génération de Verdant…" : kind === "world" ? "Ouverture de l’archipel…" : "Chargement…"}</p> : null}
    {photo && <div className={styles.photoControls} aria-label="Mode photo">
      <button type="button" onClick={() => {captureRequested.current = true; setPhotoNotice("");}}><IslesHudGlyph icon="photo-capture"/> Enregistrer l’image</button>
      <button type="button" onClick={() => {setPhoto(false);pauseRef.current(photoWasPaused.current);canvasRef.current?.focus();}}>Revenir à la chasse</button>
      <span role="status">{photoNotice}</span>
    </div>}
    <header ref={topbarRef} className={styles.topbar}>
      <button type="button" className={styles.quit} onClick={()=>leaveIslesV3("quit")}>Quitter</button>
      <button type="button" className={styles.quit} data-isles-pause onClick={()=>pauseRef.current(!paused)}>{paused?"Reprendre":"Pause"}</button>
      {hud && !r?.outcome && <button type="button" className={styles.quit} aria-label="Mode photo" onClick={() => {setPhotoNotice("");photoWasPaused.current=paused;pauseRef.current(true);setPhoto(true);}}><IslesHudGlyph icon="photo-frame"/></button>}
      {r ? <>
        <span className={styles.chip} data-isles-timer><b>{clock(r.remaining)}</b> {r.phase}</span>
        <span className={styles.chip} data-isles-reverse-map={reverseDef.id}>{reverseDef.island} · {r.night ? "nuit" : "jour"}{r.rain ? " · pluie" : ""}{r.fog ? " · brouillard" : ""}</span>
        <span className={styles.chip}>Honneur <b>{r.honor}</b></span>
        {r.training ? <span className={styles.chip} data-isles-training={r.training.levelId} data-isles-training-intent={r.training.intent}>{r.training.line}</span> : null}
        {r.alert ? <span className={styles.chip} data-isles-reverse-alert={r.alert.level} aria-label={"Alerte " + r.alert.level + " : " + r.alert.name}>
          Alerte <b>{r.alert.level}</b> <span className={styles.glyphs}>{[1, 2, 3, 4, 5].map(level => <i key={level} data-on={r.alert!.level >= level} />)}</span> {r.alert.name}</span> : null}
      </> : null}
      {f ? <>
        <span className={styles.chip} data-isles-clock>Jour {f.day} · <b>{hourText(f.hour)}</b>{f.night ? (f.moonless ? " · nuit sans lune" : " · nuit") : ""}</span>
        <IslesAlertMarks level={f.alert} max={freeRules.alert.max}/>
        <span className={`${styles.chip} ${styles.chipDetail}`}>Réputation <b data-isles-reputation>{f.reputation}</b> · honneur {f.honor}</span>
      </> : null}
      {w ? <>
        <IslesAlertMarks level={w.alert} max={livingJson.people.alert.max}/>
        <span className={styles.chip} data-isles-place><b>{w.island}</b>{w.biome ? " · " + w.biome : ""}{w.zone ? " · " + w.zone : ""}</span>
        <span className={`${styles.chip} ${styles.chipDetail}`} data-isles-position>{w.east.toFixed(2)} km est · {w.south.toFixed(2)} km sud · carte de {w.sizeKm[0].toFixed(0)} × {w.sizeKm[1].toFixed(0)} km</span>
      </> : null}
      {hud ? <span className={`${styles.chip} ${styles.chipDetail}`} data-isles-camera>{presentation==="isometric"?<>Vue {["N-E", "S-E", "S-O", "N-O"][hud.rotation]} · {cameraTuning.zoomNames[hud.zoom]}</>:presentation==="fps-fixed"?"Poste d’affût":"FPS mobile"}{" · "+biomaskVisionLabelV1(hud.vision,hud.maskWorn)}</span> : null}
    </header>
    <details className={`${presentation === "isometric" ? styles.nativeDetails : styles.fpsNativeDetails} ${styles.drawer}`} data-isles-hud-drawer-panel="etat"
      open={hudLayout === "full" ? presentation === "isometric" : hudDrawer === "etat"}
      onToggle={event => { if (hudLayout !== "biomask") return; const open = event.currentTarget.open; setHudDrawer(current => open ? "etat" : current === "etat" ? null : current); }}><summary>État du chasseur{hud ? ` · Médicomps ${hud.medicomps}` : ""}</summary>{hud ? <aside className={styles.status} aria-label="État du chasseur">
      {(f || w) && presentation==="isometric" && <button type="button" className={styles.miniMap} onClick={() => setMapOpen(true)} aria-label="Agrandir la minicarte isométrique">
        <canvas width={33} height={33} ref={localMapRef} aria-hidden="true" style={{transform:
          `translate(-50%, -50%) scaleY(${Math.sin(cameraTuning.pitchDegrees * Math.PI / 180)}) rotate(${cameraTuning.baseYawDegrees + 90 * hud.rotation}deg)`}}/>
        <IslesHudGlyph icon="map-player"/>
      </button>}
      {r ? <><label>Santé<meter min={0} max={1} value={r.health} /></label>
        <label>Plasma{r.overheated ? " (surchauffe)" : ""}<meter min={0} max={1} value={r.heat} high={0.8} /></label></> : null}
      {f ? <><label>Santé<meter min={0} max={1} value={f.health} low={0.3} /></label>
        <label>Plasma{f.overheated ? " (surchauffe)" : ""}<meter min={0} max={1} value={f.heat} high={0.8} /></label></> : null}
      {!r&&!f&&hud.heat>0&&<label>Plasma{hud.overheated?" (surchauffe)":""}<meter min={0} max={1} value={hud.heat} high={.8}/></label>}
      <label>Endurance<meter min={0} max={hud.maxStamina} value={hud.stamina}/></label>
      <p className={styles.motion} data-isles-weapon>{hud.weapon}{hud.ammo!==null?" · "+hud.ammo+" munition(s)":""}
        {hud.meleeWeapon.id!==hud.weaponId&&<span data-isles-melee={hud.meleeWeapon.id}> · Frappe avec {hud.meleeWeapon.label}</span>}</p>
      {hud.magazine!==null&&<p className={styles.motion} data-isles-magazine>{hud.magazine}/{hud.magazineCapacity} tirs prêts{hud.reloading>0?" · réarmement "+hud.reloading.toFixed(1)+" s":hud.magazine===0&&hud.ammo!==0?" · Tir pour réarmer":""}</p>}
      {hud.drone&&<div data-isles-recon aria-label="Éclaireur déployé">
        <p className={styles.motion}>{({docked:"Au perchoir",deploying:"Déploiement",following:"Suit le chasseur",holding:"Observation",scouting:"Reconnaissance",patrolling:"Patrouille",returning:"Rappel",landed:"Au sol",damaged:"Endommagé",spent:"Épuisé"} as const)[hud.drone.phase]} · {Math.round(hud.drone.resource*100)} % · {hud.drone.charges} réserve(s)</p>
        {([['recall','Rappeler'],['hold','Observer ici'],['follow','Me suivre'],['recover','Récupérer'],['scout','Explorer devant'],['patrol','Patrouiller devant']] as const).map(([command,label])=><button type="button" key={command} disabled={paused} onClick={()=>reconCommandRef.current(command)}>{label}</button>)}
      </div>}
      <p className={styles.motion}>Médicomps : {hud.medicomps}{hud.healing>0?" · soin "+hud.healing.toFixed(1)+" s":""}</p>
      {hud.notice&&<p className={styles.motion} role="status">{hud.notice}</p>}
      <label>Camouflage{hud.actor.cloaked ? " actif" : ""}<meter min={0} max={cloak.capacity} value={hud.actor.cloakEnergy} /></label>
      <p className={styles.motion}>{hud.actor.climbing ? "Escalade" : hud.actor.swimming ? "Nage (camouflage impossible)" : hud.actor.wading ? "Dans l’eau (camouflage impossible)" : hud.actor.running ? "Course" : "Marche"} · hauteur {hud.actor.y.toFixed(1)} m{hud.actor.perched && !hud.actor.climbing ? " · perché : hors d’atteinte, les passants lèvent rarement les yeux" : ""}</p>
      {f ? <p className={styles.motion} data-isles-carried={f.carried.length}>Trophées portés : {f.carried.length ? f.carried.join(", ") : "aucun"}{f.lair ? "" : " · repaire à découvrir derrière les chutes"}</p> : null}
      {w ? <p className={styles.motion} data-isles-weather={w.weatherId}>{String(Math.floor(w.hour)).padStart(2, "0")} h {String(Math.floor(w.hour % 1 * 60)).padStart(2, "0")} · {w.night ? "nuit" : "jour"} · {w.weather}{w.saison ? " · " + w.saison : ""}{w.sol ? " · " + w.sol : ""}{w.tide ? " · " + w.tide : ""} · altitude {Math.round(w.altitude)} m</p> : null}
      {w?.cordon ? <details className={`${styles.motion} ${styles.cordonFold}`} data-isles-cordon={w.cordon.stage} data-closed={w.cordon.closedHere ? "1" : "0"}><summary>Cordon d’ARGOS · étape {w.cordon.stage}/{w.cordon.last}{w.cordon.closedHere ? " · île fermée" : ""}</summary>
        {w.cordon.closedHere ? "L’armée répond (alerte 4) · " : ""}{w.cordon.next}</details> : null}
      {w?.heat !== null && w?.heat !== undefined ? <p className={styles.motion} data-isles-heat>Chaleur {Math.round(w.heat * 100)} %</p> : null}
      {w?.room && <div className={styles.motion} data-isles-room><IslesHudGlyph icon="room-channel"/> {w.room} · <kbd>1</kbd>–<kbd>8</kbd> phrases
        {w.hunters.length > 0 && <p><IslesHudGlyph icon="room-group"/> {w.hunters.join(" · ")}</p>}
        {w.roomModes && <IslesRoomModesPanelV1 view={w.roomModes} onCommand={command => roomModeRef.current(command)}/>}
        {room && <button type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(room.code); setInviteNotice("Code copié."); }
          catch { setInviteNotice("Code à partager · " + room.code); }
        }}><IslesHudGlyph icon="room-invite"/> Copier le code</button>}
        <span role="status">{inviteNotice}</span>
      </div>}
      {w?.chat.length ? <ul className={styles.motion} data-isles-chat>{w.chat.map((line, i) => <li key={i}><b>{line.name}</b> : {line.text}</li>)}</ul> : null}
      {w ? <p className={styles.motion} data-isles-hunt>Vie {Math.round(w.health * 100)} % · honneur {w.honor} · réputation {w.reputation} · {w.people} personnes · {w.animals} animaux · {w.vehicles} véhicules{w.log.length ? " · " + w.log[w.log.length - 1] : ""}</p> : null}
      {w?.track ? <p className={styles.motion} data-isles-track>Piste : {w.track}</p> : null}
      {w?.couloir ? <p className={styles.motion} data-isles-couloir>{w.couloir}</p> : null}
      {w?.vieLines?.map((line, i) => <p key={i} className={styles.motion} data-isles-vie>{line}</p>)}
      {w && (w.carried || w.kept || w.taking !== null || w.trophyHere) ? <p className={styles.motion} data-isles-trophies={w.carried}>Trophées portés : {w.carried} · gardés : {w.kept}
        {w.taking !== null ? " · prise " + Math.round(w.taking * 100) + " %" : w.trophyHere ? " · maintenir T : prendre le trophée" : ""}</p> : null}
      {w?.stop ? <p className={styles.motion} data-isles-stop>Arrêt {w.stop.label} à {Math.round(w.stop.distance)} m{w.stop.next.length ? " · " + w.stop.next.join(" · ") : ""}</p> : null}
      {w ? <p className={styles.motion}>Zones calculées en mémoire : {w.cached} · <kbd>M</kbd> carte et voyage</p> : null}
      {process.env.NODE_ENV==="development"&&kind !== "reverse" ? <details className={styles.tech}><summary>Diagnostic de rendu</summary><p data-isles-stats>{hud.stats.zones} zones chargées · {hud.stats.terrainTriangles} triangles · {hud.stats.instances} objets instanciés · {hud.stats.modelsReady} modèles · {hud.stats.drawCalls} appels · {hud.fps} i/s</p></details> : null}
    </aside> : null}</details>
    {w?.bible ? <div className={styles.clanDrawer} data-isles-hud-drawer-panel="clan"><IslesBiblePanel bible={w.bible} paused={paused} onCommand={command => bibleCommandRef.current(command)} /></div> : null}
    {w?.suite ? <IslesBibleSuiteStrip hud={w.suite.hud} /> : null}
    {w?.armurerie ? <button type="button" className={styles.armurerieToggle} data-isles-armurerie-toggle aria-expanded={armurerieOpen} onClick={() => setArmurerieOpen(open => !open)}>Armurerie</button> : null}
    {w?.armurerie && armurerieOpen ? <IslesArmureriePanelV1 value={w.armurerie} paused={paused} onCommand={command => armurerieCommandRef.current(command)}
      onClose={() => { setArmurerieOpen(false); canvasRef.current?.focus({preventScroll: true}); }} /> : null}
    {w?.suite ? <button type="button" className={styles.suiteToggle} data-isles-suite-toggle aria-expanded={suitePanelOpen} onClick={() => setSuitePanelOpen(open => !open)}>Bible</button> : null}
    {w?.suite?.panel && suitePanelOpen ? <IslesBibleSuitePanel view={w.suite.panel} quality={w.suite.quality} paused={paused} onCommand={command => suiteCommandRef.current(command)}
      onClose={() => { setSuitePanelOpen(false); canvasRef.current?.focus({preventScroll: true}); }} /> : null}
    {presentation !== "isometric" && hud?.notice && <p className={styles.fpsNotice} role="status">{hud.notice}</p>}
    {hud?.infestation ? <IslesInfestationPanelV1 hud={hud.infestation} captions={hud.infestation.captions} cameraYaw={hud.infestation.yaw} rite={hud.infestation.rite ?? null}
      onQuit={()=>leaveIslesV3("quit")} onRestart={()=>leaveIslesV3("restart")} onRoom={command=>infestationRoomRef.current(command)}/> : null}
    {(r || f || w?.hunt) && <details className={`${presentation === "isometric" ? styles.nativeDetails : styles.fpsObjectiveDetails} ${styles.drawer}`} data-isles-hud-drawer-panel="contrats"
      open={hudLayout === "full" ? presentation === "isometric" : hudDrawer === "contrats"}
      onToggle={event => { if (hudLayout !== "biomask") return; const open = event.currentTarget.open; setHudDrawer(current => open ? "contrats" : current === "contrats" ? null : current); }}><summary>Objectifs et rencontres</summary>{r ? <aside className={styles.team} aria-label="Équipe humaine">
      <h3><IslesHudGlyph icon="hunt-human"/> Équipe ({r.humans.filter(h => h.status === "active" || h.status === "downed").length} en vie)</h3>
      <ul>{r.humans.map(h => <li key={h.id} data-status={h.status}>
        <IslesHudGlyph icon={`role-${h.role}`}/> <b>{h.name}</b> {rules.roles[h.role].name} · {STATUS_LABELS[h.status]}{h.surrendered ? " · rendu" : ""}{h.carrying ? " · porte " + h.carrying : ""}
      </li>)}</ul>
      <h3>Sortie</h3>
      <ul>{r.pieces.map(p => <li key={p.id} data-found={p.found}>{(ISLES_HUD_ICONS.piece as readonly string[]).includes(p.id) && <IslesHudGlyph icon={`piece-${p.id}` as "piece-radio"}/>} {p.name} : {p.carried ? "portée" : p.found ? "au sol" : "introuvable"}</li>)}</ul>
      <p data-isles-extraction={r.extraction}><IslesHudGlyph icon={`exit-${r.extraction}`}/> {r.extractionText}</p>
    </aside> : null}
    {f ? <aside className={styles.team} aria-label="Contrats et objectifs">
      {f.atRack && <IslesVerdantRack weapon={f.readyWeapon} meleeLabel={hunter.loadout.weaponIds.filter(id=>hunterMeleeWeaponFor(id,Infinity)===id).map(id=>WEAPON_BY_ID[id].name)[0]??null} plasmaAvailable={hunter.loadout.weaponIds.includes("plasma-caster")} onPrepare={weapon => { prepareAtRack.current(weapon); canvasRef.current?.focus({preventScroll: true}); }} />}
      {f.mission ? <><h3>Mission · L’appât</h3><p data-isles-mission>{f.mission}</p></> : null}
      {f.trial ? <><h3>Épreuve</h3><p>{f.trial}</p></> : null}
      <h3>Contrats de l’autel</h3>
      <ul>{f.contracts.map(c => <li key={c.text} data-found={c.done}><IslesHudGlyph icon={c.done ? "altar-done" : c.accepted ? "altar-accepted" : "altar-offered"}/> {c.done ? "✓ " : c.accepted ? "" : "(à lire) "}{c.text} · {c.reward}</li>)}</ul>
      <p><IslesHudGlyph icon="altar-fragment"/> Fragments de l’autel : {f.fragments}/{freeRules.fragments.length} · <kbd>M</kbd> carte</p>
    </aside> : null}
    {w?.hunt ? <aside className={styles.team} aria-label="Chasse libre : contrats et primes" data-isles-hunt-board={w.hunt.read ? "read" : "unread"}>
      <h3>Contrats du jour{w.hunt.read ? " · " + w.hunt.boardName : ""}</h3>
      {w.hunt.read ? <ul>{w.hunt.contracts.map(c => <li key={c.text} data-found={c.done} data-isles-contract={c.done ? "done" : "open"}>{c.done ? "✓ " : ""}{c.text}{c.count > 1 ? " " + c.progress + "/" + c.count : ""} · {c.reward}</li>)}</ul>
        : <p>À lire à l’autel de Verdant ou au repaire d’une île.</p>}
      <h3>Prime</h3>
      {w.hunt.bounty ? <p data-isles-bounty={w.hunt.bounty.id}>{w.hunt.bounty.name} · {w.hunt.bounty.zoneLabel}{w.hunt.bountyMeters !== null ? " · " + (w.hunt.bountyMeters >= 1000 ? (w.hunt.bountyMeters / 1000).toFixed(1) + " km" : w.hunt.bountyMeters + " m") : ""} · {w.hunt.bounty.reward}</p>
        : <p data-isles-bounty="">Aucune prime à prendre sur cette île.</p>}
      <p data-isles-bounties={w.hunt.bountiesTaken}>Primes prises : {w.hunt.bountiesTaken}/{w.hunt.bountiesTotal}</p>
    </aside> : null}
    </details>}
    <footer ref={fpsFooterRef} className={styles.footer} data-isles-fps-footer>
      <div className={styles.contextStack} data-isles-hud-context-stack aria-live="polite">
      {hud&&hud.shieldSeconds>0&&<p className={styles.contextCard} data-isles-shield>Garde frontale · {hud&&hud.shieldSeconds.toFixed(1)} s</p>}
      {hud&&hud.stabilizerSeconds>0&&<p className={styles.contextCard} data-isles-stabilizer>Visée stabilisée · {hud&&hud.stabilizerSeconds.toFixed(1)} s</p>}
      {hud&&hud.plasmaLockProgress!==null&&<p className={styles.contextCard} data-isles-plasma-lock>{hud.plasmaLockProgress===1?"Cible verrouillée":"Acquisition · "+Math.round(hud.plasmaLockProgress*100)+" %"}</p>}
      {hud?.leap==="aim"&&<p className={styles.contextCard} data-isles-leap>Bond {Math.round(hud.leapCharge*100)} % · {hud.leapValid?"réception libre":"trajectoire bloquée"}</p>}
      {hud?.dive ? <p className={styles.contextCard} data-isles-dive>Plongée · {hud.dive.depth.toFixed(1)} m sous la surface · fond à {hud.dive.bed.toFixed(1)} m ({hud.dive.zone}, {hud.dive.floor}) · lumière {Math.round(hud.dive.light * 100)} % · visibilité {Math.round(hud.dive.visibilityMeters)} m{hud.dive.bed > ISLES_VIE_DRAWN_DEPTH_V1 ? " · fond hors d’atteinte en apnée (" + ISLES_VIE_DRAWN_DEPTH_V1 + " m)" : ""}{hud.dive.wreck ? " · " + hud.dive.wreck : ""}</p> : null}
      {w?.souterrain ? <p className={styles.contextCard} data-isles-souterrain data-tone={/fuite/.test(w.souterrain) ? "alert" : undefined}>Sous terre · {w.souterrain}</p> : null}
      {w?.events.length ? <p className={styles.contextCard} data-isles-events>En cours : {w.events.join(" · ")}</p> : null}
      {w?.mission ? <p className={styles.contextCard} data-isles-mission>Mission {w.mission}</p> : null}
      {w?.boss ? <p className={styles.contextCard} data-isles-boss>{w.boss}</p> : null}
      {w?.cordon?.sabotage ? <p className={styles.contextCard} data-isles-sabotage>{w.cordon.sabotage.prompt} <meter min={0} max={1} value={w.cordon.sabotage.progress} /></p> : null}
      {w?.grille ? <p className={styles.contextCard} data-isles-grille data-tone={w.grille.includes("alarme") ? "alert" : undefined}>{w.grille}</p> : null}
      {w?.riding ? <p className={styles.contextCard} data-isles-riding>À bord : {w.riding} · <kbd>G</kbd> descendre</p>
        : w?.doorway ? <p className={styles.contextCard} data-isles-doorway><kbd>G</kbd> {w.doorway}</p>
        : w?.boardable ? <p className={styles.contextCard} data-isles-boardable><kbd>G</kbd> monter sur : {w.boardable}</p>
        : w?.fragment ? <p className={styles.contextCard} data-isles-altar-pickup><kbd>G</kbd> Relever le fragment gravé</p> : null}
      {w?.hunt?.canRead ? <p className={styles.contextCard} data-isles-hunt-read><kbd>G</kbd> lire les contrats gravés ici</p> : null}
      {hudCards.includes("cordon")&&w?.cordon ? <p className={styles.contextCard} data-isles-hud-context="cordon" data-tone="alert">Cordon d’ARGOS · étape {w.cordon.stage}/{w.cordon.last} · île fermée</p> : null}
      {hudCards.includes("heat")&&w?.heat!=null ? <p className={styles.contextCard} data-isles-hud-context="heat" data-tone="alert">Traque · chaleur {Math.round(w.heat * 100)} %</p> : null}
      {hudCards.includes("bounty")&&w?.hunt?.bounty&&w.hunt.bountyMeters!==null ? <p className={styles.contextCard} data-isles-hud-context="bounty">Prime à portée · {w.hunt.bounty.name} · {w.hunt.bountyMeters >= 1000 ? (w.hunt.bountyMeters / 1000).toFixed(1) + " km" : w.hunt.bountyMeters + " m"}</p> : null}
      {hudCards.includes("stop")&&w?.stop ? <p className={styles.contextCard} data-isles-hud-context="stop">Arrêt {w.stop.label} · {Math.round(w.stop.distance)} m{w.stop.next.length ? " · " + w.stop.next[0] : ""}</p> : null}
      </div>
      {r ? <div className={styles.prompts} role="status">
        {r.trophy !== null ? <p>Prélèvement du trophée… <meter min={0} max={1} value={r.trophy} /></p> : r.canTrophy ? <p>Maintenir <kbd>T</kbd> : prendre le trophée</p> : null}
        {r.selfDestruct === "offered" ? <p className={styles.alert}><kbd>Entrée</kbd> : déclencher l’autodestruction</p> : null}
        {r.selfDestruct === "counting" ? <p className={styles.alert}>Autodestruction dans {Math.ceil(r.selfDestructTimer)} s</p> : null}
        {r.duel === "offered" ? <p className={styles.alert}><kbd>Y</kbd> : accepter le duel (masque et armes à distance retirés)</p> : null}
        {r.jammed ? <p className={styles.alert}>Biomask brouillé</p> : null}
        {r.hazards.map(g => <p key={g.label} data-isles-reverse-hazard={g.label} className={g.alert ? styles.alert : undefined}>{g.label} <meter min={0} max={1} value={g.value} /></p>)}
        <ul className={styles.log}>{r.log.map((line, i) => <li key={i}>{line}</li>)}</ul>
      </div> : null}
      {f ? <div className={styles.prompts} role="status">
        {f.dead ? <p className={styles.alert}>Le chasseur est tombé. Retour au {f.lair ? "repaire" : "pied de l’autel"}…</p> : null}
        {f.trophyProgress !== null ? <p>Prélèvement du trophée… <meter min={0} max={1} value={f.trophyProgress} /></p> : f.prompt ? <p data-isles-prompt>{f.prompt.startsWith("Maintenir") ? f.prompt : <><kbd>G</kbd> : {f.prompt}</>}</p> : null}
        {f.saved ? <p className={styles.alert}>{f.saved}</p> : null}
        <ul className={styles.log}>{f.log.map((line, i) => <li key={i}>{line}</li>)}</ul>
      </div> : null}
      <div className={styles.fieldControls} aria-label="Commandes de chasse">
        {hud?.biomaskUnavailable&&<p role="status" data-isles-biomask-unavailable>{hud.biomaskUnavailable}</p>}
        {hud?.biomask&&<details className={styles.biomaskPanel} data-isles-biomask-panel><summary>Biomask · {Math.ceil(hud.biomask.condition)}/100 · {hud.biomaskElsewhere?"sur un autre terrain":hud.biomask.location==="ground"?"au sol":hud.maskWorn?"connecté":hud.biomask.location==="worn"?"déconnecté":"rangé"}</summary>
          <p role="status">{maskPresentation?.label??biomaskConditionLabelV1(hud.biomask)} · {biomaskVisionLabelV1(hud.vision,hud.maskWorn)}</p>
          {maskPresentation&&<progress aria-label={maskPresentation.label} max={maskPresentation.duration} value={maskPresentation.elapsed}/>}
          <button type="button" disabled={paused||!!hud.biomask.operation||hud.biomaskElsewhere||hud.biomask.condition===0&&hud.biomask.location==="stowed"}
            onClick={()=>biomaskCommandRef.current({type:"toggle"})}>{hud.biomask.location==="ground"?"Récupérer le masque":hud.biomask.location==="worn"?"Retirer et ranger":"Remettre le masque"}</button>
          <button type="button" disabled={paused||!!hud.biomask.operation||hud.biomask.location==="ground"}
            onClick={()=>biomaskCommandRef.current({type:"drop"})}>Déposer le masque</button>
          {hud.biomask.condition===0&&<p>Capteurs hors service. Récupérer les pièces conserve leur état.</p>}
          {hud.parures?.length?<p data-isles-parures={hud.parures.length}>Parures du rite : {hud.parures.join(" · ")}</p>:null}
          {hud.carnet&&<IslesInfestationCarnetPanelV1 carnet={hud.carnet}/>}
        </details>}
        {presentation!=="isometric"&&<label className={styles.heldObject}><span>Objet tenu :</span> <select aria-label="Objet tenu en FPS" value={String(fpsHeldObject)} disabled={paused}
          onChange={event=>{fpsHeldObjectRef.current(event.target.value==="weapon"?"weapon":event.target.value==="0"?0:1);canvasRef.current?.focus({preventScroll:true});}}>
          <option value="weapon">{(hud?.ammo!=null?hud.ammo+" × ":"")+(hud?.weapon??"Arme équipée")}</option>
          {hunter.loadout.gearIds.map((id,index)=><option key={index} value={index}>{hud?.gear[index]?.charges??0} × {GEAR_BY_ID[id].name}</option>)}
        </select></label>}
        <button type="button" className={styles.abilityToggle} data-isles-hud-abilities-toggle aria-expanded={abilitiesOpen} disabled={paused}
          onClick={()=>setAbilitiesOpen(open=>!open)}>Aptitudes</button>
        <div className={styles.abilityBar} data-isles-hud-ability-bar aria-label="Aptitudes">
        {[["Saut","Space"],["Bond","KeyB"],["Frappe","KeyE"],["Arme","KeyF"],["Viser","KeyK"],["Changer","KeyU"],["Camouflage","KeyC"],["Vision","KeyX"],["Masque","KeyO"],["Scan","KeyN"],["Soin","KeyH"],["Parade","KeyP"],["Esquive","AltLeft"],["Interagir","KeyG"],["Trophée","KeyT"],["Terrain","KeyI"],["Escouade","KeyQ"]].map(([label,code])=><button type="button" key={code} disabled={paused||presentation==="fps-fixed"&&["Space","KeyB"].includes(code)}
          data-isles-action={code} title={code==="KeyE"?hud?.meleeWeapon.label:undefined} onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);commandRef.current(code,true);}}
          onPointerUp={event=>{commandRef.current(code,false);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
          onPointerCancel={()=>commandRef.current(code,false)} onLostPointerCapture={()=>commandRef.current(code,false)}
          onKeyDown={event=>{if((event.key==="Enter"||event.key===" ")&&!event.repeat){event.preventDefault();commandRef.current(code,true);}}}
          onKeyUp={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();commandRef.current(code,false);}}}
          onBlur={()=>{if(presentation!=="isometric")commandRef.current(code,false,false);}}>{label}<kbd aria-hidden="true" className={styles.abilityKey}>{ISLES_ABILITY_KEY_LABELS_V2[code]??""}</kbd></button>)}
        {hud?.gear.map((gear,index)=><button type="button" key={index} disabled={paused||gear.charges<=0} onClick={()=>{commandRef.current(index===0?"Digit9":"Digit0",true);commandRef.current(index===0?"Digit9":"Digit0",false);}}>{gear.label} · {gear.charges}</button>)}
        <details><summary>Voix et optiques</summary>{[["Flash","KeyL"],["Cliquetis","Semicolon"],["Growl","Quote"],["Rugissement","Backslash"]].map(([label,code])=><button type="button" key={code} disabled={paused||label==="Flash"&&!hud?.maskWorn} onClick={()=>{commandRef.current(code,true);commandRef.current(code,false);}}>{label}</button>)}</details>
        </div>
      </div>
      <div className={styles.touchMove} aria-label="Déplacement tactile">{[["↑","KeyW"],["←","KeyA"],["↓","KeyS"],["→","KeyD"],["Course","ShiftLeft"]].map(([label,code])=><button type="button" key={code} disabled={paused||presentation==="fps-fixed"} aria-label={"Déplacement "+label}
        onPointerDown={event=>{event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);commandRef.current(code,true);}}
        onPointerUp={event=>{commandRef.current(code,false);if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}}
        onPointerCancel={()=>commandRef.current(code,false)} onLostPointerCapture={()=>commandRef.current(code,false)}
        onBlur={()=>{if(presentation!=="isometric")commandRef.current(code,false,false);}}>{label}</button>)}</div>
      <p className={styles.hudKeys} data-isles-hud-help>Interface du biomask · {ISLES_HUD_DRAWERS_V2.map(item => <span key={item.id}><kbd>{item.code}</kbd> {item.label} </span>)}· maintenir <kbd>²</kbd> aptitudes · <kbd>Échap</kbd> ferme le tiroir · manette <kbd>{ISLES_HUD_PAD_V2.labels.modifier} + {ISLES_HUD_PAD_V2.labels.next}</kbd> tiroir suivant, <kbd>{ISLES_HUD_PAD_V2.labels.modifier} + {ISLES_HUD_PAD_V2.labels.close}</kbd> ou <kbd>{ISLES_HUD_PAD_V2.labels.pause}</kbd> le ferme</p>
      {presentation === "isometric" ? <p className={styles.keys}><kbd>ZQSD</kbd>/<kbd>WASD</kbd> se déplacer · <kbd>Maj</kbd> courir · <kbd>Espace</kbd> sauter (maintenu dans l’eau : plonger) · pousser contre une paroi : grimper · <kbd>C</kbd> camouflage · <kbd>X</kbd> visions · <kbd>O</kbd> masque · <kbd>N</kbd> scan · maintenir <kbd>B</kbd> bond · <kbd>R</kbd> tourner · <kbd>V</kbd>/molette zoom{kind !== "view" ? <> · <kbd>E</kbd> frapper · <kbd>F</kbd> arme · <kbd>K</kbd> viser · <kbd>U</kbd> changer · <kbd>H</kbd> soin · <kbd>9</kbd>/<kbd>0</kbd> équipements · <kbd>P</kbd> parade · <kbd>Alt</kbd> esquive · <kbd>T</kbd> trophée · <kbd>I</kbd> terrain · <kbd>Q</kbd> escouade et techniques</> : null}{kind === "free" ? <> · <kbd>G</kbd> interagir · <kbd>M</kbd> carte</> : null}{kind === "world" ? <> · <kbd>M</kbd> carte et voyage</> : null}</p> : <p className={styles.keys}>{presentation === "fps-fixed" ? "Poste fixe : flèches ou glissement pour viser ; une esquive quitte le poste." : "WASD : déplacement ; souris verrouillée, glissement ou flèches : regard."} · E : frappe · F : arme · U : changer · X : vision · O : masque · V : optique · Échap : pause</p>}
    </footer>
    {hud&&!photo&&<nav className={styles.rail} data-isles-hud-rail aria-label="Tiroirs du biomask">
      {ISLES_HUD_DRAWERS_V2.filter(item => item.id !== "clan" || !!w?.bible).filter(item => item.id !== "contrats" || !!(r || f || w?.hunt)).map(item =>
        <button type="button" key={item.id} data-isles-hud-drawer-toggle={item.id} aria-expanded={hudDrawer === item.id} disabled={paused}
          aria-label={item.label + " (" + item.code + ")"} onClick={() => { setHudDrawer(open => toggleIslesHudDrawerV2(open, item.id)); }}><i className={styles.railIcon} data-drawer={item.id} aria-hidden="true"/><span>{item.short}</span><kbd aria-hidden="true">{item.code}</kbd></button>)}
    </nav>}
    <div className={styles.mapOverlay} hidden={!mapOpen} role="dialog" aria-label={kind === "world" ? "Carte de l’archipel" : "Carte de Verdant"} data-isles-map={mapOpen ? "open" : "closed"}>
      {kind === "world" ? <p className={styles.mapHint}><IslesHudGlyph icon="den-travel"/> Cliquez sur la carte pour poser le vaisseau au lieu le plus proche.</p> : null}
      <div className={styles.mapFrame} data-isles-map-frame onClick={kind === "world" ? event => {
        const box = event.currentTarget.getBoundingClientRect();
        travelRef.current((event.clientX - box.left) / box.width * mapExtent.x, (event.clientY - box.top) / box.height * mapExtent.z);
      } : undefined}>
        <canvas ref={mapRef} className={styles.mapCanvas} />
        {mapMarks.map(mark => mark.radius && <span key={mark.tone} className={styles.searchArea}
          aria-hidden="true" style={{left: `${mark.x / mapExtent.x * 100}%`, top: `${mark.z / mapExtent.z * 100}%`,
            width: `${2 * mark.radius / mapExtent.x * 100}%`, height: `${2 * mark.radius / mapExtent.z * 100}%`}}/>)}
        {mapMarks.map((mark, i) => <span key={i} className={styles.mapMark} data-tone={mark.tone}
          style={{left: (mark.x / mapExtent.x * 100) + "%", top: (mark.z / mapExtent.z * 100) + "%"}}>{isGlyphMapTone(mark.tone) && <IslesHudGlyph icon={`map-${mark.tone}`}/>} {mark.label}</span>)}
      </div>
      {w?.grilleCarte ? <IslesLevelDesignPlayMapV1 plan={w.grilleCarte} terrain={mapRef} extent={mapExtent} open={mapOpen}/> : null}
      <button type="button" onClick={() => setMapOpen(false)}>Fermer la carte <kbd>M</kbd></button>
    </div>
    {r?.outcome ? <div className={styles.outcome} role="dialog" aria-modal="true" aria-labelledby="isles-outcome-title" data-isles-outcome={r.outcome.kind}>
      <h2 id="isles-outcome-title"><IslesHudGlyph icon={r.outcome.winner === "humans" ? "hunt-humanWin" : "hunt-hunterWin"}/> {r.outcome.winner === "humans" ? "Victoire des humains" : "Victoire du Yautja"}</h2>
      <p>{OUTCOME_LABELS[r.outcome.kind]}</p>
      <p>Honneur {r.outcome.honor} · humains partis {r.outcome.escaped} · en vie {r.outcome.alive} · score humain {r.outcome.humanScore}</p>
      <div><button type="button" onClick={() => leaveIslesV3("restart")}>Rejouer</button><button type="button" onClick={()=>leaveIslesV3("quit")}>Retour aux Îles</button></div>
    </div> : null}
  </div>;
}

/** What the archipelago play loop reads from its component: props, derived rules, refs and state setters. */
interface IslesPlayEffectEnvV1 {
  kind: Exclude<PlayKind, "infestation">;
  seed: number;
  room: IslesRoomV1 | undefined;
  readProfileStorage: () => IslesStorageV1 | null;
  audioSettings: IslesAudioMixV1 | undefined;
  hunter: IslesHunterLoadoutV268;
  roomSocket: ((url: string) => IslesSocketV1) | undefined;
  localRoom: {url: string; name: string} | undefined;
  infestationChoice: IslesInfestationPlayV1 | null;
  roomCode: string | undefined;
  roomName: string;
  armor: ReturnType<typeof effectiveArmorStats>;
  movement: IslesMovementTuningV1;
  cloak: IslesCloakTuningV1;
  reverseDef: ReturnType<typeof reverseMapDefV1>;
  training?: string;
  rules: ReturnType<typeof reverseMapRulesV1>;
  freeRules: FreeHuntRulesV1;
  pauseRef: RefObject<(value: boolean) => void>;
  presentationRef: RefObject<(mode: IslesPresentationV1) => void>;
  lockPointerRef: RefObject<() => void>;
  fpsHeldObjectRef: RefObject<(slot: "weapon" | 0 | 1) => void>;
  fpsOverlayRef: RefObject<HTMLCanvasElement | null>;
  commandRef: RefObject<(code: string, down: boolean, focusOnRelease?: boolean) => void>;
  fieldCommandRef: RefObject<(command: IslesFieldcraftCommandV268) => void>;
  supportCommandRef: RefObject<(command: IslesSupportCommandV268) => void>;
  bibleCommandRef: RefObject<(command: IslesBibleCommandV1) => void>;
  biomaskCommandRef: RefObject<(command: BiomaskCommandV1) => void>;
  biomaskSessionRef: RefObject<unknown>;
  infestationRoomRef: RefObject<(command: IslesInfestationRoomCommandV1) => void>;
  roomModeRef: RefObject<(command: IslesRoomModeCommandV1) => void>;
  reconCommandRef: RefObject<(command: "recall" | "hold" | "follow" | "recover" | "scout" | "patrol") => void>;
  saveBeforeExitRef: RefObject<() => boolean>;
  discardExitSaveRef: RefObject<boolean>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  labelsRef: RefObject<HTMLDivElement | null>;
  mapRef: RefObject<HTMLCanvasElement | null>;
  localMapRef: RefObject<HTMLCanvasElement | null>;
  captureRequested: RefObject<boolean>;
  prepareAtRack: RefObject<(weapon: IslesReadyWeapon) => void>;
  travelRef: RefObject<(x: number, z: number) => void>;
  suitePanelOpenRef: RefObject<boolean>;
  suiteCommandRef: RefObject<(command: IslesBibleSuiteCommandV1) => void>;
  gameOverCommandRef: RefObject<(choice: IslesGameOverChoiceV1) => void>;
  armurerieCommandRef: RefObject<(command: IslesArmurerieCommandV1) => void>;
  setPaused: Dispatch<SetStateAction<boolean>>;
  setPresentation: Dispatch<SetStateAction<IslesPresentationV1>>;
  setFpsHeldObject: Dispatch<SetStateAction<"weapon" | 0 | 1>>;
  setFieldOpen: Dispatch<SetStateAction<boolean>>;
  setSupportOpen: Dispatch<SetStateAction<boolean>>;
  setHud: Dispatch<SetStateAction<HudV1 | null>>;
  setFailure: Dispatch<SetStateAction<string>>;
  setMapOpen: Dispatch<SetStateAction<boolean>>;
  setPhotoNotice: Dispatch<SetStateAction<string>>;
  setMapMarks: Dispatch<SetStateAction<IslesMapMark[]>>;
  setMapExtent: Dispatch<SetStateAction<{x: number; z: number}>>;
  setSuitePanelOpen: Dispatch<SetStateAction<boolean>>;
  /** ISLES-FINITIONS-IA-HUD: the open drawer of the Bio-mask HUD, read and set by the pad. */
  hudDrawerRef: RefObject<IslesHudDrawerV2 | null>;
  setHudDrawer: Dispatch<SetStateAction<IslesHudDrawerV2 | null>>;
}

/** The play loop of IslesPlayV1 (scene, input, simulation, network, save), set up when the mode opens; returns its teardown. */
function runIslesPlayEffectV1(env: IslesPlayEffectEnvV1) {
  const {kind, seed, training, room, readProfileStorage, audioSettings, hunter, roomSocket, localRoom, infestationChoice, roomCode, roomName, armor, movement, cloak, reverseDef, rules, freeRules, pauseRef, presentationRef, lockPointerRef, fpsHeldObjectRef, fpsOverlayRef, commandRef, fieldCommandRef, supportCommandRef, bibleCommandRef, biomaskCommandRef, biomaskSessionRef, infestationRoomRef, roomModeRef, reconCommandRef, saveBeforeExitRef, discardExitSaveRef, canvasRef, labelsRef, mapRef, localMapRef, captureRequested, prepareAtRack, travelRef, suitePanelOpenRef, suiteCommandRef, gameOverCommandRef, armurerieCommandRef, setPaused, setPresentation, setFpsHeldObject, setFieldOpen, setSupportOpen, setHud, setFailure, setMapOpen, setPhotoNotice, setMapMarks, setMapExtent, setSuitePanelOpen, hudDrawerRef, setHudDrawer} = env;
    const canvas = canvasRef.current, labelLayer = labelsRef.current;
    if (!canvas || !labelLayer) return;
    let world: FreeHuntWorldV1 | null = null;
    if (kind === "free") world = generateIslesWorldV1(verdantWorldJson as unknown as IslesWorldSourceV1, tuningJson.tileMeters);
    // The Bible suite's world (prepared once): its interiors and infra places join the registry of places below.
    const suiteWorld: IslesBibleSuiteWorldV1 | null = kind === "world" ? prepareSuiteWorldV1(seed) : null;
    const basePlaces = islesUndergroundPlacesV1();
    const handPlaces = suiteWorld ? {...basePlaces, list: [...basePlaces.list, ...suiteWorld.underground.filter(place => place.size[0] <= basePlaces.slotTiles && place.size[1] <= basePlaces.slotTiles
      && !basePlaces.list.some(known => known.id === place.id))]} : basePlaces;
    // LD4 wired (ISLES-LOT-Q): a zone whose place holds buildings and has no hand-made inside gets a generated one; the
    // hand-made ones keep priority (their zones are left out). Its door is found on the real map once the world is built.
    const generatedInsides = kind === "world" ? islesInterieursGenresDuMondeV1(reperesJson.interieurs as unknown as IslesInterieursGenresRulesV1,
      builtInteriorsJson as unknown as IslesBuiltInteriorRulesV1, builtVolumesJson as unknown as IslesBuiltVolumeRulesV1, builtPlacesJson as unknown as IslesBuiltPlaceRulesV1,
      [...archipelagoJson.islands, archipelagoJson.chain].flatMap(island => (island.zones as unknown as Omit<IslesInterieurZoneV1, "island">[]).map(zone => ({...zone, island: island.id}))),
      new Set(handPlaces.list.flatMap(place => place.entrances.map(entrance => entrance.zone))), archipelagoJson.seed)
      .filter(place => place.size[0] <= basePlaces.slotTiles && place.size[1] <= basePlaces.slotTiles) : [];
    const places = generatedInsides.length ? {...handPlaces, list: [...handPlaces.list, ...generatedInsides]} : handPlaces;
    // Filled by the generator when it asks for its columns (below); typed by assertion so that the callback assignment is seen.
    let cableRoute = null as IslesStoryCableRouteV2 | null;
    const archipelago: IslesArchipelagoWorldV1 | null = kind === "world" ? createArchipelagoWorldV1(archipelagoJson as unknown as IslesArchipelagoSourceV1, ARCHIPELAGO_SEED_V1,
      // Vegetation belts and field systems of islesTerrainNatureV1.json (ISLES-VIE-B).
      {...livingJson, floraBelts: natureJson.flora, farmland: natureJson.farmland} as unknown as IslesLivingSourceV1,
      places, {...islesBibleGeneratorV1(bibleWorld, archipelagoJson.seed, archipelagoJson.tileMeters), columns: (bare, zoneAt) => {
        // K1 laid on the relief (islesStoryCableRouteV2): the legs of its pylons are columns of the world.
        cableRoute = islesStoryCableRouteV2(cableRules, zoneAt, bare, archipelagoJson.tileMeters);
        return cableRoute?.columns ?? [];
      }}) : null;
    archipelago?.columns();
    const map = archipelago?.map ?? world?.map ?? parseIslesMapV1((kind === "reverse" ? REVERSE_MAP_SOURCES[reverseDef.mapData] : testMapJson) as unknown as IslesMapSourceV1, tuningJson.tileMeters);
    queueMicrotask(() => setMapExtent({x: map.width * map.tileMeters, z: (archipelago?.surfaceDepth ?? map.depth) * map.tileMeters}));
    const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: IslesSceneV1;
    try { scene = createIslesSceneV1(canvas, map, archipelago ? {...cameraTuning, distance: cameraTuning.distance * 3} : cameraTuning, {
      models, decor: true, streamRadius: 3, undergroundStartTz: archipelago?.surfaceDepth, hunter,reducedMotion,
      propFacing: (livingJson as unknown as {props: {facing?: IslesPropFacingRulesV1}}).props.facing,
      loadHunterRenderer:kit=>import("./HuntCanvas").then(module=>module.createModularHunterCanvasRenderer(kit?{...kit,reducedMotion}:{...hunter,reducedMotion})),
    }); } catch {
      queueMicrotask(() => setFailure("WebGL indisponible : le mode The Isles demande WebGL2."));
      return;
    }
    /** Dry, walkable spot nearest to a world point (the archipelago's anchors may sit on a roof or a tree). */
    const landing = (x: number, z: number) => {
      const [tx, tz] = tileAtV1(map, x, z);
      const spot = nearestWalkableV1(map, tx, tz, 40);
      return spot ? tileCenterV1(map, spot[0], spot[1]) : {x, z};
    };
    const spawn = archipelago ? landing(markerV1(map, "spawn").x, markerV1(map, "spawn").z) : markerV1(map, "spawn" in map.markers ? "spawn" : "yautjaDrop");
    let actor = createIslesActorV1(map, spawn.x, spawn.z, cloak);
    const audio=new GameAudio();
    const audioMix:IslesAudioMixV1=audioSettings??hunter.settings??DEFAULT_AUDIO_MIX;
    audio.setMix({master:audioMix.masterVolume,music:audioMix.musicVolume,effects:audioMix.effectsVolume,muted:audioMix.muted});
    const vocals=audio.createYautjaVocalChannel();
    const remoteAudio=createIslesRemoteAudioV270({createChannel:()=>audio.createYautjaVocalChannel(),nowMs:()=>performance.now(),
      occlusion:(listener,source)=>sampleIslesVocalOcclusionV281(map,listener,source)});
    const modelIds=Object.fromEntries([...new Set([...hunter.loadout.weaponIds,"wristblades" as const])]
      .flatMap(weaponId=>{const model=selectedProducedArsenal(hunter.appearance,weaponId);return model?[[weaponId,model.id]]:[];}));
    const equipment=createIslesEquipmentV268(hunter.loadout,{upgrades:hunter.upgrades,difficultyId:hunter.settings.difficultyId,modelIds,modelSelections:modelIds,weaponStatusOwner:"scene"});
    const weaponStatuses=createIslesWeaponStatusesV284(),weaponFeedback=createIslesWeaponFeedbackV284();
    const weaponContacts:{targetId:string;weapon:string;modelId?:string;contact?:string;before:number;after:number;installed:boolean;at:number}[]=[];
    const shieldContacts:{attackerId?:string;before:number;after:number;at:number;energySpent:number}[]=[];
    const hudFeedV1=createIslesHudFeedV1();
    let bossStatusIncarnation=0;
    let lastWeaponShotAt=-100;
    // ISLES-LOT-AD: the calibration of Wolf's syringe (islesWolfToolsV1); a session thing, never saved.
    const wolfRules=wolfToolsJson as IslesWolfRulesV1;let wolf=createIslesWolfV1();
    let lastWeaponShotId:(typeof hunter.loadout.weaponIds)[number]|null=null;
    let plasmaLock:IslesPlasmaLockV284|null=null;
    let pendingRecon:"recall"|"hold"|"follow"|"recover"|"scout"|"patrol"|undefined;
    reconCommandRef.current=command=>{if(!pausedNow){pendingRecon=command;canvas.focus({preventScroll:true});}};
    const remoteMaskAudio=createIslesRemoteBiomaskAudioV4({createChannel:()=>audio.createSceneAudio(),nowMs:()=>performance.now()});
    const localGroundMaskAudio=createIslesLocalGroundMaskAudioV5({createChannel:()=>audio.createSceneAudio(),nowMs:()=>performance.now()});
    const effects=normalizeYautjaEffectsPreferences(hunter.appearance.effectsV267);
    const cloakProfile=effects.cloakProfile==="auto"?yautjaCloakStyleForMaskV267(hunter.appearance.biomaskId):effects.cloakProfile;
    /** ISLES-LOT-B (LD5): the traversal corridor under the hunter this frame (null outside one). */
    let couloirIci: IslesTraverseeHereV1 | null = null;
    // ISLES-LOT-AE: the level-design grid in play (perches, alarm points, quiet traversals, extraction).
    const grille = archipelago ? createIslesLevelDesignPlayHostV1(archipelago.sites, archipelago) : null; // ISLES-LOT-AS: the world gives an islet's plan its coast
    // Historical maskWorn is the electronics gate; physical rendering uses the lifecycle below.
    let maskWorn=false,selectedVision:VisionMode="normal",vision:VisionRenderMode="normal",maskFlashAt=-100;
    const maskOptics=createYautjaMaskOpticsV270();
    const closedVocalMask=()=>biomaskWornV1(biomask.item?.mask)&&hunterBodyPartPath(hunter.appearance.bodyMorphId,"head",hunter.appearance.headStyleId,hunter.appearance.biomaskId)!==hunterBodyPartPath(hunter.appearance.bodyMorphId,"head",hunter.appearance.headStyleId);
    const bindMask=()=>{maskOptics.bind({maskId:hunter.appearance.biomaskId,worn:maskWorn,now:seconds});maskFlashAt=maskOptics.firedAt??-100;vocals.setMaskClosed(closedVocalMask());};
    const flashMask=(cause:YautjaMaskFlashCauseV270)=>{bindMask();const accepted=maskOptics.flash({now:seconds,cause,automatic:effects.automaticEyeFlash});maskFlashAt=maskOptics.firedAt??-100;return accepted;};
    let faceCue:{cue:YautjaVocalCue;at:number;receipt:YautjaVocalReceipt|null}|null=null;
    let cloakChangedAt=-100,cloakFromAmount=0,cloakRupture:YautjaCloakRupture="manual";
    let leap=freshPredatorLeapState(),leapPreview=previewIslesLeapV268(actor,map,movement,0);
    let pausedNow=false,aiming=false,hunterDeadFor=0;
    const accessibility=normalizeHuntAccessibilityV112(hunter.settings.huntAccessibility);
    let holdToggles=stepHoldTogglesV112(undefined,{up:false,aim:false},true);
    let aimTarget:IslesArsenalTargetV268|undefined;
    let gripDirection:{x:number;z:number}|null=null;
    const pulls=new Map<string,{speed:number;remaining:number}>();
    const corpseTimes=new Map<string,number>();
    const reactions=createIslesHunterReactionsV268(),reactionHeights=new Map<string,number>();
    const speak=(cue:YautjaVocalCue)=>{
      const maskClosed=closedVocalMask();
      const receipt=vocals.cue(cue,{maskClosed});
      if(!receipt)return;
      faceCue={cue,at:seconds,receipt};
      const sent=publishIslesVocalOnsetV272(realtime??localNet,presentationFrame,{action:"start",cue,variant:receipt.variant??0,duration:receipt.duration,maskClosed});
      if(sent)networkVocal=receipt;
      else stopNetworkVocal();
    };
    travelRef.current = (x, z) => {
      if (!archipelago) return;
      // ISLES-LOT-L (GD5): a grounded ship does not fly; a flight wears it.
      if (!armurerieVol(armurerieLog)) { setMapOpen(false); return; }
      inside = null;
      const site = [...archipelago.sites].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      const to = landing(site.x, site.z);
      actor = createIslesActorV1(map, to.x, to.z, cloak);
      // A journey by the map lets go of the vehicle the hunter clung to (he does not ride it across the archipelago).
      if (living) living.riding = null;
      cling = null;
      // The story hears of the journey: an arrival scene does not follow the hunter to another island (islesStoryScenesV2 `release`).
      bibleEvents.push({type: "travel", zone: site.id});
      setMapOpen(false);
    };
    // Places below and inside (islesUndergroundV1): their entrances on the surface, and the place the hunter is in.
    let inside: {placeId: string; kind: IslesUndergroundKindV1; entrance: {x: number; z: number}} | null = null;
    const zoneCentre = (zoneId: string) => { const site = archipelago?.sites.find(item => item.id === zoneId); return site ? {x: site.x, z: site.z} : null; };
    // The door of each generated inside: the walkable tile against a building nearest to the centre of its zone.
    for (const place of generatedInsides) {
      const centre = zoneCentre(place.zone), entrance = place.entrances[0];
      if (!centre || !entrance) continue;
      const [ctx, ctz] = tileAtV1(map, centre.x, centre.z);
      const door = islesPorteInterieurGenereV1((tx, tz) => tz < (archipelago?.surfaceDepth ?? map.depth) && isWalkableV1(map, tx, tz),
        (tx, tz) => kindAtV1(map, tx, tz) === "building", ctx, ctz, 60);
      if (door) { const at = tileCenterV1(map, door[0], door[1]); entrance.offset = [at.x - centre.x, at.z - centre.z]; }
    }
    const entrances = archipelago?.underground ? islesUndergroundEntrancesV1(archipelago.underground, zoneCentre) : [];
    /** Where a mission step sees the hunter: inside a place, a step of a surface zone sees him at the entrance he came by
     * (the place lies far south, in its band: "leave the lodge" must not be done by going in). */
    const missionHunter = (step: {place?: string} | undefined) => inside && !step?.place
      ? {x: inside.entrance.x, y: actor.y, z: inside.entrance.z} : {x: actor.x, y: actor.y, z: actor.z};
    // The underground networks V2 (lot M, LD6; islesSouterrainsPlayV2): their ways in on the surface, G at one of them,
    // and below ground in a place of a network the advised sight, the water of the weather and the escape route.
    const souterrainRules = souterrainsV2Json as unknown as IslesSouterrainsRulesV2;
    const souterrainPlay = islesSouterrainPlayRulesV2(souterrainRules);
    const souterrainNetworks = archipelago?.underground ? islesSouterrainsV2NetworksV1() : [];
    const souterrainAccesses = islesSouterrainAccessesV2(souterrainNetworks, zoneCentre);
    const souterrainPlaces = new Set(archipelago?.underground?.places.map(place => place.id) ?? []);
    let souterrainFade: HTMLDivElement | null = null, souterrainFadeFrom = 0, souterrainFadeSeconds = 0;
    let souterrainMemo: {key: string; here: IslesSouterrainHereV2 | null} = {key: "", here: null};
    /** The state below ground (null outside a place of a network: the game is then as before). */
    const souterrainHere = (): IslesSouterrainHereV2 | null => {
      if (!inside || !souterrainNetworks.length) return null;
      const alert = living ? islesPeopleAlertV1(living.people) : null;
      // The search of an alert raised below ground is centred, for the network, on the way in the hunter took.
      const onSurface = alert && archipelago && alert.z < archipelago.surfaceDepth * map.tileMeters;
      const at = alert ? {level: alert.level, x: onSurface ? alert.x : inside.entrance.x, z: onSurface ? alert.z : inside.entrance.z, searchRadius: alert.searchRadius} : null;
      const weather = living?.weather?.type ?? null;
      const key = [inside.placeId, inside.entrance.x, inside.entrance.z, weather, maskWorn, at?.level, at?.x, at?.z, at?.searchRadius].join("|");
      if (key !== souterrainMemo.key) souterrainMemo = {key, here: islesSouterrainHereV2(souterrainRules, souterrainPlay, souterrainNetworks,
        {placeId: inside.placeId, entrance: inside.entrance, zoneAt: zoneCentre, weather, maskWorn, alert: at})};
      return souterrainMemo.here;
    };
    /** The passage of the way in V2 within reach of the hunter on the surface. */
    const souterrainPassage = () => {
      const near = islesSouterrainNearAccessV2(souterrainAccesses, actor.x, actor.z, souterrainPlay.reachMeters);
      const network = near ? souterrainNetworks.find(item => item.id === near.network) : undefined;
      if (!near || !network) return null;
      const flood = islesSouterrainFloodV2(souterrainRules, network, living?.weather?.type ?? null);
      const passage = islesSouterrainPassageV2(souterrainRules, souterrainPlay, network, near.id, {zoneAt: zoneCentre, flood, hasPlace: id => souterrainPlaces.has(id)});
      return passage ? {access: near, passage} : null;
    };
    /** A fade to black that clears in `secondsLong` (the walk through the galleries of a shortcut). */
    const souterrainFadeStart = (secondsLong: number) => {
      if (!souterrainFade && labelLayer.parentElement) {
        souterrainFade = document.createElement("div");
        souterrainFade.dataset.islesSouterrainFade = "";
        souterrainFade.setAttribute("aria-hidden", "true");
        Object.assign(souterrainFade.style, {position: "absolute", inset: "0", background: "#000", pointerEvents: "none", opacity: "0", zIndex: "5"});
        labelLayer.parentElement.appendChild(souterrainFade);
      }
      souterrainFadeFrom = performance.now(); souterrainFadeSeconds = secondsLong;
    };
    const souterrainFadeStep = () => {
      if (!souterrainFade) return;
      const left = souterrainFadeSeconds > 0 ? 1 - (performance.now() - souterrainFadeFrom) / 1000 / souterrainFadeSeconds : 0;
      souterrainFade.style.opacity = String(Math.max(0, Math.min(1, left)));
    };
    const souterrainNote = (text: string) => { if (living) { living.log.push(text); if (living.log.length > 4) living.log.shift(); } };
    let exitForPlace: {id: string; spawn: ReturnType<typeof islesUndergroundSpawnV1>} | undefined;
    const undergroundExit = () => {
      if (!inside || !archipelago?.underground) return null;
      if (exitForPlace?.id !== inside.placeId) {
        exitForPlace = {id: inside.placeId, spawn: islesUndergroundSpawnV1(archipelago.underground, inside.placeId, map.tileMeters)};
      }
      return exitForPlace.spawn;
    };
    /** The entrance within reach of the hunter on the surface, or the way out within reach inside. */
    const doorway = () => {
      if (!archipelago?.underground) return null;
      if (inside) {
        const spawn = undergroundExit();
        if (!spawn || Math.hypot(actor.x - spawn.x, actor.z - spawn.z) > ISLES_UNDERGROUND_REACH_V1.exit) return null;
        // From alert 2, a place of a network V2 lets the hunter out by the way of the escape route.
        const escape = souterrainHere()?.escape;
        return escape?.kind === "sortie" ? {out: true as const, label: "sortir par la fuite : " + escape.label, escape} : {out: true as const, label: "sortir"};
      }
      const near = entrances.find(item => Math.hypot(actor.x - item.x, actor.z - item.z) <= ISLES_UNDERGROUND_REACH_V1.entrance);
      if (near) return {out: false as const, label: "entrer : " + near.label, entrance: near};
      const way = souterrainPassage();
      return way ? {out: false as const, label: way.access.label + " · " + way.passage.label, souterrain: way} : null;
    };
    // The face of the buildings one walks into (islesBuiltInteriorsV1.json `facades`): a hospital's cross, a station's
    // clock, a works' chimney, drawn at their door, turned to the wall the door stands against (ISLES-VIE-B).
    const facadeRules = builtInteriorsJson as unknown as {sites: {id: string; type: string}[]; facades: Record<string, [number, number, number, number, number, number, string][]>; roofs?: Record<string, [number, number, number, number, number, number, string][]>};
    const facades = entrances.flatMap(item => {
      const type = facadeRules.sites.find(site => site.id === item.place.id)?.type, parts = type ? facadeRules.facades[type] : undefined;
      if (!parts || !archipelago) return [];
      const [tx, tz] = tileAtV1(map, item.x, item.z);
      // The wall of the building itself: of the built neighbours, the one that runs deepest (a door in an alley has two).
      const builtAt = (x: number, z: number) => ["building", "roof"].includes(archipelago.tileAt(x, z).kind);
      const depths = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dz]) => {
        let deep = 0; while (deep < 24 && builtAt(tx + dx * (deep + 1), tz + dz * (deep + 1))) deep++;
        return {wall: [dx, dz] as const, deep};
      }).filter(item => item.deep > 0).sort((a, b) => b.deep - a.deep);
      if (!depths.length) return [];
      const {wall, deep} = depths[0], inner = deep * map.tileMeters;
      const yaw = Math.atan2(wall[0], wall[1]), fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
      return parts.map(([ahead, right, up, length, width, height, color], index) => ({id: "facade:" + item.place.id + ":" + index,
        x: item.x + fx * ahead + rx * right, z: item.z + fz * ahead + rz * right, up, yaw, size: [length, width, height] as [number, number, number], color, roof: null as number | null}))
        // The sign on its roof, seen from the high camera even when the next tower hides the door; up counts from the roof.
        .concat((() => {
          // The roof it stands on: from the middle of the building's depth, how far the same flat roof runs each way, so that
          // no slab, bar or mast overhangs into the street or onto a lower wing (ISLES-VIE-B: the hospital slab).
          const cx = item.x + fx * inner / 2, cz = item.z + fz * inner / 2, top = archipelago.tileAt(...tileAtV1(map, cx, cz));
          if (!["building", "roof"].includes(top.kind)) return [];
          const sameRoof = (x: number, z: number) => { const tile = archipelago.tileAt(...tileAtV1(map, x, z)); return ["building", "roof"].includes(tile.kind) && Math.abs(tile.height - top.height) < 0.3; };
          const reach = (dx: number, dz: number) => { let d = 0; while (d < 40 && sameRoof(cx + dx * (d + 0.5), cz + dz * (d + 0.5))) d += 0.5; return d; };
          const ahead0 = -reach(-fx, -fz), ahead1 = reach(fx, fz), right0 = -reach(-rx, -rz), right1 = reach(rx, rz), edge = 0.4;
          /** A span [from, to] of the part, shrunk to the roof and slid back onto it. */
          const fit = (centre: number, size: number, from: number, to: number): [number, number] => {
            const room = Math.max(0.2, to - from - 2 * edge), kept = Math.min(size, room);
            return [Math.min(Math.max(centre, from + edge + kept / 2), to - edge - kept / 2), kept];
          };
          return (facadeRules.roofs?.[type ?? ""] ?? []).map(([ahead, right, up, length, width, height, color], index) => {
            const along = Math.min(ahead + map.tileMeters, inner / 2) - inner / 2;
            const [a, l] = fit(along, length, ahead0, ahead1), [r, w] = fit(right, width, right0, right1);
            return {id: "toit:" + item.place.id + ":" + index, x: cx + fx * a + rx * r, z: cz + fz * a + rz * r, up, yaw, size: [l, w, height] as [number, number, number], color, roof: top.height};
          });
        })());
    });
    /** G at a doorway: in (to the place) or out (back to the entrance used). */
    const passDoorway = (): boolean => {
      const door = doorway();
      if (!door || !archipelago?.underground) return false;
      if (door.out && inside) {
        const escape = "escape" in door ? door.escape : undefined, at = escape ?? inside.entrance;
        const back = landing(at.x + 2, at.z + 2); inside = null; actor = createIslesActorV1(map, back.x, back.z, cloak);
        if (escape) souterrainNote("Sortie par la fuite : " + escape.label + ".");
        return true;
      }
      if (!door.out && "souterrain" in door && door.souterrain) {
        const {access, passage} = door.souterrain;
        if (passage.kind === "bloque") { souterrainNote(access.label + " : " + passage.label + "."); return true; }
        if (passage.kind === "lieu") {
          const spawn = islesUndergroundSpawnV1(archipelago.underground, passage.place, map.tileMeters), place = archipelago.underground.places.find(item => item.id === passage.place);
          if (!spawn || !place) return false;
          inside = {placeId: place.id, kind: place.kind, entrance: {x: access.x, z: access.z}};
          actor = createIslesActorV1(map, spawn.x, spawn.z, cloak);
          souterrainFadeStart(souterrainPlay.fadeSeconds[0]);
          return true;
        }
        const target = souterrainAccesses.find(item => item.id === passage.to);
        if (!target) return false;
        const out = landing(target.x + 2, target.z + 2);
        actor = createIslesActorV1(map, out.x, out.z, cloak);
        souterrainFadeStart(passage.fadeSeconds);
        souterrainNote("Raccourci : " + passage.label.replace(/^raccourci : /, "") + ".");
        return true;
      }
      if (!door.out && "entrance" in door && door.entrance) {
        const spawn = islesUndergroundSpawnV1(archipelago.underground, door.entrance.place.id, map.tileMeters);
        if (!spawn) return false;
        inside = {placeId: door.entrance.place.id, kind: door.entrance.place.kind, entrance: {x: door.entrance.x, z: door.entrance.z}};
        actor = createIslesActorV1(map, spawn.x, spawn.z, cloak);
        return true;
      }
      return false;
    };
    // Living world of the archipelago: weather by climate, transport lines on their real ways.
    const weatherRules = livingJson as unknown as IslesWeatherRulesV1;
    const climates = new Map<string, string>(archipelagoJson.islands.map(island => [island.id, island.climate]));
    // Every species of the ecosystem; the groups show up as the populations of their island allow (set at each step).
    // On Grayhaven the beast of the quarantine is played by islesGrayhavenBeastV1 (dens, night, charge), not by the common fauna.
    const withoutGrayBeast = (rules: unknown) => islesFaunaWithSensesV2(islesFaunaWithBehaviourV1(islesGrayhavenFaunaWithoutBeastV1(rules as {islands: Record<string, {fauna?: string[]}>}, grayBeastRules, grayContamination.island) as unknown as IslesFaunaRulesV1));
    let faunaRules = withoutGrayBeast(vieRules.fauna);
    // Trophies of the archipelago follow the rules of the free hunt of Verdant.
    const trophyRules = {...freeRules.trophy, deliveredBonus: freeRules.honor.deliveredBonus};
    const placeLabel = () => archipelago?.placeAt(actor.x, actor.z)?.zone ?? archipelago?.placeAt(actor.x, actor.z)?.island ?? "en mer";
    const eventsRules = livingJson.events as unknown as IslesEventsRulesV1;
    // The old siege I-SG-01 is replaced by the stage machine of the Bible suite (islesBibleSuiteSiegeV1): dropped from the list.
    const missionRulesAll = islesStoryMissionRulesV2(islesSiegeMissionRulesV1(ISLES_MISSIONS_V1, siegeRules), storyHuntRules);
    const missionRules = {...missionRulesAll, list: islesBibleSuiteFilterOldSiegeV1(missionRulesAll.list)};
    /** People rules with the populations of the events under way and of the mission (as one more event). */
    const peopleRulesFor = (events: IslesActiveEventV1[], mission: ReturnType<typeof createIslesMissionStateV1>) => {
      const extra = islesMissionPopulationV1(missionRules, mission);
      const all = extra ? [...events, {rule: {id: "mission", label: "", island: extra.island, chance: 0, startHour: 0, hours: 0, start: "", end: "", zones: extra.zones},
        from: 0, to: 0, forced: true}] : events;
      return islesPeopleRulesWithEventsV1(peopleRules, all) as typeof peopleRules;
    };
    /** A point of a place below or inside: its spawn, or the centre of its tile (u, v). */
    const placePoint = (placeId: string, tile?: [number, number]) => {
      const registry = archipelago?.underground, index = registry ? registry.places.findIndex(place => place.id === placeId) : -1;
      if (!registry || index < 0) return null;
      const origin = islesUndergroundOriginV1(registry, index), [u, v] = tile ?? registry.places[index].spawn;
      return {x: (origin.tx + u + 0.5) * map.tileMeters, z: (origin.tz + v + 0.5) * map.tileMeters};
    };
    const zoneAt = (zoneId: string) => { const site = archipelago?.sites.find(item => item.id === zoneId); return site ? {x: site.x, z: site.z} : null; };
    /** The centre of a tile of a place below or inside, in metres (the missions played in a place). */
    const missionPlaceAt = (placeId: string, u: number, v: number) => placePoint(placeId, [u, v]);
    // The bounties of the free hunt are people types of their own (islesHuntPeopleRulesV1), and so are the visitors a rumour
    // draws (IA2, islesRumeursPeopleRulesV1: curious people and journalists unarmed, bounty hunters armed).
    const peopleRules = islesPeopleWithReactionsV2(islesPeopleWithScentV2(islesStoryPeopleRulesV2(islesRumeursPeopleRulesV1(islesHuntPeopleRulesV1(livingJson.people as unknown as IslesPeopleRulesV1 & {lairs: {radiusMeters: number; zones: Record<string, string>; places?: Record<string, {tile: [number, number]; text: string}>};
      restricted: {radiusMeters: number; zones: Record<string, number>}}, huntAllRules), ISLES_RUMEURS_V1), annexBibleJson as unknown as IslesStoryAnnexesRulesV2)));
    const restrictedSites = archipelago ? Object.entries(peopleRules.restricted.zones).flatMap(([id, level]) => {
      const site = archipelago.sites.find(item => item.id === id);
      return site ? [{id, label: site.label, level, x: site.x, z: site.z}] : [];
    }) : [];
    let trespassing: string | null = null;
    // Lot E (islesSquadsV1): squads, drones, sensors, the lockdown of ARGOS and the posts of the forbidden zones.
    let squads = createIslesSquadsV1();
    const lairSites = archipelago ? Object.entries(peopleRules.lairs.zones).flatMap(([id, text]) => {
      const site = archipelago.sites.find(item => item.id === id);
      return site ? [{...landing(site.x, site.z), text}] : [];
    }).concat(Object.entries(peopleRules.lairs.places ?? {}).flatMap(([placeId, lair]) => {
      // A lair inside a cave: its room, below the island.
      const at = placePoint(placeId, lair.tile);
      return at ? [{...at, text: lair.text}] : [];
    })) : [];
    // Suite 2 (islesBibleSuite2V1): the lairs of the surface the hunter can rise at (11.4), where he rises, the season events
    // under way (18.2) with the season forced by the recipe, and the season legendaries of this step (18.1).
    const suite2Lairs: IslesSuite2LairV1[] = archipelago ? Object.entries(peopleRules.lairs.zones).flatMap(([id, text]) => {
      const site = archipelago.sites.find(item => item.id === id);
      return site ? [{...landing(site.x, site.z), text}] : [];
    }) : [];
    let suite2Respawn = createIslesSuite2RespawnV1();
    let suite2SeasonForced: string | null = null, suite2SeasonForcedAt: Record<string, number> = {};
    let suite2Season: IslesSuite2SeasonEventsV1 = {active: [], facets: [], key: "", stops: []};
    let suite2Legends: IslesFaunaLegendaryV1[] = [];
    // Story ISLES-LOT-C: the conduct of the legendaries near the hunter (never saved) and the animal legendaries of islesLegendaryV1.json.
    let legendMind: IslesLegendaryMindStateV1 = {};
    // ISLES-LOT-T: the phase each legendary starts in (its rest at the den), the ruses already told, the human legendaries near.
    let legendStart: Record<string, string> = {}, legendPersons: Record<string, IslesLegendaryPersonEntryV1> = {}, legendConduct: Record<string, IslesBoucherConductEntryV1> = {};
    const legendRusesSaid = new Set<string>();
    const islandLegends = islesLegendaryIslandFaunaV1(legendRulesJson as unknown as IslesLegendaryRulesV1);
    const suite2SeasonNow = () => islesSeasonAtV1(seasonsRulesJson as unknown as IslesSeasonsRulesV1, Date.now()).season;
    // The flood of the season (ISLES-FINITIONS-MONDE): the zones under water, the barriers of the roads it cuts, those told.
    let suite2Flood: {zones: IslesSuite2FloodZoneV1[]; barriers: IslesSuite2FloodBarrierV1[]; cutRoads: number} = {zones: [], barriers: [], cutRoads: 0};
    const suite2FloodTold = new Set<string>();
    const worldClock=createIslesWorldClockV269();
    let scentNoteAt = -Infinity, peopleScentNoteAt = -Infinity;
    /** QA only (window.__islesV1.scent, read-only): the air the fauna smelled in at the last step. */
    let qaScentAir: ReturnType<typeof islesScentAirV2> | null = null;
    /** Lot AR: the arena of a mission boss closed to beasts this frame (islesBossArenaV1), for the step and the QA. */
    let qaBossArena: IslesBossArenaV1 | null = null;
    /** QA only (window.__islesV1.qaReveal): until this clock time, the unarmed adults near the hunter keep facing him. Never set for a player. */
    let qaRevealUntil = -Infinity, qaRevealRadius = 0;
    const worldHour = () => freeRules.clock.startHour + worldClock.worldSeconds(seconds) / freeRules.clock.realSecondsPerHour;
    const living = archipelago ? (() => {
      const ground = (x: number, z: number) => archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters));
      // Road vehicles keep right by the width of their carriageway (ISLES-FINITIONS-MONDE: a pick-up on a track of 4.4 m).
      let network = createIslesTransportNetworkV1(livingJson as unknown as IslesLivingTransportV1, archipelagoJson as unknown as IslesArchipelagoSourceV1, ground,
        {keepRightByKind: islesLieuxMondeKeepRightV1(lieuxMondeJson as unknown as IslesLieuxMondeV1, livingJson.transports as unknown as Record<string, {class: string; width?: number}>)});
      // Boats, ferries and the cargo ship follow their sea routes, from quay to quay (scripts/build-isles-sea-routes-v1.mjs).
      for (const [lineId, points] of Object.entries(livingJson.seaRoutes.lines as unknown as Record<string, [number, number][]>)) network = withIslesLinePathV1(network, lineId, points.map(([x, z]) => ({x, z, y: 0})));
      // Planes and helicopters follow their air corridors, round the ground higher than their cruise (scripts/build-isles-air-routes-v1.mjs).
      for (const [lineId, points] of Object.entries(livingJson.airRoutes.lines as unknown as Record<string, [number, number][]>)) network = withIslesLinePathV1(network, lineId, points.map(([x, z]) => ({x, z})));
      for (const [lineId, points] of Object.entries(archipelago.linePaths)) {
        // A terminus inside a building keeps the level of the street that leads to it.
        let level = 0;
        network = withIslesLinePathV1(network, lineId, points.map(([x, z]) => { const t = ground(x, z); if (t.kind !== "building") level = Math.max(0, t.height); return {x, z, y: level}; }));
      }
      // The timetable cabins of K1 run on the line laid on its pylons, under its sag, at any distance (islesStoryCableNetworkV2).
      if (cableRoute) network = islesStoryCableNetworkV2(network, cableRules, cableRoute.line);
      return {mission: createIslesMissionStateV1(), events: [] as IslesActiveEventV1[], eventsKey: "", forcedEvents: {} as Record<string, number>, eventPeopleRules: peopleRules, network, vehicles: [] as IslesVehicleV1[], delays: {} as Record<string, IslesVehicleDelayV1>, reacting: {} as Record<string, string>, riding: null as string | null, weather: null as IslesWeatherV1 | null,
        bossDefeated: [] as string[], bossChoice: null as string | null, boss: null as IslesBossStateV1 | null,
        heat: createIslesHeatV1((bossesJson as unknown as IslesBossesRulesV1).heat), fauna: createIslesFaunaV1(seed), vie: createIslesVieFaunaV1(vieRules), trackText: null as string | null,
        road: createIslesVieRoadV1(), roadDt: 0, sea: null as IslesSeaV1 | null, seaBuild: null as IslesVieSeaBuildV1 | null, residents: createIslesVieResidentsV1(), bindAt: -99, childSeen: new Set<string>(), civilsMemoire: createIslesCivilsMemoireV1(), rumeurs: createIslesRumeursV1(),
        vieLines: [] as string[], people: createIslesPeopleV1(seed), trophies: createIslesTrophyStateV1(), honor: 0, health: armor.maxHealth, hurtAt: -99, plasmaAt: -99, deadFor: 0, log: [] as string[]};
    })() : null;
    // The room of the hunt with others: the same world (its seed comes from the code), the other hunters, the shared deaths and clock.
    // A synchronous transport seam may notify while its client is being built.
    // Install the audio refresh only after its listener and both clients exist.
    let onRemoteChange=()=>{};
    const hunterId = (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2)).slice(0, 36);
    const realtime: IslesRealtimeClientV1 | null = living && roomCode ? createIslesRealtimeClientV1({projectUrl: cloudConfigJson.url, publishableKey: cloudConfigJson.publishableKey,
      code: roomCode, id: hunterId, name: roomName, open: roomSocket??(url => new WebSocket(url) as unknown as IslesSocketV1), clock: () => performance.now(),onChange:()=>onRemoteChange()}) : null;
    // Combat between hunters of the room (islesHunterPvpV1): the creator's setting, then the eldest's.
    // The mode of the room, started once enough hunters are in (each client keeps the tally of what it sees).
    let bibleMode: IslesBibleModeStateV1 | null = null, bibleModeWaiting = room?.mode ? islesBibleModeCanStartV1(bibleModes, room.mode, [{id: "self", reputation: 99}]).reason : "";
    let roomCombat = normalizeIslesHunterRoomCombatV1({friendlyFire: room?.friendlyFire ?? pvpRules.settings.friendlyFire}, pvpRules), pvp = createIslesHunterPvpV1(), roomCombatSentAt = -10;
    // The mode of the room (lot O, islesRoomModesV1): the creator's choice, then the eldest's; the trophies of the room for the
    // board of the rivalry, the honour challenges, and the lobby of the asymmetric mode (held by the eldest).
    let roomModeId = normalizeIslesRoomModeV1(room?.roomMode, roomModesRules), roomModeSentAt = -10, asymLobbySentAt = -10;
    let rivalLog: IslesRivalTrophyV1[] = [], honorChallenges = createIslesHonorChallengesV1(), asymLobby = createIslesAsymLobbyV1(roomModesRules);
    const ownRoomTrophies: IslesRivalTrophyV1[] = [], roomModeCommands: IslesRoomModeCommandV1[] = [];
    roomModeRef.current = command => { if (roomModeCommands.length < 8) roomModeCommands.push(command); };
    // The online asymmetric match (Story ISLES-LOT-O-ASYM, islesRoomModesV1): the eldest (`asymHolder`) alone holds its state
    // and sends a snapshot `snapHz` times a second; each client stays master of its own position. The seed of the hidden knives
    // never leaves the eldest; a modified eldest could cheat (no server: docs/campagne/ISLES_MULTIJOUEUR_20261129.md).
    const AM = roomModesRules.asymmetric.match, AT = roomModesRules.asymmetric.tools;
    let asymMatch: IslesAsymMatchV1 | null = null, asymNumber = 0, asymSeq = 0, asymSnapSentAt = -10, asymSnapAt = 0, asymLastAt = 0;
    let asymExit: IslesAsymPointV1 | null = null, asymSeed = 0, asymHolder: string | null = null, asymKnifeMine = false, asymFireAt = -10;
    let asymResultLine: string | null = null, asymResultUntil = 0, asymFallSent = 0;
    const asymGate = createIslesAsymGateV1(roomModesRules), asymKeys: string[] = [], asymSeenAt = new Map<string, {x: number; z: number}>();
    const asymMe = () => asymMatch?.players.find(p => p.id === hunterId) ?? null;
    // Lot Z (islesReturnMarksV1): the return marks checked by the server when this client has an account. Without one, offline or
    // when the server fails, the lot V behaviour stays, shown « non vérifié ». The server's value overwrites the local copy.
    const returnSession = (() => { try { const session = parseCloudSessionV71(globalThis.localStorage?.getItem(CLOUD_SESSION_KEY_V71) ?? null); return session && session.expiresAt * 1000 > Date.now() ? session : null; } catch { return null; } })();
    const returnLog: string[] = [], returnNow = () => performance.now() / 1000;
    const returnMarks = realtime && roomCode ? createIslesReturnMarksControllerV1({
      rpc: returnSession && islesReturnMarksModeV1({rules: ISLES_RETURN_MARKS_RULES_V1, online: true, signedIn: true}) === "verified"
        ? createIslesReturnMarksRpcV1({url: cloudConfigJson.url, publishableKey: cloudConfigJson.publishableKey, accessToken: returnSession.accessToken}) : null,
      roomRules: roomModesRules, seat: hunterId, room: roomCode, uuid: () => globalThis.crypto?.randomUUID?.() ?? "", clock: returnNow,
      onOwnMarks: marks => { if (!worldProfile) return; if (marks) worldProfile.asymReturnV1 = marks; else delete worldProfile.asymReturnV1; worldDirty = true; },
      log: line => { if (returnLog.length < 4) returnLog.push(line); }}) : null;
    /** True while this hunter plays a human of a running match: no cloak, no leap, no plasma; rifle, lamp, thermal, dog. */
    const asymHumanNow = () => asymMe()?.side === "human";
    const asymRandomSeed = () => { const out = new Uint32Array(1); globalThis.crypto?.getRandomValues?.(out); return out[0] || Math.floor(Math.random() * 4294967295); };
    /** Keys of the match: a human's are all taken here (F rifle, L lamp, X thermal, Y dog, Z surrender, J hidden knife, G way
     * out); a yautja's blade (E) and plasma (F) are also told to the eldest when they reach a human player. */
    const asymKey = (code: string): boolean => {
      const me = asymMe();
      if (!me || me.status !== "active") return false;
      if (me.side === "human") {
        if (["KeyF", "KeyL", "KeyX", "KeyY", "KeyZ", "KeyJ", "KeyG"].includes(code) && asymKeys.length < 8) asymKeys.push(code);
        return ["KeyF", "KeyL", "KeyX", "KeyY", "KeyZ", "KeyJ", "KeyG", "KeyE", "KeyB", "KeyC", "Space", "KeyK", "KeyT", "KeyU", "KeyH", "KeyP"].includes(code);
      }
      if ((code === "KeyE" || code === "KeyF") && asymKeys.length < 8) asymKeys.push(code);
      return false;
    };
    type AsymRemotesV1 = ReturnType<IslesRealtimeClientV1["remotes"]>;
    type AsymRequestV1 = {type: "asymHit"; to: string; weapon: string; damage: number} | {type: "asymEscape" | "asymSurrender" | "asymKnife" | "asymFall"} | {type: "asymReveal"; to: string; means: IslesAsymRevealMeansV1};
    /** One step of the match from syncRoom: messages, the eldest's authority, this hunter's actions, takeover and the end. */
    const asymSync = (client: IslesRealtimeClientV1, taken: readonly IslesRealtimeMessageV1[], hunters: readonly {id: string; name: string}[], remotesNow: AsymRemotesV1,
      eldestId: string | null, note: (text: string) => void, gainHonor: (amount: number, why: string) => void) => {
      const nowS = performance.now() / 1000, present = hunters.map(item => item.id);
      if (returnMarks) { returnMarks.tick(nowS, !!asymMatch); for (const line of returnLog.splice(0)) note(line); }
      const nameOf = (id: string) => hunters.find(item => item.id === id)?.name ?? "un chasseur";
      const posOf = (id: string) => { if (id === hunterId) return {x: actor.x, z: actor.z}; const other = remotesNow.find(item => item.id === id); return other ? {x: other.state.x, z: other.state.z} : null; };
      const dist = (a: string, b: string) => { const p = posOf(a), q = posOf(b); return p && q ? Math.hypot(p.x - q.x, p.z - q.z) : Infinity; };
      const lobbyAgain = () => { asymLobby = {...asymLobby, phase: "lobby", seats: asymLobby.seats.map(seat => ({...seat, ready: false}))}; client.send({type: "asymLobby", lobby: asymLobby}); asymLobbySentAt = seconds; };
      const finish = (winner: IslesAsymSideV1, kind: IslesAsymOutcomeKindV1, state: IslesAsymSnapV1) => {
        const me = state.players.find(p => p.id === hunterId);
        // Lot Z: the server's host settles the marks (spared +1, played 0); the eldest that took the match over asks for the host.
        returnMarks?.finish(islesReturnSettlementV1(state.players, kind), asymHolder === hunterId);
        asymResultLine = (winner === "yautja" ? "Victoire des yautja · " : "Victoire des humains · ") + islesAsymOutcomeTextV1(kind) + (me ? " · ton honneur de manche : " + me.honor : "");
        asymResultUntil = nowS + AM.resultSeconds; note(asymResultLine);
        if (me) {
          if (me.honor > 0) gainHonor(me.honor, "Manche « Humains contre yautja »");
          if (worldProfile) {
            if (me.status === "disgraced") worldProfile.faults += 1;
            worldProfile.asymRecordV1 = recordIslesAsymMatchV1(worldProfile.asymRecordV1, me.side === winner ? winner : null); worldDirty = true;
            // Lot V: a human spared after his surrender may come back later; his next match won as a human pays the marks.
            const back = islesAsymReturnV1(worldProfile.asymReturnV1 ?? 0, me, {winner, kind}, roomModesRules);
            if (back.marks) worldProfile.asymReturnV1 = back.marks; else delete worldProfile.asymReturnV1;
            if (back.spared) note("Tu as été épargné : reviens plus tard. Ta prochaine manche gagnée comme humain rapportera plus (marques " + back.marks + ").");
            if (back.bonus > 0) gainHonor(back.bonus, "Retour de l’épargné");
          }
        }
        asymMatch = null; asymHolder = null; asymKnifeMine = false; asymExit = null; asymFallSent = 0;
      };
      const voidMatch = (why: string) => { asymMatch = null; asymHolder = null; asymKnifeMine = false; asymExit = null; note(why); };
      // The eldest applies one request of a player with the pure rules and the last positions it knows.
      const apply = (from: string, request: AsymRequestV1) => {
        if (!asymMatch) return;
        if (request.type === "asymHit") {
          const before = asymMatch, out = islesAsymHitV1(asymMatch, roomModesRules, {from, to: request.to, damage: request.damage, weapon: request.weapon, distance: dist(from, request.to)});
          asymMatch = out.state;
          if (out.downed) note(nameOf(request.to) + " tombe sous les coups de " + nameOf(from) + (out.fault ? " : un humain désarmé, le code est rompu." : out.knifeKill ? ", au couteau caché." : "."));
          const prey = before.players.find(p => p.id === request.to), extra = prey && before.players.find(p => p.id === from)?.side === "yautja" ? islesAsymReturnHuntHonorV1(prey, roomModesRules) : 0;
          if (out.downed && !out.fault && extra > 0) note("Trophée d’un revenu : " + nameOf(from) + " gagne " + extra + " d’honneur de plus.");
        } else if (request.type === "asymEscape") {
          const out = islesAsymEscapeV1(asymMatch, roomModesRules, {id: from, distance: asymExit && posOf(from) ? Math.hypot(posOf(from)!.x - asymExit.x, posOf(from)!.z - asymExit.z) : Infinity});
          asymMatch = out.state; if (out.escaped) note(nameOf(from) + " s’échappe par la sortie.");
        } else if (request.type === "asymSurrender") {
          const out = islesAsymSurrenderV1(asymMatch, roomModesRules, {id: from, seed: asymSeed});
          asymMatch = out.state;
          if (out.surrendered) {
            note(nameOf(from) + " lâche son arme et se rend.");
            if (out.knife) { if (from === hunterId) { asymKnifeMine = true; note("Tu as gardé un couteau caché : J pour dégainer."); } else client.send({type: "asymSecret", match: asymNumber, to: from, knife: true}); }
          }
        } else if (request.type === "asymFall") {
          const out = islesAsymFallV1(asymMatch, roomModesRules, {id: from}); asymMatch = out.state;
          if (out.fallen) note(nameOf(from) + " meurt loin des coups de la manche.");
        } else if (request.type === "asymKnife") {
          const out = islesAsymKnifeDrawV1(asymMatch, roomModesRules, {id: from}); asymMatch = out.state;
          if (out.drawn) note(nameOf(from) + " dégaine un couteau caché !");
        } else if (request.type === "asymReveal") {
          asymMatch = islesAsymRevealV1(asymMatch, roomModesRules, {from, to: request.to, means: request.means, distance: dist(from, request.to)}).state;
        }
      };
      const request = (req: AsymRequestV1) => { if (asymHolder === hunterId) apply(hunterId, req); else client.send({...req, match: asymNumber} as IslesRealtimeOutgoingV1); };
      // Messages of the match.
      const resulted = taken.some(message => message.type === "asymResult");
      for (const message of taken) {
        if (!("match" in message) || !message.type.startsWith("asym") || message.from === hunterId) continue;
        if (!asymGate.allow({type: message.type, from: message.from, match: message.match, ...(message.type === "asymSnap" ? {seq: message.seq} : {})}, performance.now())) continue;
        if (message.type === "asymStart" && message.from === eldestId && message.match !== asymNumber) {
          asymNumber = message.match; asymMatch = islesAsymMatchOfSnapV1(message.state); asymExit = message.exit; asymHolder = message.from; asymSnapAt = nowS; asymKnifeMine = false; asymResultLine = null;
          const me = asymMe();
          note("La manche commence" + (me ? " : tu es " + roomModesRules.asymmetric.roles[me.role].label + "." : ".") + (me?.side === "human" ? " F fusil, L lampe, X thermique, Y chien, Z se rendre, G sortie." : ""));
        } else if (message.match !== asymNumber || !asymMatch) {
          continue;
        } else if (message.type === "asymSnap" && (message.from === asymHolder || message.from === eldestId)) {
          if (message.from !== asymHolder) { asymHolder = message.from; if (asymKnifeMine) { asymKnifeMine = false; note("Le nouveau doyen ignore ton couteau caché : il est perdu."); } }
          asymMatch = islesAsymMatchOfSnapV1(message.state); asymExit = message.exit; asymSnapAt = nowS;
        } else if (message.type === "asymSecret" && message.to === hunterId && message.from === asymHolder) {
          asymKnifeMine = true; note("Tu as gardé un couteau caché. Personne d’autre ne le sait : J pour dégainer.");
        } else if (message.type === "asymResult" && message.from === asymHolder) {
          finish(message.winner, message.kind, message.state);
        } else if (asymHolder === hunterId) {
          const m = message;
          if (m.type === "asymHit") apply(m.from, {type: "asymHit", to: m.to, weapon: m.weapon, damage: m.damage});
          else if (m.type === "asymReveal") apply(m.from, {type: "asymReveal", to: m.to, means: m.means});
          else if (m.type === "asymEscape" || m.type === "asymSurrender" || m.type === "asymKnife" || m.type === "asymFall") apply(m.from, {type: m.type});
        }
      }
      // The eldest left during the match: the next one resumes from a recent snapshot, else the match is void.
      if (asymMatch && asymHolder && asymHolder !== hunterId && !present.includes(asymHolder) && client.eldest()) {
        if (islesAsymTakeoverV1(roomModesRules, {snapAgeSeconds: nowS - asymSnapAt}) === "resume") {
          asymHolder = hunterId; asymSeed = asymRandomSeed(); asymLastAt = nowS; asymSnapSentAt = -10;
          if (asymKnifeMine) { asymKnifeMine = false; note("Ton couteau caché était connu du seul doyen parti : il est perdu."); }
          note("Le doyen est parti : tu reprends la manche.");
        } else { voidMatch("Le doyen est parti : manche annulée, sans résultat ni honneur."); lobbyAgain(); }
      }
      if (asymMatch && !resulted && asymHolder !== hunterId && asymLobby.phase === "lobby" && asymLobby.match === asymNumber) voidMatch("Manche annulée par le doyen, sans résultat ni honneur.");
      // Lot V: this hunter died in the world (fall, water, beast, army) while in play: the eldest is told once per match.
      const fallen = asymMe();
      if (asymMatch && fallen?.status === "active" && living && (living.deadFor > 0 || living.health <= 0) && asymFallSent !== asymNumber) { asymFallSent = asymNumber; request({type: "asymFall"}); }
      // This hunter's actions: aimed at the nearest player of the other side in reach (and in the cone for rifle and lamp).
      const me = asymMe();
      for (const code of asymKeys.splice(0)) {
        if (!asymMatch || !me || me.status !== "active") break;
        const fx = Math.sin(actor.facing), fz = Math.cos(actor.facing);
        const foes = asymMatch.players.filter(p => p.side !== me.side && p.status === "active").map(p => {
          const at = posOf(p.id), d = at ? Math.hypot(at.x - actor.x, at.z - actor.z) : Infinity;
          return {id: p.id, d, dot: at && d > 0 ? ((at.x - actor.x) * fx + (at.z - actor.z) * fz) / d : 1};
        }).sort((a, b) => a.d - b.d);
        const pick = (range: number, cone: number) => foes.find(foe => foe.d <= range && foe.dot >= cone) ?? null;
        if (me.side === "yautja") {
          const weapon = code === "KeyE" ? "blade" : "plasma", foe = pick(AT.weapons[weapon].range, code === "KeyE" ? -1 : AT.lampCone);
          if (foe) request({type: "asymHit", to: foe.id, weapon, damage: AT.weapons[weapon].damage});
        } else if (code === "KeyF") {
          if (!me.armed || me.surrendered) { note("Tu as lâché ton arme."); continue; }
          if (seconds - asymFireAt < AT.rifleSeconds) continue;
          asymFireAt = seconds; sound.gesture();
          const foe = pick(AT.weapons.rifle.range, AT.rifleCone);
          if (foe) request({type: "asymHit", to: foe.id, weapon: "rifle", damage: AT.weapons.rifle.damage}); else note("Tir dans le vide.");
        } else if (code === "KeyL" || code === "KeyX" || code === "KeyY") {
          const means: IslesAsymRevealMeansV1 = code === "KeyL" ? "lamp" : code === "KeyX" ? "thermal" : "dog";
          if (means === "thermal" && !roomModesRules.asymmetric.roles[me.role].thermal) { note("La vision thermique est réservée à l’ARGOS."); continue; }
          if (means === "dog" && !living?.people.people.some(person => !person.dead && peopleRules.types[person.type]?.dog && Math.hypot(person.x - actor.x, person.z - actor.z) <= AT.reveal.dog)) { note("Aucun chien ne te suit."); continue; }
          const foe = pick(AT.reveal[means], means === "lamp" ? AT.lampCone : -1);
          if (foe) request({type: "asymReveal", to: foe.id, means}); else note(means === "lamp" ? "La lampe n’éclaire rien." : "Rien ne se révèle.");
        } else if (code === "KeyZ") request({type: "asymSurrender"});
        else if (code === "KeyG") request({type: "asymEscape"});
        else if (code === "KeyJ") {
          if (me.knife === "drawn") { const foe = pick(AT.weapons.knife.range, -1); if (foe) request({type: "asymHit", to: foe.id, weapon: "knife", damage: AT.weapons.knife.damage}); }
          else if (asymKnifeMine) request({type: "asymKnife"});
        }
      }
      if (asymHumanNow() && actor.cloaked) actor = {...actor, cloaked: false};
      // The eldest: the clock, the end, the snapshots.
      if (asymMatch && asymHolder === hunterId) {
        asymMatch = stepIslesAsymMatchV1(asymMatch, roomModesRules, {dt: Math.min(1, Math.max(0, nowS - asymLastAt)), present}); asymLastAt = nowS;
        const outcome = islesAsymOutcomeV1(asymMatch, roomModesRules);
        if (outcome) {
          const state = islesAsymSnapOfV1(islesAsymSettleV1(asymMatch, roomModesRules, outcome));
          client.send({type: "asymResult", match: asymNumber, winner: outcome.winner, kind: outcome.kind, state});
          finish(outcome.winner, outcome.kind, state); lobbyAgain();
        } else if (nowS - asymSnapSentAt >= 1 / AM.snapHz && asymExit) {
          asymSnapSentAt = nowS; client.send({type: "asymSnap", match: asymNumber, seq: ++asymSeq, exit: asymExit, state: islesAsymSnapOfV1(asymMatch)});
        }
      }
    };
    /** Eldest: starts the match of a lobby that may start. */
    const asymLaunch = (client: IslesRealtimeClientV1, note: (text: string) => void) => {
      const can = islesAsymCanStartV1(asymLobby, roomModesRules);
      if (!client.eldest() || !can.ok) { note(can.reason || "Seul le doyen lance la manche."); return; }
      const made = createIslesAsymMatchV1(asymLobby, roomModesRules);
      if (!made) return;
      asymNumber = (asymLobby.match % 100000) + 1; asymSeed = asymRandomSeed(); asymMatch = made; asymHolder = hunterId; asymSeq = 0; asymLastAt = performance.now() / 1000; asymSnapSentAt = asymLastAt;
      asymExit = islesAsymExitV1(roomModesRules, {x: actor.x, z: actor.z, seed: asymSeed ^ 0x5bd1e995}, (x, z) => {
        // ISLES-LOT-Q: the way out stands on dry, walkable ground of the surface (never at sea).
        const [tx, tz] = tileAtV1(map, x, z);
        return tz < (archipelago?.surfaceDepth ?? map.depth) && isWalkableV1(map, tx, tz);
      }); asymKnifeMine = false; asymResultLine = null;
      asymLobby = {...asymLobby, phase: "running", match: asymNumber};
      client.send({type: "asymStart", match: asymNumber, exit: asymExit, state: islesAsymSnapOfV1(made)}); client.send({type: "asymLobby", lobby: asymLobby});
      note("La manche commence. " + roomModesRules.modes.asymetrique.rule);
    };
    /** Lines of the match for the room panel: time, trophies, each player, the way out and the hidden knife. */
    const asymLines = (nameOf: (id: string) => string): string[] => {
      const lines: string[] = [];
      if (asymResultLine && performance.now() / 1000 < asymResultUntil) lines.push(asymResultLine);
      if (!asymMatch) return lines;
      const left = Math.max(0, roomModesRules.asymmetric.limitSeconds - asymMatch.time), me = asymMe();
      lines.push("Manche " + asymNumber + " · " + Math.floor(left / 60) + ":" + String(Math.floor(left % 60)).padStart(2, "0") + " · trophées " + asymMatch.trophies + "/" + AM.trophiesToWin);
      for (const p of asymMatch.players) {
        const status = p.status === "active" ? (p.surrendered ? "rendu" : p.knife === "drawn" ? "couteau dégainé" : "debout") : p.status === "down" ? "à terre" : p.status === "escaped" ? "enfui" : p.status === "disgraced" ? "déshonoré" : "parti";
        lines.push(nameOf(p.id) + " · " + roomModesRules.asymmetric.roles[p.role].label + " · vie " + Math.round(p.health) + " · " + status + (p.side === "yautja" && p.revealedUntil > asymMatch.time ? " · repéré" : ""));
      }
      if (me?.side === "human" && asymExit) lines.push("Sortie à " + Math.round(Math.hypot(asymExit.x - actor.x, asymExit.z - actor.z)) + " m" + (asymMatch.time < roomModesRules.asymmetric.extractionOpensSeconds ? " (fermée)" : " (ouverte : G)"));
      if (asymKnifeMine && me?.knife !== "drawn") lines.push("Couteau caché : J pour dégainer.");
      return lines;
    };
    // The existing loopback test-island protocol can be hosted by a client fixture.
    // Standard game sessions never enable this seam and retain their authorities.
    const localNetRoom=kind==="view"&&localRoom&&islesRoomUrlV1(localRoom.url)?localRoom:null;
    let localNet:ReturnType<typeof createIslesNetClientV1>|null=null;
    const remoteHunters=createIslesRemoteHuntersV269();
    let networkVocal:YautjaVocalReceipt|null=null;
    const stopNetworkVocal=()=>{if(networkVocal){(realtime??localNet)?.sendVocal({action:"stop"});networkVocal=null;}};
    const stopNetworkBiomaskSfx=()=>{realtime?.sendBiomaskSfx({action:"stop"});localNet?.sendBiomaskSfx({action:"stop"});};
    const nativeAppearance=buildIslesHunterAppearanceV269(hunter);
    let appearanceSent=false,localNetSpawned=false,netStateAt=-1;
    let flashSequence=0,lastNetworkFlash=-100,faceSequence=0,lastNetworkReceipt:YautjaVocalReceipt|null=null;
    let lastNetworkCue:IslesHunterPresentationFrameV269["faceCue"];
    /** QA only (window.__islesV1.qaYieldDrawAfterFlash): inert unless the browser harness arms it (islesQaFlashYieldV277). */
    const qaFlashYield=createIslesQaFlashYieldV277();
    const presentationFrame=():IslesHunterPresentationFrameV269=>{
      const frame=localHunterFrame();
      if(maskFlashAt!==lastNetworkFlash){lastNetworkFlash=maskFlashAt;if(maskFlashAt>=0)flashSequence++;}
      if(faceCue?.receipt&&faceCue.receipt!==lastNetworkReceipt&&faceCue.receipt.time()!==null){lastNetworkReceipt=faceCue.receipt;faceSequence++;lastNetworkCue={seq:faceSequence,cue:faceCue.cue};}
      return {pose:frame.pose,phase:frame.phase??seconds*(frame.pose==="run"?1.8:.25),speed:(frame.speed??0)/40,verticalVelocity:(frame.verticalVelocity??0)/40,
        maskWorn:biomaskWornV1(biomask.item?.mask),weaponSlot:equipment.selected,weaponChargeSeconds:equipment.chargeSeconds,weaponHeat:frame.weaponHeat??0,plasmaHeat:frame.plasmaHeat??0,aiming:frame.aiming??false,aimAngle:frame.aimAngle??0,bladeExtension:frame.bladeExtension??0,
        ...(typeof frame.crossboltLoaded==="boolean"?{crossboltLoaded:frame.crossboltLoaded}:{}),
        mud:fieldcraft.mud.coating,cloakProfile,cloakAmount:sampleYautjaCloakV267({profile:cloakProfile,cloaked:actor.cloaked,now:seconds,changedAt:cloakChangedAt,fromAmount:cloakFromAmount,rupture:cloakRupture}).cloakAmount,
        ...(leap.phase!=="idle"?{leap:{phase:leap.phase,charge:leap.charge,elapsedSeconds:leap.elapsedSeconds}}:{}),
        ...(flashSequence&&maskFlashAt>=0&&seconds-maskFlashAt<.56?{maskFlash:{seq:flashSequence}}:{}),
        ...(lastNetworkCue&&faceCue?.receipt?.time()!=null?{faceCue:lastNetworkCue}:{})};
    };
    let roomStateAt = 0, roomClockAt = 0, suiteRoomSentAt = 0, roomMission = ISLES_ROOM_NO_MISSION_V1, roomChat: IslesRoomChatLineV1[] = [], roomHunters = 0;
    const missionSteps = Object.fromEntries(missionRules.list.map(item => [item.id, item.steps.length]));
    /** Sends where this hunter stands in its mission, and keeps it as the room's mission seen from here. */
    const shareMission = (status: "started" | "step" | "done" | "failed") => {
      if (!living?.mission.id && status !== "done") return;
      const mission = living?.mission.id ?? roomMission.mission;
      if (!mission) return;
      roomMission = {mission, step: status === "done" ? Math.max(0, (missionSteps[mission] ?? 1) - 1) : living?.mission.step ?? 0, status};
      realtime?.send({type: "mission", mission, step: roomMission.step, status});
    };
    /** The honour this hunter keeps of a kill: all of it alone; with companions in range, the killer's share (islesRealtimeV1). */
    /** What the room panel shows of the mode of the room (lot O): the board of the rivalry and the challenge under way, or the
     * asymmetric lobby and why it may not start yet, or the rule of the cooperation. */
    const roomModesView = (hunters: readonly {id: string; name: string}[]) => {
      const def = roomModesRules.modes[roomModeId], nameOf = (id: string) => hunters.find(item => item.id === id)?.name ?? "un chasseur", lines: string[] = [];
      const count = islesRoomModeCanStartV1(roomModeId, roomModesRules, hunters.length);
      if (!count.ok) lines.push(count.reason);
      const duel = pvp.duels.find(item => item.a === hunterId || item.b === hunterId), challenge = honorChallenges.challenges.find(item => item.a === hunterId || item.b === hunterId);
      if (duel) lines.push(duel.phase === "fighting" ? "Duel consenti contre " + nameOf(duel.a === hunterId ? duel.b : duel.a) : duel.a === hunterId ? "Duel demandé à " + nameOf(duel.b) : nameOf(duel.a) + " te défie en duel");
      if (roomModeId === "rivalite") {
        for (const row of islesRivalryBoardV1(rivalLog, hunters)) lines.push(row.rank + ". " + row.name + " · " + row.trophies + " trophée(s) · honneur " + row.honor + " · meilleur " + row.best + (row.faults ? " · " + row.faults + " faute(s)" : ""));
        if (challenge) {
          const label = roomModesRules.rivalry.challenges[challenge.kind].label, other = nameOf(challenge.a === hunterId ? challenge.b : challenge.a);
          const mine = challenge.progress[hunterId], theirs = challenge.progress[challenge.a === hunterId ? challenge.b : challenge.a];
          lines.push(challenge.phase === "running" ? "Défi « " + label + " » contre " + other + " · " + (mine?.count ?? 0) + "–" + (theirs?.count ?? 0) + " trophées, " + (mine?.honor ?? 0) + "–" + (theirs?.honor ?? 0) + " d’honneur"
            : challenge.a === hunterId ? "Défi « " + label + " » proposé à " + other : other + " te propose « " + label + " »");
        }
      } else if (roomModeId === "asymetrique") {
        for (const seat of asymLobby.seats) lines.push(nameOf(seat.id) + " · " + roomModesRules.asymmetric.roles[seat.role].label + (seat.ready ? " · prêt" : "")
          + (seat.side === "human" && (seat.marks || seat.verified) ? " · " + (seat.marks ?? 0) + " marque(s) de retour (" + (seat.verified ? ISLES_RETURN_MARKS_RULES_V1.labels.verified : ISLES_RETURN_MARKS_RULES_V1.labels.unverified) + ")" : ""));
        if (asymMatch) lines.push(...asymLines(nameOf));
        else {
          const can = islesAsymCanStartV1(asymLobby, roomModesRules);
          lines.push(can.ok ? "Composition prête." : can.reason, ...asymLines(nameOf));
        }
      }
      const seat = asymLobby.seats.find(item => item.id === hunterId);
      return {mode: roomModeId, label: def.label + " · " + def.rule, lines, duelAsked: duel?.phase === "challenged" && duel.b === hunterId, inDuel: duel?.phase === "fighting",
        challengeAsked: challenge?.phase === "proposed" && challenge.b === hunterId, inChallenge: !!challenge, seat: seat?.role ?? null, ready: !!seat?.ready,
        running: !!asymMatch, canLaunch: roomModeId === "asymetrique" && !asymMatch && !!realtime?.eldest() && islesAsymCanStartV1(asymLobby, roomModesRules).ok};
    };
    const shareKill = (target: string, kind: "person" | "animal", honor: number, fault: boolean) => {
      if (!realtime || realtime.status !== "open") return honor;
      const near = realtime.remotes(performance.now()).filter(other => other.state.inside === (inside?.placeId ?? null))
        .map(other => ({id: other.id, meters: Math.hypot(other.state.x - actor.x, other.state.z - actor.z)}))
        .filter(item => item.meters <= ISLES_ROOM_RULES_V1.trophy.rangeMeters).slice(0, 5);
      realtime.send({type: "trophy", target, kind, honor, fault, near});
      if (ownRoomTrophies.length < 32) ownRoomTrophies.push({by: hunterId, target, kind, honor, fault});
      if (fault || honor <= 0) return honor;
      return islesRoomTrophyShareV1({by: hunterId, honor, fault, near}, realtime.hunters()).shares.find(item => item.id === hunterId)?.honor ?? honor;
    };
    /** Says a phrase of the closed list (keys 1 to 8 in a room). */
    const say = (index: number) => {
      const phrase = ISLES_ROOM_RULES_V1.say.phrases[index];
      if (!realtime || !phrase || !realtime.send({type: "say", phrase: phrase.id})) return;
      roomChat = islesRoomChatV1(roomChat, [{type: "say", from: hunterId, phrase: phrase.id}], performance.now(), realtime.hunters());
    };
    /** Publish the confirmed visual state even during a local pause. Other
     * hunters keep receiving the frozen gesture; no local simulation advances. */
    const syncHunterVisualsV3 = () => {
      const networkNow=performance.now()/1000;
      const visualClient=realtime??localNet;
      if(visualClient?.status==="open"){
        if(!appearanceSent&&nativeAppearance)appearanceSent=visualClient.sendAppearance(nativeAppearance);
        if(networkNow-netStateAt>=ISLES_REALTIME_TIMING_V1.stateSeconds){
          netStateAt=networkNow;const sentFrame=presentationFrame();qaFlashYield.sent(sentFrame,visualClient.sendPresentation(sentFrame));
          visualClient.sendBiomask({world:biomask.world,paused:pausedNow,item:biomask.item});
          localNet?.sendInput(actor);
        }
      }
    };
    /** Sends this hunter's state, takes the messages of the others: kills, clock of the eldest, forced events. */
    const syncRoom = () => {
      if(networkVocal&&networkVocal.time()===null)stopNetworkVocal();
      const networkNow=performance.now()/1000;
      if(localNet?.status==="open"){
        if(!localNetSpawned&&localNet.spawn){actor=createIslesActorV1(map,localNet.spawn.x,localNet.spawn.z,cloak);localNetSpawned=true;}
        const correction=localNet.takeCorrection();if(correction)actor={...actor,...correction,vx:0,vy:0,vz:0};
      }
      syncHunterVisualsV3();
      if (!realtime || !living || realtime.status !== "open") return;
      if (networkNow - roomStateAt >= ISLES_REALTIME_TIMING_V1.stateSeconds) {
        roomStateAt = networkNow;
        realtime.send({type: "state", t: networkNow, state: {x: actor.x, y: actor.y, z: actor.z, facing: actor.facing, cloaked: actor.cloaked,
          health: Math.max(0, living.health), riding: living.riding,
          // Leading a creature of the infestation: the others draw the creature, not the hunter.
          inside: infestationRoom?.leading() ? ISLES_INFESTATION_ROOM_LEADING_V1 : inside?.placeId ?? null}});
      }
      if (realtime.eldest() && networkNow - roomClockAt >= ISLES_REALTIME_TIMING_V1.clockSeconds) {
        roomClockAt = networkNow; realtime.send({type: "clock", seconds:worldClock.worldSeconds(seconds)});
        if (worldProfile) realtime.send({type: "cordon", stage: cordonOwn});
      }
      // The Bible suite in a room (islesBibleSuiteRoomV1): the host shares its trials, events and siege; the others follow.
      if (realtime.eldest() && suite && networkNow - suiteRoomSentAt >= ISLES_BIBLE_SUITE_ROOM_SECONDS_V1) {
        suiteRoomSentAt = networkNow; realtime.send({type: "bibleSuite", snap: islesBibleSuiteRoomSnapV1(suite)});
      }
      const note = (text: string) => { living.log.push(text); if (living.log.length > 4) living.log.shift(); };
      const taken = realtime.take(), hunters = realtime.hunters();
      // Friendly fire is a setting of the room: the eldest announces it, the others take it from him only (islesHunterPvpV1).
      const eldestId = hunters[0]?.id ?? null;
      if (realtime.eldest() && seconds - roomCombatSentAt > 5) { roomCombatSentAt = seconds; realtime.send({type: "roomCombat", friendlyFire: roomCombat.friendlyFire}); }
      // The mode of the room (lot O, islesRoomModesV1): the eldest announces it; the duel, the honour challenges, the board of
      // the rivalry and the asymmetric lobby follow the messages of the room.
      const present = hunters.map(item => item.id), nameOf = (id: string) => hunters.find(item => item.id === id)?.name ?? "un chasseur";
      const remotesNow = realtime.remotes(performance.now());
      const metersTo = (id: string) => { const other = remotesNow.find(item => item.id === id); return other ? Math.hypot(other.state.x - actor.x, other.state.z - actor.z) : Infinity; };
      const nearest = remotesNow.map(other => ({id: other.id, meters: metersTo(other.id)})).sort((a, b) => a.meters - b.meters)[0] ?? null;
      const gainHonor = (amount: number, why: string) => {
        if (!(amount > 0)) return;
        living.honor += amount; if (worldProfile) { worldProfile.honor += amount; worldDirty = true; } note(why + " · honneur + " + amount);
      };
      const tellChallenges = (events: IslesHonorChallengeEventV1[]) => {
        for (const event of events) {
          if (event.type === "won") {
            if (event.winner === hunterId) gainHonor(event.stake, "Défi d’honneur gagné contre " + nameOf(event.loser));
            else if (event.loser === hunterId) note("Défi d’honneur perdu face à " + nameOf(event.winner) + ".");
            else note(nameOf(event.winner) + " gagne son défi d’honneur contre " + nameOf(event.loser) + ".");
          } else if (event.a === hunterId || event.b === hunterId) {
            note(event.type === "draw" ? "Défi d’honneur : égalité." : event.type === "expired" ? "Défi d’honneur resté sans réponse." : "Défi d’honneur annulé : un chasseur a quitté la salle.");
          }
        }
      };
      const badBloodHere = bible?.badBlood.status === "bad-blood";
      if (realtime.eldest() && seconds - roomModeSentAt > 5) { roomModeSentAt = seconds; realtime.send({type: "roomMode", mode: roomModeId}); }
      for (const command of roomModeCommands.splice(0)) {
        if (command.type === "duel" && command.action === "challenge") {
          if (!nearest) { note("Aucun chasseur à défier."); continue; }
          const out = challengeIslesHunterDuelV1(pvp, pvpRules, {from: hunterId, to: nearest.id, fromBadBlood: badBloodHere, toBadBlood: false, distance: nearest.meters, timeSeconds: seconds});
          note(out.message);
          if (out.accepted) { pvp = out.state; realtime.send({type: "duel", to: nearest.id, action: "challenge"}); }
        } else if (command.type === "duel" && (command.action === "accept" || command.action === "refuse")) {
          const asked = pvp.duels.find(duel => duel.phase === "challenged" && duel.b === hunterId);
          if (!asked) continue;
          const out = answerIslesHunterDuelV1(pvp, pvpRules, {from: hunterId, to: asked.a, accept: command.action === "accept", distance: metersTo(asked.a), timeSeconds: seconds});
          pvp = out.state; realtime.send({type: "duel", to: asked.a, action: out.started ? "accept" : "refuse"});
          note(out.started ? "Duel consenti contre " + nameOf(asked.a) + " : ses coups et les tiens peuvent tuer." : "Duel refusé, sans honte.");
        } else if (command.type === "duel") {
          const fought = pvp.duels.find(duel => duel.phase === "fighting" && (duel.a === hunterId || duel.b === hunterId));
          if (!fought) continue;
          pvp = yieldIslesHunterDuelV1(pvp, pvpRules, {id: hunterId, timeSeconds: seconds}).state;
          realtime.send({type: "duel", to: fought.a === hunterId ? fought.b : fought.a, action: "yield"}); note("Tu t’agenouilles : le duel est fini.");
        } else if (command.type === "challenge" && command.action === "propose") {
          if (!nearest) { note("Aucun chasseur à défier."); continue; }
          const out = proposeIslesHonorChallengeV1(honorChallenges, roomModesRules, {from: hunterId, to: nearest.id, kind: command.kind, timeSeconds: seconds, present});
          note(out.message);
          if (out.accepted) { honorChallenges = out.state; realtime.send({type: "honorChallenge", to: nearest.id, action: "propose", kind: command.kind}); }
        } else if (command.type === "challenge" && (command.action === "accept" || command.action === "refuse")) {
          const asked = honorChallenges.challenges.find(item => item.phase === "proposed" && item.b === hunterId);
          if (!asked) continue;
          const out = answerIslesHonorChallengeV1(honorChallenges, roomModesRules, {from: hunterId, to: asked.a, accept: command.action === "accept", timeSeconds: seconds});
          honorChallenges = out.state; realtime.send({type: "honorChallenge", to: asked.a, action: out.started ? "accept" : "refuse"});
          note(out.started ? roomModesRules.rivalry.challenges[asked.kind].label + " accepté contre " + nameOf(asked.a) + "." : "Défi d’honneur refusé, sans honte.");
        } else if (command.type === "challenge") {
          const mine = honorChallenges.challenges.find(item => item.a === hunterId || item.b === hunterId);
          if (!mine) continue;
          const out = withdrawIslesHonorChallengeV1(honorChallenges, roomModesRules, {id: hunterId, timeSeconds: seconds});
          honorChallenges = out.state; realtime.send({type: "honorChallenge", to: mine.a === hunterId ? mine.b : mine.a, action: "withdraw"}); tellChallenges(out.events);
        } else if (command.type === "launch") {
          asymLaunch(realtime, note);
        } else if (roomModeId === "asymetrique") {
          const seat = asymLobby.seats.find(item => item.id === hunterId);
          const role = command.type === "seat" ? command.role : seat?.role ?? null, ready = command.type === "ready" ? !seat?.ready : false;
          if (!role) { note("Choisis d’abord un rôle."); continue; }
          // Lot V: the return marks of this profile go with the seat; the eldest caps them and a yautja pays them on the trophy.
          const marks = worldProfile?.asymReturnV1 ?? 0;
          const own = returnMarks ? returnMarks.seatMarks(hunterId, marks) : {marks, verified: false};
          if (realtime.eldest()) asymLobby = islesAsymSeatV1(asymLobby, roomModesRules, {from: hunterId, role, ready, marks: own.marks, verified: own.verified});
          else realtime.send({type: "asymSeat", role, ready, ...(marks ? {marks} : {})});
        }
      }
      for (const message of taken) {
        if (message.type === "roomCombat") {
          const next = setIslesHunterRoomCombatV1(roomCombat, {from: message.from, eldest: eldestId, friendlyFire: message.friendlyFire});
          if (next.friendlyFire !== roomCombat.friendlyFire) note(islesHunterRoomCombatLabelV1(next));
          roomCombat = next;
        } else if (message.type === "hunterHit" && message.to === hunterId && living && living.deadFor <= 0) {
          // The target decides: the same rules, its own state, its own health.
          // In rivalry, a blow outside a consented duel never kills (islesRoomModesV1).
          const out = islesRoomModeHitV1(roomModeId, resolveIslesHunterHitV1(pvp, pvpRules, roomCombat, {attacker: {id: message.from, badBlood: false, sanctuary: false, health: 1},
            target: {id: hunterId, badBlood: bible?.badBlood.status==="bad-blood", sanctuary: false, health: living.health}, damage: message.damage, timeSeconds: seconds}), living.health, roomModesRules);
          pvp = out.state;
          if (out.damage > 0) { living.health -= recordIslesDamageV1(damageLedger, "chasseur", out.damage); living.hurtAt = seconds; note("Touché par " + (hunters.find(item => item.id === message.from)?.name ?? "un chasseur") + (out.reason === "duel" ? " (duel)." : " (tir ami).")); }
        } else if (message.type === "roomMode") {
          const next = setIslesRoomModeV1(roomModeId, {from: message.from, eldest: eldestId, mode: message.mode}, roomModesRules);
          if (next !== roomModeId) note("Mode de la salle : " + roomModesRules.modes[next].label + ". " + roomModesRules.modes[next].rule);
          roomModeId = next;
        } else if (message.type === "duel") {
          // Each client keeps the duels of the room; the sender measured the distance, the leash is checked at every step.
          if (message.action === "challenge") {
            const out = challengeIslesHunterDuelV1(pvp, pvpRules, {from: message.from, to: message.to, fromBadBlood: false, toBadBlood: message.to === hunterId && badBloodHere, distance: 0, timeSeconds: seconds});
            pvp = out.state;
            if (out.accepted && message.to === hunterId) note(nameOf(message.from) + " te défie en duel : accepte ou refuse dans le panneau de la salle.");
          } else if (message.action === "yield") {
            const out = yieldIslesHunterDuelV1(pvp, pvpRules, {id: message.from, timeSeconds: seconds});
            pvp = out.state;
            if (out.winner === hunterId) gainHonor(out.honor, nameOf(message.from) + " s’agenouille : duel gagné");
          } else {
            const out = answerIslesHunterDuelV1(pvp, pvpRules, {from: message.from, to: message.to, accept: message.action === "accept", distance: 0, timeSeconds: seconds});
            pvp = out.state;
            if (message.to === hunterId) note(out.started ? nameOf(message.from) + " accepte le duel : ses coups et les tiens peuvent tuer." : nameOf(message.from) + " refuse le duel.");
          }
        } else if (message.type === "honorChallenge") {
          if (message.action === "propose" && message.kind) {
            const out = proposeIslesHonorChallengeV1(honorChallenges, roomModesRules, {from: message.from, to: message.to, kind: message.kind, timeSeconds: seconds, present});
            honorChallenges = out.state;
            if (out.accepted && message.to === hunterId) note(nameOf(message.from) + " te lance un défi d’honneur : " + roomModesRules.rivalry.challenges[message.kind].text);
          } else if (message.action === "withdraw") {
            const out = withdrawIslesHonorChallengeV1(honorChallenges, roomModesRules, {id: message.from, timeSeconds: seconds});
            honorChallenges = out.state; tellChallenges(out.events);
          } else if (message.action === "accept" || message.action === "refuse") {
            honorChallenges = answerIslesHonorChallengeV1(honorChallenges, roomModesRules, {from: message.from, to: message.to, accept: message.action === "accept", timeSeconds: seconds}).state;
            if (message.to === hunterId) note(nameOf(message.from) + (message.action === "accept" ? " accepte ton défi d’honneur." : " refuse ton défi d’honneur."));
          }
        } else if (message.type === "asymSeat" && realtime.eldest() && roomModeId === "asymetrique") {
          const marks = returnMarks ? returnMarks.seatMarks(message.from, message.marks) : {marks: message.marks, verified: false};
          asymLobby = islesAsymSeatV1(asymLobby, roomModesRules, {from: message.from, role: message.role, ready: message.ready, marks: marks.marks, verified: marks.verified});
        } else if (message.type === "asymVerify" && message.from === eldestId && message.from !== hunterId) {
          // Lot Z: the eldest's verified match: register this seat, or take the server's host of a match to settle.
          returnMarks?.follow({match: message.verify, host: message.host});
        } else if (message.type === "asymLobby" && !realtime.eldest()) {
          asymLobby = islesAsymLobbyFollowV1(asymLobby, message, eldestId);
        } else if (message.type === "trophy" && bibleMode && !message.fault) {
          // A companion's trophy: counted as taken and brought back (his lair is not seen from here).
          for (const event of [{kind: "kill" as const, by: message.by, target: message.kind === "animal" ? message.target.split(":")[0] : "person", honor: message.honor}, {kind: "deliver" as const, by: message.by}]) {
            const out = islesBibleModeEventV1(bibleMode, bibleModes, event); bibleMode = out.state; for (const line of out.notes) note(line.text);
          }
        }
      }
      if (room?.mode && !bibleMode && realtime.status === "open" && worldProfile) {
        const players = hunters.map(item => ({id: item.id, reputation: item.id === hunterId ? islesReputationV1(worldProfile, freeRules.reputation) : 99}));
        const can = islesBibleModeCanStartV1(bibleModes, room.mode, players);
        bibleModeWaiting = can.reason;
        if (can.ok) { bibleMode = createIslesBibleModeV1(bibleModes, room.mode, hunters.map(item => item.id), seed); note(bibleModes.modes[room.mode].label + " : la partie commence. " + bibleModes.modes[room.mode].rule); }
      }
      roomCordon = islesCordonRoomStageV1(roomCordon.held, taken, {self: hunterId, hunters}, islesCordonLastStageV1(cordonRules));
      // The room's mission: the eldest leads, a companion can only move it forward (islesRoomMissionV1).
      const followed = islesRoomMissionV1(roomMission, taken, {self: hunterId, hunters, steps: missionSteps});
      if (followed.changed && worldProfile) {
        const next = followed.mission;
        roomMission = next;
        if (next.mission && (next.status === "started" || next.status === "step") && (living.mission.id !== next.mission || living.mission.step !== next.step)) {
          living.mission = {...createIslesMissionStateV1(), id: next.mission, step: next.step};
          living.eventPeopleRules = peopleRulesFor(living.events, living.mission);
          note("Mission de la salle : " + (missionRules.list.find(item => item.id === next.mission)?.title ?? next.mission) + ", étape " + (next.step + 1) + ".");
        }
        if (followed.completed && worldProfile.missions[followed.completed] !== "done") {
          const done = missionRules.list.find(item => item.id === followed.completed);
          worldProfile.missions[followed.completed] = "done";
          if (done && !worldProfile.codex.includes(done.reward.codex)) worldProfile.codex.push(done.reward.codex);
          if (done) { worldProfile.honor += done.reward.honor; living.honor += done.reward.honor; }
          worldDirty = true; living.mission = createIslesMissionStateV1(); living.eventPeopleRules = peopleRulesFor(living.events, living.mission);
          note("Mission de la salle accomplie : " + (done?.title ?? followed.completed) + (done ? " · honneur + " + done.reward.honor : ""));
        }
        if (followed.failed) { living.mission = createIslesMissionStateV1(); living.eventPeopleRules = peopleRulesFor(living.events, living.mission); note("Mission de la salle abandonnée."); }
      }
      // The eldest tells the room's mission again to whoever comes in.
      if (realtime.eldest() && hunters.length > roomHunters && living.mission.id) shareMission("step");
      roomHunters = hunters.length;
      roomChat = islesRoomChatV1(roomChat, taken, performance.now(), hunters);
      // The trophies of the room feed the board of the rivalry and the honour challenges; then duels and challenges advance.
      const roomTrophies: IslesRivalTrophyV1[] = [...ownRoomTrophies.splice(0)];
      for (const message of taken) if (message.type === "trophy") roomTrophies.push({by: message.by, target: message.target, kind: message.kind, honor: message.honor, fault: message.fault});
      for (const trophy of roomTrophies) {
        rivalLog = islesRivalryRecordV1(rivalLog, trophy, roomModesRules);
        const out = recordIslesHonorChallengesV1(honorChallenges, roomModesRules, trophy, seconds); honorChallenges = out.state; tellChallenges(out.events);
      }
      { const out = stepIslesHonorChallengesV1(honorChallenges, roomModesRules, {timeSeconds: seconds, present}); honorChallenges = out.state; tellChallenges(out.events); }
      {
        const positions: Record<string, {x: number; z: number}> = {[hunterId]: {x: actor.x, z: actor.z}};
        for (const other of remotesNow) positions[other.id] = {x: other.state.x, z: other.state.z};
        const out = stepIslesHunterPvpV1(pvp, pvpRules, {timeSeconds: seconds, present, positions}); pvp = out.state;
        for (const event of out.events) if (event.a === hunterId || event.b === hunterId) note(event.type === "duel-expired" ? "Défi de duel sans réponse." : "Duel rompu sans vainqueur.");
      }
      // The eldest holds the asymmetric lobby: seats of those still present, said again every 2 s.
      if (realtime.eldest() && roomModeId === "asymetrique") {
        asymLobby = islesAsymLobbyPresenceV1(asymLobby, present);
        if (returnMarks) {
          if (asymLobby.phase === "lobby" && !asymMatch) returnMarks.hostOpen(returnNow());
          if (asymLobby.phase === "lobby") asymLobby = islesReturnLobbyMarksV1(asymLobby, (seat, claimed) => returnMarks.seatMarks(seat, claimed));
        }
        if (seconds - asymLobbySentAt > 2) {
          asymLobbySentAt = seconds; realtime.send({type: "asymLobby", lobby: asymLobby});
          const verify = returnMarks?.announce();
          if (verify) realtime.send({type: "asymVerify", verify: verify.match, host: verify.host});
        }
      }
      if (roomModeId === "asymetrique" || asymMatch) asymSync(realtime, taken, hunters, remotesNow, eldestId, note, gainHonor);
      for (const message of taken) {
        if (message.type === "trophy" && !message.fault && message.honor > 0) {
          const mine = islesRoomTrophyShareV1(message, hunters).shares.find(item => item.id === hunterId && item.role === "companion");
          if (mine?.honor) { living.honor += mine.honor; if (worldProfile) { worldProfile.honor += mine.honor; worldDirty = true; } note("Part d’une chasse commune · honneur + " + mine.honor); }
        }
        if (message.type === "kill" && message.kind === "person") living.people = islesPeopleRemoteDeathV1(living.people, message.target);
        else if (message.type === "kill") living.fauna = islesFaunaRemoteDeathV1(living.fauna, message.target);
        else if (message.type === "clock" && !realtime.eldest() && message.from===hunters[0]?.id) worldClock.follow(message.seconds,seconds);
        else if (message.type === "bibleSuite" && !realtime.eldest() && message.from === hunters[0]?.id && suite) { suite = applyIslesBibleSuiteRoomSnapV1(suite, message.snap, {hunters: hunters.length}); worldDirty = true; }
        else if (message.type === "event") living.forcedEvents = {...living.forcedEvents, [message.id]: worldHour()};
        else if (message.type === "bossHit" && living.boss?.boss === message.boss && living.boss.status === "fighting" && remoteBossHits.length < 64) remoteBossHits.push(message);
      }
    };
    const match = kind === "reverse" ? createReverseHuntV1(map, rules, {movement, cloak, people: reversePeople}, seed) : null;
    // The cold of Frost Isle, the mirrors of Gull Pier and the contamination of Ashgrove (empty on the first six maps).
    const reverseHazards = reverseMapHazardsV2(reverseDef), hazards = match ? createReverseHazardsV2(match, reverseHazards) : null;
    // Lot AI (I-IA-15): a training match is watched; the hunter of lot AF plays in place of the player (null otherwise).
    const trainer = match ? createIslesReverseTrainingHostV1(training) : null;
    if (match) actor = match.yautja.actor;
    const loaded = kind === "free" || kind === "world" ? loadIslesProfileV1(readProfileStorage()) : null;
    const biomask=createIslesBiomaskV1(hunter.appearance,`${kind}:${map.id}`,biomaskSessionRef.current!==undefined?biomaskSessionRef.current:loaded?.profile.biomasksV1);
    maskWorn=biomaskOnlineV1(biomask.item?.mask);
    vocals.setMaskClosed(closedVocalMask());
    vision=islesBiomaskVisionV1(biomask,selectedVision,hunter.appearance);
    const free: FreeHuntStateV1 | null = world && loaded ? createFreeHuntV1(world, freeRules, {movement, cloak}, loaded.profile, seed) : null;
    if (free) actor = free.player.actor;
    let saveNote = loaded?.warning ?? "";
    let lastSave = performance.now();
    // The whole archipelago shares the Isles profile of the free hunt: honor, faults and reputation are kept.
    const worldProfile = archipelago && loaded ? loaded.profile : null;
    // The last lair visited is kept by the profile (ISLES-FINITIONS-MONDE); an older profile has none.
    if (worldProfile) suite2Respawn = islesSuite2RespawnRestoreV1(ISLES_SUITE2_RULES_V1, worldProfile.suite2RespawnV1, suite2Lairs);
    // Mode « Infestation »: the game on the chosen island; near the hunter its hosts are the living people and animals of the scene.
    const makeInfestation = (settings: IslesInfestationPlayV1["settings"], saved: unknown, placeHunter: boolean): IslesInfestationSessionV1 | null => !archipelago || !living ? null : (() => {
      const cellMeters = livingJson.people.population.cellMeters, faunaCell = ISLES_FAUNA_TUNING_V1.cellMeters, clock = {hour: settings.hour, day: 0};
      const faunaMemo = new Map<string, ReturnType<typeof islesFaunaCellV1>>();
      const cell = (cx: number, cz: number) => {
        const beings: {id: string; species: string; person: boolean; kind: "civil" | "arme" | "faune"; child?: boolean; x: number; z: number}[] = [];
        for (const group of islesPeopleCellV1(peopleRules, archipelago, cx, cz, seed, clock)) group.members.forEach((member, i) => beings.push({id: cx + ":" + cz + ":p:" + group.key + ":" + i,
          species: group.type, person: true, child: islesInfestationChildTypeV1(group.type), kind: group.role === "armed" || peopleRules.types[group.type]?.armed ? "arme" : "civil", x: member.x, z: member.z}));
        const ratio = faunaCell / cellMeters, fx = Math.floor(cx / ratio), fz = Math.floor(cz / ratio), key = fx + ":" + fz;
        if (!faunaMemo.has(key)) faunaMemo.set(key, islesFaunaCellV1(faunaRules, archipelago, fx, fz, seed, clock));
        for (const group of faunaMemo.get(key) ?? []) group.members.forEach((member, i) => {
          if (Math.floor(member.x / cellMeters) === cx && Math.floor(member.z / cellMeters) === cz)
            beings.push({id: cx + ":" + cz + ":f:" + group.key + ":" + i, species: group.species, person: false, kind: "faune", x: member.x, z: member.z});
        });
        return beings;
      };
      try {
        const session = createIslesInfestationSessionV1({settings, seed, world: archipelago as unknown as Parameters<typeof createIslesInfestationSessionV1>[0]["world"],
          islands: archipelagoJson.islands as unknown as Parameters<typeof createIslesInfestationSessionV1>[0]["islands"], scale: archipelagoJson.scale, cellMeters, cell,
          entrances, transport: living.network, saved, runId: Date.now().toString(36) + "-" + (seed >>> 0).toString(36)});
        if (placeHunter) { const start = islesInfestationStartV1(session, archipelago.sites), to = landing(start.x, start.z); actor = createIslesActorV1(map, to.x, to.z, cloak); }
        return session;
      } catch { return null; }
    })();
    // The game chosen at the menu; in the free hunt of the archipelago, the rare night event may start one later (see the roll below).
    /** The mode apart has no effect on the archipelago: its kills never reach `ecosystemV1` (doc section 1, (a)). */
    const standaloneRiteQuiet = !!infestationChoice && !infestationCountsInEcosystemV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, "standalone");
    let infestation: IslesInfestationSessionV1 | null = infestationChoice
      ? makeInfestation(infestationChoice.settings, infestationChoice.resume && islesInfestationSaveResumableV1(worldProfile?.infestationV1) ? worldProfile?.infestationV1 : undefined, true) : null;
    /** The free-hunt event under way: a nest, not the rite (its eggs are capped, no resin defeat, gone at dawn; its end only closes the event). */
    let infestationEvent: InfestationOutbreakV1 | null = null, infestationRollAt = -Infinity, qaForceInfestationEvent = false;
    let infestationResinView: IslesInfestationResinViewV1[] = [], infestationMarkers: {id: string; x: number; z: number; tone: string}[] = [];
    const infestationCaptions: {text: string; at: number}[] = [];
    // Infestation in a room (islesInfestationRoomLinkV1): the host of the room (the eldest) runs the only game that counts;
    // the others draw its snapshot, strike and free hosts through it, and may lead a creature or the queen.
    // A room game is never saved: the profile keeps the solo game as it was.
    const infestationRoom: IslesInfestationRoomLinkV1 | null = infestation && realtime && infestationChoice
      ? createIslesInfestationRoomLinkV1({selfId: hunterId, selfHunterId: INFESTATION_HUNTER_ID, session: infestation, send: message => realtime.sendInfestation(message)}) : null;
    let infestationRoomFrame: IslesInfestationRoomFrameV1 | null = null, infestationRoomHost = true, infestationLedAt: {x: number; z: number} | null = null;
    const infestationRoomCommands: IslesInfestationRoomCommandV1[] = [];
    infestationRoomRef.current = command => { if (infestationRoomCommands.length < 8) infestationRoomCommands.push(command); };
    /** A client of a room: the host's last snapshot (null for the host, alone, or before the first one). */
    const infestationRoomWorld = () => (infestationRoom && !infestationRoomHost ? infestationRoom.world() : null);
    const infestationRoomClient = () => !!infestationRoom && !infestationRoomHost;
    /** What the scene draws and the weapons aim at: the host's game for a client, one's own otherwise. */
    const infestationViewNow = (session: IslesInfestationSessionV1) => {
      const world = infestationRoomWorld();
      return world ? islesInfestationRoomViewOfWorldV1(world, session.game.grid.cellMeters) : infestationRoomClient() ? {bodies: [], resin: [], targets: []}
        : {...islesInfestationViewV1(session, actor), targets: islesInfestationTargetsV1(session, actor)};
    };
    const infestationTargetsNow = (session: IslesInfestationSessionV1) => infestationRoomClient()
      ? infestationViewNow(session).targets.filter(target => Math.hypot(target.x - actor.x, target.z - actor.z) <= Math.max(ISLES_INFESTATION_PLAY_RULES_V1.targetRadiusMeters, target.kind === "queen" ? ISLES_INFESTATION_PLAY_RULES_V1.queenReachMeters : 0))
      : islesInfestationTargetsV1(session, actor);
    const infestationOver = (session: IslesInfestationSessionV1) => (infestationRoomClient() ? !!infestationRoomWorld()?.outcome : !!session.game.core.outcome);
    /** The close of the rite (islesInfestationRiteV1): what the end screen shows once the run is over (null before). */
    let infestationRite: IslesInfestationRiteSummaryV1 | null = null;
    const infestationFormLabel = islesInfestationFormLabelOfV1(), infestationCatalog = islesInfestationBestiaryCatalogV1();
    /** Lot I2: what the Bio-mask noted of each run (each creature seen or tracked once, the kills of the ledger read once). */
    const infestationWatch = new WeakMap<IslesInfestationSessionV1, IslesInfestationWatchMemoryV1>();
    let infestationWatchAt = -Infinity, infestationCarnet: {of: unknown; view: IslesInfestationCarnetV1} | null = null;
    const watchOf = (session: IslesInfestationSessionV1) => {
      let memory = infestationWatch.get(session);
      if (!memory) { memory = createIslesInfestationWatchMemoryV1(infestationRoom ? {} : session.game.ledger.forms, worldProfile ? islesInfestationBestiaryOfV1(worldProfile) : undefined); infestationWatch.set(session, memory); }
      return memory;
    };
    /** The Bio-mask notes the forms met near the hunter (seen, tracked with the tracker on, killed by him). */
    const watchInfestation = (session: IslesInfestationSessionV1) => {
      if (!worldProfile || seconds - infestationWatchAt < ISLES_INFESTATION_REWARD_RULES_V1.bestiary.watch.everySeconds) return;
      infestationWatchAt = seconds;
      const before = islesInfestationBestiaryOfV1(worldProfile);
      const after = observeIslesInfestationBestiaryV1(before, watchOf(session), {hunter: {x: actor.x, z: actor.z}, trackerOn: session.tracker.on,
        worldSeconds: worldProfile.worldSeconds || seconds, creatures: session.game.core.creatures.map(item => ({id: item.id, formId: session.game.forms[item.id]?.form ?? null, x: item.x, z: item.z})),
        ...(infestationRoom ? {} : {kills: session.game.ledger.forms})});
      if (after !== before) { worldProfile.infestationBestiaryV1 = after; worldDirty = true; }
    };
    /** Credits a finished rite to the profile, once: honour, career and cosmetics, trophies for the ship's room, skulls in the
     * bestiary. In a room only the local hunter's deeds count (his row of the board, each deed attributed once by the host). */
    const closeInfestationRite = (session: IslesInfestationSessionV1, result: string) => {
      if (infestationRite || !worldProfile || infestationEvent) return;
      const row = infestationRoom ? infestationRoom.scoreboard({}).hunters.find(item => item.id === hunterId) ?? null : null;
      if (!infestationRoomClient()) { infestationWatchAt = -Infinity; watchInfestation(session); }
      const closed = closeIslesInfestationRiteV1(worldProfile, {runId: session.runId, ledger: infestationRoom ? infestationRoomLedgerV1(ISLES_INFESTATION_REWARD_RULES_V1, row) : session.game.ledger,
        outcome: {result: result === "victoire" ? "victoire" : "defaite"}, difficulty: session.settings.difficulty, place: session.islandName, worldSeconds: worldProfile.worldSeconds || seconds},
        {labelOf: infestationFormLabel, catalog: infestationCatalog, bestiaryAtStart: watchOf(session).start});
      if (!closed.summary) return;
      Object.assign(worldProfile, closed.profile);
      infestationRite = closed.summary;
      if (living && closed.summary.credited) living.honor += closed.summary.honor;
      // The Night of the Seeding (doc section 2): the first rite won by the purge sets the campaign flag, once; it closes the entry.
      const reason = (infestationRoomClient() ? infestationRoomWorld()?.outcome?.reason : session.game.core.outcome?.reason) ?? "";
      const flags = worldProfile.infestationCampaignFlagsV1 ?? [];
      if (closed.summary.credited && infestationCampaignQualifiesV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, {result, reason, event: !!infestationEvent, flags})) {
        worldProfile.infestationCampaignFlagsV1 = [...completeInfestationCampaignEntryV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, flags)];
        if (living) { living.log.push(ISLES_INFESTATION_CHRONOLOGY_RULES_V1.campaign.date.label + " : le rite est entré dans la chronologie du clan."); if (living.log.length > 4) living.log.shift(); }
      }
      worldDirty = true;
    };
    let infestationRandom = (seed * 2654435761) >>> 0;
    let infestationAudio = infestation ? new IslesInfestationAudioV1(ISLES_INFESTATION_AUDIO_RULES_V1, () => audio.createSceneAudio() as unknown as InfestationVoiceV1,
      () => { infestationRandom = (Math.imul(infestationRandom, 1664525) + 1013904223) >>> 0; return infestationRandom / 4294967296; }) : null;
    // The populations kept by the profile: the hunts of the earlier games still weigh on the islands.
    if (living && worldProfile?.ecosystemV1) living.vie = createIslesVieFaunaV1(vieRules, worldProfile.ecosystemV1);
    // The zones around the hunter (lot H): those the earlier games left off balance come back from the profile.
    const ecoV2 = createIslesEcosystemeV2(ecoV2Rules, seed, worldProfile?.ecosystemeV2);
    const ecoV2Site = islesEcosystemeSiteFromTilesV2(ecoV2Rules, (x, z) => kindAtV1(map, Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters)));
    const ecoV2Note = (events: readonly IslesEcosystemeEventV2[], near: {x: number; z: number}, note: (text: string) => void) => {
      for (const event of events) if (event.type !== "vide" && event.type !== "retour" || Math.hypot(event.x - near.x, event.z - near.z) <= ecoV2Rules.data.zone.meters * 2) note(event.text);
    };
    // What the islands know of the hunter, and the residents who died, from the earlier games.
    if (living && worldProfile?.residentsV1) living.residents = createIslesVieResidentsV1(worldProfile.residentsV1);
    // The zones that still remember an incident of the earlier games (lot F, islesCivilsMemoireV1).
    if (living && worldProfile?.civilsMemoireV1) living.civilsMemoire = worldProfile.civilsMemoireV1;
    // The rumours the videos of the earlier games left on the islands (IA2, islesRumeursV1).
    if (living && worldProfile?.rumeursV1) living.rumeurs = islesRumeursFromSaveV1(worldProfile.rumeursV1);
    const fieldcraft=createIslesFieldcraftV268({runId:String(seed),modeId:kind,kit:hunter.fieldcraft,persisted:loaded?.profile.fieldcraftV268});
    const support=createIslesHunterSupportV268(hunter.support,actor);
    const supportSpeeds=new Map<string,number>();
    // ISLES-LOT-K (IA10): the kennel hound and the clan member called by function; session only.
    const compagnonsRules=compagnonsJson as unknown as IslesCompagnonsRulesV1,compagnons=createIslesCompagnonsV1();
    const supportTargets=()=>{
      const targets:IslesCompanionTargetV268[]=support.companions.filter(member=>member.status==="active"&&member.health>0).map(member=>({id:member.id,x:member.x,y:member.y,z:member.z,health:member.health,cloaked:false}));
      if(compagnons.chien)targets.push({id:compagnons.chien.id,x:compagnons.chien.x,y:compagnons.chien.y,z:compagnons.chien.z,health:compagnons.chien.pv,cloaked:false,aimHeight:.5});
      if(compagnons.clan)targets.push({id:compagnons.clan.id,x:compagnons.clan.x,y:compagnons.clan.y,z:compagnons.clan.z,health:compagnons.clan.pv,cloaked:compagnons.clan.camoufle});
      const drone=islesReconStateV284(equipment);
      // A drone's y already is its centre; the AI keeps its real bite height.
      if(drone&&drone.health>0&&!["docked","spent","damaged"].includes(drone.phase))targets.push({id:"recon:"+drone.modelId,
        x:drone.x,y:drone.y,z:drone.z,health:drone.health,cloaked:drone.cloaked,aimHeight:0});
      return targets;
    };
    const damageSecondaryTargetV284=(id:string,amount:number)=>{
      const drone=islesReconStateV284(equipment);
      if(drone&&id==="recon:"+drone.modelId)damageIslesReconV284(equipment,amount);
      else if(!damageIslesCompagnonV1(compagnons,id,amount))damageIslesHunterSupportV268(support,id,amount);
    };
    if(match)match.damageSupportV268=damageSecondaryTargetV284;
    if(free)free.damageSupportV268=damageSecondaryTargetV284;
    const pendingField:IslesFieldcraftCommandV268[]=[],pendingSupport:IslesSupportCommandV268[]=[];
    const pendingBiomask:BiomaskCommandV1[]=[];
    biomaskCommandRef.current=command=>{if(!pausedNow)pendingBiomask.push(command);};
    fieldCommandRef.current=command=>{if(!pausedNow)pendingField.push(command);};
    supportCommandRef.current=command=>{if(!pausedNow)pendingSupport.push(command);};
    const markFieldDirty=()=>{if(worldProfile)worldDirty=true;if(free)free.dirty=true;};
    const visibleFragments = (range: number) => !worldProfile || inside ? [] : nearbyAltarFragments(worldProfile.fragments, actor, range);
    const fragmentAtFeet = () => visibleFragments(freeRules.player.interactRange).find(f =>
      Math.abs(heightAtV1(map, ...tileAtV1(map, f.x, f.z)) - actor.y) <= 2);
    // The board of the free hunt of the archipelago: resumed from the profile for the same world and game day.
    let hunt = archipelago ? createIslesHuntBoardV1(seed, islesHuntClockV1(freeRules.clock, freeRules.clock.startHour).day, worldProfile?.archipelagoHunt) : null, huntRadioTick = -1;
    const huntAltar = zoneAt(huntRules.board.altarZone);
    // The bosses of the Hale arc and the commander of the siege (her health set for the room when her fight starts).
    // Mara la Grise joins the bosses (islesGrayhavenBossRulesV1): the engine of islesBossV1 draws and hits her like the others.
    // The Enforcer of the clan too (islesHunterEnforcerBossRulesV1), sent after a Bad Blood.
    const badBloodRules = badBloodJson as unknown as IslesHunterBadBloodRulesV1, enforcerSpec = badBloodRules.effects.enforcer;
    // Reads the fight of Kost or Hale for the costume of the subjective view; never decides anything.
    const bossObserver = createIslesBossObserverV1();
    let bossRules = islesBossRulesWithTacticsV1(islesHunterEnforcerBossRulesV1(islesGrayhavenBossRulesV1(islesStoryBossRulesV2(islesSiegeBossRulesV1(bossesJson as unknown as IslesBossesRulesV1, siegeRules, 1), storyHuntRules), grayCampaign), badBloodRules));
    const bossPoint = (wanted: {zone: string; place?: string; tile?: [number, number]; offset?: [number, number]}) => {
      const {zone, place, tile, offset = [0, 0]} = wanted;
      const center = zoneAt(zone);
      const point = place && tile ? missionPlaceAt(place, tile[0], tile[1]) : center && {x: center.x + offset[0], z: center.z + offset[1]};
      return point && {...point, y: heightAtV1(map, ...tileAtV1(map, point.x, point.z))};
    };
    let worldDirty = false;
    // ISLES-LOT-L (GD3, GD5): the Isles' own equipment, the trades with the neighbouring clans and the ship's wear. The materials are
    // those of the Bible suite (`suite.rewards.materials`); the state is the profile's optional `armurerieV1`.
    let armurerie: IslesArmurerieSaveV1 = normalizeIslesArmurerieV1(worldProfile?.armurerieV1);
    let armurerieKey = "";
    const armurerieCommands: IslesArmurerieCommandV1[] = [];
    armurerieCommandRef.current = command => { armurerieCommands.push(command); };
    const armurerieLegendaires = (livingJson.legendaries as unknown as {id: string; name: string}[]).map(item => ({id: item.id, name: item.name}));
    const armurerieCtx = () => ({rang: worldProfile ? islesReputationV1(worldProfile, freeRules.reputation) : 1, trophees: worldProfile?.trophies ?? [], legendaires: armurerieLegendaires});
    const armurerieKeep = (next: IslesArmurerieSaveV1) => {
      if (next === armurerie) return;
      armurerie = next;
      if (worldProfile) { if (islesArmurerieVideV1(next)) delete worldProfile.armurerieV1; else worldProfile.armurerieV1 = next; worldDirty = true; }
    };
    const armurerieLog = (text: string) => { if (!living || !text) return; living.log.push(text); if (living.log.length > 4) living.log.shift(); };
    /** A flight of the ship: refused while it is grounded, else its wear counted. */
    const armurerieVol = (log: (text: string) => void): boolean => {
      if (!worldProfile) return true;
      const flown = volIslesVaisseauV1(armurerie);
      if (!flown.ok) { log(flown.message); return false; }
      armurerieKeep(flown.state); if (flown.message) log(flown.message);
      return true;
    };
    /** Trophy timing with the worn pieces (GD3: the trophy is taken faster). */
    const armurerieTrophyRules = () => ({...trophyRules, seconds: trophyRules.seconds * islesArmurerieEffetsV1(armurerie).priseTrophee});
    /** An order of the armoury panel: only at a discovered lair (forge, ship's hold and envoys are there). */
    const applyArmurerieCommand = (command: IslesArmurerieCommandV1, log: (text: string) => void) => {
      if (!suite || !worldProfile) return;
      // Parures du rite d'Infestation (lots I1 + I2): no advantage, worn or taken off anywhere, kept by the profile for every mode.
      if (command.type === "parure-porter" || command.type === "parure-retirer") {
        const done = command.type === "parure-porter" ? porterIslesInfestationParureV1(worldProfile.infestationWornV1, islesInfestationCareerOfV1(worldProfile), command.parure)
          : retirerIslesInfestationParureV1(worldProfile.infestationWornV1, command.slot);
        if (done.ok) { if (Object.keys(done.worn).length) worldProfile.infestationWornV1 = done.worn; else delete worldProfile.infestationWornV1; worldDirty = true; }
        log(done.message); return;
      }
      if (!suiteLairHere()) { log("L’armurerie, la forge et les échanges se font au repaire."); return; }
      const materials = suite.rewards.materials, rang = islesReputationV1(worldProfile, freeRules.reputation), jour = Math.floor(worldHour() / 24), R = ISLES_ARMURERIE_RULES_V1;
      const r: {state: IslesArmurerieSaveV1; ok: boolean; message: string; materials?: typeof materials} =
        command.type === "equiper" ? equiperIslesPieceV1(armurerie, R, command.piece)
          : command.type === "retirer" ? retirerIslesPieceV1(armurerie, R, command.emplacement)
            : command.type === "fabriquer" ? fabriquerIslesPieceV1(armurerie, R, materials, command.piece)
              : command.type === "echanger" ? echangerIslesClanV1(armurerie, R, materials, {clan: command.clan, offre: command.offre, jour, rang})
                : command.type === "servir" ? servirIslesClanV1(armurerie, R, materials, {clan: command.clan, service: command.service, rang})
                  : entretenirIslesVaisseauV1(armurerie, R, materials);
      if (r.ok) { armurerieKeep(r.state); if (r.materials) suite = {...suite, rewards: {...suite.rewards, materials: r.materials}}; }
      log(r.message);
    };
    /** ISLES-LOT-D (GD8): seconds of play the in-game seasons count (islesMeteoSaisonsV1), kept by the profile. */
    let saisonSeconds = worldProfile?.saisonsV1?.seconds ?? 0;
    /** ISLES-LOT-N (GD1, GD7, GD9): the thread of the hunt (islesFilDeChasseV1): the three loops, the hunt under way and its
     * time, the arcs born of the hunts. Its arcs are kept by the profile (`filV1`); the rest lasts the session. */
    let fil = createIslesFilV1(worldProfile?.filV1 ?? null);
    const filEvents: IslesFilEvenementV1[] = [], filToldKills = new WeakSet<object>();
    // The systems of the Bible (islesBibleRuntimeV1): scenes, side missions, the clan's judgement, the hunter's standing, season, ship.
    let bible = worldProfile ? createIslesBibleRuntimeV1(worldProfile.bibleV1) : null;
    // The Bible suite (islesBibleSuiteHostV1): created from the profile's `bibleSuiteV1`; a profile without it is an older save.
    let suite: IslesBibleSuiteStateV1 | null = worldProfile && archipelago ? createIslesBibleSuiteV1(worldProfile.bibleSuiteV1, {worldSeed: seed,
      zones: islesBibleSuiteZonesV1(archipelagoJson as unknown as IslesArchipelagoSourceV1, bibleWorld),
      legacy: {reputation: islesReputationV1(worldProfile, freeRules.reputation), missionsDone: worldProfile.missions}, hunters: 1}) : null;
    let suiteOut: IslesBibleSuiteOutV1 | null = null, suiteSaved = "";
    // Thar-Kesh as a rival (islesBadBloodRivalV1): from the profile's `badBloodRivalV1`; the island of the sortie under way, the
    // blows that reached him in the fight under way, his step at 1 Hz. `withRival` adds his skirmish and duel to the bosses.
    let rival = worldProfile && suite ? normalizeIslesBadBloodRivalV1(worldProfile.badBloodRivalV1, badBloodRivalRules, seed ^ 0x0bad) : null;
    let rivalSortie = "", rivalAge = 1, rivalSaved = "";
    const rivalHits = {blade: 0, plasma: 0};
    const withRival = (rules: IslesBossesRulesV1): IslesBossesRulesV1 => rival ? islesBadBloodRivalBossRulesV1(rules, badBloodRivalRules, ISLES_SUITE_HUNTERS_RULES_V1.thar, rival) : rules;
    const suiteUi = createIslesBibleSuiteUiV1();
    // What happened since the last suite step (the Bible block runs at most five times a second; the suite every frame).
    const suiteKills: IslesBibleSuiteKillV1[] = [], suiteVehicles: {x: number; z: number}[] = [];
    // The shake of the camera (islesBibleSuiteFeelV1): trauma from the blows taken and the explosions, read at the render.
    const shakeRules = suiteFeelJson as unknown as IslesSuiteShakeRulesV1;
    let suiteShake = createIslesSuiteShakeV1(), suiteShakeHealth = Number.NaN, suiteShakeAt = 0;
    const suiteShakeSetting = () => suite?.settings.accessibility.effects.shake ?? 0;
    let suiteEffects: {fragments: number; components: number; lairs: string[]; trials: string[]; revealMap: string[]} | null = null;
    let suiteCivil = false, suiteAttacked = false, suiteSpotted = false;
    const suiteCommands: IslesBibleSuiteCommandV1[] = [];
    /** People and animals the suite spawned as non-combatants (targetable false), and children: never a target. */
    const suiteShielded = new Set<string>();
    let suiteCombatForbidden: string | null = null;
    // Islands seen this session (the suite's trials and unlocks), prey refreshed at 4 Hz, blows for the siege and Thar-Kesh,
    // onboarding events, props and vehicles of the suite, its map marks, the bosses it started, the graphics quality.
    const suiteVisited: string[] = [], suitePrey: {id: string; species: string; island: string; x: number; z: number; alive: boolean}[] = [];
    let suitePreyAge = 1, suiteSaveAge = 0;
    const suiteSiegeHits: IslesSuiteSiegeEventV1[] = [], suiteTharHits: {damage: number; weapon: IslesBossWeaponV1}[] = [];
    const suiteOnboardingEvents: IslesOnboardingEventV1[] = [];
    const suiteProps = new Map<string, {id: string; kind: string; type: string; x: number; z: number; label: string}>();
    const suiteMapMarks: IslesMapMark[] = [];
    const suiteBossIds = new Set<string>();
    /** Grayhaven's square (the festival spot of the suite's rules), where the lanterns hang. */
    const suiteSquare = (() => { const spot = ISLES_SUITE_GRAYHAVEN_RULES_V1.feast.spot, c = zoneAt(spot.zone); return c ? {x: c.x + spot.offset[0], z: c.z + spot.offset[1]} : null; })();
    let suiteHudNow: IslesBibleSuiteHudV1 | null = null;
    // Gamepad layer and radial menu of the suite's bindings; what the frame tells the suite's onboarding and its world.
    let suitePad = createIslesSuitePadV1(), suiteRadial: IslesBibleSuiteHudV1["radial"] = null;
    let suiteHurt: string[] = [], suiteRestesHurt = false, suiteRescued = 0, suiteLastPos: {x: number; z: number} | null = null, suiteAlertWas = 0, suiteLevelWas = -1;
    let suiteMaskWas = false, suiteRadioWas = "", suiteWasDown = false;
    /** Event participants to free with G (rescue role), by id, with their label. */
    const suiteRescue = new Map<string, string>();
    /** Health of the suite's vehicles (scavenger trucks of Grayhaven, …) that can be destroyed. */
    const suitePropHealth = new Map<string, number>();
    /** Initial ammunition of the loadout, refilled by a lair's recharge. */
    const suiteAmmoFull: Record<string, number> = {...equipment.ammo} as Record<string, number>;
    /** A lair's recharge: battery and cloak, and the ammunition of the loadout (the plasma caster's included) back to full. */
    const suiteRecharge = () => {
      equipment.energy = equipment.maxEnergy; actor = {...actor, cloakEnergy: equipment.maxEnergy};
      for (const [id, full] of Object.entries(suiteAmmoFull)) { const ammo = equipment.ammo as Record<string, number>; ammo[id] = Math.max(ammo[id] ?? 0, full); }
    };
    /** Whether the suite's keyboard bindings differ from the defaults (then they replace the mode's own mapping). */
    const suiteKeysCustom = () => !!suite && JSON.stringify(suite.settings.bindings.keyboard) !== JSON.stringify(defaultIslesBindingsV1().keyboard);
    /** Kinds of exceptional trophies never offered at Mara's: bosses, their spoils, legendaries. */
    const suiteExceptional = new Set<string>(["kost", "hale-mask", ...Object.keys(bossRules.bosses), ISLES_SUITE_HUNTERS_RULES_V1.thar.id,
      ...(livingJson.legendaries as unknown as {id: string; species: string}[]).map(legend => legend.id)]);
    /** Lairs the ship may serve: those discovered, and those the suite opened (rewards of missions and trials). */
    const suiteShipLairs = () => suiteOut?.openLairs.length ? [...new Set([...(worldProfile?.lairs ?? []), ...suiteOut.openLairs])] : worldProfile?.lairs ?? [];
    /** Lot AK: the ship as the extraction line and the ship key of the grid read it (undefined without the Bible runtime). */
    const grilleVaisseau = (worldSeconds: number) => bible ? {phase: bible.travel.phase, secondes: bible.travel.untilSeconds - worldSeconds, metres: bible.travel.phase === "landed" && bible.travel.pad ? Math.hypot(bible.travel.pad.x - actor.x, bible.travel.pad.z - actor.z) : null,
      destinations: (suiteOut?.shipDestinations.length ? suiteOut.shipDestinations : islesBibleShipDestinationsV1(suiteShipLairs())).map(lair => ({id: lair.id, name: lair.name}))} : undefined;
    const suiteLairNames: Record<string, string> = Object.fromEntries((suiteTravelJson as unknown as {lairs: {id: string; name: string}[]}).lairs.map(lair => [lair.id, lair.name]));
    const suiteFlags = () => bible ? [...islesBibleFlagsV1(bible), ...gray.flags] : gray.flags;
    const suiteStory = () => ({done: worldProfile?.missions ?? {}, flags: suiteFlags(), sentence: gray.sentence === "erase" || gray.sentence === "keep" ? gray.sentence : null,
      honor: worldProfile?.honor ?? 0, traces: gray.traces});
    const suiteOpenIslands = () => archipelagoJson.islands.map(island => island.id).filter(id => islesCordonOpenV1(cordonRules, cordonStage, id));
    /** The discovered lair the hunter stands at (its services and upgrades), or null. */
    const suiteLairHere = () => { const lair = !worldProfile || inside ? null : islesBibleLairAtV1(actor, zoneAt, peopleRules.lairs.radiusMeters);
      return lair && worldProfile?.lairs.includes(lair.id) ? lair.id : null; };
    /** Whether the hunter stands at Mara's stall (1N.4): her market trades only there. */
    const suiteAtStall = () => { const stall = ISLES_SUITE_GRAYHAVEN_RULES_V1.market.spot, c = zoneAt(stall.zone);
      return !inside && !!c && Math.hypot(c.x + stall.offset[0] - actor.x, c.z + stall.offset[1] - actor.z) <= stall.radius; };
    const suitePanelCtx = () => {
      const hours = worldHour(), hourNow = hours % 24;
      return {island: archipelago?.placeAt(actor.x, actor.z)?.islandId || null, lair: suiteLairHere(), discovered: worldProfile?.lairs ?? [], visited: suiteVisited,
        reputation: worldProfile ? islesReputationV1(worldProfile, freeRules.reputation) : 1, hour: hourNow, worldHour: hours,
        night: hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo, weather: living?.weather?.type ?? null, missionsDone: worldProfile?.missions ?? {},
        storyFlags: suiteFlags(), openIslands: suiteOpenIslands(), story: suiteStory(), trophies: worldProfile?.trophies.length ?? 0, lairNames: suiteLairNames,
        islandName: (id: string) => islandNames.get(id) ?? id, atStall: suiteAtStall(),
        tradeable: (worldProfile?.trophies ?? []).filter(trophy => islesSuiteTradeableTrophyV1(trophy, suiteExceptional)).map(trophy => ({id: trophy.id, label: trophy.label + " · " + trophy.place})),
        travel: (suiteOut?.fastTravel ?? []).flatMap(id => { const point = suiteWorld?.points.find(item => item.id === id); return point ? [{id, name: point.name}] : []; })};
    };
    /** A command of the suite's panel, applied at the next frame of the archipelago (lair services, upgrades, market, missions, settings). */
    const applySuiteCommand = (command: IslesBibleSuiteCommandV1, note: (text: string) => void) => {
      if (!suite || !worldProfile || !living) return;
      const lair = suiteLairHere();
      if (command.type === "lairService" && lair) {
        const used = islesBibleSuiteLairServiceV1(suite, lair, command.service, worldProfile.lairs);
        if (used.heal > 0) living.health = Math.max(living.health, armor.maxHealth * used.heal);
        if (used.recharge) suiteRecharge();
        note(used.message);
      } else if (command.type === "lairUpgrade" && lair) {
        const up = upgradeIslesBibleSuiteLairV1(suite, lair, worldProfile.lairs); suite = up.state; note(up.message);
      } else if (command.type === "travel") {
        // A way noted for the ship (fast travel): the same journey as the map's, to the point.
        const point = suiteOut?.fastTravel.includes(command.point) ? suiteWorld?.points.find(item => item.id === command.point) : null;
        if (!point) { note("Cette voie n’est pas encore notée."); return; }
        if (!armurerieVol(note)) return;
        inside = null; const to = landing(point.x, point.z); actor = createIslesActorV1(map, to.x, to.z, cloak); living.riding = null; cling = null;
        bibleEvents.push({type: "travel", zone: point.zone}); note("Le vaisseau vous dépose : " + point.name + ".");
      } else if (command.type === "market") {
        // Only at Mara's stall, with the trophies the player picked (never an exceptional one).
        if (!suiteAtStall()) { note("Mara ne traite qu’à son étal."); return; }
        const given = worldProfile.trophies.filter(trophy => command.trophies.includes(trophy.id) && islesSuiteTradeableTrophyV1(trophy, suiteExceptional));
        const traded = tradeIslesBibleSuiteMarketV1(suite, command.offer, {worldHour: worldHour(), trophies: given.length, story: suiteStory()});
        if (!traded.ok) { note(traded.reason ?? "Échange refusé."); return; }
        if (given.length !== traded.cost) { note("Choisissez exactement " + traded.cost + " trophée(s)."); return; }
        suite = traded.state; worldProfile.trophies = worldProfile.trophies.filter(trophy => !given.includes(trophy));
        const r = traded.reward;
        if (r.honor) { worldProfile.honor = Math.max(0, worldProfile.honor + r.honor); living.honor += r.honor; }
        for (const item of r.items) gray = islesGrayhavenGiveItemV1(gray, {id: item.id, label: item.label, kind: item.id});
        for (const entry of r.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
        if (r.flags.length) bibleEvents.push(...r.flags.map(flag => ({type: "flag" as const, flag})));
        note("Mara · échange conclu (" + traded.cost + " trophée(s)).");
      } else if (command.type === "mission") {
        const started = startIslesBibleSuiteMissionV1(suite, command.id); suite = started.state;
        for (const line of started.lines) suiteUi.queue.push({speaker: line.speaker, text: line.text, gesture: line.gesture ?? null, seconds: line.seconds});
      } else if (command.type === "difficulty") {
        const changed = changeIslesDifficultyV1(suite.settings.difficulty, command.id);
        if (changed.ok) suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, difficulty: changed.choice}); else note(changed.reason ?? "");
      } else if (command.type === "accessibility") suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, accessibility: {...suite.settings.accessibility, ...command.patch}});
      else if (command.type === "onboarding") suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, onboarding: {...suite.settings.onboarding, ...command.patch}});
      else if (command.type === "rebind") {
        const rebound = rebindIslesKeyV1(suite.settings.bindings, command.action, command.code);
        if (rebound.ok) suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, bindings: rebound.bindings}); else note(rebound.message ?? "Touche refusée.");
      } else if (command.type === "resetBindings") suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, bindings: defaultIslesBindingsV1()});
      else if (command.type === "aiDifficulty") {
        // Lot J (IA9): a preset or a slider of the AI, kept in the settings of the suite (islesAiDifficultyV1).
        const ai = command.preset && isIslesAiPresetV1(command.preset) ? islesAiPresetV1(command.preset) : command.slider ? setIslesAiSliderV1(suite.settings.ai, command.slider.id, command.slider.value) : suite.settings.ai;
        suite = setIslesBibleSuiteSettingsV1(suite, {...suite.settings, ai});
      }
      else if (command.type === "quality") { suiteQuality = command.quality; try { window.localStorage.setItem(SUITE_QUALITY_KEY, command.quality); } catch { /* storage closed */ } }
      worldDirty = true;
    };
    suiteCommandRef.current = command => { if (!pausedNow) suiteCommands.push(command); };
    /** Boats (stage « chantier ») and the helicopter (stage « piste ») of the siege under way, with their health, in a row by the stage point. */
    const suiteSiegeVehicles = (): {id: string; kind: string; label: string; x: number; z: number; health: number; max: number}[] => {
      const siege = suite?.siege;
      if (!siege || siege.status !== "running") return [];
      const stage = ISLES_SUITE_SIEGE_RULES_V1.stages[siege.stage], c = zoneAt(stage.zone);
      if (!c) return [];
      const x0 = c.x + stage.offset[0], z0 = c.z + stage.offset[1];
      if (stage.boats) return stage.boats.map((boat, i) => ({id: boat.id, kind: "vedette", label: "Vedette " + (i + 1), x: x0 + (i - 1) * 14, z: z0 + 30,
        health: siege.boats[boat.id]?.state === "moored" || !siege.boats[boat.id] ? siege.boats[boat.id]?.health ?? boat.health : 0, max: boat.health}));
      if (stage.helicopter) return siege.helicopter.state === "down" || siege.helicopter.state === "airborne" ? [] : [{id: "helicoptere", kind: "helicoptere", label: "Hélicoptère de la garnison",
        x: x0, z: z0, health: siege.helicopter.health || stage.helicopter.health, max: stage.helicopter.health}];
      return [];
    };
    let suiteQuality: IslesSuiteQualityV1 = islesSuiteQualityV1((() => { try { return window.localStorage.getItem(SUITE_QUALITY_KEY); } catch { return null; } })());
    // Grayhaven (step B): the campaign I-GH and the gauge of contamination, kept in the sub-document of the Bible.
    let gray = islesGrayhavenFromSaveV1(bible?.kept.grayhaven), contam = islesContaminationFromSaveV1(bible?.kept.contamination);
    let grayHud: IslesBibleHudV1["grayhaven"] = null;
    // The duel with Mara (I-GH-06), the choice it ends on, the judgement of Vash'Tar at the altar, the beasts of the night, and
    // the scrambled biomask of the point zero (islesGrayhavenCampaignV1, islesGrayhavenBeastV1, islesGrayhavenContaminationV1).
    let grayMara: IslesGrayhavenMaraStateV1 | null = null, grayPick: string | null = null, graySentence: IslesGrayhavenSentenceV1 | null = null;
    let grayChoice: NonNullable<IslesBibleHudV1["grayhaven"]>["choice"] = null, grayLines: string[] = [];
    let grayBeasts: IslesGrayhavenBeastStateV1[] = [], grayBeastDay = -1;
    const grayBeastHits: {id: string; damage: number; blade: boolean}[] = [], qaMaraHits: {damage: number; weapon: "blade" | "plasma"; target?: string}[] = [];
    /** ISLES-LOT-S (QA only): kills queued by `qaHuntKill`, told to the hunt of the archipelago on the next frame. */
    const qaHuntKills: {target: string; weapon: "blade" | "plasma"; seen: boolean; person?: string}[] = [];
    /** Story ISLES-LOT-S: the flag of the ending (islesFilDeChasseV1.json, `denouement`) was told to the Bible this session. */
    let longueChasseRaised = false;
    // Blows given to the boss of the moment by the QA hook bossHit (the Enforcer, Hale, Kost).
    const qaBossHits: {damage: number; weapon: "blade" | "plasma"; target: string}[] = [];
    // ISLES-LOT-AO (islesInteractPriorityV1): the priority of G, the damage received by source (a measure), and whether the
    // hunter was carried away from a boss waiting for its choice (a fall, then a rising elsewhere).
    const interactPriorityRules = interactPriorityJson as unknown as IslesInteractPriorityRulesV1, damageLedger = createIslesDamageLedgerV1(interactPriorityRules);
    let bossChoiceCarriedAway = false;
    // The animals, vehicles and things of the side missions (islesBibleAnnexActorsV1), and the blows given to them.
    const annexActorRules = annexActorsJson as unknown as IslesAnnexActorRulesV1;
    let annexActors: IslesAnnexActorV1[] = [];
    const annexHits: {id: string; damage: number; blade: boolean}[] = [];
    let grayScrambled = false, grayBlind = false, grayScramble = {visionOn: true, glitch: 0, minimap: true};
    const bibleEvents: IslesStoryEventV2[] = [], bibleKills: IslesBibleKillV1[] = [], bibleFaults: {kind: string; witnesses: number; place: string}[] = [];
    const bibleCommands: IslesBibleCommandV1[] = [];
    // Lot I (GD10): the style of each kill of the session — stalk, open duel, massacre (islesHonorStyleV1); never saved.
    const honorStyleRules = honorStyleJson as unknown as IslesHonorStyleRulesV1;
    let honorStyle = createIslesHonorStyleMemoryV1();
    // Lot J (GD4): the game over screen while the hunter is down, and the choices made on it; session-only, never saved.
    const gameOverRules = (echecJson as unknown as {gameOver: IslesGameOverRulesV1}).gameOver;
    let gameOver: IslesGameOverStateV1 | null = null;
    /** GD4 (2026-12-15): what the fall must not change, taken when the hunter falls and given back when he rises. */
    let fallSnapshot: IslesFallSnapshotV1<IslesPeopleStateV1["alert"], IslesVieResidentsStateV1["notoriety"]> | null = null;
    const gameOverChoices: IslesGameOverChoiceV1[] = [];
    gameOverCommandRef.current = choice => { gameOverChoices.push(choice); };
    /** Lot J (IA9): the multipliers of the AI difficulty, read from the settings of the suite at one place (islesAiDifficultyV1). */
    const aiMultipliers = () => islesAiMultipliersV1(suite?.settings.ai);
    let bibleCivil = false, bibleHonorSeen = worldProfile?.honor ?? 0, bibleLairAt = -1, bibleSaved = "", bibleAcc = 0;
    bibleCommandRef.current = command => { if (!pausedNow) bibleCommands.push(command); };
    let cling: IslesHunterClingStateV1 | null = null, swim = createIslesHunterSwimV1(swimRules), grapple = createIslesHunterGrappleV1(), swimFactor = 1;
    // Under the surface (B held while swimming): the sight of the humans is multiplied by this (islesHunterSwimGrappleV1).
    let swimExposure = 1;
    let cable = createIslesStoryCableCarV2(cableRules);
    const suiteSetPieces = archipelago ? islesSuiteSetPiecesV1(suiteSetsJson as unknown as IslesSuiteSetsRulesV1, zoneAt, (x, z) => heightAtV1(map, ...tileAtV1(map, x, z))) : [];
    const cableLine = archipelago ? cableRoute?.line ?? islesStoryCableLineV2(cableRules, zoneAt, (x, z) => archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters)).height) : null;
    if (living && worldProfile) {
      worldDirty = restoreIslesBossSpoilsV1(worldProfile, (mission, boss) => {
        const step = missionRules.list.find(item => item.id === mission)?.steps.find(item => item.kind === "boss" && item.boss === boss);
        return step?.kind === "boss" ? bossPoint(step) : null;
      });
      living.trophies = registerIslesBossSpoilKillsV1(worldProfile, living.trophies, bossRules);
    }
    // The cordon of ARGOS: the stage opened (derived from the profile, kept once reached), the island the hunter was on,
    // the sabotage under his hands; the siege: its step, the seconds at it, the helicopters of its waves, the companions' blows.
    const cordonMissionIslands = Object.fromEntries(missionRules.list.map(item => [item.id, item.island]));
    const cordonProgress = () => worldProfile ? islesGrayhavenCordonProgressV1(grayCordon, {reputation: islesReputationV1(worldProfile, freeRules.reputation), missions: worldProfile.missions, lairs: worldProfile.lairs,
      cordon: worldProfile.cordon ?? null, missionIslands: cordonMissionIslands}) : null;
    // In a room, the stage followed is the host's (the eldest, who gives the clock): `cordonOwn` is this hunter's own, kept in his profile.
    let cordonStage = 1, cordonOwn = 1, cordonIsland: string | null = null, sabotage = createIslesCordonSabotageV1();
    let roomCordon: {held: {from: string; stage: number} | null; stage: number | null} = {held: null, stage: null};
    let sabotageNear: {id: string; progress: number; prompt: string} | null = null;
    const sabotagePoints = new Map<string, {x: number; z: number} | null>();
    const sabotagePoint = (id: string) => {
      // Placed by hand in the data (on dry walkable ground); a point missing falls back on the zone's centre, landed.
      if (!sabotagePoints.has(id)) { const rule = cordonRules.sabotages[id], centre = rule ? zoneAt(rule.zone) : null;
        sabotagePoints.set(id, islesCordonSabotagePointV1(cordonRules, id) ?? (centre ? landing(centre.x, centre.z) : null)); }
      return sabotagePoints.get(id) ?? null;
    };
    const cordonUpdate = (note?: (text: string) => void) => {
      const progress = cordonProgress();
      if (!progress || !worldProfile) return;
      const own = islesCordonStageV1(cordonRules, progress).stage;
      if (own > (worldProfile.cordon?.stage ?? 1)) { worldProfile.cordon = islesCordonSaveV1(worldProfile.cordon, {stage: own}); worldDirty = true; }
      cordonOwn = own;
      // The rite of Infestation is held on an island the clan chose: ARGOS's cordon does not close it (nothing is saved of it).
      // The free-hunt event (infestationEvent) is not the rite: the cordon keeps closing islands as in the free hunt.
      const next = infestationCordonStageV1({rite: !!infestationChoice, own, room: realtime?.status === "open" ? roomCordon.stage : null, last: islesCordonLastStageV1(cordonRules)});
      const opened = infestationChoice ? "" : islesCordonOpenedTextV1(cordonRules, cordonStage, next, id => islandNames.get(id) ?? id);
      if (opened && note) note(opened);
      cordonStage = next;
    };
    cordonUpdate();
    let remoteHitLog: Record<string, number[]> = {};
    const remoteBossHits: IslesSiegeRemoteHitV1[] = [];
    const siegeChoppers: {id: string; x: number; z: number; until: number; services: string[]}[] = [];
    const siegeHunters = () => realtime?.status === "open" ? realtime.hunters().length : 1;
    const bossSpoilsNear = () => worldProfile ? visibleIslesBossSpoilsV1(worldProfile, actor, inside?.placeId ?? null) : [];
    const nearbyTrophyBodies = () => living ? [
      ...[...islesPeopleViewV1(living.people), ...islesFaunaViewV1(living.fauna)]
        .filter(item => item.dead && Math.hypot(item.x - actor.x, item.z - actor.z) < 12),
      ...bossSpoilsNear(),
    ] : [];
    const persist = () => {
      biomaskSessionRef.current=exportIslesBiomasksV1(biomask,biomaskInput());
      const profile=worldProfile??free?.profile;if(profile){profile.fieldcraftV268=exportIslesFieldcraftV268(fieldcraft);profile.biomasksV1=biomaskSessionRef.current;}
      if (worldProfile && bible) { const kept = islesBibleRuntimeSaveV1(bible); if (kept) worldProfile.bibleV1 = kept; else delete worldProfile.bibleV1; }
      if (worldProfile && suite) worldProfile.bibleSuiteV1 = islesBibleSuiteSaveV1(suite);
      // Infestation: the game under way is kept for the next session; a finished game is forgotten.
      if (worldProfile && infestation && !infestationEvent && !infestationRoom) {
        if (infestation.game.core.outcome) delete worldProfile.infestationV1;
        else worldProfile.infestationV1 = islesInfestationSessionSaveV1(infestation, Date.now());
      }
      if (worldProfile) { const kept = saveIslesProfileV1(readProfileStorage(), worldProfile); saveNote = kept ? "" : "Progression non enregistrée (stockage local indisponible)."; worldDirty = !kept; lastSave = performance.now(); return kept; }
      if (!free) return true;
      const ok = saveIslesProfileV1(readProfileStorage(), free.profile);
      saveNote = ok ? "" : "Progression non enregistrée (stockage local indisponible).";
      free.dirty = !ok; lastSave = performance.now();return ok;
    };
    saveBeforeExitRef.current=persist;
    const rackSlot=(weapon:IslesReadyWeapon)=>hunter.loadout.weaponIds.findIndex(id=>weapon==="plasma"?id==="plasma-caster":islesMeleeWeaponForV283(equipment,id)===id);
    if(free){const slot=rackSlot(free.profile.readyWeapon);if(slot>=0)equipment.selected=slot as 0|1;}
    prepareAtRack.current = weapon => {
      const slot=rackSlot(weapon);
      if (free && slot>=0 && prepareVerdantWeapon(free, map, weapon)) {
        suspendIslesEquipmentV268(equipment);
        equipment.selected=slot as 0|1;equipment.chargeSeconds=0;equipment.chargeWeapon=null;
        equipment.message=WEAPON_BY_ID[hunter.loadout.weaponIds[equipment.selected]].name+" préparé.";
        audio.playSfx("weapon-switch");persist();
      }
    };
    // The heat sources of Frost Isle, once (islesBossV1).
    const heatSources = islesHeatSourcesV1(bossRules.heat, zoneAt);
    /** The choice over Mara la Grise once she is down (or fallen weapon in hand): the campaign counts the honour and keeps the
     * flags; the world takes the reputation, the fault, the codex and her words (islesGrayhavenCampaignV1). */
    const applyGrayChoice = (effects: IslesGrayhavenEffectsV1) => {
      if (!living || !worldProfile) return;
      bibleEvents.push(...effects.flags.map(flag => ({type: "flag", flag})));
      if (effects.reputation < 0) worldProfile.reputationPenalty = Math.min(9, worldProfile.reputationPenalty - effects.reputation);
      if (effects.fault) worldProfile.faults += 1;
      for (const entry of effects.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
      worldDirty = true;
      for (const text of [effects.text, effects.line ? effects.line.speaker + " : « " + effects.line.text + " »" : undefined]) if (text) { living.log.push(text); if (living.log.length > 4) living.log.shift(); }
    };
    /** The final choice over Hale: honour, reputation, fault, codex and trophies (islesBossV1 gives the effects). */
    const applyBossChoice = (choice: string, effects: IslesBossEffectsV1) => {
      if (!living || !worldProfile) return;
      living.bossChoice = choice;
      bibleEvents.push({type: "choice", boss: living.boss?.boss ?? "hale", choice}, ...effects.flags.map(flag => ({type: "flag", flag})));
      living.honor += effects.honor; worldProfile.honor = Math.max(0, worldProfile.honor + effects.honor);
      if (effects.reputation < 0) worldProfile.reputationPenalty = Math.min(9, worldProfile.reputationPenalty - effects.reputation);
      if (effects.fault) worldProfile.faults += 1;
      for (const entry of effects.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
      if (living.boss) for (const trophy of effects.trophies) {
        if (isIslesBossSpoilKindV1(trophy.kind)) rememberIslesBossSpoilV1(worldProfile, trophy.kind, living.boss);
      }
      living.trophies = registerIslesBossSpoilKillsV1(worldProfile, living.trophies, bossRules);
      worldDirty = true;
      living.log.push(effects.text ?? "Le choix est fait."); if (living.log.length > 4) living.log.shift();
      // The flags of the end of the Hale arc (cordonDown, ironhookEarly…) are kept: leaving Hale to ARGOS drops the cordon.
      if (effects.flags.length) {
        worldProfile.cordon = islesCordonSaveV1(worldProfile.cordon, {flags: effects.flags});
        cordonUpdate(text => { living.log.push(text); if (living.log.length > 4) living.log.shift(); });
      }
    };
    if (world && mapRef.current) drawIslandMap(mapRef.current, map, 2);
    // The whole archipelago is drawn once, from one tile in forty (about 600 × 615 points).
    const mapTimer = archipelago && mapRef.current ? window.setTimeout(() => { if (mapRef.current) drawIslandMap(mapRef.current, map, 40, (tx, tz) => archipelago.tileAt(tx, tz).kind, archipelago.surfaceDepth); }, 300) : 0;
    // The mode's sounds: nothing plays before a key or a click (islesAudioEngineV1).
    const sound = new IslesAudioV1(audioRules, audioMix);
    const gesture = () => {sound.gesture();void audio.unlock();};
    canvas.addEventListener("pointerdown", gesture);
    let surround = {water: 0, forest: 0, built: 0}, surroundAt = -1;
    const keys = new Set<string>(), pressed = new Set<string>();
    const keyboardCodes=new Map<string,readonly string[]>();
    let gamepadCodes=new Set<string>(),gamepadNeedsNeutral=true,gamepadPauseWasHeld=false;
    // ISLES-FINITIONS-IA-HUD: the drawers on the LB layer of the pad (islesHudPadV2).
    let hudPadState=createIslesHudPadV2();
    let rotation = 0, zoom = cameraTuning.defaultZoom, yaw = viewBasisV1(0, cameraTuning).yaw, zoomShown = cameraTuning.zoomHalfHeights[zoom];
    let fpsControl=createIslesFpsControlV1(),fpsAim:ReturnType<typeof aimIslesFpsV1>|null=null,lastFpsAttack=-100,fpsReticle:{x:number;y:number}|null=null;
    let fpsHud:FpsBiomaskHudFrameV1|null=null;
    let fpsPlasmaLock:IslesFpsPlasmaLockV1|null=null,fpsFirePoint:{x:number;y:number;z:number}|null=null;
    let fpsTargetingPose:FpsTargetingPoseV1|null=null,fpsHands:FpsHandsFrameV1|null=null;
    let fpsHeldSlot:"weapon"|0|1="weapon",fpsGearReceipt:FpsGearReceipt|null=null;
    let fpsFiredReceipt:{id:typeof hunter.loadout.weaponIds[number];modelId?:string;startedAt:number}|null=null;
    let fpsHumanContactAt=-Infinity;
    queueMicrotask(()=>{setPresentation("isometric");setFpsHeldObject("weapon");});
    const lookFps=(right:number,up:number)=>{fpsControl=lookIslesFpsV1(fpsControl,right,up,canvas.clientWidth/Math.max(1,canvas.clientHeight));};
    const fpsImages=new Map<string,HTMLImageElement>();
    // A session keeps its appearance. Warm every authored state of a model once,
    // including the folded pose, without enumerating the catalogue on every draw.
    const preparedFpsItems=new Set<string>();
    const fpsContext=()=>({riding:!!living?.riding,networked:!!room||!!localNetRoom,unavailable:health()<=0,placeId:inside?.placeId??null});
    const updateFpsControl=(next:typeof fpsControl)=>{const changed=next.mode!==fpsControl.mode;fpsControl=next;if(changed)setPresentation(next.mode);};
    const fpsFrame=(nightFactor=0):FpsHandsFrameV1=>{
      const selected=hunter.loadout.weaponIds[equipment.selected],swing=currentHuntMeleeAttack(equipment.melee);
      const duration=swing?swing.startupSeconds+swing.activeSeconds+swing.recoverySeconds:0;
      const elapsed=!swing?0:equipment.melee.phase==="startup"?swing.startupSeconds-equipment.melee.phaseRemainingSeconds
        :equipment.melee.phase==="active"?swing.startupSeconds+swing.activeSeconds-equipment.melee.phaseRemainingSeconds:duration-equipment.melee.phaseRemainingSeconds;
      const weaponId=swing&&equipment.melee.profile?equipment.melee.profile.weaponId as typeof selected:selected;
      const modelId=swing?islesFpsMeleeModelV1(weaponId,equipment.melee.profile?.modelId):selectedProducedArsenal(hunter.appearance,weaponId)?.id;
      const gearPose=swing?null:islesFpsGearPoseV1(fpsHeldSlot==="weapon"?undefined:hunter.loadout.gearIds[fpsHeldSlot],
        equipment.charges,fpsGearReceipt,seconds);
      const heldGear=gearPose?.id;
      const mechanism=modelId?equipment.weaponMechanics?.models[modelId]:undefined;
      // Match the island character rig: the native wrist blades only extend
      // during the accepted melee sequence. Model-specific deployment stays authoritative.
      const extension=mechanism?.deployment??(weaponId==="wristblades"&&!swing?0:1);
      let activeItem:FpsActiveItemV1=heldGear?{kind:"gear",id:heldGear,modelId:selectedProducedArsenal(hunter.appearance,heldGear)?.id}
        :{kind:"weapon",id:weaponId,modelId};
      if(activeItem.kind==="weapon"){
        const available=resolveFpsArsenalItemV1(activeItem,hunter.appearance)?.availableStates??[];
        const fired=fpsFiredReceipt?.id===weaponId&&seconds-fpsFiredReceipt.startedAt<.5;
        const state=weaponId==="wristblades"||weaponId==="combistick"||weaponId==="sword"?(extension<.5?"folded":"extended")
          :weaponId==="whip"?(swing?"extended":"coiled"):weaponId==="wrist-shield"?((equipment.weaponMechanics?.shieldRemainingSeconds??0)>0?"default":"folded")
          :weaponId==="wrist-gauntlet"&&fired?"deployed":undefined;
        if(state&&available.includes(state))activeItem={...activeItem,state};
      }
      // Share the scene clock. A short reflection follows an accepted luminous
      // action or a weather flash, never a pending input or an animation loop.
      const timedGesture=weaponId==="yautja-bow"||modelId==="oni-chain-whip-phg";
      const sinceRelease=fpsFiredReceipt?.id===weaponId&&fpsFiredReceipt.modelId===modelId
        ?seconds-fpsFiredReceipt.startedAt:Infinity;
      const rangedGesture=!reducedMotion&&sinceRelease>=0&&sinceRelease<.5?Math.max(.001,sinceRelease/.5):0;
      const shotLight=fpsFiredReceipt&&["plasma-caster","wrist-cannon","energy-rifle"].includes(fpsFiredReceipt.id)
        ?Math.max(0,1-(seconds-fpsFiredReceipt.startedAt)/.18):0;
      const lightning=living?.weather&&!inside&&islesLightningAtV1(living.weather,worldHour(),seed);
      return {appearance:hunter.appearance,weaponId,modelId,seconds,
        shotAge:heldGear==="netgun"&&gearPose?.attack&&fpsGearReceipt?.id===heldGear
          ?seconds-fpsGearReceipt.startedAt:!heldGear&&!swing&&rangedGesture?sinceRelease:undefined,
        weaponHeat:heldGear||swing?0:islesWeaponModelIdV283(equipment,weaponId)
          ?islesWeaponHeatV283(equipment,weaponId).heat/100:weaponId==="plasma-caster"?equipment.heat/freeRules.player.plasmaOverheat:0,
        surface:islesHandSurfaceV1({health:health(),maxHealth:armor.maxHealth,reducedMotion,reducedGore:hunter.settings.reducedGore,
          climate:living?.weather?.type??(match?.rain?"pluie":match?.fog?"brouillard":"clair"),sheltered:!!inside,
          swimming:actor.swimming,wading:actor.wading,secondsSinceContact:seconds-fpsHumanContactAt}),
        illumination:{night:Math.max(0,Math.min(1,nightFactor)),flash:reducedMotion?0:lightning?1:Math.min(1,shotLight)},
        stabilizer:{modelId:equipment.weaponMechanics?.stabilizerModelId??null,
          remainingSeconds:equipment.weaponMechanics?.stabilizerRemainingSeconds??0},
        immersion:fpsImmersionV1({health:health(),islesHealing:equipment.healRemaining,reducedMotion,
          rites:fieldcraft.rites,duration:riteOperationSecondsV77}),
        medicalAction:equipment.healRemaining>0&&Number.isFinite(equipment.healRemaining)?{kind:"medicomp",phase:"apply",
          progress:Math.max(0,Math.min(1,1-equipment.healRemaining/2))}:null,
        attack:gearPose?gearPose.attack
          :swing&&duration>0?Math.max(.001,Math.min(1,elapsed/duration))
          :timedGesture?rangedGesture:seconds-lastFpsAttack<.5?Math.max(.001,(seconds-lastFpsAttack)/.5):0,
        charge:heldGear?0:weaponModelChargeRatio(weaponId,equipment.chargeSeconds,modelId),bladeExtension:extension,cloaked:actor.cloaked,activeItem,
        held:gearPose?gearPose.held:!["combistick","smart-disc","shuriken"].includes(weaponId)||(equipment.ammo[weaponId]??1)>0,
        vanishingPoint:{x:.5,y:.5}};
    };
    const fpsImage=(src:string)=>{let image=fpsImages.get(src);if(!image){image=new Image();image.decoding="async";image.src=src;fpsImages.set(src,image);}return image.complete&&image.naturalWidth>0?image:null;};
    for(const id of hunter.loadout.gearIds)fpsArsenalAssetPathsV1({kind:"gear",id},hunter.appearance,{allStates:true}).forEach(fpsImage);
    fpsHeldObjectRef.current=slot=>{
      if(pausedNow||slot!=="weapon"&&!hunter.loadout.gearIds[slot])return;
      fpsHeldSlot=slot;setFpsHeldObject(slot);fpsGearReceipt=null;fpsPlasmaLock=null;fpsFirePoint=fpsAim?.point??null;
      equipment.chargeSeconds=0;equipment.chargeWeapon=null;keys.delete("KeyF");keys.delete("Digit9");keys.delete("Digit0");
      mouseAttack=null;
    };
    let lead = {x: 0, z: 0}, thermal = false, frames = 0, fps = 0, fpsAt = performance.now(), lastHud = 0, publishedSlot = equipment.selected;
    let acc = 0, last = performance.now(), stopped = false, seconds = 0;
    const frameSchedulerV277 = createIslesFrameSchedulerV277();
    const localHandshakeV277 = localNetRoom ? createIslesLocalHandshakeV277(
      () => { if (!stopped) localNet = createIslesNetClientV1(localNetRoom.url, localNetRoom.name, () => onRemoteChange()); },
      () => { if (!stopped) frameSchedulerV277.schedule(frame); },
    ) : null;
    /** Lot R, QA only (window.__islesV1.missionKillPrey / missionKillTarget): kills told to the mission under way at the next step,
     * and the missions found at a cue. */
    const qaMissionPrey: {species: string; weapon: "blade" | "plasma"}[] = [], qaMissionKills: {target: boolean; weapon: "blade" | "plasma"}[] = [];
    const qaMissionLog: string[] = [];
    /** Lot W, QA only (window.__islesV1.missionKillLegendary): legendaries told taken to the mission under way at the next step. */
    const qaMissionLegend: {id: string; weapon: "blade" | "plasma"}[] = [];
    /** QA only (window.__islesV1.forceWeather): a weather type imposed on the surface, null for the natural one. */
    let qaWeather: string | null = null;
    // ISLES-LOT-D (LD8, GD8): the weather rules of the season under way (rebuilt when it changes) and the ground of the
    // island under the hunter, drawn from its last blocks of weather (kept per island, season and block).
    const saisonsRules = meteoSaisonsJson as unknown as IslesMeteoSaisonsRulesV1;
    /** Lot R (LD10): the cues of the missions to find on the island under the hunter, within reach of the Bio-mask, nearest first. */
    const missionCuesNear = () => {
      if (!living || !worldProfile || !archipelago) return [];
      const islandHere = archipelago.placeAt(actor.x, actor.z)?.islandId ?? "", reach = missionRules.discovery?.cueMeters ?? 140;
      // The cordon of ARGOS closes islands (islesCordonMissionsV1): no cue there, as no mission starts there.
      return islesMissionCuesV1(islesCordonMissionsV1(cordonRules, missionRules, cordonStage, null), islesReputationV1(worldProfile, freeRules.reputation), worldProfile.missions, islandHere, zoneAt,
        living.weather?.type ?? null, islesSaisonAtV1(saisonsRules, saisonSeconds).id)
        .map(cue => ({...cue, d: Math.hypot(cue.x - actor.x, cue.z - actor.z)})).filter(cue => cue.d <= reach).sort((a, b) => a.d - b.d);
    };
    let saisonId = "", saisonWeatherRules: IslesWeatherRulesV1 = weatherRules;
    let solKey = "", solTypes: string[] = [], sol: IslesSolV1 = {wetness: 0, snow: 0};
    let solEffet: IslesSolEffetV1 = {state: "sec", moveFactor: 1, trackSurface: undefined, label: ""};
    // Infestation: the hour and the weather chosen in the menu (the weather holds for the game, as the QA hook does).
    if (infestation) { qaWeather = infestation.settings.weather; seconds += (((infestation.settings.hour - freeRules.clock.startHour) % 24) + 24) % 24 * freeRules.clock.realSecondsPerHour; }
    // Recipe and measure only (ISLES-VIE-B): the cordon of ARGOS stays quiet, so that the army does not end the hunter.
    let qaQuietCordon = false;

    // Network arrivals must not wait for simulation or drawing to try a fresh
    // voice. Rendering shares this exact projection for spatial updates/expiry.
    // Always supply every visible peer: the audio owner releases missing slots.
    const refreshRemoteAudio=()=>{
      const peerNow=performance.now(),audioPeers:(IslesRemoteAudioPeerV270&IslesRemoteBiomaskPeerV4&{state:IslesRemoteHunterInputV269["state"]})[]=[];
      if(stopped)return{peerNow,audioPeers};
      for(const other of realtime?.remotes(peerNow).slice(0,5)??[]){
        if(other.state.inside!==(inside?.placeId??null))continue;
        audioPeers.push({id:other.id,state:other.state,presentation:realtime!.presentation(other.id,peerNow),vocal:realtime!.vocal(other.id,peerNow),biomaskSfx:realtime!.biomaskSfx(other.id,peerNow)});
      }
      for(const other of localNet?.view(ISLES_REALTIME_TIMING_V1.viewDelayMs).players.slice(0,7)??[]){
        audioPeers.push({id:other.id,state:other,presentation:localNet!.presentation(other.id,peerNow),vocal:localNet!.vocal(other.id,peerNow),biomaskSfx:localNet!.biomaskSfx(other.id,peerNow)});
      }
      remoteAudio.update({nowMs:peerNow,listener:{x:actor.x,y:actor.y,z:actor.z,yaw},peers:audioPeers,paused:pausedNow,hidden:document.hidden});
      remoteMaskAudio.update({nowMs:peerNow,world:biomask.world,listener:{x:actor.x,y:actor.y,z:actor.z,yaw},peers:audioPeers,paused:pausedNow,hidden:document.hidden});
      localGroundMaskAudio.update({x:actor.x,y:actor.y,z:actor.z,yaw},pausedNow||document.hidden);
      return{peerNow,audioPeers};
    };
    onRemoteChange=()=>{refreshRemoteAudio();localHandshakeV277?.statusChanged(localNet?.status);};
    refreshRemoteAudio();

    const setPause=(next:boolean)=>{
      pausedNow=next;keys.clear();pressed.clear();keyboardCodes.clear();gamepadCodes.clear();gamepadNeedsNeutral=true;acc=0;last=performance.now();
      leap=suspendPredatorLeap(leap);suspendIslesEquipmentV268(equipment);faceCue=null;
      stopNetworkVocal();stopNetworkBiomaskSfx();remoteAudio.suspend();remoteMaskAudio.suspend();localGroundMaskAudio.stop();maskOptics.clear();maskFlashAt=-100;
      holdToggles=stepHoldTogglesV112(holdToggles,{up:false,aim:false},true);gripDirection=null;aiming=false;aimTarget=undefined;
      pendingField.length=0;pendingSupport.length=0;pendingBiomask.length=0;pendingRecon=undefined;plasmaLock=null;
      audio.setPaused(next);sound.setPaused(next);setPaused(next);
      // The loops of the infestation (hive, seeder) stop with the pause and start again on resume, even without moving.
      infestationAudio?.setPaused(next);
      lookPointer=null;mouseAttack=null;mouseAim=false;
      if(next&&document.pointerLockElement===canvas)document.exitPointerLock();
      if(!next){sound.gesture();void audio.unlock();canvas.focus({preventScroll:true});}
    };
    pauseRef.current=setPause;
    presentationRef.current=mode=>{
      if(trainer&&mode!=="isometric"){const notice=trainer.viewNotice;equipment.message=notice;setHud(value=>value?{...value,notice}:value);return;}
      const selected=selectIslesPresentationV1(fpsControl,mode,actor,fpsContext());
      if(selected.reason){equipment.message=selected.reason;setHud(value=>value?{...value,notice:selected.reason!}:value);return;}
      updateFpsControl(selected.state);fpsAim=null;fpsPlasmaLock=null;fpsFirePoint=null;fpsTargetingPose=null;
      if(selected.state.mode==="isometric"){clearFpsGripV1(equipment);fpsHeldSlot="weapon";fpsGearReceipt=null;setFpsHeldObject("weapon");}
      if(document.pointerLockElement===canvas)document.exitPointerLock();
      if(!pausedNow)setPause(true);
    };
    lockPointerRef.current=()=>{if(fpsControl.mode!=="isometric"&&!pausedNow){canvas.focus({preventScroll:true});void canvas.requestPointerLock?.()?.catch(()=>{equipment.message="Visée souris indisponible : utilisez le glissement ou les flèches.";});}};
    const pressCode=(code:string,shift=false)=>{
      if(code==="Escape"){setPause(!pausedNow);return;}
      if(pausedNow)return;
      if(keys.has(code))return;
      // A running asymmetric match takes its keys first (a human player has no cloak, leap nor plasma).
      if(asymKey(code))return;
      if(trainer&&!trainer.allowsKey(code))return;
      keys.add(code);pressed.add(code);sound.gesture();void audio.unlock();
      if(suite&&(code==="KeyR"||code==="KeyV"))suiteOnboardingEvents.push({type:code==="KeyR"?"rotate":"zoom"});
      if(code==="KeyR"){if(fpsControl.mode==="isometric")rotation=(rotation+(shift?3:1))%4;else lookFps(shift?-Math.PI/2:Math.PI/2,0);}
      if(code==="KeyV"){if(fpsControl.mode==="isometric")zoom=(zoom+1)%cameraTuning.zoomHalfHeights.length;else if(maskWorn){fpsControl={...fpsControl,zoom:fpsControl.zoom===1?2:fpsControl.zoom===2?4:1};lookFps(0,0);}}
      if(code==="KeyM"&&(world||archipelago))setMapOpen(open=>!open);
      if(code==="KeyI")setFieldOpen(open=>!open);
      if(code==="KeyQ"){if(shift)pendingSupport.push({type:"convoquer",fonction:null});else setSupportOpen(open=>!open);}
      if(realtime&&/^Digit[1-8]$/.test(code))say(Number(code.slice(5))-1);
    };
    commandRef.current=(code,down,focusOnRelease=true)=>{if(down)pressCode(code);else{keys.delete(code);if(focusOnRelease)canvas.focus({preventScroll:true});}};
    const down=(event:KeyboardEvent)=>{
      if((event.target as HTMLElement)?.closest?.("input,textarea,select,summary,a"))return;
      // The suite's bindings replace the mode's mapping once the player changed them (Réglages of the Bible panel).
      const codes=suite&&suiteKeysCustom()?islesKeyboardLogicalCodesV1(event.code,suite.settings.bindings):islesKeyboardCodesV268(event.code,hunter.settings.controlBindings);
      if(codes.includes("Escape")){event.preventDefault();if(!event.repeat)pressCode("Escape");return;}
      if((event.target as HTMLElement)?.closest?.("button")||event.repeat)return;
      if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.code))event.preventDefault();
      keyboardCodes.set(event.code,codes);
      for(const code of codes)pressCode(code,event.shiftKey);
    };
    const up=(event:KeyboardEvent)=>{
      for(const code of keyboardCodes.get(event.code)??[])if(!gamepadCodes.has(code))keys.delete(code);
      keyboardCodes.delete(event.code);
    };
    const pollGamepad=(lookDelta:number)=>{
      let pad:Gamepad|null=null;
      try{pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected)??null;}catch{/* Unsupported browser. */}
      const hudPad=stepIslesHudPadV2(hudPadState,pad,lookDelta);hudPadState=hudPad.state;
      if(hudPad.command&&!pausedNow){const command=hudPad.command;setHudDrawer(open=>islesHudPadDrawerV2(open,command));}
      pad=hudPad.pad as Gamepad|null;
      // In the archipelago: the player's own pad (hunt accessibility) until the suite's pad bindings are edited, plus the suite's
      // LB layer and radial menu for the actions without a button; once edited, the suite's bindings (islesBibleSuitePadV1).
      let codes:Set<string>;
      if(suite){const stepped=stepIslesSuitePadV1(suitePad,pad,suite.settings.bindings,hunter.settings.huntAccessibility,lookDelta);suitePad=stepped.state;codes=stepped.codes;
        suiteRadial=stepped.radial?{entries:stepped.radial.entries.map(entry=>ISLES_ACTIONS_V1.find(action=>action.id===entry.action)?.label??entry.action),pick:stepped.radial.pick}:null;}
      else codes=islesGamepadCodesV268(pad,hunter.settings.huntAccessibility);
      const pauseHeld=codes.has("Escape");
      if(pauseHeld&&!gamepadPauseWasHeld){if(hudDrawerRef.current&&!pausedNow)setHudDrawer(null);else setPause(!pausedNow);}
      gamepadPauseWasHeld=pauseHeld;codes.delete("Escape");
      if(pausedNow||gamepadNeedsNeutral){
        if(!pauseHeld&&codes.size===0&&(fpsControl.mode==="isometric"||!pad||Math.abs(pad.axes[2]??0)<=.18&&Math.abs(pad.axes[3]??0)<=.18))gamepadNeedsNeutral=false;
        return;
      }
      if(pad)fpsControl=islesFpsStickLookV1(fpsControl,pad.axes,lookDelta,canvas.clientWidth/Math.max(1,canvas.clientHeight));
      for(const code of gamepadCodes)if(!codes.has(code)&&![...keyboardCodes.values()].some(list=>list.includes(code)))keys.delete(code);
      for(const code of codes)if(!gamepadCodes.has(code))pressCode(code);
      gamepadCodes=codes;
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      if(fpsControl.mode!=="isometric"){if(!pausedNow&&maskWorn){fpsControl={...fpsControl,zoom:event.deltaY>0?(fpsControl.zoom===4?2:1):(fpsControl.zoom===1?2:4)};lookFps(0,0);}}
      else { zoom = Math.min(cameraTuning.zoomHalfHeights.length - 1, Math.max(0, zoom + (event.deltaY > 0 ? 1 : -1))); if (suite) suiteOnboardingEvents.push({type: "zoom"}); }
    };
    let lookPointer:{id:number;x:number;y:number}|null=null,mouseAttack:string|null=null,mouseAim=false,pointerWasLocked=false;
    const primaryCode=()=>fpsHeldSlot!=="weapon"?(fpsHeldSlot===0?"Digit9":"Digit0")
      :WEAPON_BY_ID[hunter.loadout.weaponIds[equipment.selected]].attackType==="melee"?"KeyE":"KeyF";
    const pointerDown=(event:PointerEvent)=>{
      if(fpsControl.mode==="isometric"||pausedNow)return;
      event.preventDefault();canvas.focus({preventScroll:true});
      if(event.pointerType==="touch"){lookPointer={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);}
      else if(event.button===0){mouseAttack=primaryCode();pressCode(mouseAttack);}
      else if(event.button===2){mouseAim=true;pressCode("KeyK");}
    };
    const pointerMove=(event:PointerEvent)=>{
      if(fpsControl.mode==="isometric"||pausedNow)return;
      if(document.pointerLockElement===canvas){lookFps(event.movementX*.0024,-event.movementY*.0024);return;}
      if(lookPointer?.id===event.pointerId){lookFps((event.clientX-lookPointer.x)/Math.max(1,canvas.clientWidth)*2.8,-(event.clientY-lookPointer.y)/Math.max(1,canvas.clientHeight)*2);lookPointer={id:event.pointerId,x:event.clientX,y:event.clientY};}
    };
    const pointerUp=(event:PointerEvent)=>{if(mouseAttack){keys.delete(mouseAttack);mouseAttack=null;}if(mouseAim){keys.delete("KeyK");mouseAim=false;}if(lookPointer?.id===event.pointerId)lookPointer=null;if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);};
    const contextMenu=(event:Event)=>{if(fpsControl.mode!=="isometric")event.preventDefault();};
    const pointerLockChange=()=>{const locked=document.pointerLockElement===canvas;if(pointerWasLocked&&!locked&&!pausedNow)setPause(true);pointerWasLocked=locked;};
    document.addEventListener("pointerlockchange",pointerLockChange);
    canvas.addEventListener("pointerdown",pointerDown);window.addEventListener("pointermove",pointerMove);window.addEventListener("pointerup",pointerUp);canvas.addEventListener("pointercancel",pointerUp);canvas.addEventListener("contextmenu",contextMenu);
    const blur = () => setPause(true);
    const visibility=()=>{if(document.hidden)setPause(true);};
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    canvas.addEventListener("wheel", wheel, {passive: false});
    const resize = () => {scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio || 1);lookFps(0,0);};
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    canvas.focus({preventScroll: true});

    const held = (...codes: string[]) => codes.some(code => keys.has(code));
    const once = (code: string) => pressed.has(code);
    // The sea bed under the hunter (islesVieSeaV1), kept per tile: the dive goes down to it and the HUD reads it.
    const seabedRules = natureJson.seabed as unknown as IslesTerrainSeabedRulesV1, seaCells = new Map<number, IslesTerrainSeaCellV1>();
    // The wrecks the HUD names, lying on the drawn bed (at most ISLES_VIE_DRAWN_DEPTH_V1 down): a hull and its deckhouse, a
    // fuselage and its wings, the legs and deck of a platform jacket. Volumes in the length, bearing and depth of the data.
    // A wreck whose place on the plan the generated world has made land (a quay, a town) is not drawn.
    const wreckParts = archipelago ? islesTerrainWrecksV1(seabedRules, (archipelagoJson as {scale: number}).scale).filter(wreck => archipelago.tileAt(...tileAtV1(map, wreck.x, wreck.z)).kind === "water").flatMap(wreck => {
      const yaw = islesCellHashV1(Math.round(wreck.x), Math.round(wreck.z), 5) * Math.PI * 2, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const bed = -Math.min(wreck.depth, ISLES_VIE_DRAWN_DEPTH_V1), L = wreck.lengthMeters, beam = Math.max(2.4, L / 6.5);
      const part = (n: number, ahead: number, right: number, up: number, size: [number, number, number], color: string) =>
        ({id: "epave:" + wreck.id + ":" + n, x: wreck.x + fx * ahead + rx * right, z: wreck.z + fz * ahead + rz * right, y: bed + up, yaw, size, color});
      if (wreck.kind === "avion") return [part(0, 0, 0, 0, [L, 1.6, 1.6], "#7d8378"), part(1, L * 0.08, 0, 0.5, [1.8, L * 1.05, 0.25], "#6e756c"), part(2, -L * 0.42, 0, 0.5, [0.9, L * 0.35, 1.6], "#6e756c")];
      if (wreck.kind === "structure de plateforme") return [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, r], n) => part(n, a * L / 3, r * L / 3, 0, [1.2, 1.2, 9], "#5c5348"))
        .concat([part(4, 0, 0, 7, [L * 0.8, L * 0.8, 0.6], "#4f483f")]);
      const rust = wreck.kind === "baleinière en bois" || wreck.kind === "navire antique" ? "#5a4632" : wreck.kind === "sous-marin" ? "#3a4146" : "#6a4a36";
      const hull = Math.max(1.6, Math.min(5, L / 12));
      return [part(0, 0, 0, 0, [L, beam, hull], rust), part(1, wreck.kind === "barge" ? 0 : -L * 0.28, 0, hull, [Math.max(2, L * (wreck.kind === "sous-marin" ? 0.12 : 0.18)), beam * 0.7, Math.max(1.2, hull * 0.8)], "#4e4136")];
    }) : [];
    const seaCellUnder = (x: number, z: number): IslesTerrainSeaCellV1 | null => {
      if (!archipelago) return null;
      const [tx, tz] = tileAtV1(map, x, z), key = tz * map.width + tx;
      let cell = seaCells.get(key);
      if (!cell) {
        if (seaCells.size > 4096) seaCells.clear();
        const sample = (a: number, b: number) => archipelago.tileAt(a, b), scale = (archipelagoJson as {scale: number}).scale;
        // Within 192 m of the shore, the bed of the tile; further out, that of its block of 8 × 8 tiles, read out to 960 m
        // from the shore so it keeps descending over the shelf (one long look per block, not per stroke).
        if (islesVieShoreMetersV1(sample, tx, tz, map.tileMeters) < ISLES_VIE_SHORE_REACH_V1 * map.tileMeters) cell = islesVieSeaCellV1(seabedRules, sample, tx, tz, map.tileMeters, scale);
        else {
          const block = -1 - ((tz >> 3) * map.width + (tx >> 3));
          cell = seaCells.get(block) ?? islesVieSeaCellV1(seabedRules, sample, (tx & ~7) + 4, (tz & ~7) + 4, map.tileMeters, scale, ISLES_VIE_FAR_REACH_V1);
          seaCells.set(block, cell);
        }
        seaCells.set(key, cell);
      }
      return cell;
    };
    const diveReading = () => {
      const depth = actor.diveDepth ?? 0, cell = actor.swimming && depth > 0.2 ? seaCellUnder(actor.x, actor.z) : null;
      return cell ? islesVieDiveReadingV1(seabedRules, cell, Math.max(0, -actor.y), worldHour() % 24) : null;
    };
    const moveInput = () => {
      const fps=fpsControl.mode!=="isometric";
      const ix = (held("KeyD",...(fps?[]:["ArrowRight"])) ? 1 : 0) - (held("KeyA",...(fps?[]:["ArrowLeft"])) ? 1 : 0);
      const iy = (held("KeyW",...(fps?[]:["ArrowUp"])) ? 1 : 0) - (held("KeyS",...(fps?[]:["ArrowDown"])) ? 1 : 0);
      const length = Math.hypot(ix, iy) || 1;
      if(fps)lookFps(((held("ArrowRight")?1:0)-(held("ArrowLeft")?1:0))*SIM_DT*1.6,((held("ArrowUp")?1:0)-(held("ArrowDown")?1:0))*SIM_DT*1.3);
      const move = fps?islesFirstPersonMoveV1(ix/length,iy/length,fpsControl.yaw):screenToWorldMoveV1(ix / length, iy / length, viewBasisV1(rotation, cameraTuning));
      const fixed=fpsControl.mode==="fps-fixed";
      // Space held while swimming dives towards the sea bed (ISLES-VIE-B); on land it is the jump alone.
      const bed=actor.swimming?seaCellUnder(actor.x,actor.z):null;
      return {moveX:fixed?0:move.x,moveZ:fixed?0:move.z,run:!fixed&&held("ShiftLeft", "ShiftRight")&&equipment.stamina>0,jump:!fixed&&once("Space"),cloak:once("KeyC"),
        ...(bed?{dive:!fixed&&held("Space"),diveFloor:-Math.min(bed.depth,ISLES_VIE_DRAWN_DEPTH_V1)+ISLES_VIE_DIVE_CLEARANCE_V1}:{})} as IslesMoveInputV1;
    };

    const health=()=>match?match.yautja.health:free?free.player.health:living?living.health:armor.maxHealth;
    const setHealth=(value:number)=>{if(match)match.yautja.health=value;else if(free)free.player.health=value;else if(living)living.health=value;};
    const subjectMass={beast:new Map<string,Map<string,number>>(),other:new Map<string,Map<string,number>>()};
    // The free world's subjects are collected again only when one of the states they are read from changes (those states
    // are replaced, never changed in place): the list was rebuilt several times per step (ISLES-VIE-B, measured).
    let subjectsMemo:{key:unknown[];entries:ReturnType<typeof collectIslesSubjectsV268>}|null=null;
    const collectSubjects=()=>{
      // The reverse and free hunts change their bodies in place: their lists are always collected afresh.
      if(match||free)return collectIslesSubjectsV268({map,match,reverseRules:rules,free,freeRules,people:living?.people,peopleRules,fauna:living?.fauna,faunaModels:livingJson.speciesModels.models,boss:living?.boss,bossRules});
      const key=[living?.people,peopleRules,living?.fauna,living?.boss];
      if(!subjectsMemo||subjectsMemo.key.some((item,i)=>item!==key[i]))subjectsMemo={key,entries:collectIslesSubjectsV268({map,match,reverseRules:rules,free,freeRules,people:living?.people,peopleRules,fauna:living?.fauna,faunaModels:livingJson.speciesModels.models,boss:living?.boss,bossRules})};
      return subjectsMemo.entries.map(entry=>({...entry}));
    };
    const subjects=()=>{
      const entries=collectSubjects();
      // Calder and Dustwater keep their authored police/civilian simulation in a reverse hunt.
      // The beasts of the quarantine can be aimed at and struck like the fauna (their blows are resolved at their own step).
      for(const beast of grayBeasts)if(beast.mode!=="den"||Math.hypot(beast.x-actor.x,beast.z-actor.z)<60)entries.push({id:"graybeast:"+beast.id,x:beast.x,y:heightAtV1(map,...tileAtV1(map,beast.x,beast.z)),z:beast.z,
        modelId:(livingJson.speciesModels.models as Record<string, string>)[grayBeastRules.species],speciesId:grayBeastRules.species,label:grayBeastRules.label,kind:"beast",health:beast.health,maxHealth:grayBeastRules.health,
        defeated:beast.mode==="dead",active:true,worthy:true,protectedPrey:false,moving:!["den","dead","rest"].includes(beast.mode),facing:Math.atan2(beast.dx,beast.dz),
        threatening:["stalk","windup","charge","maul"].includes(beast.mode),telegraphing:beast.mode==="windup",damage:grayBeastRules.damage});
      // The targets of the side missions (a 4×4, a plane, a crate, a shark): aimed at and struck like a beast, without honour.
      for(const item of annexActors){const type=annexActorRules.types[item.type];if(!type?.target||Math.hypot(item.x-actor.x,item.z-actor.z)>140)continue;
        entries.push({id:"annex:"+item.id,x:item.x,y:heightAtV1(map,...tileAtV1(map,item.x,item.z))+(type.depth??0),z:item.z,modelId:type.model,speciesId:item.type,label:type.label??item.type,kind:"beast",
          health:item.health,maxHealth:type.health??1,defeated:item.destroyed,active:true,worthy:true,protectedPrey:false,moving:type.motion!=="static",facing:item.facing,threatening:false,telegraphing:false,damage:type.bite?.damage??0});}
      // The Bible suite: Thar-Kesh while he fights, the boats and the helicopter of the siege; its non-combatants and children are no targets.
      if(suite&&suiteOut){
        const fight=suite.thar.status==="fighting"?suiteOut.render.thar.fight:null;
        if(fight)entries.push({id:"suite:thar",x:fight.x,y:heightAtV1(map,...tileAtV1(map,fight.x,fight.z)),z:fight.z,modelId:undefined,speciesId:"yautja",label:"Thar-Kesh",kind:"beast",
          health:suite.thar.fight?.health??1,maxHealth:Math.max(1,suite.thar.fight?.health??1),defeated:false,active:true,worthy:true,protectedPrey:false,moving:true,facing:0,threatening:true,telegraphing:false,damage:0});
        for(const prop of suiteProps.values())if(prop.kind==="vehicle"&&Math.hypot(prop.x-actor.x,prop.z-actor.z)<140)entries.push({id:"suite:prop:"+prop.id,x:prop.x,y:heightAtV1(map,...tileAtV1(map,prop.x,prop.z)),z:prop.z,
          modelId:undefined,speciesId:prop.type,label:prop.label,kind:"beast",health:suitePropHealth.get(prop.id)??0,maxHealth:ISLES_BIBLE_SUITE_UI_V1.propVehicleHealth,defeated:false,active:true,worthy:true,protectedPrey:false,
          moving:false,facing:0,threatening:false,telegraphing:false,damage:0});
        for(const vehicle of suiteSiegeVehicles())entries.push({id:"suite:veh:"+vehicle.id,x:vehicle.x,y:heightAtV1(map,...tileAtV1(map,vehicle.x,vehicle.z)),z:vehicle.z,modelId:undefined,speciesId:vehicle.kind,
          label:vehicle.label,kind:"beast",health:vehicle.health,maxHealth:vehicle.max,defeated:vehicle.health<=0,active:true,worthy:true,protectedPrey:false,moving:false,facing:0,threatening:false,telegraphing:false,damage:0});
      }
      if(suiteShielded.size)for(let i=entries.length-1;i>=0;i--){const id=entries[i].id;if(id.startsWith("person:")&&suiteShielded.has(id.slice(7))||id.startsWith("animal:")&&suiteShielded.has(id.slice(7)))entries.splice(i,1);}
      if(match?.city)entries.push(...collectIslesSubjectsV268({map,reverseRules:rules,freeRules,people:match.city.people,peopleRules:reversePeople})
        .filter(subject=>!match.city!.people.people.find(person=>"person:"+person.id===subject.id)?.aboard));
      return entries.map(s=>{
      if(match&&!s.id.startsWith("person:")){
        s={...s,y:map.bases?groundAtV1(map,...tileAtV1(map,s.x,s.z)):0};
        if(match.wildlife.some(beast=>beast.id===s.id))s={...s,modelId:reverseDef.view.beast.model??s.modelId,speciesId:reverseDef.view.beast.model??s.speciesId,label:reverseLabelsV1(rules).beast};
      }
      // The list is rebuilt several times per simulated step: the mass of a body depends only on its model and
      // species, so it is kept once the model's dimensions are known.
      const massKind=s.kind==="beast"?subjectMass.beast:subjectMass.other,massModel=s.modelId??"";
      let massSpecies=massKind.get(massModel);
      if(!massSpecies)massKind.set(massModel,massSpecies=new Map());
      let massKg=massSpecies.get(s.speciesId);
      if(massKg===undefined){
        const shape=s.modelId?scene.modelDimensions(s.modelId):null;
        // A gameplay emport estimate from the rendered body, never a claim of biological mass.
        const span=shape?Math.max(shape.width,shape.length):0;
        const oversized=s.kind==="beast"&&(span>2.5||/^(rhinoceros|ours-brun|ours-polaire|buffle|morse)$/.test(s.speciesId));
        massKg=oversized?300:shape?anatomyBodyMassV112(s.speciesId,span*40,shape.height*40):s.kind==="beast"?300:70;
        if(shape||!s.modelId)massSpecies.set(s.speciesId,massKg);
      }
      // `s` is already a copy made for this list: completing it in place avoids a second copy of every body.
      return Object.assign(s,{massKg,y:s.y+(reactionHeights.get(s.id)??0)});});};
    const arsenalTargets=()=>subjects().filter(subject=>!subject.dead).map(subject=>subject.id==="boss"
      ? {...subject,active:living?.boss?.status==="fighting"}:subject);
    const weaponTargets=():IslesArsenalTargetV268[]=>{
      const targets:IslesArsenalTargetV268[]=arsenalTargets();
      // Infestation: eggs, parasites, creatures and queens (never the seeder).
      if(infestation&&!infestationOver(infestation)&&!infestationRoom?.leading())for(const target of infestationTargetsNow(infestation))
        targets.push({id:target.id,x:target.x,z:target.z,y:groundHeight(target.x,target.z)+target.height*.5,radius:target.kind==="queen"?1.6:target.kind==="creature"?.8:.5,health:target.health});
      if(match?.extraction.phase==="landed"){
        const ext=match.extraction;
        targets.push({id:"reverse-extraction",x:ext.x,z:ext.z,y:(map.bases?groundAtV1(map,...tileAtV1(map,ext.x,ext.z)):0)+(reverseDef.view.extraction.y??0),radius:1.6});
      }
      return targets;
    };
    const lineClear=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>lineOfSightFreeV1(map,a,b,freeRules.perception.bushCover);
    const eyeClear=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>lineClear({...a,y:a.y+.7},{...b,y:b.y+.7});
    const groundHeight=(x:number,z:number)=>match?(map.bases?groundAtV1(map,...tileAtV1(map,x,z)):0):heightAtV1(map,...tileAtV1(map,x,z));
    // LD3 (ISLES-LOT-A): notches of the hunting grounds, drawn once, and of the perches around the hunter, drawn when his tile changes.
    const entaillesRules=reperesJson.entailles as unknown as IslesEntaillesRulesV1,entaillesInterdits=verticalite.interdits.stamps;
    const entaillesPerchProps=new Set(Object.values(verticalite.structures).map(spec=>spec.prop));
    const entailleSupport=(x:number,z:number)=>!!archipelago&&entaillesRules.supports.includes(archipelago.tileAt(...tileAtV1(map,x,z)).kind);
    // ISLES-LOT-Q: a notch without a support never lands on a street, a rail or in a building.
    const entailleSol=(x:number,z:number)=>!!archipelago&&!["road","rail","building","roof"].includes(archipelago.tileAt(...tileAtV1(map,x,z)).kind);
    let entaillesChasse:IslesEntailleV1[]|null=null,entaillesTile="",entaillesPerchoirs:IslesEntailleV1[]=[];
    const entaillesAutour=():IslesEntailleV1[]=>{
      if(!archipelago)return [];
      entaillesChasse??=islesAffutsDeChasseV1(islesTerrainHuntingGroundsV1(natureJson.huntingGrounds as unknown as IslesTerrainHuntRulesV1,archipelagoJson as unknown as IslesArchipelagoSourceV1,
        // ISLES-LOT-Q: never an affût on a street, a rail or in a building.
        (x,z)=>!["road","rail","building","roof","wall"].includes(archipelago.tileAt(...tileAtV1(map,x,z)).kind)),
        id=>archipelago.sites.find(site=>site.id===id)?.stamp??null).flatMap(affut=>islesEntaillesV1(entaillesRules,affut,archipelagoJson.seed,entaillesInterdits,entailleSupport,entailleSol));
      const [tx,tz]=tileAtV1(map,actor.x,actor.z),key=tx+":"+tz;
      if(key!==entaillesTile&&map.sample){
        entaillesTile=key;entaillesPerchoirs=[];
        const reach=Math.ceil((entaillesRules.porteeMetres+entaillesRules.distanceMetres[1])/map.tileMeters);
        for(let dz=-reach;dz<=reach;dz++)for(let dx=-reach;dx<=reach;dx++){
          const prop=(map.sample(tx+dx,tz+dz) as {prop?:string}).prop;
          if(prop&&entaillesPerchProps.has(prop))entaillesPerchoirs.push(...islesEntaillesV1(entaillesRules,{id:"perchoir:"+(tx+dx)+":"+(tz+dz),
            x:(tx+dx+.5)*map.tileMeters,z:(tz+dz+.5)*map.tileMeters},archipelagoJson.seed,entaillesInterdits,entailleSupport,entailleSol));
        }
      }
      const near=entaillesRules.porteeMetres+entaillesRules.distanceMetres[1];
      return entaillesPerchoirs.concat(entaillesChasse.filter(mark=>Math.abs(mark.x-actor.x)<near&&Math.abs(mark.z-actor.z)<near));
    };
    const supportGround=(x:number,z:number)=>{const [tx,tz]=tileAtV1(map,x,z);return tx>=0&&tz>=0&&tx<map.width&&tz<map.depth&&isWalkableV1(map,tx,tz)&&kindAtV1(map,tx,tz)!=="water"?groundHeight(x,z):null;};
    const biomaskInput=(currentActor=actor):IslesBiomaskInputV1=>({actor:{...currentActor,health:health()},paused:pausedNow,groundAt:supportGround,clear:lineClear,groundSurfaceV6:groundBiomaskSurfaceV5,
      busy:currentActor.swimming||currentActor.wading||!!living?.riding||equipment.healRemaining>0||equipment.melee.phase!=="idle"||
        equipment.melee.defensePhase!=="neutral"||equipment.chargeSeconds>0||!!fieldcraft.rites.operation||!!fieldcraft.rites.carryingCorpseId||
        !!match?.yautja.trophy||!!free?.player.trophy||!!living?.trophies.taking});
    const biomaskResult=(result:IslesBiomaskResultV1,currentActor=actor)=>{
      const online=biomaskOnlineV1(biomask.item?.mask);
      if(maskWorn&&!online){maskOptics.clear();maskFlashAt=-100;aimTarget=undefined;equipment.marks={};}
      maskWorn=online;bindMask();
      vision=islesBiomaskVisionV1(biomask,selectedVision,hunter.appearance,!!match&&match.yautja.jammedFor>0);
      thermal=online&&vision==="thermal";
      // The scrambled or blind biomask of Grayhaven holds here too (islesGrayhavenBiomaskViewV1, set at the frame's start).
      if(online&&(grayScrambled||grayBlind)&&!grayScramble.visionOn){vision="normal";thermal=false;}
      const groundImpact=result.events.some(event=>event.type==="ground-impact"||event.type==="ground-damage"||event.type==="ground-failure");
      if(!groundImpact)for(const cue of result.sounds)audio.playSfx(cue);
      if(result.events.length){
        const interrupted=result.events.some(event=>event.type==="interrupted");
        if(interrupted)stopNetworkBiomaskSfx();
        const physicalSound=islesBiomaskSfxEventV4(biomask,result.events,currentActor,{paused:pausedNow,hidden:document.hidden,
          groundAt:supportGround,nativeFrame:localHunterFrame(),appearance:hunter.appearance});
        if(physicalSound?.action==="events"&&groundImpact)localGroundMaskAudio.play(physicalSound.events,physicalSound.maskId,{x:currentActor.x,y:currentActor.y,z:currentActor.z,yaw},pausedNow||document.hidden);
        if(physicalSound&&(!interrupted||physicalSound.action!=="stop")){realtime?.sendBiomaskSfx(physicalSound);localNet?.sendBiomaskSfx(physicalSound);}
      }
      if(result.events.some(event=>event.type==="boot"))flashMask("activation");
      if(result.changed)markFieldDirty();
      if(biomask.message&&(result.changed||!result.accepted))equipment.message=biomask.message;
      return result.accepted;
    };
    // This current-session gate is deliberately separate from the last rendered
    // copy: recovery, terrain travel and an appearance change invalidate it at once.
    const groundBiomaskSurfaceV5=()=>{
      const surface=scene.groundBiomaskSurfaceV5(),at=islesGroundBiomaskV1(biomask);
      return surface&&at&&surface.ownerId==="me"&&surface.session===islesBiomaskContactSessionV5(biomask)&&surface.world===biomask.world&&surface.maskId===biomask.item?.mask.maskId&&
        createIslesGroundMaskSurfaceV5({ownerId:surface.ownerId,session:surface.session,world:surface.world,maskId:surface.maskId,
          ground:at,...surface.source,motion:biomask.item?.mask.groundMotionV6})||null;
    };
    const groundMaskContactsV5:{seconds:number;sourceId:string;kind:string;amount:number;before:number;after:number;contact:IslesGroundMaskContactV5;surface:ReturnType<typeof groundBiomaskSurfaceV5>;events:string[]}[]=[];
    const receiveGroundMaskHitV5=(amount:number,contact:IslesGroundMaskContactV5,sourceId:string,kind:string,currentActor=actor)=>{
      if(health()<=0||match?.outcome||free?.player.dead||pausedNow)return false;
      const before=biomask.item?.mask.condition??0,surface=groundBiomaskSurfaceV5();
      if(!surface)return false;
      const result=damageIslesGroundBiomaskV5(biomask,{amount,contact},biomaskInput(currentActor));
      if(result.accepted&&result.events.length){
        groundMaskContactsV5.push({seconds,sourceId,kind,amount,before,after:biomask.item!.mask.condition,contact:structuredClone(contact),surface,events:result.events.map(event=>event.type)});
        if(groundMaskContactsV5.length>16)groundMaskContactsV5.shift();
      }
      return biomaskResult(result,currentActor);
    };
    if(match){match.groundBiomaskV5=groundBiomaskSurfaceV5;match.damageGroundBiomaskV5=(amount,contact)=>receiveGroundMaskHitV5(amount,contact,contact.sourceId,"hitscan",match.yautja.actor);
      match.damageGroundBiomaskV6=(amount,contact)=>receiveGroundMaskHitV5(amount,contact,contact.sourceId,contact.kind,match.yautja.actor);}
    if(free){free.groundBiomaskV5=groundBiomaskSurfaceV5;free.damageGroundBiomaskV5=(amount,contact)=>receiveGroundMaskHitV5(amount,contact,contact.sourceId,"hitscan",free.player.actor);
      free.damageGroundBiomaskV6=(amount,contact)=>receiveGroundMaskHitV5(amount,contact,contact.sourceId,contact.kind,free.player.actor);}
    let biomaskFailureInStepV3=false;
    const receiveHunterHitV3=(amount:number,id:string|undefined,contact?:IslesShotContactV3,currentActor=actor)=>{
      if(health()<=0||match?.outcome||free?.player.dead)return 0;
      const attacker=id?subjects().find(target=>target.id===id):undefined;
      // Resolve one hit once: directional shields, parry/dodge, then any impact reaching the physical mask.
      equipment.energy=currentActor.cloakEnergy;
      const beforeEnergy=equipment.energy;
      const result=mitigateIslesBiomaskHitV3(equipment,biomask,amount,id,contact,biomaskInput(currentActor),
        attacker?{actor:currentActor,attacker}:undefined);
      currentActor.cloakEnergy=equipment.energy;
      if(beforeEnergy>equipment.energy){shieldContacts.push({attackerId:id,before:amount,after:result.healthDamage,
        at:seconds,energySpent:beforeEnergy-equipment.energy});if(shieldContacts.length>32)shieldContacts.shift();}
      if(result.healthDamage>0)biomaskFailureInStepV3=false;
      if(result.biomask){
        if(result.biomask.events.some(event=>event.type==="failure"))biomaskFailureInStepV3=true;
        biomaskResult(result.biomask,currentActor);
      }
      return result.healthDamage;
    };
    /** ISLES-HUD-AAA: keeps a received hit and the position of its source for the HUD; returns the damage unchanged. */
    const hudHitV1=(dealt:number,id:string|undefined,at:{x:number;z:number}=actor)=>{
      if(dealt>0)recordIslesIncomingHitV1(hudFeedV1,{at:seconds,amount:dealt,from:id?subjects().find(subject=>subject.id===id):null,to:at});return dealt;};
    if(match)match.mitigateDamageV268=(amount,id,contact)=>hudHitV1(receiveHunterHitV3(amount,id,contact,match.yautja.actor),id,match.yautja.actor);
    if(free)free.mitigateDamageV268=(amount,id,contact)=>hudHitV1(receiveHunterHitV3(amount,id,contact,free.player.actor),id,free.player.actor);
    const runBiomaskCommand=(command:BiomaskCommandV1)=>{
      const ground=islesGroundBiomaskV1(biomask);
      const accepted=biomaskResult(commandIslesBiomaskV1(biomask,command,biomaskInput()));
      if(accepted){aiming=false;aimTarget=undefined;
        if(ground&&(command.type==="recover"||command.type==="toggle")&&Math.hypot(ground.x-actor.x,ground.z-actor.z)>.01)
          actor={...actor,facing:Math.atan2(ground.x-actor.x,ground.z-actor.z)};
      }
      return accepted;
    };
    const atFieldLair=()=>free?atVerdantRack(free,map):!!living&&lairSites.some(site=>Math.hypot(site.x-actor.x,site.z-actor.z)<peopleRules.lairs.radiusMeters);
    const fieldInput=(dt=0):IslesFieldcraftInputV268=>{
      const [tx,tz]=tileAtV1(map,actor.x,actor.z),supports:NonNullable<IslesFieldcraftInputV268["supports"]>[number][]=[];
      for(let z=tz-2;z<=tz+2;z++)for(let x=tx-2;x<=tx+2;x++)if(isTreeKindV1(kindAtV1(map,x,z))){const at=tileCenterV1(map,x,z),height=heightAtV1(map,x,z);
        if(height>actor.y+2&&height<actor.y+9)supports.push({id:`tree:${x}:${z}`,x:at.x,y:height,z:at.z,suitable:true,maximumMass:180});}
      return {actor:{...actor,health:health(),speed:Math.hypot(actor.vx,actor.vz),busy:!!biomask.item?.mask.operation||equipment.healRemaining>0||equipment.melee.phase!=="idle"||equipment.chargeSeconds>0||!!living?.riding||!!match?.yautja.trophy||!!free?.player.trophy||!!living?.trophies.taking},
        subjects:subjects().filter(subject=>!subject.boss),seconds,dt,energy:actor.cloakEnergy,maskWorn,jammed:!!match&&match.yautja.jammedFor>0,paused:pausedNow,atLair:atFieldLair(),
        clear:eyeClear,groundHeight,surfaceAt:(x,z)=>kindAtV1(map,...tileAtV1(map,x,z)),supports,heatIntensity:kindAtV1(map,tx,tz)==="lava"?1:0};
    };
    const supportInput=(dt=0):IslesHunterSupportInputV268=>({dt,actor:{...actor,health:health()},targets:subjects(),clear:lineClear,groundAt:supportGround,
      groundBiomaskV6:groundBiomaskSurfaceV5,paused:pausedNow,locked:health()<=0||!!match?.outcome||match?.yautja.duel.phase==="active"});
    /** ISLES-LOT-K: what justifies the clan, and the subjects as the companions' code reads them. */
    const compagnonContexte=(sujets:ReturnType<typeof subjects>):IslesCompagnonsContexteV1=>({
      alerte:living?islesPeopleAlertV1(living.people).level:free?free.alert.level:match?.city?.people.alert.level??0,
      legendaireProche:islesCompagnonLegendaireProcheV1(compagnonsRules,sujets,actor),
      chienDuChenilPresent:!!support.hound&&!support.hound.field.dead});
    const compagnonCibles=(sujets:ReturnType<typeof subjects>)=>sujets.map(sujet=>islesCompagnonCibleDepuisSujetV1(sujet));
    const fieldResult=(result:IslesFieldcraftResultV268)=>{
      if(result.energyCost){actor={...actor,cloakEnergy:Math.max(0,actor.cloakEnergy-result.energyCost)};equipment.energy=actor.cloakEnergy;}
      if(result.honorDelta){if(free)free.profile.honor=Math.max(0,free.profile.honor+result.honorDelta);if(match)match.yautja.honor+=result.honorDelta;
        if(living)living.honor+=result.honorDelta;if(worldProfile)worldProfile.honor=Math.max(0,worldProfile.honor+result.honorDelta);}
      if(result.revealing&&actor.cloaked)actor={...actor,cloaked:false};
      for(const witness of result.witnesses){const target=nativeTarget(witness.id);if(target&&"riteInvestigateV268" in target||target&&("armed" in target)){
        Object.assign(target,{riteInvestigateV268:{x:witness.position.x,z:witness.position.z,remaining:Math.max(0,witness.until-seconds)}});}}
      if(result.changed)markFieldDirty();if(result.message)equipment.message=result.message;
    };
    const runFieldCommand=(command:IslesFieldcraftCommandV268)=>{
      const result=commandIslesFieldcraftV268(fieldcraft,command,fieldInput());fieldResult(result);
      if(result.accepted&&(command.type==="scan"||command.type==="tracks")){audio.playSfx("scan");flashMask("scan");
        if(command.type==="scan")for(const entry of fieldcraft.wristcomp.journal)if(entry.observedAt===seconds&&entry.id.startsWith("contact:")){
          const id=entry.id.slice(8),fresh=!equipment.marks[id];equipment.marks[id]=3;
          // The guided hunt counts the marks by kind: the species of an animal, « braconnier-arme » for an armed person.
          if(suite&&fresh&&living){const animal=id.startsWith("animal:")?living.fauna.animals.find(a=>a.id===id.slice(7)):undefined,person=id.startsWith("person:")?living.people.people.find(p=>p.id===id.slice(7)):undefined;
            suiteOnboardingEvents.push({type:"mark",tag:animal?animal.species:person?(person.armed?"braconnier-arme":person.type):undefined});}
        }}
    };
    // A body reached here may be changed in place (a push, a wound): the memo of the subjects is dropped.
    const nativeTarget=(id:string)=>(subjectsMemo=null,match?match.humans.find(t=>t.id===id)??match.wildlife.find(t=>t.id===id)??match.city?.people.people.find(t=>"person:"+t.id===id):free?free.npcs.find(t=>t.id===id):
      id.startsWith("person:")?living?.people.people.find(t=>t.id===id.slice(7)):id.startsWith("animal:")?living?.fauna.animals.find(t=>t.id===id.slice(7)):undefined);
    const liveBossIdentityV284=()=>`${living?.boss?.boss}:${bossStatusIncarnation}`;
    const statusTargets=()=>subjects().map(target=>({id:target.id,health:target.health,
      dead:target.dead||target.health<=0||target.id==="boss"&&living?.boss?.status!=="fighting",active:target.active,
      // Feet on a wet tile are not enough: the burn-bearing body must reach the water.
      immersed:["water","ford"].includes(kindAtV1(map,...tileAtV1(map,target.x,target.z)))&&target.y+.8<=movement.waterLevel,
      identity:target.id==="boss"?liveBossIdentityV284():`${target.id}:${target.speciesId}`}));
    const confirmWeaponHitV284=(hit:IslesWeaponHitV268,before:number,after?:number)=>{
      const current=statusTargets().find(target=>target.id===hit.targetId),remaining=after??current?.health;
      if(!Number.isFinite(before)||remaining===undefined||!Number.isFinite(remaining))return;
      const installed=Object.hasOwn(WEAPON_BY_ID,hit.weapon)&&confirmIslesWeaponStatusContactV284(weaponStatuses,{
        targetId:hit.targetId,weaponId:hit.weapon as keyof typeof WEAPON_BY_ID,modelId:hit.weaponModelId,
        contact:hit.contact??"status",source:hit.source,healthBefore:before,healthAfter:remaining,
        identity:hit.identity??current?.identity,immersed:current?.immersed});
      if(remaining<before){weaponContacts.push({targetId:hit.targetId,weapon:hit.weapon,modelId:hit.weaponModelId,contact:hit.contact,
        before,after:remaining,installed,at:seconds});if(weaponContacts.length>32)weaponContacts.shift();}
    };
    const confirmWeaponContact=(hit:IslesWeaponHitV268,healthBefore:number,accepted:boolean)=>{
      const after=nativeTarget(hit.targetId);
      // A trace on the hands: only a direct, accepted blow of the hunter on a known adult. Companions, pulses,
      // blocked strikes, dogs and unclassified bodies leave none; a child or a minor never does.
      const type=after&&hit.targetId.startsWith("person:")&&"type" in after?(match?.city?reversePeople:peopleRules).types[after.type]:undefined;
      if(!hunter.settings.reducedGore&&islesHumanBladeContactV1({hit,accepted,healthBefore,healthAfter:after?.health??0,
        human:type?!type.dog&&!type.child&&!type.minor:!!match?.humans.some(person=>person.id===hit.targetId)||
          !!free?.npcs.some(person=>person.id===hit.targetId&&person.role==="human")}))fpsHumanContactAt=seconds;
      confirmIslesWeaponHitV268(equipment,hit,{accepted,healthBefore,healthAfter:after?.health??0,
        active:!!after,dead:!after||after.health<=0});
      if(accepted&&hit.amount>0&&(!hit.source||hit.source==="hunter"))recordIslesOutgoingHitV1(hudFeedV1,{at:seconds,kill:healthBefore>0&&(!after||after.health<=0),melee:hit.melee});
    };
    const recordFieldDamage=(hit:{targetId:string;amount:number;melee:boolean;knockback?:number;verticalKnockback?:number;hitStun?:number;breaksGuard?:boolean})=>{const target=subjects().find(s=>s.id===hit.targetId);if(!target||target.dead)return;
      if(match?.yautja.duel.phase==="active"&&(!hit.melee||hit.targetId!==match.yautja.duel.humanId))return;
      if(hit.amount>0)recordIslesFieldcraftDamageV268(fieldcraft,{targetId:hit.targetId,damage:hit.amount,remainingHealth:target.health,maxHealth:target.maxHealth,source:hit.melee?"melee":"weapon"});
      if(hit.knockback!==undefined){applyIslesHunterReactionV268(reactions,actor,target,{knockbackSpeed:hit.knockback,verticalKnockbackSpeed:hit.verticalKnockback??0,hitStunSeconds:hit.hitStun??0,breaksGuard:hit.breaksGuard});
        const actual=nativeTarget(hit.targetId);if(actual&&"fireTimer" in actual)actual.fireTimer=Math.max(actual.fireTimer,hit.hitStun??0);}
    };

    // Milliseconds spent per part of the frame since the last QA reset (scripts/perf-isles-archipelago-v1.mjs).
    const timing: Record<string, number> = {};
    const nowMs = () => performance.now();
    const spent = (part: string, since: number) => { timing[part] = (timing[part] ?? 0) + nowMs() - since; };
    const simulate = (dt: number, first: boolean) => {
      if(pausedNow)return;
      biomaskFailureInStepV3=false;
      const simulateFrom = nowMs();
      updateFpsControl(releaseMovedIslesPostV1(fpsControl,actor,fpsContext()));
      if(fpsControl.mode!=="isometric")actor={...actor,facing:fpsControl.yaw};
      const input = moveInput();
      const fieldLoad=islesFieldcraftViewV268(fieldcraft,fieldInput()).load;
      // ISLES-LOT-B (LD5): the corridor under the hunter (canopy, power line, stream) quickens his pace or hides him.
      const sampleProp=map.sample?(x:number,z:number)=>(map.sample!(x,z) as {prop?:string}).prop:null;
      couloirIci=archipelago?islesTraverseeCouloirV1(traversee,verticalite,ARCHIPELAGO_SEED_V1,{kindAt:(x,z)=>kindAtV1(map,x,z),heightAt:(x,z)=>heightAtV1(map,x,z),propAt:sampleProp},
        actor,islesVerticalitePercheV1(verticalite,(x,z)=>heightAtV1(map,x,z),actor).perche):null;
      if(grille)couloirIci=grille.step({actor,seconds,inside:!!inside,nuit:!islesPeopleDayV1(worldHour()%24),heightAt:(x,z)=>heightAtV1(map,x,z),propAt:sampleProp,couloir:couloirIci,sabotages:worldProfile?.cordon?.sabotages});
      const couloirPace=islesTraverseeSpeedV1(couloirIci);
      const stepMovement={...movement,walkSpeed:movement.walkSpeed*fieldLoad.movementMultiplier*couloirPace,runSpeed:movement.runSpeed*fieldLoad.movementMultiplier*couloirPace,
        climbSpeed:movement.climbSpeed*fieldLoad.movementMultiplier,jumpSpeed:movement.jumpSpeed*fieldLoad.jumpMultiplier,
        // At the foot of a lattice perch (a water tower, a crane, a billboard), its holds lead to the top (ISLES-VERTICALITE).
        // A giant tree of the canopy or a rock face gives natural holds (ISLES-LOT-B): the larger of both climbs holds.
        climbMaxHeight:Math.max(islesVerticaliteClimbMaxV1(verticalite,sampleProp,(x,z)=>heightAtV1(map,x,z),actor,movement.climbMaxHeight),
          islesVerticalitePrisesClimbV1(verticalite,(x,z)=>kindAtV1(map,x,z),(x,z)=>heightAtV1(map,x,z),actor,{x:input.moveX,z:input.moveZ},movement.climbMaxHeight))};
      if (!first) { input.jump = false; input.cloak = false; }
      const beforeActor=actor,beforeHealth=health();
      const dead=beforeHealth<=0||!!free?.player.dead||!!match?.outcome;
      const taking=!!match?.yautja.trophy||!!free?.player.trophy||!!living?.trophies.taking;
      const dueling=match?.yautja.duel.phase==="active";
      const actionLocked=dead||taking||!!living?.riding||!!trainer;
      if(actionLocked){pendingField.length=0;pendingSupport.length=0;pendingBiomask.length=0;pendingRecon=undefined;}
      if(first&&!actionLocked&&!dueling){
        for(const command of pendingBiomask.splice(0))runBiomaskCommand(command);
        if(once("KeyO"))runBiomaskCommand({type:"toggle"});
        const groundMask=islesGroundBiomaskV1(biomask);
        if(once("KeyG")&&groundMask&&Math.hypot(groundMask.x-actor.x,groundMask.z-actor.z)<1.6){
          if(runBiomaskCommand({type:"recover"}))pressed.delete("KeyG");
        }
      }
      // The duel requires the physical removal, not a second Boolean toggle.
      if(dueling&&biomask.item?.mask.location==="worn"&&!biomask.item.mask.operation)runBiomaskCommand({type:"remove"});
      const maskInterrupted=Math.hypot(input.moveX,input.moveZ)>.01||input.jump||
        ["KeyE","KeyJ","KeyF","KeyH","KeyP","AltLeft","KeyB","KeyK","KeyC","KeyT","KeyG","KeyU","Digit9","Digit0"]
          .some(code=>!(code==="KeyG"&&biomask.item?.mask.operation?.kind==="recover")&&(held(code)||first&&once(code)));
      biomaskResult(stepIslesBiomaskV1(biomask,dt,{...biomaskInput(),interrupt:maskInterrupted}));
      const maskBusy=!!biomask.item?.mask.operation;
      holdToggles=stepHoldTogglesV112(holdToggles,{up:held("KeyW","ArrowUp"),aim:held("KeyK")},actionLocked);
      aiming=!actionLocked&&!maskBusy&&(accessibility.aimInput==="toggle"?holdToggles.aimLatched:held("KeyK"));
      if(accessibility.gripInput==="toggle"){
        if(actor.climbing&&Math.hypot(input.moveX,input.moveZ)>.01&&!gripDirection)gripDirection={x:input.moveX,z:input.moveZ};
        if(!actor.climbing||input.jump||held("KeyS","ArrowDown")||first&&once("KeyW")&&gripDirection)gripDirection=null;
        if(actor.climbing&&gripDirection&&Math.hypot(input.moveX,input.moveZ)<.01){input.moveX=gripDirection.x;input.moveZ=gripDirection.z;}
      }
      if(first&&!actionLocked&&!maskBusy){for(const command of pendingField.splice(0))runFieldCommand(command);
        if(once("KeyN"))runFieldCommand({type:"scan"});if(once("KeyZ"))pendingSupport.push({type:"technique",kind:"heavy"});
        for(const command of pendingSupport.splice(0)){
          if(command.type==="convoquer"||command.type==="renvoyer"){
            const sujets=subjects(),contexte=compagnonContexte(sujets),cibles=compagnonCibles(sujets);
            const result=command.type==="renvoyer"?renvoyerIslesCompagnonV1(compagnons,compagnonsRules,command.compagnon):
              convoquerIslesCompagnonV1(compagnons,compagnonsRules,command.fonction??islesCompagnonFonctionContextuelleV1(compagnons,compagnonsRules,contexte,cibles,actor),
                contexte,actor,{cibles,...(hunter.support.hound?.name?{nomChien:hunter.support.hound.name}:{})});
            equipment.message=compagnons.message;support.message=compagnons.message;
            if(result.accepte&&command.type==="convoquer")setHud(value=>value?{...value,notice:compagnons.message}:value);
            continue;
          }
          const baseContext=supportInput(),context={...baseContext,locked:baseContext.locked||!!fieldcraft.rites.operation};
          const result=command.type==="hound"?commandIslesHoundV268(support,"cycle",context):command.type==="companion"?commandIslesCompanionV268(support,command.id,command.order,context,equipment):
            requestIslesHunterTechniqueV268(equipment,{...context,snapshot:hunter.support,loadout:hunter.loadout},command.kind);
          equipment.message=result.accepted?(command.type==="technique"?equipment.message:support.message):islesSupportRefusalV268(result.reason);
          if(!result.accepted)support.message=equipment.message;
          if(result.accepted&&command.type==="technique"){actor={...actor,cloaked:false};audio.playSfx("slash");}
        }}
      if(fieldcraft.rites.operation&&(Math.hypot(input.moveX,input.moveZ)>.01||input.jump||first&&["KeyE","KeyJ","KeyF","KeyH","KeyP","AltLeft","KeyB"].some(once)))runFieldCommand({type:"cancel"});
      const fieldBusy=!!fieldcraft.rites.operation;
      if(fieldBusy){input.moveX=0;input.moveZ=0;input.run=false;input.jump=false;input.cloak=false;}
      const fpsActive=fpsControl.mode!=="isometric",fpsTargets=weaponTargets().filter(t=>!match||thermal||!match.humans.some(h=>h.id===t.id&&reverseHumanConcealedV1(match,map,rules,h)));
      // The eye and the bodies are drawn on the soft ground: each target is tested where it is seen from the eye.
      const fpsFeet=fpsControl.post??actor,fpsEyeLift=fpsActive?scene.standingLift(fpsFeet.x,fpsFeet.y,fpsFeet.z):0;
      fpsAim=fpsActive?aimIslesFpsV1(fpsFeet,islesFpsAimViewV1(fpsControl,islesFpsEyeHeightV1(movement.bodyHeight,actor.diveDepth)),fpsTargets.map(t=>({...t,y:t.y+scene.standingLift(t.x,t.y,t.z)-fpsEyeLift})),
        (a,b)=>lineOfSightFreeV1(map,a,b,freeRules.perception.bushCover)):null;
      aimTarget=fpsActive?fpsTargets.find(t=>t.id===fpsAim?.targetId):aiming&&maskWorn?weaponTargets().filter(t=>Math.hypot(t.x-actor.x,t.z-actor.z)<35&&((t.x-actor.x)*Math.sin(actor.facing)+(t.z-actor.z)*Math.cos(actor.facing)>0)&&eyeClear(actor,t)&&(!match||thermal||!match.humans.some(h=>h.id===t.id&&reverseHumanConcealedV1(match,map,rules,h))))
        .sort((a,b)=>Math.hypot(a.x-actor.x,a.y-actor.y,a.z-actor.z)-Math.hypot(b.x-actor.x,b.y-actor.y,b.z-actor.z))[0]:undefined;
      if(aimTarget&&!fpsActive){actor={...actor,facing:Math.atan2(aimTarget.x-actor.x,aimTarget.z-actor.z)};input.run=false;}
      if(dueling)input.cloak=false;
      if(first&&!actionLocked){
        if(once("KeyX")&&maskWorn&&!(match&&match.yautja.jammedFor>0)){selectedVision=cycleVisionMode(selectedVision);audio.playSfx("scan");flashMask("scan");}
        if(once("KeyL")&&maskWorn&&yautjaMaskHasLensesV267(hunter.appearance.biomaskId)&&flashMask("manual"))audio.playSfx("mask-flash");
        if(once("Semicolon"))speak("click");if(once("Quote"))speak("growl");if(once("Backslash"))speak("roar");
      }
      vision=islesBiomaskVisionV1(biomask,selectedVision,hunter.appearance,!!match&&match.yautja.jammedFor>0);
      thermal=maskWorn&&vision==="thermal";
      // Point zero of Grayhaven: the scrambled biomask holds its visions by moments only, and none when blind (islesGrayhavenContaminationV1).
      grayScramble=islesGrayhavenBiomaskViewV1(grayContamination,{scrambled:grayScrambled,blind:grayBlind,maskWorn,seconds});
      if(maskWorn&&(grayScrambled||grayBlind)&&!grayScramble.visionOn){vision="normal";thermal=false;}
      if(!maskWorn)fpsControl={...fpsControl,zoom:1};
      const selectedGearPrimary=fpsActive&&fpsHeldSlot!=="weapon"&&first&&once("KeyF")?fpsHeldSlot:undefined;
      const gear=first&&once("Digit9")?0:first&&once("Digit0")?1:selectedGearPrimary;
      const gearInHand=fpsActive&&(fpsHeldSlot!=="weapon"||!!fpsGearReceipt&&seconds-fpsGearReceipt.startedAt<GEAR_GESTURE_SECONDS);
      const selectedWeapon=hunter.loadout.weaponIds[first&&once("KeyU")&&!actionLocked?(equipment.selected===0?1:0):equipment.selected],selectedModel=equipment.modelProfiles?.[selectedWeapon];
      const lockAttack=selectedModel?resolveWeaponModelAttack(selectedWeapon,equipment.weapons[selectedWeapon],equipment.chargeSeconds,selectedModel.modelId)
        :resolveHunterWeaponAttack(selectedWeapon,equipment.weapons[selectedWeapon],equipment.chargeSeconds);
      const eye={x:(fpsControl.post??actor).x,y:(fpsControl.post??actor).y+islesFpsEyeHeightV1(movement.bodyHeight,actor.diveDepth),z:(fpsControl.post??actor).z};
      const plasmaBusy=equipment.healRemaining>0||equipment.melee.phase!=="idle"||equipment.melee.defensePhase!=="neutral"||
        first&&["KeyH","KeyE","KeyJ","KeyP","AltLeft","KeyU"].some(once);
      fpsPlasmaLock=fpsAim?stepIslesFpsPlasmaLockV1(fpsPlasmaLock,{enabled:fpsActive&&!gearInHand&&gear===undefined&&selectedWeapon==="plasma-caster"&&aiming&&maskWorn&&
        !(match&&match.yautja.jammedFor>0)&&!dueling&&!actionLocked&&!fieldBusy&&!maskBusy&&!plasmaBusy,origin:eye,aimPoint:fpsAim.point,targetId:fpsAim.targetId,
        targets:fpsTargets,maximumRange:lockAttack.rangePx/40,deltaSeconds:dt,
        stabilized:islesWeaponAssistanceV284(equipment).remainingSeconds>0,clear:(a,b)=>lineOfSightFreeV1(map,a,b,freeRules.perception.bushCover)}):null;
      // Acquisition never redirects a manual shot. Only the native completed lock commits to its body point.
      fpsFirePoint=fpsAim?(fpsPlasmaLock?.progress===1?{...fpsPlasmaLock.point}:{...fpsAim.point}):null;
      if(fpsActive&&(gear!==undefined||gearInHand)){equipment.chargeSeconds=0;equipment.chargeWeapon=null;}
      plasmaLock=stepIslesPlasmaLockV284(plasmaLock,{origin:{x:actor.x,y:actor.y+1.35,z:actor.z},target:aimTarget??null,dt,
        enabled:!fpsActive&&selectedWeapon==="plasma-caster"&&aiming&&maskWorn&&!(match&&match.yautja.jammedFor>0)&&!actionLocked&&!fieldBusy,
        stabilized:islesWeaponAssistanceV284(equipment).remainingSeconds>0,maximumRange:35,
        clear:(a,b)=>lineClear(a,b)&&islesProjectileSegmentClearV283(map,a,b)});
      const direction=Math.hypot(input.moveX,input.moveZ)>.05?{x:input.moveX,z:input.moveZ}:undefined;
      leapPreview=previewIslesLeapV268(actor,map,stepMovement,leap.charge,direction,fieldLoad);
      const posted=fpsControl.mode==="fps-fixed";
      if(posted)leap=suspendPredatorLeap(leap);
      const leapt=stepPredatorLeap(leap,{deltaSeconds:dt,pressed:!posted&&!actor.swimming&&first&&once("KeyB"),held:!posted&&!actor.swimming&&held("KeyB"),grounded:actor.grounded,climbing:actor.climbing,stamina:equipment.stamina,
        actionLocked:actionLocked||fieldBusy||maskBusy||actor.swimming||actor.wading||equipment.healRemaining>0,landingValid:leapPreview.valid});
      leap=leapt.state;
      if(leapt.launch){equipment.stamina-=leapt.staminaCost;input.leap={speed:leapPreview.speed,up:leapPreview.up};}
      if(leap.phase==="aim"&&!leapt.launch){input.moveX=0;input.moveZ=0;input.run=false;input.jump=false;}
      if(leapt.reason)equipment.message=leapt.reason==="landing"?leapPreview.reason:leapt.reason==="stamina"?"Endurance insuffisante pour ce bond.":"Le bond est indisponible pendant cette action.";
      equipment.energy=actor.cloakEnergy;
      const reconControl=first?pendingRecon:undefined;if(first)pendingRecon=undefined;
      const reconCommand:Parameters<typeof stepIslesEquipmentV268>[1]["reconCommand"]=reconControl==="scout"||reconControl==="patrol"?{type:reconControl,
        point:aimTarget?{x:aimTarget.x,y:aimTarget.y+3,z:aimTarget.z}:{x:actor.x+Math.sin(actor.facing)*8,y:actor.y+3,z:actor.z+Math.cos(actor.facing)*8}}:reconControl;
      const meleeNow=first&&(once("KeyE")||once("KeyJ"));
      // A blow of the blade on a hunter of the room in reach: the room's rules decide (friendly fire, Bad Blood, duel).
      if(meleeNow&&realtime?.status==="open"&&living&&living.deadFor<=0){
        const reach=realtime.remotes(performance.now()).filter(other=>other.state.health>0&&Math.hypot(other.state.x-actor.x,other.state.z-actor.z)<=2.6)
          .sort((a,b)=>Math.hypot(a.state.x-actor.x,a.state.z-actor.z)-Math.hypot(b.state.x-actor.x,b.state.z-actor.z))[0];
        if(reach){
          const pvpNote=(text:string)=>{living.log.push(text);if(living.log.length>4)living.log.shift();};
          // In rivalry, a blow outside a consented duel never kills (islesRoomModesV1); a duel won by this blow gives its honour.
          const out=islesRoomModeHitV1(roomModeId,resolveIslesHunterHitV1(pvp,pvpRules,roomCombat,{attacker:{id:hunterId,badBlood:bible?.badBlood.status==="bad-blood",sanctuary:false,health:living.health},
            target:{id:reach.id,badBlood:false,sanctuary:false,health:reach.state.health},damage:pvpRules.hit.maxDamage/2,timeSeconds:seconds}),reach.state.health,roomModesRules);
          pvp=out.state;
          if(out.honor>0){living.honor+=out.honor;if(worldProfile){worldProfile.honor+=out.honor;worldDirty=true;}pvpNote("Duel gagné contre "+reach.name+" · honneur + "+out.honor);}
          if(out.damage>0){realtime.send({type:"hunterHit",to:reach.id,damage:out.damage,weapon:"blade"});pvpNote("Coup porté à "+reach.name+".");}
          else if(out.reason==="common-ground")pvpNote("Pas de tir ami dans cette salle : la lame s’arrête.");
          if(out.fault)bibleFaults.push({kind:out.fault,witnesses:1,place:reach.name});
        }
      }
      const arsenal=stepIslesEquipmentV268(equipment,{dt,actor,loadout:hunter.loadout,targets:weaponTargets(),groundBiomaskV5:groundBiomaskSurfaceV5(),
        clear:(a,b)=>islesProjectileSegmentClearV283(map,a,b),visible:lineClear,groundHeight,health:beforeHealth,maxHealth:armor.maxHealth,
        melee:meleeNow,firePressed:(!fpsActive||fpsHeldSlot==="weapon"&&!gearInHand&&gear===undefined)&&first&&once("KeyF"),
        fireHeld:(!fpsActive||fpsHeldSlot==="weapon"&&!gearInHand&&gear===undefined)&&held("KeyF"),
        aimPoint:fpsFirePoint??(selectedWeapon==="plasma-caster"?(plasmaLock?.progress===1?plasmaLock.point:undefined):aimTarget?{...aimTarget,y:aimTarget.y+1}:undefined),
        ...(fpsActive&&fpsAim?{manualGearAim:{point:fpsAim.point,targetId:fpsAim.targetId}}:{}),
        guidanceEnabled:aiming&&maskWorn&&!(match&&match.yautja.jammedFor>0),
        maskWorn,jammed:!!match&&match.yautja.jammedFor>0,reconCommand,
        switchWeapon:first&&once("KeyU"),gear,heal:first&&once("KeyH"),parry:first&&once("KeyP"),dodge:first&&once("AltLeft"),locked:actionLocked||fieldBusy||maskBusy,
        moving:Math.hypot(input.moveX,input.moveZ)>.05,rangedLocked:dueling,plasma:freeRules.player,
        // ISLES-LOT-AD: Wolf's tools act on the tracks of the ecosystem and on the human bodies of the open world only.
        ...(living&&gear!==undefined?{wolf:{sample:islesWolfSampleTargetV1(wolfRules,actor,living.vie.tracks.tracks),
          clean:islesWolfCleanTargetV1(wolfRules,actor,islesPeopleViewV1(living.people).filter(person=>person.dead),living.trophies)}}:{})});
      if(living&&arsenal.wolf?.sampled){wolf=islesWolfSampledV1(wolfRules,wolf,arsenal.wolf.sampled.species,seconds);
        living.log.push(wolfRules.text.sampled.replace("{species}",islesVieLabelV1(vieRules,arsenal.wolf.sampled.species)).replace("{seconds}",String(wolfRules.sample.seconds)));if(living.log.length>4)living.log.shift();}
      if(living&&arsenal.wolf?.cleaned){living.people=islesPeopleDissolveBodyV1(living.people,arsenal.wolf.cleaned.id);living.log.push(wolfRules.text.cleaned);if(living.log.length>4)living.log.shift();}
      recordIslesWeaponActivationsV284(weaponFeedback,arsenal.activations,seconds,actor.facing);
      if(arsenal.fired.length){lastWeaponShotAt=seconds;lastWeaponShotId=arsenal.fired[arsenal.fired.length-1];}
      if(arsenal.activations.some(activation=>activation.kind==="targeting"||activation.kind==="recon"))flashMask("scan");
      if(weaponStatuses.targets.size)arsenal.hits.push(...stepIslesWeaponStatusesV284(weaponStatuses,{dt,stopped:dead,targets:statusTargets()}));
      if(arsenal.hits.some(hit=>hit.contact==="status")){
        const currentStatusTargets=statusTargets();
        arsenal.hits=arsenal.hits.filter(hit=>hit.contact!=="status"||currentStatusTargets.some(target=>target.id===hit.targetId&&target.identity===hit.identity));
      }
      if(arsenal.acceptedGear?.length){fpsGearReceipt={id:arsenal.acceptedGear[arsenal.acceptedGear.length-1],startedAt:seconds};fpsPlasmaLock=null;fpsFirePoint=fpsAim?.point??null;}
      if(arsenal.fired.length){
        const id=arsenal.fired[arsenal.fired.length-1];
        fpsFiredReceipt={id,modelId:selectedProducedArsenal(hunter.appearance,id)?.id,startedAt:seconds};
      }
      for(const hit of arsenal.groundBiomaskHitsV5)receiveGroundMaskHitV5(hit.amount,hit.contact,hit.sourceId,hit.kind);
      const previousSupport=support.companions.map(member=>({id:member.id,x:member.x,z:member.z}));
      const supportFrom = nowMs();
      const supported=stepIslesHunterSupportV268(support,supportInput(dt));
      spent("support", supportFrom);
      for(const hit of supported.groundBiomaskHitsV6)receiveGroundMaskHitV5(hit.amount,hit.contact,hit.sourceId,hit.kind);
      for(const member of support.companions){const before=previousSupport.find(previous=>previous.id===member.id);
        supportSpeeds.set(member.id,before&&dt>0?Math.hypot(member.x-before.x,member.z-before.z)/dt:0);}
      for(const hit of supported.hits)arsenal.hits.push({targetId:hit.targetId,amount:hit.amount,weapon:"wristblades",melee:true,restrain:0,pull:0,source:hit.source});
      for(const mark of supported.marks)equipment.marks[mark.targetId]=Math.max(equipment.marks[mark.targetId]??0,mark.seconds);
      for(const push of supported.pushes){const target=nativeTarget(push.targetId);if(target){target.x+=push.dx;target.z+=push.dz;}}
      arsenal.noise=Math.max(arsenal.noise,supported.noise);
      if(compagnons.chien||compagnons.clan||compagnons.elapsed<Math.max(compagnons.recharges.chien,compagnons.recharges.clan)){
        const compagnonsFrom=nowMs(),sujets=compagnons.chien||compagnons.clan?subjects():[];
        const accompanied=stepIslesCompagnonsV1(compagnons,compagnonsRules,{dt,actor,cibles:compagnonCibles(sujets),vent:qaScentAir,
          contexte:compagnonContexte(sujets),groundAt:supportGround,clear:lineClear,paused:pausedNow});
        for(const hit of accompanied.hits)arsenal.hits.push({targetId:hit.cibleId,amount:hit.amount,weapon:"wristblades",melee:hit.source==="hound",restrain:0,pull:0,source:hit.source});
        for(const mark of accompanied.marques)equipment.marks[mark.cibleId]=Math.max(equipment.marks[mark.cibleId]??0,mark.seconds);
        arsenal.noise=Math.max(arsenal.noise,accompanied.bruit);
        if(accompanied.departs.length)equipment.message=compagnons.message;
        spent("compagnons",compagnonsFrom);
      }
      for(const hit of arsenal.hits)if(hit.pull>0)pulls.set(hit.targetId,{speed:hit.pull,remaining:hit.restrain});
      for(const [id,pull] of pulls){
        pull.remaining-=dt;
        const target=match?match.humans.find(t=>t.id===id):free?free.npcs.find(t=>t.id===id):
          id.startsWith("person:")?living?.people.people.find(t=>t.id===id.slice(7)):
          id.startsWith("animal:")?living?.fauna.animals.find(t=>t.id===id.slice(7)):undefined;
        if(!target||target.health<=0||pull.remaining<=0){pulls.delete(id);continue;}
        const y="y" in target?target.y:heightAtV1(map,...tileAtV1(map,target.x,target.z));
        const dx=actor.x-target.x,dz=actor.z-target.z,d=Math.hypot(dx,dz),travel=Math.min(Math.max(0,d-1.6),pull.speed*dt);
        if(travel<=0){pulls.delete(id);continue;}
        const next={x:target.x+dx/d*travel,y:y+1,z:target.z+dz/d*travel};
        if(heightAtV1(map,...tileAtV1(map,next.x,next.z))<=y+.45&&lineOfSightFreeV1(map,{x:target.x,y:y+1,z:target.z},next,freeRules.perception.bushCover)){
          target.x=next.x;target.z=next.z;
        }else pulls.delete(id);
      }
      if(arsenal.healed>0)setHealth(Math.min(armor.maxHealth,health()+arsenal.healed));
      for(const event of arsenal.events)audio.playSfx(event);
      if(arsenal.events.includes("slash")||arsenal.events.includes("plasma"))lastFpsAttack=seconds;
      input.dodgeSpeed=arsenal.dodgeSpeed||arsenal.lungeSpeed;
      if(arsenal.bounce>0)actor={...actor,vy:Math.max(actor.vy,arsenal.bounce),grounded:false};
      arsenal.noise*=fieldLoad.noiseMultiplier;
      actor={...actor,cloakEnergy:equipment.energy};
      if(arsenal.events.includes("slash")||arsenal.events.includes("plasma")||equipment.melee.defensePhase!=="neutral")actor={...actor,cloaked:false};
      const decoys=equipment.gadgets.filter(g=>g.gear==="audio-decoy").map(g=>({...g,range:equipment.gearStats[g.gear].rangePx/40}));
      if(match){match.yautja.actor=actor;match.decoysV268=decoys;match.supportTargetsV268=supportTargets();match.weaponNoiseV268=arsenal.noise;match.thermalVisibilityV268=fieldcraft.mud.thermalVisibility;}
      if(free){free.player.actor=actor;free.decoysV268=decoys;free.supportTargetsV268=supportTargets();free.thermalVisibilityV268=fieldcraft.mud.thermalVisibility;}
      if (match) {
        (trainer?.step ?? stepReverseHuntV1)(match, {...input, strike: false, plasma: false, trophyHeld: held("KeyT"),
          selfDestruct: first && once("Enter"), acceptDuel: first && once("KeyY"), thermal}, map, rules, {movement:stepMovement, cloak, people: reversePeople}, dt);
        if (hazards) stepReverseHazardsV2(hazards, match, map, reverseHazards, dt);
        actor = match.yautja.actor;
        for(const hit of arsenal.hits){
          const before=nativeTarget(hit.targetId)?.health??0;
          if(!hit.status&&hit.contact!=="status")recordFieldDamage(hit);
          const accepted=applyReverseWeaponHitV268(match,rules,hit,reversePeople);
          confirmWeaponContact(hit,before,accepted);
          if(accepted)confirmWeaponHitV284(hit,before);
        }
        if (match.yautja.jammedFor > 0) {thermal = false;vision="normal";}
      } else if (free && world) {
        const huntFrom = nowMs();
        stepFreeHuntV1(free, {...input, useReadyWeapon: false, strike: false, plasma: false, trophyHeld: held("KeyT")&&!fieldBusy&&free.carried.length<armor.carryingCapacity, interact: first && once("KeyG")},
          world, freeRules, {movement:stepMovement, cloak}, dt);
        spent("hunt", huntFrom);
        actor = free.player.actor;
        for(const hit of arsenal.hits){
          const before=nativeTarget(hit.targetId)?.health??0;
          if(!hit.status&&hit.contact!=="status")recordFieldDamage(hit);
          const accepted=applyFreeHuntWeaponHitV268(free,world,freeRules,hit);
          confirmWeaponContact(hit,before,accepted);
          if(accepted)confirmWeaponHitV284(hit,before);
        }
      } else if (archipelago && living) {
        // Infestation: G frees or finishes a taken host (Shift+G: extraction with the medikit; carrying a larva: operate on oneself),
        // E tears off a parasite that holds the hunter, the comma switches the tracker of the mask.
        const roomGesture = (act: InfestationRoomActV1) => infestationRoom!.act(act, infestationRoomFrame ?? {now: performance.now() / 1000, peers: [], inbox: [],
          self: {x: actor.x, z: actor.z, facing: actor.facing, health: living.health, cloaked: actor.cloaked}});
        if (infestation && infestationRoom && infestationRoomFrame && first && living.deadFor <= 0 && (infestationRoomClient() || infestationRoom.leading())) {
          // In a room, a client's gestures go to the host's game; a led creature bites with E.
          const say = (text: string) => { if (text) { living.log.push(text); if (living.log.length > 4) living.log.shift(); } };
          if (infestationRoom.leading()) { if (once("KeyE")) infestationRoomCommands.push("bite"); }
          else if (!infestationOver(infestation)) {
            if (once("KeyE")) say(roomGesture("struggle"));
            if (once("KeyG")) { say(roomGesture(held("ShiftLeft", "ShiftRight") ? "extract" : "free")); pressed.delete("KeyG"); }
          }
        } else if (infestation && first && !infestation.game.core.outcome && living.deadFor <= 0) {
          const me = {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z, alive: living.health > 0};
          const say = (text: string) => { if (text) { living.log.push(text); if (living.log.length > 4) living.log.shift(); } };
          if (once("KeyE")) for (const event of islesInfestationStruggleV1(infestation, INFESTATION_HUNTER_ID)) say(event.text);
          const hosts = infestation.game.core.carriers.some(item => !item.hunter && Math.hypot(item.x - actor.x, item.z - actor.z) <= 3)
            || infestation.game.hive.hives.some(hive => hive.cocoons.some(item => Math.hypot(item.x - actor.x, item.z - actor.z) <= 3))
            || infestation.game.core.carriers.some(item => item.hunter && item.hostId === INFESTATION_HUNTER_ID);
          // The host of a room: the same gesture, and the deed of a host delivered goes on the board.
          if (hosts && once("KeyG")) { const act = infestationRoom && infestationRoomFrame && infestationRoomHost ? {message: roomGesture(held("ShiftLeft", "ShiftRight") ? "extract" : "free")} : islesInfestationActV1(infestation, me, held("ShiftLeft", "ShiftRight"));
            say(act.message); pressed.delete("KeyG"); }
        }
        // Weather of the island under the hunter: it drains the cloak, slows the pace and stops boats and aircraft.
        const place = archipelago.placeAt(actor.x, actor.z), islandId = place?.islandId ?? "";
        // Events of the archipelago (escape, eruption, drives): their people, their weather, their lava bombs.
        // Per step: G free of the vehicles, kills and wounds of the hunter, reports (read by the mission under way).
        let gFree = false, missionCivilianHurt = false, missionReported = false;
        // ISLES-LOT-AO: no trial of the suite is started while a boss of a mission fights or waits for its choice (islesInteractPriorityV1).
        const gBossFight = !!living.boss && living.boss.boss !== ISLES_HUNTER_ENFORCER_BOSS_V1 && (living.boss.status === "fighting" || living.boss.status === "awaitingChoice");
        const gTrial = islesInteractAmbientV1(interactPriorityRules, null, gBossFight).trial;
        const bossHits: {damage: number; weapon: IslesBossWeaponV1; target?: string}[] = [];
        const bossHitSources:IslesWeaponHitV268[]=[];
        const bossHitOwnerIdentity=liveBossIdentityV284();
        const missionKills: {id: string; type: string; weapon?: "blade" | "plasma"}[] = [];
        // Lot R: beasts killed this step, for the `prey` step of a mission (with the ones the recipe adds).
        const missionPrey: {species: string; weapon?: "blade" | "plasma"}[] = qaMissionPrey.splice(0);
        /** Lot W: the legendaries taken this step, told to the `legendary` step of the mission under way. */
        const missionLegend: {id: string; weapon?: "blade" | "plasma"}[] = qaMissionLegend.splice(0);
        for (const queued of qaMissionKills.splice(0)) if (living.mission.id) missionKills.push({id: queued.target ? islesMissionTargetIdV1({id: living.mission.id} as never, living.mission.step) : "qa", type: "qa", weapon: queued.weapon});
        // Worthy kills of this step, told to the contracts and the bounties of the free hunt.
        const huntKills: {target: string; weapon: "blade" | "plasma"; seen: boolean; person?: string}[] = [];
        huntKills.push(...qaHuntKills.splice(0));
        const eventLog = (text: string) => { living.log.push(text); if (living.log.length > 4) living.log.shift(); };
        // The world event of the season (islesBibleSuite2V1, Bible 18.2) joins them as facets: its lines are told by its own log.
        const baseEvents = islesActiveEventsV1(eventsRules, seed, worldHour(), living.forcedEvents);
        const seasonEvents = islesSuite2SeasonEventsV1(ISLES_SUITE2_RULES_V1, seasonEventsJson as unknown as IslesSeasonEventsRulesV1,
          suite2SeasonForced ?? suite2SeasonNow().id, worldHour(), seed, suite2SeasonForcedAt);
        if (seasonEvents.key !== suite2Season.key) for (const line of islesSuite2SeasonLogV1(suite2Season.active, seasonEvents.active)) eventLog(line);
        if (archipelago && (seasonEvents.key !== suite2Season.key || JSON.stringify(seasonEvents.flood ?? {}) !== JSON.stringify(suite2Season.flood ?? {}))) {
          const zones = islesSuite2FloodZonesV1(ISLES_SUITE2_RULES_V1, seasonEvents.flood, archipelago.sites, id => archipelago.siteAltitude(id));
          suite2Flood = {zones, ...islesSuite2FloodCutsV1(ISLES_SUITE2_RULES_V1, zones, zones.length ? archipelago.roads() : [], map.tileMeters, (tx, tz) => archipelago.tileAt(tx, tz).height)};
        }
        suite2Season = seasonEvents;
        const events = [...baseEvents, ...seasonEvents.facets], eventsKey = islesEventsKeyV1(events);
        if (eventsKey !== living.eventsKey) {
          const was = new Set(living.events.map(event => event.rule.id)), now = new Set(events.map(event => event.rule.id));
          const told = (id: string) => !islesSuite2IsSeasonFacetV1(id, seasonEventsJson as unknown as IslesSeasonEventsRulesV1);
          for (const event of events) if (!was.has(event.rule.id) && told(event.rule.id)) eventLog(event.rule.start);
          for (const event of events) if (!was.has(event.rule.id) && told(event.rule.id)) filEvents.push({type: "worldEvent", id: event.rule.id, label: event.rule.label, island: event.rule.island});
          for (const event of living.events) if (!now.has(event.rule.id) && told(event.rule.id)) eventLog(event.rule.end);
          // The zones of the events that start or end are peopled again with their new tables (their calm people leave).
          const changed = [...events.filter(event => !was.has(event.rule.id)), ...living.events.filter(event => !now.has(event.rule.id))];
          const zones = changed.flatMap(event => Object.keys(event.rule.zones ?? {}));
          living.events = events; living.eventsKey = eventsKey;
          living.eventPeopleRules = peopleRulesFor(events, living.mission);
          living.people = islesPeopleRepopulateZonesV1(living.people, zones);
        }
        // ISLES-LOT-D (GD8): the season moves on with the play time; it weighs on the weather and lowers or raises the snow line.
        saisonSeconds = Math.min(1e9, saisonSeconds + Math.max(0, dt));
        // The profile carries the play time of the seasons; it is written with the next save of the world.
        if (worldProfile) (worldProfile.saisonsV1 ??= {seconds: 0}).seconds = saisonSeconds;
        const saison = islesSaisonAtV1(saisonsRules, saisonSeconds);
        if (saison.id !== saisonId) {
          if (saisonId) { eventLog("La saison tourne : " + saison.label + "."); worldDirty = true; }
          saisonId = saison.id; saisonWeatherRules = islesSaisonMeteoRulesV1(weatherRules, saisonsRules, saison.id);
        }
        const snowLine = islesSaisonSnowLineV1(saisonsRules, saison.id, livingJson.relief.islands[islandId as keyof typeof livingJson.relief.islands]?.snowLine,
          livingJson.weatherRules.altitude.coldAbove);
        const weatherOptions = {altitude: actor.y, snowLine,
          // Below or inside, no rain nor wind: the air is still.
          forceType: inside ? "clair" : qaWeather ?? islesEventWeatherV1(living.events, islandId)};
        living.weather = islesWeatherAtV1(saisonWeatherRules, climates.get(islandId) ?? "", worldHour(), seed, weatherOptions);
        const w = living.weather;
        // ISLES-LOT-D (LD8): the ground keeps the last blocks of weather: mud, fords in flood, snow cover. Indoors it stays dry.
        {
          const blockHours = saisonWeatherRules.weatherRules.blockHours, block = Math.floor(worldHour() / blockHours);
          const key = islandId + "|" + saison.id + "|" + block + "|" + (weatherOptions.forceType ?? "");
          const typeAt = (hours: number) => islesWeatherAtV1(saisonWeatherRules, climates.get(islandId) ?? "", hours, seed, weatherOptions).type;
          if (key !== solKey) { solKey = key; solTypes = islesSolHistoriqueV1(saisonsRules, typeAt, worldHour(), blockHours).types; }
          sol = inside ? {wetness: 0, snow: 0} : islesSolV1(saisonsRules, solTypes, worldHour() / blockHours - block);
          const was = solEffet.state;
          solEffet = islesSolEffetV1(saisonsRules, sol, kindAtV1(map, Math.floor(actor.x / map.tileMeters), Math.floor(actor.z / map.tileMeters)));
          if (solEffet.state !== was && solEffet.state !== "sec") eventLog("Sol : " + solEffet.label + ".");
        }
        const groundPace = w.moveFactor * solEffet.moveFactor;
        const before = living.vehicles;
        // Drivers who saw the hunter: a frightened one speeds away, one who fights or lies dead at the wheel stops (an aircraft flies on).
        const reactions: Record<string, "flee" | "stop" | "hold"> = islesDriverReactionsV1(living.people);
        for (const v of before) if (v.cls === "air" && reactions[v.id] === "stop") delete reactions[v.id];
        // Weather: a boat or an aircraft under way goes on to its next stop, then waits there until it clears (it never jumps).
        for (const v of before) if ((islesWeatherStopsV1(w, v.kind) || suite2Season.stops.includes(v.kind)) && v.stopped && v.stopId) reactions[v.id] = "hold";
        for (const [id, reaction] of Object.entries(reactions)) if (living.reacting[id] !== reaction) {
          const v = before.find(item => item.id === id), name = v ? livingJson.transports[v.kind as keyof typeof livingJson.transports]?.label ?? v.kind : "véhicule";
          if (reaction === "hold" && id !== living.riding) continue;
          living.log.push(reaction === "flee" ? "Le conducteur du " + name + " prend peur et accélère." : reaction === "hold" ? "Le " + name + " attend à quai la fin du mauvais temps." : "Le " + name + " s’arrête.");
          if (living.log.length > 4) living.log.shift();
        }
        living.reacting = reactions;
        if (peopleRules.crews?.reactions) living.delays = islesVehicleDelaysStepV1(living.delays, reactions, peopleRules.crews.reactions, dt);
        const vehiclesFrom = nowMs();
        living.vehicles = islesVehiclesAtV1(living.network, worldClock.worldSeconds(seconds + dt), {x: actor.x, z: actor.z, radius: 420}, {delays: living.delays})
          // Aircraft keep clear of the relief between two stops, whatever their cruise altitude.
          .map(v => v.cls === "air" && !v.stopped ? {...v, y: Math.max(v.y, Math.min(v.y + AIR_CLEARANCE, archipelago.tileAt(Math.floor(v.x / map.tileMeters), Math.floor(v.z / map.tileMeters)).height + AIR_CLEARANCE * Math.min(1, v.speed / 20)))} : v);
        // The streets around the hunter: cars on their lanes, keeping to their side, stopping at the lights and the crossings.
        {
          // The cars step at 30 Hz at most (measured: the road was the largest part of the simulation in Calder).
          const roadFrom = nowMs(), hour = worldHour() % 24;
          living.roadDt += dt;
          const roadDt = living.roadDt >= 1 / 30 ? living.roadDt : 0;
          if (roadDt) living.roadDt = 0;
          const stepped = !roadDt ? {road: living.road, events: []} : stepIslesVieRoadV1(living.road, vieRoadRules, map, actor, {seed, hour, dt: roadDt, weather: w.type,
            pedestrians: living.people.people.filter(person => !person.dead && Math.hypot(person.x - actor.x, person.z - actor.z) < 160).map(person => ({x: person.x, z: person.z})),
            obstacles: living.vehicles.filter(v => v.cls === "route").map(v => ({id: v.id, x: v.x, z: v.z, yaw: v.yaw, length: v.length, speed: v.speed}))});
          living.road = stepped.road;
          for (const event of stepped.events) if (event.type === "accident" || event.type === "secours-sur-place" || event.type === "bouchon") { living.log.push(event.text); if (living.log.length > 4) living.log.shift(); }
          // The sea is built once, the first time the hunter is in the world, a few milliseconds per step so that no frame
          // stalls (ISLES-VIE-PERF: about 0.9 s of ways in one step otherwise); the boats are a function of the clock.
          if (!living.sea) {
            living.seaBuild ??= createIslesVieSeaBuildV1(vieSeaRules, id => zoneAt(id), seed, (x, z) => archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters)).kind === "water");
            living.sea = living.seaBuild.step(VIE_SEA_BUILD_MS);
          }
          spent("road", roadFrom);
        }
        spent("vehicles", vehiclesFrom);
        // The cable car of Mount Hollow runs on the Bible's line (islesStoryCableCarV2): a cabin that rolls along the cable under its sag,
        // and stops once over the void, swaying, while the fight of I-AN-23 is under way. It replaces the timetable cabin of K1 near the hunter.
        if (cableLine) {
          const rolled = stepIslesStoryCableCarV2(cableRules, cable, cableLine, {fight: !!bible?.annexes.active["I-AN-23"]}, dt);
          cable = rolled.state;
          for (const event of rolled.events) if (event.type === "stoppedOverVoid") { living.log.push("La cabine s’arrête au-dessus du vide et balance."); if (living.log.length > 4) living.log.shift(); }
          const pose = islesStoryCabinPoseV2(cableRules, cable, cableLine);
          if (Math.hypot(pose.x - actor.x, pose.z - actor.z) < 900) {
            const still = pose.docked || pose.stopped;
            living.vehicles = [...living.vehicles.filter(v => v.lineId !== cableRules.line), {id: cableRules.line + "#bible", lineId: cableRules.line, kind: "telepherique", cls: "câble",
              x: pose.x, y: pose.y, z: pose.z, yaw: Math.PI / 2 - pose.heading, speed: still ? 0 : cableRules.speed, stopped: still,
              stopId: pose.docked ? (cable.t >= 1 ? cableRules.to.zone : cableRules.from.zone) : null, nextStopId: cable.direction === 1 ? cableRules.to.zone : cableRules.from.zone,
              length: cableRules.cabin.length, width: cableRules.cabin.width, height: cableRules.cabin.height, reverse: cable.direction === -1}];
          }
        }
        const rideNote = (text: string) => { living.log.push(text); if (living.log.length > 4) living.log.shift(); };
        const mine = living.riding ? living.vehicles.find(v => v.id === living.riding) : undefined;
        const was = living.riding ? before.find(v => v.id === living.riding) : undefined;
        if (first && once("KeyG")) {
          if (living.riding) {
            // Let go: down to the nearest ground beside the vehicle; a jump from a moving vehicle costs a part of a fall (islesHunterClingV1).
            const released = cling && mine && was ? stepIslesHunterClingV1(clingRules, cling, was, mine, {dt: 0, cloaked: actor.cloaked, raining: false, healthShare: 1,
              groundY: heightAtV1(map, ...tileAtV1(map, actor.x, actor.z)), release: true}).fall : null;
            const to = landing(actor.x + 4, actor.z + 4);
            actor = createIslesActorV1(map, to.x, to.z, cloak); living.riding = null; cling = null;
            if (released?.damage) { living.health -= recordIslesDamageV1(damageLedger, "chute", released.damage, "vehicule"); living.hurtAt = seconds; rideNote("Saut du véhicule en marche : − " + released.damage); }
          } else if (!passDoorway()) {
            // A doorway (4 m) comes before a vehicle (reached from its whole length): an entrance often stands by a stop.
            // At the start of a trial of the Bible suite (its G hint shown last frame), G starts the trial: a passing vehicle does not take it.
            const trialStart = !!suiteOut?.render.trialRings.some(trial => trial.start && trial.rings.length > 0
              && Math.hypot(trial.rings[0].x - actor.x, trial.rings[0].z - actor.z) <= ISLES_BIBLE_SUITE_HOST_V1.trialStartMeters);
            // ISLES-LOT-X: G at the cue of a mission to find (Bio-mask in a vision, no mission under way) reads the cue; a vehicle
            // passing by (a night truck at the abattoir of Steelwater) took that G before, and the mission never started.
            const cueAtHand = !living.mission.id && maskWorn && vision !== "normal" && missionCuesNear().some(cue => islesMissionCueInReachV1(missionRules, cue, actor));
            // ISLES-LOT-AO: the action of the mission under way (the final choice over Hale, a clue to read with G) comes before a
            // vehicle to cling to: the snowmobile parked by the radio room of I-MP-08 took the G of the register (islesInteractPriorityV1).
            const gMission = missionRules.list.find(item => item.id === living.mission.id), gStep = gMission?.steps[living.mission.step];
            const gTarget = gMission && gStep?.kind === "target" ? living.people.people.find(person => person.id === islesMissionTargetIdV1(gMission, living.mission.step)) : undefined;
            const gClaim = islesInteractMissionClaimV1(missionRules, {fallen: living.deadFor > 0 || living.health <= 0, mission: gMission, state: living.mission,
              boss: living.boss ? {status: living.boss.status, choiceByInteract: living.boss.boss !== grayCampaign.mara.boss.id, away: bossChoiceCarriedAway} : null,
              hunter: missionHunter(gStep as {place?: string} | undefined), inside: inside?.placeId ?? null, zoneAt, placeAt: missionPlaceAt,
              target: gTarget ? {x: gTarget.x, z: gTarget.z, calm: gTarget.state === "idle" || gTarget.state === "walk", dead: gTarget.dead} : null});
            const near = trialStart || cueAtHand || !islesInteractAmbientV1(interactPriorityRules, gClaim, gBossFight).vehicle ? undefined : living.vehicles.find(v => Math.hypot(v.x - actor.x, v.z - actor.z) < v.length / 2 + 6 && Math.abs(v.y + v.height - actor.y) < 16);
            if (near) {
              // A Yautja does not sit in a vehicle: he clings to its roof, its flank or its underside, from the nearest point of its body.
              const sin = Math.sin(near.yaw), cos = Math.cos(near.yaw), dx = actor.x - near.x, dz = actor.z - near.z;
              const along = Math.max(-near.length / 2, Math.min(near.length / 2, dx * sin + dz * cos)), across = Math.max(-near.width / 2, Math.min(near.width / 2, dx * cos - dz * sin));
              const grab = grabIslesHunterClingV1(clingRules, near, {x: near.x + along * sin + across * cos, z: near.z + along * cos - across * sin,
                y: Math.max(near.y, Math.min(near.y + near.height, actor.y)), vx: actor.vx, vz: actor.vz}, {random: Math.random});
              rideNote(grab.message);
              if (grab.state) {
                cling = grab.state; living.riding = near.id;
                const at = islesHunterClingPointV1(clingRules, near, grab.state);
                actor = {...actor, x: at.x, y: at.y, z: at.z, vx: 0, vy: 0, vz: 0, climbing: false, swimming: false};
              }
            }
            else {
              const fragment = living.deadFor <= 0 && living.health > 0 ? fragmentAtFeet() : undefined;
              if (worldProfile && fragment && recordAltarFragment(worldProfile, fragment)) {
                worldDirty = true;
                eventLog(fragment.id + " · " + fragment.title + " · " + fragment.text);
              } else gFree = true;
            }
          }
        } else if (mine && was && cling) {
          // Clinging (islesHunterClingV1): the hold wears with speed, jolts, turns, rain and wounds; « , » moves to the next hold.
          const offered = islesHunterClingAnchorsV1(clingRules, mine), next = offered[(offered.indexOf(cling.anchor) + 1) % Math.max(1, offered.length)];
          const gripped = stepIslesHunterClingV1(clingRules, cling, was, mine, {dt, cloaked: actor.cloaked, raining: ["pluie", "orage", "tempete", "blizzard", "neige"].includes(w.type),
            healthShare: living.health / armor.maxHealth, groundY: heightAtV1(map, ...tileAtV1(map, actor.x, actor.z)), shiftTo: first && once("Comma") && next !== cling.anchor ? next : undefined});
          for (const event of gripped.events) rideNote(event === "warn" ? "La prise faiblit." : event === "shifted" ? "Nouvelle prise : " + clingRules.anchors[gripped.state?.anchor ?? cling.anchor].label + "." : "Prise perdue : le chasseur tombe.");
          if (gripped.state) {
            cling = gripped.state;
            actor = {...actor, x: gripped.position.x, y: gripped.position.y, z: gripped.position.z, vx: 0, vy: 0, vz: 0, facing: gripped.position.yaw};
          } else {
            cling = null; living.riding = null;
            const to = landing(gripped.position.x, gripped.position.z);
            actor = createIslesActorV1(map, to.x, to.z, cloak);
            if (gripped.fall?.damage) { living.health -= recordIslesDamageV1(damageLedger, "chute", gripped.fall.damage, "prise"); living.hurtAt = seconds; rideNote("Chute : − " + gripped.fall.damage); }
          }
          if (input.cloak) actor = {...actor, cloaked: !actor.cloaked && actor.cloakEnergy >= cloak.minToEngage};
          const energy = actor.cloaked ? actor.cloakEnergy - cloak.drainPerSecond * w.cloakDrain * dt : Math.min(cloak.capacity, actor.cloakEnergy + cloak.regenPerSecond * dt);
          actor = {...actor, cloakEnergy: Math.max(0, energy), cloaked: actor.cloaked && energy > 0};
        } else if (mine && was) {
          // Carried by the roof or the deck: the hunter keeps his place on a vehicle that moves and turns.
          const to = islesRideStepV1(was, mine, actor);
          // The hunter walks on the roof or the deck at a walking pace, and stays on it: G steps off.
          const pace = movement.walkSpeed * groundPace * dt, wx = to.x + input.moveX * pace, wz = to.z + input.moveZ * pace;
          const stay = islesVehicleDeckV1(mine, wx, wz).inside ? {x: wx, z: wz} : to;
          const moving = stay !== to && Math.hypot(input.moveX, input.moveZ) > 0.1;
          actor = {...actor, x: stay.x, y: islesVehicleDeckV1(mine, stay.x, stay.z).deckY, z: stay.z, vx: moving ? input.moveX * movement.walkSpeed : 0, vy: 0,
            vz: moving ? input.moveZ * movement.walkSpeed : 0, facing: moving ? Math.atan2(input.moveX, input.moveZ) : actor.facing};
          if (input.cloak) actor = {...actor, cloaked: !actor.cloaked && actor.cloakEnergy >= cloak.minToEngage};
          // The cloak keeps its own life on a roof: it drains with the weather, gives out when empty, recovers when off.
          const energy = actor.cloaked ? actor.cloakEnergy - cloak.drainPerSecond * w.cloakDrain * dt : Math.min(cloak.capacity, actor.cloakEnergy + cloak.regenPerSecond * dt);
          actor = {...actor, cloakEnergy: Math.max(0, energy), cloaked: actor.cloaked && energy > 0};
        } else {
          if (living.riding) { living.riding = null; cling = null; }
          // In the flood water of the season the hunter wades (ISLES-FINITIONS-MONDE); below ground in a network V2, the water of
          // the weather slows the pace (1 elsewhere: unchanged).
          const wade = islesSuite2FloodWadeV1(ISLES_SUITE2_RULES_V1, islesSuite2FloodDepthV1(suite2Flood.zones, actor.x, actor.z, actor.y));
          const souterrainMove = souterrainHere()?.moveFactor ?? 1;
          if (living.deadFor <= 0) actor = stepIslesActorV1(actor, input, map, {...stepMovement, walkSpeed: stepMovement.walkSpeed * groundPace * souterrainMove * wade, runSpeed: stepMovement.runSpeed * groundPace * souterrainMove * wade,
            swimSpeed: stepMovement.swimSpeed * swimFactor},
            {...cloak, drainPerSecond: cloak.drainPerSecond * w.cloakDrain, runDrainPerSecond: cloak.runDrainPerSecond * w.cloakDrain}, dt).actor;
          // The long swim (islesHunterSwimGrappleV1): endurance and breath; an exhausted swimmer slows down, and drowns once out of breath.
          const swum = stepIslesHunterSwimV1(swim, swimRules, {dt, swimming: actor.swimming, moving: Math.hypot(input.moveX, input.moveZ) > 0.1, sprint: input.run, dive: actor.swimming && held("Space"),
            masked: maskWorn, climate: climates.get(islandId) ?? "", weather: w.type, trophies: living.trophies.carried.length});
          swim = swum.state; swimFactor = swum.speedFactor; swimExposure = actor.swimming ? swum.exposure : 1;
          for (const event of swum.events) if (event === "dived" || event === "surfaced") rideNote(event === "dived" ? "Le chasseur plonge : sous l’eau, les humains le voient à peine." : "Le chasseur refait surface.");
          for (const event of swum.events) if (event === "tired" || event === "exhausted" || event === "drowning") rideNote(event === "tired" ? "La nage épuise le chasseur." : event === "exhausted" ? "À bout de forces dans l’eau : regagnez la rive." : "Le chasseur se noie.");
          if (swum.damage > 0 && living.deadFor <= 0) { living.health -= recordIslesDamageV1(damageLedger, "eau", swum.damage); living.hurtAt = seconds; }
        }
        // Rain, storms and ash make the cloak shimmer: it is seen from further away.
        const cloakSight = w.cloakFlicker ? livingJson.weatherRules.cloakFlickerSight : 1;
        // Wildlife of the island: it flees, charges or hunts; the wrist blades and the plasma caster answer.
        const h = {...livingJson.hunter,health:armor.maxHealth}, note = (text: string) => { living.log.push(text); if (living.log.length > 4) living.log.shift(); };
        // Lava bombs of an eruption around the summit.
        const lava = living.deadFor <= 0 && !living.riding ? islesEventHazardDamageV1(living.events, zoneAt, actor, worldClock.worldSeconds(seconds), worldClock.worldSeconds(seconds + dt), seed) : 0;
        if (lava > 0) { living.health -= recordIslesDamageV1(damageLedger, "evenement", lava, "lave"); living.hurtAt = seconds; note("Bombe de lave : − " + lava); suiteShake = islesSuiteShakeExplosionV1(suiteShake, shakeRules, "lava", 0, suiteShakeSetting()); }
        const fired = arsenal.events.includes("plasma");
        if (fired) living.plasmaAt = seconds;
        // Lot F (IA3): an incident leaves its mark on the zone where it took place, for some game days.
        const zoneIncident = (kind: string, x: number, z: number) => {
          const at = islesCivilsZoneAtV1(archipelago, x, z);
          if (at) living.civilsMemoire = islesZoneIncidentV1(living.civilsMemoire, ISLES_CIVILS_MEMOIRE_V1, at, kind, worldHour() * 60);
        };
        if (fired) zoneIncident("tir", actor.x, actor.z);
        const faunaFrom = nowMs();
        {
          // The groups show up as their island (islesVieFaunaV1) and their zone around the hunter (lot H) allow.
          const byIsland = islesVieFaunaRulesV1(vieRules, living.vie, worldHour() / 24), islandPresent = byIsland.presentV1;
          faunaRules = islesSignatureFaunaRulesV1(withoutGrayBeast({...byIsland, presentV1: (group: Parameters<NonNullable<typeof islandPresent>>[0]) =>
            (!islandPresent || islandPresent(group)) && islesEcosystemeGroupPresentV2(ecoV2, ecoV2Rules, group)}));
        }
        // ISLES-LOT-D (GD8): the season keeps some fauna away (reptiles in winter, migrating birds), on top of the populations.
        faunaRules = islesSaisonFaunaRulesV1(faunaRules, saisonsRules, saison, species => vieRules.species[species]?.class);
        // ISLES-IA-ANIM-2: the smell rides the wind of the world, drawn from the seed, the island and the shared clock (same for every hunter of a room).
        const scentWind = inside ? null : islesEcosystemWindV1(vieRules.eco, islandId, worldHour(), seed, w.type);
        const scentAir = islesScentAirV2(scentWind, w.type, scentWind ? islesWindGustV2(ISLES_FAUNA_SENSES_V2.wind, seed + "|" + islandId, worldClock.worldSeconds(seconds)) : 1);
        qaScentAir = scentAir;
        const faunaBeforeArena = new Map(living.fauna.animals.map(animal => [animal.id, {x: animal.x, z: animal.z}]));
        const stepped = stepIslesFaunaV1(living.fauna, islesAiFaunaRulesV1(faunaRules, aiMultipliers()), archipelago, {x: actor.x, y: actor.y, z: actor.z, cloaked: actor.cloaked, moving: Math.hypot(actor.vx, actor.vz) > 0.5,
          noise: arsenal.noise||undefined, decoys,supportTargetsV268:supportTargets(),groundBiomaskV6:groundBiomaskSurfaceV5}, {hour: worldHour() % 24, day: Math.floor(worldHour() / 24)}, {humanSight: w.humanSight * swimExposure, noiseCover: w.noiseCover, cloakSight, wind: scentAir}, dt);
        living.fauna = stepped.state;
        // Lot AR: while a mission boss fights or waits for its choice, no beast enters its arena (those inside walk out).
        const bossArena = islesBossArenaV1(living.boss, living.boss ? bossRules.bosses[living.boss.boss] as unknown as IslesBossArenaDefV1 | undefined : null);
        qaBossArena = bossArena;
        if (bossArena) living.fauna = {...living.fauna, animals: living.fauna.animals.map(animal => {
          const was = faunaBeforeArena.get(animal.id) ?? animal, at = islesBossArenaKeepOutV1(bossArena, was, animal, dt);
          return at.x === animal.x && at.z === animal.z ? animal : {...animal, x: at.x, z: at.z};
        })};
        // The legendary of the island, on the days it is met, once the hunter comes near its zone (once per game).
        if (worldProfile) [...(livingJson.legendaries as unknown as IslesFaunaLegendaryV1[]), ...islandLegends].forEach((legend, index) => {
          if (legend.island !== islandId || worldProfile.legendariesTaken.includes(legend.id) || islesStoryLegendaryHeldV2(storyHuntRules, legend.id, worldProfile.missions)
            // ISLES-LOT-W: the `legendary` step of the mission under way calls it at its hours, whatever the day.
            || (islesMissionLegendaryV1(missionRules, living.mission) !== legend.id && !islesFaunaLegendaryDayV1(legend, index, Math.floor(worldHour() / 24), seed))
            || !islesLegendaryIslandDueV1(legendRulesJson as unknown as IslesLegendaryRulesV1, legend.id, {hour: worldHour() % 24})) return;
          // ISLES-LOT-C: after enough escapes it waits in another territory. ISLES-LOT-T: out of its hours, at rest at its den.
          const where = islesLegendaryPlaceV1(legend.id, worldHour() % 24, worldProfile.legendaryMemoryV1, legend.zone), at = zoneAt(where.zone);
          if (at && Math.hypot(actor.x - at.x, actor.z - at.z) < 300 && !living.fauna.animals.some(animal => animal.id === "leg:" + legend.id)) {
            living.fauna = islesFaunaSpawnLegendaryV1(living.fauna, faunaRules, archipelago, legend, at);
            filEvents.push({type: "legendarySeen", id: legend.id, label: legend.name});
            note("Une présence rôde : " + legend.name + "."); const moved = islesLegendaryRelocatedNoteV1(LEGEND_MIND, legend.name, where); if (moved) note(moved);
            if (where.phase) { legendStart = {...legendStart, [legend.id]: where.phase}; note(islesLegendaryDenNoteV1(legend.name, archipelago.sites.find(site => site.id === where.zone)?.label ?? where.zone)); }
            else { const rest = {...legendStart}; delete rest[legend.id]; legendStart = rest; }
          }
        });
        // ISLES-LOT-X: the `prey` step of the mission under way: when the populations brought no beast of its species near its zone,
        // one adult of it is put there, so that the step never hangs on the draw of the fauna (it counts as any beast of the species).
        {
          const prey = islesMissionPreyV1(missionRules, living.mission), at = prey && prey.island === islandId && !inside ? zoneAt(prey.zone) : null;
          if (prey && at && Math.hypot(actor.x - at.x, actor.z - at.z) < (missionRules.discovery?.preyCallMeters ?? 250)
            && !living.fauna.animals.some(animal => !animal.dead && animal.species === prey.species && Math.hypot(animal.x - actor.x, animal.z - actor.z) < (missionRules.discovery?.preyCallMeters ?? 250)))
            living.fauna = islesFaunaSpawnMissionPreyV1(living.fauna, faunaRules, archipelago, prey.species, at, prey.id);
        }
        // The legendaries of the season (islesBibleSuite2V1, Bible 18.1): the same engine, drawn apart from those of the islands.
        suite2Legends = islesSuite2SeasonLegendsV1(ISLES_SUITE2_RULES_V1, (seasonsRulesJson as unknown as IslesSeasonsRulesV1).list.find(item => item.id === (suite2SeasonForced ?? suite2SeasonNow().id)) ?? null,
          bible?.scenes.flags ?? []);
        if (worldProfile) suite2Legends.forEach((legend, index) => {
          const metToday = islesFaunaLegendaryDayV1(legend, ISLES_SUITE2_RULES_V1.seasonLegendaries.dayIndexOffset + index, Math.floor(worldHour() / 24), seed);
          const at = zoneAt(legend.zone);
          if (!islesSuite2LegendDueV1(ISLES_SUITE2_RULES_V1, legend, {island: islandId, taken: worldProfile.legendariesTaken, metToday, zone: at, hunter: actor,
            present: living.fauna.animals.some(animal => animal.id === "leg:" + legend.id)}) || !at) return;
          living.fauna = islesFaunaSpawnLegendaryV1(living.fauna, faunaRules, archipelago, legend, at);
          filEvents.push({type: "legendarySeen", id: legend.id, label: legend.name});
          note("La saison amène un grand animal : " + legend.name + ".");
        });
        // ISLES-LOT-C: the conduct of the legendaries near the hunter, and what they remember of him (saved in the profile).
        if (worldProfile) { const mind = stepIslesLegendaryMindV1({fauna: living.fauna, hunter: actor, memory: worldProfile.legendaryMemoryV1, state: legendMind, day: Math.floor(worldHour() / 24),
          zoneOf: id => islesLegendaryZoneV1(LEGEND_MIND, id, worldProfile.legendaryMemoryV1, "").zone, startOf: id => legendStart[id], dt});
          living.fauna = mind.fauna; legendMind = mind.state; mind.notes.forEach(note);
          if (mind.changed) { worldProfile.legendaryMemoryV1 = mind.memory; worldDirty = true; }
          // ISLES-LOT-T: a ruse is told the first time the legendary shows it in an appearance.
          for (const [id, entry] of Object.entries(legendMind)) { const key = id + ":" + entry.phase;
            if (!legendRusesSaid.has(key)) { const ruse = islesLegendaryRuseNoteV1(id, entry.name, entry.phase); if (ruse) { legendRusesSaid.add(key); note(ruse); } } }
          // ISLES-LOT-AF: the crimes of the Boucher told by the radio (one a night at most); he only walks Calder once enough were told.
          { const told = stepIslesBoucherCrimesV1(worldProfile.boucherCrimesV1, {worldHours: worldHour(), seed, taken: worldProfile.legendariesTaken.includes(ISLES_BOUCHER_RULES_V1.id), flags: bible?.annexes.flags});
            if (told.report) { worldProfile.boucherCrimesV1 = told.crimes; worldDirty = true; note(told.report.text); if (told.report.met) note(told.report.met);
              if (suite) suite.radioLine = {topic: told.report.topic, text: told.report.text, until: worldClock.worldSeconds(seconds) + told.report.showSeconds}; } }
          // ISLES-LOT-T: the human legendary of the island (Le Boucher de Calder) put in the world as a named person, in his hours or at his den.
          for (const [id, spec] of Object.entries(LEGEND_ROUTINES.legendaries)) {
            const legend = spec.person && spec.island === islandId ? islesLegendaryByIdV1(legendRulesJson as unknown as IslesLegendaryRulesV1, id) : undefined;
            if (!legend || !spec.person || worldProfile.legendariesTaken.includes(id) || living.people.people.some(person => person.id === "leg:" + id)
              || !islesLegendaryDayV1(legend, Math.floor(worldHour() / 24), seed) || !islesLegendaryIslandDueV1(legendRulesJson as unknown as IslesLegendaryRulesV1, id, {hour: worldHour() % 24, crimes: worldProfile.boucherCrimesV1?.count ?? 0})) continue;
            const where = islesLegendaryPlaceV1(id, worldHour() % 24, worldProfile.legendaryMemoryV1, legend.zone), at = zoneAt(where.zone);
            if (!at || Math.hypot(actor.x - at.x, actor.z - at.z) > LEGEND_ROUTINES.personMeters.spawn) continue;
            living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, {id: "leg:" + id, type: spec.person.type, x: at.x, z: at.z});
            living.people = {...living.people, people: living.people.people.map(person => person.id !== "leg:" + id ? person
              : {...person, label: legend.name, health: Math.round(person.health * spec.person!.health), maxHealth: Math.round(person.maxHealth * spec.person!.health)})};
            filEvents.push({type: "legendarySeen", id, label: legend.name});
            note("Une présence rôde : " + legend.name + "."); if (where.resting) note(islesLegendaryDenNoteV1(legend.name, archipelago.sites.find(site => site.id === where.zone)?.label ?? where.zone));
          }
          const legendPeople = living.people.people.filter(person => person.id.startsWith("leg:"));
          if (legendPeople.length || Object.keys(legendPersons).length) {
            const step = stepIslesLegendaryPersonsV1({persons: legendPeople.map(person => ({id: person.id.slice(4), x: person.x, z: person.z, health: person.health, maxHealth: person.maxHealth, dead: person.dead})),
              hunter: actor, memory: worldProfile.legendaryMemoryV1, state: legendPersons, names: Object.fromEntries(legendPeople.map(person => [person.id.slice(4), person.label])),
              zoneOf: id => islesLegendaryZoneV1(LEGEND_MIND, id, worldProfile.legendaryMemoryV1, "").zone, day: Math.floor(worldHour() / 24)});
            legendPersons = step.state; step.notes.forEach(note);
            if (step.flee.length) living.people = {...living.people, people: living.people.people.map(person => step.flee.includes(person.id.slice(4)) && person.id.startsWith("leg:") && !person.dead ? {...person, state: "flee"} : person)};
            if (step.changed) { worldProfile.legendaryMemoryV1 = step.memory; worldDirty = true; }
            // ISLES-LOT-AF: his own conduct (shadows, strikes with the hatchet, vanishes), run by the state machine of the people.
            const led = stepIslesBoucherConductV1({persons: legendPeople.map(person => ({id: person.id.slice(4), x: person.x, z: person.z, health: person.health, maxHealth: person.maxHealth, dead: person.dead, seeing: person.seeing, unseen: person.unseen})),
              hunter: actor, state: legendConduct, memory: worldProfile.legendaryMemoryV1, names: Object.fromEntries(legendPeople.map(person => [person.id.slice(4), person.label])), flee: step.flee,
              startOf: id => islesLegendaryPlaceV1(id, worldHour() % 24, worldProfile.legendaryMemoryV1, "").phase, knownSeconds: living.eventPeopleRules.tuning?.loseSeconds ?? ISLES_PEOPLE_TUNING_V1.loseSeconds, dt});
            legendConduct = led.state; led.notes.forEach(note); living.people = islesBoucherApplyConductV1(living.people, led.conducts);
          } }
        spent("fauna", faunaFrom);
        const peopleFrom = nowMs();
        for (const event of stepped.events) {
          if(event.type==="ground-hit")receiveGroundMaskHitV5(event.hit.amount,event.hit.contact,event.hit.sourceId,event.hit.kind);
          if (event.type === "attack" && living.deadFor <= 0) { if(event.targetId)damageSecondaryTargetV284(event.targetId,event.damage);else if(!living.riding&&!islesBossArenaInsideV1(qaBossArena,actor)){living.health -= recordIslesDamageV1(damageLedger,"bete",hudHitV1(receiveHunterHitV3(event.damage,"animal:"+event.animalId),"animal:"+event.animalId),living.fauna.animals.find(animal=>animal.id===event.animalId)?.species??"inconnue"); living.hurtAt = seconds;} }
          if (event.type === "flushed") note("Envol : " + islesVieLabelV1(vieRules, event.species));
          if (event.type === "scented" && event.drift > 0.35 && seconds - scentNoteAt >= (ISLES_FAUNA_SENSES_V2.wind?.noteSeconds ?? 20)) { scentNoteAt = seconds; note(islesScentNoteV2(ISLES_FAUNA_SENSES_V2.scentReaction, islesVieLabelV1(vieRules, event.species), event.outcome)); }
          if (event.type === "preyKilled") note("Un " + islesVieLabelV1(vieRules, event.predator) + " abat un " + islesVieLabelV1(vieRules, event.prey) + ".");
        }
        // Lot H (IA4): the zones around the hunter, then the chain reactions (scavengers, betraying birds, blood).
        let ecoV2Noise = 0;
        {
          const ecoFrom = nowMs(), hours = worldHour(), at = {x: actor.x, z: actor.z, islandId: islandId || null};
          ecoV2Note(stepIslesEcosystemeV2(ecoV2, ecoV2Rules, {hours, hunter: at, siteAt: ecoV2Site}).events, actor, note);
          const reacted = islesEcosystemeReactV2(ecoV2, ecoV2Rules, {hours, seconds, wind: scentWind,
            hunter: {...at, bleeding: living.deadFor <= 0 && seconds - living.hurtAt <= ecoV2Rules.data.reactions.blood.hurtSeconds},
            animals: living.fauna.animals, flushed: stepped.events.flatMap(event => event.type === "flushed" ? [event] : [])});
          for (const order of reacted.steer) { const animal = living.fauna.animals.find(item => item.id === order.id); if (animal) islesEcosystemeSteerV2(animal, order); }
          ecoV2Note(reacted.events, actor, note);
          ecoV2Noise = reacted.noise;
          spent("ecosystemeV2", ecoFrom);
        }
        // The ecosystem: the populations reach the game day, the animals near the hunter lay their tracks.
        {
          const day = worldHour() / 24, sizes = faunaGroupSizes(living.fauna), daysBefore = living.vie.pop.days;
          living.vie = stepIslesVieFaunaV1(living.vie, vieRules, {hours: worldHour(), weatherType: w.type,
            animals: living.fauna.animals.map(a => ({id: a.id, species: a.species, x: a.x, z: a.z, airborne: a.airborne, hurt: a.hurt, dead: a.dead,
              young: islesVieMemberV1(vieRules, a, sizes.get(a.group) ?? 1, day).role === "jeune"})),
            preyKilled: stepped.events.flatMap(event => event.type === "preyKilled" ? [{prey: event.prey, x: event.x, z: event.z}] : []),
            // ISLES-LOT-D (LD8): mud and snow keep the footprints longer, a ford in flood keeps none.
            surfaceAt: (x, z) => islesSolEffetV1(saisonsRules, sol, kindAtV1(map, Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters))).trackSurface ?? "default"});
          living.trackText = islesVieNearestTrackV1(living.vie, vieRules, actor);
          // ISLES-LOT-AD: a mask calibrated by Wolf's syringe reads the trail of its species when no track is underfoot.
          const wolfSpecies = islesWolfSpeciesV1(wolf, seconds);
          if (wolfSpecies && !living.trackText && maskWorn) living.trackText = islesWolfTrailTextV1(wolfRules, islesWolfTrailV1(wolfRules, wolf, living.vie.tracks.tracks, actor, seconds), islesVieLabelV1(vieRules, wolfSpecies), seconds, wolf);
          // The profile keeps the populations of each new game day (written with the next save).
          if (worldProfile && !standaloneRiteQuiet && living.vie.pop.days !== daysBefore) { worldProfile.ecosystemV1 = exportIslesViePopulationV1(living.vie); worldProfile.ecosystemeV2 = exportIslesEcosystemeV2(ecoV2, ecoV2Rules); }
        }
        // People of the island: unarmed ones are forbidden prey, armed ones report, shoot and call their reinforcements.
        // The island that knows the hunter gives its alarms faster and lets its alert fall slower (islesVieResidentsV1).
        living.residents = stepIslesVieResidentsV1(living.residents, vieResidents, worldHour() / 24);
        const aiPeopleRules = islesAiPeopleRulesV1(living.eventPeopleRules, aiMultipliers());
        // Lot F: the four reactions of the civilians, and the tension of the zones (patrols, wary people, emptier streets).
        living.civilsMemoire = stepIslesCivilsMemoireV1(living.civilsMemoire, ISLES_CIVILS_MEMOIRE_V1, worldHour() * 60);
        const civilRules = islesCivilsPeopleRulesV1(islandId ? islesViePeopleRulesV1(living.residents, vieResidents, islandId, aiPeopleRules) : aiPeopleRules,
          ISLES_CIVILS_MEMOIRE_V1, vieResidents as unknown as IslesCivilsResidentsV1, living.civilsMemoire, islesCivilsZoneAtV1(archipelago, actor.x, actor.z), worldHour() * 60,
          !islesPeopleDayV1(worldHour() % 24), archipelago.sites);
        if (seconds < qaRevealUntil) living.people = {...living.people, people: islesQaRevealV1(living.people.people, peopleRules.types, actor, qaRevealRadius).people};
        const lived = stepIslesPeopleV1(living.people, civilRules, archipelago, {x: actor.x, y: actor.y, z: actor.z, cloaked: actor.cloaked, moving: Math.hypot(actor.vx, actor.vz) > 0.5, shotTargetV3:islesShotTargetV3(actor),groundBiomaskV6:groundBiomaskSurfaceV5,
          // Birds taking off near the hunter betray him (lot H): their flight carries as far as a noise.
          noise: Math.max(arsenal.noise||0, ecoV2Noise)||undefined, decoys,supportTargetsV268:supportTargets(), riding: living.riding, regardHaut: verticalite.regardHaut}, {hour: worldHour() % 24, day: Math.floor(worldHour() / 24)}, islesDetectionPeopleWeatherV1(ISLES_SQUADS_RULES_V1, islesTraverseeWeatherV1({humanSight: w.humanSight * swimExposure, noiseCover: w.noiseCover, cloakSight, thermalContrast: w.thermalContrast*fieldcraft.mud.thermalVisibility, wind: scentAir}, couloirIci), w.type), dt,
          living.vehicles);
        living.people = lived.state;
        if (grille) { const rung = grille.alarm(living.people, peopleRules, seconds); living.people = rung.people; if (rung.text) note(rung.text); }
        spent("people", peopleFrom);
        for (const event of lived.events) {
          if(event.type==="shot"&&event.groundHitV5)receiveGroundMaskHitV5(event.groundHitV5.amount,event.groundHitV5.contact,"person:"+event.by,"hitscan");
          if(event.type==="shot"&&event.groundHitV6)receiveGroundMaskHitV5(event.groundHitV6.amount,event.groundHitV6.contact,event.groundHitV6.sourceId,event.groundHitV6.kind);
          if (event.type === "shot" && event.hit && living.deadFor <= 0) { if(event.targetId)damageSecondaryTargetV284(event.targetId,event.damage);else{living.health -= recordIslesDamageV1(damageLedger,"humain",hudHitV1(receiveHunterHitV3(event.damage,"person:"+event.by,event.contactV3),"person:"+event.by),living.people.people.find(person=>person.id===event.by)?.type??"inconnu"); living.hurtAt = seconds;} }
          if (event.type === "report") { note("Signalé : alerte " + event.level); missionReported = true; zoneIncident("signalement", actor.x, actor.z);
            if (islandId) living.residents = islesVieWitnessV1(living.residents, vieResidents, islandId, "appel", worldHour() * 60, peopleRules.alert.max).state; }
          if (islesBibleSuiteSpottedV1([event])) suiteSpotted = true;
          if (event.type === "reinforcements" && event.count) note("Renforts : " + event.count + " (" + event.service + ")");
          if (event.type === "panic") zoneIncident("panique", actor.x, actor.z);
          if (event.type === "panic" && islandId) living.residents = islesVieWitnessV1(living.residents, vieResidents, islandId, actor.cloaked ? "apercu-camoufle" : "apercu", worldHour() * 60, peopleRules.alert.max).state;
          if (event.type === "lost") note("Ils ont perdu votre trace.");
          // ISLES-FINITIONS-IA-HUD: an adult caught the smell on the wind (one line every `noteSeconds` at most).
          if (event.type === "scented" && seconds - peopleScentNoteAt >= ISLES_PEOPLE_SCENT_V2.noteSeconds) {
            const line = islesPeopleScentNoteV2(ISLES_PEOPLE_SCENT_V2, living.people.people.find(person => person.id === event.by)?.label ?? "passant", event.role);
            if (line) { peopleScentNoteAt = seconds; note(line); }
          }
          if (event.type === "armed") {
            const who = living.people.people.find(person => person.id === event.by);
            note((who?.label ?? "Quelqu’un") + (who?.aboard ? " (à bord)" : "") + " prend son arme" + (event.provoked === "struck" ? " pour se défendre" : " : c’est une proie"));
          }
        }
        // IA2 (islesRumeursV1): a civilian who films the hunter shares the video; it feeds the rumour of the island (and what the
        // island knows: the `video` event of the notoriety), and the rumour draws visitors near the place filmed.
        {
          const shared = stepIslesRumeursV1(living.rumeurs, ISLES_RUMEURS_V1, vieResidents as unknown as Parameters<typeof stepIslesRumeursV1>[2],
            {dt, minute: worldHour() * 60, people: living.people.people, types: peopleRules.types, placeAt: (x, z) => islesCivilsZoneAtV1(archipelago, x, z)});
          living.rumeurs = shared.state;
          for (const video of shared.events) living.residents = islesVieWitnessV1(living.residents, vieResidents, video.islandId, "video", worldHour() * 60, peopleRules.alert.max).state;
          if (islandId && !inside && living.deadFor <= 0) {
            const present: Partial<Record<IslesRumeurVisitorKindV1, number>> = {};
            for (const person of living.people.people) { const visitor = person.dead ? null : islesRumeurKindOfTypeV1(person.type); if (visitor) present[visitor] = (present[visitor] ?? 0) + 1; }
            const due = islesRumeurVisitorsDueV1(living.rumeurs, ISLES_RUMEURS_V1, {islandId, minute: worldHour() * 60, hunter: actor, present, seed});
            living.rumeurs = due.state;
            for (const spawn of due.spawns) living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, spawn);
          }
        }
        // Children (owner's limit, answer 12): never a target; a child who newly sees the hunter out of his cloak costs honour
        // (once per cooldown, islesResidentsNotorietyV1), and brings panic and the highest alert.
        {
          const seeing = new Set(living.people.people.filter(person => !person.dead && person.seeing && peopleRules.types[person.type]?.child).map(person => person.id));
          const fresh = [...seeing].some(id => !living.childSeen.has(id));
          living.childSeen = seeing;
          const scared = fresh && !actor.cloaked && islandId ? islesVieChildWitnessV1(vieResidents, living.people.people, peopleRules.types, {kind: "chasseur-vu", x: actor.x, z: actor.z}, peopleRules.alert.max) : null;
          if (scared) {
            zoneIncident("enfant-effraye", actor.x, actor.z);
            const told = islesVieWitnessV1(living.residents, vieResidents, islandId, "enfant-effraye", worldHour() * 60, peopleRules.alert.max);
            living.residents = told.state;
            living.people = islesPeopleTrespassV1(living.people, peopleRules, scared.alertLevel, actor.x, actor.z);
            if (told.outcome.honor) { living.honor += told.outcome.honor; if (worldProfile) { worldProfile.honor = Math.max(0, worldProfile.honor + told.outcome.honor); worldDirty = true; } }
            note(scared.label + (told.outcome.honor ? " · honneur " + told.outcome.honor : "") + " · alerte " + islesPeopleAlertV1(living.people).level);
          }
        }
        // The residents of the zone: the people near get a name, a home and clothes of their own (every 2 s of play).
        if (seconds - living.bindAt > 2) {
          const residentsFrom = nowMs();
          living.bindAt = seconds;
          const zone = archipelago.sites.find(site => Math.hypot(site.x - actor.x, site.z - actor.z) < 260), sites = islesVieSitesV1(archipelago), hour = worldHour();
          if (zone) living.residents = islesVieBindV1(living.residents, vieResidents, sites, zone.id, seed, {hour: hour % 24, day: hour / 24},
            living.people.people.filter(person => !person.dead && Math.hypot(person.x - actor.x, person.z - actor.z) < 140).map(person => ({id: person.id, type: person.type})),
            {alertLevel: islesPeopleAlertV1(living.people).level, rain: w.type === "pluie" || w.type === "orage"});
          const near = living.people.people.filter(person => !person.dead && living.residents.bound[person.id]).sort((a, b) => Math.hypot(a.x - actor.x, a.z - actor.z) - Math.hypot(b.x - actor.x, b.z - actor.z))[0];
          const card = near && Math.hypot(near.x - actor.x, near.z - actor.z) < 8 ? islesVieCardV1(living.residents, vieResidents, near.id) : null;
          const services = zone ? islesVieServicesTextV1(vieResidents, zone.stamp, {hour: hour % 24, day: hour / 24}, islesPeopleAlertV1(living.people).level) : null;
          // The scan of a resident takes the place of the shops' line: the left panel stays short.
          const hereZone = islesCivilsZoneAtV1(archipelago, actor.x, actor.z), wary = hereZone ? islesZoneMemoryTextV1(living.civilsMemoire, ISLES_CIVILS_MEMOIRE_V1, hereZone.zoneId, hour * 60) : null;
          const signal = islandId ? islesRumeurSignalTextV1(living.rumeurs, ISLES_RUMEURS_V1, islandId, islandNames.get(islandId) ?? islandId, hour * 60) : null;
          living.vieLines = [card ? "Scan : " + card.split("\n").join(" · ") : services ?? "", wary ?? "", signal ?? "",
            islandId ? islandNames.get(islandId) + " te connaît : " + islesVieNotorietyTextV1(living.residents, vieResidents, islandId, islandNames.get(islandId) ?? islandId, hour / 24) : ""].filter(Boolean);
          if (worldProfile) worldProfile.residentsV1 = exportIslesVieResidentsV1(living.residents);
          if (worldProfile) { if (Object.keys(living.civilsMemoire.zones).length) worldProfile.civilsMemoireV1 = living.civilsMemoire; else delete worldProfile.civilsMemoireV1; }
          if (worldProfile) { if (Object.keys(living.rumeurs.islands).length) worldProfile.rumeursV1 = islesRumeursSaveV1(living.rumeurs); else delete worldProfile.rumeursV1; }
          spent("residents", residentsFrom);
        }
        // Restricted zones raise the alert at once, the first time the hunter crosses into them.
        const restricted = living.deadFor <= 0 ? restrictedSites.find(site => Math.hypot(site.x - actor.x, site.z - actor.z) < peopleRules.restricted.radiusMeters) : undefined;
        if (restricted && trespassing !== restricted.id) {
          living.people = islesPeopleTrespassV1(living.people, peopleRules, restricted.level, actor.x, actor.z);
          zoneIncident("zone-interdite", actor.x, actor.z);
          note("Zone interdite : " + restricted.label + " · alerte " + islesPeopleAlertV1(living.people).level);
        }
        trespassing = restricted?.id ?? null;
        {
          const lotE = stepIslesSquadsV1(squads, ISLES_SQUADS_RULES_V1, {people: living.people, peopleRules, world: archipelago, island: islandId, dt, weatherType: w.type,
            hunter: {x: actor.x, y: actor.y, z: actor.z, cloaked: actor.cloaked, moving: Math.hypot(actor.vx, actor.vz) > 0.5, thermalVisible: fieldcraft.mud.thermalVisibility > 0.2},
            covered: !!inside, sites: restrictedSites, quiet: living.deadFor > 0 || qaQuietCordon});
          squads = lotE.state; living.people = lotE.people; lotE.notes.forEach(text => note(text));
        }
        // The cordon of ARGOS (islesCordonV1): entering a closed island sets the alert to 4 (the army answers); during the
        // siege, on Ironhook, the alert never falls under its floor (islesSiegeIronhookV1).
        if (worldProfile && !qaQuietCordon) {
          cordonUpdate(note);
          const entered = living.deadFor <= 0 ? islesCordonEnterV1(cordonRules, cordonStage, cordonIsland, islandId) : null;
          if (entered) {
            living.people = islesPeopleTrespassV1(living.people, peopleRules, entered.alert, actor.x, actor.z, entered.service);
            note(entered.text + " · alerte " + islesPeopleAlertV1(living.people).level);
          }
          cordonIsland = islandId;
          // On a closed island every alert, even a new one after the last fell to 0, is answered by the army.
          living.people = islesPeopleForceServiceV1(living.people, islandId && !islesCordonOpenV1(cordonRules, cordonStage, islandId) ? cordonRules.responder : undefined);
          // The floor of the old siege (islesSiegeAlertFloorV1) is gone: the suite's siege asks its alert through `alertAtLeast`.
          // A sabotage of the cordon: hold G at its point.
          const sab = living.deadFor <= 0 ? stepIslesCordonSabotageV1(cordonRules, sabotage, {stage: cordonStage, done: worldProfile.cordon?.sabotages ?? [], hunter: actor,
            held: held("KeyG") && !living.riding, dt, pointOf: sabotagePoint}) : null;
          sabotage = sab?.state ?? createIslesCordonSabotageV1(); sabotageNear = sab?.near ?? null;
          if (sab?.done) {
            worldProfile.cordon = islesCordonSaveV1(worldProfile.cordon, {sabotage: sab.done}); worldDirty = true;
            note(cordonRules.sabotages[sab.done].done);
            if (islesGrayhavenCordonFallenV1(grayCordon, cordonProgress()?.cordon?.sabotages ?? [])) {
              note(grayCordon.fallen.text); worldProfile.cordon = islesCordonSaveV1(worldProfile.cordon, {flags: [grayCordon.fallen.flag]});
            }
            cordonUpdate(note);
          }
        }
        // The last lair of the surface visited, where the hunter rises after a death (islesBibleSuite2V1, Bible 11.4).
        if (living.deadFor <= 0) {
          const lairBefore = suite2Respawn.lastLair;
          suite2Respawn = stepIslesSuite2RespawnV1(ISLES_SUITE2_RULES_V1, suite2Respawn, suite2Lairs, actor, peopleRules.lairs.radiusMeters);
          // Kept in the profile of the Isles (ISLES-FINITIONS-MONDE), written with the next save.
          if (worldProfile && suite2Respawn.lastLair !== lairBefore) { const kept = islesSuite2RespawnSaveV1(ISLES_SUITE2_RULES_V1, suite2Respawn); if (kept) { worldProfile.suite2RespawnV1 = kept; worldDirty = true; } }
          const flooded = islesSuite2FloodNoteV1(ISLES_SUITE2_RULES_V1, suite2Flood.barriers, actor, suite2FloodTold);
          if (flooded) { suite2FloodTold.add(flooded.id); note(flooded.text); }
        }
        // Back alive at a lair: every mark of the alert is cleared, level 5 included. Rising there after a death is not coming back alive.
        if (living.deadFor <= 0 && islesPeopleAlertV1(living.people).level > 0 && islesSuite2LairClearsAlertV1(suite2Respawn)) {
          const lair = lairSites.find(site => Math.hypot(site.x - actor.x, site.z - actor.z) < peopleRules.lairs.radiusMeters);
          if (lair) { living.people = islesPeopleClearAlertV1(living.people, peopleRules); note("Rentré vivant au repaire : " + lair.text + ". Les marques s’effacent."); }
        }
        // Trophies: hold T beside an animal or an armed adversary brought down; bring them back alive to a lair.
        if (living.deadFor <= 0) {
          const bodies = nearbyTrophyBodies();
          const atLair = lairSites.some(site => Math.hypot(site.x - actor.x, site.z - actor.z) < peopleRules.lairs.radiusMeters);
          const taken = stepIslesTrophyV1(living.trophies, armurerieTrophyRules(), {held: held("KeyT")&&!fieldBusy&&living.trophies.carried.length<armor.carryingCapacity, x: actor.x, z: actor.z, time: seconds, atLair,
            worldSeconds: worldProfile?.worldSeconds ?? seconds}, bodies, dt);
          living.trophies = worldProfile
            ? openExpiredIslesBossSpoilsV1(worldProfile, living.trophies, taken.state, seconds) : taken.state;
          if (taken.revealing && actor.cloaked) actor = {...actor, cloaked: false};
          for (const event of taken.events) {
            if (event.type === "taken") filEvents.push({type: "trophyTaken", island: islandId});
            if (event.type === "delivered") filEvents.push({type: "trophyDelivered", island: islandId, count: event.count});
            if (event.type === "taken") { note("Trophée pris : " + event.trophy.label + ". Rapportez-le à un repaire pour le garder."); sound.cue("trophy"); suiteOnboardingEvents.push({type: "trophy"}); }
            if (event.type === "picked") note("Trophées retrouvés : " + event.count + ".");
            if (event.type === "lost") note("Trophées perdus : " + event.count + ".");
            if (event.type === "delivered") {
              const delivered = deliverIslesTrophiesV1(living.trophies);
              if (delivered.trophies.length) suiteOnboardingEvents.push({type: "trophyStored", amount: delivered.trophies.length});
              living.trophies = delivered.state; living.honor += event.bonus;
              if (worldProfile) {
                worldProfile.trophies.push(...delivered.trophies);
                clearDeliveredIslesBossSpoilsV1(worldProfile, delivered.trophies);
                worldProfile.honor += event.bonus;
                worldDirty = true;
              }
              note("Trophées rapportés au repaire : " + event.count + " · honneur + " + event.bonus + ".");
            }
          }
        }
        for(const impact of arsenal.hits){
          // The Bible suite: no blow while combat is forbidden (the feast of the port), none on its non-combatants or children;
          // blows on Thar-Kesh and on the siege's boats and helicopter go to the host.
          if(suite){
            if(suiteCombatForbidden&&impact.amount>0){equipment.message=suiteCombatForbidden;continue;}
            if((impact.targetId.startsWith("person:")||impact.targetId.startsWith("animal:"))&&suiteShielded.has(impact.targetId.slice(7)))continue;
            if(impact.targetId==="suite:thar"){suiteTharHits.push({damage:impact.amount,weapon:impact.melee?"blade":"plasma"});continue;}
            if(impact.targetId.startsWith("suite:prop:")){const id=impact.targetId.slice(11),left=(suitePropHealth.get(id)??0)-impact.amount;suitePropHealth.set(id,left);
              if(left<=0){const prop=suiteProps.get(id);if(prop){suiteVehicles.push({x:prop.x,z:prop.z});suiteShake=islesSuiteShakeExplosionV1(suiteShake,shakeRules,"vehicle",Math.hypot(prop.x-actor.x,prop.z-actor.z),suiteShakeSetting());}suiteProps.delete(id);suitePropHealth.delete(id);note("Véhicule détruit.");}continue;}
            if(impact.targetId.startsWith("person:")&&impact.amount>0){const victim=living.people.people.find(person=>person.id===impact.targetId.slice(7));
              suiteAttacked=true;if(victim){suiteHurt.push(victim.type);if(!victim.armed&&islandId===ISLES_SUITE_GRAYHAVEN_RULES_V1.island)suiteRestesHurt=true;}}
            if(impact.targetId.startsWith("suite:veh:")){const id=impact.targetId.slice(10);
              suiteSiegeHits.push(id==="helicoptere"?{type:"helicopterHit",damage:impact.amount}:{type:"boatHit",boat:id,damage:impact.amount});continue;}
          }
          if(impact.targetId.startsWith("inf:")){
            // Infestation: the game owns its bodies; a blade meets the acid blood (islesInfestationKitV1).
            if(infestation&&impact.amount>0&&infestationRoomClient()){
              // A client of a room: the blow goes to the host's game, which alone says whether it counts.
              const target=infestationTargetsNow(infestation).find(item=>item.id===impact.targetId);
              const contact=impact.melee?"blade":impact.contact==="status"?"status":"projectile";
              infestationRoom!.strike(impact.targetId,impact.amount,{weapon:impact.weapon,contact,distance:target?Math.hypot(target.x-actor.x,target.z-actor.z):10});
              confirmWeaponContact(impact,target?.health??0,!!target);
            } else if(infestation&&impact.amount>0){
              const target=islesInfestationTargetsV1(infestation,actor).find(item=>item.id===impact.targetId);
              const struck=islesInfestationStrikeV1(infestation,impact.targetId,impact.amount,{weaponId:impact.weapon,contact:impact.melee?"blade":impact.contact??"projectile",
                distance:target?Math.hypot(target.x-actor.x,target.z-actor.z):10,armorId:hunter.loadout.armorId});
              infestationRoom?.strike(impact.targetId,impact.amount,{weapon:impact.weapon,contact:impact.melee?"blade":"projectile",distance:0},struck.events);
              if(struck.hunterDamage>0){living.health-=recordIslesDamageV1(damageLedger,"infestation",struck.hunterDamage,"sang acide");living.hurtAt=seconds;}
              if(struck.message)note(struck.message);
              confirmWeaponContact(impact,target?.health??0,struck.dealt>0);
            }
            continue;
          }
          const before=subjects().find(target=>target.id===impact.targetId)?.health??NaN;
          if(!impact.status&&impact.contact!=="status")recordFieldDamage(impact);
          if(impact.targetId==="boss"&&living.boss){
            // A status pulse retains the wounded body. It cannot retarget a new armour part.
            // The data of each part says which weapon can break it (islesBossHitTargetV1): Hale's shoulder gun and Petrov's jammer
            // take the blade as Mara's bracelet does; plasma still meets the part first.
            const bossWeapon:IslesBossWeaponV1=impact.melee?"blade":"plasma";
            const part=islesBossHitTargetV1((living.boss.boss===grayCampaign.mara.boss.id?grayCampaign.mara.boss:bossRules.bosses[living.boss.boss])?.parts,living.boss.parts,bossWeapon,impact.contact==="status");
            bossHits.push({damage:impact.amount,weapon:bossWeapon,...(part?{target:part}:{})});
            bossHitSources.push(impact);
            const last=bossHits[bossHits.length-1];
            if(living.boss.boss===siegeRules.boss.id)realtime?.send({type:"bossHit",boss:living.boss.boss,damage:last.damage,weapon:last.weapon,...(last.target?{part:last.target}:{})});
          }else if(impact.targetId.startsWith("person:")){
            const human={id:impact.targetId.slice(7)};
            const restrained=living.people.people.find(person=>person.id===human.id);
            if(restrained&&impact.restrain>0)restrained.restrainedForV268=Math.max(restrained.restrainedForV268??0,impact.restrain);
            if(impact.amount<=0)continue;
            const victim = living.people.people.find(person => person.id === human?.id);
            const seenByOthers = living.people.people.some(person => person.id !== human.id && !person.dead && person.seeing);
            const healthBefore=victim?.health??0;
            const embuscade = grille?.frappe(seconds, !!victim?.seeing, !impact.source || impact.source === "hunter", human.id);
            if (embuscade?.text) note(embuscade.text);
            const hit = damageIslesPeopleV1(living.people, peopleRules, human.id, impact.amount * (embuscade?.degats ?? 1), {blade: impact.melee&&(!impact.source||impact.source==="hunter"), unseen: embuscade?.unseen});
            living.people = hit.state;
            confirmWeaponContact(impact,healthBefore,true);
            if (victim && !victim.armed && !peopleRules.types[victim.type]?.dog && !peopleRules.types[victim.type]?.minor && !peopleRules.types[victim.type]?.child) { missionCivilianHurt = true; bibleCivil = true; }
            if (hit.killed) missionKills.push({id: human.id, type: hit.type ?? "", weapon: impact.melee ? "blade" : "plasma"});
            if (hit.killed && victim) bibleKills.push({id: human.id, kind: "person", type: hit.type ?? "", x: victim.x, z: victim.z, blade: impact.melee, armed: victim.armed,
              honor: hit.honor, label: hit.label ?? "", fault: !!hit.fault, seen: seenByOthers});
            if (hit.killed && hit.fault) bibleFaults.push({kind: "unarmed-kill", witnesses: seenByOthers ? 1 : 0, place: placeLabel()});
            if (hit.killed) realtime?.send({type: "kill", target: human.id, kind: "person"});
            // ISLES-LOT-T: the human legendary of an island taken (Le Boucher de Calder).
            if (hit.killed && human.id.startsWith("leg:") && worldProfile && LEGEND_ROUTINES.legendaries[human.id.slice(4)]?.person && !worldProfile.legendariesTaken.includes(human.id.slice(4))) {
              const id = human.id.slice(4); worldProfile.legendariesTaken.push(id); worldDirty = true; filEvents.push({type: "legendaryTaken", id});
              note("Légendaire abattu : " + (victim?.label ?? id) + " — " + LEGEND_ROUTINES.legendaries[id].trophy + "."); }
            if (hit.killed && victim) {
              // The island learns of the kill; an adult killed before a child costs honour and brings the highest alert.
              const killIsland = archipelago.placeAt(victim.x, victim.z)?.islandId;
              zoneIncident(victim.armed ? "arme-tue" : "civil-tue", victim.x, victim.z);
              if (killIsland) {
                living.residents = islesVieWitnessV1(living.residents, vieResidents, killIsland, victim.armed ? "arme-tue" : "civil-tue", worldHour() * 60, peopleRules.alert.max).state;
                const before = islesVieChildWitnessV1(vieResidents, living.people.people, peopleRules.types, {kind: "tue-devant", x: victim.x, z: victim.z}, peopleRules.alert.max);
                if (before) {
                  const told = islesVieWitnessV1(living.residents, vieResidents, killIsland, "adulte-tue-devant-enfant", worldHour() * 60, peopleRules.alert.max);
                  living.residents = told.state;
                  living.people = islesPeopleTrespassV1(living.people, peopleRules, before.alertLevel, victim.x, victim.z);
                  if (told.outcome.honor) { living.honor += told.outcome.honor; if (worldProfile) { worldProfile.honor = Math.max(0, worldProfile.honor + told.outcome.honor); worldDirty = true; } }
                  note(before.label + (told.outcome.honor ? " · honneur " + told.outcome.honor : ""));
                }
              }
              living.residents = islesVieResidentDiedV1(living.residents, human.id, worldHour() / 24);
            }
            if (hit.killed) {
              const styled = judgeIslesHonorStyleV1(honorStyle, honorStyleRules, {honor: hit.honor, atSeconds: seconds, armed: !!victim?.armed,
                unseen: !seenByOthers && !victim?.seeing, duel: victim?.state === "combat" && !actor.cloaked, fault: !!hit.fault});
              honorStyle = styled.memory;
              const shared = shareKill(human.id, "person", styled.verdict.honor, !!hit.fault), gained = bible ? islesBibleHonorGainV1(bible, shared) : shared;
              living.honor += gained;
              if (!hit.fault && hit.honor > 0) huntKills.push({target: islesHuntKillTargetV1(huntAllRules, hit.type ?? ""), weapon: impact.melee ? "blade" : "plasma", seen: seenByOthers, person: human.id});
              if (!hit.fault && hit.honor > 0) living.trophies = recordIslesKillV1(living.trophies, human.id, {kind: hit.type ?? "humain", label: hit.label ?? "adversaire", honor: hit.honor, place: placeLabel()});
              if (worldProfile) {
                worldProfile.honor = Math.max(0, worldProfile.honor + gained);
                // With the Bible, the graduated code (lot I, GD2) decides the blame and the exile that follow the loss of honour.
                if (hit.fault && !bible) { worldProfile.faults += 1; worldProfile.reputationPenalty += 1; }
                worldDirty = true;
              }
              note(hit.fault ? (bible ? "Faute : " : "Faute grave : ") + hit.label + " n’était pas armé · honneur " + hit.honor
                : hit.honor > 0 ? hit.label + " abattu · honneur + " + gained + islesHonorStyleNoteV1(styled.verdict)
                : peopleRules.types[hit.type ?? ""]?.dog ? hit.label + " abattu · ni honneur ni faute" : hit.label + " abattu : il se défendait, aucun honneur");
            } else note(hit.label + " touché");
          }else if(impact.targetId.startsWith("annex:")){
            // A target of a side mission: destroyed at the step of islesBibleAnnexActorsV1, it counts for its side mission.
            const item=annexActors.find(entry=>"annex:"+entry.id===impact.targetId);
            if(!item||impact.amount<=0||item.destroyed)continue;
            annexHits.push({id:item.id,damage:impact.amount,blade:impact.melee});
            confirmWeaponContact(impact,item.health,true);
          }else if(impact.targetId.startsWith("graybeast:")){
            // A beast of the quarantine: its blows are resolved by islesGrayhavenBeastV1 at its step.
            const beast=grayBeasts.find(item=>"graybeast:"+item.id===impact.targetId);
            if(!beast||impact.amount<=0||beast.mode==="dead")continue;
            grayBeastHits.push({id:beast.id,damage:impact.amount,blade:impact.melee});
            confirmWeaponContact(impact,beast.health,true);
          }else if(impact.targetId.startsWith("animal:")){
            const target={id:impact.targetId.slice(7)};
            const restrained=living.fauna.animals.find(animal=>animal.id===target.id);
            if(restrained&&impact.restrain>0)restrained.restrainedForV268=Math.max(restrained.restrainedForV268??0,impact.restrain);
            if(impact.amount<=0)continue;
            const healthBefore=nativeTarget(impact.targetId)?.health??0;
            const hit = damageIslesFaunaV1(living.fauna, target.id, impact.amount);
            living.fauna = hit.state;
            confirmWeaponContact(impact,healthBefore,true);
            const legend = target.id.startsWith("leg:") ? (livingJson.legendaries as unknown as IslesFaunaLegendaryV1[]).find(item => "leg:" + item.id === target?.id)
              ?? suite2Legends.find(item => "leg:" + item.id === target?.id) ?? islandLegends.find(item => "leg:" + item.id === target?.id) : undefined;
            const name = legend ? legend.name : hit.species ? islesVieLabelV1(vieRules, hit.species) : "";
            // The ecosystem loses the animal; a young, a mother with young or a protected species cost honour.
            const struck = living.fauna.animals.find(animal => animal.id === target.id);
            let faultHonor = 0;
            if (hit.killed && hit.species && struck && !legend) {
              const islandOf = archipelago.placeAt(struck.x, struck.z)?.islandId;
              const member = islesVieMemberV1(vieRules, struck, faunaGroupSizes(living.fauna).get(struck.group) ?? 1, worldHour() / 24);
              // The mode apart (Infestation from the menu) leaves the populations of the archipelago as they were.
              if (islandOf && !standaloneRiteQuiet) {
                const lost = islesVieKillV1(living.vie, vieRules, {islandId: islandOf, species: hit.species, role: member.role});
                living.vie = lost.state; faultHonor = lost.honor;
                // Lot H: the zone loses its share and keeps the body as a carcass for the scavengers.
                ecoV2Note(islesEcosystemeKillV2(ecoV2, ecoV2Rules, {islandId: islandOf, species: hit.species, x: struck.x, z: struck.z, hours: worldHour(), seconds}).events, actor, note);
                if (worldProfile) { worldProfile.ecosystemV1 = exportIslesViePopulationV1(living.vie); worldProfile.ecosystemeV2 = exportIslesEcosystemeV2(ecoV2, ecoV2Rules); worldDirty = true; }
                if (lost.honor) { living.honor -= lost.honor; if (worldProfile) { worldProfile.honor = Math.max(0, worldProfile.honor - lost.honor); worldDirty = true; } note(lost.text + " · honneur − " + lost.honor); }
                if (lost.status) note(name + " : " + lost.status);
              }
            }
            if (hit.killed && legend && worldProfile && !worldProfile.legendariesTaken.includes(legend.id)) { worldProfile.legendariesTaken.push(legend.id); worldDirty = true; filEvents.push({type: "legendaryTaken", id: legend.id}); note("Légendaire abattu : " + legend.name + "."); }
            // Honour of an animal as in the free hunt of Verdant: more with the blade, more when nobody sees the kill.
            const unseen = !living.people.people.some(person => !person.dead && person.seeing);
            // A forbidden kill (a young, a mother with young, a protected species) brings none of the honour of its species.
            const signature = struck && !legend ? islesSignatureHonorV1(LEGEND_MIND, archipelago.placeAt(struck.x, struck.z)?.islandId, hit.species) : 1; // ISLES-LOT-C
            const worth = hit.killed && !faultHonor ? islesHuntHonorV1(Math.round(hit.honor * signature), {blade: impact.melee&&(!impact.source||impact.source==="hunter"), unseen}, freeRules.honor) : 0;
            const styledBeast = hit.killed ? judgeIslesHonorStyleV1(honorStyle, honorStyleRules, {honor: worth, atSeconds: seconds, armed: false, unseen, duel: false, fault: false}) : null;
            if (styledBeast) honorStyle = styledBeast.memory;
            const shared = hit.killed ? shareKill(target.id, "animal", styledBeast?.verdict.honor ?? 0, false) : 0, gained = bible ? islesBibleHonorGainV1(bible, shared) : shared;
            if (hit.killed) { const body = living.fauna.animals.find(animal => animal.id === target.id);
              bibleKills.push({id: target.id, kind: "animal", type: hit.species ?? "", x: body?.x ?? actor.x, z: body?.z ?? actor.z, blade: impact.melee, armed: false, honor: worth,
                label: name, fault: false, seen: !unseen, ...(legend ? {legendary: legend.id} : {}),
                ...(islesMissionWantsBeastV1(missionRules, living.mission, {species: hit.species, legendary: legend?.id, island: struck ? archipelago.placeAt(struck.x, struck.z)?.islandId : undefined}) ? {missionTarget: true} : {})}); } // ISLES-LOT-AB
            if (hit.killed && worldProfile && gained) { worldProfile.honor = Math.max(0, worldProfile.honor + gained); worldDirty = true; }
            if (hit.killed) living.trophies = recordIslesKillV1(living.trophies, target.id, {kind: hit.species ?? "animal", label: name, honor: worth, place: placeLabel()});
            if (hit.killed && worth > 0 && hit.species) huntKills.push({target: hit.species, weapon: impact.melee ? "blade" : "plasma", seen: !unseen});
            if (hit.killed && !faultHonor && hit.species) missionPrey.push({species: hit.species, weapon: impact.melee ? "blade" : "plasma"});
            if (hit.killed && legend) missionLegend.push({id: legend.id, weapon: impact.melee ? "blade" : "plasma"}); // ISLES-LOT-W
            if (hit.killed) realtime?.send({type: "kill", target: target.id, kind: "animal"});
            if (hit.killed) { living.honor += gained; note(name + " abattu" + (gained ? " · honneur + " + gained : " · aucun honneur") + (styledBeast ? islesHonorStyleNoteV1(styledBeast.verdict) : "")); } else note(name + " touché");
          }
          if(impact.targetId!=="boss")confirmWeaponHitV284(impact,before);
        }
        // The bosses of the Hale arc (islesBossV1): set when their step comes, fought, then the final choice.
        if (worldProfile) {
          // The Hale arc first; else the duel of Grayhaven, when the campaign I-GH stands at Mara's step.
          const wanted = islesMissionBossV1(missionRules, living.mission) ?? (gray.phase === "active" ? islesMissionBossV1(grayCampaign.missions, gray.mission) : null);
          if (!wanted) { if (living.boss?.boss !== ISLES_HUNTER_ENFORCER_BOSS_V1 && !suiteBossIds.has(living.boss?.boss ?? "") && !badBloodRivalBossIds.has(living.boss?.boss ?? "")) living.boss = null; grayMara = null; }
          else if (!living.boss || living.boss.boss !== wanted.boss) {
            if (wanted.kind === "boss" && !living.bossDefeated.includes(wanted.boss)) {
              const point = bossPoint(wanted);
              const near = point && (!wanted.place || inside?.placeId === wanted.place) && Math.hypot(point.x - actor.x, point.z - actor.z) < 200;
              if (point && near) {
                let hash = seed;
                for (const char of wanted.boss) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
                if (wanted.boss === grayCampaign.mara.boss.id) {
                  // « Sur le toit » : Mara waits on the nearest roof of the store (within 30 m of her point), and fights up there.
                  let roof = point, roofDistance = Infinity;
                  for (let dz = -30; dz <= 30; dz += map.tileMeters) for (let dx = -30; dx <= 30; dx += map.tileMeters) {
                    const [tx, tz] = tileAtV1(map, point.x + dx, point.z + dz), kind = kindAtV1(map, tx, tz), top = heightAtV1(map, tx, tz);
                    if ((kind === "building" || kind === "roof") && top > 2 && Math.hypot(dx, dz) < roofDistance) { roofDistance = Math.hypot(dx, dz); roof = {...tileCenterV1(map, tx, tz), y: top}; }
                  }
                  grayMara = createIslesGrayhavenMaraV1(bossRules, grayCampaign, roof, hash); living.boss = grayMara.boss; bossStatusIncarnation++;
                }
                else if (wanted.boss === siegeRules.boss.id) bossRules = withRival(islesBossRulesWithTacticsV1(islesHunterEnforcerBossRulesV1(islesGrayhavenBossRulesV1(islesStoryBossRulesV2(islesSiegeBossRulesV1(bossesJson as unknown as IslesBossesRulesV1, siegeRules, siegeHunters()), storyHuntRules), grayCampaign), badBloodRules)));
                if (wanted.boss !== grayCampaign.mara.boss.id) { living.boss = createIslesBossV1(bossRules, wanted.boss, point, hash); bossStatusIncarnation++; }
              }
            }
          }
          // The Enforcer of the clan (islesHunterBadBloodStatusV1): a Bad Blood is hunted. At the drawn date, out of interiors and of
          // another boss fight, an Enforcer comes from behind; he fights by the engine of the bosses (below) and goes away when the
          // trail is lost or the hunter redeemed; fallen, his body stays until the hunter has gone.
          if (bible) {
            const enforcing = living.boss?.boss === ISLES_HUNTER_ENFORCER_BOSS_V1, worldNow = worldClock.worldSeconds(seconds);
            const draw = () => (Math.imul(seed ^ Math.floor(worldNow * 7), 2654435761) >>> 0) / 4294967296;
            const stepped = stepIslesHunterEnforcerV1(bible.badBlood, badBloodRules, {worldSeconds: worldNow, calm: !!inside || living.deadFor > 0 || !!living.boss, random: draw});
            if (stepped.state !== bible.badBlood && !stepped.spawn) bible = {...bible, badBlood: stepped.state};
            if (stepped.spawn) {
              const ground = heightAtV1(map, ...tileAtV1(map, actor.x, actor.z));
              const point = islesHunterEnforcerSpawnPointV1(badBloodRules, {x: actor.x, z: actor.z, facing: actor.facing}, draw, (x, z) => {
                const [tx, tz] = tileAtV1(map, x, z);
                return isWalkableV1(map, tx, tz) && Math.abs(heightAtV1(map, tx, tz) - ground) <= (enforcerSpec.leapMeters ?? 6);
              });
              // No ground for him here: the date stays, he comes as soon as there is.
              if (point) {
                bible = {...bible, badBlood: stepped.state};
                living.boss = createIslesBossV1(bossRules, ISLES_HUNTER_ENFORCER_BOSS_V1, {...point, y: heightAtV1(map, ...tileAtV1(map, point.x, point.z))}, seed ^ Math.floor(worldNow));
                bossStatusIncarnation++;
                note(enforcerSpec.phases?.[0]?.text ?? enforcerSpec.label + " est sur ta piste.");
              }
            } else if (enforcing && living.boss) {
              const away = Math.hypot(living.boss.x - actor.x, living.boss.z - actor.z), fallen = living.boss.status !== "fighting";
              if (fallen ? away > 60 : islesHunterEnforcerGoesV1(bible.badBlood, badBloodRules, away)) {
                if (!fallen) note(enforcerSpec.lostText ?? enforcerSpec.label + " repart.");
                living.boss = null;
              }
            }
          }
          // Mara la Grise (I-GH-06): the engine of the bosses with what Grayhaven adds (the bracelet, its count, the backlash).
          if (living.boss && grayMara && living.boss.boss === grayCampaign.mara.boss.id && living.deadFor <= 0 && grayMara.status === "fighting") {
            const b = living.boss, sameBoss = bossHitOwnerIdentity === liveBossIdentityV284();
            const gift = gray.items.some(item => item.kind === grayCampaign.mara.giftKind);
            const out = stepIslesGrayhavenMaraV1(bossRules, grayCampaign, grayMara, {hunter: {x: actor.x, y: actor.y, z: actor.z}, cloaked: actor.cloaked, moving: Math.hypot(actor.vx, actor.vz) > 0.5,
              hits: [...(sameBoss ? bossHits : []), ...qaMaraHits.splice(0)], lineOfSight: lineOfSightFreeV1(map, {x: b.x, y: b.y + 1.7, z: b.z}, {x: actor.x, y: actor.y + 1.6, z: actor.z}, freeRules.perception.bushCover),
              canStand: (x, z) => Math.abs(heightAtV1(map, ...tileAtV1(map, x, z)) - b.origin.y) <= 1.5}, dt, gift);
            grayMara = out.state; living.boss = out.state.boss;
            if (out.hunterDamage > 0) { living.health -= recordIslesDamageV1(damageLedger, "boss", receiveHunterHitV3(out.hunterDamage, "boss"), b.boss); living.hurtAt = seconds; }
            for (const event of out.events) {
              if (event.type === "phase") note(grayCampaign.mara.boss.label + " · " + event.label + (event.text ? " : " + event.text : ""));
              else if (event.type === "line") note(event.speaker + " : « " + event.text + " »");
              else if (event.type === "partDestroyed") note("Arraché : " + event.label + ".");
              else if (event.type === "selfHarm") note("Le bracelet la brûle aussi.");
              else if (event.type === "countdownEnded") note(event.text + (event.damage ? " · − " + event.damage : ""));
              else if (event.type === "down") { note(event.prompt); grayChoice = {kind: "mara", title: grayCampaign.mara.boss.label, prompt: event.prompt, lines: [], options: event.options}; }
              else if (event.type === "defeated") note(grayCampaign.mara.boss.label + " tombe, arme en main.");
            }
          }
          if (living.boss && living.boss.boss !== grayCampaign.mara.boss.id && living.deadFor <= 0 && (living.boss.status === "fighting" || living.boss.status === "awaitingChoice")) {
            const b = living.boss, moving = Math.hypot(actor.vx, actor.vz) > 0.5;
            // ARGOS is called by G once Hale is down; walking far leaves him to the cold, a blow finishes him (islesBossV1).
            // ISLES-LOT-AO: risen far from Hale, G does not make the choice from afar; he waits until the hunter is back.
            if (b.status === "awaitingChoice" && gFree && !bossChoiceCarriedAway) {
              const chosen = islesBossChoiceV1(bossRules, b, "argos");
              living.boss = chosen.state; gFree = false;
              if (chosen.effects) applyBossChoice("argos", chosen.effects);
            } else {
              const remote = islesSiegeAcceptHitsV1(siegeRules, remoteBossHits.splice(0), {boss: b.boss === siegeRules.boss.id && b.status === "fighting" ? b.boss : null,
                present: realtime?.hunters().map(item => item.id) ?? [], now: performance.now(), log: remoteHitLog});
              remoteHitLog = remote.log;
              const sameBoss=bossHitOwnerIdentity===liveBossIdentityV284();
              // The Enforcer pursues across the country: the ground under his feet, not the floor of an arena.
              const roams = b.boss === ISLES_HUNTER_ENFORCER_BOSS_V1, groundAt = (x: number, z: number) => heightAtV1(map, ...tileAtV1(map, x, z));
              const out = stepIslesBossV1(bossRules, b, {hunter: {x: actor.x, y: actor.y, z: actor.z}, cloaked: actor.cloaked, moving, hits: [...(sameBoss?bossHits:[]), ...remote.hits, ...qaBossHits.splice(0)],
                lineOfSight: lineOfSightFreeV1(map, {x: b.x, y: b.y + 1.7, z: b.z}, {x: actor.x, y: actor.y + 1.6, z: actor.z}, freeRules.perception.bushCover),
                canStand: roams ? (x, z) => isWalkableV1(map, ...tileAtV1(map, x, z)) && Math.abs(groundAt(x, z) - groundAt(b.x, b.z)) <= (enforcerSpec.leapMeters ?? 6)
                  : (x, z) => Math.abs(heightAtV1(map, ...tileAtV1(map, x, z)) - b.origin.y) <= 1.5, threatened: fired,
                // ISLES-LOT-AO: risen far from Hale after a fall, the hunter did not walk away: the choice is not made for him.
                carriedAway: (bossChoiceCarriedAway = islesBossChoiceCarriedAwayV1(bossChoiceCarriedAway, Math.hypot(b.x - actor.x, b.z - actor.z), bossRules.bosses[b.boss]?.choice?.leaveMeters ?? 0))}, dt);
              bossObserver.observe(b, out, actor);
              if (roams) {
                // Unseen, the Enforcer follows the trail (islesHunterEnforcerTrailV1) until he sees the hunter, close if need be.
                const phase = bossRules.bosses[b.boss]?.phases[out.state.phase], trail = out.state.status === "fighting" && !out.state.sees && phase
                  ? islesHunterEnforcerTrailV1(out.state, actor, {speed: phase.speed, keepRange: Math.min(phase.keepRange, 4), dt}, (x, z) => isWalkableV1(map, ...tileAtV1(map, x, z)) && Math.abs(groundAt(x, z) - groundAt(out.state.x, out.state.z)) <= (enforcerSpec.leapMeters ?? 6))
                  : out.state;
                living.boss = {...out.state, x: trail.x, z: trail.z, y: groundAt(trail.x, trail.z)};
              } else living.boss = out.state;
              for(const receipt of out.appliedHitsV284??[]){const impact=sameBoss?bossHitSources[receipt.index]:undefined;
                if(impact&&receipt.target==="body"){
                  confirmIslesWeaponHitV268(equipment,impact,{accepted:true,healthBefore:receipt.healthBefore,healthAfter:receipt.healthAfter,
                    active:out.state.status==="fighting",dead:out.state.health<=0});
                  confirmWeaponHitV284(impact,receipt.healthBefore,receipt.healthAfter);
                }}
              if (out.hunterDamage > 0) {
                const directed=out.events.reduce((sum,event)=>sum+(event.type==="attack"&&event.hit?event.damage:0),0);
                living.health-=recordIslesDamageV1(damageLedger,"boss",hudHitV1(receiveHunterHitV3(directed,"boss"),"boss")+hudHitV1(receiveHunterHitV3(Math.max(0,out.hunterDamage-directed),undefined),undefined),b.boss);
                living.hurtAt = seconds;
              }
              for (const event of out.events) {
                if (event.type === "phase") note(bossRules.bosses[event.boss]?.label + " · " + event.label + (event.text ? " : " + event.text : ""));
                else if (event.type === "line") note(event.speaker + " : « " + event.text + " »");
                else if (event.type === "doors") note(event.closed ? "Les portes se ferment." : "Les portes s’ouvrent.");
                else if (event.type === "gas") note(event.on ? "Du gaz monte : grimpez sur un socle." : "Le gaz se dissipe.");
                else if (event.type === "partDestroyed") note("Détruite : " + event.label + ".");
                else if (event.type === "defeated") {
                  // An Enforcer is not a step of a mission: another will come.
                  if (event.boss !== ISLES_HUNTER_ENFORCER_BOSS_V1) living.bossDefeated = [...living.bossDefeated, event.boss];
                  living.honor += event.honor;
                  if (isIslesBossSpoilKindV1(event.trophy.kind)) {
                    rememberIslesBossSpoilV1(worldProfile, event.trophy.kind, out.state);
                    living.trophies = registerIslesBossSpoilKillsV1(worldProfile, living.trophies, bossRules);
                  }
                  worldProfile.honor += event.honor; worldDirty = true;
                  note((event.text ?? bossRules.bosses[event.boss]?.label + " tombe.") + " · honneur + " + event.honor);
                  // Hale's Pride, the decisive prey of I-MP-02: more honour when the last blow is a blade.
                  const prey = event.boss === storyHuntRules.decisivePrey.boss.id ? islesStoryDecisivePreyBonusV2(storyHuntRules, bossHits[bossHits.length - 1]?.weapon ?? "plasma") : null;
                  if (prey) { living.honor += prey.honor; worldProfile.honor += prey.honor; note(prey.text); }
                } else if (event.type === "choiceAwaited") {
                  living.bossDefeated = [...living.bossDefeated, event.boss];
                  note("Hale à terre : E l’achever · G appeler ARGOS · s’éloigner le laisse au froid.");
                } else if (event.type === "choice") applyBossChoice(event.choice, event.effects);
              }
            }
          }
        }
        // The animals, vehicles and things of the side missions under way: they move, a shark bites a swimmer; destroyed or
        // killed, they count for their side mission (the runtime reads the events at its next step).
        if (bible && annexActors.length) {
          annexActors = islesAnnexActorsActiveV1(annexActors, bible.annexes.active);
          const moved = stepIslesAnnexActorsV1(annexActors, annexActorRules, {dt, hunter: {x: actor.x, z: actor.z, swimming: actor.swimming || actor.wading}, hits: annexHits.splice(0), use: gFree && living.deadFor <= 0});
          annexActors = moved.actors;
          for (const event of moved.events) {
            if (event.type === "bite") note("Un requin mord · − " + event.damage);
            else bibleEvents.push(event);
          }
          if (moved.hunterDamage > 0 && living.deadFor <= 0) { living.health -= recordIslesDamageV1(damageLedger, "bete", receiveHunterHitV3(moved.hunterDamage, undefined), "acteur annexe"); living.hurtAt = seconds; }
        }
        // The beasts of the quarantine (islesGrayhavenBeastV1): those of the day, from their dens; at night they prowl, smell a
        // contaminated hunter through his camouflage, stalk, charge and maul; at dawn they go back. Never the Restés.
        if ((islandId || null) === grayContamination.island || grayBeasts.some(beast => beast.mode !== "den" && beast.mode !== "dead")) {
          const day = Math.floor(worldHour() / 24), hourBeast = worldHour() % 24;
          if (day !== grayBeastDay) { grayBeastDay = day; grayBeasts = islesGrayhavenBeastSpawnsV1(grayBeastRules, seed, day, zoneAt); }
          const nightBeast = hourBeast >= freeRules.clock.nightFrom || hourBeast < freeRules.clock.nightTo, movingBeast = Math.hypot(actor.vx, actor.vz) > 0.5;
          const blows = grayBeastHits.splice(0);
          grayBeasts = grayBeasts.map(beast => {
            if (beast.mode === "dead" || (beast.mode === "den" && !nightBeast && Math.hypot(beast.x - actor.x, beast.z - actor.z) > 300)) return beast;
            const mine = blows.filter(blow => blow.id === beast.id);
            const out = stepIslesGrayhavenBeastV1(grayBeastRules, beast, {hunter: {x: actor.x, z: actor.z, cloaked: actor.cloaked, moving: movingBeast}, contamination: contam.gauge, night: nightBeast,
              hits: mine.map(blow => blow.damage), canStand: (x, z) => { const [tx, tz] = tileAtV1(map, x, z); return isWalkableV1(map, tx, tz) && kindAtV1(map, tx, tz) !== "water"; }}, dt);
            // Lot AR: the arena of a mission boss in a fight is closed to the beasts of the quarantine too.
            if (qaBossArena) { const at = islesBossArenaKeepOutV1(qaBossArena, beast, out.state, dt); if (at.x !== out.state.x || at.z !== out.state.z) out.state = {...out.state, x: at.x, z: at.z}; }
            if (out.hunterDamage > 0 && living.deadFor <= 0 && !islesBossArenaInsideV1(qaBossArena, actor)) { living.health -= recordIslesDamageV1(damageLedger, "bete", receiveHunterHitV3(out.hunterDamage, "graybeast:" + beast.id), grayBeastRules.species); living.hurtAt = seconds; }
            for (const event of out.events) {
              if (event.type === "mode" && event.text) note(event.text);
              else if (event.type === "rage") note(event.text);
              else if (event.type === "dead") {
                const blade = mine.at(-1)?.blade ?? false, gained = bible ? islesBibleHonorGainV1(bible, event.honor) : event.honor;
                living.honor += gained; if (worldProfile) { worldProfile.honor = Math.max(0, worldProfile.honor + gained); worldDirty = true; }
                living.trophies = recordIslesKillV1(living.trophies, beast.id, {kind: event.trophy.kind, label: event.trophy.label, honor: event.trophy.honor, place: placeLabel()});
                huntKills.push({target: grayBeastRules.species, weapon: blade ? "blade" : "plasma", seen: false});
                bibleKills.push({id: beast.id, kind: "animal", type: grayBeastRules.species, x: beast.x, z: beast.z, blade, armed: false, honor: event.honor, label: grayBeastRules.label, fault: false, seen: false});
                note(event.text + " · honneur + " + gained);
              }
            }
            return out.state;
          });
        }
        // Frost Isle: the warmth of the hunter outside on the glacier (islesBossV1, heat).
        {
          const heatRules = (bossesJson as unknown as IslesBossesRulesV1).heat, zoneId = archipelago.placeAt(actor.x, actor.z)?.zone?.split(" ")[0] ?? null;
          const exposed = islesHeatExposedV1(heatRules, islandId, zoneId, !!inside);
          if (exposed || living.heat.heat < heatRules.max) {
            const warmed = stepIslesHeatV1(heatRules, living.heat, {exposed, blizzard: islesHeatBlizzardV1(heatRules, living.weather?.type ?? null),
              nearSource: islesHeatNearSourceV1(heatSources, actor.x, actor.z), dt});
            living.heat = warmed.state;
            if (warmed.damage > 0 && living.deadFor <= 0) { living.health -= recordIslesDamageV1(damageLedger, "froid", warmed.damage); living.hurtAt = seconds; }
            for (const event of warmed.events) note(event.type === "heatLow" ? "Le froid gagne : rejoignez une source de chaleur." : event.type === "heatEmpty" ? "Gelé : le froid blesse." : "La chaleur revient.");
          }
        }
        // The mission of the Hale arc under way on this island (islesMissionsV1.ts).
        if (worldProfile && living.deadFor <= 0) {
          const before = living.mission.id, current = missionRules.list.find(item => item.id === before);
          const stepNow = current?.steps[living.mission.step];
          // The named target of a step is placed once the hunter comes near its zone.
          let target: {id: string; x: number; z: number; calm: boolean; dead: boolean} | null = null;
          if (current && stepNow?.kind === "target") {
            const id = islesMissionTargetIdV1(current, living.mission.step), at = zoneAt(stepNow.zone);
            if (at && Math.hypot(actor.x - at.x, actor.z - at.z) < 250) living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, {id, type: stepNow.type, x: at.x, z: at.z});
            const person = living.people.people.find(item => item.id === id);
            if (person) target = {id, x: person.x, z: person.z, calm: person.state === "idle" || person.state === "walk", dead: person.dead};
          }
          const hourNow = worldHour() % 24;
          const stepped = stepIslesMissionV1(islesCordonMissionsV1(cordonRules, missionRules, cordonStage, living.mission.id), living.mission, islesReputationV1(worldProfile, freeRules.reputation), worldProfile.missions, {
            hunter: missionHunter(stepNow as {place?: string} | undefined), islandId, inside: inside?.placeId ?? null, placeAt: missionPlaceAt,
            bossDefeated: living.bossDefeated, choice: living.bossChoice ?? undefined, night: hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo,
            interact: gFree, interactHeld: held("KeyG") && !living.riding, dt, zoneAt, killed: missionKills, civilianHurt: missionCivilianHurt,
            alert: islesPeopleAlertV1(living.people).level, reported: missionReported, target,
            masked: maskWorn && vision !== "normal", weather: living.weather?.type ?? null, season: islesSaisonAtV1(saisonsRules, saisonSeconds).id, preyKilled: missionPrey,
            legendaryKilled: missionLegend, legendariesTaken: worldProfile.legendariesTaken});
          living.mission = stepped.state;
          for (const event of stepped.events) {
            if (event.type === "started" || event.type === "step" || event.type === "done") bibleEvents.push({type: "mission", mission: event.mission, status: event.type,
              ...(event.type === "step" ? {step: event.step} : {})});
            if (event.type === "started" && event.mission === siegeRules.mission.id) bibleEvents.push({type: "siege", status: "briefing"});
            if (event.type === "started" && event.discovered) qaMissionLog.push(event.mission);
            if (event.type === "started") filEvents.push({type: "missionStarted", id: event.mission, label: missionRules.list.find(item => item.id === event.mission)?.title ?? event.mission});
            if (event.type === "done") filEvents.push({type: "missionDone", id: event.mission});
            if (event.type === "started") shareMission("started");
            else if (event.type === "step" && event.step > 0) shareMission("step");
            if (event.type === "done") {
              roomMission = {mission: event.mission, step: Math.max(0, (missionSteps[event.mission] ?? 1) - 1), status: "done"};
              realtime?.send({type: "mission", mission: event.mission, step: roomMission.step, status: "done"});
              // A mission that sabotages the cordon of Grayhaven (I-MP-06, I-SG-01) counts among the six; the sixth brings it down.
              const grayDone = islesGrayhavenCordonMissionDoneV1(grayCordon, event.mission, cordonProgress()?.cordon?.sabotages ?? []);
              if (grayDone) {
                note(grayDone.text);
                if (grayDone.fallen) { note(grayDone.fallen.text); worldProfile.cordon = islesCordonSaveV1(worldProfile.cordon, {flags: [grayDone.fallen.flag]}); }
              }
              worldProfile.missions[event.mission] = "done";
              if (!worldProfile.codex.includes(event.codex)) worldProfile.codex.push(event.codex);
              worldProfile.honor += event.honor; living.honor += event.honor; worldDirty = true;
              note("Mission accomplie : " + (missionRules.list.find(item => item.id === event.mission)?.title ?? event.mission) + " · honneur + " + event.honor
                + (event.kept ? " (" + event.kept + " objectif" + (event.kept > 1 ? "s" : "") + " tenu" + (event.kept > 1 ? "s" : "") + ")" : ""));
            } else note(event.text);
          }
          // The mission starts or ends: its zones are peopled again with or without its guards.
          if (living.mission.id !== before) {
            const zones = Object.keys(islesMissionPopulationV1(missionRules, living.mission)?.zones ?? current?.population ?? {});
            living.eventPeopleRules = peopleRulesFor(living.events, living.mission);
            if (zones.length) living.people = islesPeopleRepopulateZonesV1(living.people, zones);
          }
        }
        // The waves of the old siege (islesSiegeWavesDueV1) are replaced by the suite's siege (islesBibleSuiteSiegeV1): its spawns come out of
        // stepIslesBibleSuiteV1. The boss Varenne and the companions' blows (islesSiegeAcceptHitsV1) stay.
        while (siegeChoppers.length && siegeChoppers[0].until < seconds) siegeChoppers.shift();
        // Free hunt of the archipelago (islesArchipelagoHuntV1.ts): the contracts of the day, read with G at the altar of Verdant
        // or at a lair for the island under the hunter, and the bounty of that island.
        if (hunt && worldProfile && living.deadFor <= 0) {
          const huntClock = islesHuntClockV1(freeRules.clock, worldHour());
          islesHuntRulesOfDayV1({reputation: islesReputationV1(worldProfile, freeRules.reputation), day: huntClock.day, night: huntClock.night, flags: suiteFlags()});
          let board = islesHuntNewDayV1(hunt, huntClock.day);
          if (board !== hunt && hunt.accepted.length) note("Un nouveau jour : de nouveaux contrats sont gravés à l’autel et aux repaires.");
          const huntIsland = inside ? archipelago.placeAt(inside.entrance.x, inside.entrance.z)?.islandId ?? "" : islandId;
          // While the clan judges the hunter, or once he is Bad Blood, the altar gives no contract (islesBibleRuntimeV1).
          if (gFree && huntIsland && bible && !islesBibleAltarOpenV1(bible) && islesHuntBoardPlaceV1(huntRules, actor, inside ? null : huntAltar, lairSites, peopleRules.lairs.radiusMeters))
            note("L’autel reste muet : le clan ne te donne pas de contrat tant que ton affaire n’est pas close.");
          else if (gFree && huntIsland && islesHuntBoardPlaceV1(huntRules, actor, inside ? null : huntAltar, lairSites, peopleRules.lairs.radiusMeters)) {
            const read = islesHuntReadV1(huntRules, huntSources, board, huntIsland);
            board = read.board;
            if (read.changed && read.contracts.length) suiteOnboardingEvents.push({type: "contractAccepted"});
            if (read.changed && read.contracts.length) filEvents.push({type: "contractRead", island: huntIsland, count: read.contracts.length});
            note(!read.contracts.length ? "Aucun contrat gravé pour cette île aujourd’hui."
              : read.changed ? "Contrats du jour : " + read.contracts.map(contract => contract.text + " (" + contract.reward + ")").join(" · ") : "Contrats du jour déjà lus.");
          }
          for (const kill of huntKills) {
            // Trials of the mask: a vision of the biomask is on, or the hunter looks through its own eyes.
            const told = islesHuntKillV1(huntRules, huntSources, board, {...kill, night: huntClock.night, dawnDusk: huntClock.dawnDusk,
              masked: maskWorn && vision !== "normal", eyeLevel: fpsControl.mode !== "isometric"});
            board = told.board;
            for (const event of told.events) if (event.type === "done") filEvents.push({type: "contractDone", id: event.contract.id, label: event.contract.text});
            for (const event of told.events) note(event.type === "done" ? "Contrat rempli : " + event.contract.text + " Honneur + " + event.contract.reward + "."
              : "Contrat : " + event.contract.text + " " + event.progress + "/" + event.contract.count);
            if (told.honor) { living.honor += told.honor; worldProfile.honor += told.honor; worldDirty = true; }
            const claim = kill.person ? islesHuntClaimBountyV1(huntRules, worldProfile.bountiesClaimed, kill.person) : null;
            if (claim) {
              worldProfile.bountiesClaimed = claim.claimed; worldProfile.honor += claim.reward; living.honor += claim.reward; worldDirty = true;
              filEvents.push({type: "bountyClaimed", id: claim.bounty.id});
              note("Prime : " + claim.bounty.name + " est tombé. Honneur + " + claim.reward + ".");
            }
          }
          // The bounty of the island holds one of its zones: it is placed with its escort when the hunter comes near.
          const bounty = inside ? undefined : islesHuntOpenBountiesV1(huntRules, worldProfile.bountiesClaimed, islandId)[0];
          if (bounty) {
            const centre = zoneAt(islesHuntBountyZoneV1(huntRules, bounty, seed, worldHour())), at = centre && islesHuntBountyPointV1(huntRules, bounty, seed, centre);
            const leader = living.people.people.find(person => person.id === "prime:" + bounty.id);
            if (!leader && at && Math.hypot(actor.x - at.x, actor.z - at.z) < huntRules.bounties.spawnMeters) {
              for (const spawn of islesHuntBountySpawnsV1(huntRules, bounty, at)) living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, spawn);
              filEvents.push({type: "bountySeen", id: bounty.id, label: bounty.name});
            }
            const tick = Math.floor(seconds / huntRules.bounties.radioSeconds);
            if (leader && !leader.dead && tick !== huntRadioTick && Math.hypot(leader.x - actor.x, leader.z - actor.z) < huntRules.bounties.radioMeters) {
              huntRadioTick = tick;
              const line = islesHuntBountyRadioV1(bounty, seed, tick);
              if (line) note("Radio · " + bounty.name + " : " + line);
            }
          }
          if (board !== hunt) { hunt = board; worldProfile.archipelagoHunt = board; worldDirty = true; }
        }
        // ISLES-LOT-N (GD1, GD7, GD9): the thread of the hunt hears the kills of the step (a child is never told: the module drops it)
        // and the facts gathered above; the arcs it opens or closes are told, and their honour and codex go to the profile.
        if (worldProfile) {
          for (const kill of bibleKills) {
            if (filToldKills.has(kill)) continue;
            filToldKills.add(kill);
            filEvents.push({type: "kill", island: archipelago.placeAt(kill.x, kill.z)?.islandId ?? islandId, kind: kill.type, human: kill.kind === "person",
              armed: kill.armed, seen: kill.seen, fault: kill.fault, child: kill.kind === "person" && !!(peopleRules.types[kill.type]?.child || peopleRules.types[kill.type]?.minor)});
          }
          const filHeard = filEvents.length;
          const filOut = stepIslesFilV1(ISLES_FIL_RULES_LIVE_V1, fil, {dt, day: Math.floor(worldHour() / 24), events: filEvents.splice(0), ile: id => islandNames.get(id) ?? id});
          fil = filOut.state;
          // Story ISLES-LOT-S: CH-15 closed, the flag of the ending is raised once; the final scene I-SC-14 takes it as its trigger.
          if (bible && !longueChasseRaised) {
            const due = islesFilDenouementDuV1(ISLES_FIL_RULES_LIVE_V1, {missions: worldProfile.missions, flags: [...suiteFlags(), ...(worldProfile.cordon?.flags ?? [])],
              cordonStage, primes: worldProfile.bountiesClaimed ?? []});
            if (due) { bibleEvents.push({type: "flag", flag: due}); longueChasseRaised = true; }
          }
          for (const out of filOut.sorties) {
            if (out.type === "arcOuvert") note("Fil " + out.fil + " · " + out.titre + " : " + out.texte);
            else if (out.type === "arcClos") {
              if (out.texte) note(out.texte + (out.honneur ? " Honneur + " + out.honneur + "." : ""));
              if (out.honneur) { worldProfile.honor += out.honneur; living.honor += out.honneur; }
              if (out.codex && !worldProfile.codex.includes(out.codex)) worldProfile.codex.push(out.codex);
            } else if (out.type === "chasseEngagee") eventLog("Chasse engagée : " + out.cible.label + " · " + out.minMinutes + "–" + out.maxMinutes + " min.");
            else eventLog("Chasse close : " + out.texte);
          }
          // Written with the next save of the world, only when what is kept changed (heard facts, or arcs closed by time).
          if (filHeard || filOut.sorties.length) {
            const kept = exportIslesFilV1(fil);
            if (JSON.stringify(kept) !== JSON.stringify(worldProfile.filV1 ?? null)) { worldProfile.filV1 = kept; worldDirty = true; }
          }
        }
        // The grapple (islesHunterSwimGrappleV1): « . » throws the hook ahead, at the first roof, wall, rock or tree within reach; the winch
        // carries the hunter up to it. From the ground, from a wall or out of the water.
        if (first && once("Period") && living.deadFor <= 0 && !living.riding) {
          const g = swimRules.grapple, fx = Math.sin(actor.facing), fz = Math.cos(actor.facing);
          let target: {x: number; y: number; z: number; kind: string} | null = null;
          for (let d = g.minMeters; d <= g.maxMeters && !target; d += map.tileMeters / 2) {
            const x = actor.x + fx * d, z = actor.z + fz * d, tile = archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters));
            if (g.anchorKinds.includes(tile.kind) && tile.height > actor.y + 1.5) target = {x, y: tile.height, z, kind: tile.kind};
          }
          const fired = target ? fireIslesHunterGrappleV1(grapple, swimRules, {timeSeconds: seconds, from: {x: actor.x, y: actor.y + 1.6, z: actor.z}, target, lineClear: true, busy: actor.climbing})
            : {state: grapple, message: "Rien où planter le grappin devant le chasseur."};
          grapple = fired.state; eventLog(fired.message);
        }
        if (grapple.phase !== "ready") {
          const pulled = stepIslesHunterGrappleV1(grapple, swimRules, {timeSeconds: seconds, dt, release: first && once("Space") && grapple.phase === "reeling"});
          grapple = pulled.state;
          if (pulled.events.includes("arrived") && pulled.position) actor = {...createIslesActorV1(map, pulled.position.x, pulled.position.z, cloak), cloakEnergy: actor.cloakEnergy, cloaked: actor.cloaked};
          else if (pulled.position) actor = {...actor, x: pulled.position.x, y: pulled.position.y, z: pulled.position.z, vx: pulled.velocity?.x ?? 0, vy: pulled.velocity?.y ?? 0,
            vz: pulled.velocity?.z ?? 0, swimming: false, climbing: false};
        }
        // Lot AK: ship landed, the key boards (one lair) or sends to the panel (several); otherwise it calls, as before.
        if (first && once("KeyY") && bible) { const key = grille?.toucheVaisseau(grilleVaisseau(worldClock.worldSeconds(seconds))); if (key?.texte) eventLog(key.texte); if (!key || key.commande) bibleCommands.push(key?.commande ?? {type: "callShip"}); }
        // The systems of the Bible (islesBibleRuntimeV1), told what happened in this step; at most five times a second when nothing happened.
        bibleAcc += dt;
        if (bible && worldProfile && (bibleAcc >= 0.2 || bibleKills.length || bibleEvents.length || bibleFaults.length || bibleCommands.length || gFree || (first && pressed.has("Slash")))) {
          const worldSeconds = worldClock.worldSeconds(seconds), hourNow = worldHour() % 24, alertNow = islesPeopleAlertV1(living.people).level;
          const level = islesReputationV1(worldProfile, freeRules.reputation), commands = bibleCommands.splice(0), bibleDt = bibleAcc;
          const grayKills = bibleKills.filter(kill => kill.kind === "person"), modeKills = bibleKills.slice();
          let choice: {annex: string; choice: string} | null = null;
          for (const command of commands) {
            if (command.type === "choice") choice = {annex: command.annex, choice: command.choice};
            else if (command.type === "callShip" && islesVaisseauEtatV1(armurerie).immobilise) eventLog("Le vaisseau est immobilisé : faites son entretien au repaire avant de l’appeler.");
            else if (command.type === "callShip") {
              const called = islesBibleCallShipV1(bible, {worldSeconds, x: actor.x, z: actor.z, island: islandId || null, openSky: !inside, alert: alertNow,
                busy: living.deadFor > 0 || !!living.riding, level}, suiteShipLairs());
              bible = called.runtime; eventLog(called.message);
            } else if (command.type === "board") {
              const boarded = islesBibleBoardShipV1(bible, {worldSeconds, x: actor.x, z: actor.z, to: command.lair, discovered: suiteShipLairs(), zoneAt});
              bible = boarded.runtime; eventLog(boarded.message);
            } else if (command.type === "gray" && command.kind === "mara") grayPick = command.choice;
            else if (command.type === "gray" && command.kind === "judgement" && (command.choice === "erase" || command.choice === "keep")) graySentence = command.choice;
          }
          const closed = islandId && islesCordonClosedV1(cordonRules, cordonStage).includes(islandId) ? islandId : null;
          const out = stepIslesBibleRuntimeV1(bible, {dt: bibleAcc, nowMs: Date.now(), worldSeconds, day: Math.floor(worldHour() / 24), hour: hourNow, hunter: {x: actor.x, z: actor.z},
            zoneAt, placeAt: missionPlaceAt, inside: inside?.placeId ?? null, island: islandId || null, night: hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo,
            weather: living.weather?.type ?? null, reputation: level, faults: worldProfile.faults, missionsDone: worldProfile.missions, alert: alertNow, closedIsland: closed,
            cast: [...living.people.people.filter(person => person.id.startsWith("an:")).map(person => ({id: person.id, x: person.x, z: person.z, dead: person.dead, fleeing: person.state === "flee"})),
              ...annexActors.map(item => ({id: item.id, x: item.x, z: item.z, dead: item.destroyed, fleeing: false}))],
            kills: bibleKills.splice(0), civilHurt: bibleCivil, faultsDone: bibleFaults.splice(0), interact: gFree, skip: first && pressed.has("Slash"), choice, events: bibleEvents.splice(0), radioReports: islesBoucherRadioReportsV1(worldProfile.boucherCrimesV1)});
          bibleAcc = 0; suiteCivil ||= bibleCivil; bibleCivil = false;
          bible = out.runtime;
          for (const text of out.notes) eventLog(text);
          const e = out.effects;
          // The Bible suite hears this step's kills and the rewards of the side missions (components, fragments, lairs, trials, maps).
          suiteKills.push(...modeKills);
          if (e.fragments || e.components || e.lairs.length || e.trials.length || e.revealMap.length) {
            const acc = suiteEffects ?? (suiteEffects = {fragments: 0, components: 0, lairs: [], trials: [], revealMap: []});
            acc.fragments += e.fragments; acc.components += e.components; acc.lairs.push(...e.lairs); acc.trials.push(...e.trials); acc.revealMap.push(...e.revealMap);
          }
          // Accepting the side mission I-AN-30 starts the siege of Ironhook of the suite (five stages).
          if (suite && !suite.siege && islesBibleViewV1(bible, {nowMs: Date.now(), worldSeconds}).annexes.some(annex => annex.id === ISLES_SUITE_SIEGE_RULES_V1.annex)) {
            suite = startIslesBibleSuiteSiegeV1(suite, {hunters: siegeHunters()}); worldDirty = true;
          }
          if (e.honor) { worldProfile.honor = Math.max(0, worldProfile.honor + e.honor); living.honor += e.honor; }
          if (e.reputation < 0) worldProfile.reputationPenalty = Math.min(9, worldProfile.reputationPenalty - e.reputation);
          else if (e.reputation > 0) worldProfile.reputationPenalty = Math.max(0, worldProfile.reputationPenalty - e.reputation);
          worldProfile.faults += e.faults;
          for (const entry of e.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
          for (const trophy of e.trophies) worldProfile.trophies.push({id: "bible:" + trophy.kind + ":" + Math.round(worldSeconds), kind: trophy.kind, label: trophy.label, honor: trophy.honor,
            takenAtSeconds: worldSeconds, place: placeLabel(), named: trophy.label});
          // The alert the side missions ask for, and the ceiling of an island whose sheriff is Honoured.
          const wanted = Math.max(e.alertAtLeast, e.alert ? Math.max(0, alertNow + e.alert) : alertNow), ceiling = islesBibleAlertCeilingV1(bible, islandId || null);
          const target = ceiling === null ? wanted : Math.min(wanted, ceiling);
          if (target !== alertNow) {
            living.people = target < alertNow ? islesPeopleClearAlertV1(living.people, peopleRules) : living.people;
            if (target > 0) living.people = islesPeopleTrespassV1(living.people, peopleRules, target, actor.x, actor.z);
          }
          for (const spawn of out.spawns) if (spawn.kind === "person") living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, spawn);
          annexActors = [...annexActors, ...islesAnnexActorsToWaterV1(createIslesAnnexActorsV1(annexActorRules, out.spawns), annexActorRules,
            // The archipelago itself (the streamed map may not hold that ground yet); the passes of the shallows are fords.
            (x, z) => ["water", "ford"].includes((archipelago ? archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters))?.kind : kindAtV1(map, ...tileAtV1(map, x, z))) ?? ""))];
          if (e.arrived) {
            if (!islesVaisseauEtatV1(armurerie).immobilise) armurerieVol(eventLog);
            const centre = zoneAt(e.arrived.zone);
            if (centre) { inside = null; const to = landing(centre.x, centre.z); actor = createIslesActorV1(map, to.x, to.z, cloak); living.riding = null; cling = null; }
          }
          // Honour won in the world counts for the season too.
          if (worldProfile.honor > bibleHonorSeen) bible = islesBibleSeasonHonorV1(bible, worldProfile.honor - bibleHonorSeen);
          bibleHonorSeen = worldProfile.honor;
          // The lairs of the ship are discovered by reaching them.
          if (Math.floor(seconds) !== bibleLairAt) {
            bibleLairAt = Math.floor(seconds);
            const lair = inside ? null : islesBibleLairAtV1(actor, zoneAt, peopleRules.lairs.radiusMeters);
            if (lair && !worldProfile.lairs.includes(lair.id)) { worldProfile.lairs.push(lair.id); suiteOnboardingEvents.push({type: "lairOpened"}); eventLog("Repaire découvert : " + lair.name + (lair.ship ? " · le vaisseau peut t’y porter." : ".")); worldDirty = true; }
          }
          // Grayhaven: the gauge rises in the marked areas by zone, the lock of the wall and the water of Agnès lower it; the
          // missions I-GH run beside the others and the twenty traces of 2003 are read with G.
          const night = hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo, flags = [...islesBibleFlagsV1(bible), ...gray.flags];
          const exposed = stepIslesGrayhavenContaminationV1(grayContamination, contam, {exposure: islesGrayhavenExposureV1(grayContamination, {islandId: islandId || null, x: actor.x, z: actor.z, zoneAt}),
            dt: bibleDt, worn: maskWorn ? ["biomask"] : [], hunter: actor, zoneAt, interact: gFree, interactHeld: held("KeyG") && !living.riding, day: Math.floor(worldHour() / 24), flags});
          contam = exposed.state;
          for (const event of exposed.events) eventLog(event.text);
          if (exposed.healthLoss > 0 && living.deadFor <= 0) { living.health -= recordIslesDamageV1(damageLedger, "evenement", exposed.healthLoss, "contamination"); living.hurtAt = seconds; }
          if (exposed.cloakDown && actor.cloaked) { actor = {...actor, cloaked: false}; }
          grayScrambled = exposed.biomaskScrambled; grayBlind = exposed.cloakDown && exposed.biomaskScrambled;
          // After a failure (the hunter fell, or the bracelet burnt him), the mission goes on from its step once he stands again;
          // the duel with Mara is fought again from its start.
          if (gray.phase === "failed" && living.deadFor <= 0 && living.health > 0) {
            gray = islesGrayhavenRetryV1(gray); grayPick = null; grayChoice = null;
            if (living.boss?.boss === grayCampaign.mara.boss.id) { living.boss = null; grayMara = null; }
          }
          else if (exposed.cloakUnstable && actor.cloaked && islesGrayhavenCloakShowsV1(grayContamination, seconds)) living.people = islesPeopleTrespassV1(living.people, peopleRules, Math.max(1, alertNow), actor.x, actor.z);
          // At Mara's choice with no duel in memory (a game reloaded there): the options are offered again.
          const grayStep = gray.mission.id ? islesMissionBossV1(grayCampaign.missions, gray.mission) : null;
          if (grayStep?.kind === "choice" && grayStep.boss === grayCampaign.mara.boss.id && !grayChoice && grayMara?.status !== "dead")
            grayChoice = {kind: "mara", title: grayCampaign.mara.boss.label, prompt: grayCampaign.mara.choice.prompt, lines: [],
              options: islesGrayhavenMaraOptionsV1(grayCampaign, gray.items.some(item => item.kind === grayCampaign.mara.giftKind))};
          const grayOut = stepIslesGrayhavenV1(grayCampaign, gray, level, worldProfile.missions, {hunter: {x: actor.x, y: actor.y, z: actor.z}, islandId: islandId || "", night,
            interact: gFree, interactHeld: held("KeyG") && !living.riding, dt: bibleDt, zoneAt, killed: grayKills.map(kill => ({id: kill.id, type: kill.type})), civilianHurt: grayKills.some(kill => kill.fault),
            alert: alertNow, reported: false, inside: inside?.placeId ?? null, placeAt: missionPlaceAt, contamination: contam.gauge, dead: living.health <= 0,
            hurt: grayKills.map(kill => ({type: kill.type, killed: true})), mara: grayMara?.status ?? null, choice: grayPick});
          gray = grayOut.state;
          if (grayMara?.status !== "down") grayPick = null;
          if (grayOut.honor) { worldProfile.honor += grayOut.honor; living.honor += grayOut.honor; }
          for (const event of grayOut.events) {
            if ("text" in event && typeof event.text === "string" && event.text) eventLog(event.text);
            if (event.type === "done") { worldProfile.missions[event.mission] = "done"; if (!worldProfile.codex.includes(event.codex)) worldProfile.codex.push(event.codex); }
            if (event.type === "reward") for (const item of event.items) gray = islesGrayhavenGiveItemV1(gray, item);
            if (event.type === "choice") { applyGrayChoice(event.effects); grayChoice = null; grayPick = null; }
            if (event.type === "failed" && event.reason === "countdown") { living.boss = null; grayMara = null; }
          }
          // The judgement of Vash'Tar at the altar of Verdant: the lines of Sœur-de-Pierre, then the word of the hunter.
          if (gray.phase === "judgement") {
            const judged = stepIslesGrayhavenJudgementV1(grayCampaign, gray, {hunter: actor, zoneAt, dt: bibleDt, skip: first && pressed.has("Slash")});
            gray = judged.state;
            for (const event of judged.events) {
              if (event.type === "line") { grayLines = [...grayLines, event.speaker + " : « " + event.text + " »"]; eventLog(event.speaker + " : « " + event.text + " »"); }
              else grayChoice = {kind: "judgement", title: grayCampaign.judgement.success, prompt: event.prompt, lines: grayLines, options: event.options};
            }
            if (graySentence) {
              const sentenced = islesGrayhavenSentenceV1(grayCampaign, gray, graySentence, living.bossChoice ?? null);
              graySentence = null;
              if (sentenced.verdict) {
                const v = sentenced.verdict;
                gray = sentenced.state; grayChoice = null; grayLines = [];
                eventLog(v.line.speaker + " : « " + v.line.text + " »"); eventLog(v.text); eventLog(v.after);
                if (v.radio) eventLog(v.radio);
                for (const entry of v.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
                worldProfile.codex = worldProfile.codex.filter(entry => !v.codexClosed.includes(entry));
                bibleEvents.push(...v.flags.map(flag => ({type: "flag", flag})));
                worldDirty = true;
              }
            }
          }
          const trace = islesGrayhavenTraceNearV1(grayCampaign, gray, {hunter: actor, zoneAt});
          if (trace && gFree && !exposed.near) {
            const read = islesGrayhavenReadTraceV1(grayCampaign, gray, trace.n);
            gray = read.state; if (read.event && "text" in read.event) eventLog(read.event.text);
            if (read.honor) { worldProfile.honor += read.honor; living.honor += read.honor; }
          }
          const onGray = (islandId || null) === grayContamination.island;
          grayHud = onGray || contam.gauge > 0 || gray.mission.id || gray.phase === "judgement" ? {gauge: islesGrayhavenGaugeTextV1(grayContamination, contam.gauge),
            near: exposed.near ? exposed.near.prompt + (exposed.near.progress ? " " + Math.round(exposed.near.progress * 100) + " %" : "") : trace ? "G · " + trace.prompt : null,
            tiers: grayContamination.tiers.filter(tier => contam.tiers.includes(tier.id)).map(tier => tier.label),
            mission: gray.mission.id ? (grayCampaign.missions.list.find(item => item.id === gray.mission.id)?.title ?? gray.mission.id) : gray.phase === "judgement" ? grayCampaign.text.judgementOpen : null,
            duel: grayMara && grayMara.status === "fighting" ? grayCampaign.mara.boss.label + " · " + Math.round(grayMara.boss.health / grayCampaign.mara.boss.health * 100) + " %"
              + (grayMara.countdown !== null ? " · le bracelet compte : " + Math.ceil(grayMara.countdown) + " s · arrachez-le à la lame" : "") : null,
            beasts: grayBeasts.some(beast => beast.mode !== "dead" && beast.mode !== "den" && Math.hypot(beast.x - actor.x, beast.z - actor.z) < 120)
              ? grayBeasts.filter(beast => beast.mode !== "dead" && Math.hypot(beast.x - actor.x, beast.z - actor.z) < 120).map(beast => grayBeastRules.label + " · " + ({prowl: "rôde", stalk: "vous traque", windup: "se ramasse", charge: "charge", maul: "frappe", rest: "souffle", retreat: "rompt", den: "dort", dead: "morte"} as const)[beast.mode]).join(" · ") : null,
            scramble: grayBlind && maskWorn ? "blind" : grayScrambled && maskWorn ? "scrambled" : null,
            choice: grayChoice, lines: gray.phase === "judgement" && !grayChoice ? grayLines : []} : null;
          // The mode of the room: own kills, trophies brought back at a lair, the clock; at the end, the local leaderboard.
          if (bibleMode && bibleMode.phase === "running") {
            const events: Parameters<typeof islesBibleModeEventV1>[2][] = [];
            for (const kill of modeKills) events.push(kill.fault ? {kind: "fault", player: hunterId} : {kind: "kill", by: hunterId, target: kill.legendary ?? kill.type, honor: kill.honor,
              ...(kill.legendary ? {legendary: kill.legendary} : {}), blade: kill.blade, night, seen: kill.seen});
            const mine = bibleMode.players.find(player => player.id === hunterId);
            if (mine?.carried.length && !inside && islesBibleLairAtV1(actor, zoneAt, peopleRules.lairs.radiusMeters)) events.push({kind: "deliver", by: hunterId});
            if (living.health <= 0) events.push({kind: "down", player: hunterId});
            for (const event of events) { const out = islesBibleModeEventV1(bibleMode, bibleModes, event); bibleMode = out.state; for (const line of out.notes) eventLog(line.text); }
            const stepped = stepIslesBibleModeV1(bibleMode, bibleModes, bibleDt);
            bibleMode = stepped.state; for (const line of stepped.notes) eventLog(line.text);
            if (bibleMode.phase === "ended") {
              const won = bibleMode.outcome?.honor[hunterId] ?? 0;
              if (won) { worldProfile.honor += won; living.honor += won; }
              const score = islesBibleModeStandingsV1(bibleModes, bibleMode).find(item => item.id === hunterId)?.score ?? 0;
              void localLeaderboard().submit({seasonKey: seasonKeyNow(), playerId: hunterId, name: roomName || "Chasseur", honor: Math.max(0, score + won), reverseWins: 0});
            }
          }
          const graySave = islesGrayhavenToSaveV1(gray), grayFresh = JSON.stringify(graySave) === JSON.stringify(islesGrayhavenToSaveV1(islesGrayhavenFromSaveV1(undefined)));
          bible = {...bible, kept: {...bible.kept, grayhaven: grayFresh ? undefined : graySave,
            contamination: contam.gauge > 0 || contam.waterDay !== null ? {gauge: contam.gauge, waterDay: contam.waterDay} : undefined}};
          const saved = JSON.stringify(islesBibleRuntimeSaveV1(bible));
          if (saved !== bibleSaved || out.notes.length || e.honor || e.faults) { bibleSaved = saved; worldDirty = true; }
        }
        // The Bible suite (islesBibleSuiteHostV1), every frame after the runtime of the Bible: trials, events, radio, rival hunters,
        // Thar-Kesh, zone points, Grayhaven ruins, onboarding, the siege of Ironhook and the island missions. One input, one output.
        if (suite && worldProfile && suiteWorld) {
          for (const command of suiteCommands.splice(0)) applySuiteCommand(command, note);
          // ISLES-LOT-L: the ship ages from one game day to the next, the armoury hands over the pieces earned (rank, trophies),
          // and the orders of its panel apply at a lair.
          armurerieKeep(vieillirIslesVaisseauV1(armurerie, ISLES_ARMURERIE_RULES_V1, Math.floor(worldHour() / 24)));
          const armurerieNow = islesReputationV1(worldProfile, freeRules.reputation) + ":" + worldProfile.trophies.length;
          if (armurerieNow !== armurerieKey) {
            armurerieKey = armurerieNow;
            const synced = synchroniserIslesArmurerieV1(armurerie, ISLES_ARMURERIE_RULES_V1, armurerieCtx());
            armurerieKeep(synced.state); synced.notes.forEach(note);
          }
          for (const command of armurerieCommands.splice(0)) applyArmurerieCommand(command, note);
          // G at a discovered lair or at Mara's stall (1N.4) opens the « Bible » sub-panel (services, upgrades, market).
          if (gFree && !inside) {
            const stall = ISLES_SUITE_GRAYHAVEN_RULES_V1.market.spot, c = zoneAt(stall.zone);
            const atStall = !!c && Math.hypot(c.x + stall.offset[0] - actor.x, c.z + stall.offset[1] - actor.z) <= stall.radius;
            if (atStall || suiteLairHere()) setSuitePanelOpen(true);
          }
          const worldSeconds = worldClock.worldSeconds(seconds), hours = worldHour(), hourNow = hours % 24, alertNow = islesPeopleAlertV1(living.people).level;
          const level = islesReputationV1(worldProfile, freeRules.reputation), night = hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo;
          const storyFlags = suiteFlags();
          if (islandId && !suiteVisited.includes(islandId)) { suiteVisited.push(islandId); if (suiteVisited.length > 1) suiteOnboardingEvents.push({type: "islandDiscovered", tag: islandId}); }
          // The guided hunt and the tips (islesBibleSuiteOnboardingV1) hear what the hunter did this frame, and see where he stands.
          const U = ISLES_BIBLE_SUITE_UI_V1, ground = heightAtV1(map, ...tileAtV1(map, actor.x, actor.z));
          if (suiteLastPos) { const step = Math.hypot(actor.x - suiteLastPos.x, actor.z - suiteLastPos.z); if (step > 0.01 && step < 30) suiteOnboardingEvents.push({type: "moved", amount: step}); }
          suiteLastPos = {x: actor.x, z: actor.z};
          if (suiteAlertWas > 0 && alertNow === 0) suiteOnboardingEvents.push({type: "alertLost"});
          suiteAlertWas = alertNow;
          if (suiteLevelWas >= 0 && level > suiteLevelWas) suiteOnboardingEvents.push({type: "reputationUp"});
          suiteLevelWas = level;
          const down = living.health <= 0 || living.deadFor > 0;
          if (down && !suiteWasDown) suiteOnboardingEvents.push({type: "death"});
          suiteWasDown = down;
          if (suiteMaskWas && !maskWorn) suiteOnboardingEvents.push({type: "maskLost"});
          suiteMaskWas = maskWorn;
          const radioText = suite.radioLine?.text ?? "";
          if (radioText && radioText !== suiteRadioWas) suiteOnboardingEvents.push({type: "radioHeard"});
          suiteRadioWas = radioText;
          let unarmedInSight = false, seenByRestes = false;
          for (const person of living.people.people) {
            if (person.dead || person.armed) continue;
            if (Math.abs(person.x - actor.x) < U.unarmedSightMeters && Math.abs(person.z - actor.z) < U.unarmedSightMeters) unarmedInSight = true;
            if (person.seeing && islandId === ISLES_SUITE_GRAYHAVEN_RULES_V1.island) seenByRestes = true;
          }
          const snapshot = {atAltar: !!huntAltar && !inside && Math.hypot(huntAltar.x - actor.x, huntAltar.z - actor.z) <= U.altarMeters,
            carriedFull: living.trophies.carried.length >= U.carriedFull, layer: inside ? "dessous" : actor.y - ground > U.heightLayerMeters ? "hauteur" : "sol",
            swimming: actor.swimming, unarmedInSight};
          // Rescue participants of an event: G beside one frees it (it leaves the world alive).
          if (gFree && suiteRescue.size) for (const [id, label] of suiteRescue) {
            const body = living.people.people.find(person => person.id === id) ?? living.fauna.animals.find(animal => animal.id === id);
            if (body && !body.dead && Math.hypot(body.x - actor.x, body.z - actor.z) <= U.rescueMeters) {
              suiteRescued++; suiteRescue.delete(id); suiteShielded.delete(id);
              living.people = {...living.people, people: living.people.people.filter(person => person.id !== id)};
              living.fauna = {...living.fauna, animals: living.fauna.animals.filter(animal => animal.id !== id)};
              note((label || "Prisonnier") + " libéré.");
              break;
            }
          }
          // The prey the hunter marked last (scan), for the rivals who would take it.
          let markedPreyId: string | null = null;
          for (const id in equipment.marks) if (id.startsWith("animal:") && equipment.marks[id]) markedPreyId = id.slice(7);
          // Prey for the rivals (they step at 4 Hz): the fauna around, refreshed four times a second.
          suitePreyAge += dt;
          if (suitePreyAge >= 0.25) {
            suitePreyAge = 0; suitePrey.length = 0;
            for (const animal of living.fauna.animals) if (Math.abs(animal.x - actor.x) < 600 && Math.abs(animal.z - actor.z) < 600)
              suitePrey.push({id: animal.id, species: animal.species, island: islandId, x: animal.x, z: animal.z, alive: !animal.dead});
          }
          // The siege of Ironhook: G held at the next searchlight or relic, blows on boats and helicopter, Varenne down, a wipe.
          const siegeEvents: IslesSuiteSiegeEventV1[] = [];
          const siegeNow = suite.siege?.status === "running" ? suite.siege : null;
          if (siegeNow && islandId === ISLES_SUITE_SIEGE_RULES_V1.island) {
            const stage = ISLES_SUITE_SIEGE_RULES_V1.stages[siegeNow.stage], centre = zoneAt(stage.zone);
            const at = centre ? {x: centre.x + stage.offset[0], z: centre.z + stage.offset[1]} : null;
            if (at && held("KeyG") && !living.riding && Math.hypot(at.x - actor.x, at.z - actor.z) <= stage.radius) {
              const target = stage.lights?.find(light => !siegeNow.lightsCut.includes(light)) ?? stage.relics?.find(relic => !siegeNow.relics.includes(relic.id))?.id;
              if (target) siegeEvents.push({type: "hold", target, seconds: dt});
            }
            siegeEvents.push(...suiteSiegeHits.splice(0));
            if (living.boss?.boss === siegeRules.boss.id && living.boss.status !== "fighting" && !siegeNow.bossDown) siegeEvents.push({type: "bossDown", boss: siegeRules.boss.id});
            if (living.health <= 0 && living.deadFor <= 0) siegeEvents.push({type: "wipe"});
          } else suiteSiegeHits.length = 0;
          const tharFighting = suite.thar.status === "fighting";
          const r = stepIslesBibleSuiteV1(suite, {dt, nowSeconds: worldSeconds, worldHours: hours, hour: hourNow, night, weather: living.weather?.type ?? null,
            alertOf: id => id === islandId ? alertNow : 0, island: islandId || null, zone: place?.zone ?? null, inside: inside?.placeId ?? null, zoneAt, surfaceAt: (x, z) => heightAtV1(map, ...tileAtV1(map, x, z)),
            placeAt: placeId => placePoint(placeId),
            hunter: {x: actor.x, y: actor.y, z: actor.z, grounded: actor.grounded, cloaked: actor.cloaked, health: Math.max(0, living.health) / armor.maxHealth},
            honor: worldProfile.honor, badBlood: !!bible && islesBibleViewV1(bible, {nowMs: 0, worldSeconds}).standing.badBlood, reputation: level, visited: suiteVisited,
            discoveredLairs: worldProfile.lairs, openIslands: suiteOpenIslands(),
            missionsDone: worldProfile.missions, storyFlags, graySentence: gray.sentence === "erase" || gray.sentence === "keep" ? gray.sentence : null, grayTraces: gray.traces,
            kills: suiteKills.splice(0), effects: suiteEffects, interact: gFree && gTrial, trialOffered: gTrial, holding: held("KeyG"),
            attacked: suiteAttacked, spotted: suiteSpotted, civilHurt: suiteCivil, vehiclesDestroyed: suiteVehicles.splice(0),
            hurt: suiteHurt, seenByRestes, restesHurt: suiteRestesHurt, rescued: suiteRescued,
            prey: suitePrey, markedPreyId, canStand: (x, z) => isWalkableV1(map, ...tileAtV1(map, x, z)), quality: suiteQuality, world: suiteWorld, freeHunt: !living.mission.id,
            onboarding: {snapshot, events: suiteOnboardingEvents.splice(0), keyLabel: action => islesActionKeyLabelV1(suite!.settings.bindings, action)},
            siegeEvents, isAnimal: type => !!faunaRules.species[type],
            tharFight: tharFighting ? {hunter: {x: actor.x, y: actor.y, z: actor.z}, cloaked: actor.cloaked, moving: Math.hypot(actor.vx, actor.vz) > 0.5,
              hits: suiteTharHits.splice(0)} : null});
          if (!tharFighting) suiteTharHits.length = 0;
          suiteEffects = null; suiteCivil = false; suiteAttacked = false; suiteSpotted = false; suiteHurt = []; suiteRestesHurt = false; suiteRescued = 0;
          suite = r.state; suiteOut = r.out;
          const o = r.out;
          suiteHudNow = islesBibleSuiteUiStepV1(suiteUi, suite, o, seconds, suiteQuality);
          suiteHudNow.radial = suiteRadial;
          // Thar-Kesh's bar while he fights, from his boss rules (islesSuiteTharBossRulesV1).
          const thar = suite.thar.status === "fighting" ? suite.thar.fight : null;
          suiteHudNow.boss = thar && suiteTharDef ? {label: suiteTharDef.label, phase: suiteTharDef.phases[thar.phase]?.label ?? "", health01: Math.max(0, Math.min(1, thar.health / suiteTharDef.health))} : null;
          // A rival took the marked prey: the mark goes; a cache gives components (and maybe a medicomp).
          if (o.clearMark) for (const taken of o.preyTaken) delete equipment.marks["animal:" + taken.id];
          if (o.clearMark && markedPreyId) delete equipment.marks["animal:" + markedPreyId];
          for (const cache of o.loot) {
            const loot = islesSuiteCacheLootV1(cache.seed);
            suite = {...suite, rewards: addIslesSuiteMaterialsV1(suite.rewards, {components: loot.components})};
            if (loot.medicomp) equipment.medicomps++;
            note("Cache : " + loot.components + " composant(s)" + (loot.medicomp ? " et un médicomp" : "") + ".");
          }
          // Honour, standing and faults (same rules as the effects of the Bible).
          if (o.honor) { worldProfile.honor = Math.max(0, worldProfile.honor + o.honor); living.honor += o.honor; }
          if (o.reputation < 0) worldProfile.reputationPenalty = Math.min(9, worldProfile.reputationPenalty - o.reputation);
          else if (o.reputation > 0) worldProfile.reputationPenalty = Math.max(0, worldProfile.reputationPenalty - o.reputation);
          worldProfile.faults += o.faults;
          for (const text of o.notes) note(text);
          for (const entry of o.codex) if (!worldProfile.codex.includes(entry)) worldProfile.codex.push(entry);
          for (const trophy of o.trophies) worldProfile.trophies.push({id: "suite:" + trophy.kind + ":" + Math.round(worldSeconds), kind: trophy.kind, label: trophy.label, honor: trophy.honor,
            takenAtSeconds: worldSeconds, place: placeLabel(), named: trophy.label});
          // Items: a medicomp goes to the gear the hunter carries; the rest to the inventory of objects (Grayhaven's list, shown in the Bible panel).
          for (const item of o.items) { if (/medicomp/i.test(item.id)) equipment.medicomps++; else gray = islesGrayhavenGiveItemV1(gray, {id: item.id, label: item.label, kind: item.id}); }
          if (o.flags.length) bibleEvents.push(...o.flags.map(flag => ({type: "flag" as const, flag})));
          // Spawns: people (children never as targets; targetable false = a non-combatant), animals, props and vehicles.
          for (const spawn of o.spawns) {
            if (spawn.kind === "person") {
              living.people = islesPeopleSpawnNamedV1(living.people, living.eventPeopleRules, archipelago, spawn);
              if (!spawn.targetable || !islesBibleSuiteTargetableV1(spawn.type)) suiteShielded.add(spawn.id);
            } else if (spawn.kind === "animal") {
              const species = faunaRules.species[spawn.type];
              if (species) living.fauna = islesFaunaSpawnLegendaryV1(living.fauna, faunaRules, archipelago, {id: spawn.legendary ?? spawn.id.replace(/^leg:/, ""), species: spawn.type,
                name: spawn.label ?? species.label ?? spawn.type, health: spawn.health ? spawn.health / Math.max(1, species.health) : 1, damage: 1, honor: 1, chance: 1} as unknown as IslesFaunaLegendaryV1,
                {x: spawn.x, z: spawn.z});
              if (!spawn.targetable) suiteShielded.add(spawn.legendary ? "leg:" + spawn.legendary : spawn.id);
            } else {
              suiteProps.set(spawn.id, {id: spawn.id, kind: spawn.kind, type: spawn.type, x: spawn.x, z: spawn.z, label: spawn.label ?? spawn.type});
              if (spawn.kind === "vehicle") suitePropHealth.set(spawn.id, ISLES_BIBLE_SUITE_UI_V1.propVehicleHealth);
            }
            // A rescue participant of an event (role « rescue »): freed with G beside it.
            if (spawn.source === "event") {
              const [key, group] = spawn.id.slice(3).split(":"), event = ISLES_SUITE_EVENTS_V1.list.find(item => item.id === key?.split("@")[0]);
              const role = event?.participants[Number(group)]?.role;
              if (role === "rescue") { suiteRescue.set(spawn.id, spawn.label ?? ""); suiteShielded.add(spawn.id); }
            }
          }
          for (const id of o.despawns) {
            suiteProps.delete(id); suiteShielded.delete(id); suiteRescue.delete(id); suitePropHealth.delete(id);
            living.people = {...living.people, people: living.people.people.filter(person => person.id !== id)};
            living.fauna = {...living.fauna, animals: living.fauna.animals.filter(animal => animal.id !== id && animal.id !== "leg:" + id)};
          }
          // A rival took the prey: it leaves the world, with no credit to the hunter.
          for (const taken of o.preyTaken) living.fauna = {...living.fauna, animals: living.fauna.animals.filter(animal => animal.id !== taken.id)};
          for (const reveal of o.mapReveals) {
            const at = reveal.disc ?? (reveal.zone ? zoneAt(reveal.zone) : null);
            if (at) suiteMapMarks.push({x: at.x, z: at.z, radius: reveal.disc?.radius, label: "Dévoilé" + (reveal.zone ? " · " + reveal.zone : ""), tone: "site"});
            if (reveal.island) note("Carte dévoilée : " + (islandNames.get(reveal.island) ?? reveal.island) + ".");
          }
          for (const marker of o.mapMarkers) {
            const at = marker.x !== undefined && marker.z !== undefined ? {x: marker.x, z: marker.z} : marker.zone ? zoneAt(marker.zone) : null;
            const index = suiteMapMarks.findIndex(mark => mark.label === marker.label);
            if (index >= 0) suiteMapMarks.splice(index, 1);
            if (at) suiteMapMarks.push({x: at.x, z: at.z, label: marker.label, tone: "bounty"});
          }
          if (suiteMapMarks.length > 16) suiteMapMarks.splice(0, suiteMapMarks.length - 16);
          const wantAlert = islandId ? o.alertAtLeast[islandId] ?? 0 : 0;
          if (wantAlert > alertNow) living.people = islesPeopleTrespassV1(living.people, peopleRules, wantAlert, actor.x, actor.z);
          // Bosses: Varenne (the siege boss of islesBossV1), or Thar-Kesh (fought inside the host, drawn at render.thar.fight).
          if (o.bossStart && o.bossStart.id === siegeRules.boss.id && living.boss?.boss !== o.bossStart.id) {
            bossRules = withRival(islesHunterEnforcerBossRulesV1(islesGrayhavenBossRulesV1(islesStoryBossRulesV2(islesSiegeBossRulesV1(bossesJson as unknown as IslesBossesRulesV1, siegeRules, siegeHunters()), storyHuntRules), grayCampaign), badBloodRules));
            living.boss = createIslesBossV1(bossRules, o.bossStart.id, {x: o.bossStart.x, y: heightAtV1(map, ...tileAtV1(map, o.bossStart.x, o.bossStart.z)), z: o.bossStart.z}, seed ^ 0x5e1e6e);
            suiteBossIds.add(o.bossStart.id); bossStatusIncarnation++;
          }
          if (o.hunterDamage > 0 && living.deadFor <= 0) { living.health -= recordIslesDamageV1(damageLedger, "suite", o.hunterDamage); living.hurtAt = seconds; }
          if (o.heal > 0) living.health = Math.max(living.health, armor.maxHealth * Math.min(1, o.heal));
          if (o.recharge) suiteRecharge();
          if (o.nihonOpen) note("Le ferry de Calder à Nihon reprend la mer : Nihon est ouverte.");
          suiteCombatForbidden = o.combatForbidden ? o.hud.combatForbidden ?? "Combat interdit ici." : null;
          // Thar-Kesh as a rival (islesBadBloodRivalV1): a sortie on each island landed on; at 1 Hz his signs, a stolen prey, a skirmish,
          // the duel; the fight is the engine of the bosses (above) and ends when he breaks off, falls, or the hunter goes or falls.
          if (rival) {
            const rivalEvents: IslesBadBloodRivalEventV1[] = [], rivalBefore = rival;
            const rivalFight = living.boss && badBloodRivalBossIds.has(living.boss.boss) ? living.boss : null;
            if (rivalFight) for (const hit of bossHits) rivalHits[hit.weapon] += 1;
            if (rival.encounter && rivalFight) {
              const ended = islesBadBloodEncounterEndV1(rival, badBloodRivalRules, bossRules, rivalFight,
                {distance: Math.hypot(rivalFight.x - actor.x, rivalFight.z - actor.z), hunterDown: living.health <= 0 || living.deadFor > 0});
              if (ended) {
                const out = endIslesBadBloodEncounterV1(rival, badBloodRivalRules, {outcome: ended, worldHours: hours, hits: {...rivalHits}});
                rival = out.state; rivalEvents.push(...out.events); rivalHits.blade = 0; rivalHits.plasma = 0;
                if (ended !== "defeated") living.boss = null;
              }
            } else if (!rival.encounter && rivalFight && (rivalFight.status !== "fighting" ? Math.hypot(rivalFight.x - actor.x, rivalFight.z - actor.z) > 60 : true)) {
              // His body stays until the hunter has gone; a fight left without an encounter (a reload) is cleared.
              living.boss = null;
            } else if (rival.encounter && !rivalFight) {
              // The fight was taken by another boss or never placed: it never happened.
              rival = endIslesBadBloodEncounterV1(rival, badBloodRivalRules, {outcome: "hunterFell", worldHours: hours, hits: {blade: 0, plasma: 0}}).state;
            }
            const unlocked = suite.thar.status !== "dormant";
            if (islandId && (islandId !== rivalSortie || (rival.status === "dormant" && unlocked))) {
              rivalSortie = islandId;
              const out = beginIslesBadBloodSortieV1(rival, badBloodRivalRules, {island: islandId, worldHours: hours, unlocked, tharIsland: suite.thar.island,
                trophies: worldProfile.trophies.slice(-30).map(trophy => ({kind: trophy.kind, label: trophy.label})), zones: suite.zones});
              rival = out.state; rivalEvents.push(...out.events);
            }
            rivalAge += dt;
            if (rivalAge >= 1 && !rival.encounter) {
              rivalAge = 0;
              const kills = living.fauna.animals.filter(animal => animal.dead && Math.abs(animal.x - actor.x) < 400 && Math.abs(animal.z - actor.z) < 400)
                .map(animal => ({id: animal.id, label: animal.label || animal.species, x: animal.x, z: animal.z}));
              const out = stepIslesBadBloodRivalV1(rival, badBloodRivalRules, {worldHours: hours, island: islandId || null, zone: place?.zone ?? null, player: {x: actor.x, z: actor.z},
                honor: worldProfile.honor, badBlood: !!bible && islesBibleViewV1(bible, {nowMs: 0, worldSeconds}).standing.badBlood, alert: alertNow,
                busy: !!inside || living.deadFor > 0 || !!living.boss || suite.thar.status === "fighting", unlocked, tharStatus: suite.thar.status,
                contractsDone: worldProfile.bountiesClaimed.length + (worldProfile.archipelagoHunt?.done.length ?? 0), kills, zones: suite.zones});
              rival = out.state; rivalEvents.push(...out.events);
            }
            for (const event of rivalEvents) {
              if (event.type === "sign" || event.type === "preyStolen") {
                const sign = event.sign;
                suiteProps.set(sign.id, {id: sign.id, kind: "prop", type: sign.kind === "desecrated-trophy" ? "trophee-profane-thar-kesh" : "proie-volee-thar-kesh", x: sign.x, z: sign.z, label: badBloodRivalRules.rival.name});
                if (event.type === "preyStolen") {
                  living.fauna = {...living.fauna, animals: living.fauna.animals.filter(animal => animal.id !== event.kill)};
                  note(sign.text);
                }
              } else if (event.type === "signCold") suiteProps.delete(event.sign);
              else if (event.type === "signFound") { note(event.text); suiteProps.delete(event.sign); }
              else if (event.type === "skirmish" || event.type === "duelStart") {
                // Where he stands: the point drawn, or the nearest walkable one around the hunter at the same distance.
                const meters = Math.hypot(event.x - actor.x, event.z - actor.z), angle = Math.atan2(event.x - actor.x, event.z - actor.z);
                let at: {x: number; z: number} | null = null;
                for (let k = 0; k < 8 && !at; k++) {
                  const a = angle + k * Math.PI / 4, x = event.type === "duelStart" && k === 0 ? event.x : actor.x + Math.sin(a) * meters, z = event.type === "duelStart" && k === 0 ? event.z : actor.z + Math.cos(a) * meters;
                  if (isWalkableV1(map, ...tileAtV1(map, x, z))) at = {x, z};
                }
                if (!at || living.boss) { rival = endIslesBadBloodEncounterV1(rival, badBloodRivalRules, {outcome: "hunterFell", worldHours: hours, hits: {blade: 0, plasma: 0}}).state; continue; }
                bossRules = withRival(bossRules); rivalHits.blade = 0; rivalHits.plasma = 0;
                const id = event.type === "duelStart" ? badBloodRivalRules.duel.bossId : badBloodRivalRules.encounters.bossId;
                living.boss = createIslesBossV1(bossRules, id, {x: at.x, y: heightAtV1(map, ...tileAtV1(map, at.x, at.z)), z: at.z}, seed ^ Math.floor(hours * 60));
                bossStatusIncarnation++;
                note(event.text);
              } else if (event.type === "duelSummoned") {
                note(event.text);
                const index = suiteMapMarks.findIndex(mark => mark.label === badBloodRivalRules.rival.name);
                if (index >= 0) suiteMapMarks.splice(index, 1);
                suiteMapMarks.push({x: event.x, z: event.z, label: badBloodRivalRules.rival.name, tone: "bounty"});
              } else if (event.type === "rivalDefeated") {
                // The engine of the bosses gave the honour; the scratched mask goes to the trophies, the suite's Thar-Kesh is closed.
                worldProfile.trophies.push({id: "rival:" + event.trophy.kind + ":" + Math.round(worldSeconds), kind: event.trophy.kind, label: event.trophy.label, honor: event.honor,
                  takenAtSeconds: worldSeconds, place: placeLabel(), named: event.trophy.label});
                suite = {...suite, thar: {...suite.thar, status: "defeated", fight: null, result: {honor: event.honor, trophy: event.trophy, atHour: hours}}};
                const index = suiteMapMarks.findIndex(mark => mark.label === badBloodRivalRules.rival.name);
                if (index >= 0) suiteMapMarks.splice(index, 1);
                note(event.text);
              } else note(event.text);
            }
            // The profile keeps him as soon as he changes (like the residents): the next save writes him.
            if (rival !== rivalBefore && rival.status !== "dormant") {
              const kept = islesBadBloodRivalSaveV1(rival), savedRival = JSON.stringify(kept);
              if (savedRival !== rivalSaved) { rivalSaved = savedRival; worldProfile.badBloodRivalV1 = kept; worldDirty = true; }
            }
          }
          // The save of the suite is compared once a second (or at once when something was granted): no string per frame.
          suiteSaveAge += dt;
          if (suiteSaveAge >= 1 || o.notes.length || o.honor || o.trophies.length || o.items.length) {
            suiteSaveAge = 0;
            const savedSuite = JSON.stringify(islesBibleSuiteSaveV1(suite));
            if (savedSuite !== suiteSaved) { suiteSaved = savedSuite; worldDirty = true; }
          }
        }
        // Free hunt of the archipelago: one draw a night for the rare infestation event (islesInfestationKitChronologyV1).
        if (!infestationChoice && !infestation && worldProfile && archipelago && seconds - infestationRollAt > 5) {
          infestationRollAt = seconds;
          const hourNow = worldHour(), islandId = archipelago.placeAt(actor.x, actor.z)?.islandId ?? "";
          const memory = worldProfile.infestationFreeHuntV1 ?? {lastRollNight: null, lastEventNight: null};
          const roll = infestationFreeHuntRollV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, {seed, worldDay: Math.floor(hourNow / 24), hour: hourNow % 24, lastEventNight: memory.lastEventNight,
            lastRollNight: memory.lastRollNight, reputation: islesReputationV1(worldProfile, freeRules.reputation), islandId,
            ongoing: infestationFreeHuntOngoingV1({mission: !!living.mission.id, room: !!room, boss: !!living.boss, cordonClosed: !!islandId && !islesCordonOpenV1(cordonRules, cordonStage, islandId)})});
          if (roll.rolled && roll.night !== null) {
            worldProfile.infestationFreeHuntV1 = {lastRollNight: roll.night, lastEventNight: roll.trigger ? roll.night : memory.lastEventNight}; worldDirty = true;
          }
          // The QA recipe may force the event (only through the webdriver hook below), with the scale of the rules.
          const forced = qaForceInfestationEvent, scale = roll.scale ?? (forced ? ISLES_INFESTATION_CHRONOLOGY_RULES_V1.freeHunt.scale : null);
          qaForceInfestationEvent = false;
          if ((roll.trigger || forced) && scale) {
            infestation = makeInfestation({islandId, difficulty: ISLES_INFESTATION_RULES_V1.difficulty.default as IslesInfestationPlayV1["settings"]["difficulty"],
              seederPace: ISLES_INFESTATION_RULES_V1.settings.defaults.seederPace, population: ISLES_INFESTATION_RULES_V1.settings.defaults.population, hour: Math.floor(hourNow % 24),
              weather: ISLES_INFESTATION_RULES_V1.settings.defaults.weather,
              season: infestationSeasonV1(ISLES_INFESTATION_RULES_V1.settings.seasons, saisonId, ISLES_INFESTATION_RULES_V1.settings.defaults.season)}, undefined, false);
            if (infestation) {
              infestationEvent = infestationOutbreakStartV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, {worldDay: Math.floor(hourNow / 24), hour: hourNow % 24, scale});
              infestationAudio = new IslesInfestationAudioV1(ISLES_INFESTATION_AUDIO_RULES_V1, () => audio.createSceneAudio() as unknown as InfestationVoiceV1,
                () => { infestationRandom = (Math.imul(infestationRandom, 1664525) + 1013904223) >>> 0; return infestationRandom / 4294967296; });
              note(roll.announce || ISLES_INFESTATION_CHRONOLOGY_RULES_V1.freeHunt.announce);
            }
          }
        }
        // The event lays a nest: no defeat by the resin, and once the seeder has landed its reserve is cut to the eggs of the event.
        if (infestation && infestationEvent) infestationOutbreakApplyV1(infestationEvent, infestation.game.core);
        // The nest lives one night: at dawn it is gone, without victory nor defeat (doc section 3).
        if (infestation && infestationEvent && !infestation.game.core.outcome && infestationOutbreakOverV1(infestationEvent, worldHour())) {
          note("L’aube se lève : le foyer s’est éteint, il n’en reste rien.");
          infestation = null; infestationEvent = null; infestationResinView = []; infestationMarkers = []; worldDirty = true;
        }
        // Infestation in a room: the frame of the channel, before the game steps (islesInfestationRoomLinkV1).
        infestationRoomFrame = null; infestationRoomHost = true;
        let roomStep: {othersHurt?: {hunterId: string; creature: string; damage: number}[]} | null = null;
        if (infestation && infestationRoom && realtime?.status === "open") {
          const remotes = new Map(realtime.remotes(performance.now()).map(remote => [remote.id, remote.state]));
          const frame: IslesInfestationRoomFrameV1 = {now: performance.now() / 1000, inbox: realtime.takeInfestation(),
            peers: realtime.hunters().map(peer => ({id: peer.id, name: peer.name, joinedAt: peer.joinedAt, ...(remotes.has(peer.id) ? {state: remotes.get(peer.id)!} : {})})),
            self: {x: actor.x, z: actor.z, facing: actor.facing, health: living.health, cloaked: actor.cloaked}};
          infestationRoomFrame = frame;
          const roomTick = infestationRoom.tick(frame);
          infestationRoomHost = roomTick.host;
          if (roomTick.hurt > 0 && living.deadFor <= 0 && living.health > 0) { living.health -= recordIslesDamageV1(damageLedger, "infestation", receiveHunterHitV3(roomTick.hurt, undefined), "salle"); living.hurtAt = seconds; }
          for (const line of roomTick.notes) note(line);
          if (roomTick.granted) { const to = landing(roomTick.granted.x, roomTick.granted.z); actor = createIslesActorV1(map, to.x, to.z, cloak); infestationLedAt = {x: actor.x, z: actor.z}; }
          if (roomTick.revoked) infestationLedAt = null;
          let gesture: "bite" | "leap" | null = null;
          for (const command of infestationRoomCommands.splice(0)) {
            if (command === "creature" || command === "queen") { const line = infestationRoom.claim(command); if (line) note(line); }
            else if (command === "release") infestationRoom.release();
            else gesture = command;
          }
          const led = infestationRoom.leading();
          if (led && infestationLedAt) {
            // The led creature moves at its own speed (the queen not at all); the host corrects what goes too far.
            const speed = led.role === "queen" ? 0 : ISLES_INFESTATION_RULES_V1.growth.adult.speed, dx = actor.x - infestationLedAt.x, dz = actor.z - infestationLedAt.z;
            const moved = Math.hypot(dx, dz), most = speed * dt;
            if (moved > most) actor = {...actor, x: infestationLedAt.x + (moved > 0 ? dx / moved * most : 0), z: infestationLedAt.z + (moved > 0 ? dz / moved * most : 0), vx: 0, vz: 0};
            const corrected = infestationRoom.takeCorrection();
            if (corrected) actor = {...actor, x: corrected.x, z: corrected.z, vx: 0, vy: 0, vz: 0};
            infestationLedAt = {x: actor.x, z: actor.z};
            // A bite or a leap aims at the nearest hunter of the room, never anyone else (the host checks the reach).
            const prey = gesture ? frame.peers.filter(peer => peer.id !== hunterId && peer.state && peer.state.inside !== ISLES_INFESTATION_ROOM_LEADING_V1 && peer.state.health > 0)
              .sort((a, b) => Math.hypot(a.state!.x - actor.x, a.state!.z - actor.z) - Math.hypot(b.state!.x - actor.x, b.state!.z - actor.z))[0] : undefined;
            if (gesture && !prey) note("Aucun chasseur à portée.");
            infestationRoom.intent(frame, {x: actor.x, z: actor.z, facing: actor.facing,
              ...(gesture && prey ? {action: led.role === "queen" ? "bite" : gesture, target: prey.id} : {})});
          }
        }
        if (infestation && !infestation.game.core.outcome && !infestationRoomClient()) {
          // Infestation: the living near the hunter, the step of the game, its wounds, sounds and the beings it took.
          const liveBeings = [
            ...living.people.people.filter(person => !person.dead && !person.aboard).map(person => ({id: person.id, species: person.type, person: true, armed: person.armed, x: person.x, z: person.z})),
            ...living.fauna.animals.filter(animal => !animal.dead).map(animal => ({id: animal.id, species: animal.species, person: false, x: animal.x, z: animal.z,
              ...(animal.airborne ? {altitude: Math.max(0, animal.y - groundHeight(animal.x, animal.z))} : {})})),
          ];
          // The beings of the scene killed by another hand: a taken host among them takes its larva with it.
          const deadBeings = [
            ...living.people.people.filter(person => person.dead).map(person => ({id: person.id, species: person.type, person: true, armed: person.armed, x: person.x, z: person.z})),
            ...living.fauna.animals.filter(animal => animal.dead).map(animal => ({id: animal.id, species: animal.species, person: false, x: animal.x, z: animal.z})),
          ];
          const alive = living.deadFor <= 0 && living.health > 0;
          const out = stepIslesInfestationSessionV1(infestation, dt, {hunter: {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z, facing: actor.facing, alive, cloaked: actor.cloaked},
            live: liveBeings, dead: deadBeings, firing: alive && held("KeyY"), raining: !!living.weather && /pluie|orage|tempete/.test(living.weather.type), trackerToggle: first && once("Comma"),
            maskOnline: maskWorn, energy: actor.cloakEnergy, underground: !!inside, atForge: atFieldLair(), ...(infestationRoom && infestationRoomFrame ? {others: infestationRoom.others(infestationRoomFrame)} : {})});
          roomStep = out;
          watchInfestation(infestation);
          // The tracker's pulse is paid from the cloak's energy.
          if (out.trackerEnergy) { actor = {...actor, cloakEnergy: Math.max(0, actor.cloakEnergy - out.trackerEnergy)}; equipment.energy = actor.cloakEnergy; }
          if (out.hunterDamage > 0 && alive) { living.health -= recordIslesDamageV1(damageLedger, "infestation", receiveHunterHitV3(out.hunterDamage, undefined)); living.hurtAt = seconds; }
          for (const gone of out.removed) {
            if (gone.person) { living.people = islesPeopleRemoteDeathV1(living.people, gone.id); continue; }
            // A nest of the free hunt counts its kills in the populations of the archipelago; the mode apart never does.
            const struck = infestationEvent && infestationCountsInEcosystemV1(ISLES_INFESTATION_CHRONOLOGY_RULES_V1, "freeHunt") ? living.fauna.animals.find(animal => animal.id === gone.id) : undefined;
            const islandOf = struck ? archipelago?.placeAt(struck.x, struck.z)?.islandId : undefined;
            if (struck && islandOf) {
              const member = islesVieMemberV1(vieRules, struck, faunaGroupSizes(living.fauna).get(struck.group) ?? 1, worldHour() / 24);
              living.vie = islesVieKillV1(living.vie, vieRules, {islandId: islandOf, species: struck.species, role: member.role}).state;
              islesEcosystemeKillV2(ecoV2, ecoV2Rules, {islandId: islandOf, species: struck.species, x: struck.x, z: struck.z, hours: worldHour(), seconds});
              if (worldProfile) { worldProfile.ecosystemV1 = exportIslesViePopulationV1(living.vie); worldProfile.ecosystemeV2 = exportIslesEcosystemeV2(ecoV2, ecoV2Rules); worldDirty = true; }
            }
            living.fauna = islesFaunaRemoteDeathV1(living.fauna, gone.id);
          }
          for (const message of out.messages) note(message);
          infestationMarkers = (infestation.trackerView?.markers ?? []).filter(marker => marker.kind !== "resin-edge").map(marker => ({id: marker.id, x: marker.x, z: marker.z, tone: marker.tone}));
          if (living.health <= 0 && living.deadFor <= 0 && !infestationEvent) for (const event of islesInfestationHunterDiedV1(infestation, {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z})) note(event.text);
          const hive = infestation.game.hive.hives.filter(item => item.alive).sort((a, b) => Math.hypot(a.site.x - actor.x, a.site.z - actor.z) - Math.hypot(b.site.x - actor.x, b.site.z - actor.z))[0];
          const seeder = infestation.game.core.seeder;
          for (const caption of infestationAudio?.update({seconds, yaw, listener: {x: actor.x, z: actor.z}, events: out.cues,
            hive: hive ? {x: hive.site.x, z: hive.site.z, size: Math.min(1, (hive.nests.length + 1) / 6)} : null,
            seeder: ["rolling", "laying", "capsule"].includes(seeder.phase) ? {x: seeder.x, z: seeder.z, alarm: seeder.phase === "laying" || seeder.phase === "capsule"} : null,
            fire: infestation.fire.burning}) ?? []) { infestationCaptions.push({text: caption, at: seconds}); if (infestationCaptions.length > 6) infestationCaptions.shift(); }
          // The step may end the game (the check above narrowed the outcome before it).
          const ended = infestation.game.core.outcome as {result: string} | null;
          if (ended && infestationEvent) {
            // The event ends without ending the free hunt: purged, it pays its honour; lost, the nest withdraws with the night.
            note(ended.result === "victoire" ? "Le foyer est purgé." : "Le foyer s'éteint avec la nuit.");
            // The honour of the purge goes to the profile, as a bounty or a mission does (the HUD reads it, persist() keeps it).
            const purged = ended.result === "victoire" ? Math.max(0, Math.round(islesInfestationHudV1(infestation, {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z}).honor)) : 0;
            living.honor += purged;
            if (worldProfile && purged) worldProfile.honor += purged;
            // Lot V: the purged nest also gives its skulls to the ship's trophy room and to the mask's bestiary (Isles profile plus ship).
            if (worldProfile && ended.result === "victoire") {
              const spoils = islesInfestationOutbreakSpoilsV1(worldProfile, {runId: infestation.runId, ledger: infestation.game.ledger, purged: true, place: infestation.islandName,
                worldSeconds: worldProfile.worldSeconds || seconds}, {labelOf: infestationFormLabel});
              if (spoils.trophies.length) { Object.assign(worldProfile, spoils.profile); note(spoils.trophies.length + (spoils.trophies.length > 1 ? " crânes du foyer rangés" : " crâne du foyer rangé") + " pour la salle des trophées du vaisseau."); }
            }
            infestation = null; infestationEvent = null; infestationResinView = []; infestationMarkers = []; worldDirty = true;
          } else if (ended) { note(ended.result === "victoire" ? "Le rite est accompli." : "Le rite est perdu."); closeInfestationRite(infestation, ended.result); worldDirty = true; }
        }
        // A guest of a room learns the end from the host's world: his own deeds close his rite.
        if (infestation && infestationRoomClient() && !infestationRite) { const over = infestationRoomWorld()?.outcome; if (over) closeInfestationRite(infestation, over.result); }
        // The host of a room: the blows of the creatures on the others, the snapshot and the board (even once the game is over).
        if (infestationRoom && infestationRoomFrame && infestationRoomHost) infestationRoom.afterStep(infestationRoomFrame, roomStep ?? {});
        if (living.deadFor > 0) {
          // Lot J (GD4): the hunter rises only once the game over screen is answered (and its staging played).
          if (gameOver) {
            for (const choice of gameOverChoices.splice(0)) gameOver = chooseIslesGameOverV1(gameOver, gameOverRules, choice);
            const over = stepIslesGameOverV1(gameOver, gameOverRules, dt);
            gameOver = over.rise ? null : over.state;
            living.deadFor = over.rise ? Math.min(living.deadFor, dt) : Math.max(living.deadFor, dt + 0.01);
            if (over.text) note(over.text);
          }
          living.deadFor -= dt;
          if (living.deadFor <= 0) {
            // At the last lair visited, else at the arrival point (islesBibleSuite2V1, Bible 11.4); the trophies stay where he fell.
            const rose = islesSuite2RespawnV1(ISLES_SUITE2_RULES_V1, suite2Respawn, spawn);
            suite2Respawn = rose.state; inside = null; living.riding = null; cling = null;
            // ISLES-LOT-AO: a boss that waits for its final choice keeps waiting: rising far away is not « leaving him to the cold ».
            if (living.boss?.status === "awaitingChoice") bossChoiceCarriedAway = true;
            const to = landing(rose.at.x, rose.at.z); actor = createIslesActorV1(map, to.x, to.z, cloak); living.health = h.health; note(rose.text);
            // GD4: « ta chute n'a jamais eu lieu » — the alert and its search, the notoriety, the honour and the standing are
            // those of the snapshot of the fall (only the carried trophy stays lost), after a rising as after the self-destruct.
            if (fallSnapshot) {
              const back = restoreIslesFallSnapshotV1(gameOverRules, fallSnapshot, {alert: living.people.alert, notoriety: living.residents.notoriety, honor: living.honor,
                profileHonor: worldProfile?.honor ?? null, reputationPenalty: worldProfile?.reputationPenalty ?? null});
              living.people = {...living.people, alert: back.alert}; living.residents = {...living.residents, notoriety: back.notoriety}; living.honor = back.honor;
              if (worldProfile) {
                if (back.profileHonor !== null) worldProfile.honor = back.profileHonor;
                if (back.reputationPenalty !== null) worldProfile.reputationPenalty = back.reputationPenalty;
                worldProfile.residentsV1 = exportIslesVieResidentsV1(living.residents); worldDirty = true;
              }
              fallSnapshot = null;
            }
          }
        } else if (living.health <= 0) {
          // GD4: the snapshot of the moment of the fall, before any rule of the death (given back on rising).
          fallSnapshot = takeIslesFallSnapshotV1({alert: living.people.alert, notoriety: living.residents.notoriety, honor: living.honor,
            profileHonor: worldProfile?.honor ?? null, reputationPenalty: worldProfile?.reputationPenalty ?? null});
          living.deadFor = h.respawnSeconds; living.people = islesPeopleAfterDeathV1(living.people, peopleRules);
          // A boss fight lost starts again from its first phase.
          if (living.boss && living.boss.status === "fighting") living.boss = null;
          gameOver = openIslesGameOverV1({carried: living.trophies.carried.length}); gameOverChoices.length = 0;
          // GD4: the trophy carried is lost (`gameOver.carriedTrophies`); the older rule left it on the ground.
          const lostTrophies = islesGameOverTrophiesV1(gameOverRules, living.trophies);
          if (lostTrophies) { if (lostTrophies.lost) note("Trophée porté perdu dans la chute."); living.trophies = lostTrophies.trophies; }
          else {
            if (living.trophies.carried.length) note("Trophées tombés sur place : allez les reprendre.");
            living.trophies = dropIslesTrophiesV1(living.trophies, trophyRules, actor.x, actor.z, seconds);
          }
          note("Le chasseur tombe" + (islesPeopleAlertV1(living.people).level ? " ; ARGOS se souvient de lui." : "."));
        }
        else if (seconds - living.hurtAt > h.regenDelay) living.health = Math.min(h.health, living.health + h.regenPerSecond * dt);
      } else {
        actor = stepIslesActorV1(actor, input, map, stepMovement, cloak, dt).actor;
      }
      for(const hit of supported.hits){const target=subjects().find(s=>s.id===hit.targetId);resolveIslesSupportHitV268(support,hit,{dead:!target||target.dead,damage:target?.damage});}
      // Reconcile deaths, removals and changed boss incarnations after authoritative owners ran.
      if(weaponStatuses.targets.size)stepIslesWeaponStatusesV284(weaponStatuses,{dt:0,targets:statusTargets()});
      const reactionFrames=stepIslesHunterReactionsV268(reactions,{dt,targets:arsenalTargets(),clear:lineClear,groundAt:supportGround});reactionHeights.clear();
      for(const frame of reactionFrames){const target=frame.targetId==="boss"?living?.boss:nativeTarget(frame.targetId);if(target){target.x=frame.x;target.z=frame.z;
        if("restrainedForV268" in target||"state" in target||"status" in target)Object.assign(target,{restrainedForV268:Math.max((target as {restrainedForV268?:number}).restrainedForV268??0,frame.hitStunSeconds)});}
        if(frame.active)reactionHeights.set(frame.targetId,frame.offsetY);}
      fieldResult(stepIslesFieldcraftV268(fieldcraft,fieldInput(dt)));
      const bodyView=islesFieldcraftViewV268(fieldcraft,fieldInput());
      for(const body of bodyView.bodies){const target=nativeTarget(body.id);if(target){target.x=body.x;target.z=body.z;if("y" in target)target.y=body.y;}}
      const erased=new Set(bodyView.bodies.filter(b=>b.erased).map(b=>b.id));
      if(erased.size){if(free)free.npcs=free.npcs.filter(n=>!erased.has(n.id));if(match)for(const human of match.humans)if(erased.has(human.id))human.fieldErasedV268=true;
        if(match?.city)match.city.people.people=match.city.people.people.filter(person=>!erased.has("person:"+person.id));
        if(living){living.people.people=living.people.people.filter(n=>!erased.has("person:"+n.id));living.fauna.animals=living.fauna.animals.filter(n=>!erased.has("animal:"+n.id));}}
      if(health()<beforeHealth&&actor.cloaked)actor={...actor,cloaked:false};
      if(fpsControl.mode!=="isometric")actor={...actor,facing:fpsControl.yaw};
      updateFpsControl(releaseMovedIslesPostV1(fpsControl,actor,fpsContext()));
      if(actor.cloaked!==beforeActor.cloaked){
        cloakFromAmount=sampleYautjaCloakV267({profile:cloakProfile,cloaked:beforeActor.cloaked,now:seconds,changedAt:cloakChangedAt,fromAmount:cloakFromAmount,rupture:cloakRupture}).cloakAmount;
        cloakChangedAt=seconds;cloakRupture=actor.swimming||actor.wading?"water":health()<beforeHealth?"damage":actor.cloakEnergy<=0?"energy":"manual";
        audio.playSfx(actor.cloaked?"cloak-on":"cloak-off");
      }
      if(beforeActor.grounded&&!actor.grounded&&actor.vy>0)audio.playSfx("jump");
      if(!beforeActor.grounded&&actor.grounded)audio.playSfx("footstep");
      if(actor.swimming||health()<=0)fpsHumanContactAt=-Infinity;
      if(health()<beforeHealth){
        // Localised gunshots were resolved at contact above. Other health deltas
        // only interrupt the hands. Let a failure created by this very hit play
        // its forced removal; a later hit/death can still settle the object.
        if(!biomaskFailureInStepV3||health()<=0)
          biomaskResult(stepIslesBiomaskV1(biomask,0,{...biomaskInput(),interrupt:true}));
        audio.playSfx("hit");speak("pain");
      }
      if(maskWorn&&arsenal.events.includes("plasma"))flashMask("weapon");
      hunterDeadFor=health()<=0?hunterDeadFor+dt:0;
      seconds += dt;
      syncRoom();
      spent("simulate", simulateFrom);
      timing.steps = (timing.steps ?? 0) + 1;
    };

    // Fixed scenery of the free hunt: the altar on the pyramid and Sœur-de-Pierre.
    const altar = world?.sites.find(site => site.id === "autel");
    const fixed: IslesViewEntityV1[] = altar ? [
      {id: "autel", kind: "decor", model: "autel", x: altar.x, y: 9, z: altar.z - 12 * map.tileMeters, facing: 0},
      {id: "soeur-de-pierre", kind: "yautja", yautja: "gardienne", x: markerV1(map, "altarFront").x + 3, y: 0, z: markerV1(map, "altarFront").z - 3, facing: Math.PI, color: "#6f6f80"},
    ] : [];
    const markerPoint = (name: string, index: number) => { const [x, z] = map.markers[name][index]; return tileCenterV1(map, x, z); };

    // Chasse inversée: flat maps keep every body at sea level; a map with its own grounds (islesMapV1 `bases`) gives the level under it.
    const standY = (x: number, z: number) => map.bases ? groundAtV1(map, ...tileAtV1(map, x, z)) : 0;
    // Gait, landing, blade attacks and wound recoil of the local billboard (islesHunterMotionV1); live only, never saved.
    let hunterMotion=createIslesHunterMotionV1(),hunterMotionAt=-1,hunterMotionHurt=-99,bossTelegraphWas:string|null=null;
    const localHunterFrame=():ModularHunterCanvasFrame=>{
      bindMask();
      const motionInput={speed:Math.hypot(actor.vx,actor.vz),vy:actor.vy,grounded:actor.grounded,climbing:actor.climbing,
        melee:{phase:equipment.melee.phase,remaining:equipment.melee.phaseRemainingSeconds,combo:equipment.melee.comboIndex},
        dodging:equipment.melee.defensePhase==="dodge",hurt:(living?.hurtAt??-99)>hunterMotionHurt};
      hunterMotionHurt=living?.hurtAt??-99;
      hunterMotion=stepIslesHunterMotionV1(hunterMotion,motionInput,hunterMotionAt<0?0:seconds-hunterMotionAt);hunterMotionAt=seconds;
      const front=Math.sin(actor.facing-yaw)>=0?1:-1, speed=Math.hypot(actor.vx,actor.vz)*40;
      const faceTime=faceCue?.receipt?.time();
      const activeFace=faceCue&&faceCue.cue!=="breath"&&faceTime!==null?{cue:faceCue.cue,at:faceCue.at}:undefined;
      const aimAngle=aimTarget?Math.atan2(-(aimTarget.y+1-actor.y-1.35),Math.hypot(aimTarget.x-actor.x,aimTarget.z-actor.z)):0;
      const aim=aiming||equipment.chargeSeconds>0;
      const crossboltModel = islesWeaponModelIdV283(equipment,"spear-gun");
      const activeWeapon=hunter.loadout.weaponIds[equipment.selected];
      const weaponHeat=islesWeaponHeatV283(equipment,activeWeapon).heat/(islesWeaponModelIdV283(equipment,activeWeapon)?100:freeRules.player.plasmaOverheat);
      const plasmaHeat=islesWeaponHeatV283(equipment,"plasma-caster").heat/(islesWeaponModelIdV283(equipment,"plasma-caster")?100:freeRules.player.plasmaOverheat);
      return {seconds,paused:pausedNow,weaponChargeSeconds:equipment.chargeSeconds,weaponHeat:Math.min(1,weaponHeat),plasmaHeat:Math.min(1,plasmaHeat),pose:hunterMotion.pose,phase:hunterMotion.phase,
        weaponMechanismPoseV284:{shieldModelId:equipment.weaponMechanics?.shieldModelId??null,
          shieldRemainingSeconds:health()>0?(equipment.weaponMechanics?.shieldRemainingSeconds??0):0,
          gauntletOpen:weaponFeedback.activations.some(activation=>(activation.kind==="sonic"||activation.kind==="targeting")&&seconds-activation.at<.65)?1:0},
        weaponRecoilSecondsV284:activeWeapon===lastWeaponShotId?Math.max(0,.12-(seconds-lastWeaponShotAt))*(activeWeapon==="plasma-caster"?islesWeaponAssistanceV284(equipment).recoilMultiplier:1):0,
        ...(crossboltModel===PHG_CROSSBOLT_V282.modelId?{crossboltLoaded:islesWeaponLoadedV283(equipment,"spear-gun")}:{}),
        speed,verticalVelocity:-actor.vy*40,facing:front,maskWorn:biomaskWornV1(biomask.item?.mask),
        biomaskV1:islesBiomaskCanvasStateV1(biomask,actor,yaw),drawGroundBiomaskV1:false,weaponSlot:equipment.selected,
        bladeExtension:equipment.melee.phase!=="idle"?1:0,aiming:aim,aimAngle,faceCue:activeFace,vocalReceipt:faceTime!==null?faceCue?.receipt:undefined,maskFlashAt,
        faceIntent:{gaze:aim?{x:Math.cos(aimAngle)*.7,y:Math.sin(aimAngle)*.7,weight:1}:null,exertion:Math.min(1,Math.max(speed/400,Math.abs(actor.vy*40)/700))},
        rigFrame:leap.phase!=="idle"?solvePredatorLeapRig({pose:"idle",worldX:64,worldY:70,scale:1,facing:front,verticalVelocity:-actor.vy*40},leap)
          :islesHunterRigFrameV1(hunterMotion,{facing:front,speed,verticalVelocity:-actor.vy*40,...(aim?{aimAngle}:{})},motionInput)};
    };

    const entities = (): IslesViewEntityV1[] => {
      const list: IslesViewEntityV1[] = [];
      const hunterDown = (match && match.yautja.health <= 0) || free?.player.dead || !!living && living.deadFor>0;
      if(hunterDown){stopNetworkVocal();vocals.stop();faceCue=null;maskOptics.clear();maskFlashAt=-100;}
      // Under rain the cloak shimmers: the hunter shows for an instant several times a second.
      const shimmer = actor.cloaked && !!living?.weather?.cloakFlicker && Math.sin(seconds * 23) + Math.sin(seconds * 7.3) > 1.2;
      // Dived, the hunter is drawn under the surface, half seen.
      // Lot V: a human of the asymmetric match sees his own body as the others do, the ARGOS « unité tactique ».
      const asymSelf=asymHumanNow()?asymMe():null;
      if(asymSelf){const look=livingLooks.person("argos",hunterId,asymSelf.armed),moving=Math.hypot(actor.vx,actor.vz)>.1;
        list.push({id:"me",kind:"npc",model:"unite-tactique",x:actor.x,y:actor.y,z:actor.z,facing:actor.facing,person:look,scale:look.scale,color:look.coat,
          downed:asymSelf.status!=="active"||hunterDown,alive:asymSelf.status!=="down",surrendered:asymSelf.surrendered,moving,running:moving});}
      else list.push({id:"me",kind:"yautja",x:actor.x,y:actor.y-(actor.swimming&&swim.submerged?1.3:0),z:actor.z,facing:actor.facing,cloaked:actor.cloaked,opacity:hunterDown?.3:actor.swimming&&swim.submerged?.45:1,
        cloakProfile,cloakChangedAt,cloakFromAmount,cloakRupture,signature:{material:"yautja",heat:shimmer?.8:undefined,alive:!hunterDown,deadFor:hunterDeadFor,mud:fieldcraft.mud.coating},
        hunterFrame:localHunterFrame()});
      const groundMask=islesGroundBiomaskV1(biomask);
      if(groundMask)list.push({id:"local-biomask",kind:"biomask",...groundMask,facing:0,biomaskWorldV5:biomask.world,biomaskSessionV5:islesBiomaskContactSessionV5(biomask),
        biomaskMotionV6:biomask.item?.mask.groundMotionV6,
        hunterKit:{appearance:hunter.appearance,loadout:hunter.loadout},signature:{material:"metal",heat:.08,electrical:0,predtech:0},
        hunterFrame:{seconds,paused:pausedNow,pose:"idle",facing:1,maskWorn:false,biomaskObjectOnlyV1:true,
          biomaskV1:islesBiomaskCanvasStateV1(biomask,groundMask,yaw,true)}});
      for(const member of support.companions)list.push({id:"support:"+member.id,kind:"yautja",x:member.x,y:member.y,z:member.z,facing:member.facing,downed:member.status==="downed",alive:true,
        hunterKit:{appearance:member.appearance,loadout:member.loadout},hunterFrame:{seconds,pose:(supportSpeeds.get(member.id)??0)>.3?"run":"idle",speed:(supportSpeeds.get(member.id)??0)*40,
          facing:Math.sin(member.facing-yaw)>=0?1:-1,maskWorn:!!member.appearance.biomaskId,bladeExtension:member.attackCooldown>.5?1:0}});
      if(compagnons.chien){const chien=compagnons.chien;list.push({id:"compagnon:"+chien.id,kind:"animal",x:chien.x,y:chien.y,z:chien.z,facing:chien.facing,downed:false,
        houndKit:{catalogueId:hunter.support.hound?.catalogueId??null},signature:{material:"fauna",alive:true}});}
      if(compagnons.clan){const membre=compagnons.clan,memberId=membre.memberId as ExpeditionMemberId;list.push({id:"compagnon:"+membre.id,kind:"yautja",x:membre.x,y:membre.y,z:membre.z,facing:membre.facing,
        downed:false,alive:true,cloaked:membre.camoufle,hunterKit:{appearance:expeditionMemberAppearance(memberId),loadout:expeditionMemberLoadout(memberId)},
        hunterFrame:{seconds,pose:membre.vitesse>.3?"run":"idle",speed:membre.vitesse*40,facing:Math.sin(membre.facing-yaw)>=0?1:-1,maskWorn:true,bladeExtension:0}});}
      if(support.hound){const hound=support.hound;list.push({id:"support-hound:"+hound.id,kind:"animal",x:hound.x,y:hound.y,z:hound.z,facing:hound.facing,downed:hound.field.dead,
        houndKit:{catalogueId:hound.catalogueId,appearance:hound.appearance},signature:{material:"fauna",alive:!hound.field.dead}});}
      if(aimTarget)list.push({id:"aim-target",kind:"marker",x:aimTarget.x,y:aimTarget.y+2,z:aimTarget.z,facing:0,color:plasmaLock?.progress===1?"#a3f07b":"#ff7458"});
      const field=islesFieldcraftViewV268(fieldcraft,fieldInput());
      // The ways in of the networks V2 (lot M): discreet marks, only in a sight of the Bio-mask (LD10), only on the surface.
      if(maskWorn&&vision!=="normal"&&!inside)for(const access of islesSouterrainMarkersV2(souterrainPlay,souterrainAccesses,actor.x,actor.z,true))
        list.push({id:"souterrain:"+access.id,kind:"marker",x:access.x,y:groundHeight(access.x,access.z),z:access.z,facing:0,color:souterrainPlay.markerColor});
      if(maskWorn&&field.wristcomp.pin){const pin=field.wristcomp.pin;list.push({id:"wristcomp-pin",kind:"marker",x:pin.x,y:groundHeight(pin.x,pin.z),z:pin.z,facing:0,color:"#75f5c2"});}
      for(const stash of field.stashes)list.push({id:"field-stash:"+stash.specimenId,kind:"piece",...stash,facing:0,signature:{material:"corpse",heat:.1}});
      if(maskWorn&&vision!=="normal")for(const track of field.tracks)if(Math.hypot(track.x-actor.x,track.z-actor.z)<18&&track.intensity>.01)list.push({...track,id:"field-track:"+track.id,kind:"projectile",y:track.y+.06,facing:0,size:[.07,.03,.07],color:"#c8d8a4",signature:{material:"terrain",heat:.2}});
      // Lot R (LD10): the cue of a mission to find on this island, only through the Bio-mask, near enough, while no mission is under way.
      if(archipelago&&living&&worldProfile&&!inside&&maskWorn&&vision!=="normal"&&!living.mission.id)for(const cue of missionCuesNear())
        list.push({id:"mission-cue:"+cue.mission.id,kind:"marker",x:cue.x,y:groundHeight(cue.x,cue.z)+1.2,z:cue.z,facing:0,color:missionRules.discovery?.color??"#e9d27a"});
      // LD3: the old notches of other hunters near a stand or a perch, only through the Bio-mask and from close.
      if(archipelago&&!inside&&maskWorn&&vision!=="normal")for(const mark of islesEntaillesVisiblesV1(entaillesRules,entaillesAutour(),{maskWorn,vision,x:actor.x,z:actor.z,}))
        for(const [index,trait] of mark.traits.entries())list.push({id:mark.id+":"+index,kind:"projectile",x:mark.x+Math.sin(mark.yaw)*trait.offset,y:groundHeight(mark.x,mark.z)+mark.hauteur,
          z:mark.z+Math.cos(mark.yaw)*trait.offset,facing:mark.yaw,size:[.02,trait.longueur,.03],color:islesEntailleCouleurV1(entaillesRules,mark),signature:{material:"terrain",heat:.12}});
      for(const projectile of equipment.projectiles){
        // The FPS wrist draws this live contact as links, not a second orb.
        if(!reducedMotion&&fpsControl.mode!=="isometric"&&!projectile.dropped&&projectile.weaponModelId==="oni-chain-whip-phg"&&
          fpsHeldSlot==="weapon"&&hunter.loadout.weaponIds[equipment.selected]==="whip"&&
          selectedProducedArsenal(hunter.appearance,"whip")?.id===projectile.weaponModelId)continue;
        list.push({id:"arsenal:"+projectile.id,kind:"projectile",x:projectile.x,y:projectile.y,z:projectile.z,
          facing:Math.atan2(projectile.vx,projectile.vz),color:WEAPON_BY_ID[projectile.weapon].color,size:[projectile.dropped?.16:.11,.1,.1],
          signature:huntProjectileVisionV276({weaponId:projectile.weapon,weaponModelId:projectile.weaponModelId,spentPickup:projectile.dropped})});
      }
      for(const gadget of equipment.gadgets)list.push({id:"gadget:"+gadget.id,kind:"piece",x:gadget.x,y:gadget.y,z:gadget.z,facing:0,signature:{material:"technology",predtech:1}});
      if(leap.phase==="aim"&&leapPreview.landing)list.push({id:"leap-landing",kind:"marker",...leapPreview.landing,facing:0,color:leapPreview.valid?"#a3f07b":"#ed6e5f"});
      for(const [index,point] of (leap.phase==="aim"?leapPreview.points:[]).entries())list.push({id:"arc:"+index,kind:"projectile",...point,facing:0,color:leapPreview.valid?"#a3f07b":"#ed6e5f",size:[.06,.06,.06],signature:{material:"technology",predtech:1}});
      const observed=islesObservedTargetsV284(equipment),observedIds=new Set(observed.map(mark=>mark.targetId));
      if(maskWorn&&!(match&&match.yautja.jammedFor>0))for(const mark of observed)list.push({id:"observed:"+mark.modelId+":"+mark.targetId,kind:"marker",x:mark.x,y:mark.y+2,z:mark.z,facing:0,color:"#d6f18c"});
      // Generic scan/support marks retain their existing contract, but never override a frozen model observation.
      for(const t of arsenalTargets())if(maskWorn&&!(match&&match.yautja.jammedFor>0)&&equipment.marks[t.id]&&!observedIds.has(t.id))list.push({id:"scan:"+t.id,kind:"marker",x:t.x,y:t.y+2,z:t.z,facing:0,color:suite?islesSuiteMarkerColorV1(t.id.startsWith("person:")?(living?.people.people.find(p=>"person:"+p.id===t.id)?.armed&&!suiteShielded.has(t.id.slice(7))?"arme":"non-combattant"):"proie",suite.settings.accessibility.colorMode):"#d6f18c"});
      for(const sample of sampleIslesWeaponFeedbackV284(weaponFeedback,seconds,reducedMotion))list.push({id:sample.id,kind:"equipment-effect",x:sample.x,y:sample.y,z:sample.z,facing:sample.facing,weaponEffectV284:sample.effect});
      if(!hunterDown&&(equipment.weaponMechanics?.shieldRemainingSeconds??0)>0)list.push({id:"active-wrist-shield",kind:"equipment-effect",x:actor.x,y:actor.y,z:actor.z,facing:actor.facing,
        weaponEffectV284:{kind:"shield",radius:1,progress:1,opacity:.2,modelId:equipment.weaponMechanics?.shieldModelId??undefined}});
      const drone=islesReconStateV284(equipment);
      if(drone&&!["docked","spent"].includes(drone.phase))list.push({id:"recon:"+drone.modelId,kind:"equipment-effect",x:drone.x,y:drone.y,z:drone.z,facing:actor.facing,
        weaponEffectV284:{kind:"drone",radius:1,progress:1,opacity:drone.cloaked&&vision==="normal"?.18:1,modelId:drone.modelId}});
      // A boss of the Hale arc: Kost, or Hale in his armour. The view from above draws a person of a strong colour; the subjective
      // view wears the costume of the live phase (bossAppearance), read from the fight and never written back.
      if (living?.boss && living.boss.status !== "resolved") {
        const b = living.boss;
        const enforcer = b.boss === ISLES_HUNTER_ENFORCER_BOSS_V1, rivalBoss = badBloodRivalBossIds.has(b.boss);
        list.push({id: "boss:" + b.boss, kind: enforcer || rivalBoss ? "yautja" : "human", x: b.x, y: b.y, z: b.z, facing: Math.atan2(actor.x - b.x, actor.z - b.z),
          color: rivalBoss ? badBloodRivalRules.rival.color : enforcer ? enforcerSpec.color ?? "#2e3238" : b.boss === "hale" ? "#c9b27a" : "#7a2630", scale: rivalBoss ? badBloodRivalRules.rival.scale : enforcer ? enforcerSpec.scale ?? 1.1 : b.boss === "hale" && b.phase < 2 ? 1.25 : 1, downed: b.status !== "fighting" || (b.boss === grayCampaign.mara.boss.id && !!grayMara && grayMara.status !== "fighting"),
          alive:b.health>0, moving: b.status === "fighting" && !(b.boss === grayCampaign.mara.boss.id && grayMara?.status !== "fighting"),
          bossAppearance: bossObserver.frame(bossRules, b), pose: islesBossFightPoseV1(b), telegraph: islesBossTelegraphV2(b.windup, b.windup ? b.cooldowns[b.windup] : undefined, ISLES_BOSS_TACTICS_V1[b.boss]?.telegraphSeconds ?? 0)});
      }
      if (worldProfile) for (const f of visibleFragments(90)) {
        list.push({id: "altar-" + f.id, kind: "piece", x: f.x, z: f.z,
          y: heightAtV1(map, ...tileAtV1(map, f.x, f.z)), facing: 0});
      }
      if (living) for (const spoil of bossSpoilsNear()) {
        if (!living.trophies.taken.includes(spoil.id)) list.push({id: "spoils:" + spoil.kind, kind: "piece", x: spoil.x, y: spoil.y, z: spoil.z,
          facing: 0, color: "#cca66d"});
      }
      // The props of the sabotages of the cordon (buoys, relay boxes, the dam), near the hunter on the surface.
      // The flood water of the season and the barriers of the roads it cuts (ISLES-FINITIONS-MONDE).
      if (!inside) for (const piece of islesSuite2FloodDecorV1(ISLES_SUITE2_RULES_V1, suite2Flood.zones, suite2Flood.barriers, actor, (x, z) => heightAtV1(map, ...tileAtV1(map, x, z)))) list.push({...piece, kind: "decor"});
      if (worldProfile && !inside) for (const prop of islesCordonSabotagePropsV1(cordonRules, worldProfile.cordon?.sabotages ?? [])) {
        if (Math.hypot(prop.x - actor.x, prop.z - actor.z) > 600) continue;
        list.push({id: prop.id, kind: "decor", x: prop.x, y: heightAtV1(map, ...tileAtV1(map, prop.x, prop.z)) + prop.lift, z: prop.z, facing: prop.facing, size: prop.size, color: prop.color});
      }
      // The vehicles parked at a source of heat (Hale's helicopter on the glacier of Frost Isle), on the surface near the hunter.
      if (!inside) for (const source of heatSources) {
        if (!source.model || Math.hypot(source.x - actor.x, source.z - actor.z) > 600) continue;
        list.push({id: "heat-source:" + source.label, kind: "vehicle", model: source.model, x: source.x,
          y: heightAtV1(map, ...tileAtV1(map, source.x, source.z)), z: source.z, facing: source.facing, size: [13, 4, 3.5], color: "#5d6a45"});
      }
      // The helicopters of the waves of the siege, hovering over their drop point.
      // The army and ARGOS fly the military variants of the helicopter (islesAmbientV1); the traffic keeps the civilian one.
      for (const chopper of siegeChoppers) list.push({id: "chopper:" + chopper.id, kind: "vehicle", model: islesHelicopterModelV1(heliRules, {wave: {services: chopper.services}}), x: chopper.x,
        y: heightAtV1(map, ...tileAtV1(map, chopper.x, chopper.z)) + siegeRules.waves.altitude, z: chopper.z, facing: 0, size: [14, 4, 4], color: "#4a5444"});
      // Same native compositor and observer vision for both transports; absent
      // cosmetic packets retain the older peer's established simple-volume body.
      const {peerNow,audioPeers}=refreshRemoteAudio(),peerIds:string[]=[];
      for(const peer of audioPeers){peerIds.push(peer.id);
        // A human player of the asymmetric match: the ARGOS « unité tactique », animated as the people of the world.
        const asymHuman=asymMatch?.players.find(p=>p.id===peer.id&&p.side==="human");
        if(asymHuman){if(asymHuman.status==="escaped"||asymHuman.status==="left")continue;
          const was=asymSeenAt.get(peer.id),moving=!!was&&Math.hypot(peer.state.x-was.x,peer.state.z-was.z)>.02;asymSeenAt.set(peer.id,{x:peer.state.x,z:peer.state.z});
          const look=livingLooks.person("argos",peer.id,asymHuman.armed);
          list.push({id:"asym:"+peer.id,kind:"npc",model:"unite-tactique",x:peer.state.x,y:standY(peer.state.x,peer.state.z),z:peer.state.z,facing:peer.state.facing,person:look,scale:look.scale,color:look.coat,
            downed:asymHuman.status!=="active",alive:asymHuman.status!=="down",surrendered:asymHuman.surrendered,moving,running:moving});continue;}
        list.push(...remoteHunters.entities({id:peer.id,state:peer.state,presentation:peer.presentation,
        nowMs:peerNow,seconds,yaw,world:biomask.world,paused:pausedNow,vocalReceipt:remoteAudio.receipt(peer.id),vocalManaged:(peer.vocal?.seq??0)>0}));}
      remoteHunters.retain(peerIds);
      if (match) {
        const look = reverseDef.view;
        for (const h of match.humans) {
          if (h.status === "escaped" || h.status === "trophy" || h.fieldErasedV268) continue;
          // Tall grass hides a human from the hunter too; the thermal view of the biomask finds him (rules.cover).
          if (!thermal && reverseHumanConcealedV1(match, map, rules, h)) continue;
          list.push({id: h.id, kind: "human", x: h.x, y: standY(h.x, h.z), z: h.z, facing: h.facing, color: rules.roles[h.role].color,
            downed: h.status === "downed" || h.status === "dead", alive:h.status!=="dead", surrendered: !h.armed});
        }
        for (const p of match.pieces) if (!p.carrier && (p.found || thermal)) list.push({id: "piece-" + p.id, kind: "piece", x: p.x, y: standY(p.x, p.z), z: p.z, facing: 0});
        const ext = match.extraction;
        if (ext.phase === "landed") list.push({id: "plane", kind: look.extraction.kind, model: look.extraction.model, size: look.extraction.size, color: look.extraction.color,
          scale: look.extraction.scale, x: ext.x, y: standY(ext.x, ext.z) + (look.extraction.y ?? 0), z: ext.z, facing: look.extraction.facing ?? 0});
        if (ext.phase === "calling" || ext.phase === "inbound") list.push({id: "beacon", kind: "beacon", x: match.mast.x, y: standY(match.mast.x, match.mast.z), z: match.mast.z, facing: 0});
        for (const beast of match.wildlife) if (beast.health > 0) list.push({id: beast.id, kind: look.beast.kind, model: look.beast.model, x: beast.x, y: standY(beast.x, beast.z), z: beast.z,
          facing: beast.facing, color: look.beast.color, scale: look.beast.scale, moving: true});
        // Herds of the island (rules.herds): a few animals around the centre of each.
        for (const herd of match.herds) for (let i = 0; i < (rules.herds?.size ?? 0); i++) {
          const angle = i * 2.4, x = herd.x + Math.cos(angle) * (1.5 + i * 0.45), z = herd.z + Math.sin(angle) * (1.5 + i * 0.45);
          list.push({id: herd.id + "-" + i, kind: "animal", model: look.herd?.model, x, y: standY(x, z), z, facing: herd.facing + i, color: look.herd?.color,
            moving: herd.fleeing > 0, running: herd.fleeing > 0});
        }
        // People of a city map (rules.city): civilians, gangs, and the reinforcements of the alert.
        if (match.city) for (const person of islesPeopleViewV1(match.city.people, {poses: true})) {
          const worn = livingLooks.person(person.type, person.id, person.armed);
          list.push({id: "city:" + person.id, kind: "npc", model: person.model ?? undefined, x: person.x, y: person.y, z: person.z, facing: person.yaw,
            person: worn, scale: worn.scale, color: worn.coat, downed: person.dead, surrendered: !person.armed, moving: person.state === "walk" || person.state === "flee" || person.state === "search",
            running: person.state === "flee" || person.state === "combat", pose: person.pose});
        }
      }
      // The animals, vehicles and things of the side missions (islesBibleAnnexActorsV1).
      for (const item of annexActors) {
        if (Math.hypot(item.x - actor.x, item.z - actor.z) > 220) continue;
        const type = annexActorRules.types[item.type];
        if (!type) continue;
        const y = heightAtV1(map, ...tileAtV1(map, item.x, item.z)) + (type.depth ?? 0);
        if (type.kind === "animal") list.push({id: "annex:" + item.id, kind: "animal", model: type.model, tint: type.tint, x: item.x, y, z: item.z, facing: item.facing,
          moving: !item.destroyed && type.motion !== "static", running: !item.destroyed && type.motion === "graze" && Math.hypot(item.x - actor.x, item.z - actor.z) < (type.fleeMeters ?? 0), downed: item.destroyed, alive: !item.destroyed});
        else if (type.kind === "vehicle") list.push({id: "annex:" + item.id, kind: "vehicle", model: type.model, x: item.x, y, z: item.z, facing: item.facing, color: item.destroyed ? "#2a2a2a" : undefined});
        else if (!(item.destroyed && item.type === "pellicule")) list.push({id: "annex:" + item.id, kind: "decor", x: item.x, y, z: item.z, facing: item.facing,
          size: type.size ?? [1, 1, 1], color: item.destroyed ? "#2a2a2a" : item.used ? type.usedColor ?? type.color ?? "#777" : type.color ?? "#777"});
      }
      // The beasts of the quarantine out of their dens: an altered brown bear, in the coat of the species (islesLivingWorldV1 tints).
      for (const beast of grayBeasts) if (beast.mode !== "den" && Math.hypot(beast.x - actor.x, beast.z - actor.z) < 160) list.push({id: "graybeast:" + beast.id, kind: "animal",
        model: (livingJson.speciesModels.models as Record<string, string>)[grayBeastRules.species], tint: (livingJson.speciesModels as {tints?: Record<string, string>}).tints?.[grayBeastRules.species],
        x: beast.x, y: heightAtV1(map, ...tileAtV1(map, beast.x, beast.z)), z: beast.z, facing: Math.atan2(beast.dx, beast.dz), moving: !["dead", "rest", "maul"].includes(beast.mode),
        running: beast.mode === "charge", alive: beast.mode !== "dead", scale: 1.15});
      // The decor of the trial sets (islesBibleSuiteSetsV1), near the hunter only.
      if (suiteSetPieces.length && !inside) islesSuiteSetNearV1(suiteSetPieces, actor, (suiteSetsJson as unknown as IslesSuiteSetsRulesV1).drawMeters, list,
        piece => ({id: piece.id, kind: "decor" as const, x: piece.x, y: piece.y, z: piece.z, facing: piece.facing, pitch: piece.pitch, size: piece.size, color: piece.color}));
      // The cable of Mount Hollow (islesStoryCableSpansV2): straight spans near the hunter, and the hanger from the cabin roof to the cable.
      if (cableLine) {
        // The crossbeams of the pylons of K1, built once with the route.
        if (cableRoute && !inside) islesSuiteSetNearV1(cableRoute.pieces, actor, 260, list, piece => ({id: piece.id, kind: "decor" as const, x: piece.x, y: piece.y, z: piece.z, facing: piece.facing, pitch: piece.pitch, size: piece.size, color: piece.color}));
        for (const span of islesStoryCableSpansV2(cableRules, cableLine, actor, 260)) list.push({id: span.id, kind: "decor", x: span.x, y: span.y - 0.07, z: span.z, facing: span.facing, pitch: span.pitch, size: [span.length + 0.2, 0.14, 0.14], color: "#1d1f22"});
        const hung = islesStoryCabinPoseV2(cableRules, cable, cableLine);
        if (Math.hypot(hung.x - actor.x, hung.z - actor.z) < 260) list.push({id: cableRules.line + "#hanger", kind: "decor", x: hung.x, y: hung.y + cableRules.cabin.height, z: hung.z, facing: 0, size: [0.12, 0.12, 1.2], color: "#2b2d31"});
      }
      // Road traffic thinned by the hour (islesTrafficShowsV1): rush hours full, the small hours nearly empty.
      if (living) for (const v of living.vehicles) if (islesTrafficShowsV1(v, worldHour() % 24, trafficRules, living.riding)) {
        const moving = !v.stopped && v.speed > 0, color = VEHICLE_COLORS[v.cls] ?? "#8d949c", cars = trainCars[v.kind] ? islesTrainCarsV1(living.network, v, trainCars[v.kind]!) : [];
        cars.forEach((car, index) => list.push({id: v.id + ":" + index, kind: "vehicle", model: car.model, x: car.x, y: car.y, z: car.z, facing: car.yaw, moving, size: [car.length, v.width, v.height], color: car.color ?? color}));
        if (!cars.length) list.push({id: v.id, kind: "vehicle",
          model: v.kind === "helicoptere" ? islesHelicopterModelV1(heliRules, {line: v.lineId}) : models[v.kind] ? v.kind : livingJson.transports[v.kind as keyof typeof livingJson.transports]?.model, x: v.x, y: v.y, z: v.z,
          facing: v.yaw, moving, size: [v.length, v.width, v.height], color});
      }
      // The cars of the streets around the hunter (islesVieTrafficV1), their light heads, and the boats at sea.
      if (living) {
        for (const v of islesVieRoadViewV1(living.road, vieRoadRules, actor, (x, z) => standY(x, z))) {
          let hash = 0; for (let i = 0; i < v.id.length; i++) hash = (hash * 31 + v.id.charCodeAt(i)) | 0;
          list.push({id: "road:" + v.id, kind: "vehicle", model: models[v.kind] ? v.kind : undefined, x: v.x, y: v.y, z: v.z, facing: v.yaw, moving: v.speed > 0.2,
            size: [v.length, v.width, v.height], color: v.siren ? "#e8e8f0" : VIE_CAR_COLORS[Math.abs(hash) % VIE_CAR_COLORS.length]});
        }
        for (const head of islesVieRoadSignalsV1(living.road, vieRoadRules, actor)) list.push({id: "feu:" + head.node + ":" + head.edge, kind: "decor", model: "feu", x: head.x, y: standY(head.x, head.z), z: head.z,
          facing: head.yaw, size: [0.35, 0.35, 3], color: VIE_LIGHT_COLORS[head.light] ?? "#555555"});
        // Road signs (islesVieTrafficV1): each on its mast, face to the driver.
        for (const sign of islesVieRoadSignsV1(living.road, vieRoadRules, actor)) {
          const y = standY(sign.x, sign.z);
          const model = "panneau-" + (sign.kind === "limite" ? "limite-" + sign.speedKmh : sign.kind);
          list.push({id: "panneau:" + sign.id, kind: "decor", model: models[model] ? model : undefined, x: sign.x, y, z: sign.z, facing: sign.yaw, size: [0.1, 0.1, 2.2], color: "#6b6f74"});
        }
        for (const part of wreckParts) if (Math.abs(part.x - actor.x) < 200 && Math.abs(part.z - actor.z) < 200)
          list.push({id: part.id, kind: "decor", x: part.x, y: part.y, z: part.z, facing: part.yaw, size: part.size, color: part.color});
        for (const part of facades) if (Math.abs(part.x - actor.x) < 160 && Math.abs(part.z - actor.z) < 160)
          list.push({id: part.id, kind: "decor", x: part.x, y: (part.roof ?? standY(part.x, part.z)) + part.up, z: part.z, facing: part.yaw, size: part.size, color: part.color});
        if (living.sea) for (const boat of islesVieBoatsV1(living.sea, {weatherAt: () => living.weather?.type ?? "clair"}, worldHour(), actor, 420)) list.push({id: "mer:" + boat.id, kind: "vehicle",
          model: models[boat.kind] ? boat.kind : undefined, x: boat.x, y: 0, z: boat.z, facing: boat.yaw, moving: !boat.stopped, size: [boat.length, boat.width, boat.height], color: boat.family === "garde-cotes" ? "#d8dde4" : "#7b5a3c"});
      }
      if (living) for (const person of islesPeopleViewV1(living.people, {poses: true})) {
        if (Math.hypot(person.x - actor.x, person.z - actor.z) > 140) continue;
        // A bounty wears the clothes of the type it is made from (a hunter of big game, a smuggler, a Bad Blood).
        const anonymous = livingLooks.person(islesHuntKillTargetV1(huntAllRules, person.type), person.id, person.armed);
        // A resident wears its own clothes for the moment of its day (islesVieResidentsV1).
        const outfit = islesVieOutfitV1(living.residents, vieResidents, person.id, {hour: worldHour() % 24, day: worldHour() / 24}, {rain: living.weather?.type === "pluie"});
        const worn = outfit ? {...anonymous, coat: outfit.coat, legs: outfit.legs ?? anonymous.legs, ...(outfit.hat ? {hat: outfit.hat} : {})} : anonymous;
        list.push({id: person.id, kind: "npc", model: person.model ?? undefined, x: person.x, y: person.y, z: person.z, facing: person.yaw,
          person: worn, scale: worn.scale, color: worn.coat, downed: person.dead, surrendered: !person.armed, moving: person.state === "walk" || person.state === "flee" || person.state === "search",
          running: person.state === "flee" || person.state === "combat", pose: person.pose});
      }
      const groupSizes = living ? faunaGroupSizes(living.fauna) : new Map<string, number>();
      // The animals by id, read once per frame (a search of the whole list for every animal drawn, otherwise).
      const rawAnimals = new Map<string, NonNullable<typeof living>["fauna"]["animals"][number]>();
      for (const item of living?.fauna.animals ?? []) if (!rawAnimals.has(item.id)) rawAnimals.set(item.id, item);
      if (living) for (const animal of islesFaunaViewV1(living.fauna, {poses: true})) {
        if (Math.hypot(animal.x - actor.x, animal.z - actor.z) > 140) continue;
        const models = livingJson.speciesModels, coat = livingLooks.animal(animal.species, animal.id);
        // A young of the year is drawn smaller; a species of the ecosystem has its own boxes.
        const raw = rawAnimals.get(animal.id), member = raw ? islesVieMemberV1(vieRules, raw, groupSizes.get(raw.group) ?? 1, worldHour() / 24) : null;
        const parts = islesVieFormPartsV1(vieRules, animal.species), shape = parts && coat.shape ? {...coat.shape, parts} : coat.shape;
        // A season legendary is larger, wears its own coat and its scars (ISLES-FINITIONS-MONDE); a legendary of ISLES-LOT-T is
        // larger than its species and wears its own tint.
        const seasonLook = islesSuite2LegendLookV1(ISLES_SUITE2_RULES_V1, animal.id);
        const legendLook = seasonLook ?? islesLegendaryLookV1(raw?.legendary);
        // A species with its own sculpted body stands at true size in its own coat: no borrowed model, no borrowed tint.
        const body = animalHasBodyV1(animal.species) ? animal.species : undefined;
        list.push({id: animal.id, kind: "animal", body, airborne: animal.airborne, model: shape || body ? undefined : models.models[animal.species as keyof typeof models.models], x: animal.x, y: animal.y, z: animal.z, facing: animal.yaw,
          tint: legendLook?.tint ?? (body ? undefined : coat.tint), shape, scale: (body ? coat.vary : coat.scale) * (member?.scale ?? 1) * (legendLook?.scale ?? 1), ...(seasonLook?.scars ? {scars: seasonLook.scars} : {}), downed: animal.dead, moving: animal.state !== "rest" && animal.state !== "idle" && !animal.dead,
          running: animal.state === "flee" || animal.state === "hunt" || animal.state === "charge", pose: animal.pose});
      }
      if (free) {
        list.push(...fixed);
        const near = (p: {x: number; z: number}) => Math.hypot(p.x - actor.x, p.z - actor.z) < 120;
        // LD10: a cue of the hunt shows through the Bio-mask, near enough (islesLieuxReperesV1.json `reperes`); no permanent marker.
        const repere = (kind: string, p: {x: number; z: number}) => islesRepereVisibleV1(reperesJson as unknown as IslesReperesV1, kind,
          {maskWorn, vision, distance: Math.hypot(p.x - actor.x, p.z - actor.z)});
        for (const npc of free.npcs) {
          if (!near(npc)) continue;
          if (npc.role === "helicopter") { list.push({id: npc.id, kind: "beacon", x: npc.x, y: 0, z: npc.z, facing: 0}); continue; }
          if (npc.state === "dead" && npc.trophyTaken && npc.role === "animal") continue;
          const human = freeRules.humans[npc.type], animal = freeRules.animals[npc.type];
          list.push({id: npc.id, kind: npc.role === "human" ? "npc" : "animal", model: human?.model ?? animal?.model, x: npc.x, y: 0, z: npc.z, facing: npc.facing,
            color: npc.unique === "bounty" ? freeRules.bounty.color : npc.unique === "chief" ? freeRules.mission.chief.color : human?.color,
            downed: npc.state === "dead", moving: npc.moving, running: npc.running, scale: npc.scale});
        }
        freeRules.fragments.forEach((fragment, i) => {
          const p = markerPoint("fragments", i);
          if (!free.profile.fragments.includes(fragment.id) && repere("fragment", p)) list.push({id: "fragment-" + i, kind: "marker", x: p.x, y: 0, z: p.z, facing: 0, color: "#ffb547"});
        });
        const m = free.mission;
        if (m.stage === "traces") m.traces.forEach((done, i) => { const p = markerPoint("traces", i); if (!done && repere("trace", p)) { list.push({id: "trace-" + i, kind: "marker", x: p.x, y: 0, z: p.z, facing: 0, color: "#7fe3ff"}); } });
        if (m.stage === "radio") { const p = markerPoint("radio", 0); if (repere("radio", p)) list.push({id: "radio", kind: "marker", x: p.x, y: 0, z: p.z, facing: 0, color: "#ff5a3c"}); }
        if (m.stage !== "none") m.carcasses.forEach((done, i) => {
          if (!done) { const p = markerPoint("carcassCircle", i); list.push({id: "carcass-" + i, kind: "animal", model: "sanglier", x: p.x, y: 0, z: p.z, facing: i, downed: true}); }
        });
        if (free.trial) {
          const p = markerPoint("trialRings", Math.min(free.trial.index, map.markers.trialRings.length - 1));
          list.push({id: "ring", kind: "marker", x: p.x, y: 7.2, z: p.z, facing: 0, color: "#7dff8a"});
        } else if (near(markerPoint("site:epreuve", 0))) {
          const p = markerPoint("site:epreuve", 0); if (repere("epreuve-depart", p)) list.push({id: "trial-start", kind: "marker", x: p.x, y: 0, z: p.z, facing: 0, color: "#7dff8a"});
        }
        const lair = markerPoint("repaireEntry", 0);
        if (repere("repaire", lair)) list.push({id: "lair", kind: "marker", x: lair.x, y: 0, z: lair.z, facing: 0, color: "#b48cff"});
        free.drops.forEach((drop, i) => { if (repere("largage", drop)) list.push({id: "drop-" + i, kind: "marker", x: drop.x, y: 0, z: drop.z, facing: 0, color: "#ff5a3c"}); });
      }
      for(const body of field.bodies){const entityId=body.id.startsWith("person:")?(match?.city?"city:"+body.id.slice(7):body.id.slice(7)):body.id.startsWith("animal:")?body.id.slice(7):body.id;
        const index=list.findIndex(e=>e.id===entityId);if(index>=0){if(body.erased)list.splice(index,1);else{Object.assign(list[index],{x:body.x,y:body.y,z:body.z});if(body.hung)list[index].downed=false;}}}
      for(const entity of list){const key=match?.city&&entity.id.startsWith("city:")?"person:"+entity.id.slice(5):living?entity.kind==="npc"?"person:"+entity.id:entity.kind==="animal"?"animal:"+entity.id:entity.id.startsWith("boss:")?"boss":entity.id:entity.id;entity.y+=reactionHeights.get(key)??0;}
      for(const entity of list)if(entity.downed&&entity.alive!==true){if(!corpseTimes.has(entity.id))corpseTimes.set(entity.id,seconds);entity.deadFor=seconds-corpseTimes.get(entity.id)!;}
      const statusViews=weaponStatuses.targets.size?islesWeaponStatusViewsV284(weaponStatuses,statusTargets()):[];
      for(const status of statusViews){
        const id=status.targetId==="boss"?"boss:"+living?.boss?.boss:status.targetId.startsWith("person:")?
          (match?.city?"city:":"")+status.targetId.slice(7):status.targetId.startsWith("animal:")?status.targetId.slice(7):status.targetId;
        const target=list.find(entity=>entity.id===id);
        // An obscured/culled actor gets no free-floating effect that exposes its current position.
        if(!target||target.downed||target.alive===false)continue;
        if(status.burn)list.push({id:"burn:"+id,kind:"equipment-effect",x:target.x,y:target.y,z:target.z,facing:target.facing,
          weaponEffectV284:{kind:"burn",radius:1,progress:1,opacity:1,burn:status.burn}});
        if(status.bleed)list.push({id:"bleed:"+id,kind:"equipment-effect",x:target.x,y:target.y,z:target.z,facing:target.facing,
          weaponEffectV284:{kind:"bleed",radius:1,progress:1,opacity:1,bleed:status.bleed}});
      }
      // The Bible suite: rival hunters, Thar-Kesh, trial rings, infra by quality, Grayhaven decor; then its props and siege vehicles.
      if(suite&&suiteOut){
        const access=suite.settings.accessibility;
        islesBibleSuiteEntitiesV1(suiteUi,suiteOut,list,{hunter:actor,heightAt:(x,z)=>heightAtV1(map,...tileAtV1(map,x,z)),
          lampOk:(x,z)=>{const [tx,tz]=tileAtV1(map,x,z),k=kindAtV1(map,tx,tz);return isWalkableV1(map,tx,tz)&&k!=="water"&&k!=="building";},quality:suiteQuality,square:suiteSquare,altar:huntAltar,inside:!!inside,colorMode:access.colorMode});
        // Reinforced outlines (Bible §6): a ring under the hunter, the armed people and the non-combatants near him, in their marker colours.
        if(access.strongOutlines&&living){
          islesSuiteOutlineV1(suiteUi,list,"me",actor.x,actor.y+.05,actor.z,islesSuiteMarkerColorV1("allie",access.colorMode));
          const reach=ISLES_BIBLE_SUITE_UI_V1.outlineMeters;
          for(const person of living.people.people)if(!person.dead&&Math.abs(person.x-actor.x)<reach&&Math.abs(person.z-actor.z)<reach)
            islesSuiteOutlineV1(suiteUi,list,person.id,person.x,person.y+.05,person.z,islesSuiteMarkerColorV1(person.armed&&!suiteShielded.has(person.id)?"arme":"non-combattant",access.colorMode));
        }
        if(!inside){for(const prop of suiteProps.values())if(Math.abs(prop.x-actor.x)<260&&Math.abs(prop.z-actor.z)<260)list.push({id:"suite:prop:"+prop.id,kind:prop.kind==="vehicle"?"vehicle":"decor",x:prop.x,
          y:heightAtV1(map,...tileAtV1(map,prop.x,prop.z)),z:prop.z,facing:0,size:prop.kind==="vehicle"?[5,2.2,2]:undefined});
          for(const vehicle of suiteSiegeVehicles())if(vehicle.health>0)list.push({id:"suite:veh:"+vehicle.id,kind:"vehicle",x:vehicle.x,y:heightAtV1(map,...tileAtV1(map,vehicle.x,vehicle.z)),z:vehicle.z,facing:0,
            size:vehicle.kind==="helicoptere"?[12,3,3.5]:[9,3,2.5],color:vehicle.kind==="helicoptere"?"#4a5240":"#8d949c"});}
      }
      // Infestation: its bodies (kit of meshes), the resin and the marks of the tracker.
      if (infestation) {
        const view = infestationViewNow(infestation);
        infestationResinView = view.resin;
        for (const body of view.bodies) list.push({id: body.id, kind: "infestation", x: body.x, y: groundHeight(body.x, body.z), z: body.z, facing: body.facing, scale: body.scale,
          infestation: {mesh: body.mesh, ...(body.dna ? {dna: body.dna} : {}), ...(body.host ? {host: body.host} : {}), ...(body.progress !== undefined ? {progress: body.progress} : {}),
            ...(body.structure ? {structure: body.structure} : {}), ...(body.cocoon ? {cocoon: true} : {})}});
        // The clan follows the seeder: a high mark of the mask above it while it rolls.
        const seederBody = view.bodies.find(body => body.mesh === "semeur");
        if (seederBody) list.push({id: "inf-mark-semeur", kind: "marker", x: seederBody.x, y: groundHeight(seederBody.x, seederBody.z) + 3.4, z: seederBody.z, facing: 0, color: "#e9b24a"});
        for (const marker of infestationMarkers) list.push({id: "inf-mark-" + marker.id, kind: "marker", x: marker.x, y: groundHeight(marker.x, marker.z), z: marker.z, facing: 0,
          color: marker.tone === "danger" || marker.tone === "urgent" ? "#ff5a3c" : marker.tone === "trail" ? "#b9d43a" : "#e9b24a",
          // The tracker's pulse shows an egg through the foliage, only while the tracker runs and within its range.
          ...(marker.tone === "egg" || marker.tone === "danger" ? {xray: true} : {})});
      } else infestationResinView = [];
      return list;
    };

    // ISLES-LOT-U: fixed HUD panels the world markers avoid (measured at most every panelRefreshMs) and measured label widths.
    let markerPanels: IslesHudRectV1[] = [], markerPanelsAt = -Infinity;
    const markerWidths = new Map<string, number>();
    const markerWidth = (text: string, tone: string) => markerWidths.get(tone + "|" + text) ?? (tone.startsWith("state-")
      ? text.length * ISLES_HUD_MARKERS_V1.stateCharWidth + ISLES_HUD_MARKERS_V1.statePadding : text.length * ISLES_HUD_MARKERS_V1.charWidth + ISLES_HUD_MARKERS_V1.padding);
    const labels = () => {
      const wanted: {id: string; text: string; x: number; y: number; tone: string; visible?: boolean; edge?: boolean; group?: string}[] = [];
      const groundMask=islesGroundBiomaskV1(biomask);
      if(groundMask&&Math.hypot(groundMask.x-actor.x,groundMask.z-actor.z)<18){
        const at=scene.project(groundMask.x,groundMask.y+.35,groundMask.z);
        if(at.visible)wanted.push({id:"local-biomask",text:biomask.item!.mask.condition>0?"Biomask · récupérer à proximité":"Biomask cassé · pièces récupérables",
          x:at.x,y:at.y,tone:"remote"});
      }
      if (match) for (const h of match.humans) {
        if (h.status === "escaped" || h.status === "trophy" || h.status === "dead") continue;
        if (!thermal && reverseHumanConcealedV1(match, map, rules, h)) continue;
        const at = scene.project(h.x, standY(h.x, h.z) + 2.3, h.z);
        if (at.visible) wanted.push({id: h.id, text: h.name + " · " + rules.roles[h.role].name + (h.armed ? "" : " · rendu") + (h.status === "downed" ? " · à terre" : ""),
          x: at.x, y: at.y, tone: h.armed ? "human" : "surrendered"});
      }
      if (free) {
        for (const npc of free.npcs) {
          if (!npc.name || npc.state === "dead") continue;
          const at = scene.project(npc.x, 2.6 * (npc.scale ?? 1), npc.z);
          if (at.visible) wanted.push({id: npc.id, text: npc.name, x: at.x, y: at.y, tone: "human"});
        }
        const sister = fixed.find(item => item.id === "soeur-de-pierre");
        if (sister && Math.hypot(sister.x - actor.x, sister.z - actor.z) < 40) {
          const at = scene.project(sister.x, 2.8, sister.z);
          if (at.visible) wanted.push({id: "soeur", text: "Sœur-de-Pierre", x: at.x, y: at.y, tone: "remote"});
        }
      }
      // A bounty of the free hunt of the archipelago is named above its head while it stands.
      if (living) for (const person of living.people.people) {
        if (person.dead || !person.type.startsWith("prime-")) continue;
        const at = scene.project(person.x, person.y + 2.6, person.z);
        if (at.visible) wanted.push({id: person.id, text: person.label, x: at.x, y: at.y, tone: "human"});
      }
      // The asymmetric match: a revealed yautja is marked for the humans, and the way out once it is open.
      if (asymMatch && asymHumanNow() && realtime) {
        for (const other of realtime.remotes(performance.now())) {
          const p = asymMatch.players.find(item => item.id === other.id);
          if (!p || p.side !== "yautja" || p.status !== "active" || p.revealedUntil <= asymMatch.time) continue;
          const at = scene.project(other.state.x, other.state.y + 3, other.state.z);
          if (at.visible) wanted.push({id: "asym:" + p.id, text: "Yautja repéré", x: at.x, y: at.y, tone: "human"});
        }
        if (asymExit && asymMatch.time >= roomModesRules.asymmetric.extractionOpensSeconds) {
          const at = scene.project(asymExit.x, standY(asymExit.x, asymExit.z) + 3, asymExit.z);
          if (at.visible) wanted.push({id: "asym:sortie", text: "Sortie", x: at.x, y: at.y, tone: "human"});
        }
      }
      // ISLES-HUD-AAA: behaviour the online biomask reads on nearby bodies (engaged, searching, wounded).
      for(const mark of islesEnemyStateMarksV1(subjects(),actor,{maskOnline:maskWorn,range:grille?.lecture()})){const at=scene.project(mark.x,(mark.y??standY(mark.x,mark.z))+2.9,mark.z);
        // ISLES-LOT-U: off screen, the state becomes a chevron on the frame; close states of one kind merge with a count.
        wanted.push({id:"state:"+mark.id,text:mark.text,x:at.x,y:at.y,tone:"state-"+mark.state,visible:at.visible,edge:true,group:"state-"+mark.state+"|"+mark.text});}
      // Names never cover each other nor slide under the top bar; ISLES-LOT-U: nor leave the safe frame, nor cover a fixed panel.
      const root = labelLayer.parentElement, layer = labelLayer.getBoundingClientRect(), nowMs = performance.now();
      if (root && nowMs - markerPanelsAt >= ISLES_HUD_MARKERS_V1.panelRefreshMs) {
        markerPanelsAt = nowMs;
        markerPanels = [...root.querySelectorAll(ISLES_HUD_MARKER_PANELS_V1)].map(node => node.getBoundingClientRect())
          .filter(r => r.width > 0 && r.height > 0).map(r => ({left: r.left - layer.left, top: r.top - layer.top, right: r.right - layer.left, bottom: r.bottom - layer.top}));
      }
      const bar = root?.querySelector("header")?.getBoundingClientRect();
      const layout = layoutIslesWorldMarkersV1(wanted.map(item => ({...item, visible: item.visible ?? true})), {...ISLES_HUD_MARKERS_V1,
        width: layer.width || window.innerWidth, height: layer.height || window.innerHeight, top: bar ? bar.bottom - layer.top : 0,
        panels: markerPanels, widthOf: markerWidth});
      const drawn = [...layout.labels, ...layout.edges];
      while (labelLayer.children.length < drawn.length) labelLayer.appendChild(document.createElement("span"));
      [...labelLayer.children].forEach((node, i) => {
        const span = node as HTMLSpanElement, label = drawn[i];
        if (!label) { span.hidden = true; return; }
        span.hidden = false; span.textContent = label.text; span.dataset.tone = label.tone;
        if (label.kind === "edge") {
          span.dataset.edge = "true"; span.style.setProperty("--edge-angle", label.angle.toFixed(0) + "deg");
          span.style.transform = `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(-50%, -50%)`;
          return;
        }
        delete span.dataset.edge;
        span.style.transform = `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(-50%, -100%)`;
        // The real width replaces the estimate from the next frame on (read once per text).
        const key = label.tone + "|" + label.text;
        if (!markerWidths.has(key) && span.offsetWidth > 0) { if (markerWidths.size > 400) markerWidths.clear(); markerWidths.set(key, span.offsetWidth); }
      });
    };

    let localTileX = NaN, localTileZ = NaN;
    const publish = (now: number) => {
      souterrainFadeStep();
      const activeWeapon=hunter.loadout.weaponIds[equipment.selected],activeModel=islesWeaponModelIdV283(equipment,activeWeapon);
      const activeHeat=islesWeaponHeatV283(equipment,activeWeapon);
      const meleeWeapon=islesMeleeWeaponForV283(equipment,activeWeapon);
      if (localMapRef.current) {
        const [tileX, tileZ] = tileAtV1(map, actor.x, actor.z);
        if (tileX !== localTileX || tileZ !== localTileZ) {
          drawLocalTerrain(localMapRef.current, map, tileX, tileZ);
          localTileX = tileX;
          localTileZ = tileZ;
        }
      }
      const reverse = match ? (() => {
        const a = match.yautja.actor;
        return {
          remaining: rules.durationSeconds - match.time, phase: reversePhaseLabelV1(match, rules), night: match.night, rain: match.rain, fog: match.fog,
          extractionText: (words => match.extraction.phase === "inbound" ? words.inbound + " " + clock(match.extraction.eta) : words[match.extraction.phase])(reverseLabelsV1(rules).hud),
          health: match.yautja.health / rules.yautja.health, heat: activeHeat.heat / (activeModel?100:rules.yautja.plasmaOverheat), overheated: activeHeat.overheated,
          honor: match.yautja.honor, jammed: match.yautja.jammedFor > 0,
          trophy: match.yautja.trophy ? match.yautja.trophy.progress / match.yautja.trophy.needed : null,
          selfDestruct: match.yautja.selfDestruct.phase, selfDestructTimer: match.yautja.selfDestruct.timer, duel: match.yautja.duel.phase,
          hazards: hazards ? reverseHazardGaugesV2(hazards, reverseHazards).map(g => ({label: g.label, value: g.value, alert: g.alert})) : [],
          canTrophy: match.humans.some(h => h.status === "downed" && Math.hypot(h.x - a.x, h.z - a.z) < rules.trophy.range),
          humans: match.humans.map(h => ({id: h.id, name: h.name, role: h.role, status: h.status, armed: h.armed,
            surrendered: h.disarmedFor > 0, carrying: h.carrying ? match.pieces.find(p => p.id === h.carrying)!.name : null, health: h.health})),
          pieces: match.pieces.map(p => ({id: p.id, name: p.name, found: p.found, carried: Boolean(p.carrier)})),
          extraction: match.extraction.phase, eta: match.extraction.eta, log: match.log.slice(-5).map(l => clock(l.at) + " · " + l.text),
          outcome: match.outcome, seed: match.seed, training: trainer?.view(match) ?? null,
          alert: match.city && rules.city ? {level: match.city.people.alert.level, name: rules.city.alertNames[match.city.people.alert.level] ?? ""} : null,
        };
      })() : undefined;
      const freeHud: FreeHudV1 | undefined = free ? (() => {
        const c = freeHuntClockV1(free, freeRules), p = free.player, profile = free.profile;
        const missionText = free.mission.stage !== "none" ? MISSION_STEPS[free.mission.stage] : null;
        return {
          atRack: atVerdantRack(free, map), readyWeapon: profile.readyWeapon,
          hour: c.hour, day: c.day + 1, night: c.night, moonless: c.moonless, alert: free.alert.level, reputation: freeHuntReputationV1(free, freeRules),
          honor: Math.round(profile.honor), health: p.health / freeRules.player.health, heat: activeHeat.heat / (activeModel?100:freeRules.player.plasmaOverheat), overheated: activeHeat.overheated,
          carried: free.carried.map(t => t.label), trophyProgress: p.trophy ? p.trophy.progress / freeRules.trophy.seconds : null, prompt: free.prompt,
          contracts: free.contractsToday.map(t => ({text: t.text, reward: t.reward, accepted: profile.contracts.accepted.includes(t.id), done: profile.contracts.done.includes(t.id)})),
          mission: missionText, trial: free.trial ? "Épreuve : anneau " + Math.min(free.trial.index + 1, map.markers.trialRings.length) + "/" + map.markers.trialRings.length +
            (free.trial.index > 0 ? " · " + (free.time - free.trial.start).toFixed(1) + " s" : "") : null,
          log: free.log.slice(-5).map(l => l.text), dead: p.dead, lair: profile.lairs.includes("verdant-chutes"), fragments: freeRules.fragments.filter(f => profile.fragments.includes(f.id)).length, saved: saveNote,
        };
      })() : undefined;
      const fieldView=islesFieldcraftViewV268(fieldcraft,fieldInput());
      const activeMechanism=activeModel?equipment.weaponMechanics?.models[activeModel]:undefined;
      const magazineCapacity=activeModel?resolveWeaponModelGameplay(activeWeapon,activeModel).magazineCapacity:0;
      setHud({gameOverV1:gameOver&&living&&living.deadFor>0?islesGameOverViewV1(gameOver,gameOverRules):null,field:fieldView,support:{hound:support.hound?{id:support.hound.id,name:support.hound.name,health:support.hound.field.health,maxHealth:support.hound.field.maxHealth,
        order:houndOrdersV147(support.hound.field.aptitude).find(order=>order.id===support.hound!.field.order)?.label??"Revenir",dead:support.hound.field.dead,wounded:support.hound.field.wounded}:null,
        companions:support.companions.map(member=>({id:member.id,name:member.name,health:member.health,maxHealth:member.maxHealth,order:member.order,status:member.status})),message:support.message,
        compagnons:islesCompagnonsVueV1(compagnons,compagnonsRules,compagnonContexte(subjects()))},aiming,fps, actor: {cloaked: actor.cloaked, cloakEnergy: actor.cloakEnergy, climbing: actor.climbing, swimming: actor.swimming,
        wading: actor.wading, running: actor.running, y: actor.y, perched: islesVerticalitePercheV1(verticalite, (x, z) => heightAtV1(map, x, z), actor).perche}, dive: diveReading(), rotation, zoom, thermal,vision,maskWorn,biomask:biomask.item?structuredClone(biomask.item.mask):null,
        biomaskElsewhere:biomask.item?.mask.location==="ground"&&biomask.item.world!==biomask.world,
        biomaskUnavailable:biomask.unavailable?biomask.message:null,stamina:equipment.stamina,maxStamina:equipment.maxStamina,
        weapon:selectedProducedArsenal(hunter.appearance,activeWeapon)?.label??WEAPON_BY_ID[activeWeapon].name,
        weaponId:activeWeapon,ammo:equipment.ammo[activeWeapon]??null,
        meleeWeapon:{id:meleeWeapon,label:selectedProducedArsenal(hunter.appearance,meleeWeapon)?.label??WEAPON_BY_ID[meleeWeapon].name},
        magazine:magazineCapacity>0?(activeMechanism?.magazineRemaining??0):null,magazineCapacity,reloading:activeMechanism?.reloadRemainingSeconds??0,
        drone:islesReconStateV284(equipment),shieldSeconds:equipment.weaponMechanics?.shieldRemainingSeconds??0,
        stabilizerSeconds:islesWeaponAssistanceV284(equipment).remainingSeconds,
        plasmaLockProgress:plasmaLock?.progress??null,
        medicomps:equipment.medicomps,healing:equipment.healRemaining,gear:hunter.loadout.gearIds.map(id=>({label:GEAR_BY_ID[id].name,charges:equipment.charges[id]??0})),
        leap:leap.phase,leapCharge:leap.charge,leapValid:leapPreview.valid,notice:equipment.message,scan:Math.max(0,fieldcraft.scanReadyAt-seconds),paused:pausedNow,heat:activeHeat.heat/(activeModel?100:freeRules.player.plasmaOverheat),overheated:activeHeat.overheated,stats: scene.stats(), reverse, free: freeHud,feedV1:islesHudFeedSnapshotV1(hudFeedV1,{at:seconds,yaw,position:actor,subjects:subjects()}),
        world: archipelago ? (() => {
          const place = archipelago.placeAt(actor.x, actor.z);
          const hour = worldHour() % 24, w = living?.weather, stop = living ? islesNearestStopV1(living.network, actor.x, actor.z, worldClock.worldSeconds(seconds)) : null;
          // The tide of the island: shown, and drawn as the sea going down the bank of the shore below its high-water line.
          const tideRules = natureJson.tides as unknown as IslesTerrainTideRulesV1, tideIsland = place?.underground ? null : place?.islandId ?? null;
          const tide = islesTerrainTideStateV1(tideRules, tideIsland, worldHour()), tideHigh = islesTerrainTideBoundsV1(tideRules, tideIsland).high;
          scene.setSeaDrop(place?.underground ? 0 : tideHigh - tide.level);
          const board = living && !living.riding ? living.vehicles.find(v => Math.hypot(v.x - actor.x, v.z - actor.z) < v.length / 2 + 6 && Math.abs(v.y + v.height - actor.y) < 16) : undefined;
          const label = (kindOf: string) => livingJson.transports[kindOf as keyof typeof livingJson.transports]?.label ?? kindOf;
          return {island: place?.island ?? "En mer", biome: place?.biome ?? "", zone: place?.zone ?? null, east: actor.x / 1000, south: actor.z / 1000,
            sizeKm: [map.width * map.tileMeters / 1000, archipelago.surfaceDepth * map.tileMeters / 1000] as [number, number], cached: archipelago.cachedZones(),
            hour, night: hour >= freeRules.clock.nightFrom || hour < freeRules.clock.nightTo, weather: w?.label ?? "", weatherId: w?.type ?? "clair", fog: w?.fog ?? 0,
            saison: islesSaisonAtV1(saisonsRules, saisonSeconds).label, saisonTeinte: islesSaisonTeinteCssV1(islesSaisonTeinteV1(saisonsRules, islesSaisonAtV1(saisonsRules, saisonSeconds))),
            sol: place?.underground ? undefined : solEffet.label || undefined,
            fil: worldProfile && living ? islesFilVueV1(ISLES_FIL_RULES_LIVE_V1, fil, {day: Math.floor(worldHour() / 24), ile: id => islandNames.get(id) ?? id,
              progression: {missions: worldProfile.missions, flags: [...suiteFlags(), ...(worldProfile.cordon?.flags ?? [])], cordonStage, primes: worldProfile.bountiesClaimed ?? []},
              contexte: {portes: living.trophies.carried.length, honneur: worldProfile.honor,
                contratsOuverts: hunt ? hunt.accepted.filter(id => !hunt?.done.includes(id)).length : 0,
                mission: missionRules.list.find(item => item.id === living.mission.id)?.title ?? null,
                evenements: living.events.filter(event => event.rule.island === place?.islandId).map(event => event.rule.label)}}) : undefined,
            tide: place?.underground ? undefined : tide.label + " " + (tide.level >= 0 ? "+" : "−") + Math.abs(tide.level).toFixed(1) + " m",
            events: (living?.events ?? []).filter(event => event.rule.island === place?.islandId).map(event => event.rule.label),
            mission: (() => {
              const current = living ? missionRules.list.find(item => item.id === living.mission.id) : undefined;
              if (!current && living && maskWorn && vision !== "normal") {
                const cue = missionCuesNear()[0];
                return cue ? "Repère Bio-mask · " + cue.mission.discover?.cue + " · " + Math.round(Math.hypot(cue.x - actor.x, cue.z - actor.z)) + " m (G)" : null;
              }
              if (!current || !living) return null;
              const step = current.steps[living.mission.step], point = islesMissionPointV1(step, living.mission, zoneAt, missionPlaceAt);
              const far = point ? Math.round(Math.hypot(point.x - actor.x, point.z - actor.z)) : null;
              return current.id + " " + current.title + " · " + step.text + (far !== null && step.kind !== "leave" ? " · " + far + " m" : "");
            })(),
            flash: !!w && islesLightningAtV1(w, worldHour(), seed), altitude: actor.y,
            stop: stop && stop.distance < 400 ? {label: stop.stop.label, distance: stop.distance,
              next: stop.departures.slice(0, 3).map(d => label(d.kind) + " vers " + d.towards + " dans " + Math.max(0, Math.round(d.waitSeconds / 60)) + " min")} : null,
            riding: living?.riding ? label(living.vehicles.find(v => v.id === living.riding)?.kind ?? "") : null, boardable: board ? label(board.kind) : null, doorway: doorway()?.label ?? null,
            souterrain: (() => { const here = souterrainHere(); return here ? islesSouterrainHudLineV2(here) : null; })(),
            fragment: !!living && living.deadFor <= 0 && living.health > 0 && !living.riding && !!fragmentAtFeet(),
            room: realtime ? "Salle " + realtime.code + " · " + ({connecting: "connexion…", open: realtime.hunters().length + " chasseur(s)" + (realtime.eldest() ? " · vous donnez l’heure" : ""),
              full: "salle pleine (6 chasseurs)", closed: "déconnectée", error: "connexion refusée"} as const)[realtime.status] + " · " + islesHunterRoomCombatLabelV1(roomCombat) : null,
            hunters: realtime?.hunters().map(hunter => hunter.name) ?? [],
            roomModes: realtime?.status === "open" ? roomModesView(realtime.hunters()) : null,
            chat: islesRoomChatViewV1(roomChat, performance.now()).map(line => ({name: line.name, text: line.text})),
            boss: living?.boss && living.boss.status !== "resolved" ? (() => {
              const b = living.boss, def = bossRules.bosses[b.boss];
              return def.label + " · " + (def.phases[b.phase]?.label ?? "") + " · " + Math.round(100 * b.health / def.health) + " %"
                + Object.entries(b.parts).map(([id, left]) => " · " + (def.parts?.find(part => part.id === id)?.label ?? id) + " " + Math.max(0, Math.round(left))).join("")
                + (b.gas ? " · GAZ" : "") + (b.status === "awaitingChoice" ? " · E achever · G ARGOS · partir : le froid" : "");
            })() : null,
            cordon: worldProfile ? {stage: cordonStage, last: islesCordonLastStageV1(cordonRules), closedHere: !!place && islesCordonClosedV1(cordonRules, cordonStage).includes(place.islandId),
              next: islesCordonNextTextV1(cordonRules, cordonStage, cordonProgress() ?? {reputation: 1, missions: {}}, {island: id => islandNames.get(id) ?? id,
                mission: id => missionRules.list.find(item => item.id === id)?.title ?? id}) + " · " + islesGrayhavenCordonTextV1(cordonRules, grayCordon, cordonStage,
                cordonProgress()?.cordon?.sabotages ?? [], id => islandNames.get(id) ?? id),
              sabotage: sabotageNear ? {prompt: sabotageNear.prompt, progress: sabotageNear.progress} : null} : undefined,
            // The gauge shows on the island of the cold only (Frost Isle); elsewhere it waits, unchanged, for the next visit.
            heat: living && place?.islandId === (bossesJson as unknown as IslesBossesRulesV1).heat.island
              && living.heat.heat < (bossesJson as unknown as IslesBossesRulesV1).heat.max ? living.heat.heat / (bossesJson as unknown as IslesBossesRulesV1).heat.max : null,
            hunt: hunt && worldProfile ? ((board: NonNullable<typeof hunt>) => {
              const view = islesHuntViewV1(huntRules, huntSources, board, {island: place?.islandId ?? "", claimed: worldProfile.bountiesClaimed, hours: worldHour(),
                zoneLabel: id => archipelago.sites.find(site => site.id === id)?.label ?? null});
              const at = view.bounty && !inside ? zoneAt(view.bounty.zone) : null;
              return {...view, boardName: islandNames.get(view.boardIsland) ?? view.boardIsland, bountyMeters: at ? Math.round(Math.hypot(at.x - actor.x, at.z - actor.z)) : null,
                canRead: !!place && (!view.read || view.boardIsland !== place.islandId) && !!islesHuntBoardPlaceV1(huntRules, actor, inside ? null : huntAltar, lairSites, peopleRules.lairs.radiusMeters)};
            })(hunt) : null,
            carried: living?.trophies.carried.length ?? 0, kept: worldProfile?.trophies.length ?? 0,
            taking: living?.trophies.taking ? living.trophies.taking.progress / armurerieTrophyRules().seconds : null,
            trophyHere: living && !living.trophies.taking ? !!islesTrophyTargetV1(living.trophies, trophyRules, nearbyTrophyBodies(), actor) : false,
            vehicles: living?.vehicles.length ?? 0, people: living ? islesPeopleViewV1(living.people).filter(person => !person.dead).length : 0,
            alert: living ? islesPeopleAlertV1(living.people).level : 0, animals: living ? islesFaunaViewV1(living.fauna).filter(a => !a.dead).length : 0,
            honor: Math.round(worldProfile?.honor ?? living?.honor ?? 0), reputation: worldProfile ? islesReputationV1(worldProfile, freeRules.reputation) : 0, saved: saveNote, health: living ? Math.max(0, living.health) / armor.maxHealth : 1, log: living?.log.slice() ?? [],
            armurerie: worldProfile && suite ? {...islesArmurerieVueV1(armurerie, ISLES_ARMURERIE_RULES_V1, suite.rewards.materials,
              {...armurerieCtx(), auRepaire: !!suiteLairHere(), jour: Math.floor(worldHour() / 24)}),
              parures: {note: ISLES_INFESTATION_REWARD_RULES_V1.bestiary.parures.note, items: islesInfestationParuresVueV1(islesInfestationCareerOfV1(worldProfile), worldProfile.infestationWornV1,
                {difficultyLabel: id => ISLES_INFESTATION_RULES_V1.difficulty.levels[id]?.label ?? id})}} : null,
            bible: bible && worldProfile && living ? (() => {
              const worldSeconds = worldClock.worldSeconds(seconds), view = islesBibleViewV1(bible, {nowMs: Date.now(), worldSeconds});
              const pad = view.ship.pad, open = view.ship.phase === "flying" || (view.ship.phase === "landed" && !!pad && Math.hypot(pad.x - actor.x, pad.z - actor.z) <= 8);
              const level = islesReputationV1(worldProfile, freeRules.reputation), dayOf = (at: number) => (freeRules.clock.startHour + at / freeRules.clock.realSecondsPerHour) / 24;
              const vehicle = cling ? living.vehicles.find(v => v.id === cling?.vehicleId) : undefined;
              return {...view, shipOpen: open, shipMeters: pad ? Math.round(Math.hypot(pad.x - actor.x, pad.z - actor.z)) : null,
                destinations: (suiteOut?.shipDestinations.length ? suiteOut.shipDestinations : islesBibleShipDestinationsV1(suiteShipLairs())).map(lair => ({id: lair.id, name: lair.name})),
                room: open ? islesBibleTrophyRoomV1(bible, worldProfile.trophies, level, dayOf) : null,
                cling: cling ? {anchor: clingRules.anchors[cling.anchor].label, pose: clingRules.anchors[cling.anchor].pose, grip: cling.grip,
                  vehicle: vehicle ? livingJson.transports[vehicle.kind as keyof typeof livingJson.transports]?.label ?? vehicle.kind : ""} : null,
                swim: actor.swimming || swim.endurance < swimRules.swim.max ? {endurance: swim.endurance / swimRules.swim.max, breath: swim.breath / (maskWorn ? swimRules.breath.max : swimRules.breath.noMaskMax),
                  tired: swim.tired, under: actor.swimming && swim.submerged, swimming: actor.swimming} : null,
                grapple: grapple.phase === "ready" ? null : grapple.phase === "flying" ? "Crochet lancé" : grapple.phase === "reeling" ? "Le treuil vous hisse · Espace lâcher" : "Treuil en réarmement",
                altarOpen: islesBibleAltarOpenV1(bible), grayhaven: grayHud,
                mode: room?.mode ? (bibleMode ? bibleModes.modes[bibleMode.mode].label + " · " + (bibleMode.phase === "ended" ? (bibleMode.outcome?.text ?? "terminée")
                  : Math.max(0, Math.ceil((bibleMode.limitSeconds - bibleMode.seconds) / 60)) + " min · " + islesBibleModeStandingsV1(bibleModes, bibleMode).map((item, rank) =>
                    (rank + 1) + ". " + (realtime?.hunters().find(h => h.id === item.id)?.name ?? item.id) + " " + item.score).join(" · "))
                  : bibleModes.modes[room.mode].label + " · " + (bibleModeWaiting || "en attente des chasseurs")) : null,
                place: (() => { const at = islesBiblePlaceAtV1(archipelagoJson as unknown as IslesArchipelagoSourceV1, bibleWorld, actor.x, actor.z); return at ? at.place.name + (at.place.sub ? " · " + at.place.sub : "") : null; })()};
            })() : null,
            suite: suite && worldProfile ? {hud: suiteHudNow ?? islesBibleSuiteUiStepV1(suiteUi, suite, null, seconds, suiteQuality), quality: suiteQuality,
              panel: suitePanelOpenRef.current ? islesBibleSuitePanelViewV1(suite, suitePanelCtx()) : null} : null,
            track: living?.trackText ?? null, vieLines: living?.vieLines.slice() ?? [],
            couloir: islesTraverseeIndiceV1(couloirIci, maskWorn), grille: grille?.ligne(maskWorn, seconds, grilleVaisseau(worldClock.worldSeconds(seconds))) ?? null, grilleCarte: grille?.carte(maskWorn) ?? null};
        })() : undefined,
        // The free-hunt event counts no lives (a death there is the free hunt's): its HUD shows none.
        infestation: infestation ? {...((own: IslesInfestationHudV1) => { const world = infestationRoomWorld(); return world ? islesInfestationRoomHudV1(own, world, hunterId, actor) : own; })(
            islesInfestationHudV1(infestation, {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z}, hunter.loadout.weaponIds[equipment.selected])),
          ...(infestationEvent ? {lives: null, event: true} : {}),
          ...(infestationRoom && realtime ? {room: ((board) => ({code: realtime.code, host: infestationRoomHost, connected: realtime.status === "open",
            leading: infestationRoom.leading()?.role ?? null, notice: infestationRoom.notice(),
            hunters: board.hunters.map(row => ({id: row.id, name: row.name, rank: row.rank, points: row.points, kills: row.kills, queens: row.queens, hosts: row.hosts, self: row.id === hunterId})),
            creatures: board.creatures.map(row => ({id: row.id, name: row.name, rank: row.rank, points: row.points, downed: row.downed, taken: row.taken, self: row.id === hunterId})),
            total: board.total}))(infestationRoom.scoreboard(Object.fromEntries(realtime.hunters().map(item => [item.id, item.name]))))} : {}),
          captions: infestationCaptions.filter(item => seconds - item.at < 4).map(item => item.text), yaw, rite: infestationRite} : undefined,
        carnet: worldProfile ? ((of: unknown) => {
          const held = infestationCarnet, cached = held && held.of === of ? held : {of, view: islesInfestationCarnetV1(islesInfestationBestiaryOfV1(worldProfile), infestationCatalog)};
          infestationCarnet = cached; return cached.view; })(worldProfile.infestationBestiaryV1) : null,
        parures: islesInfestationWornLabelsV1((worldProfile ?? free?.profile)?.infestationWornV1)});
      if (archipelago) {
        const names = new Map<string, {x: number; z: number; n: number}>();
        for (const site of archipelago.sites) { const e = names.get(site.island) ?? {x: 0, z: 0, n: 0}; e.x += site.x; e.z += site.z; e.n++; names.set(site.island, e); }
        // The companions of the room: where they are, or at the entrance of the place they are in.
        const companions = realtime ? islesRoomMarkersV1(realtime.remotes(performance.now()), placeId => entrances.find(item => item.place.id === placeId) ?? null) : [];
        const self = inside ? {x: inside.entrance.x, z: inside.entrance.z} : actor;
        const alert = living ? islesPeopleAlertV1(living.people) : null;
        const search: IslesMapMark[] = alert && alert.level > 0 && alert.z < archipelago.surfaceDepth * map.tileMeters
          ? [{x: alert.x, z: alert.z, radius: alert.searchRadius, label: "Zone de recherche", tone: "alert"}] : [];
        // Below ground from alert 2: where the escape route of the network comes out (lot M).
        const escape = souterrainHere()?.escape;
        if (escape) search.push({x: escape.x, z: escape.z, label: escape.kind === "sortie" ? "Fuite · " + escape.label : "Repli · " + escape.label, tone: "lair"});
        const closed = worldProfile ? new Set(islesCordonClosedV1(cordonRules, cordonStage)) : new Set<string>();
        setMapMarks([...search, ...[...names].map(([label, e]) => closed.has(islandIds.get(label) ?? "")
          ? {x: e.x / e.n, z: e.z / e.n, label: label + " · " + cordonRules.text.closed, tone: "closed" as const} : {x: e.x / e.n, z: e.z / e.n, label, tone: "site" as const}),
          // The sabotages of the cordon one may do now.
          ...(worldProfile ? islesCordonSabotagesOpenV1(cordonRules, cordonStage, worldProfile.cordon?.sabotages ?? []).flatMap(id => {
            const at = sabotagePoint(id);
            return at ? [{x: at.x, z: at.z, label: "Sabotage · " + cordonRules.sabotages[id].label, tone: "sabotage" as const}] : [];
          }) : []),
          ...companions.map(mark => ({x: mark.x, z: mark.z, label: mark.label, tone: "companion" as const})),
          // The bounties still to claim, where they are at this hour.
          ...(worldProfile ? islesHuntOpenBountiesV1(huntRules, worldProfile.bountiesClaimed).flatMap(bounty => {
            const at = zoneAt(islesHuntBountyZoneV1(huntRules, bounty, seed, worldHour()));
            return at ? [{x: at.x, z: at.z, label: "Prime · " + bounty.name, tone: "bounty" as const}] : [];
          }) : []), ...suiteMapMarks, ...islesSquadsMarksV1(squads, ISLES_SQUADS_RULES_V1, restrictedSites, actor), {x: self.x, z: self.z, label: "Vous", tone: "player" as const}]);
      }
      if (free && world) {
        const marks: IslesMapMark[] = world.sites
          .filter(site => site.id !== "chutes" && (site.id !== "repaire" || free.profile.lairs.includes("verdant-chutes")))
          .map(site => ({x: site.x, z: site.z, label: site.label, tone: site.id === "repaire" ? "lair" : "site"}));
        marks.push({x: actor.x, z: actor.z, label: "Vous", tone: "player"});
        if (free.alert.level) marks.push({x: free.alert.x, z: free.alert.z, radius: freeRules.alert.searchRadius[free.alert.level], label: "Zone de recherche", tone: "alert"});
        setMapMarks(marks);
      }
      lastHud = now; publishedSlot = equipment.selected;
    };

    const frame = (now: number) => {
      if (stopped) return;
      const frameStartedAtV277 = performance.now();
      if(networkVocal&&networkVocal.time()===null)stopNetworkVocal();
      pollGamepad(pausedNow?0:Math.max(0,(now-last)/1000));
      const dt = pausedNow?0:Math.min(0.25, Math.max(0,(now - last) / 1000));
      last = now; acc += dt;
      let first = true;
      while (acc >= SIM_DT) { simulate(SIM_DT, first); first = false; acc -= SIM_DT; }
      if(pausedNow)syncHunterVisualsV3();
      if (!first) pressed.clear();
      if (free && (free.dirty ? now - lastSave > 2000 : now - lastSave > 15000)) persist();
      if (worldProfile && worldDirty && now - lastSave > 2000) persist();
      lead = stepCameraLeadV1(lead, {x: actor.vx, z: actor.vz}, actor.running, cameraTuning, dt);
      const wantYaw = viewBasisV1(rotation, cameraTuning).yaw;
      if(fpsControl.mode==="isometric"){let turn = wantYaw - yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn));yaw += turn * Math.min(1, dt * 10);}
      else yaw=islesFpsViewV1(fpsControl).yaw+Math.PI;
      zoomShown += (cameraTuning.zoomHalfHeights[zoom] - zoomShown) * Math.min(1, dt * 8);
      // QA only: the harness asked this sender to leave the shared software GPU to the receiving page for the
      // one image after it published a new mask-flash pulse (islesQaFlashYieldV277). Never armed for a player.
      if (qaFlashYield.takeSkip()) { frameSchedulerV277.schedule(frame); return; }
      const renderFrom = nowMs();
      const list = entities();
      const hourNow = worldHour() % 24;
      const night = match?.night ?? (free ? freeHuntClockV1(free, freeRules).night : archipelago ? hourNow >= freeRules.clock.nightFrom || hourNow < freeRules.clock.nightTo : undefined);
      // Twilights: the night factor of the clock (islesNightFactorV1); the reverse hunt draws day or night whole.
      const nightFactor = match ? (match.night ? 1 : 0) : free ? islesNightFactorV1(freeHuntClockV1(free, freeRules).hour, freeRules.clock) : archipelago ? islesNightFactorV1(hourNow, freeRules.clock) : 0;
      // Every loss of health since the last image is a blow (impact); the trauma then decays with the clock.
      if (living) {
        if (living.health < suiteShakeHealth - 1e-3) suiteShake = islesSuiteShakeImpactV1(suiteShake, shakeRules, suiteShakeHealth - living.health, armor.maxHealth, suiteShakeSetting());
        suiteShakeHealth = living.health;
      }
      suiteShake = stepIslesSuiteShakeV1(suiteShake, shakeRules, Math.min(0.25, Math.max(0, seconds - suiteShakeAt))); suiteShakeAt = seconds;
      const suiteRamp = suite && vision === "thermal" ? islesSuiteThermalRampV1(suite.settings.accessibility.colorMode) : null;
      scene.render({thermalRamp: suiteRamp, cameraShake: islesSuiteShakeOffsetV1(suiteShake, shakeRules, seconds, suiteShakeSetting()), target: {x: actor.x + lead.x, y: archipelago ? actor.y : Math.max(0, actor.y) * 0.85, z: actor.z + lead.z}, feet: fpsControl.post??{x: actor.x, y: actor.y, z: actor.z},
        // Story ISLES-RENDU-A: hour and weather of the light. The reverse hunt has no clock: early afternoon or deep night.
        daylight: {hour: match ? (match.night ? 23 : 14) : free ? freeHuntClockV1(free, freeRules).hour : hourNow, weather: living?.weather?.type ?? (match?.rain ? "pluie" : match?.fog ? "brouillard" : "clair"),
          flash: !inside && !reducedMotion && living?.weather && islesLightningAtV1(living.weather, worldHour(), seed) ? suite?.settings.accessibility.effects.flashes ?? 1 : 0, still: reducedMotion}, quality: suiteQuality,
        yaw, zoomHalfHeight: zoomShown, entities: list, thermal, vision, night, nightFactor, seconds, infestationResin: infestationResinView,
        firstPerson:fpsControl.mode==="isometric"?undefined:islesFpsViewV1(fpsControl,islesFpsEyeHeightV1(movement.bodyHeight,actor.diveDepth)),
        // Below or inside: dark background, a lamp on the hunter, walls cut 4 m above his floor (islesSceneV1).
        underground: inside ? {kind: inside.kind, floor: heightAtV1(map, ...tileAtV1(map, actor.x, actor.z)),
          exit: fpsControl.mode === "isometric" ? undefined : undergroundExit()} : null,
        underwater: inside ? null : (() => { const reading = diveReading(); return reading ? {depth: reading.depth, light: reading.light, visibility: reading.visibilityMeters} : null; })()});
      const overlay=fpsOverlayRef.current,overlayContext=overlay?.getContext("2d");
      if(overlay&&overlayContext){
        if(overlay.width!==canvas.width||overlay.height!==canvas.height){overlay.width=canvas.width;overlay.height=canvas.height;}
        overlayContext.clearRect(0,0,overlay.width,overlay.height);
        fpsHud=null;fpsHands=null;fpsTargetingPose=null;
        if(fpsControl.mode!=="isometric"){
          const w=overlay.width,h=overlay.height,physical=(point:{x:number;y:number;z:number}|null)=>{
            if(!point)return null;const p=scene.project(point.x,point.y,point.z);
            return {x:p.x*w/Math.max(1,canvas.clientWidth),y:p.y*h/Math.max(1,canvas.clientHeight),visible:p.visible};
          };
          const projected=physical(fpsAim?.point??null),shot=physical(fpsFirePoint??fpsAim?.point??null),center={x:w*.5,y:h*.5};
          const reticle=projected?{x:projected.x,y:projected.y}:center;
          const hands=fpsFrame(nightFactor),activeItem=hands.activeItem!,heldGear=activeItem.kind==="gear";
          const hudWeapon=hunter.loadout.weaponIds[equipment.selected],hudProfile=equipment.modelProfiles?.[hudWeapon],laserColor=hunterLaserHex(hunter.appearance);
          const jammed=!!match&&match.yautja.jammedFor>0;
          const laserActive=maskWorn&&!jammed&&aiming&&health()>0;
          const projectedLock=!heldGear&&fpsPlasmaLock?physical(fpsPlasmaLock.point):null;
          const plasmaLock=projectedLock?.visible&&fpsPlasmaLock?{point:{x:projectedLock.x,y:projectedLock.y},progress:fpsPlasmaLock.progress}:null;
          const firePixels=shot?{x:shot.x,y:shot.y}:center;
          fpsReticle={x:firePixels.x*Math.max(1,canvas.clientWidth)/w,y:firePixels.y*Math.max(1,canvas.clientHeight)/h};
          fpsTargetingPose=resolveFpsTargetingPresentationV1({width:w,height:h,seconds,reticle,firePoint:shot&&!shot.visible?{x:NaN,y:NaN}:firePixels,
            worn:maskWorn,jammed,laserActive,plasmaLock});
          const cameraRay=islesFirstPersonRayV1(fpsControl.post??actor,islesFpsViewV1(fpsControl,islesFpsEyeHeightV1(movement.bodyHeight,actor.diveDepth)));
          const point=fpsFirePoint??fpsAim?.point,depth=point?(point.x-cameraRay.origin.x)*cameraRay.direction.x+(point.y-cameraRay.origin.y)*cameraRay.direction.y+(point.z-cameraRay.origin.z)*cameraRay.direction.z:80;
          fpsHands={...hands,aim:{x:firePixels.x/w,y:firePixels.y/h,depth,locked:!heldGear&&fpsPlasmaLock?.progress===1},targetingPose:fpsTargetingPose};
          fpsHands.gesture=observeFpsGripV1(equipment,fpsHands,health()<=0||equipment.melee.phase!=="idle"||
            (heldGear&&(fpsHeldSlot==="weapon"||hunter.loadout.gearIds[fpsHeldSlot]!==activeItem.id)));
          const preloadKey=activeItem.kind+":"+activeItem.id+":"+(activeItem.modelId??"");
          if(!preparedFpsItems.has(preloadKey)){
            fpsHandsAssetPathsV1(fpsHands).forEach(fpsImage);
            preparedFpsItems.add(preloadKey);
          }
          if(!drawFpsRiteHandsV1(overlayContext,fpsHands,fpsImage))drawFpsHandsV1(overlayContext,fpsHands,fpsImage);
          const active=resolveFpsArsenalItemV1(activeItem,hunter.appearance);
          fpsHud={width:w,height:h,insetTop:120*h/Math.max(1,canvas.clientHeight),
            insetBottom:fpsHudBottomOcclusionV1(overlay,w,h).insetBottom,
            maskId:hunter.appearance.biomaskId,worn:maskWorn,jammed,
            vision:biomaskVisionLabelV1(vision,maskWorn),zoom:fpsControl.zoom,fixed:fpsControl.mode==="fps-fixed",
            reticle:firePixels,
            health:health(),maxHealth:armor.maxHealth,energy:equipment.energy,maxEnergy:equipment.maxEnergy,stamina:equipment.stamina,maxStamina:equipment.maxStamina,
            weaponName:hands.immersion?(hands.immersion.kind==="medicomp"?"Médicomp":"Rite de chasse"):
              active?.label??(activeItem.kind==="gear"?GEAR_BY_ID[activeItem.id].name:WEAPON_BY_ID[activeItem.id].name),
            ammo:hands.immersion?(hands.immersion.kind==="medicomp"?equipment.medicomps:null):
              activeItem.kind==="gear"?equipment.charges[activeItem.id]??0:equipment.ammo[activeItem.id]??null,
            charge:hands.immersion||heldGear||hudProfile?.canCharge===false?null:weaponModelChargeRatio(hudWeapon,equipment.chargeSeconds,hudProfile?.modelId),
            chargeWeapon:!hands.immersion&&!heldGear&&hudWeapon==="plasma-caster"?"plasma-caster":undefined,
            heat:hands.immersion||heldGear?null:hudProfile?hudProfile.heatPerUse>0?islesWeaponHeatV283(equipment,hudWeapon).heat/100:null:hudWeapon==="plasma-caster"?islesWeaponHeatV283(equipment,hudWeapon).heat/freeRules.player.plasmaOverheat:null,cloaked:actor.cloaked,
            laser:{active:laserActive,colors:[laserColor,laserColor,laserColor]},plasmaLock,targetingPose:fpsTargetingPose,
            aimDistance:maskWorn&&!jammed&&fpsAim&&fpsAim.hit!=="range"?fpsAim.distance:null};
          drawFpsBiomaskHudV1(overlayContext,fpsHud);
          if(fpsHands.immersion)drawFpsImmersionMeterV1(overlayContext,fpsHands.immersion,fpsBiomaskHudReadoutBottomV1(fpsHud)??0);
        }
      }
      spent("render", renderFrom);
      if (captureRequested.current) {
        captureRequested.current = false;
        canvas.toBlob(blob => {
          if (stopped) return;
          if (!blob) { setPhotoNotice("Capture indisponible."); return; }
          const url = URL.createObjectURL(blob);
          const file = document.createElement("a");
          file.href = url;
          file.download = `the-isles-${kind}-${Date.now()}.png`;
          file.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          setPhotoNotice("Capture PNG enregistrée.");
        }, "image/png");
      }
      // Sound: the tiles around the hunter four times a second, then the mix (islesAudioV1).
      if (seconds - surroundAt >= 0.25 || surroundAt < 0) {
        surroundAt = seconds;
        let water = 0, forest = 0, built = 0, n = 0;
        for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
          const [tx, tz] = tileAtV1(map, actor.x + dx * 8, actor.z + dz * 8), k = kindAtV1(map, tx, tz); n++;
          if (WET_KINDS.has(k)) water++; else if (FOREST_KINDS.has(k)) forest++; else if (BUILT_KINDS.has(k)) built++;
        }
        surround = {water: water / n, forest: forest / n, built: built / n};
      }
      const soundPlace = archipelago && !inside ? archipelago.placeAt(actor.x, actor.z) : null, teleBoss = living?.boss?.status === "fighting" ? living.boss : null;
      // ISLES-IA-ANIM-2: a synthesized rising tone when a boss starts to wind up an attack, panned toward it.
      if (teleBoss?.windup && teleBoss.windup !== bossTelegraphWas && !pausedNow) sound.telegraph(teleBoss.x - actor.x, teleBoss.z - actor.z, yaw, islesBossTelegraphGainV2(Math.hypot(teleBoss.x - actor.x, teleBoss.z - actor.z)));
      bossTelegraphWas = teleBoss?.windup ?? null;
      if(!pausedNow)sound.update({seconds, yaw, surround, weather: living?.weather?.type ?? (match?.rain ? "pluie" : "clair"), night: nightFactor, altitude: Math.max(0, actor.y),
        underground: !!inside, biome: soundPlace?.biome ?? (archipelago ? "" : "jungle"),
        alert: living ? islesPeopleAlertV1(living.people).level : free ? free.alert.level : 0,
        boss: Boolean(living?.boss && living.boss.status === "fighting") || suite?.siege?.status === "running",
        hunter: {x: actor.x, z: actor.z, moving: Math.hypot(actor.vx, actor.vz) > 0.6 && !living?.riding, running: actor.running, grounded: !actor.swimming},
        vehicles: living ? living.vehicles.filter(v => v.cls === "route" && Math.abs(v.x - actor.x) < 120 && Math.abs(v.z - actor.z) < 120) : [],
        helicopters: [...siegeChoppers, ...(living ? living.vehicles.filter(v => v.kind === "helicoptere") : [])]});
      labels();
      frames++;
      if (now - fpsAt >= 1000) { fps = Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; }
      // The held object of the subjective view is named in the HUD: a new weapon is shown on the very frame it is taken.
      if (now - lastHud > 100 || fpsControl.mode !== "isometric" && publishedSlot !== equipment.selected) publish(now);
      // The native canvas is complete here. Preserve it while the optional
      // local hello/welcome exchange runs outside this draw's blocking task.
      if (!localHandshakeV277?.afterNativeRender(() => scene.hunterVisuals())) {
        frameSchedulerV277.schedule(frame, performance.now() - frameStartedAtV277);
      }
    };
    frameSchedulerV277.schedule(frame);

    if (process.env.NEXT_PUBLIC_ISLES_V1_QA === "1" && navigator.webdriver) {
      // Browser QA hooks (scripts/qa-isles-browser-v1.mjs); absent for players.
      window.__islesV1 = {
        firstPerson:()=>({mode:fpsControl.mode,yaw:fpsControl.yaw,pitch:fpsControl.pitch,zoom:fpsControl.zoom,post:fpsControl.post?{...fpsControl.post}:null,
          camera:{x:fpsControl.post?.x??actor.x,y:(fpsControl.post?.y??actor.y)+islesFpsEyeHeightV1(movement.bodyHeight,actor.diveDepth),z:fpsControl.post?.z??actor.z,yaw:islesFpsViewV1(fpsControl).yaw,pitch:islesFpsViewV1(fpsControl).pitch},
          reticle:fpsReticle?{...fpsReticle}:null,aimPoint:fpsAim?{...fpsAim.point}:null,targetId:fpsAim?.targetId??null,
          rayHit:fpsAim?.hit??null,laser:fpsHud?.laser?{...fpsHud.laser}:null,plasmaLock:fpsPlasmaLock?{...fpsPlasmaLock,point:{...fpsPlasmaLock.point}}:null,
          firePoint:fpsFirePoint?{...fpsFirePoint}:null,targetingPose:fpsTargetingPose?structuredClone(fpsTargetingPose):null,aimDistance:fpsHud?.aimDistance??null,
          activeItem:fpsHands?.activeItem?{...fpsHands.activeItem}:null,gearReceipt:fpsGearReceipt?{...fpsGearReceipt}:null,
          firedReceipt:fpsFiredReceipt?{...fpsFiredReceipt}:null,
          hudFrame:fpsHud?structuredClone(fpsHud):null,hudChargeBar:fpsHud?fpsBiomaskHudChargeBarV1(fpsHud):null,
          hudOcclusion:fpsHudBottomOcclusionV1(fpsOverlayRef.current??canvas,canvas.width,canvas.height),
          health:health(),maxHealth:armor.maxHealth,medicomps:equipment.medicomps,healRemaining:equipment.healRemaining,
          chargeSeconds:equipment.chargeSeconds,medicalAction:fpsHands?.medicalAction?{...fpsHands.medicalAction}:null,
          immersion:fpsHands?.immersion?{...fpsHands.immersion}:null,
          hands:{weaponId:(fpsHands??fpsFrame()).weaponId,modelId:(fpsHands??fpsFrame()).modelId??null,held:(fpsHands??fpsFrame()).held??true,
            grips:fpsHands?fpsHandsDiagnosticsV1(fpsHands,canvas.width,canvas.height):null,
            aim:fpsHands?.aim?{...fpsHands.aim}:null,vanishingPoint:{x:.5,y:.5},bore:fpsHands?(()=>{
              const layout=resolveFpsHandsLayoutV1(fpsHands,canvas.width,canvas.height);
              return layout.items.filter(item=>item.muzzle&&item.boreRear).map(item=>({id:item.visual.id,calibrationId:item.boreCalibrationId,
                rear:projectFpsHandsPointV1(item.boreRear!,layout.camera),muzzle:projectFpsHandsPointV1(item.muzzle!,layout.camera)}));})():[]},
          hud:fpsHud?structuredClone(fpsHud):null,assets:[...fpsImages].map(([path,img])=>({path,ready:img.complete&&img.naturalWidth>0}))}),
        remoteAudio:()=>remoteAudio.stats(),
        remoteBiomaskAudio:()=>remoteMaskAudio.stats(),
        kind, hunterVisuals:()=>scene.hunterVisuals(),nativeCapture:(id:string)=>scene.nativeHunterCapture(id),nativeAppearance:()=>nativeAppearance,localRoom:()=>localNet&&({id:localNet.id,status:localNet.status,view:localNet.view(ISLES_REALTIME_TIMING_V1.viewDelayMs)}),remotePresentation:()=>({slots:remoteHunters.size(),peers:(realtime?.remotes(performance.now()).map(peer=>({id:peer.id,view:realtime.presentation(peer.id)}))??localNet?.view(150).players.map(peer=>({id:peer.id,view:localNet!.presentation(peer.id)}))??[])}), equipment:()=>equipment,leap:()=>leap,vision:()=>vision,biomask:()=>structuredClone(biomask.item),biomaskCommand:(type:BiomaskCommandV1["type"])=>runBiomaskCommand({type}),
        biomaskGroundSurfaceV5:()=>groundBiomaskSurfaceV5(),biomaskGroundContactsV5:()=>structuredClone(groundMaskContactsV5),
        biomaskHeadImpact:(amount:number)=>biomaskResult(damageIslesBiomaskV1(biomask,{amount,hit:"head"},biomaskInput())),paused:()=>pausedNow,mask:()=>maskWorn,seconds:()=>seconds,
        face:()=>({cue:faceCue?.cue,audioAge:faceCue?.receipt?.time()??null,vocalStartedAt:faceCue?.receipt?.startedAt??null,vocalSource:faceCue?.receipt?.source??null,maskFlashAt,cloakChangedAt,cloakProfile}),
        actor: () => actor, match: () => match, free: () => free, world: () => world, stats: () => scene.stats(),
        subjects:()=>subjects().map(target=>({id:target.id,x:target.x,y:target.y,z:target.z,health:target.health,dead:target.dead,speciesId:target.speciesId})),
        weaponFeedback:()=>({activations:weaponFeedback.activations.map(activation=>({...activation,origin:{...activation.origin},targetIds:[...activation.targetIds]})),
          effects:scene.weaponEffectsV284(),statuses:islesWeaponStatusViewsV284(weaponStatuses,statusTargets()),contacts:weaponContacts.map(contact=>({...contact})),shields:shieldContacts.map(contact=>({...contact})),
          recon:islesReconStateV284(equipment),observations:islesObservedTargetsV284(equipment),assistance:islesWeaponAssistanceV284(equipment),
          plasmaLock:plasmaLock?{...plasmaLock,point:{...plasmaLock.point}}:null}),
        audio: () => sound.report(), setLod: (on: boolean) => scene.setLod(on),
        // Forward only: jumps the clock of the world to the next `hour` (the night captures of scripts/qa-isles-helicopter-audio-night-v1.mjs).
        forceWeather: (type: string | null) => { qaWeather = type; return type; },
        /** QA only: arms (true) or disarms (false) the one-image draw yield of this sender after it publishes a new
         * mask-flash pulse, so a second page sharing the software GPU draws within the 0.56 s pulse (islesQaFlashYieldV277).
         * Off by default; simulation, packets, their clock and the pulse duration are unchanged. */
        qaYieldDrawAfterFlash: (enabled: boolean) => qaFlashYield.setEnabled(enabled === true),
        /** ISLES-LOT-D (QA): the season under way, the ground under the hunter, and a play time to jump to (seconds of the seasons). */
        saison: () => ({...islesSaisonAtV1(saisonsRules, saisonSeconds), seconds: saisonSeconds, sol, solEffet}),
        setSaisonSeconds: (value: number) => { if (Number.isFinite(value) && value >= 0) saisonSeconds = Math.min(1e9, value); return saisonSeconds; },
        quietCordon: (on: boolean) => { qaQuietCordon = on; return on; },
        // A predator near the hunter starts its chase of the nearest prey it hunts (recipe: the chase is rare to meet).
        forceChase: (radius = 160) => {
          const p = faunaRules.predation; if (!living || !p) return null;
          const alive = living.fauna.animals.filter(a => !a.dead && Math.hypot(a.x - actor.x, a.z - actor.z) < radius);
          for (const a of alive) { const list = p.preys[a.species]; if (!list?.length || a.legendary) continue;
            const prey = alive.filter(o => o !== a && !o.airborne && list.includes(o.species)).sort((m, n) => Math.hypot(m.x - a.x, m.z - a.z) - Math.hypot(n.x - a.x, n.z - a.z))[0];
            if (prey) { a.prey = prey.id; a.timer = p.giveUpSeconds; return {predator: a.id, species: a.species, prey: prey.id, preySpecies: prey.species}; } }
          return null;
        },
        setHour: (hour: number) => { seconds += (((hour - worldHour()) % 24) + 24) % 24 * freeRules.clock.realSecondsPerHour; return worldHour() % 24; },
        timing: (reset = false) => { const copy = {...timing}; if (reset) for (const key of Object.keys(timing)) delete timing[key]; return copy; }, rotation: () => rotation,
        archipelago: () => archipelago && {sites: archipelago.sites, cached: archipelago.cachedZones(), width: map.width, depth: archipelago.surfaceDepth},
        travel: (x: number, z: number) => travelRef.current(x, z),
        // ISLES-LOT-AE (QA only, read-only): what the level-design grid reads where the hunter stands, and its points.
        bossArena: () => qaBossArena ? {...qaBossArena} : null,
        /** QA (lot AR recipe): a living ordinary beast of the world (of `species` when given, else the first one) put at (x, z), its home there and its goal at (goalX, goalZ) (default: there); its id, or null when none fits. */
        arenaProbe: (x: number, z: number, species?: string, goalX = x, goalZ = z) => {
          if (!living) return null;
          const pool = living.fauna.animals.filter(a => !a.dead && !a.flies && !a.waterOnly && !a.id.startsWith("leg:"));
          const beast = species ? pool.find(a => a.species === species) : pool[0];
          if (!beast) return null;
          living.fauna = {...living.fauna, animals: living.fauna.animals.map(a => a === beast ? {...a, x, z, homeX: x, homeZ: z, goalX, goalZ} : a)};
          return {id: beast.id, species: beast.species};
        },
        training: () => trainer && match ? {...trainer.view(match), time: match.time, outcome: match.outcome, health: match.yautja.health, cloaked: match.yautja.actor.cloaked, faults: match.city?.faults ?? 0,
          humans: match.humans.map(h => ({id: h.id, status: h.status, armed: h.armed, health: h.health, x: h.x, z: h.z}))} : null,
        grille: () => grille && {...grille.etat(), ligne: grille.ligne(maskWorn, seconds, grilleVaisseau(worldClock.worldSeconds(seconds))), lecture: grille.lecture() ?? null, points: grille.points},
        // The sea bed under a point and the dive under way (ISLES-VIE-B recipe).
        wrecks: () => islesTerrainWrecksV1(seabedRules, (archipelagoJson as {scale: number}).scale).map(item => ({id: item.id, kind: item.kind, x: item.x, z: item.z, depth: item.depth, drawn: wreckParts.filter(part => part.id.startsWith("epave:" + item.id + ":")).length})),
        seabed: (x: number, z: number) => { const cell = seaCellUnder(x, z); return cell ? {depth: cell.depth, floor: cell.floor, zone: cell.zone, kind: archipelago?.tileAt(...tileAtV1(map, x, z)).kind ?? null} : null; },
        dive: () => ({depth: actor.diveDepth ?? 0, y: actor.y, swimming: actor.swimming, reading: diveReading()}),
        // The faces and roof signs of the visited buildings (ISLES-VIE-B recipe).
        facades: () => facades.map(part => ({id: part.id, x: part.x, z: part.z, yaw: part.yaw, roof: part.roof})),
        fauna: () => living ? islesFaunaViewV1(living.fauna) : [],
        // Read-only (ISLES-IA-ANIM-V3 recipe): the air of the smell, the journal, and the senses of the animals within `radius` m.
        scent: (radius = 120) => { if (!living) return null; const poses = new Map(islesFaunaViewV1(living.fauna, {poses: true}).map(view => [view.id, view.pose]));
          return {air: qaScentAir && {...qaScentAir}, log: living.log.slice(), animals: living.fauna.animals.filter(a => !a.dead && Math.hypot(a.x - actor.x, a.z - actor.z) <= radius)
            .map(a => ({id: a.id, species: a.species, temper: a.temper, flies: a.flies, airborne: a.airborne, state: a.state, act: a.act ?? null, alarm: a.alarm, sniff: a.sniff ?? 0,
              approach: a.approach ?? 0, stand: a.stand ?? 0, x: a.x, y: a.y, z: a.z, yaw: a.yaw, pose: poses.get(a.id) ?? null}))}; },
        // The ecosystem (islesVieFaunaV1): the game day of the populations, the tracks, and the family part of every animal near (recipe).
        road: () => living ? {vehicles: islesVieRoadViewV1(living.road, vieRoadRules, actor), signals: islesVieRoadSignalsV1(living.road, vieRoadRules, actor),
          segments: living.road.graph?.edges.length ?? 0, oblique: living.road.graph?.edges.filter(e => e.street.startsWith("route-oblique")).length ?? 0,
          // The recipe reads the boats at once: a sea still being built is finished here (QA only).
          boats: (living.sea ??= living.seaBuild?.step(Infinity) ?? null) ? islesVieBoatsV1(living.sea!, {weatherAt: () => living.weather?.type ?? "clair"}, worldHour(), actor, 6000)
            .map(boat => ({id: boat.id, kind: boat.kind, x: boat.x, z: boat.z, yaw: boat.yaw, stopped: boat.stopped})) : [],
          residents: Object.keys(living.residents.bound).length, lines: living.vieLines.slice(), notoriety: living.residents.notoriety} : null,
        vie: () => { if (!living) return null; const sizes = faunaGroupSizes(living.fauna), day = worldHour() / 24;
          return {days: living.vie.pop.days, tracks: living.vie.tracks.tracks.length, track: living.trackText,
            animals: living.fauna.animals.map(a => ({id: a.id, species: a.species, state: a.state, x: a.x, z: a.z, dead: a.dead, prey: a.prey ?? null,
              role: islesVieMemberV1(vieRules, a, sizes.get(a.group) ?? 1, day).role, form: !!islesVieFormPartsV1(vieRules, a.species)}))}; },
        people: () => living ? islesPeopleViewV1(living.people) : [],
        alert: () => living ? islesPeopleAlertV1(living.people) : null,
        squads: () => ({...squads, sites: restrictedSites.map(site => site.id)}),
        profile: () => worldProfile,
        trophies: () => living?.trophies ?? null,
        // The mission under way, and a mission forced to start (recipe).
        mission: () => living ? {...living.mission} : null,
        // The free hunt of the archipelago: the board, its contracts, and the contracts an island would give today (recipe).
        hunt: () => hunt ? {board: {...hunt}, contracts: islesHuntBoardContractsV1(huntRules, huntSources, hunt), clock: islesHuntClockV1(freeRules.clock, worldHour())} : null,
        huntPreview: (island: string) => hunt ? islesHuntContractsV1(huntRules, huntSources, island, seed, hunt.day) : [],
        huntBounties: () => huntRules.bounties.list.map(bounty => ({id: bounty.id, name: bounty.name, island: bounty.island, zone: islesHuntBountyZoneV1(huntRules, bounty, seed, worldHour())})),
        missionStart: (id: string, step = 0) => { if (living && missionRules.list.some(item => item.id === id)) {
          living.mission = {...createIslesMissionStateV1(), id, step}; living.eventPeopleRules = peopleRulesFor(living.events, living.mission);
          living.people = islesPeopleRepopulateZonesV1(living.people, Object.keys(islesMissionPopulationV1(missionRules, living.mission)?.zones ?? {}));
          shareMission("started"); } },
        // Lot R (recipe): the cues near the hunter, the missions found so far, and kills told to the mission under way.
        missionCues: () => missionCuesNear().map(cue => ({id: cue.mission.id, island: cue.mission.island, cue: cue.mission.discover?.cue, x: cue.x, z: cue.z})),
        missionCuesAll: (island: string) => islesMissionCuesV1(islesCordonMissionsV1(cordonRules, missionRules, cordonStage, null), worldProfile ? islesReputationV1(worldProfile, freeRules.reputation) : 0, worldProfile?.missions ?? {}, island, zoneAt,
          living?.weather?.type ?? null, islesSaisonAtV1(saisonsRules, saisonSeconds).id).map(cue => ({id: cue.mission.id, x: cue.x, z: cue.z, zone: cue.mission.discover?.zone})),
        missionFound: () => [...qaMissionLog],
        missionMask: () => ({maskWorn, vision, masked: maskWorn && vision !== "normal"}),
        missionState: () => living ? {...living.mission} : null,
        missionKillPrey: (species: string, weapon: "blade" | "plasma" = "blade") => { qaMissionPrey.push({species, weapon}); },
        missionKillLegendary: (id: string, weapon: "blade" | "plasma" = "blade") => { qaMissionLegend.push({id, weapon}); },
        missionKillTarget: (weapon: "blade" | "plasma" = "blade") => { qaMissionKills.push({target: true, weapon}); },
        missionPoint: () => { const current = living ? missionRules.list.find(item => item.id === living.mission.id) : undefined;
          return current && living ? islesMissionPointV1(current.steps[living.mission.step], living.mission, zoneAt, missionPlaceAt) : null; },
        // Places below and inside: the entrances on the surface, the place the hunter is in, and G at a doorway (recipe).
        entrances: () => entrances.map(item => ({place: item.place.id, kind: item.place.kind, label: item.label, x: item.x, z: item.z})),
        inside: () => inside ? {...inside} : null,
        // ISLES-LOT-P (QA only): the origin of the inside the hunter is in, or of any place by its id (hand-made or generated).
        interiorOrigin: (placeId?: string) => { const id = placeId ?? inside?.placeId; return id ? {...islesQaInteriorOriginV1(id, new Set(suiteWorld?.underground.map(place => place.id) ?? [])),
          inside: inside?.placeId === id, kind: archipelago?.underground?.places.find(place => place.id === id)?.kind ?? null} : null; },
        // ISLES-LOT-P (QA only): the hunter uncloaks and the unarmed adults within `radius` m face him for `holdSeconds`
        // (children, minors and armed people are never turned); the people's own perception then decides who sees him.
        qaReveal: (radius = 40, holdSeconds = 6) => { if (!living) return null; actor = {...actor, cloaked: false};
          qaRevealRadius = Math.max(0, radius); qaRevealUntil = seconds + Math.max(0, holdSeconds);
          const turned = islesQaRevealV1(living.people.people, peopleRules.types, actor, qaRevealRadius);
          living.people = {...living.people, people: turned.people}; return {turned: turned.turned, until: qaRevealUntil}; },
        // ISLES-LOT-P (QA only): the game clock jumps `days` whole days (1 to 30); the populations of the ecosystem (vie,
        // écosystème V2) catch up on the next frames, as after a long absence.
        qaAdvanceEcoDays: (days = 1) => { const n = Math.max(1, Math.min(30, Math.floor(days))), before = living?.vie.pop.days ?? null;
          seconds += n * 24 * freeRules.clock.realSecondsPerHour; return {days: n, popDaysBefore: before, hour: worldHour()}; },
        // ISLES-LOT-P (QA only): the affûts of the hunting grounds and the perches near the hunter, with their notches.
        perches: (radius = 2000) => { entaillesAutour(); return islesQaPerchesV1(entaillesPerchoirs.concat(entaillesChasse ?? []), actor, radius); },
        doorway: () => passDoorway(),
        // The networks V2 (lot M): the ways in, the passage within reach and the state below ground (recipe).
        souterrains: () => ({accesses: souterrainAccesses.length, near: souterrainPassage(), here: souterrainHere()}),
        // Forces an event of `events.forceable` from now (recipe).
        event: (id: string) => { if (living) { living.forcedEvents = {...living.forcedEvents, [id]: worldHour()}; realtime?.send({type: "event", id}); } },
        // The room of the hunt with others (recipe and tests).
        room: () => realtime && {code: realtime.code, id: hunterId, status: realtime.status, eldest: realtime.eldest(), hunters: realtime.hunters(), combat: roomCombat, pvp,
          remotes: realtime.remotes(performance.now()), mission: roomMission, chat: islesRoomChatViewV1(roomChat, performance.now())},
        say: (index: number) => say(index),
        // The boss of the Hale arc and the warmth of Frost Isle (recipe).
        boss: () => living?.boss ? {...living.boss, defeated: living.bossDefeated.slice(), choice: living.bossChoice} : null,
        heat: () => living ? {...living.heat} : null,
        // ISLES-LOT-AO (recipe): the final choice read even once the boss is gone, and the damage received by source.
        bossChoice: () => living ? {choice: living.bossChoice, defeated: living.bossDefeated.slice(), carriedAway: bossChoiceCarriedAway, deadFor: living.deadFor} : null,
        damageBy: (lost?: number) => ({ledger: structuredClone(damageLedger), shares: islesDamageSharesV1(damageLedger, lost ?? damageLedger.total)}),
        // The tile under a point of the archipelago (recipe: finding a shore, a wood).
        ground: (x: number, z: number) => { const t = archipelago?.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters)); return t ? {kind: t.kind, height: t.height, prop: t.prop ?? null, mark: (t as {mark?: number}).mark ?? 0} : null; },
        // The tide of the island under the hunter (recipe).
        tide: () => { const island = archipelago?.placeAt(actor.x, actor.z)?.islandId ?? null;
          return {island, ...islesTerrainTideStateV1(natureJson.tides as unknown as IslesTerrainTideRulesV1, island, worldHour())}; },
        events: () => living ? living.events.map(event => ({id: event.rule.id, from: event.from, to: event.to, forced: event.forced})) : [],
        /** ISLES-LOT-U (QA only): puts the nearest living people at the given offsets (metres) from the hunter, searching for him,
         * so that the world markers (« Fouille ») and the edge chevrons can be observed. Returns how many were placed. */
        qaSearchers: (offsets: [number, number][]) => { if (!living) return 0;
          const list = living.people.people.filter(p => !p.dead).sort((a, b) => Math.hypot(a.x - actor.x, a.z - actor.z) - Math.hypot(b.x - actor.x, b.z - actor.z));
          offsets.forEach(([dx, dz], i) => { const p = list[i]; if (!p) return; p.x = p.goalX = p.lastX = actor.x + dx; p.z = p.goalZ = p.lastZ = actor.z + dz;
            p.y = heightAtV1(map, ...tileAtV1(map, p.x, p.z)); p.state = "search"; p.mind = 600; p.timer = 600; });
          return Math.min(offsets.length, list.length); },
        calm: () => { if (living) { living.people = islesPeopleClearAlertV1(living.people, peopleRules); living.health = armor.maxHealth; living.deadFor = 0; } },
        living: () => living && {honor: living.honor, health: living.health, log: living.log, vehicles: living.vehicles, riding: living.riding, weather: living.weather, hour: worldHour(), stops: living.network.stops, lines: living.network.lines.map(l => ({id: l.id, kind: l.kind, vehicles: l.vehicles}))},
        vehiclesAt: (time: number, x: number, z: number, radius: number) => living ? islesVehiclesAtV1(living.network, time, {x, z, radius}) : [],
        clock: (to: number) => { worldClock.follow(to,seconds); },
        roomClock:()=>({simulationSeconds:seconds,worldSeconds:worldClock.worldSeconds(seconds)}),
        // ISLES-LOT-C (recipe): the conduct of the legendaries near the hunter and their memory of him.
        legendMind: () => ({state: structuredClone(legendMind), memory: structuredClone(worldProfile?.legendaryMemoryV1 ?? null), starts: {...legendStart}, persons: structuredClone(legendPersons)}),
        // ISLES-LOT-AF (QA): the tracks of the ecosystem near the hunter and the calibration of Wolf's syringe (recipe of lot AD).
        wolf: () => living ? {state: structuredClone(wolf), tracks: living.vie.tracks.tracks.filter(track => Math.hypot(track.x - actor.x, track.z - actor.z) < 400).map(track => ({id: track.id, species: track.species, x: track.x, z: track.z, wear: track.wear, lifeHours: track.lifeHours}))} : null,
        // ISLES-LOT-AF (QA): the crimes of the Boucher told so far and his conduct; `boucherCrimes(n)` sets the count told.
        boucher: () => ({crimes: structuredClone(worldProfile?.boucherCrimesV1 ?? null), conduct: structuredClone(legendConduct), person: structuredClone(living?.people.people.find(person => person.id === "leg:" + ISLES_BOUCHER_RULES_V1.id) ?? null)}),
        boucherCrimes: (count: number) => { if (worldProfile) { worldProfile.boucherCrimesV1 = {count, night: worldProfile.boucherCrimesV1?.night ?? -1}; worldDirty = true; } },
        // The next game day (from `fromDay`) when a legendary is met (recipe).
        legendaryDay: (id: string, fromDay: number) => {
          const list = livingJson.legendaries as unknown as IslesFaunaLegendaryV1[], index = list.findIndex(item => item.id === id);
          for (let day = fromDay; index >= 0 && day < fromDay + 200; day++) if (islesFaunaLegendaryDayV1(list[index], index, day, seed)) return day;
          return null;
        },
        // ISLES-LOT-T (recipe): puts a legendary of the islands in the world now, `meters` ahead of the hunter (its routine still
        // decides how it starts: at rest out of its hours). Returns where and how, or null (unknown, taken, no ground).
        forceLegendary: (id: string, meters = 40) => {
          if (!living || !worldProfile || !archipelago) return null;
          const legend = [...(livingJson.legendaries as unknown as IslesFaunaLegendaryV1[]), ...islandLegends].find(item => item.id === id);
          const spec = LEGEND_ROUTINES.legendaries[id], place = islesLegendaryPlaceV1(id, worldHour() % 24, worldProfile.legendaryMemoryV1, legend?.zone ?? "");
          const at = {x: actor.x + Math.sin(rotation) * meters, z: actor.z + Math.cos(rotation) * meters};
          if (legend) {
            living.fauna = {...living.fauna, animals: living.fauna.animals.filter(animal => animal.id !== "leg:" + id)};
            living.fauna = islesFaunaSpawnLegendaryV1(living.fauna, faunaRules, archipelago, legend, at);
            if (place.phase) legendStart = {...legendStart, [id]: place.phase}; else { const rest = {...legendStart}; delete rest[id]; legendStart = rest; }
            const animal = living.fauna.animals.find(item => item.id === "leg:" + id);
            return animal ? {id, kind: "animal", x: animal.x, z: animal.z, health: animal.health, maxHealth: animal.maxHealth, damage: animal.damage, place} : null;
          }
          const human = spec?.person ? islesLegendaryByIdV1(legendRulesJson as unknown as IslesLegendaryRulesV1, id) : undefined;
          if (!human || !spec?.person) return null;
          living.people = islesPeopleSpawnNamedV1({...living.people, people: living.people.people.filter(person => person.id !== "leg:" + id)}, living.eventPeopleRules, archipelago, {id: "leg:" + id, type: spec.person.type, x: at.x, z: at.z});
          living.people = {...living.people, people: living.people.people.map(person => person.id !== "leg:" + id ? person
            : {...person, label: human.name, health: Math.round(person.health * spec.person!.health), maxHealth: Math.round(person.maxHealth * spec.person!.health)})};
          const person = living.people.people.find(item => item.id === "leg:" + id);
          return person ? {id, kind: "person", x: person.x, z: person.z, health: person.health, maxHealth: person.maxHealth, place} : null;
        },
        cutaway: (enabled: boolean) => scene.setCutaway(enabled), project: (x: number, y: number, z: number) => scene.project(x, y, z),
        place: (x: number, z: number, y = 0) => {
          actor = {...actor, x, y, z, vx: 0, vy: 0, vz: 0};
          if (match) match.yautja.actor = actor;
          if (free) free.player.actor = actor;
        },
        advance: (secondsToRun: number) => { for (let i = 0; i < Math.round(secondsToRun / SIM_DT); i++) simulate(SIM_DT, false); },
        fieldcraft:()=>fieldcraft,fieldView:()=>islesFieldcraftViewV268(fieldcraft,fieldInput()),support:()=>support,reactions:()=>[...reactions.entries()],
        fieldCommand:(command:IslesFieldcraftCommandV268)=>pendingField.push(command),supportCommand:(command:IslesSupportCommandV268)=>pendingSupport.push(command),
        save: () => persist(),
        // The cordon of ARGOS and the siege of Ironhook (recipe).
        cordon: () => ({stage: cordonStage, own: cordonOwn, host: realtime?.status === "open" ? roomCordon.stage : null, island: cordonIsland, sabotage: sabotageNear, saved: worldProfile?.cordon ?? null,
          points: Object.fromEntries(Object.keys(cordonRules.sabotages).map(id => [id, sabotagePoint(id)])), closed: islesCordonClosedV1(cordonRules, cordonStage)}),
        cordonRefresh: () => cordonUpdate(text => { if (living) { living.log.push(text); if (living.log.length > 4) living.log.shift(); } }),
        siege: () => ({step: suite?.siege?.stage ?? -1, seconds: suite?.siege?.stageSeconds ?? 0, status: suite?.siege?.status ?? null, choppers: siegeChoppers.slice(), hunters: siegeHunters(), bossHealth: bossRules.bosses[siegeRules.boss.id]?.health,
          zones: Object.fromEntries(["I.1", "I.2", "I.3", "I.4"].map(id => [id, zoneAt(id)]))}),
        placeAt: (x: number, z: number) => archipelago?.placeAt(x, z) ?? null,
        // The Bible (islesBibleRuntimeV1): its runtime, an event or a command told to it, a patch of its state (QA recipe scripts/qa-isles-bible-v1.mjs).
        // The Bible suite (QA): its state, its last output and HUD, its save; commands of its panel; start the siege; teleport to a zone.
        suite: () => suite && {state: suite, out: suiteOut, shake: suiteShake.trauma, sets: suiteSetPieces.length, hud: suiteHudNow, save: islesBibleSuiteSaveV1(suite), quality: suiteQuality, shielded: [...suiteShielded],
          props: [...suiteProps.values()], marks: suiteMapMarks.slice(), siegeVehicles: suiteSiegeVehicles(), world: suiteWorld && {routes: suiteWorld.routes.length, points: suiteWorld.points.length,
            underground: suiteWorld.underground.map(place => place.id)}},
        suiteCommand: (command: IslesBibleSuiteCommandV1) => { suiteCommands.push(command); },
        // ISLES-FINITIONS-IA-HUD (QA): a radio line on air until null is given (then it fades out).
        suiteRadio: (text: string | null) => { if (suite) suite.radioLine = text ? {topic: "qa", text, until: Infinity} : null; },
        /** QA: a blow taken by the hunter, through the same path as the game's (health lost, then the shake reads it). */
        // Suite 2 (recipe): the season events and legendaries under way, where the hunter would rise; force a season and its strong time; fall.
        suite2: () => ({season: suite2SeasonForced ?? suite2SeasonNow().id, events: suite2Season.active.map(event => ({id: event.rule.id, standing: event.standing,
          phase: event.surge?.phase.id ?? null})), stops: [...suite2Season.stops], facets: suite2Season.facets.map(facet => facet.rule.id),
          legends: suite2Legends.map(legend => ({...legend, at: zoneAt(legend.zone)})), respawn: {...suite2Respawn}, lairs: suite2Lairs,
          flood: {zones: suite2Flood.zones, barriers: suite2Flood.barriers, cutRoads: suite2Flood.cutRoads}, saved: worldProfile?.suite2RespawnV1 ?? null}),
        suite2Season: (id: string | null, surge?: string) => { suite2SeasonForced = id; if (surge) suite2SeasonForcedAt = {...suite2SeasonForcedAt, [surge]: worldHour()}; },
        suite2Fall: () => { if (living && living.deadFor <= 0) living.health = 0; },
        /** QA (ISLES-FINITIONS-MONDE recipe): the nearest ordinary animal of `species` brought `offset` m east of a legendary, for a
         * side-by-side capture; without one near, an ordinary animal of the species is put there (id `qa:` + species). */
        suite2Beside: (legendId: string, species: string, offset: number) => {
          const leg = living?.fauna.animals.find(a => a.id === legendId);
          if (!leg || !living) return null;
          const other = living.fauna.animals.filter(a => a.species === species && !a.id.startsWith("leg:") && !a.dead && Math.hypot(a.x - leg.x, a.z - leg.z) < 200)
            .sort((a, b) => Math.hypot(a.x - leg.x, a.z - leg.z) - Math.hypot(b.x - leg.x, b.z - leg.z))[0];
          const placed = {...(other ?? {...leg, id: "qa:" + species, group: "qa:" + species, legendary: undefined, label: species}), x: leg.x + offset, y: leg.y, z: leg.z, yaw: leg.yaw};
          living.fauna = {...living.fauna, animals: [...living.fauna.animals.filter(a => a !== other && a.id !== placed.id), placed]};
          return {id: placed.id, ordinaryOfTheWorld: !!other};
        },
        hurtHunter: (damage: number) => { if (living && living.deadFor <= 0) { living.health = Math.max(1, living.health - damage); living.hurtAt = seconds; } },
        suitePanel: (open: boolean) => { setSuitePanelOpen(open); },
        suiteStartSiege: () => { if (suite) suite = startIslesBibleSuiteSiegeV1(suite, {hunters: siegeHunters()}); return suite?.siege?.status ?? null; },
        suiteOnboarding: (event: IslesOnboardingEventV1) => { suiteOnboardingEvents.push(event); },
        /** QA: the cabin of K1 under way at share `t` of its line (ISLES-BIBLE-SUITE, capture of the cabin mid-span). */
        cableAt: (t: number) => { cable = {...cable, t: Math.min(1, Math.max(0, t)), dwell: 0, stop: 0}; },
        bible: () => bible && {runtime: bible, gray, contam, grayHud, view: islesBibleViewV1(bible, {nowMs: Date.now(), worldSeconds: worldClock.worldSeconds(seconds)}), cling, swim, grapple, cable,
          cablePose: cableLine ? islesStoryCabinPoseV2(cableRules, cable, cableLine) : null, cableLine, cablePylons: cableRoute?.pylons ?? []},
        bibleEvent: (event: IslesStoryEventV2) => { bibleEvents.push(event); },
        bibleCommand: (command: IslesBibleCommandV1) => { bibleCommands.push(command); },
        /** Grayhaven for the browser recipe: the campaign, the duel, the beasts, the gauge and the scrambled biomask. */
        grayhaven: () => ({phase: gray.phase, mission: gray.mission, flags: gray.flags, sentence: gray.sentence, judgement: gray.judgement, mara: grayMara && {status: grayMara.status, health: grayMara.boss.health,
          phase: grayMara.boss.phase, countdown: grayMara.countdown, parts: grayMara.boss.parts, x: grayMara.boss.x, z: grayMara.boss.z}, choice: grayChoice, beasts: grayBeasts.map(beast => ({id: beast.id, mode: beast.mode, health: beast.health, x: beast.x, z: beast.z, den: beast.den})),
          gauge: contam.gauge, tiers: contam.tiers, scramble: grayScramble, scrambled: grayScrambled, blind: grayBlind, vision,
          tileAt: (x: number, z: number) => archipelago ? archipelago.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters)) : null}),
        grayPatch: (patch: {mission?: {id: string; step: number}; phase?: "active" | "judgement"; gauge?: number; maraHit?: {damage: number; weapon: "blade" | "plasma"; target?: string}; beastHit?: {id: string; damage: number; blade?: boolean}}) => {
          if (patch.mission) gray = {...gray, phase: "active", mission: {...gray.mission, id: patch.mission.id, step: patch.mission.step, seconds: 0, anchor: null}, stepAt: [0], clock: 0};
          if (patch.phase === "judgement") gray = {...gray, phase: "judgement", mission: {...gray.mission, id: null, step: 0}, judgement: {beat: -1, seconds: 0, awaiting: false}};
          if (patch.gauge !== undefined) contam = {...contam, gauge: patch.gauge};
          if (patch.maraHit) qaMaraHits.push(patch.maraHit);
          if (patch.beastHit) grayBeastHits.push({blade: false, ...patch.beastHit});
        },
        biblePatch: (patch: Partial<NonNullable<typeof bible>>) => { if (bible) bible = {...bible, ...patch}; },
        // QA (lot J): the game over screen and the AI multipliers read by the people and the fauna.
        gameOver: () => gameOver && {...islesGameOverViewV1(gameOver, gameOverRules), seconds: gameOver.seconds},
        aiMultipliers: () => aiMultipliers(),
        // QA (lot I): the fault of an unarmed kill as the kill writes it (its loss of honour at the blow, then the graduated code).
        honorFault: (witnesses = 1) => { bibleFaults.push({kind: "unarmed-kill", witnesses, place: placeLabel()});
          if (living && worldProfile) { living.honor += peopleRules.code.faultHonor; worldProfile.honor = Math.max(0, worldProfile.honor + peopleRules.code.faultHonor); worldDirty = true; } },
        bossHit: (damage: number, weapon: "blade" | "plasma" = "blade") => { qaBossHits.push({damage, weapon, target: "body"}); },
        annexActors: () => annexActors.map(item => ({...item})),
        // The ground as the hunter walks it (the streamed map, with the places of the Bible), near him only.
        mapTileAt: (x: number, z: number) => { const [tx, tz] = tileAtV1(map, x, z); return {kind: kindAtV1(map, tx, tz), height: heightAtV1(map, tx, tz)}; },
        annexHit: (id: string, damage: number, blade = false) => { annexHits.push({id, damage, blade}); },
        profilePatch: (patch: Partial<IslesProfileV1>) => { if (worldProfile) Object.assign(worldProfile, patch); },
        // ISLES-LOT-S (QA only): a worthy kill told to the hunt of the archipelago on the next frame (contracts of the day, bounty
        // claimed when `person` is `prime:<id>`), as a kill in the world is; the game clock gives night and dawn or dusk.
        qaHuntKill: (kill: {target: string; weapon?: "blade" | "plasma"; seen?: boolean; person?: string}) => {
          qaHuntKills.push({target: kill.target, weapon: kill.weapon ?? "plasma", seen: kill.seen ?? false, person: kill.person}); },
        // Mode « Infestation » (scripts/qa-isles-infestation-v1.mjs): the game, its HUD, and fast play without drawing.
        forceInfestationEvent: () => { qaForceInfestationEvent = true; infestationRollAt = -Infinity; },
        infestationEvent: () => infestation && infestationEvent ? {eggs: infestationEvent.eggs, capped: infestationEvent.capped, island: infestation.settings.islandId,
          seeder: {...infestation.game.core.seeder}, eggsOnIsland: infestation.game.core.eggs.length, outcome: infestation.game.core.outcome} : null,
        // The menu game, captured as it was when the hooks were made (the free-hunt event has its own hook above).
        infestation: infestation ? ((infestation: IslesInfestationSessionV1) => ({
          kind: "infestation",
          hud: () => islesInfestationHudV1(infestation, {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z}),
          state: () => ({seeder: {...infestation.game.core.seeder}, eggs: infestation.game.core.eggs.map(egg => ({...egg})), parasites: infestation.game.core.parasites.map(item => ({...item})),
            creatures: infestation.game.core.creatures.map(item => ({id: item.id, stage: item.stage, x: item.x, z: item.z, hostSpecies: item.hostSpecies, form: infestation.game.forms[item.id]?.form ?? null})),
            carriers: infestation.game.core.carriers.map(item => ({...item})), hives: infestation.game.hive.hives.map(hive => ({id: hive.id, alive: hive.alive, kind: hive.kind, x: hive.site.x, z: hive.site.z})),
            outcome: infestation.game.core.outcome, exits: infestation.island.exits.length, time: infestation.game.core.time}),
          view: () => islesInfestationViewV1(infestation, actor),
          // Puts the hunter on the dry ground nearest to a point.
          goto: (x: number, z: number) => { const to = landing(x, z); inside = null; actor = createIslesActorV1(map, to.x, to.z, cloak); return {x: to.x, z: to.z, y: actor.y}; },
          audio: () => infestationAudio?.report() ?? null,
          // Runs the game alone for `secondsToRun` (the scene is not stepped): the hunter stays where he is.
          // `safe`: the hunter is not a host nor a target meanwhile (long runs of the recipe).
          fast: (secondsToRun: number, step = 0.5, safe = false) => { for (let t = 0; t < secondsToRun && !infestation.game.core.outcome; t += step)
            stepIslesInfestationSessionV1(infestation, step, {hunter: {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z, facing: actor.facing, alive: !safe}, live: []}); return infestation.game.core.time; },
          // Frees the hunter (a parasite torn off, no larva) and strikes what is near him, the queens excepted.
          clearNear: (radius: number) => { const core = infestation.game.core;
            for (const item of core.parasites) if (item.targetId === INFESTATION_HUNTER_ID) { item.state = "stunned"; item.timer = 2; item.targetId = null; item.targetHunter = false; }
            core.carriers = core.carriers.filter(item => !(item.hunter && item.hostId === INFESTATION_HUNTER_ID));
            for (const target of islesInfestationTargetsV1(infestation, actor, radius)) if (target.kind !== "queen")
              islesInfestationStrikeV1(infestation, target.id, 1e6, {weaponId: "plasma-caster", contact: "projectile", distance: 20}); },
          spawnEgg: (x: number, z: number) => { infestation.game.core.eggs.push({id: "oeuf-qa-" + infestation.game.core.eggs.length, x, z, health: 30, state: "dormant", timer: 0, lay: 0}); },
          // Strikes everything of the infestation (QA of the end of a game) and empties the seeder.
          purge: () => { const core = infestation.game.core; core.seeder.reserve = 0; core.seeder.phase = "gone";
            for (let i = 0; i < 40; i++) for (const target of islesInfestationTargetsV1(infestation, actor, Infinity)) islesInfestationStrikeV1(infestation, target.id, 1e6, {weaponId: "plasma-caster", contact: "projectile", distance: 50});
            for (const carrier of [...core.carriers]) if (!carrier.hunter) islesInfestationActV1(infestation, {id: INFESTATION_HUNTER_ID, x: carrier.x, z: carrier.z, alive: true}, false);
            for (const hive of infestation.game.hive.hives) for (const cocoon of [...hive.cocoons]) islesInfestationActV1(infestation, {id: INFESTATION_HUNTER_ID, x: cocoon.x, z: cocoon.z, alive: true}, false);
            return islesInfestationHudV1(infestation, {id: INFESTATION_HUNTER_ID, x: actor.x, z: actor.z}).count.total; },
          // In a room (scripts/qa-isles-infestation-room-v1.mjs): the link, a blow as the weapons send it, an adult near the hunter (host).
          room: () => infestationRoom && {...infestationRoom.debug(), host: infestationRoomHost, leading: infestationRoom.leading(), notice: infestationRoom.notice(),
            world: infestationRoom.world() && {seq: infestationRoom.world()!.seq, bodies: infestationRoom.world()!.bodies.length, targets: infestationRoom.world()!.targets.map(t => ({id: t.i, x: t.x, z: t.z, hp: t.hp}))},
            actor: {x: actor.x, z: actor.z}, health: living?.health ?? 0},
          roomStrike: (target: string, damage: number) => { if (!infestationRoom) return false;
            if (infestationRoomClient()) { infestationRoom.strike(target, damage, {weapon: "wristblades", contact: "blade", distance: 2}); return true; }
            const struck = islesInfestationStrikeV1(infestation, target, damage, {weaponId: "wristblades", contact: "blade", distance: 2});
            infestationRoom.strike(target, damage, {weapon: "wristblades", contact: "blade", distance: 2}, struck.events); return true; },
          spawnAdult: (x: number, z: number) => infestationSpawnCreatureV1(infestation.game.core, {hostSpecies: "touriste", hostKind: "humain", stage: "adulte", x, z}).id,
          moveTo: (x: number, z: number) => { const to = landing(x, z); actor = createIslesActorV1(map, to.x, to.z, cloak); return {x: actor.x, z: actor.z}; },
        }))(infestation) : null,
      };
    }
    return () => {
      stopped = true;
      souterrainFade?.remove();
      onRemoteChange=()=>{};
      prepareAtRack.current = () => {};
      window.clearTimeout(mapTimer);
      localHandshakeV277?.dispose();
      frameSchedulerV277.dispose();
      observer.disconnect();
      pauseRef.current=()=>{};commandRef.current=()=>{};biomaskCommandRef.current=()=>{};reconCommandRef.current=()=>{};clearIslesWeaponStatusesV284(weaponStatuses);stopNetworkVocal();stopNetworkBiomaskSfx();remoteAudio.dispose();remoteMaskAudio.dispose();localGroundMaskAudio.dispose();vocals.dispose();audio.dispose();maskOptics.clear();
      presentationRef.current=()=>{};lockPointerRef.current=()=>{};fpsHeldObjectRef.current=()=>{};fpsImages.clear();fpsHud=null;fpsHands=null;fpsTargetingPose=null;
      if(document.pointerLockElement===canvas)document.exitPointerLock();
      document.removeEventListener("visibilitychange",visibility);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerdown", gesture);
      canvas.removeEventListener("pointerdown",pointerDown);window.removeEventListener("pointermove",pointerMove);window.removeEventListener("pointerup",pointerUp);canvas.removeEventListener("pointercancel",pointerUp);canvas.removeEventListener("contextmenu",contextMenu);
      document.removeEventListener("pointerlockchange",pointerLockChange);
      sound.dispose();
      if(!discardExitSaveRef.current)persist();
      discardExitSaveRef.current=false;
      saveBeforeExitRef.current=()=>true;
      realtime?.close();localNet?.close();remoteHunters.clear();
      scene.dispose();
      delete window.__islesV1;
    };
}

/** Saved progress of the free hunt, shown on the hub. */
function profileSummary(profile: IslesProfileV1): string {
  const level = islesReputationV1(profile, freeRules.reputation);
  return "Réputation " + level + " · honneur " + Math.round(profile.honor) + " · " + profile.trophies.length + " trophée(s) au repaire · " +
    recoveredAltarCount(profile.fragments) + "/" + altarFragments.length + " fragments" + (profile.missions["I-MP-01"] ? " · L’appât réussie" : "");
}

interface IslesModeProps {
  /** Client-only transport seam; normal play uses the configured Realtime socket. */
  roomSocket?:(url:string)=>IslesSocketV1;
  /** Existing test-island service, accepted only on loopback and only for view mode. */
  localRoom?:{url:string;name:string};
  hunter?:IslesHunterLoadoutV268;
  onExit: () => void;
  readProfileStorage?: () => IslesStorageV1 | null;
  embedded?: boolean;
  initialSeed?: number;
  /** Saved volumes of the campaign (save.settings: masterVolume, musicVolume, effectsVolume). */
  audioSettings?: IslesAudioMixV1;
}

const randomSeed = () => 1 + Math.floor(Math.random() * 99999);

/** Hub of the mode, then the chosen prototype. */
export default function IslesModeV1({onExit, readProfileStorage = storage, embedded = false, initialSeed, audioSettings, hunter:providedHunter, roomSocket, localRoom}: IslesModeProps) {
  const [hunter]=useState(()=>providedHunter??islesHunterLoadoutV268(defaultSave()));
  const [play, setPlay] = useState<{kind: PlayKind; seed: number; reverseMap?: string; training?: string; room?: IslesRoomV1; infestation?: IslesInfestationPlayV1} | null>(null);
  const [reverseMap, setReverseMap] = useState(reverseMaps.order[0]);
  const reverseChoice = reverseMapDefV1(reverseMaps, reverseMap);
  const [hunterName, setHunterName] = useState("Chasseur");
  const [roomCode, setRoomCode] = useState("");
  const joinCode = islesRoomCodeParseV1(roomCode);
  const [friendlyFire, setFriendlyFire] = useState(false);
  const [roomMode, setRoomMode] = useState<IslesBibleModeIdV1 | "">("");
  const [roomPlayMode, setRoomPlayMode] = useState<IslesRoomModeIdV1>(roomModesRules.defaultMode);
  const [board, setBoard] = useState<IslesLeaderboardBoardV1 | null>(null);
  const startRoom = (code: string, create = false) => setPlay({kind: "world", seed: islesRoomSeedV1(code), room: {code, name: hunterName.trim() || "Chasseur",
    ...(create ? {friendlyFire, roomMode: roomPlayMode, ...(roomMode ? {mode: roomMode} : {})} : {})}});
  const [seed, setSeed] = useState(() => initialSeed ?? randomSeed());
  const [summary, setSummary] = useState("");
  const [savedProfile, setSavedProfile] = useState<IslesProfileV1 | null>(null);
  const [infestationSaved, setInfestationSaved] = useState<IslesInfestationSavedSummaryV1 | null>(null);
  const [noteMode, setNoteMode] = useState<IslesNoteModeSettingsV1 | null>(null);
  useEffect(() => {
    if (play) return;
    const {profile, warning} = loadIslesProfileV1(readProfileStorage());
    queueMicrotask(() => { setSummary(warning ?? profileSummary(profile)); setSavedProfile(profile); });
    void localLeaderboard().read(seasonKeyNow()).then(setBoard);
    // The game of Infestation under way, if any, for its card.
    const saved = islesInfestationSaveResumableV1(profile.infestationV1) ? profile.infestationV1 : null;
    queueMicrotask(() => setInfestationSaved(saved ? {islandId: saved.islandId, islandName: infestationIslands.find(item => item.id === saved.islandId)?.name ?? saved.islandId,
      difficulty: saved.settings.difficulty, minutes: Math.floor((Number((saved.game as {core?: {time?: number}}).core?.time) || 0) / 60)} : null));
  }, [play, readProfileStorage]);
  if (noteMode) return <IslesNoteModePlayV1 settings={noteMode} seed={seed} world={noteModeWorldV1} onQuit={() => { setNoteMode(null); if (initialSeed === undefined) setSeed(randomSeed()); }}/>;
  if (play) return <IslesPlayV1 {...play} hunter={hunter} roomSocket={roomSocket} localRoom={localRoom} readProfileStorage={readProfileStorage} embedded={embedded} audioSettings={audioSettings} onQuit={() => {
    setPlay(null);
    if (initialSeed === undefined) setSeed(randomSeed());
  }} />;
  return <section className={embedded ? `${styles.hub} ${styles.embeddedHub}` : styles.hub}
    aria-labelledby="isles-title" data-isles-hub-v1="true">
    <header>
      <p className={styles.eyebrow}>Mode de jeu · prototype</p>
      <h2 id="isles-title">The Isles</h2>
      <p>Un archipel du présent, en vue isométrique. Ce mode n’a aucun effet sur la campagne. Votre apparence et votre équipement courants vous accompagnent ; les ressources de terrain sont propres à cette expédition.</p>
      <button type="button" className={styles.back} onClick={onExit}>{embedded ? "Retour aux essais" : "Retour au menu"}</button>
    </header>
    <div className={styles.cards}>
      <article>
        <h3>Verdant · chasse libre</h3>
        <p>Une île de 2 km : autel, fleuve et chutes, camp des braconniers, fouilles, piste cachée, village. Contrats de l’autel, prime du Prédicateur, Roi-de-Verdant les nuits sans lune, mission « L’appât », épreuve de la canopée, fragments. Rapportez vos trophées au repaire.</p>
        <p className={styles.warning} data-isles-profile>{summary}</p>
        <button type="button" data-isles-start="free" onClick={() => setPlay({kind: "free", seed})}>Partir sur Verdant</button>
      </article>
      <article>
        <h3>L’archipel entier</h3>
        <p>Les quatorze îles à l’échelle réelle : 48 × 49 km, chargés en continu autour du chasseur. Côtes naturelles, climats du nord polaire au sud tropical, métropole de Calder, volcan d’Ember, atolls des Shallows. Chasse libre sur toutes les îles : contrats du jour gravés à l’autel de Verdant et aux repaires, primes, trophées à rapporter. Carte et voyage en vaisseau avec <kbd>M</kbd>.</p>
        <button type="button" data-isles-start="world" onClick={() => setPlay({kind: "world", seed})}>Explorer l’archipel</button>
      </article>
      <IslesInfestationCardV1 islands={infestationIslands} saved={infestationSaved}
        onStart={(settings, resume) => setPlay({kind: "infestation", seed, infestation: {settings: resume && infestationSaved ? {...settings, islandId: infestationSaved.islandId} : settings, resume}})}
        onRoom={settings => { const code = joinCode ?? islesRoomCodeV1(Math.random);
          setPlay({kind: "infestation", seed: islesRoomSeedV1(code), room: {code, name: hunterName.trim() || "Chasseur"}, infestation: {settings, resume: false}}); }}
        roomCode={joinCode}/>
      <IslesNoteModesCardV1 islands={infestationIslands} onStart={settings => setNoteMode({...settings, name: hunterName})}/>
      <article data-isles-room-card>
        <h3>À plusieurs dans l’archipel</h3>
        <p>De 2 à 6 chasseurs dans le même archipel. Créez une salle et donnez son code à vos compagnons. Le code fixe le monde ; le premier entré donne l’heure. Les morts sont partagées. Honneur et trophées restent à chacun. Le tir ami est un réglage de la salle, fermé par défaut : seuls un Bad Blood et un duel restent permis.</p>
        <label>Votre nom <input type="text" maxLength={24} value={hunterName} data-isles-room-name onChange={event => setHunterName(event.target.value)} /></label>
        <label><input type="checkbox" checked={friendlyFire} data-isles-room-ff onChange={event => setFriendlyFire(event.target.checked)} /> Tir ami dans la salle créée</label>
        <label>Mode de la salle <select value={roomPlayMode} data-isles-room-play-mode onChange={event => setRoomPlayMode(normalizeIslesRoomModeV1(event.target.value, roomModesRules))}>
          {(Object.keys(roomModesRules.modes) as IslesRoomModeIdV1[]).map(id => <option key={id} value={id}>{roomModesRules.modes[id].label}</option>)}
        </select></label>
        <p data-isles-room-play-rule>{roomModesRules.modes[roomPlayMode].rule}</p>
        <label>Mode de la Bible <select value={roomMode} data-isles-room-mode onChange={event => setRoomMode(event.target.value as IslesBibleModeIdV1 | "")}>
          <option value="">Chasse libre</option>
          {(Object.keys(bibleModes.modes) as IslesBibleModeIdV1[]).map(id => <option key={id} value={id}>{bibleModes.modes[id].label}</option>)}
        </select></label>
        <button type="button" data-isles-room-create onClick={() => startRoom(islesRoomCodeV1(Math.random), true)}><IslesHudGlyph icon="room-create"/> Créer une salle</button>
        <label>Code de la salle <input type="text" maxLength={8} value={roomCode} data-isles-room-code placeholder="ex. K7M2QX" onChange={event => setRoomCode(event.target.value.toUpperCase())} /></label>
        <button type="button" data-isles-room-join disabled={!joinCode} onClick={() => joinCode && startRoom(joinCode)}><IslesHudGlyph icon="room-join"/> Rejoindre</button>
      </article>
      <article data-isles-bible-modes>
        <h3>Modes de la Bible · à plusieurs</h3>
        <ul>{(Object.keys(bibleModes.modes) as IslesBibleModeIdV1[]).map(id => { const mode = bibleModes.modes[id];
          return <li key={id} data-isles-bible-mode-card={id}><b>{mode.label}</b> · {mode.players[0]} à {mode.players[1]} chasseurs · {mode.minutes[0] === mode.minutes[1] ? mode.minutes[0] : mode.minutes[0] + " à " + mode.minutes[1]} min
            · réputation {mode.reputation}{mode.pvp ? "" : " · coopératif"}. {mode.rule}</li>; })}</ul>
        <p>Choisissez le mode en créant une salle (carte « À plusieurs ») ; la partie commence quand assez de chasseurs l’ont rejointe.</p>
        <h3>Classement de la saison · cet appareil</h3>
        {board && board.entries.length ? <ol data-isles-leaderboard>{board.entries.slice(0, 5).map(entry => <li key={entry.playerId}>{entry.name} · {entry.score}</li>)}</ol>
          : <p data-isles-leaderboard>Aucune partie classée sur cet appareil pour cette saison.</p>}
      </article>
      <article>
        <h3>Prototype de vue</h3>
        <p>Île de test : course, saut, escalade des falaises, arbres et murs, nage, camouflage. Caméra isométrique à 35°, 4 rotations, 3 zooms, anticipation à la course et découpe du décor devant le chasseur.</p>
        <button type="button" data-isles-start="view" onClick={() => setPlay({kind: "view", seed})}>Explorer l’île de test</button>
      </article>
      <article>
        <h3>Chasse inversée</h3>
        <p>Vous êtes le Yautja. Cinq humains pilotés par l’IA cherchent les trois pièces de leur sortie, appellent l’extraction et tentent de fuir en 15 minutes. Code d’honneur appliqué.</p>
        <div className={styles.mapChoice} role="radiogroup" aria-label="Carte de la Chasse inversée" data-isles-reverse-maps>
          {reverseMapListV1(reverseMaps).map(def => <button key={def.id} type="button" role="radio" aria-checked={def.id === reverseChoice.id}
            data-isles-reverse-choice={def.id} onClick={() => setReverseMap(def.id)}>{def.title}</button>)}
        </div>
        <p data-isles-reverse-summary>{reverseChoice.summary}</p>
        <p className={styles.mapNote}>{reverseChoice.particularity}</p>
        <label>Graine de la partie <input type="number" min={1} max={99999} value={seed} onChange={event => setSeed(Math.max(1, Math.min(99999, Number(event.target.value) || 1)))} /></label>
        <button type="button" data-isles-start="reverse" onClick={() => setPlay({kind: "reverse", seed, reverseMap: reverseChoice.id})}><IslesHudGlyph icon="hunt-hunter"/> Lancer la chasse sur {reverseChoice.island}</button>
        <p className={styles.mapNote} data-isles-training-lead><b>{ISLES_REVERSE_TRAINING_HOST_RULES_V1.menu.title}</b> · {ISLES_REVERSE_TRAINING_HOST_RULES_V1.menu.lead}</p>
        {islesReverseTrainingChoicesV1().map(choice => <button key={choice.id} type="button" data-isles-start-training={choice.id} title={choice.summary}
          onClick={() => setPlay({kind: "reverse", seed, reverseMap: reverseChoice.id, training: choice.id})}>{choice.label}</button>)}
      </article>
    </div>
    {savedProfile && <IslesProfileAtlas profile={savedProfile}/>}
    <IslesSeasonAtlas/>
  </section>;
}
