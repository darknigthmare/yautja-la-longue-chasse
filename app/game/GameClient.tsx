"use client";
import { mimicryCapturedGoalsV276 } from "./systems/mimicryCapturedGoalsV276";
import { retainUnchangedSaveReferencesV276 } from "./systems/mimicrySaveReferencesV276";
import { createMimicryProfileV276 } from "./systems/mimicryProfileV276";
import type { MimicryProgramV275 } from "./systems/mimicryProgramV275";
import { availableMimicryClipsV275 } from "./systems/mimicryTrapsV275";
import { HuntFieldAudioProviderV275 } from "./HuntFieldAudioContextV275";
import { PlanetaryClockContextV1 } from './PlanetaryClockContextV1';
import { usePlanetaryClockV1 } from './usePlanetaryClockV1';
import { readPlanetaryClockV1, type PlanetaryClockV1 } from './systems/planetaryClockV1';
import { checkpointPlanetaryExpeditionV1, settlePlanetaryExpeditionV1,
  type PlanetaryExpeditionRouteIdV1 } from './systems/planetaryExpeditionV1';
import { checkpointPlanetaryExpeditionV2, settlePlanetaryExpeditionV2 } from './systems/planetaryExpeditionV2';
import { checkpointPlanetaryExpeditionV3, settlePlanetaryExpeditionV3 } from './systems/planetaryExpeditionV3';
import { beginPlanetaryExpeditionV4, checkpointPlanetaryExpeditionV4, settlePlanetaryExpeditionV4 } from './systems/planetaryExpeditionV4';
import type { PlanetaryDepartureOptionsV2 } from './PlanetaryExpeditionV1';
import { planetaryExpeditionAccessV1, planetaryDepartureConditionsV1,
  type PlanetaryExpeditionApproachV1 } from './systems/planetaryCampaignV1';
import { commitPlanetaryWriteV1, type PlanetaryWriteStateV1 } from './systems/planetaryPersistenceV1';
import { preparePlanetaryCampCargoDepartureV1, settlePlanetaryCampCargoV1, transferPlanetaryCampCargoV1,
  type PlanetaryCampCargoCommandV1 } from './systems/planetaryCampCargoV1';
import { inspectPlayerProstheticsV1, playerProstheticsEffectsV1, playerProstheticsSavePatchV1, settlePlayerProstheticsHuntV1, transactPlayerProstheticsV1, type PlayerProstheticsCommandV1, type PlayerWorkshopPresenceV1 } from "./systems/playerProstheticsV1";
import { playerHomeworldWorkshopPresenceV1, playerShipWorkshopPresenceV1, type PlayerMedicalStationObserverV1 } from "./systems/playerProstheticsAccessV1";
import PlayerMedicalReturnNoticeV1 from "./PlayerMedicalReturnNoticeV1";
import { playerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import { hunterBiomaskIdentityV2 } from "./systems/biomaskIdentityV2";
import type { ReserveCaptureBiomaskReconcileCommandV4 } from './systems/biomaskReserveReconciliationV4';
import { homeworldBiomaskWorkshopPresenceV2, shipBiomaskWorkshopPresenceV2,
  type BiomaskWorkshopObserverV2, type BiomaskWorkshopPresenceV2 } from "./systems/biomaskWorkshopAccessV2";
import { applyBiomaskWorkshopV2, initializeBiomaskCampaignV2, registerBiomaskPieceV2,
  type BiomaskFlightV2, type BiomaskSortieReportV2, type BiomaskWorkshopCommandV2,
  type BiomaskWorkshopContextV2 } from "./systems/biomaskCampaignV2";
import { prepareCampaignBiomaskV2, readCampaignBiomaskFlightV2, recordCampaignBiomaskCheckpointV2,
  settleCampaignBiomaskV2, abandonCampaignBiomaskV2, forfeitCampaignBiomaskV2 } from "./biomaskCampaignBridgeV2";
import { huntCargoWasExtractedV1 } from "./systems/huntRetreatV1";
import { preySectorLabelR4 } from "./systems/huntPreyIntersectorR4";
import { PIT_CAREER_RULES_VERSION, settlePitCareerWin } from "./systems/pitCampaignCareerSave";
import ProducedArsenalSection from "./ProducedArsenalSection";
import WeaponCraftPanelV1 from "./WeaponCraftPanelV1";
import { forgeWeaponCraftV1, type CraftBranchV1 } from "./systems/weaponCraftV1";
import { badlandsNativeReportSavePatchV1 } from "./systems/badlandsNativeProgressV1";
import { amengiMemoryUnlockedV1, amengiNextRunIdV1, beginAmengiMissionV1 } from "./systems/amengiCampaignV1";
import { amengiPlayerReturnPatchV1 } from "./systems/amengiPlayerMedicalV1";
import { atBadlandsDesertThresholdV1, badlandsBaseDepartureRefusalV1, badlandsEquipmentEraV1, BADLANDS_NATIVE_ARSENAL_IDS_V1 } from "./systems/badlandsBaseIntegrationV1";
import { equipProducedArsenal, producedArsenalById, producedArsenalVisualFor, selectedProducedArsenal, type ProducedArsenalVisual } from "./producedArsenal";
import { LastLooksContext } from "./LastLooksContext";
import { advanceLook, type LookChange } from "./systems/lastLooks";
import stationStyles from "./StationReadouts.module.css";
import {importWarHeroHunterV116} from "./systems/clanWarHeroContractV116";
import { applyResidenceActionV149, emptyResidenceV149, houseForBuildingV149, houseV149, isFutureResidenceV149, normalizeResidenceV149, recordResidenceFieldEventV149, type ResidenceActionV149 } from "./systems/residenceV149";
import ResidencePanelV149 from "./ResidencePanelV149";
import { residenceTrophiesR2M038 } from "./systems/trophyIntroductionR2M038";
import { originEndingV170 } from "./systems/originEndingsV170";
import {
  advanceLegacyDepartureR2, advanceLegacyFinaleR2, legacyClanShipReadoutR2, legacyClanShipSiteR2,
  legacyDepartureStatusR2, legacyHaltReadoutR2, legacyHaltSiteR2,
  legacyOriginEndingR2, legacyPersonalShipReadoutR2, legacyResidenceSiteR2,
  legacySceneRefusalR2, legacyShipSiteR2,
  type LegacyCommandR2, type LegacySceneR2, type LegacySiteR2,
} from "./systems/legacyFinaleR2";
import ResidenceLifePanelV150 from "./ResidenceLifePanelV150";
import OriginTransitionPanelV151 from "./OriginTransitionPanelV151";
import OriginTrophyTransitionPanelV157, { type OriginTrophyActionV157 } from "./OriginTrophyTransitionPanelV157";
import { trophyTransitionStepV157 } from "./systems/originTrophyV157";
import HouseScenesPanelV154 from "./HouseScenesPanelV154";
import { emptyResidenceScenesV154, guestsAtHouseV154, isFutureResidenceScenesV154, normalizeResidenceScenesV154, type SceneActionV154 } from "./systems/residenceScenesV154";
import PathMissionPanelV158 from "./PathMissionPanelV158";
import HouseMaterialsPanelV158 from "./HouseMaterialsPanelV158";
import OriginEndingPanelV170, { type OriginEndingActionV170 } from "./OriginEndingPanelV170";
import { confirmEndingV170, examineEndingV170 } from "./systems/originEndingsV170";
import { applyTrainingYardO6, type TrainingYardOrderO6 } from "./systems/originTrainingYardO6";
import { applyContinuationO6, isContinuationOrderO6, type ContinuationOrderO6 } from "./systems/originContinuationO6";
import { isDepartureOrderO6, type DepartureOrderO6 } from "./systems/originDepartureO6";
import { applySoloReturnO6, isSoloReturnOrderO6, type SoloReturnOrderO6 } from "./systems/originSoloReturnO6";
import { firstShockActiveO6, type FirstShockOrderO6 } from "./systems/originFirstShockO6";
import { activeCohortRaceO6, advanceFirstShockIntoCohortO6, canStartCohortRaceO6, playCohortRaceO6, startCohortRaceO6, type CohortRaceOrderO6 } from "./systems/originCohortRaceO6";
import type { TownBellRecordO6 } from "./systems/originTownBellO6";
import { activeRivalRaceO6, playRivalRaceO6, type RivalRaceOrderO6, type RivalRaceRecordO6 } from "./systems/originRivalRaceO6";
import { activeLittleTrailO6, playLittleTrailO6, type LittleTrailRecordO6 } from "./systems/originLittleTrailO6";
import type { LittleTrailCueO6, LittleTrailOrderO6 } from "./systems/littleTrailRouteO6";
import type { TwilightReturnRecordO6 } from "./systems/originTwilightReturnO6";
import type { HorizonsRecordO6 } from "./systems/originHorizonsO6";
import { applyPathMissionActionV158, applySceneActionWithStockV158, buyMaterialV158, emptyPathObjectsV158, heldPathOriginalIdsV158, isFuturePathObjectsV158, normalizePathObjectsV158, trophyChooseWithOriginalsV158, type PathMissionActionV158, type PathPlaceContextV158 } from "./systems/pathObjectsV158";
import { houseTransitionChooseV151, houseTransitionStepV151, isFutureOriginV151, originOfSaveV151 } from "./systems/originsV151";
import OriginCompanionsPanelO6M27, { type O6M27ActionV217 } from "./OriginCompanionsPanelO6M27";
import { o6M27ChooseV217, o6M27StepV217 } from "./systems/originCompanionsO6M27";
import { rankAtLeastV149 } from "./systems/residenceV149";
import OriginProloguePanelV219 from "./OriginProloguePanelV219";
import { recordPrologueV219, type PrologueRunV219 } from "./systems/originProloguesV219";
import { emptyResidenceLifeV150, guestsInSceneV150, inspectThresholdMarkV150, inviteGuestV150, isFutureResidenceLifeV150, normalizeResidenceLifeV150, readReminderV150, settleResidenceLifeV150 } from "./systems/residenceLifeV150";
import { actMobility, mobilityTrophyHallSlots, type MobilityCommand } from "./systems/mobility/ledger";
import {
  advanceHeritageLineageV152, heritageFieldRouteV152, moveHeritageWeaponV152, normalizeHeritageV152,
  recordHeritageFieldV152, sealHeritageTestamentV152, type HeritageFieldReadingV152, type HeritageLineageAttemptV152,
} from "./systems/heritageV152";
import HeritagePanelV152, { type HeritageActionV152 } from "./HeritagePanelV152";
import { closeHardcoreChronicleV155, hardcoreStatusV155, recordHardcoreDeathV155 } from "./systems/hardcoreV155";
import HardcoreChroniclePanelV155, { type HardcoreCloseChoiceV155 } from "./HardcoreChroniclePanelV155";
import { blackGodStatusV162, recordBlackGodTrialV162, sacrificeBlackGodV162, type BlackGodTrialRunV162 } from "./systems/blackGodV162";
import { exileChronicleClosedV1 } from "./systems/exileFinaleStateV1";
import { actExileFinaleV1, type ExileFinaleCommandV1 } from "./systems/exileFinaleV1";
import ExileFinaleV1, { ExileChronicleClosedV1 } from "./ExileFinaleV1";
import BlackGodPanelV162, { BlackGodChronicleClosedV162, type BlackGodSacrificeChoiceV162 } from "./BlackGodPanelV162";
import { atMobilityForge } from "./systems/mobility/access";
import type { MobilityReceipt } from "./systems/mobility/controller";
import { actMountsV153, type MountCommandV153, type MountReceiptV153 } from "./systems/mobility/mountsV153";
import { actMountRideV156, type MountRideCommandV156, type MountRideReceiptV156 } from "./systems/mobility/mountRidingV156";
import { acceptTrophyTutorialCheckpointV6, inspectTrophyTutorialV6, type TrophyTutorialStateV6 } from "./systems/trophyTutorialV6";
import ConservationPanelV112, {type ConservationPanelActionV112} from "./ConservationPanelV112";
import { craftResidenceSconceV1 } from "./systems/residenceForgeV1";
import { forgeReinforcedFieldToolV1 } from "./systems/fieldToolForgeV1";
import { actFieldToolServiceV1 } from "./systems/fieldToolServiceV1";
import { fieldToolPostPresenceV2 } from "./systems/fieldToolPostAccessV2";
import type { FieldToolPostV2 } from "./systems/fieldToolPostV2";
import {startConservationV112,workConservationV112,pauseConservationV112,resumeConservationV112,repairFieldToolV112,archiveMountedSpecimenV112,deliverHarvestV112,harvestInventoryForV112,capacityForArmorV112} from "./systems/harvestInventoryV112";
import { normalizeHuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import { FIELD_TOOLS_V111, quoteFieldToolV111, purchaseFieldToolV111 } from "./systems/fieldToolsV111";
import {recoverAnyArchiveV71} from "./systems/archiveRecoveryV71";
import { REFERENCE_BIOMASKS_V62, PRESERVED_BIOMASKS_V62 } from "./biomaskCatalogueV62";

/* eslint-disable @next/next/no-img-element */

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import HunterRigPreview from "./HunterRigPreview";
import BiomaskInspectionPreviewV1 from "./BiomaskInspectionPreviewV1";
import HunterRearInspectionV180 from "./HunterRearInspectionV180";
import HunterOfficialVariantArchiveV181 from "./HunterOfficialVariantArchiveV181";
import HunterOfficialAssemblyPickerV183 from "./HunterOfficialAssemblyPickerV183";
import { applyHunterOfficialAssemblyV183, officialAssemblyByIdV183 } from "./hunterOfficialAssembliesV183";
import { applyHunterOfficialVariantV181, officialMaterialAvailableV181, officialVariantByIdV181 } from "./hunterOfficialVariantsV181";
import { hunterOfficialModularPartV250 } from "./hunterOfficialModularPartsV250";
import { hunterOfficialNativeBodyTargetV251 } from "./hunterOfficialNativeSelectionV251";
import HunterChromaticForgeV113 from "./HunterChromaticForgeV113";
import HunterLookBasics from "./HunterLookBasics";
import { progressFromSaveV196 } from "./hunterAssembliesV188";
import { applyHunterLookChoice, type HunterLookField } from "./hunterLookAppearance";
import { preserveBiomaskFitsV1 } from "./biomaskFitProfilesV1";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import {
  ARMOR_STYLE_OPTIONS, ARMOR_TINT_OPTIONS, DREAD_OPTIONS,
  DREAD_TINT_OPTIONS, MASK_OPTIONS,
} from "./hunterLookOptions";
import { HOUND_KENNEL_LOCATION_V147, isResidentHoundIdV147, activeHoundV147, houndAptitudeV147 } from "./systems/huntingHoundsV147";
import { forgeHoundHarnessV18 } from "./systems/houndHarnessForgeV18";
import { forgeMountSaddleV19 } from "./systems/mountSaddleForgeV19";
import { CLAN_SHIP_CREW_NAMES } from "./systems/clanShipCrewNames";
import { prepareOpenTravelSettlementV229, type OpenTravelDepartureV229 } from "./systems/openTravelSettlementV229";
import type { OpenTravelCommitResultV229, OpenWorldExitV225 } from "./HomeworldOpenWorldV225";
import { ownsTraversalCheckpointV236, planTraversalReturnV236, type TraversalCheckpointV236, type TraversalReceiptV236, type TraversalSettlementUpdateV236 } from "./systems/homeworldTraversalCheckpointV236";
import { activeKennelHoundV147, applyKennelActionV147, kennelRefusalTextV147, residentKennelAdmissionsV147 } from "./systems/houndKennelV147";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "./HunterPieceForgeV146";
import { HUNTER_LASER_SPECTRA, customHunterLaserHex, hunterLaserSpectrum, setHunterLaserAppearance } from "./hunterLaserOptics";
import { captureHunterAppearanceForDepartureV3, normalizeHunterAppearanceIdentityV3, resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import HunterAppearanceSyncPreviewV3 from "./HunterAppearanceSyncPreviewV3";
import { createPitPersonalFighterV147 } from "./systems/pitPersonalFighterV147";
import type { PitPersonalFighterPropV147 } from "./PitPersonalFighterCardV147";
import { ClanPaletteContextV146 } from "./clanPaletteContextV146";
import { normalizeHunterChromaticsV113, maskOriginForCustomizationV135, type HunterChromaticsV113, type ChromaticFacilityV115 } from "./hunterChromaticsV113";
import { applyBiomaskPigmentV116, commitHunterChromaticsV116 } from "./systems/hunterChromaticPersistenceV116";
import { HUNTER_SKIN_TONES as SKIN_OPTIONS, appearanceWithSkinTone } from "./hunterSkinTones";
import { commitHunterCustomizationV146 } from "./systems/hunterCustomizationPersistenceV146";
import { TrophyHallRefitPanel, TrophyUsageControlsV147, TrophyUsageSummaryV147 } from "./TrophyUsagesV147";
import { huntPlanetCodeV1 } from "./systems/huntPlanetCodeV1";
import { wornTrophyHuntV1 } from "./systems/wornTrophyHuntV1";
import { applyTrophyUsageV147, isPersonalShipTrophyDisplayV147, type TrophyUsageActionV147 } from "./systems/trophyUsagesV147";
import CloudAccountV71, { openCloudAccountV71 } from "./CloudAccountV71";
import HomeworldModularHunter from "./HomeworldModularHunter";
import { startYouthCampaign, withYouthCheckpoint, withYouthProgress, youthCampaignNeedsScene, youthCampaignObjective } from "./systems/youthCampaign";
import type { YouthState, YouthReceipt } from "./systems/youthTraining";
import { startSoloV66Campaign, withSoloV66Checkpoint, withSoloV66Progress, soloV66NeedsScene } from "./systems/campaignSoloV66";
import type { SoloV66State, SoloV66Receipt } from "./systems/firstTracksSoloV66";
import { startSoloV67Campaign, withSoloV67Checkpoint, withSoloV67Progress, soloV67NeedsScene } from "./systems/campaignSoloV67";
import type { SoloV67State, SoloV67Receipt } from "./systems/firstHuntSoloV67";
import { startSoloV68Campaign, withSoloV68Checkpoint, withSoloV68Progress, soloV68NeedsScene } from "./systems/campaignSoloV68";
import type { SoloV68State, SoloV68Receipt } from "./systems/firstHuntSoloV68";
import { startSoloV69Campaign, withSoloV69Checkpoint, withSoloV69Progress, soloV69NeedsScene } from "./systems/campaignSoloV69";
import { startSoloV70Campaign, withSoloV70Checkpoint, withSoloV70Progress, soloV70NeedsScene } from "./systems/campaignSoloV70";
import { advanceBloodedTempleV174, templeAvailableV174, type TempleCommandV174 } from "./systems/bloodedTempleV174";
import { commitEliteRecognition, type EliteRecognitionCommand } from "./systems/eliteRecognitionV174";
import type { SoloV69State, SoloV69Receipt } from "./systems/firstHuntSoloV69";
import type { SoloV70State, SoloV70Receipt } from "./systems/firstHuntSoloV70";
import { startSoloV90Campaign, withSoloV90Checkpoint, withSoloV90Progress, soloV90NeedsScene } from "./systems/campaignSoloV90";
import type { SoloV90State, SoloV90Receipt } from "./systems/firstHuntSoloV90";
import { advanceRegionalLoopM014, regionalLoopAdmissionM014, startRegionalLoopM014, type RegionalLoopCommandM014 } from "./systems/homeworldRegionalLoopM014";
import { createHomeworldRegionV68, normalizeHomeworldRegionV68, homeworldRegionInteractionV68, canEnterHomeworldRegionV68, canAdvanceHomeworldRegionV68, acknowledgeHomeworldRegionEventV68, type HomeworldRegionStateV68, type HomeworldRegionIdV68, type RegionFieldEventV68 } from "./systems/homeworldRegionsV68";
import { acknowledgeSkiffReceiptW3S09, skiffArrivalReceiptW3S09, type HomeworldSkiffArrivalW3S09 } from "./systems/homeworldSkiffProofW3S09";
import {BIBLE_CULTURAL_BINDING_V86,bibleCulturalContextV86,createBibleSceneTransactionV86,defaultBibleSceneLedgerV86,normalizeBibleSceneLedgerV86,type BibleSceneActionV86,type BibleSceneResultV86} from './systems/bibleSceneCulturalV86';
import { bindContractsVillageRunV68, recordContractsFieldEventV68, contractMarksV68 } from "./systems/homeworldContractsV68";
import { bindMinorArcsRunV160, recordMinorArcsFieldEventV160, type MinorArcsV160 } from "./systems/minorArcsV160";
import { createHomeworldPassageV67, normalizeHomeworldPassageV67, canEnterHomeworldPassageV67, canAdvanceHomeworldPassageV67, beginReturnHomeworldPassageV67, type HomeworldPassageStateV67 } from "./systems/homeworldPassageV67";
import { recordNpcMissionReportV66 } from "./systems/homeworldNpcMissionsV66";
import { createGameReserveV66, createGameReserveV104, createGameReserveV107, createGameReserveV108, createGameReserveV109, canAdvanceGameReserveV66, type GameReserveV66State, type GameReserveChoiceV109 } from "./systems/gameReserveV66";
import { mainMenuModeAccessV81, mainMenuBrowserShipContextV81 } from './systems/mainMenuModesV81';
import { reserveSurveyAccess, runReserveSurvey, type ReserveSurveyCommand, type ReserveSurveyResponse } from "./systems/reserveSurvey";
import { actClanLeaderV212, type ClanLeaderCommandV212 } from "./systems/clanLeaderV212";
import { actEndgameV213, type EndgameCommandV213 } from "./systems/endgameV213";
import { endgameContextFromSaveV213 as endgameContextV213 } from "./systems/endgameCampaignV213";
import { getReserveHuntView, runReserveHuntCommand, type ReserveHuntCommandV1 } from "./systems/reserveHuntV1";
import { reserveCaptureExpeditionReadoutV2, reserveCaptureCheckpointCommandV2, reserveCaptureFinishCommandV2,
  runReserveCaptureExpeditionCommandV2, type ReserveCaptureExpeditionCommandV2 } from "./systems/reserveCaptureExpeditionV2";
import type { ReserveCaptureSourceV2 } from "./systems/reserveCaptureCatalogueV2";
import type { HuntCaptureResultV2 } from "./systems/huntCaptureV2";
import { abandonQueenHuntContractV163, emptyQueenHuntV163, evaluateQueenHuntAccessV163, normalizeQueenHuntV163,
  playQueenDescentV163, syncFirstQueenFromCradleV163, takeQueenHuntContractV163 } from './systems/queenHuntV163';
import { queenContractDepartureRefusalV1, settleQueenContractV1, type QueenContractReportV1 } from './systems/queenContractV1';
import type { QueenDescentAction } from './systems/queenDescent';
import { settleQueenDescentActionV1, type QueenDescentActionResultV1 } from './systems/queenDescentActionV1';
import { evaluateShipPreparationV88, inspectShipPreparationV88, readShipPreparationFleetV88, type ShipPreparationObservationV88, type ShipPreparationResultV88 } from './systems/shipPreparationV88';
import { actSpaceRoutesV159, createSpaceRoutesV159, normalizeSpaceRoutesV159, spacePersonalShipV159, spaceHullForPersonalShipV159, type SpaceRoutesActionV159, type SpaceRoutesResultV159 } from './systems/spaceRoutesV159';
import { confirmedMainlineYearV1 } from './systems/galacticChronologyV1';
import { nextArrivalSequenceV8 } from './systems/chronologyArrivalClockV8';
import { historicalDepartureOnArrivalV1 } from './systems/historicalDepartureV1';
import { galacticYearAfterArrivalsV1, temporalDepartureWarningV1, temporalDeparturePreflightBlockV1,
  temporalHistoricalSaveIntegrityV1, temporalConsentForTripV1, temporalConsentMatchesV1, temporalWarningFingerprintV1,
  type TemporalDepartureWarningV1, type TemporalConsentV1 } from './systems/temporalDepartureWarningV1';
import TemporalDepartureDialogV1 from './TemporalDepartureDialogV1';
import { historicalCompanionDeadlinesV13 } from './systems/historicalCompanionDeadlinesV13';
import { inspectSpaceRoutesV159 } from './systems/spaceRoutesV159';
import { pendingSpaceTravelContactV1, spaceTravelAdvanceBlockedV1, spaceRescueContactBlockedV1, type SpaceTravelContactResolutionV1, type SpaceTravelContactV1 as SpaceTravelContactStateV1 } from './systems/spaceTravelBoardingV1';
import { actSpaceHullDockServiceR1D, type SpaceHullDockActionR1D } from './systems/spaceHullDockServiceR1D';
import { spaceRescueCrewProofR1E } from './systems/spaceRescueCrewProofR1E';
import { activeSpaceRescuePresenceR1EF, currentSpaceRescueMissionR1EF, rescueRankChangeRefusalR1EF } from './systems/spaceRescuePresenceR1EF';
import { rescueInterventionClearForDepartureR1EF, rescueSortieReturnRequiredR1EB } from './systems/spaceRescueSortieR1EB';
import { spaceRescueClanVisitRefusalR1E } from './systems/spaceRescueContinuityR1E';
import { spaceRescuePlayerPresenceR1EE, spaceRescueCampaignArrivalR1EE, spaceRescuePlayerEntryRefusalR1EE } from './systems/spaceRescuePresenceR1EE';
import SpaceRescueTransferSceneR1EE from './SpaceRescueTransferSceneR1EE';
import SpaceRescueRecoverySceneR1EH from './SpaceRescueRecoverySceneR1EH';
import { currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryCampaignR1EH } from './systems/spaceRescueRecoveryPresenceR1EH';
import type { RescueRecoveryReadoutR1EH } from './systems/spaceRescueRecoveryR1EH';
import { clanShipInteriorRoomRoute } from './systems/clanShipInterior';
import type { ShipBoardingResultV1 } from './systems/shipBoardingV1';
import { eligibleShipBoardingCrewV6 } from './systems/shipBoardingCrewEligibilityV6';
import { prepareBoardingSupportDepartureV14, commitBoardingSupportCheckpointV14, settleBoardingSupportV14, type BoardingNativeTerminalSupportsV14, type BoardingSupportPatchV14 } from './systems/shipBoardingSupportCampaignV14';
import { captureShipBoardingResumeV4, matchingShipBoardingResumeV4, boardingResumePassengersCanAdvanceV12,
  type ShipBoardingResumeV4 } from './systems/shipBoardingResumeV4';
import { captureShipBoardingNativeResumeV13, boardingNativeResumeCanAdvanceV13 } from './systems/shipBoardingNativeResumeV13';
import { prepareShipBoardingNativeCheckpointV14 } from './systems/shipBoardingCampaignCheckpointV14';
import { prepareBoardingBiomaskDepartureV3, commitBoardingBiomaskCheckpointV3, settleBoardingBiomaskV3, abandonLegacyBoardingBiomaskV3,
  type BoardingBiomaskPatchV3 } from './systems/biomaskBoardingV3';
import { prepareSpaceTravelContactSettlementV15 } from './systems/shipBoardingCampaignSettlementV15';
import type { BoardingNativeConfigurationV14 } from './systems/shipBoardingNativeResumeV14';
import { BOARDING_REACTOR_DISARM_SECONDS_V5, type BoardingApproachV2, type BoardingEscapeStateV2 } from './systems/shipBoardingResolutionV2';
import SpaceTravelContactV1 from './SpaceTravelContactV1';
import { pendingSpaceRouteIncidentPilotV1, resolveSpaceRouteIncidentBattleV1, spaceRouteIncidentChooseBlockedV1, type SpaceRouteIncidentBattleReportV1, type SpaceRouteIncidentPilotV1 as SpaceRouteIncidentPilotStateV1 } from './systems/spaceRouteIncidentBattleV1';
import SpaceRouteIncidentPilotV1 from './SpaceRouteIncidentPilotV1';
import { advanceWarNarrativeR2M035, type WarNarrativeCommandR2M035 } from "./systems/warNarrativeR2M035";
import { advanceConquestR2M037, type ConquestCommandR2M037 } from "./systems/warConquestR2M037";
import { shipAcquisitionAuthorityV161, shipReceiptV161 } from './systems/shipReceiptV161';
import { FIRST_INTERSTELLAR_V173, commitFirstInterstellarV173, firstInterstellarAccessV173,
  firstInterstellarInFlightV173, firstInterstellarReceiptV173, type FirstInterstellarActionV173 } from './systems/firstInterstellarV173';
import { commitEarthOkavangoV171, earthOkavangoAccessV171, inspectEarthOkavangoV171,
  type EarthOkavangoOrderV171 } from "./systems/earthOkavangoV171";
import { earthRealtimeSettlementContextV1, settleEarthRealtimeV1, type EarthRealtimeResultV1 } from "./systems/earthRealtimeV1";
import { actShipAcquisitionV89, normalizeShipAcquisitionV89, shipAcquisitionEligibleV89, shipAcquisitionSceneFactsV89, type ShipAcquisitionContextV89, type ShipAcquisitionActionV89, type ShipAcquisitionResultV89 } from './systems/shipAcquisitionV89';
import { withNurseryCheckpoint, withNurseryCompletion } from "./systems/nurseryCampaign";
import type { NurseryState, NurseryCompletionReceipt } from "./systems/nurseryPrologue";
import { TrainingPortraitV214 } from "./TrainingBodyChoiceV214";
import { usesHomeworldYouthAppearanceV69 } from "./systems/homeworldAccessV69";
import { trainingCityAtlasV214 } from "./systems/trainingCityArtV214";
import { trainingArchetypeV214, trainingSpritePathV214 } from "./trainingArchetypesV214";
import { getChronicleRank, CHRONICLE_RANK_LABELS, recordChronicleEvidence, CHRONICLE_EVIDENCE, chronicleRankLabelV211, chronicleUsesLegacyRiteOrder } from "./systems/clanChronicle";
import { completeQuatzaMaskCeremonyL03, quatzaMaskCeremonyReadyL03, type QuatzaMaskCeremonyGesture } from "./systems/quatzaMaskCeremonyL03";
import campaignMenuStyles from "./CampaignMainMenu.module.css";
import CampaignFrontEnd, { type CampaignSessionEntry } from "./CampaignFrontEnd";
import { CampaignSavePanel } from "./CampaignMainMenu";
import { loadCampaignSlots, saveCampaignCheckpoint, type CampaignSlotCatalog, type CampaignResumeLocation } from "./systems/campaignSlots";
import { GAME_CONTENT_VERSION, GAME_CONTENT_LABEL } from "./buildInfo";
import GameVersionBadge from "./GameVersionBadge";
import { campaignWelcomeV69 } from "./systems/campaignWelcomeV69";
import { useHomeworldReducedMotionV77 } from "./useHomeworldReducedMotionV77";
import { campaignWorldResumeV70 } from "./systems/campaignWorldResumeV70";
import { actClanShipDocking, isClanShipRoomId, normalizeClanShipDocking, type ClanShipDockingAction } from "./systems/clanShipDocking";
import { CLAN_SHIP_INTERIOR_ROOMS } from './systems/clanShipInterior';
import { SHIP_INTERIOR_25D_ROOMS } from './systems/shipInterior25d';
import { actClanShipOperations, bindClanShipMission, clanShipContract, createClanShipOperations, evaluateClanShipAccess, inspectClanShipOperations, releaseClanShipMissionBinding, settleClanShipMission, type ClanShipNpcId, type ClanShipOperationsAction } from "./systems/clanShipOperations";
import { actClanShipIncident, actClanShipTrophyHearing, type ClanShipIncidentAction, type ClanShipIncidentObservation } from './systems/clanShipIncidents';
import type { ClanShipTrophyHearingAction } from './systems/clanShipTrophyHearing';
import { actClanShipReturnEscort, type ClanShipReturnEscortAction, type ClanShipReturnEscortObservation } from './systems/clanShipReturnEscort';
import type { ClanShipService } from "./ClanShipHub";
import type { ClanShipSupportFacilityObservationV2 } from './systems/clanShipInterior';
import type { HuntSupportFacilityControlledV2 } from './HuntSupportFacilityPanelV2';
import { applyHuntSupportFacilityV2, stepHuntSupportFacilityV2, huntSupportReadyV2,
  type HuntSupportFacilitiesV2, type HuntSupportFacilityCommandV2, type HuntSupportFacilityContextV2,
  type HuntSupportFlightConfigurationV2, type HuntSupportSortieReportV2 } from './systems/huntSupportFacilitiesV2';
import { unlockedHuntSupportKindsV2, campaignHuntSupportStateV2, prepareCampaignHuntSupportV2,
  readCampaignHuntSupportFlightV2, settleCampaignHuntSupportV2, abandonCampaignHuntSupportV2,
  renounceUnreadableHuntSupportV2 } from './huntSupportCampaignV2';
import { isHuntScoutKindV1 } from './systems/huntScoutV1';
import type { FieldSupplyControlledV3 } from './FieldSupplyPanelV3';
import { applyFieldSupplyRestockV3, forfeitFieldSupplySortieV3, isFieldSupplyFlightV3, restoreFieldSupplyV3,
  type FieldSupplyFlightV3, type FieldSupplyReportV3,
  type FieldSupplyRestockCommandV3 } from './systems/fieldSupplyV3';
import { campaignFieldSupplyStateV3, campaignFieldSupplyAccessV3, prepareCampaignFieldSupplyV3,
  readCampaignFieldSupplyFlightV3, settleCampaignFieldSupplyV3, abandonCampaignFieldSupplyV3,
  forfeitCampaignFieldSupplyV3 } from './fieldSupplyCampaignV3';
import { canEnterQuatza, commitQuatzaRij, type QuatzaCommand } from "./systems/quatzaRij";
import { commitClanHullProject, type ClanHullProjectCommandV171, type ClanHullProjectResponseV171 } from "./systems/clanHullProjectV171";
import { actBuriedCradleCampaign, evaluateBuriedCradleAccess, type CradleCampaignAction } from './systems/buriedCradleCampaign';
import type { CradleReturnOperation, CradleReturnObservation } from './systems/buriedCradleReturn';
import { commitElderPassageJudgment, type PassageCommand, type PassageResponse } from './systems/elderPassageJudgmentV168';
import { commitElderMentoring, type MentoringCommand, type MentoringResponse } from './systems/elderMentoringV168';
import { commitElderAssembly, type AssemblyCommand, type AssemblyResponse } from './systems/elderAssemblyV168';
import { canWorkWithClanArmorerV172, commitElderWorkshopV172, type ElderWorkshopCommandV172 } from './systems/elderWorkshopV172';
import ElderWorkshopV172 from './ElderWorkshopV172';
import { commitEliteMastery, type MasteryCommand, type MasteryResponse } from './systems/eliteMasteryV170';
import { getCradleCrownCondition } from './systems/buriedCradle';
import cradleArt from './data/buriedCradleArt.json';
import { actCompanionResidence, bindCompanionResidenceMission, settleCompanionResidenceMission, releaseCompanionResidenceMission,
  registerCompanionResidenceRecruitment, registerInstalledExpeditionCrew, expeditionCrewMatchesCabins, expeditionBoardingIssue,
  availableClanResidenceCrew, clanResidenceCrewPostRooms, companionCareOfferV28,
  type CompanionResidenceAction, type CompanionResidenceObservation } from './systems/companionResidence';
import { companionDepartureOfferV29, type CompanionDepartureNextActionV29 } from './systems/companionDepartureV29';
import { verifiedLoyaltyCombatForHuntV26 } from "./systems/companionLoyaltyMasteryBridgeV26";
import { createWolfCastleVisit, inspectWolfCastleVisit, actWolfCastle, applyWolfCastleCheckpoint, type WolfCastleAction, type WolfCastleCheckpoint } from "./systems/wolfCastle";
import { createPlanetArrival, inspectPlanetArrival, completePlanetArrivalHandoff, planetArrivalDestination, type PlanetArrivalState } from "./systems/planetArrival";
import { deriveMenuSceneKeyV1 } from "./systems/menuSceneKeyV1";
import { inspectPlanetArrivalRun, type PlanetArrivalRun } from "./systems/planetArrivalRun";
import { DEFAULT_PLAN, assignExpeditionMember, expeditionMember, expeditionMemberIds, expeditionTrioReady, isExpeditionCrewId,
  getExpeditionDeathsV4, recordExpeditionDeathsV4,
  normalizePlanetInsertionPlan, recruitExpeditionMember, reserveExpeditionMember, samePlanetInsertion, settleExpeditionOutcome, shipSupportsSurfaceInsertion,
  type ExpeditionMemberId, type PlanetInsertionPlan } from "./systems/planetInsertion";
import { companionDeathResumeAllowedV4 } from "./systems/companionDeathCampaignV4";
import InsertionPlanPanel from "./InsertionPlanPanel";
import { SHIP_INSERTION_ENERGY, debitShipInsertionCloak, hasShipInsertionDebit, rechargeShipInsertionEnergy,
  shipInsertionCharge } from "./systems/shipInsertionEnergy";
import { COMPLETE_ARCHIVE_FORMAT, COMPLETE_ARCHIVE_MAX_BYTES, createCompleteArchive, parseCompleteArchive, prepareCompleteArchiveImport, importCompleteArchive, completeArchiveSummary, type CompleteArchiveImportPlan } from "./systems/completeArchive";
import { ARCHIVE_TRANSFER_JOURNAL_KEY, archiveTransferPending } from "./systems/archiveTransferGuard";
import { withArchiveTransferLock } from "./systems/archiveTransaction";
import { useMenuGamepad } from "./useMenuGamepad";
import type {
  PitMatchCompleteResult,
  PitMatchPersistenceAck,
  PitRunTransition,
  PitStoredCircuitRuns,
  PitStoredDescentRuns,
} from "./PitCanvas";
import { matchesControlAction } from "./systems/controlBindings";
import { normalizePitReplay, type PitReplay } from "./systems/pitReplay";
import {
  clearPitReplayArchive,
  createPitReplayArchive,
  loadPitReplayArchive,
  withLatestPitReplay,
  writePitReplayArchive,
} from "./systems/pitReplayStorage";
import {
  applyPitResult,
  clearPitSave,
  createPitSave,
  getPitCircuitRun,
  getPitDescentRun,
  loadPitSave,
  persistPitCircuitRun,
  persistPitDescentRun,
  pitSaveStorageKey,
  replacePitCircuitRun,
  replacePitDescentRun,
  writePitSave,
  type PitMatchResult,
  type PitSaveV5,
} from "./systems/pitSave";
import { PIT_FIRST_EDITION_FIGHTER_IDS } from "./systems/pitFirstEdition";
import { normalizePitHonorRouteV1, type PitHonorRouteRequestV1 } from "./systems/pitHonorGalleryV1";
import V6AtlasSprite from "./V6AtlasSprite";
import { repaintShip, repaintOwnedHullV15, shipPaintForHullV15, shipPaintMatches, type ShipPaint } from "./systems/shipAppearance";
import { actAtPlayerAnchorage, hasPlayerAnchorageRank, openPlayerAnchorage, type AnchorageAction } from "./systems/playerAnchorage";
import {
  DEFAULT_SHIP_ID,
  isShipId,
  shipForId,
  type ShipId,
} from "./shipCatalogue";
import {
  ECOLOGY_V8_BOSS_ENEMY_IDS,
  ecologyV8EnemyForId,
} from "./ecologyV8";
import {
  enemyV7IdsForMission,
  isEnemyV7RosterEncounter,
} from "./enemyRosterV7";
import { backgroundPathForBiome } from "./worldScreens";
import {
  createGalaxyNavigationState,
  type GalaxyNavigationState,
} from "./galaxyNavigation";
import {
  referencePresetForCatalogueEntry,
  type CataloguePlayableSelection,
} from "./catalogueAppearance";
import type {
  CatalogueStableId,
  CatalogueYautjaEntry,
} from "./catalogueRoster";
import type {
  TrophyWorkshopAction,
  TrophyWorkshopResult,
} from "./systems/trophyWorkshop";
import { createTrophyWorkshopCommitV94, type TrophyWorkshopCommitV94 } from "./systems/trophyWorkshopCommitV94";
import { useTrophyRecoveryV94 } from "./useTrophyRecoveryV94";
import {
  V6_ALL_VISUAL_IDS,
  V6_ARMORY_RACK_ORDER,
  V6_GEAR_VISUAL_BY_ID,
  V6_LASER_VISUAL_BY_COLOR_ID,
  V6_MASK_VISUAL_BY_ID,
  V6_PLASMA_CASTER_ASSEMBLY,
  V6_PREY_GALLERY_ORDER,
  V6_RANK_AND_CASTE_ORDER,
  V6_RANK_VISUAL_BY_ID,
  V6_SHIP_VISUAL_BY_ROLE,
  V6_VISUAL_CELLS,
  V6_WEAPON_VISUAL_BY_ID,
  resolveV6TrophyVisualId,
  type V6VisualId,
} from "./v6Visuals";
import {
  HUNTER_EXPANDED_PRESETS,
  HUNTER_FILM_GROUPS,
  HUNTER_PRESET_BY_ID,
  HUNTER_PRESETS,
  appearanceForPreset,
  hunterFilmPlatePath,
  hunterPresetSelection,
  loadoutForPreset,
  playableKitForPreset,
  type HunterLorePresetId,
  type HunterMedia,
  type HunterPresetDefinition,
} from "./hunterLore";
import {
  hunterBodyFullPath,
  hunterBodyPartPath,
  hunterBodyPartPlacement,
  hunterMaskThumbnailPath,
} from "./hunterVisuals";
import {
  getHunterKitAsset,
  listHunterKitAssets,
} from "./hunterKitRegistry";
import {
  FRANCHISE_TROPHY_ARCHIVE_ASSETS,
  FRANCHISE_TROPHY_MANIFEST_SUMMARY,
  franchiseTrophyContinuityLabel,
  franchiseTrophyEvidenceLabel,
  franchiseTrophyMediumLabel,
} from "./franchiseTrophyRegistry";
import {
  enemyTrophyGameplayForDefinitionId,
  enemyTrophyGameplayForEnemyId,
} from "./enemyTrophyGameplayV18";
import { trophyWallVisualForDefinitionId } from "./trophyVisualRegistry";
import { personalShipTrophyExhibitsV147 } from "./trophyHallExhibitsV147";
import { EarthFieldTrophyCollection } from "./EarthFieldHuntPanel";
import {
  ARMORS,
  CODEX_ENTRIES,
  DIFFICULTIES,
  GEAR,
  MISSIONS,
  MISSION_BY_ID,
  WEAPONS,
} from "./data";
import {
  applyMissionResult,
  SAVE_STORAGE_KEY,
  defaultSave,
  loadSaveWithStatus,
  exportSave,
  parseSaveImport,
  importSaveWithStatus,
  replaceSaveWithStatus,
  type SaveLoadFailure,
  type SaveWriteFailure,
  type SaveWriteResult,
  normalizeSave,
  reconcileSaveWrite,
  writeSaveWithStatus,
  normalizeHunterAppearanceV146,
} from "./save";
import {
  GameAudio,
  type GameAudioBiome,
  type GameMusicContext,
  type GameSfxId,
} from "./sound";
import {
  effectiveArmorStats,
  effectiveGearStats,
  effectiveWeaponStats,
  purchaseUpgrade,
  quoteUpgrade,
  type UpgradePurchaseRequest,
  type UpgradeQuote,
} from "./systems/arsenal";
import {
  explorationBonuses,
  explorationForMission,
  isExplorationMission,
  mergeExplorationProgress,
} from "./systems/explorationProgress";
import {
  loadShipProgression,
  resetShipProgressionWithStatus,
} from "./systems/progression";
import {
  ACTIVE_HUNT_RUNTIME_REVISION,
  ACTIVE_HUNT_SAVE_VERSION,
  checkActiveHuntCompatibility,
  claimActiveHuntSave,
  clearActiveHuntSave,
  loadActiveHuntSave,
  writeActiveHuntSave,
  type ActiveHuntSaveV1,
  type JsonObject,
} from "./systems/activeHuntSave";
import type {
  ArmorId,
  BiomaskId,
  DifficultyId,
  ExplorationProgress,
  GameSettings,
  GearId,
  HunterAppearance,
  HunterBodyMorphId,
  Loadout,
  MissionDefinition,
  MissionId,
  MissionResult,
  SaveGame,
  WeaponId,
} from "./types";

import { HOMEWORLD_REGIONS, recordGlassDesertExpedition, type HomeworldProgress, type HomeworldService } from "./systems/homeworld";
import { homeworldRegionHuntLockedReasonV1, homeworldRegionHuntRegionIdsV1, homeworldRegionHuntSeedV1, type HomeworldRegionHuntResultV1 } from "./systems/homeworldRegionHuntV1";
import { homeworldHuntRiderForRegionV1, type HomeworldHuntRiderV1 } from "./systems/homeworldHuntMountV1";
import { chooseHomeworldRegionTrailR5A, homeworldRegionHuntAttemptsV1, recordHomeworldRegionHuntV1 } from "./systems/homeworldRegionHuntLedgerV1";
import { homeworldCampaignHasRidingLicenceV1, homeworldCampaignHuntStepForRegionV1, recordHomeworldCampaignHuntV1 } from "./systems/homeworldCampaignActsV1";
import type { HomeworldRegionHuntV1Props } from "./HomeworldRegionHuntV1";
import type { GlassDesertProof } from "./systems/glassDesert";

import { tribunalAccessV147, tribunalBlocksChroniclePromotionV147, tribunalClanShipDepartureV147 } from "./systems/honorTribunalV147";
import { bindTribunalReparationDepartureV147 } from "./systems/tribunalReparationSaveV147";
import { settleTribunalReparationHuntV147 } from "./systems/tribunalReparationHuntV147";
import { advanceJusticeTime, applyJusticeAction, getJusticeStatus, getJusticeRouteControl, type JusticeProgress, type JusticeJurisdictionId } from "./systems/justice";
import { getHunterSocialStandingV1 } from "./systems/hunterSocialStandingV1";
import { actLifePathV1, lifePathRetiredV1, type LifePathCommandV1 } from "./systems/lifePathsV1";
import { activeLifeActivityV2 } from "./systems/lifeActivitiesV2";
import { activeWarpPrototypeSearchV10 } from "./systems/warpPrototypeSearchCampaignV10";
import { actApprenticeMentorshipV2, type ApprenticeMentorshipCommandV2 } from "./systems/apprenticeMentorshipV2";
import { apprenticeTrialIntentForHuntV5, apprenticeTrialIntentForResumeV5, settleApprenticeTrialV5,
  type ApprenticeTrialCommandV5 } from "./systems/apprenticeTrialV5";
import { inspectApprenticeTrialIntentV5, type ApprenticeTrialIntentV5 } from "./systems/apprenticeTrialNativeV5";
import { huntDepartureRunIdV5 } from "./systems/huntDepartureIdentityV5";
import { actBadBloodPredationV2, type BadBloodPredationCommandV2 } from "./systems/badBloodPredationV2";
import { actBadBloodNativeV3, type BadBloodNativeCommandV3 } from "./systems/badBloodNativeV3";
import { actEnforcerPursuitV5, consumeEnforcerClearanceV5, enforcerHuntDepartureV5,
  enforcerSpaceDepartureV5, enforcerPursuitGateV5,
  type EnforcerPursuitCommandV5, type EnforcerPursuitDestinationV5 } from "./systems/enforcerPursuitV5";

import { normalizeHomeworldExpeditionProof, type HomeworldExpeditionProof } from "./systems/homeworldExpedition";
import { useHunterGauntletV133 } from "./systems/useHunterGauntletV133";
import { gauntletCampaignClaimV134,gauntletCampaignEquipV134 } from "./systems/gauntletCampaignV134";
import { gauntletByIdV132, type GauntletThemeV132 } from "./systems/clanWarGauntletCatalogV132";
import { captureHuntGauntletV142, resumeHuntGauntletV142 } from "./systems/huntGauntletIdentityV142";

const HomeworldExpedition = React.lazy(() => import("./HomeworldExpedition"));
const GlassDesertExpedition = React.lazy(() => import("./GlassDesertExpedition"));
const MobilityGarage = React.lazy(() => import("./MobilityGarage"));
const JusticePanel = React.lazy(() => import("./JusticePanel"));
const HonorTribunalPanelV147 = React.lazy(() => import("./HonorTribunalPanelV147"));
const LastLooksArchive = React.lazy(() => import("./LastLooksPanel").then(m => ({ default: m.LastLooksArchive })));
const ClanChroniclePanel = React.lazy(() => import("./ClanChroniclePanel"));
const LifePathsPanelV1 = React.lazy(() => import("./LifePathsPanelV1"));
const ApprenticeMentorshipPanelV2 = React.lazy(() => import("./ApprenticeMentorshipPanelV2"));
const BadBloodPredationPanelV2 = React.lazy(() => import("./BadBloodPredationPanelV2"));
const BadBloodNativeHuntV3 = React.lazy(() => import("./BadBloodNativeHuntV3"));
const EnforcerPursuitHuntV5 = React.lazy(() => import("./EnforcerPursuitHuntV5"));
const LifeChronicleClosedV1 = React.lazy(() => import("./LifeChronicleClosedV1"));
const ClanWarPanelV85 = React.lazy(() => import("./ClanWarPanelV85"));
const WarpEpochsPanelV165 = React.lazy(() => import("./WarpEpochsPanelV165"));
const ClanWarGauntletLockerV132 = React.lazy(() => import("./ClanWarGauntletLockerV132"));
const RecentSpriteLibraryV85 = React.lazy(() => import("./RecentSpriteLibraryV85"));
const Mausoleum = React.lazy(() => import("./Mausoleum"));
const HomeworldHub = React.lazy(() => import("./HomeworldHub"));
const BadlandsNativeHuntV1 = React.lazy(() => import("./BadlandsNativeHuntV1"));
const AmengiCampaignV1 = React.lazy(() => import("./AmengiCampaignV1"));
const NurseryPrologueScreen = React.lazy(() => import("./NurseryPrologueScreen"));
const OriginFirstShockO6 = React.lazy(() => import("./OriginFirstShockO6"));
const OriginCohortRaceO6 = React.lazy(() => import("./OriginCohortRaceO6"));
const OriginRivalRaceO6 = React.lazy(() => import("./OriginRivalRaceO6"));
const OriginLittleTrailO6 = React.lazy(() => import("./OriginLittleTrailO6"));
const YouthTrainingScreen = React.lazy(() => import("./YouthTrainingScreen"));
const FirstTracksSoloV66 = React.lazy(() => import("./FirstTracksSoloV66"));
const FirstHuntSoloV67 = React.lazy(() => import("./FirstHuntSoloV67"));
const FirstHuntSoloV68 = React.lazy(() => import("./FirstHuntSoloV68"));
const FirstHuntSoloV69 = React.lazy(() => import("./FirstHuntSoloV69"));
const FirstHuntSoloV70 = React.lazy(() => import("./FirstHuntSoloV70"));
const FirstHuntSoloV90 = React.lazy(() => import("./FirstHuntSoloV90"));
const HomeworldRegionV68 = React.lazy(() => import("./HomeworldRegionV68"));
const LegacyFinaleSceneR2 = React.lazy(() => import("./LegacyFinaleSceneR2"));
const HomeworldRegionalLoopM014 = React.lazy(() => import("./HomeworldRegionalLoopM014"));
const HomeworldPassageV67 = React.lazy(() => import("./HomeworldPassageV67"));
/** Regional hunt hand-off (V1), lazy so the hub never loads the hunt runtime until a trail is taken. */
const HomeworldRegionHuntFromSaveV1 = React.lazy(() => import("./HomeworldRegionHuntV1").then(module => ({
  default: function HomeworldRegionHuntFromSaveV1({ save, ...rest }: { save: SaveGame } & Pick<HomeworldRegionHuntV1Props, "regionId" | "seed" | "reusedTerrainR5A" | "campaignStepId" | "rider" | "onSound" | "onComplete" | "onExit">) {
    return <module.default {...module.homeworldRegionHunterFromSaveV1(save)} {...rest} />;
  },
})));
/** Homeworld region ids (save ledger) and the regions that have an authored hunt. */
const HOMEWORLD_REGION_IDS_V1: readonly string[] = HOMEWORLD_REGIONS.map(region => region.id);
const HOMEWORLD_REGION_HUNT_IDS_V1: readonly string[] = homeworldRegionHuntRegionIdsV1().filter(id => HOMEWORLD_REGION_IDS_V1.includes(id));
const GameReserveV66 = React.lazy(() => import("./GameReserveV66"));
const ReserveSurveyPanel = React.lazy(() => import("./ReserveSurveyPanel"));
const ClanLeaderPanelV212 = React.lazy(() => import("./ClanLeaderPanelV212"));
const EndgamePanelV213 = React.lazy(() => import("./EndgamePanelV213"));
const ReserveHuntCommandV1 = React.lazy(() => import("./ReserveHuntCommandV1"));
const ReserveHuntFieldV1 = React.lazy(() => import("./ReserveHuntFieldV1"));
const ReserveHuntFieldV2 = React.lazy(() => import("./ReserveHuntFieldV2"));
const ReserveCaptureExpeditionPanelV2 = React.lazy(() => import("./ReserveCaptureExpeditionPanelV2"));
const ReserveCaptureExpeditionRunV2 = React.lazy(() => import("./ReserveCaptureExpeditionRunV2"));
// Reuse the decoder from the already-loaded native scene. The full Canvas
// remains lazy; its host never substitutes an unchecked snapshot cast.
let readCompanionDeathsFromCanvasV4: typeof import("./HuntCanvas")["readCompanionDeathsV4"] | null = null;
const HuntCanvas = React.lazy(async () => {
  const scene = await import("./HuntCanvas");
  readCompanionDeathsFromCanvasV4 = scene.readCompanionDeathsV4;
  return scene;
});
const PitCanvas = React.lazy(() => import("./PitExperienceV79"));
const PitNarrativeTrials = React.lazy(() => import("./PitNarrativeTrials"));
const ShipHub = React.lazy(() => import("./ShipHub"));
const ProstheticsWorkshopPanelV1 = React.lazy(() => import("./ProstheticsWorkshopPanelV1"));
const BiomaskWorkshopPanelV2 = React.lazy(() => import("./BiomaskWorkshopPanelV2"));
const PlayerAnchorage = React.lazy(() => import("./PlayerAnchorage"));
const BuriedCradleScene = React.lazy(() => import('./BuriedCradleScene'));
const BuriedCradleApproach = React.lazy(() => import('./BuriedCradleApproach'));
const ClanShipHub = React.lazy(() => import("./ClanShipHub"));
const WolfCastleScene = React.lazy(() => import("./WolfCastleScene"));
const PlanetArrivalCinematic = React.lazy(() => import("./PlanetArrivalCinematic"));
const PitHonorsPanel = React.lazy(() => import("./PitHonorsPanel"));
const GalaxyMapPanel = React.lazy(() => import("./GalaxyMapPanel"));
const PlanetaryExpeditionV1 = React.lazy(() => import('./PlanetaryExpeditionV1'));
const PlanetaryDestinationDossierV1 = React.lazy(() => import('./PlanetaryExpeditionV1')
  .then(module => ({ default: module.PlanetaryDestinationDossierV1 })));
const QueenHuntPanelV163 = React.lazy(() => import("./QueenHuntPanelV163"));
const ShipInterior25D = React.lazy(() => import("./ShipInterior25D"));
const ShipAcquisitionV89 = React.lazy(() => import("./ShipAcquisitionV89"));
const SpaceRoutesPanelV159 = React.lazy(() => import("./SpaceRoutesPanelV159"));
const SpaceRescueSortiePanelR1EB = React.lazy(() => import("./SpaceRescueSortiePanelR1EB"));
// On-foot boarding of a ship met on a space route (hunt engine), loaded only when a boarding starts.
const SpaceTravelBoardingHandoffV1 = React.lazy(() => import("./SpaceTravelBoardingHandoffV1"));
// SPACE-04: instanced hunts reuse the same 2D HuntCanvas instead of a second
// engine. The on-screen debrief writes only through the V159 save authority.
const SpaceHuntHandoffV4 = React.lazy(() => import("./SpaceHuntHandoffV4"));
// Real-time battle of a combat route incident (« Piloter soi-même »), loaded only when the player takes the helm.
const SpaceRouteIncidentBattleHandoffV1 = React.lazy(() => import("./SpaceRouteIncidentBattleHandoffV1"));
const TrophyWorkshop = React.lazy(() => import("./TrophyWorkshop"));
const TrophyTutorialBay = React.lazy(() => import("./TrophyTutorialBay"));
const EnemyBestiaryV8 = React.lazy(() => import("./EnemyBestiaryV8"));
const YautjaGlossaryV147 = React.lazy(() => import("./YautjaGlossaryV147"));
const CatalogueHunterBrowser = React.lazy(() =>
  import("./CatalogueHunterBrowser").then((module) => ({
    default: module.CatalogueHunterBrowser,
  })),
);
const HuntAccessibilityPanelV112 = React.lazy(() => import("./HuntAccessibilityPanelV112"));
const FirstInterstellarV173 = React.lazy(() => import("./FirstInterstellarV173"));
const EarthOkavangoV171 = React.lazy(() => import("./EarthOkavangoV171"));
const ControlBindingsPanel = React.lazy(
  () => import("./ControlBindingsPanel"),
);

type Screen =
  | "buried-cradle"
  | "buried-cradle-briefing"
  | "prologue"
  | "youth-training"
  | "solo-v66"
  | "solo-v67"
  | "solo-v68"
  | "solo-v69"
  | "solo-v70"
  | "solo-v90"
  | "homeworld-region-v68"
  | "legacy-finale-r2"
  | "homeworld-regional-loop-m014"
  | "homeworld-passage-v67"
  | "game-reserve"
  | "reserve-command"
  | "ship-acquisition-v89"
  | "player-anchorage"
  | "first-interstellar-v173"
  | "earth-okavango-v171"
  | "title"
  | "clan-chronicle"
  | "queen-hunt"
  | "warp-epochs"
  | "clan-war"
  | "sprite-library"
  | "ship"
  | "clan-ship"
  | "wolf-castle"
  | "planet-arrival"
  | "deck"
  | "homeworld"
  | "mausoleum"
  | "homeworld-expedition"
  | "glass-desert-expedition"
  | "justice"
  | "enforcer-pursuit"
  | "mobility"
  | "medbay"
  | "training"
  | "pit"
  | "pit-narrative"
  | "map"
  | "armory"
  | "badlands-native"
  | "amengi-campaign"
  | "customization"
  | "trophies"
  | "codex"
  | "briefing"
  | "mission"
  | "debrief"
  | "ending";

type HubLocation = "deck" | "homeworld" | "clan-ship";
type MapReturnScreen = Extract<Screen, "ship" | "deck" | "homeworld" | "clan-ship">;
type StationScreen = Extract<
  Screen,
  "armory" | "customization" | "trophies" | "codex" | "medbay" | "training" | "justice" | "mausoleum" | "mobility"
>;
type StationReturnScreen = Extract<Screen, "ship" | "deck" | "briefing" | "homeworld" | "clan-ship">;

const STABLE_BOOT_TIME = "2026-07-18T00:00:00.000Z";

/** A source gesture and its admission must keep the original writer attempt.
 * Replacing a quota-refused proposal would lose the played capture; confirming
 * a readback from another action could replay the capture against newer state. */
function reserveIntakeStateChangedV1(proposed: SaveGame | undefined, current: SaveGame): boolean {
  return !!proposed && proposed.createdAt === current.createdAt &&
    JSON.stringify([proposed.endgameV213?.captureIntakeV1 ?? null, proposed.reserveCaptureExpeditionV2 ?? null, proposed.reserveCaptureIntakeV2 ?? null]) !==
    JSON.stringify([current.endgameV213?.captureIntakeV1 ?? null, current.reserveCaptureExpeditionV2 ?? null, current.reserveCaptureIntakeV2 ?? null]);
}
type ReserveCaptureCheckpointHandoffV2 = { runId: string; revision: number; checksum: string };

/** Focus changes must update native disabled controls as well as action guards.
 * This store never writes progression when the browser loses or regains focus. */
function subscribeGameFocusV89(notify: () => void) {
  window.addEventListener('focus', notify);
  window.addEventListener('blur', notify);
  document.addEventListener('visibilitychange', notify);
  return () => {
    window.removeEventListener('focus', notify);
    window.removeEventListener('blur', notify);
    document.removeEventListener('visibilitychange', notify);
  };
}
const readGameFocusV89 = () => document.hasFocus() && document.visibilityState === 'visible';
const serverGameFocusV89 = () => false;

interface RewardSummary {
  honor: number;
  clanMarks: number;
}

interface HuntPersistencePayload {
  snapshot: JsonObject;
  retryCheckpoint: JsonObject | null;
  elapsed: number;
}

interface ActiveHuntSession {
  ownerSaveCreatedAt: string;
  missionId: string;
  difficultyId: DifficultyId;
  encounterRun: number;
  runId: string;
  /** Immutable physical departure; runId above remains the rotating writer lease. */
  departureRunId?: string;
  sequence: number;
  startedAt: string;
  configuration: JsonObject;
  lastPersisted: ActiveHuntSaveV1 | null;
  lastAttempted: ActiveHuntSaveV1 | null;
}

interface UnreadableHuntRecoveryV2 extends Pick<ActiveHuntSession,
  'ownerSaveCreatedAt' | 'missionId' | 'encounterRun' | 'runId' | 'sequence'> {
  supportRevision?: number;
  supportKind: HuntSupportFlightConfigurationV2['lease']['kind'];
  fieldSupplyRevision?: number;
  fieldSupplyRunId?: string;
  biomaskRevisionV2?: number;
  biomaskRunIdV2?: string;
}

interface HuntRetirementReportsV3 {
  biomaskReportV2?: BiomaskSortieReportV2;
  supportReport?: HuntSupportSortieReportV2;
  fieldSupplyReport?: FieldSupplyReportV3;
  renounce?: Pick<UnreadableHuntRecoveryV2, 'supportRevision' | 'fieldSupplyRevision' | 'fieldSupplyRunId' | 'biomaskRevisionV2' | 'biomaskRunIdV2'>;
}

interface HuntResumePayload {
  biomaskFlightV2?: BiomaskFlightV2;
  biomaskAppearanceV2?: HunterAppearance;
  snapshot: JsonObject | null;
  retryCheckpoint: JsonObject | null;
  insertionPlan?: PlanetInsertionPlan;
  insertionRunId?: string;
  insertionShipId?: ShipId;
  supportSortieV2?: HuntSupportFlightConfigurationV2;
  fieldSupplyFlightV3?: FieldSupplyFlightV3;
  apprenticeTrialV5?: ApprenticeTrialIntentV5;
  /** Preserves the mission-start cosmetic; no extra reward or unlock. */
  gauntletVariantId: string;
}

/** Main-save exploration never changes the hunt owner or consumes an attempt. */
function explorationWriteFailure(
  session: ActiveHuntSession,
  campaign: SaveGame,
  latest: ReturnType<typeof loadActiveHuntSave>,
): SaveWriteFailure | null {
  if (!isExplorationMission(session.missionId)) return "save-conflict";
  const progress = campaign.missionProgress[session.missionId];
  if (campaign.createdAt !== session.ownerSaveCreatedAt || !progress ||
      progress.attempts !== session.encounterRun || progress.status === "locked") {
    return "save-conflict";
  }
  if (latest.failure) {
    if (latest.failure === "storage-unavailable") return "storage-unavailable";
    if (latest.failure === "read-failed") return "read-failed";
    return "protected-save";
  }
  const sidecar = latest.save;
  if (!sidecar) return session.lastPersisted === null ? null : "save-conflict";
  return sidecar.runId !== session.runId || sidecar.sequence !== session.sequence ||
    sidecar.ownerSaveCreatedAt !== session.ownerSaveCreatedAt ||
    sidecar.missionId !== session.missionId || sidecar.encounterRun !== session.encounterRun ||
    sidecar.difficultyId !== session.difficultyId || sidecar.startedAt !== session.startedAt
    ? "save-conflict" : null;
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function isRestorableEnforcerCampaignV5(save: SaveGame): Promise<boolean> {
  const run = save.enforcerPursuitV5?.active;
  return !run?.persistence || (await import("./HuntCanvas")).isRestorableEnforcerPursuitV5(run.persistence, run);
}

function huntConfiguration(save: SaveGame, gauntletVariantId: string, elapsed = 0): JsonObject {
  const departure = captureHunterAppearanceForDepartureV3(save, "campaign", normalizeHunterAppearanceV146);
  return {
    inventory: save.inventory as unknown as JsonObject,
    prostheticsV1: save.prostheticsV1 ? save.prostheticsV1 as unknown as JsonObject : null,
    loadout: departure.loadout as unknown as JsonObject,
    appearance: departure.appearance as unknown as JsonObject,
    biomaskAppearanceV2: campaignAppearanceV146(save) as unknown as JsonObject,
    appearanceSnapshotV3: {
      version: 1,
      identity: departure.identity as unknown as JsonObject,
      heavyWearV146: (departure.heavyWearV146 ?? {}) as JsonObject,
    },
    gauntletVariantId: captureHuntGauntletV142(gauntletVariantId,save.profile.rankId,save.gauntletV134?.claimedStudies??[]),
    visualOptions: {
      screenShake: save.settings.screenShake,
      reducedGore: save.settings.reducedGore,
      highContrastVision: save.settings.highContrastVision,
      huntAccessibility: normalizeHuntAccessibilityV112(save.settings.huntAccessibility) as unknown as JsonObject,
    },
    elapsedSeconds: Math.max(0, Number.isFinite(elapsed) ? elapsed : 0),
  };
}

function normalizeHuntConfiguration(
  baseSave: SaveGame,
  sidecar: Pick<ActiveHuntSaveV1, 'configuration' | 'difficultyId' | 'runId'> & Partial<Pick<ActiveHuntSaveV1, 'missionId' | 'encounterRun'>>,
): SaveGame | null {
  const configuration = sidecar.configuration;
  const departureRunId = huntDepartureRunIdV5(baseSave, sidecar);
  if (!departureRunId) return null;
  const medical = inspectPlayerProstheticsV1(configuration.prostheticsV1, baseSave.createdAt);
  if (medical.status !== "ready" && medical.status !== "legacy") return null;
  if (!readCampaignHuntSupportFlightV2(baseSave, configuration).ok) return null;
  if (!readCampaignFieldSupplyFlightV3(baseSave, configuration).ok) return null;
  const biomaskDepartureV2 = readCampaignBiomaskFlightV2(baseSave, configuration);
  if (!biomaskDepartureV2.ok) return null;
  const inventory = configuration.inventory;
  const loadout = configuration.loadout;
  const appearance = configuration.appearance;
  const frozenBiomaskAppearanceV2 = configuration.biomaskAppearanceV2;
  if (frozenBiomaskAppearanceV2 !== undefined && !isJsonObject(frozenBiomaskAppearanceV2)) return null;
  if (biomaskDepartureV2.flight && (!isJsonObject(frozenBiomaskAppearanceV2) ||
      hunterBiomaskIdentityV2(normalizeHunterAppearanceV146(frozenBiomaskAppearanceV2)) !== biomaskDepartureV2.flight.maskId)) return null;
  const appearanceSnapshot = configuration.appearanceSnapshotV3;
  if (appearanceSnapshot !== undefined && (!isJsonObject(appearanceSnapshot) || appearanceSnapshot.version !== 1 ||
      !isJsonObject(appearanceSnapshot.identity) || !isJsonObject(appearanceSnapshot.heavyWearV146))) return null;
  const visualOptions = configuration.visualOptions;
  const insertion = normalizePlanetInsertionPlan(configuration.insertion);
  // An accepted trial belongs to this exact departure. An older sidecar cannot
  // acquire it later, and a damaged sidecar cannot silently drop its journal.
  if (configuration.apprenticeTrialV5 !== undefined || baseSave.planetArrivalRun?.configuration.apprenticeTrialV5 !== undefined) {
    const arrival = baseSave.planetArrival;
    if (!arrival || !insertion || !isShipId(configuration.insertionShipId) ||
        !apprenticeTrialIntentForResumeV5(baseSave, configuration.apprenticeTrialV5, insertion,
          configuration.insertionShipId, { runId: departureRunId, missionId: arrival.missionId,
            encounterRun: arrival.encounterRun })) return null;
  }
  if (
    !isJsonObject(inventory) ||
    !isJsonObject(loadout) ||
    !isJsonObject(appearance) ||
    !isJsonObject(visualOptions) ||
    typeof visualOptions.screenShake !== "boolean" ||
    typeof visualOptions.reducedGore !== "boolean" ||
    typeof visualOptions.highContrastVision !== "boolean" ||
    !insertion ||
    (configuration.insertion !== undefined && !isShipId(configuration.insertionShipId)) ||
    ((insertion.method === 'ship' || insertion.team === 'triad') && !evaluateClanShipAccess(baseSave).allowed) ||
    (insertion.method === 'ship' && (!isShipId(configuration.insertionShipId) || !shipSupportsSurfaceInsertion(configuration.insertionShipId))) ||
    (insertion.team === 'triad' && (!isShipId(configuration.insertionShipId) ||
      !expeditionCrewMatchesCabins(baseSave) ||
      !expeditionTrioReady(baseSave.expeditionRoster, baseSave.createdAt, configuration.insertionShipId, insertion) &&
      !companionDeathResumeAllowedV4(baseSave, departureRunId, configuration.insertionShipId, insertion))) ||
    (insertion.shipCloak ? !hasShipInsertionDebit(baseSave.shipInsertionEnergy, baseSave.createdAt,
      configuration.insertionEnergyRunId, configuration.insertionShipId) : configuration.insertionEnergyRunId !== undefined)
  ) {
    return null;
  }

  const normalized = normalizeSave({
    ...baseSave,
    ...(configuration.prostheticsV1 !== undefined ? { prostheticsV1: medical.state } : {}),
    inventory,
    loadout,
    appearance: frozenBiomaskAppearanceV2 ?? appearance,
    ...(isJsonObject(appearanceSnapshot) ? {
      appearanceIdentityV3: appearanceSnapshot.identity,
      customizationV146: { ...baseSave.customizationV146, heavyWear: appearanceSnapshot.heavyWearV146 },
    } : {}),
    settings: {
      ...baseSave.settings,
      difficultyId: sidecar.difficultyId,
      screenShake: visualOptions.screenShake,
      reducedGore: visualOptions.reducedGore,
      highContrastVision: visualOptions.highContrastVision,
      huntAccessibility: visualOptions.huntAccessibility ?? baseSave.settings.huntAccessibility,
    },
  });
  if (normalized.settings.difficultyId !== sidecar.difficultyId) return null;
  // V3 pins the worn look for arrival, hunt and resume. Older sidecars retain
  // their V147 outfit policy, resolved once when entering the runtime.
  if (isJsonObject(appearanceSnapshot)) return normalized;
  const legacyPresentation = resolveHunterPresentationV3(normalized, "campaign", normalizeHunterAppearanceV146);
  // A sidecar that froze its biomask look keeps it; a later wardrobe choice never replaces it.
  return { ...normalized, appearance: frozenBiomaskAppearanceV2 !== undefined ? normalized.appearance : legacyPresentation.appearance,
    appearanceIdentityV3: legacyPresentation.identity };
}

function activeHuntElapsed(sidecar: ActiveHuntSaveV1): number {
  const elapsed = sidecar.configuration.elapsedSeconds;
  return typeof elapsed === "number" && Number.isFinite(elapsed)
    ? Math.max(0, elapsed)
    : 0;
}

function createHuntRunId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `hunt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function DeferredGameScreen() {
  return (
    <section className="screen loading-screen" aria-label="Chargement du jeu">
      <p className="loading-mark" role="status" aria-live="polite">
        Chargement de l’espace de jeu…
      </p>
    </section>
  );
}

const RANK_LABELS = {
  "young-blood": "Jeune Sang",
  blooded: "Blooded",
  elite: "Élite",
  elder: "Ancien",
} as const;

const DIFFICULTY_LABELS = Object.fromEntries(
  DIFFICULTIES.map((difficulty) => [difficulty.id, difficulty.name]),
) as Record<DifficultyId, string>;

const V14_ORIGINAL_MASK_ASSETS = listHunterKitAssets({
  kind: "mask",
  status: "available",
});
const V14_FERAL_SPEARGUN = getHunterKitAsset("feral-speargun");

const BODY_OPTIONS: ReadonlyArray<{
  id: HunterBodyMorphId;
  label: string;
  detail: string;
  image: string;
}> = [
  {
    id: "classic",
    label: "Classique",
    detail: "Athlétique, films 1987–2018",
    image: hunterBodyFullPath("classic"),
  },
  {
    id: "elder",
    label: "Elder",
    detail: "Large, âgé et cicatrisé",
    image: hunterBodyFullPath("elder"),
  },
  {
    id: "super",
    label: "Super",
    detail: "Masse Berserker et cyborg",
    image: hunterBodyFullPath("super"),
  },
  {
    id: "feral",
    label: "Feral",
    detail: "Longiligne et primitif",
    image: hunterBodyFullPath("feral"),
  },
  {
    id: "huntress",
    label: "Huntress",
    detail: "Morphologie étendue licenciée",
    image: hunterBodyFullPath("huntress"),
  },
  {
    id: "young",
    label: "Young Blood",
    detail: "Jeune chasseur plus petit",
    image: hunterBodyFullPath("young"),
  },
];

const PRESET_MEDIA_LABEL: Record<HunterMedia, string> = {
  film: "Film",
  "animated-film": "Animation",
  "video-game": "Jeu",
  comic: "Comic",
  novel: "Roman",
};

const TROPHY_WORKSHOP_ORDER = [
  "clean",
  "prepare",
  "display",
  "rite",
] as const satisfies readonly TrophyWorkshopAction[];

const TROPHY_WORKSHOP_LABELS: Readonly<Record<TrophyWorkshopAction, string>> = {
  clean: "Nettoyer",
  prepare: "Préparer",
  display: "Exposer",
  rite: "Rite du clan",
};

function missionBackground(mission: MissionDefinition): string {
  return backgroundPathForBiome(mission.biome);
}

function targetSprite(
  mission: MissionDefinition,
): { src: string; sheet: boolean } {
  const ecologyId = ECOLOGY_V8_BOSS_ENEMY_IDS[mission.id];
  const ecologyTarget = ecologyId ? ecologyV8EnemyForId(ecologyId) : null;
  if (ecologyTarget) return { src: ecologyTarget.sheetPath, sheet: true };
  if (mission.targetKind === "beast") {
    return { src: "/game/sprites/cryostalker.webp", sheet: false };
  }
  if (mission.targetKind === "yautja") {
    return { src: "/game/sprites/bad-blood.webp", sheet: false };
  }
  return { src: "/game/sprites/v4/commandante-vey.png", sheet: false };
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.max(0, Math.floor(totalSeconds % 60));
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function gradeFor(score: number): string {
  if (score >= 95) return "S";
  if (score >= 80) return "A";
  if (score >= 65) return "B";
  if (score >= 50) return "C";
  return "D";
}

function qualityLabel(result: MissionResult): string {
  if (!result.trophyQuality) return "Aucun";
  return {
    worthy: "Digne",
    blooded: "Blooded",
    elite: "Élite",
    flawless: "Sans défaut",
  }[result.trophyQuality];
}

interface PitReplayHydrationResult {
  replay: PitReplay | null;
  diagnostic: string | null;
}

function hydratePitReplayForOwner(
  ownerSaveCreatedAt: string,
): PitReplayHydrationResult {
  const loaded = loadPitReplayArchive({ ownerSaveCreatedAt });
  if (!loaded.failure) {
    return {
      replay: loaded.archive?.latestReplay ?? null,
      diagnostic: null,
    };
  }
  if (loaded.failure === "corrupt-save") {
    return {
      replay: null,
      diagnostic: "Archive replay THE PIT corrompue détectée. Elle sera réparée sous verrou au prochain match.",
    };
  }
  if (loaded.failure === "incompatible-engine") {
    return {
      replay: null,
      diagnostic: "Archive replay THE PIT créée par un ancien moteur. Elle ne sera pas relue et sera remplacée sous verrou au prochain match.",
    };
  }
  const diagnostic = {
    "future-version": "Archive replay THE PIT d’une version plus récente préservée.",
    "owner-conflict": "Archive replay THE PIT liée à une autre campagne préservée.",
    "read-failed": "Archive replay THE PIT illisible ; aucun effacement tenté.",
    "storage-unavailable": "Archive replay THE PIT indisponible pour cette session.",
  }[loaded.failure];
  return { replay: null, diagnostic };
}

function pitRunSnapshots(pitSave: PitSaveV5): {
  circuitRuns: PitStoredCircuitRuns;
  descentRuns: PitStoredDescentRuns;
} {
  return {
    circuitRuns: Object.fromEntries(
      PIT_FIRST_EDITION_FIGHTER_IDS.map((fighterId) => [
        fighterId,
        getPitCircuitRun(pitSave, fighterId),
      ]),
    ) as PitStoredCircuitRuns,
    descentRuns: Object.fromEntries(
      PIT_FIRST_EDITION_FIGHTER_IDS.map((fighterId) => [
        fighterId,
        getPitDescentRun(pitSave, fighterId),
      ]),
    ) as PitStoredDescentRuns,
  };
}

interface PitWriteLockMessages {
  readonly busy: string;
  readonly unavailable: string;
  readonly unreadable: string;
  readonly replaced: string;
  readonly browser: string;
}

interface PitWriteLockOptions {
  readonly key: string;
  readonly operation: () => PitMatchPersistenceAck;
  readonly failed: (message: string) => PitMatchPersistenceAck;
  readonly notify: (message: string) => void;
  readonly messages: PitWriteLockMessages;
}

function withPitWriteLock({
  key,
  operation,
  failed,
  notify,
  messages,
}: PitWriteLockOptions): Promise<PitMatchPersistenceAck> {
  return new Promise<PitMatchPersistenceAck>((resolve) => {
    let settled = false;
    const settle = (acknowledgement: PitMatchPersistenceAck) => {
      if (settled) return;
      settled = true;
      resolve(acknowledgement);
    };
    const fail = (message: string) => {
      notify(message);
      settle(failed(message));
    };
    const execute = () => {
      try {
        settle(operation());
      } catch {
        fail(messages.browser);
      }
    };
    const runWithFallbackLease = (retriesRemaining = 50) => {
      if (typeof window === "undefined") {
        execute();
        return;
      }
      const lockKey = key + ".write-lock";
      const retryLease = (message: string) => {
        if (retriesRemaining > 0) {
          window.setTimeout(
            () => runWithFallbackLease(retriesRemaining - 1),
            50,
          );
        } else {
          fail(message);
        }
      };
      try {
        const storage = window.localStorage;
        const now = Date.now();
        let heldUntil = 0;
        try {
          const held = JSON.parse(storage.getItem(lockKey) ?? "null") as {
            expiresAt?: unknown;
          } | null;
          heldUntil =
            held && typeof held.expiresAt === "number" ? held.expiresAt : 0;
        } catch {
          heldUntil = 0;
        }
        if (heldUntil > now) {
          retryLease(messages.busy);
          return;
        }

        const token = createHuntRunId();
        storage.setItem(
          lockKey,
          JSON.stringify({ token, expiresAt: now + 2_000 }),
        );
        const claimed = JSON.parse(storage.getItem(lockKey) ?? "null") as {
          token?: unknown;
        } | null;
        if (claimed?.token !== token) {
          retryLease(messages.unavailable);
          return;
        }

        // localStorage has no atomic compare-and-set. Let simultaneous claimants
        // settle, then verify the winning token immediately before the write.
        window.setTimeout(() => {
          let stabilized: { token?: unknown } | null;
          try {
            stabilized = JSON.parse(storage.getItem(lockKey) ?? "null") as {
              token?: unknown;
            } | null;
          } catch {
            retryLease(messages.unreadable);
            return;
          }
          if (stabilized?.token !== token) {
            retryLease(messages.replaced);
            return;
          }
          try {
            execute();
          } finally {
            try {
              const latest = JSON.parse(storage.getItem(lockKey) ?? "null") as {
                token?: unknown;
              } | null;
              if (latest?.token === token) storage.removeItem(lockKey);
            } catch {
              // The short lease expires on its own if confirmation is unavailable.
            }
          }
        }, 25);
      } catch {
        fail(messages.unavailable);
      }
    };

    if (typeof navigator !== "undefined" && navigator.locks) {
      let callbackStarted = false;
      try {
        void navigator.locks
          .request("yautja-the-pit:" + key, () => {
            callbackStarted = true;
            execute();
          })
          .catch(() => {
            if (!callbackStarted) {
              runWithFallbackLease();
              return;
            }
            fail(messages.browser);
          });
      } catch {
        runWithFallbackLease();
      }
    } else {
      runWithFallbackLease();
    }
  });
}

/** V146: the outfit assigned to campaign hunts, else the current appearance. */
function campaignAppearanceV146(save: SaveGame): HunterAppearance {
  return resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance;
}

/** Old archives bind their part to the recorded look, never to a later wardrobe selection. */
function legacyHuntBiomaskIdentityV2(configuration: JsonObject | undefined): string | null {
  const appearance = configuration?.biomaskAppearanceV2 ?? configuration?.appearance;
  return isJsonObject(appearance) ? hunterBiomaskIdentityV2(normalizeHunterAppearanceV146(appearance)) : null;
}

/**
 * V147: the campaign Yautja for THE PIT personal slot: its name, the outfit
 * assigned to the Pit (else the campaign look) and its equipment. Read only.
 */
function pitPersonalFighterV147(save: SaveGame): PitPersonalFighterPropV147 {
  const worn = resolveHunterPresentationV3(save, "pit", normalizeHunterAppearanceV146);
  return createPitPersonalFighterV147({
    hunterName: save.profile.hunterName,
    appearance: worn.appearance,
    appearanceSource: worn.appearanceSource,
    outfitName: worn.outfitName,
    loadout: save.loadout,
  });
}

export default function GameClient() {
  return <CloudAccountV71><CampaignFrontEnd SessionComponent={GameSession} /></CloudAccountV71>;
}

const RESCUE_CLAN_SCREENS_R1EE: ReadonlySet<Screen> = new Set([
  'clan-ship', 'armory', 'customization', 'trophies', 'codex', 'medbay', 'training',
  'justice', 'clan-chronicle', 'clan-war', 'sprite-library',
]);

/** Preparation still belongs to the real clan room. Only an observed entry
 * gives the recovery scene ownership of the hunter and their controls. */
function rescueRecoveryOwnsSceneR1EH(phase: RescueRecoveryReadoutR1EH['phase'] | undefined): boolean {
  return phase !== undefined && !['prepared', 'cancelled', 'closed-returned'].includes(phase);
}

function rescueRecoveryArrivalContextR1EH(save: SaveGame) {
  const docking = save.clanShipDocking;
  return docking?.status === 'aboard' && docking.arrival ? {
    missionId: docking.arrival.missionId,
    craftInstanceId: docking.arrival.craftInstanceId,
    roomId: docking.roomId,
  } : null;
}

/** A stale callback must not create another physical player while rescue owns them. */
function rescuePhysicalActivityRefusalR1EE(save: SaveGame): string | null {
  const recovery = currentSpaceRescueRecoveryR1EH(save)?.readout;
  if (recovery && !['cancelled', 'closed-returned'].includes(recovery.phase))
    return 'Le retour vers ta coque est engagé. Reprends le contrat du cotre avant de commencer une autre activité.';
  const presence = spaceRescuePlayerPresenceR1EE(save);
  if (presence.activeTransfer) return 'Reprends le passage de secours à son dernier seuil confirmé avant de changer de lieu.';
  if (presence.clanArrival) return 'Tu es arrivé au clan par le cotre. Ta coque reste sur sa route ; son accès attend une récupération réelle.';
  if (activeSpaceRescuePresenceR1EF(save)?.interventionActive) return 'Termine l’intervention ou le transport de secours avant de changer de lieu.';
  return null;
}

function GameSession({ entry, onMainMenu }: { entry: CampaignSessionEntry; onMainMenu: () => void }) {
  const gameFocusedV89 = useSyncExternalStore(subscribeGameFocusV89, readGameFocusV89, serverGameFocusV89);
  const reducedMotionV90 = useHomeworldReducedMotionV77();
  const [badlandsNativePlayingV1, setBadlandsNativePlayingV1] = useState(false);
  const [badlandsNativeReturnV1, setBadlandsNativeReturnV1] = useState<"homeworld" | "armory">("armory");
  const [amengiCampaignOriginV1, setAmengiCampaignOriginV1] = useState<"homeworld" | "armory" | "badlands-native" | "mausoleum">("homeworld");
  const [screen, setScreen] = useState<Screen>(entry.location === "new-game" ? "customization" : entry.location === "mission" ? "title" : entry.location === 'rescue-transport' ? 'map' : entry.location);
  const [chronicleReturnScreen, setChronicleReturnScreen] = useState<"deck" | "title" | "homeworld">("deck");
  const [lifePathsOpen, setLifePathsOpen] = useState(false);
  const [legacyVisitR2, setLegacyVisitR2] = useState<{
    scene: LegacySceneR2; site: LegacySiteR2; siteLabel: string; from: "deck" | "homeworld-region-v68" | "trophies";
  } | null>(null);
  const [legacyNoticeR2, setLegacyNoticeR2] = useState("");
  const [newGamePhase, setNewGamePhase] = useState<"identity" | "briefing" | null>(entry.location === "new-game" ? "identity" : null);
  const [hydrated, setHydrated] = useState(false);
  const [nurseryPersistenceError, setNurseryPersistenceError] = useState<string | null>(null);
  const nurseryWriteAttemptRef = useRef<SaveWriteResult | null>(null);
  const mimicryWriteAttemptRefV276 = useRef<SaveWriteResult | null>(null);
  const pendingSocialWriteRef = useRef<{ attempt: SaveWriteResult; updateSerialized: string } | null>(null);
  const reserveCapturePendingUpdateRefV1 = useRef<string | null>(null);
  const [reserveCaptureWritePendingV1, setReserveCaptureWritePendingV1] = useState(false);
  const trackReserveCaptureWriteV1 = useCallback((updateSerialized: string | null) => {
    // The ref guards synchronous navigation; the state also updates disabled
    // controls when two consecutive writer failures have the same error code.
    reserveCapturePendingUpdateRefV1.current = updateSerialized;
    setReserveCaptureWritePendingV1(updateSerialized !== null);
  }, []);
  const reserveFieldExitRef = useRef<{ saveAndExit(): void } | null>(null);
  const [captureExpeditionOpenV2, setCaptureExpeditionOpenV2] = useState(false);
  const [captureExpeditionWritePendingV2, setCaptureExpeditionWritePendingV2] = useState(false);
  const [captureExpeditionMessageV2, setCaptureExpeditionMessageV2] = useState("");
  const [captureExpeditionFailureV2, setCaptureExpeditionFailureV2] = useState("");
  const [captureExpeditionExitRevisionV2, setCaptureExpeditionExitRevisionV2] = useState(0);
  const captureExpeditionCandidateRefV2 = useRef<{ commandKey: string; command: ReserveCaptureExpeditionCommandV2; update: Partial<SaveGame>; message: string } | null>(null);
  const captureExpeditionFinishRefV2 = useRef<HuntCaptureResultV2 | null>(null);
  const captureExpeditionSuspendRefV2 = useRef(false);
  const nurseryPersistenceHealthyRef = useRef(true);
  const [nurseryNextChapterReady, setNurseryNextChapterReady] = useState(false);
  const [nurseryChapterError, setNurseryChapterError] = useState<string | null>(null);
  const [nurseryChapterLoadAttempt, setNurseryChapterLoadAttempt] = useState(0);
  const sessionAliveRef = useRef(true);
  const bibleActionBusyRefV86 = useRef(false);
  const startupResumeRef = useRef(false);
  const arrivalStartupRef = useRef(false);
  const arrivalMountedRunRef = useRef<string | null>(null);
  const menuModeStartedRefV81 = useRef(false);
  const [campaignCatalog, setCampaignCatalog] = useState<CampaignSlotCatalog | null>(null);
  const [campaignCheckpointKind, setCampaignCheckpointKind] = useState<"auto" | "manual" | null>(null);
  const campaignSaveBusy = campaignCheckpointKind !== null;
  const [campaignSaveMessage, setCampaignSaveMessage] = useState<string | null>(null);
  const campaignOperationRef = useRef(false);
  const [huntMusicContext, setHuntMusicContext] = useState<GameMusicContext | null>("exploration");
  const [warHeroMusicContext,setWarHeroMusicContext]=useState<GameMusicContext|null>(null);
  const [warHeroInputOwner,setWarHeroInputOwner]=useState(false);
  const [warHeroExitReady,setWarHeroExitReady]=useState(true);
  const warHeroExitReadyRef=useRef(true);
  const reportWarHeroExitReady=useCallback((ready:boolean)=>{
    warHeroExitReadyRef.current=ready;setWarHeroExitReady(ready);
  },[]);
  const [hubLocation, setHubLocation] = useState<HubLocation>(entry.location === "homeworld" ? "homeworld" : entry.location === "clan-ship" ? "clan-ship" : "deck");
  const [justiceReturnScreen, setJusticeReturnScreen] = useState<HubLocation | "map">("deck");
  const [justiceJurisdiction, setJusticeJurisdiction] = useState<JusticeJurisdictionId>("homeworld");
  const [pitReturnScreen, setPitReturnScreen] = useState<HubLocation>("deck");
  const [save, setSave] = useState<SaveGame>(() =>
    defaultSave(entry.ownerCreatedAt || STABLE_BOOT_TIME),
  );
  // Runtime discoveries and terminal callbacks may occur before React commits.
  // Update this ref alongside every local save so their unions never use stale state.
  const trainingKey = trainingArchetypeV214(save.appearance).key;
  const saveRef = useRef(save);
  const planetaryClockRefV1 = useRef<PlanetaryClockV1 | null>(null);
  const [planetaryClockResetKeyV1, setPlanetaryClockResetKeyV1] = useState(0);
  const planetaryWriteStateRefV1 = useRef<PlanetaryWriteStateV1>({ pending: null });
  const [planetaryPendingWriteKeyV1, setPlanetaryPendingWriteKeyV1] = useState<string | null>(null);
  const planetaryWriterOwnsRefV1 = useRef(false);
  const [planetarySceneOpenV1, setPlanetarySceneOpenV1] = useState(false);
  const planetaryScenesRefV1 = useRef(new Map<symbol, boolean>());
  const [planetaryScenePausedV1, setPlanetaryScenePausedV1] = useState(false);
  const reportPlanetarySceneV1 = useCallback((owner: symbol, active: boolean | null) => {
    if (active === null) planetaryScenesRefV1.current.delete(owner);
    else planetaryScenesRefV1.current.set(owner, active);
    setPlanetaryScenePausedV1([...planetaryScenesRefV1.current.values()].some(active => !active));
  }, []);
  /** Called only after an explicit replacement has been confirmed. A failed
   * import/reset keeps every pending result and the current scene intact. */
  const resetPlanetaryRuntimeV1 = useCallback((replacement: SaveGame) => {
    planetaryClockRefV1.current = readPlanetaryClockV1(replacement.planetaryClockV1, replacement.createdAt);
    planetaryWriteStateRefV1.current.pending = null;
    setPlanetaryPendingWriteKeyV1(null);
    planetaryWriterOwnsRefV1.current = false;
    planetaryScenesRefV1.current.clear();
    setPlanetaryScenePausedV1(false);
    setPlanetarySceneOpenV1(false);
    setPlanetaryClockResetKeyV1(key => key + 1);
  }, []);
  const hunterGauntlet = useHunterGauntletV133(save.createdAt,save.profile.rankId,save.gauntletV134);
  const expeditionOwnerRef = useRef<string | null>(null);
  const [homeworldArrivalV67, setHomeworldArrivalV67] = useState<{ pointId: string; requestId: string } | null>(null);
  const [preparingFirstVoyage, setPreparingFirstVoyage] = useState(false);
  const [selectedMission, setSelectedMission] =
    useState<MissionDefinition | null>(null);
  const [galaxyNavigationState, setGalaxyNavigationState] =
    useState<GalaxyNavigationState>(createGalaxyNavigationState);
  const [earthNoticeV171, setEarthNoticeV171] = useState("");
  const [selectedShipId, setSelectedShipId] =
    useState<ShipId>(DEFAULT_SHIP_ID);
  const [insertionPlan, setInsertionPlan] = useState<PlanetInsertionPlan>(() => ({ ...DEFAULT_PLAN }));
  const [mapReturnScreen, setMapReturnScreen] =
    useState<MapReturnScreen>("deck");
  const [exileFinaleOpen, setExileFinaleOpen] = useState(false);
  // From the first step of an exile duel to its last screen, the closed chronicle waits behind it.
  const [exileDuelLive, setExileDuelLive] = useState(false);
  const [warpReturnScreen, setWarpReturnScreen] = useState<"clan-chronicle" | "deck" | "map">("clan-chronicle");
  const [stationReturnScreen, setStationReturnScreen] =
    useState<StationReturnScreen>("deck");
  const [openedTrophyHallAtPost, setOpenedTrophyHallAtPost] = useState(false);
  const atPersonalTrophyHall = openedTrophyHallAtPost && hubLocation === "deck" && stationReturnScreen === "deck";
  const [chromaticFacilityV115, setChromaticFacilityV115] =
    useState<ChromaticFacilityV115>("ship");
  const [lastResult, setLastResult] = useState<MissionResult | null>(null);
  const [lastMedicalReturnRunIdV1, setLastMedicalReturnRunIdV1] = useState<string | null>(null);
  const [lastRewardSummary, setLastRewardSummary] =
    useState<RewardSummary | null>(null);
  const [lastPitReplay, setLastPitReplay] = useState<PitReplay | null>(null);
  const [pitUnlockedCosmeticIds, setPitUnlockedCosmeticIds] = useState<string[]>([]);
  const [pitCircuitRuns, setPitCircuitRuns] = useState<PitStoredCircuitRuns>({});
  const [pitDescentRuns, setPitDescentRuns] = useState<PitStoredDescentRuns>({});
  const [pitHonorRoute, setPitHonorRoute] = useState<PitHonorRouteRequestV1 | null>(null);
  const [resumableHunt, setResumableHunt] =
    useState<ActiveHuntSaveV1 | null>(null);
  const [huntResumePayload, setHuntResumePayload] =
    useState<HuntResumePayload | null>(null);
  const [huntRuntimeSave, setHuntRuntimeSave] =
    useState<SaveGame | null>(null);
  // Service time is sampled from the live interior controller. Persist at most
  // once per second and at scene boundaries, never once per animation frame.
  const supportServiceDraftRef = useRef<{ ownerCreatedAt: string; baseRevision: number;
    state: HuntSupportFacilitiesV2; elapsed: number; blocked: boolean } | null>(null);
  const [supportServiceWriteBlockedV2, setSupportServiceWriteBlockedV2] = useState(false);
  const [unreadableHuntRecoveryV2, setUnreadableHuntRecoveryV2] = useState<UnreadableHuntRecoveryV2 | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // Ship contact of a space route: `fighting` mounts the on-foot boarding; a `result` kept with
  // `fighting: false` is a fought boarding whose save was refused and waits for a retry.
  const [pendingTemporalRouteV1,setPendingTemporalRouteV1] = useState<{
    action:SpaceRoutesActionV159;
    fingerprint:string; warning:TemporalDepartureWarningV1;
    trigger:"route"|"arrival"; tripId:string;
  }|null>(null);
  const pendingTemporalRouteRefV1 = useRef<typeof pendingTemporalRouteV1>(null);
  const [pendingTemporalProgressionV1,setPendingTemporalProgressionV1] = useState<{
    update:Partial<SaveGame>;fingerprint:string;warning:TemporalDepartureWarningV1;
  }|null>(null);
  const pendingTemporalProgressionRefV1 = useRef<typeof pendingTemporalProgressionV1>(null);
  const [spaceTravelBoardingV1, setSpaceTravelBoardingV1] = useState<{
    contact: SpaceTravelContactStateV1; fighting: boolean; result: ShipBoardingResultV1 | null;
    resultRecordedV13?: boolean;
  } | null>(null);
  // Combat incident of a space route fought at the helm: `fighting` mounts the battle; a `report` kept with
  // `fighting: false` is a fought battle whose save was refused and waits for a retry.
  const [spaceRouteIncidentBattleV1, setSpaceRouteIncidentBattleV1] = useState<{
    pilot: SpaceRouteIncidentPilotStateV1; fighting: boolean; report: SpaceRouteIncidentBattleReportV1 | null;
  } | null>(null);
  const [saveFailure, setSaveFailure] = useState<SaveWriteFailure | null>(null);
  const [saveLoadIssue, setSaveLoadIssue] = useState<SaveLoadFailure | null>(null);
  const [importCandidate, setImportCandidate] = useState<SaveGame | null>(null);
  const [completeImportPlan, setCompleteImportPlan] = useState<CompleteArchiveImportPlan | null>(null);
  const [archiveRecoveryIssue, setArchiveRecoveryIssue] = useState<string | null>(null);
  const [archiveTransferBusy, setArchiveTransferBusy] = useState(false);
  const archiveSelectionRef = useRef(0);
  const [saveTransferMessage, setSaveTransferMessage] = useState<string | null>(null);
  const pendingTerminalRunRef = useRef<string | null>(null);
  const pendingTerminalWriteAttemptRef = useRef<SaveWriteResult | null>(null);
  const [pendingHuntResult, setPendingHuntResult] = useState<{ result: MissionResult; returnToDeck: boolean } | null>(null);
  const [previewMaskWorn, setPreviewMaskWorn] = useState(true);
  const [previewBiomaskInspectionV1, setPreviewBiomaskInspectionV1] = useState(false);
  const [previewViewV180, setPreviewViewV180] = useState<"right" | "left" | "rear">("right");
  // One shared facing value for armory and customization; the rear is schematic only.
  const previewFacing: 1 | -1 = previewViewV180 === "left" ? -1 : 1;
  const togglePreviewFacing = () => setPreviewViewV180(current => current === "left" ? "right" : "left");
  const [previewBodyBuildV186, setPreviewBodyBuildV186] = useState(true);
  const [draftChromaticsV114, setDraftChromaticsV114] = useState<HunterChromaticsV113 | null>(null);
  const [draftAppearanceV146, setDraftAppearanceV146] = useState<HunterAppearance | null>(null);
  const [previewGauntletOpen, setPreviewGauntletOpen] = useState(false);
  const [previewBladesExtended, setPreviewBladesExtended] = useState(false);
  const [previewAiming, setPreviewAiming] = useState(false);
  const [selectedCatalogueEntryId, setSelectedCatalogueEntryId] =
    useState<CatalogueStableId | null>(null);
  const [trophyTutorialOpen, setTrophyTutorialOpen] = useState(false);
  const trophyTutorialEntryRef = useRef<HTMLButtonElement>(null);
  const closeTrophyTutorial = useCallback(() => {
    setTrophyTutorialOpen(false);
    requestAnimationFrame(() => trophyTutorialEntryRef.current?.focus({ preventScroll: true }));
  }, []);
  const [trophyWorkshop, setTrophyWorkshop] = useState<{
    trophyId: string;
    trophyName: string;
    trophyImageUrl?: string;
    action: TrophyWorkshopAction;
  } | null>(null);
  const pendingTrophyCommitRef = useRef<TrophyWorkshopCommitV94 | null>(null);
  const [pendingTrophyCommit, setPendingTrophyCommit] = useState<TrophyWorkshopCommitV94 | null>(null);
  useEffect(() => {
    if (!pendingTrophyCommit) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pendingTrophyCommit]);
  const trophyRecovery = useTrophyRecoveryV94({
    owner: entry.ownerCreatedAt,
    enabled: true,
    saveRef,
    pendingRef: pendingTrophyCommitRef,
    setPending: setPendingTrophyCommit,
    setFailure: setSaveFailure,
    closeWorkshop: () => setTrophyWorkshop(null),
  });
  const medicalStationObserverRefV1 = useRef<PlayerMedicalStationObserverV1 | null>(null);
  const [biomaskWorkshopOpenV2, setBiomaskWorkshopOpenV2] = useState(false);
  const biomaskWorkshopObserverRefV2 = useRef<BiomaskWorkshopObserverV2 | null>(null);
  const [fieldToolPostDisplayV2,setFieldToolPostDisplayV2]=useState<{
    ownerCreatedAt:string;post:FieldToolPostV2|null;
  }|null>(null);
  const [biomaskWorkshopDisplayV2, setBiomaskWorkshopDisplayV2] = useState<{
    ownerCreatedAt: string; presence: BiomaskWorkshopPresenceV2;
  } | null>(null);
  const registerBiomaskWorkshopObserverV2 = useCallback((observer: BiomaskWorkshopObserverV2 | null) => {
    biomaskWorkshopObserverRefV2.current = observer;
  }, []);
  const [medicalStationDisplayV1, setMedicalStationDisplayV1] = useState<{
    ownerCreatedAt: string; presence: PlayerWorkshopPresenceV1;
  } | null>(null);
  const registerMedicalStationObserverV1 = useCallback((observer: PlayerMedicalStationObserverV1 | null) => {
    medicalStationObserverRefV1.current = observer;
  }, []);
  const gameShellRef = useRef<HTMLElement | null>(null);
  const previousScreenRef = useRef<Screen>(screen);
  const audioRef = useRef<GameAudio | null>(null);
  const createSceneAudio = useCallback(() => audioRef.current?.createSceneAudio() ?? null, []);
  const createYautjaVocalAudio = useCallback(() => audioRef.current?.createYautjaVocalChannel() ?? null, []);
  const activeHuntSessionRef = useRef<ActiveHuntSession | null>(null);
  const activeHuntWriteFailureRef = useRef<string | null>(null);
  const settingsDialogRef = useRef<HTMLElement | null>(null);
  const stationDialogRef = useRef<HTMLDivElement | null>(null);
  const missionSettlementRef = useRef(false);
  const [quickAccessOpen, setQuickAccessOpen] = useState(false);
  const [archiveReturnV85, setArchiveReturnV85] = useState<HubLocation>("homeworld");
  // A selected interstellar theatre is handed to the existing ClanWars world
  // picker; never serialized as a fictitious orbit or a second war campaign.
  const [spaceWarPlanetId, setSpaceWarPlanetId] = useState<string | null>(null);
  const [shipAcquisitionReturnV89, setShipAcquisitionReturnV89] = useState<"deck" | "homeworld">("homeworld");
  const [briefingAtAirlock, setBriefingAtAirlock] = useState(false);
  const [shipDrillActive, setShipDrillActive] = useState(false);
  const rescueMissionR1EF = useMemo(() => currentSpaceRescueMissionR1EF(save), [save]);
  const rescueTransportActiveR1EG = !!rescueMissionR1EF?.readout.transport &&
    rescueMissionR1EF.readout.transport.phase !== 'closed';
  const shipStationOpen = screen === "ship" || screen === "map" ||
    screen === "briefing" || screen === "armory" || screen === "customization" ||
    screen === "trophies" || screen === "codex" || screen === "medbay" ||
    screen === "training" || screen === "justice" || screen === "mobility";
  const rescuePresenceR1EE = useMemo(() => spaceRescuePlayerPresenceR1EE(save), [save]);
  const rescueRecoveryR1EH = useMemo(() => currentSpaceRescueRecoveryR1EH(save), [save]);
  const rescueRecoveryReadoutR1EH = rescueRecoveryR1EH?.readout ?? null;
  const rescueRecoveryActiveR1EH = !!rescueRecoveryReadoutR1EH &&
    !['cancelled', 'closed-returned'].includes(rescueRecoveryReadoutR1EH.phase);
  const rescueRecoverySceneR1EH = rescueRecoveryOwnsSceneR1EH(rescueRecoveryReadoutR1EH?.phase);
  const rescueRecoveryReturnedR1EH = rescueRecoveryReadoutR1EH?.phase === 'closed-returned';
  const rescueInterventionActiveR1EF = useMemo(() => !!activeSpaceRescuePresenceR1EF(save)?.interventionActive, [save]);
  const rescuePassageReadoutR1EE = rescuePresenceR1EE.readout;
  const rescueEntryRefusalR1EE = spaceRescuePlayerEntryRefusalR1EE(save);
  const rescueSourceR1EF = !rescuePassageReadoutR1EE?.player && rescuePassageReadoutR1EE?.intervention &&
    rescueInterventionClearForDepartureR1EF(rescuePassageReadoutR1EE) &&
    rescuePassageReadoutR1EE.intervention.player.kind === 'source'
    ? rescuePassageReadoutR1EE.intervention.player : null;
  const rescueCanEnterR1EE = !!rescuePassageReadoutR1EE && rescuePassageReadoutR1EE.phase === 'on-station' &&
    rescuePassageReadoutR1EE.docking?.phase === 'open' &&
    rescueInterventionClearForDepartureR1EF(rescuePassageReadoutR1EE) &&
    !rescueSortieReturnRequiredR1EB(rescuePassageReadoutR1EE) &&
    (!rescuePassageReadoutR1EE.player || rescuePassageReadoutR1EE.player.stage === 'cancelled');
  const personalLegacyOverlayR2 = screen === "legacy-finale-r2" && legacyVisitR2?.site.kind === "ship";
  const rescueOwnsPhysicalSceneR1EE = rescueRecoverySceneR1EH || rescuePresenceR1EE.activeTransfer || rescueInterventionActiveR1EF || rescueTransportActiveR1EG;
  const deckVisible = !rescueOwnsPhysicalSceneR1EE && !rescuePresenceR1EE.clanArrival && !newGamePhase &&
    (screen === "deck" || personalLegacyOverlayR2 || (shipStationOpen && hubLocation === "deck"));
  const clanShipState = normalizeClanShipDocking(save.clanShipDocking, save.createdAt, selectedShipId);
  const clanShipActiveContract = save.clanShipOperations?.activeContract
    ? clanShipContract(save.clanShipOperations.activeContract.contractId) : null;
  const clanShipVisible = !rescueRecoverySceneR1EH && !rescueTransportActiveR1EG && (screen === "clan-ship" || (shipStationOpen && hubLocation === "clan-ship"));
  // Keep the physical room and avatar alive while consulting any of its services,
  // including the council (which has its own full-screen panel).
  const clanShipMounted = !rescueOwnsPhysicalSceneR1EE && (clanShipVisible ||
    (screen === "legacy-finale-r2" && legacyVisitR2?.site.kind === "clan-ship") ||
    (screen === "clan-war" && archiveReturnV85 === "clan-ship" && clanShipState?.status === "aboard"));
  const firstShock = screen === "homeworld" && hydrated ? firstShockActiveO6(save) : null;
  const cohortRace = screen === "homeworld" && hydrated ? activeCohortRaceO6(save) : null;
  const rivalRace = screen === "homeworld" && hydrated ? activeRivalRaceO6(save) : null;
  const littleTrail = screen === "homeworld" && hydrated ? activeLittleTrailO6(save) : null;
  const littleTrailListening = littleTrail !== null;
  const homeworldMounted = !rescueOwnsPhysicalSceneR1EE && !rescuePresenceR1EE.clanArrival && !firstShock && !cohortRace && !rivalRace && !littleTrail && (screen === "homeworld" || (hubLocation === "homeworld" && (shipStationOpen || (screen === "clan-chronicle" && chronicleReturnScreen === "homeworld") || screen === "clan-war" || screen === "sprite-library" || screen === "mausoleum" || screen === "pit" || screen === "pit-narrative" || screen === "homeworld-region-v68" || screen === "homeworld-passage-v67" || screen === "homeworld-expedition" || screen === "glass-desert-expedition" || screen === "ship-acquisition-v89")));
  useEffect(() => {
    if (!hydrated) return;
    const destination = rescueRecoverySceneR1EH || rescuePresenceR1EE.activeTransfer ? 'deck'
      : rescuePresenceR1EE.clanArrival ? 'clan-ship' : rescueInterventionActiveR1EF ? 'map' : null;
    const physicalHub = destination === 'clan-ship' ? 'clan-ship' : 'deck';
    const correctScreen = rescueRecoverySceneR1EH || rescuePresenceR1EE.activeTransfer ? screen === 'deck'
      : rescuePresenceR1EE.clanArrival ? RESCUE_CLAN_SCREENS_R1EE.has(screen) : screen === 'map';
    if (!destination || hubLocation === physicalHub && correctScreen) return;
    // The priority renderer already withholds incompatible scenes. Synchronize
    // their navigation state before the next browser frame after hydration.
    const restore = window.requestAnimationFrame(() => {
      setHubLocation(physicalHub);
      if (!correctScreen) setScreen(destination);
    });
    return () => window.cancelAnimationFrame(restore);
  }, [hydrated, rescueRecoverySceneR1EH, rescuePresenceR1EE.activeTransfer, rescuePresenceR1EE.clanArrival, rescueInterventionActiveR1EF, screen, hubLocation]);

  const previousMasterVolumeRef = useRef(
    save.settings.masterVolume > 0 ? save.settings.masterVolume : 0.8,
  );

  // Charge la progression de l’appareil sans toucher à localStorage au SSR.
  useEffect(() => {
    sessionAliveRef.current = true;
    let hydrationCancelled = false;
    const hydrationTask = window.setTimeout(async () => {
      try {
        if (window.localStorage.getItem(ARCHIVE_TRANSFER_JOURNAL_KEY) !== null) {
          const recovery = await withArchiveTransferLock(() => recoverAnyArchiveV71(window.localStorage));
          if (hydrationCancelled) return;
          if (!recovery.acquired || recovery.value.status === "blocked") {
            setArchiveRecoveryIssue(recovery.acquired ? recovery.value.message : recovery.reason);
            return;
          }
          setSaveTransferMessage(recovery.value.message);
        }
      } catch {
        setArchiveRecoveryIssue("Impossible de vérifier le journal des archives. Aucune sauvegarde partielle ne sera chargée.");
        return;
      }
      if (hydrationCancelled) return;
      const loaded = loadSaveWithStatus();
      const loadedSave = loaded.save;
      if (loaded.loaded && loadedSave.createdAt !== entry.ownerCreatedAt) {
        sessionAliveRef.current = false;
        setArchiveRecoveryIssue("La partie active a changé. Cette session ne peut plus écrire dans les archives.");
        setHydrated(true);
        return;
      }
      saveRef.current = loadedSave;
      setSave(loadedSave);
      if (loadedSave.prologue?.status === "active") { setScreen("prologue"); setNewGamePhase(null); }
      else if (loadedSave.homeworld.regionalLoopM014?.passage?.position) { setScreen("homeworld-regional-loop-m014"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV70NeedsScene(loadedSave.soloV70)) { setScreen("solo-v70"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV90NeedsScene(loadedSave.soloV90)) { setScreen("solo-v90"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV69NeedsScene(loadedSave.soloV69)) { setScreen("solo-v69"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV68NeedsScene(loadedSave.soloV68)) { setScreen("solo-v68"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV67NeedsScene(loadedSave.soloV67)) { setScreen("solo-v67"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (soloV66NeedsScene(loadedSave.soloV66)) { setScreen("solo-v66"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (loadedSave.youthTraining && (youthCampaignNeedsScene(loadedSave.youthTraining) || entry.location === "youth-training")) { setScreen("youth-training"); setNewGamePhase(null); setHubLocation("homeworld"); }
      else if (loadedSave.prologue?.status === "completed" && (entry.location === "prologue" || entry.location === "youth-training" ||
        !["blooded", "adjutant", "elite", "elder", "ancient"].includes(getChronicleRank(loadedSave.prologue.chronicle) ?? ""))) { setScreen("homeworld"); setHubLocation("homeworld"); }
      const worldResume = campaignWorldResumeV70(loadedSave, entry.location);
      if (worldResume) {
        if (worldResume === "homeworld-expedition" || worldResume === "glass-desert-expedition" || worldResume === "homeworld-passage-v67") expeditionOwnerRef.current = loadedSave.createdAt;
        setHubLocation("homeworld"); setNewGamePhase(null); setScreen(worldResume);
      }
      // A stored berth is authoritative even when the last autosave still named
      // the departure deck. Active story/travel and suspended hunts retain priority.
      if ((!worldResume || worldResume === "homeworld") && entry.location !== "mission" && entry.location !== "new-game" &&
          (entry.location === "clan-ship" || loadedSave.clanShipDocking?.status === "aboard" || loadedSave.clanShipDocking?.status === "approach") &&
          (!loadedSave.prologue || (loadedSave.prologue.status === "completed" && ["blooded", "adjutant", "elite", "elder", "ancient"].includes(getChronicleRank(loadedSave.prologue.chronicle) ?? ""))) &&
          !youthCampaignNeedsScene(loadedSave.youthTraining) && !soloV66NeedsScene(loadedSave.soloV66) && !soloV67NeedsScene(loadedSave.soloV67) &&
          !soloV68NeedsScene(loadedSave.soloV68) && !soloV69NeedsScene(loadedSave.soloV69) && !soloV70NeedsScene(loadedSave.soloV70) && !soloV90NeedsScene(loadedSave.soloV90)) {
        setHubLocation("clan-ship"); setNewGamePhase(null); setScreen("clan-ship");
      }
      const exileDeparture = tribunalClanShipDepartureV147(loadedSave.clanShipDocking?.status);
      if (!tribunalAccessV147(loadedSave.tribunalV147).city &&
          entry.location !== "mission" && entry.location !== "new-game" &&
          (exileDeparture || (worldResume && worldResume !== "game-reserve" && worldResume !== "reserve-command") ||
            ["homeworld", "clan-ship", "prologue", "youth-training"].includes(entry.location))) {
        const destination = exileDeparture ? "clan-ship" : "deck";
        setHubLocation(destination); setNewGamePhase(null); setScreen(destination);
      }
      if ((!worldResume || worldResume === 'homeworld') && entry.location !== 'mission' && entry.location !== 'new-game' &&
          loadedSave.wolfCastle && loadedSave.wolfCastle.status !== 'departed' &&
          (!loadedSave.prologue || (loadedSave.prologue.status === 'completed' &&
            ['blooded', 'adjutant', 'elite', 'elder', 'ancient'].includes(getChronicleRank(loadedSave.prologue.chronicle) ?? ''))) &&
          !youthCampaignNeedsScene(loadedSave.youthTraining) && !soloV90NeedsScene(loadedSave.soloV90) &&
          !soloV70NeedsScene(loadedSave.soloV70) && !soloV69NeedsScene(loadedSave.soloV69) &&
          !soloV68NeedsScene(loadedSave.soloV68) && !soloV67NeedsScene(loadedSave.soloV67) && !soloV66NeedsScene(loadedSave.soloV66)) {
        setHubLocation('deck'); setNewGamePhase(null); setScreen('wolf-castle');
      }
      if (loadedSave.buriedCradle && ['active', 'suspended'].includes(loadedSave.buriedCradle.status) &&
          (!worldResume || worldResume === 'homeworld') && entry.location !== 'mission' && entry.location !== 'new-game') {
        setHubLocation('deck'); setNewGamePhase(null);
        setScreen(loadedSave.buriedCradle.status === 'active' ? 'buried-cradle' : 'buried-cradle-briefing');
      }
      // Interior rescue positions belong to the route journal, not to the last
      // menu bookmark. Reopen the available intervention/repli on reload.
      if (activeSpaceRescuePresenceR1EF(loadedSave)?.interventionActive) {
        setHubLocation('deck'); setNewGamePhase(null); setScreen('map');
      }
      if (loadedSave.reserveCaptureExpeditionV2 && loadedSave.reserveCaptureExpeditionV2.status !== "settled") {
        setNewGamePhase(null); setScreen("reserve-command"); setCaptureExpeditionOpenV2(true);
      }
      setSaveLoadIssue(loaded.failure);
      // Never discard a real hunt merely because its campaign could not be read.
      if (!loaded.loaded && loaded.failure) {
        setHydrated(true);
        setArchiveRecoveryIssue("La campagne ne peut pas être chargée. Les données restent protégées ; revenez au menu pour vérifier les archives.");
        setSaveFailure(loaded.failure === "storage-unavailable" ? "storage-unavailable" : "protected-save");
        return;
      }
      setSelectedShipId(loadShipProgression(loadedSave).selectedShipId);
      const replayHydration = hydratePitReplayForOwner(loadedSave.createdAt);
      setLastPitReplay(replayHydration.replay);
      if (replayHydration.diagnostic) setToast(replayHydration.diagnostic);
      const activeHuntResult = loadActiveHuntSave();
      const candidate = activeHuntResult.save;
      let restoredStandardHunt = false;
      if (candidate) {
        const mission = MISSIONS.find(({ id }) => id === candidate.missionId);
        const progress = mission
          ? loadedSave.missionProgress[mission.id]
          : null;
        const allowedDifficultyIds = DIFFICULTIES.filter(
          ({ id }) => id !== "elder" || loadedSave.storyCompleted,
        ).map(({ id }) => id);
        const compatibility =
          mission && progress
            ? checkActiveHuntCompatibility(candidate, {
                ownerSaveCreatedAt: loadedSave.createdAt,
                encounterRun: progress.attempts,
                missionAvailable: progress.status !== "locked",
                allowedMissionIds: MISSIONS.map(({ id }) => id),
                allowedDifficultyIds,
              })
            : { compatible: false as const, reason: "mission" as const };
        const normalizedConfiguration = compatibility.compatible
          ? normalizeHuntConfiguration(loadedSave, candidate)
          : null;
        if (compatibility.compatible && normalizedConfiguration) {
          restoredStandardHunt = true;
          setResumableHunt(candidate);
        }
      }
      if (loadedSave.enforcerPursuitV5?.active) {
        setNewGamePhase(null); setScreen("enforcer-pursuit");
      } else if (activeLifeActivityV2(loadedSave)) {
        setLifePathsOpen(true); setNewGamePhase(null); setScreen("clan-chronicle");
        setChronicleReturnScreen(entry.location === "homeworld" ? "homeworld" : "deck");
      } else if (activeWarpPrototypeSearchV10(loadedSave)) {
        setNewGamePhase(null); setScreen("warp-epochs");
        setWarpReturnScreen("clan-chronicle");
      } else if (loadedSave.amengiCampaignV1?.activeRun && !restoredStandardHunt && !activeSpaceRescuePresenceR1EF(loadedSave)?.interventionActive) {
        const departure = loadedSave.amengiCampaignV1.activeRun.departureContext;
        setAmengiCampaignOriginV1(departure.origin);
        setHubLocation(departure.hubLocation);
        setBadlandsNativeReturnV1(departure.coastReturn);
        setStationReturnScreen(departure.stationReturn);
        setNewGamePhase(null); setScreen("amengi-campaign");
      }
      setCampaignCatalog(loadCampaignSlots());
      setHydrated(true);
      // Hydration is read-only: an incompatible/future sidecar may belong to
      // another tab. Only an explicit new hunt, import or reset can replace it.
    }, 0);
    const audio = new GameAudio();
    audioRef.current = audio;
    return () => {
      hydrationCancelled = true;
      sessionAliveRef.current = false;
      activeHuntSessionRef.current = null;
      // Invalidate the latest request generation, rather than a captured DOM ref.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      ++archiveSelectionRef.current;
      window.clearTimeout(hydrationTask);
      audio.dispose();
      audioRef.current = null;
    };
  }, [entry.location, entry.ownerCreatedAt]);

  useEffect(() => {
    if (!hydrated || screen !== "prologue") return;
    let cancelled = false, settled = false;
    const cancelLoads = new Set<() => void>();
    const fail = () => {
      if (cancelled || settled) return;
      settled = true; window.clearTimeout(deadline);
      for (const cancel of cancelLoads) cancel();
      setNurseryNextChapterReady(false);
      setNurseryChapterError("La cité n’est pas encore chargée. Le titre attendra sa disponibilité sans perdre le duel.");
    };
    // Bound imports, downloads and decoding together: a stalled resource remains retryable.
    const deadline = window.setTimeout(fail, 20_000);
    // The title cannot hand off to a missing chapter or unreadable city art.
    void Promise.all([import("./HomeworldHub"), import("./systems/homeworld")]).then(async ([, world]) => {
      if (cancelled || settled) return;
      const sources = [...new Set([
        trainingSpritePathV214(trainingKey, "youth", "right"),
        ...(trainingCityAtlasV214(trainingKey) ? [trainingCityAtlasV214(trainingKey)!.src] : []),
        ...world.HOMEWORLD_PROPS.map(prop => prop.asset),
        ...world.HOMEWORLD_NPCS.flatMap(npc => {
          const body = world.homeworldNpcPlate(npc.id);
          const morph = body.split("/body/")[1].split("/")[0];
          const dread = morph === "elder" ? "elder" : morph === "huntress" ? "huntress" : morph === "super" ? "veteran" : "classic";
          return [body, body.replace("/full.webp", "/net/full.webp"), `/game/assets/v3/actors/yautja/hunter/dreads/registered/${dread}.webp`];
        }),
        "/game/ship-interior/v21/wall-sanctum.webp", "/game/ship-interior/v20/corridor-wall.webp",
        "/game/ship-interior/v21/wall-machinery.webp", "/game/ship-interior/v21/wall-observatory.webp",
      ])];
      await Promise.all(sources.map(src => new Promise<void>((resolve, reject) => {
        const art = new Image();
        let imageSettled = false;
        const finish = (error?: Error) => {
          if (imageSettled) return;
          imageSettled = true; art.onload = null; art.onerror = null; cancelLoads.delete(cancel);
          if (error) reject(error); else resolve();
        };
        const cancel = () => { finish(new Error("City preload cancelled")); art.removeAttribute("src"); };
        cancelLoads.add(cancel);
        art.onload = () => {
          void art.decode().then(() => {
            finish(art.naturalWidth > 0 && art.naturalHeight > 0 ? undefined : new Error(src));
          }).catch(() => finish(new Error(src)));
        };
        art.onerror = () => finish(new Error(src)); art.src = src;
      })));
      if (!cancelled && !settled) {
        settled = true; window.clearTimeout(deadline);
        setNurseryChapterError(null); setNurseryNextChapterReady(true);
      }
    }).catch(fail);
    return () => {
      cancelled = true; settled = true; window.clearTimeout(deadline);
      for (const cancel of cancelLoads) cancel();
    };
  }, [hydrated, nurseryChapterLoadAttempt, screen, trainingKey]);

  useEffect(() => {
    const archiveChanged = (event: StorageEvent) => {
      if (event.key === ARCHIVE_TRANSFER_JOURNAL_KEY && event.newValue !== null) {
        sessionAliveRef.current = false;
        activeHuntSessionRef.current = null;
        setArchiveRecoveryIssue("Une autre session importe ses archives. Ce jeu est suspendu pour ne pas réécrire les anciennes données ; reprenez après vérification.");
      }
    };
    window.addEventListener("storage", archiveChanged);
    return () => window.removeEventListener("storage", archiveChanged);
  }, []);

  useEffect(() => {
    audioRef.current?.setMix({
      master: save.settings.masterVolume,
      music: save.settings.musicVolume,
      effects: save.settings.effectsVolume,
      muted: save.settings.masterVolume === 0,
    });
  }, [
    save.settings.effectsVolume,
    save.settings.masterVolume,
    save.settings.musicVolume,
  ]);

  const [ceremonyAudio, setCeremonyAudio] = useState<import("./HomeworldChildhoodV175").ChildhoodCeremonyAudioV175>("outside");
  const [recognitionAudio, setRecognitionAudio] = useState<import("./FirstHuntSoloV68").SoloV68RecognitionAudio>("outside");
  const ceremonyOpen = screen === "homeworld" && ceremonyAudio !== "outside";
  const recognitionOpen = screen === "solo-v68" && recognitionAudio !== "outside";
  const ceremonyMusic = ceremonyOpen || recognitionOpen;
  const ceremonyPaused = (ceremonyOpen && ceremonyAudio === "paused") || (recognitionOpen && recognitionAudio === "paused");

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const ambience: GameAudioBiome | null = ceremonyOpen ? "ceremony-brazier"
      : screen === "mission" && selectedMission
        ? (selectedMission.id === "ruins-ancient-guardian" ? null : selectedMission.biome)
        : screen === 'buried-cradle' ? 'fungal'
        : screen === "glass-desert-expedition" ? "desert"
        : screen === "homeworld-expedition" ? "volcano"
        : screen === "homeworld" ? "homeworld-city"
        : screen === "deck" || (shipStationOpen && hubLocation === "deck") ? "ship"
        : null;
    if (ambience) {
      void audio.startAmbience(ambience, { fadeSeconds: 0.8 });
    } else {
      audio.stopAmbience(0.55);
    }
  }, [screen, selectedMission, shipStationOpen, hubLocation, ceremonyOpen]);

  useEffect(() => {
    const apply = () => audioRef.current?.setPaused(settingsOpen || ceremonyPaused || document.hidden);
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, [settingsOpen, ceremonyPaused]);

  const cradleReturnPending = save.buriedCradle?.status === "extracted" &&
    Boolean(save.buriedCradle.returnVisit) && save.buriedCradle.personalShipId === selectedShipId;
  const cradleReturnOnDeck = screen === "deck" && hubLocation === "deck" && cradleReturnPending;
  useEffect(() => {
    const context: GameMusicContext | null = cradleReturnOnDeck ? "cradle-return"
      : ceremonyMusic ? "ceremony-m006"
      : settingsOpen || littleTrailListening || (screen === "buried-cradle-briefing" && cradleReturnPending) || screen === "planet-arrival" || screen === "prologue" || screen === "youth-training" || screen === "solo-v66" || screen === "solo-v67" || screen === "solo-v68" || screen === "solo-v69" || screen === "solo-v70" || screen === "solo-v90" ? null
      : screen === "title" ? "menu"
      : screen === "mission" || exileDuelLive ? huntMusicContext
      : screen === "clan-war" && warHeroInputOwner ? warHeroMusicContext
      : screen === 'buried-cradle' ? 'exploration'
      : screen === "homeworld-regional-loop-m014" || screen === "homeworld-region-v68" || screen === "homeworld-passage-v67" || screen === "game-reserve" || screen === "reserve-command" || screen === "homeworld-expedition" || screen === "glass-desert-expedition" ? "exploration"
      : screen === "map" ? "galaxy"
      : screen === "pit" || screen === "pit-narrative" ? "combat"
      : hubLocation === "homeworld" && (screen === "homeworld" || shipStationOpen) ? "homeworld"
      : "ship";
    const apply = () => {
      void audioRef.current?.setMusicContext(document.hidden && context !== "cradle-return" && context !== "ceremony-m006" ? null : context, { fadeSeconds: 0.5 });
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    return () => document.removeEventListener("visibilitychange", apply);
  }, [screen, settingsOpen, exileDuelLive, huntMusicContext, warHeroMusicContext, warHeroInputOwner, hubLocation, shipStationOpen, cradleReturnOnDeck, cradleReturnPending, littleTrailListening, ceremonyMusic, ceremonyPaused]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [screen]);

  useEffect(() => {
    if (previousScreenRef.current === screen) return;
    previousScreenRef.current = screen;
    const frame = window.requestAnimationFrame(() => {
      const activeScreen = gameShellRef.current?.querySelector<HTMLElement>(
        ":scope > .screen:not([hidden]):not([inert])",
      );
      const station = stationDialogRef.current;
      const focusTarget =
        station?.querySelector<HTMLElement>("[data-screen-focus]") ??
        station?.querySelector<HTMLElement>("h1, h2") ??
        station ??
        activeScreen?.querySelector<HTMLElement>("[data-screen-focus]") ??
        activeScreen?.querySelector<HTMLElement>("h1, h2");
      if (!focusTarget) return;
      if (!focusTarget.hasAttribute("tabindex")) {
        focusTarget.setAttribute("tabindex", "-1");
      }
      focusTarget.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [screen]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!settingsOpen) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const dialog = settingsDialogRef.current;
    const focusableSelector =
      'button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])';
    const focusables = () =>
      dialog
        ? Array.from(
            dialog.querySelectorAll<HTMLElement>(focusableSelector),
          )
        : [];
    const frame = window.requestAnimationFrame(() => {
      focusables()[0]?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (event.repeat) return;
        event.preventDefault();
        if (archiveTransferBusy) return;
        ++archiveSelectionRef.current;
        setImportCandidate(null); setCompleteImportPlan(null);
        setSettingsOpen(false);
        setResetArmed(false);
        return;
      }
      if (event.key !== "Tab") return;
      const controls = focusables();
      if (controls.length === 0) return;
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
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus();
    };
  }, [settingsOpen, archiveTransferBusy]);

  useEffect(() => {
    if (screen !== "deck" || settingsOpen) return;
    const onPause = (event: KeyboardEvent) => {
      if (event.repeat || event.defaultPrevented ||
        !matchesControlAction("hunt.pause", event, save.settings.controlBindings)) return;
      event.preventDefault();
      setSettingsOpen(true);
    };
    document.addEventListener("keydown", onPause);
    return () => document.removeEventListener("keydown", onPause);
  }, [screen, settingsOpen, save.settings.controlBindings]);

  // The ship remains mounted behind installations. Only the active dialog owns
  // keyboard focus; closing it releases the same avatar at the same station.
  useEffect(() => {
    if (!shipStationOpen || settingsOpen || trophyWorkshop) return;
    const dialog = stationDialogRef.current;
    if (!dialog) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const nestedDialog = event.target instanceof Element
        ? event.target.closest('[role="dialog"]') : null;
      if (nestedDialog && nestedDialog !== dialog) return;
      if (event.key === "Escape") {
        event.preventDefault();
        if (activeSpaceRescuePresenceR1EF(saveRef.current)?.interventionActive) setSettingsOpen(true);
        else if (trophyTutorialOpen) closeTrophyTutorial();
        else if (newGamePhase === "identity") setSettingsOpen(true);
        else if (newGamePhase === "briefing") { setNewGamePhase("identity"); setScreen("customization"); }
        else if (screen === "mobility" && saveRef.current.mobilityV1?.active) setToast("Mets la conduite en pause puis remise au hangar ou retour de sécurité.");
        else setScreen(hubLocation);
      } else if (event.key === "Tab") {
        const controls = Array.from(dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
        )).filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first || !last) { event.preventDefault(); dialog.focus(); return; }
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
          event.preventDefault(); first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen, shipStationOpen, trophyWorkshop, trophyTutorialOpen, closeTrophyTutorial, hubLocation, newGamePhase, screen]);

  const playSound = useCallback(
    (
      sound:
        | "ui"
        | "select"
        | "victory"
        | "defeat"
        | "trophy",
    ) => {
      const audio = audioRef.current;
      if (!audio) return;
      void audio.unlock();
      audio[sound]();
    },
    [],
  );

  const playGameplaySound = useCallback((sound: GameSfxId) => {
    const audio = audioRef.current;
    if (!audio) return;
    // Never queue an old shot behind a delayed autoplay unlock.
    void audio.unlock();
    audio.playSfx(sound);
  }, []);

  const playGauntletSignal = useCallback((theme: GauntletThemeV132) => {
    const audio=audioRef.current;
    if (!audio) return;
    void audio.unlock();
    audio.playGauntletSignalV133(theme);
  },[]);

  const reconcileHuntWrite = useCallback(() => {
    const latest = loadActiveHuntSave();
    const session = activeHuntSessionRef.current;
    // setItem can succeed before its confirmation read fails. Recognize only
    // this exact attempted payload, never an arbitrary newer sequence.
    if (session?.lastAttempted && latest.save &&
        JSON.stringify(latest.save) === JSON.stringify(session.lastAttempted)) {
      session.sequence = latest.save.sequence;
      session.lastPersisted = latest.save;
    }
    return latest;
  }, []);

  const reconcileMimicryAttemptV276 = useCallback((): SaveWriteFailure | null => {
    const attempt = mimicryWriteAttemptRefV276.current;
    if (!attempt) return null;
    const reconciled = reconcileSaveWrite(attempt, entry.ownerCreatedAt);
    if (reconciled.status === "refused") { setSaveFailure(reconciled.failure); return reconciled.failure; }
    mimicryWriteAttemptRefV276.current = null;
    if (reconciled.status === "confirmed") {
      const confirmed = retainUnchangedSaveReferencesV276(saveRef.current, reconciled.save);
      saveRef.current = confirmed; setSave(confirmed); setSaveFailure(null);
    }
    return null;
  }, [entry.ownerCreatedAt]);

  // Every direct campaign writer passes the same pending-profile boundary.
  // A failed readback cannot strand a terminal result or authorize a later
  // discovery to replace the exact unconfirmed bytes of the earlier attempt.
  const writeCampaignAfterMimicryV276 = useCallback((next: SaveGame): SaveWriteResult => {
    if (!planetaryWriterOwnsRefV1.current && (planetaryWriteStateRefV1.current.pending ||
      saveRef.current.planetaryExpeditionsV1?.active))
      return { save: saveRef.current, persisted: false, failure: 'protected-save' };
    const failure = reconcileMimicryAttemptV276();
    if (failure) return { save: next, persisted: false, failure };
    const current = saveRef.current;
    let requested = current.createdAt === next.createdAt && current.mimicryProfileV276
      ? { ...next, mimicryProfileV276: current.mimicryProfileV276 } : next;
    if (!planetaryWriterOwnsRefV1.current && current.createdAt === requested.createdAt && current.planetaryExpeditionsV1)
      requested = { ...requested, planetaryExpeditionsV1: current.planetaryExpeditionsV1 };
    const clock = readPlanetaryClockV1(planetaryClockRefV1.current, next.createdAt);
    if (clock && clock.elapsedGameMs >= (requested.planetaryClockV1?.elapsedGameMs ?? 0))
      requested = { ...requested, planetaryClockV1: clock };
    return writeSaveWithStatus(requested);
  }, [reconcileMimicryAttemptV276]);

  const commitPlanetaryCampaignV1 = useCallback((key: string, candidate: SaveGame): boolean => {
    if (!sessionAliveRef.current || candidate.createdAt !== entry.ownerCreatedAt || campaignOperationRef.current ||
      pendingTrophyCommitRef.current || nurseryWriteAttemptRef.current || pendingSocialWriteRef.current ||
      reserveCapturePendingUpdateRefV1.current !== null || pendingTerminalRunRef.current) return false;
    planetaryWriterOwnsRefV1.current = true;
    try {
      const result = commitPlanetaryWriteV1(planetaryWriteStateRefV1.current, key, candidate, {
        ownerCreatedAt: entry.ownerCreatedAt, write: writeCampaignAfterMimicryV276, reconcile: reconcileSaveWrite,
      });
      if (!result.confirmed) { setSaveFailure(result.failure); return false; }
      const confirmed = retainUnchangedSaveReferencesV276(saveRef.current, result.save);
      saveRef.current = confirmed; setSave(confirmed); setSaveFailure(null);
      return true;
    } finally {
      planetaryWriterOwnsRefV1.current = false;
      setPlanetaryPendingWriteKeyV1(planetaryWriteStateRefV1.current.pending?.key ?? null);
    }
  }, [entry.ownerCreatedAt, writeCampaignAfterMimicryV276]);

  const retryPlanetaryPendingWriteV1 = useCallback((): boolean => {
    const pending = planetaryWriteStateRefV1.current.pending;
    if (!pending || pending.key !== 'clock' && !pending.key.startsWith('begin:')) return false;
    if (!commitPlanetaryCampaignV1(pending.key, pending.candidate)) return false;
    if (pending.key.startsWith('begin:') && saveRef.current.planetaryExpeditionsV1?.active?.runId ===
      pending.candidate.planetaryExpeditionsV1?.active?.runId) {
      setScreen('map'); setPlanetarySceneOpenV1(true);
    }
    return true;
  }, [commitPlanetaryCampaignV1]);

  const persist = useCallback((next: SaveGame) => {
    if (!sessionAliveRef.current) return saveRef.current;
    if (planetaryWriteStateRefV1.current.pending || saveRef.current.planetaryExpeditionsV1?.active) {
      setToast('Reprends la reconnaissance et confirme son retour avant de modifier la campagne.');
      return saveRef.current;
    }
    if (reconcileMimicryAttemptV276()) return saveRef.current;
    if (pendingTrophyCommitRef.current) {
      setToast("Un résultat d’atelier attend sa confirmation. Réessayez sa sauvegarde ou exportez le résultat avant de modifier la campagne.");
      return saveRef.current;
    }
    if (nurseryWriteAttemptRef.current) {
      setNurseryPersistenceError("La précédente écriture de jeunesse attend sa vérification. Reprenez son enregistrement avant de changer les réglages.");
      return saveRef.current;
    }
    if (pendingSocialWriteRef.current || reserveCapturePendingUpdateRefV1.current !== null) {
      setToast("La précédente sauvegarde du territoire attend sa vérification. Réessaie cette action avant de changer les réglages.");
      return saveRef.current;
    }
    if (next.createdAt === saveRef.current.createdAt) {
      next = { ...next, exploration: mergeExplorationProgress(saveRef.current.exploration, next.exploration),
        ...(saveRef.current.mimicryProfileV276 ? { mimicryProfileV276: saveRef.current.mimicryProfileV276 } : {}) };
    }
    const session = activeHuntSessionRef.current;
    if (session && isExplorationMission(session.missionId)) {
      const failure = explorationWriteFailure(session, next, reconcileHuntWrite());
      if (failure) {
        setSaveFailure(failure);
        return next;
      }
    }
    if (pendingTerminalRunRef.current) {
      const latest = loadActiveHuntSave();
      const failure: SaveWriteFailure | null = latest.failure
        ? latest.failure === "storage-unavailable" ? "storage-unavailable" : "read-failed"
        : latest.save && latest.save.runId !== pendingTerminalRunRef.current ? "save-conflict" : null;
      if (failure) {
        // A deferred reward must still own its hunt when storage becomes usable.
        // Keep the local result exportable instead of invalidating a new run.
        saveRef.current = next;
        setSave(next);
        setSaveFailure(failure);
        return next;
      }
      const pending = pendingTerminalWriteAttemptRef.current;
      if (pending) {
        // A terminal setItem may have succeeded before its confirmation read.
        // Reconcile that exact receipt before writing again: loading the newer
        // campaign here would authorize unrelated progress from another tab.
        const recovered = reconcileSaveWrite(pending, saveRef.current.createdAt);
        if (recovered.status === "refused") {
          setSaveFailure(recovered.failure);
          return saveRef.current;
        }
        pendingTerminalWriteAttemptRef.current = null;
        if (recovered.status === "confirmed") {
          saveRef.current = recovered.save;
          setSave(recovered.save);
          setSaveFailure(null);
          clearActiveHuntSave({ expectedRunId: pendingTerminalRunRef.current });
          pendingTerminalRunRef.current = null;
          if (JSON.stringify(next) !== JSON.stringify(pending.save)) {
            setToast("Résultat de chasse confirmé. Réessaie cette nouvelle action depuis la campagne actualisée.");
          }
          return recovered.save;
        }
        // No terminal bytes were stored. Retry the retained result first;
        // settings or equipment edits must not replace an unresolved return.
        next = pending.save;
      }
    }
    const result = writeCampaignAfterMimicryV276(next);
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(result.failure);
    if (pendingTerminalRunRef.current) {
      pendingTerminalWriteAttemptRef.current = result.failure === "write-failed" ? result : null;
      if (result.persisted) {
        clearActiveHuntSave({ expectedRunId: pendingTerminalRunRef.current });
        pendingTerminalRunRef.current = null;
      }
    }
    return result.save;
  }, [reconcileHuntWrite, reconcileMimicryAttemptV276, writeCampaignAfterMimicryV276]);

  const commitMimicryProgramV276 = useCallback((program: MimicryProgramV275): boolean => {
    if (!sessionAliveRef.current || saveRef.current.createdAt !== entry.ownerCreatedAt) return false;
    // A capture read failure may have no social write receipt. Its explicit
    // boundary still owns the next campaign confirmation, including programme retries.
    if (reserveCapturePendingUpdateRefV1.current !== null) return false;
    if (reconcileMimicryAttemptV276()) return false;
    if (campaignOperationRef.current || pendingTrophyCommitRef.current || nurseryWriteAttemptRef.current ||
        pendingSocialWriteRef.current || pendingTerminalRunRef.current) return false;
    const current = saveRef.current;
    const profile = createMimicryProfileV276(program, { owner: current.createdAt,
      availableClipIds: availableMimicryClipsV275(mimicryCapturedGoalsV276(null, current.earthV171, current.createdAt)).map(clip => clip.id) });
    if (!profile) return false;
    const session = activeHuntSessionRef.current;
    const next = { ...current, mimicryProfileV276: profile };
    if (session && isExplorationMission(session.missionId)) {
      const failure = explorationWriteFailure(session, next, reconcileHuntWrite());
      if (failure) { setSaveFailure(failure); return false; }
    }
    const result = writeSaveWithStatus(next);
    if (!result.persisted) {
      if (result.failure === "write-failed") mimicryWriteAttemptRefV276.current = result;
      setSaveFailure(result.failure); return false;
    }
    const confirmed = retainUnchangedSaveReferencesV276(current, result.save);
    saveRef.current = confirmed; setSave(confirmed); setSaveFailure(null);
    return true;
  }, [entry.ownerCreatedAt, reconcileHuntWrite, reconcileMimicryAttemptV276]);

  const reconcileNurseryAttempt = useCallback((): boolean => {
    const attempt = nurseryWriteAttemptRef.current;
    if (!attempt) return true;
    const result = reconcileSaveWrite(attempt, entry.ownerCreatedAt);
    if (result.status === "refused") {
      nurseryPersistenceHealthyRef.current = false;
      setSaveFailure(result.failure); setNurseryPersistenceError("Sauvegarde non confirmée ou remplacée par une autre session. La jeunesse reste suspendue ; vos archives sont préservées."); return false;
    }
    nurseryWriteAttemptRef.current = null;
    if (result.status === "confirmed") { saveRef.current = result.save; setSave(result.save); }
    return true;
  }, [entry.ownerCreatedAt]);
  const persistNursery = useCallback((next: SaveGame): boolean => {
    if (pendingTrophyCommitRef.current) return false;
    if (!sessionAliveRef.current || next.createdAt !== entry.ownerCreatedAt) return false;
    const current = saveRef.current;
    if (tribunalBlocksChroniclePromotionV147(current.tribunalV147,
      getChronicleRank(current.prologue?.chronicle), getChronicleRank(next.prologue?.chronicle))) {
      setNurseryPersistenceError("Le rang est gelé. Termine la réparation avant de valider ce rite."); return false;
    }
    if (JSON.stringify(next) === JSON.stringify(current)) {
      // A paused/no-op checkpoint still needs the same durable owner and bytes.
      // Parse without observing: reading another tab must not authorize overwriting it.
      try {
        const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
        const current = raw === null ? null : parseSaveImport(raw).save;
        if (!current || JSON.stringify(current) !== JSON.stringify(saveRef.current)) {
          nurseryPersistenceHealthyRef.current = false; setSaveFailure("save-conflict");
          setNurseryPersistenceError("La sauvegarde a changé dans une autre session. Aucune reprise ni écriture ne remplace ces nouvelles données."); return false;
        }
      } catch {
        nurseryPersistenceHealthyRef.current = false; setSaveFailure("read-failed");
        setNurseryPersistenceError("Le checkpoint ne peut pas être relu. Réessayez sa sauvegarde avant de quitter."); return false;
      }
      nurseryPersistenceHealthyRef.current = true; setNurseryPersistenceError(null); setSaveFailure(null); return true;
    }
    const written = writeCampaignAfterMimicryV276(next);
    if (!written.persisted) {
      nurseryPersistenceHealthyRef.current = false;
      if (written.failure === "write-failed") nurseryWriteAttemptRef.current = written;
      setSaveFailure(written.failure); setNurseryPersistenceError("Sauvegarde de jeunesse refusée. Libérez de l’espace ou rétablissez le stockage, puis réessayez. Aucun chapitre n’a été accordé."); return false;
    }
    nurseryPersistenceHealthyRef.current = true;
    saveRef.current = written.save; setSave(written.save); setSaveFailure(null); setNurseryPersistenceError(null);
    return true;
  }, [entry.ownerCreatedAt, writeCampaignAfterMimicryV276]);
  const checkpointNursery = useCallback((state: NurseryState): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    // The terminal snapshot belongs exclusively to the completion transaction.
    if (saveRef.current.prologue?.status === "completed") return state.phase === "complete";
    const next = withNurseryCheckpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const completeNursery = useCallback(async (receipt: NurseryCompletionReceipt, state: NurseryState): Promise<boolean> => {
    if (!sessionAliveRef.current || !nurseryNextChapterReady || !reconcileNurseryAttempt()) return false;
    const next = withNurseryCompletion(saveRef.current, receipt, state);
    if (!next || !persistNursery(next)) return false;
    setNewGamePhase(null); setHubLocation("homeworld"); setScreen("homeworld");
    setToast("Prologue achevé et sauvegardé. Après la formation et le voyage, ton parcours Unblooded se poursuit dans la cité du clan.");
    return true;
  }, [nurseryNextChapterReady, persistNursery, reconcileNurseryAttempt]);

  const advanceFirstShock = useCallback((order: FirstShockOrderO6, x: number) => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return null;
    const outcome = advanceFirstShockIntoCohortO6(saveRef.current, order, x);
    if (!outcome || !persistNursery(outcome.save)) return null;
    if (order === "return-weapon") setToast(activeCohortRaceO6(outcome.save)
      ? "Le geste joué est consigné. La cohorte t’attend pour la course des sacs."
      : "Le geste joué dans la cour est consigné. La cité t’attend.");
    return { retryAt: outcome.retryAt };
  }, [persistNursery, reconcileNurseryAttempt]);

  const joinCohortRace = useCallback(() => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return;
    const prior = saveRef.current;
    const next = startCohortRaceO6(prior);
    if (next !== prior) persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);

  const advanceCohortRace = useCallback((order: CohortRaceOrderO6) => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = playCohortRaceO6(saveRef.current, order);
    if (!next || !persistNursery(next)) return false;
    if (order.type === "help" || order.type === "partial") setToast("La manche est consignée. Saar t’attend au pied de l’escalier du Conseil pour la livraison.");
    return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const checkpointYouth = useCallback((state: YouthState): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withYouthCheckpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressYouth = useCallback(async (receipts: readonly YouthReceipt[], state: YouthState): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withYouthProgress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const enterYouthTraining = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startYouthCampaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("youth-training");
    return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromYouthTraining = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.youthTraining?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const enterSoloV66 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV66Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v66"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV66 = useCallback((state: SoloV66State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV66Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV66 = useCallback(async (receipts: readonly SoloV66Receipt[], state: SoloV66State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV66Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV66 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV66?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const enterSoloV67 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV67Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v67"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV67 = useCallback((state: SoloV67State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV67Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV67 = useCallback(async (receipts: readonly SoloV67Receipt[], state: SoloV67State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV67Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV67 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV67?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const enterSoloV68 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV68Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v68"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV68 = useCallback((state: SoloV68State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    // The terminal receipt is already durable before the scene offers either exit.
    // The end screen may advance its presentation tick without changing that receipt.
    if (state.phase === "complete" && saveRef.current.soloV68?.status === "completed") return true;
    const next = withSoloV68Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV68 = useCallback(async (receipts: readonly SoloV68Receipt[], state: SoloV68State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV68Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV68 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV68?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const enterSoloV69 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV69Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v69"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV69 = useCallback((state: SoloV69State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV69Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV69 = useCallback(async (receipts: readonly SoloV69Receipt[], state: SoloV69State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV69Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV69 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV69?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const enterSoloV70 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV70Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v70"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV70 = useCallback((state: SoloV70State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV70Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV70 = useCallback(async (receipts: readonly SoloV70Receipt[], state: SoloV70State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV70Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV70 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV70?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    const current = saveRef.current;
    setHubLocation("homeworld");
    setScreen(current.prologue?.templeTriadFirstM017 && soloV90NeedsScene(current.soloV90) ? "solo-v90" : "homeworld");
    return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const enterSoloV90 = useCallback((): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = startSoloV90Campaign(saveRef.current);
    if (!next || !persistNursery(next)) return false;
    setHubLocation("homeworld"); setScreen("solo-v90"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);
  const checkpointSoloV90 = useCallback((state: SoloV90State): boolean => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV90Checkpoint(saveRef.current, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const progressSoloV90 = useCallback(async (receipts: readonly SoloV90Receipt[], state: SoloV90State): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt()) return false;
    const next = withSoloV90Progress(saveRef.current, receipts, state);
    return next !== null && persistNursery(next);
  }, [persistNursery, reconcileNurseryAttempt]);
  const returnFromSoloV90 = useCallback(async (): Promise<boolean> => {
    if (!sessionAliveRef.current || !reconcileNurseryAttempt() || saveRef.current.soloV90?.status !== "completed" || !persistNursery(saveRef.current)) return false;
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [persistNursery, reconcileNurseryAttempt]);

  const recordPitMatch = useCallback((
    result: PitMatchCompleteResult,
    nextCircuitRun?: Extract<
      PitRunTransition,
      { readonly kind: "circuit-persist" }
    >["run"],
  ): Promise<PitMatchPersistenceAck> => {
    const ownerSaveCreatedAt = saveRef.current.createdAt;
    const key = pitSaveStorageKey(ownerSaveCreatedAt);
    const recordedReplay = result.replay
      ? normalizePitReplay(result.replay)
      : null;
    if (recordedReplay) setLastPitReplay(recordedReplay);
    const outcome =
      result.winnerId === null
        ? "draw"
        : result.winnerId === result.leftId
          ? "victory"
          : "defeat";
    const matchResult: PitMatchResult = {
      id: result.resultId,
      mode: result.mode,
      outcome,
      fighterId: result.leftId,
      arenaId: result.arenaId,
      roundsWon: result.leftRoundsWon,
      roundsLost: result.rightRoundsWon,
      roundsDrawn: result.roundsDrawn,
      arcadeEncounterIndex: result.arcadeEncounterIndex,
      arcadeCompleted: result.arcadeCompleted,
      circuitFightIndex: result.circuitFightIndex,
      circuitCompleted: result.circuitCompleted,
      cosmeticRewardIds: result.cosmeticRewardIds,
      completedAt: new Date().toISOString(),
    };
    const resultLabel =
      outcome === "victory" ? "Victoire" : outcome === "defeat" ? "Défaite" : "Égalité";
    const failed = (message: string): PitMatchPersistenceAck => ({
      persisted: false,
      message,
    });

    const persistResult = (): PitMatchPersistenceAck => {
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const loaded = loadPitSave({
          key,
          expectedOwnerSaveCreatedAt: ownerSaveCreatedAt,
        });
        if (loaded.failure) {
          if (loaded.failure === "read-failed" && attempt < 2) continue;
          const message = loaded.failure === "owner-conflict"
            ? "Archives THE PIT liées à une autre campagne : résultat non enregistré."
            : "Archives THE PIT indisponibles : résultat non enregistré.";
          setToast(message);
          return failed(message);
        }

        const current =
          loaded.save ?? createPitSave(ownerSaveCreatedAt, matchResult.completedAt);
        const resultApplication = applyPitResult(current, matchResult);
        let nextPitSave = resultApplication.save;
        let mutationApplied = resultApplication.applied;
        if (nextCircuitRun) {
          const runApplication = persistPitCircuitRun(
            nextPitSave,
            nextCircuitRun,
            matchResult.completedAt,
          );
          nextPitSave = runApplication.save;
          mutationApplied = mutationApplied || runApplication.applied;
        }
        if (!mutationApplied) {
          setPitUnlockedCosmeticIds([...nextPitSave.unlockedCosmeticIds]);
          if (nextCircuitRun) {
            const snapshots = pitRunSnapshots(nextPitSave);
            setPitCircuitRuns(snapshots.circuitRuns);
            setPitDescentRuns(snapshots.descentRuns);
          }
          setToast(resultLabel + " THE PIT déjà enregistrée · aucun doublon créé.");
          return { persisted: true };
        }
        const written = writePitSave(nextPitSave, {
          key,
          expectedOwnerSaveCreatedAt: ownerSaveCreatedAt,
        });
        if (written.persisted && written.save) {
          setPitUnlockedCosmeticIds([...written.save.unlockedCosmeticIds]);
          if (nextCircuitRun) {
            const snapshots = pitRunSnapshots(written.save);
            setPitCircuitRuns(snapshots.circuitRuns);
            setPitDescentRuns(snapshots.descentRuns);
          }
          setToast(resultLabel + " THE PIT enregistrée · aucun gain de campagne.");
          return { persisted: true };
        }
        if (
          attempt < 2 &&
          (written.failure === "stale-sequence" ||
            written.failure === "stale-revision" ||
            written.failure === "read-failed")
        ) {
          continue;
        }
        const message = "Résultat THE PIT non confirmé par le stockage local.";
        setToast(message);
        return failed(message);
      }
      const message = "Résultat THE PIT non confirmé après plusieurs tentatives.";
      setToast(message);
      return failed(message);
    };

    const persistReplay = () => {
      if (!recordedReplay) return;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const loaded = loadPitReplayArchive({ ownerSaveCreatedAt });
        if (
          loaded.failure === "corrupt-save" ||
          loaded.failure === "incompatible-engine"
        ) {
          const cleared = clearPitReplayArchive({ ownerSaveCreatedAt });
          if (!cleared.cleared) {
            setToast(
              loaded.failure === "incompatible-engine"
                ? "Replay THE PIT conservé en mémoire ; archive d'un ancien moteur non remplacée."
                : "Replay THE PIT conservé en mémoire ; archive corrompue non supprimée.",
            );
            return;
          }
        } else if (loaded.failure) {
          if (loaded.failure === "read-failed" && attempt < 2) continue;
          setToast("Replay THE PIT conservé en mémoire ; archive locale non confirmée.");
          return;
        }
        const current = loaded.archive ??
          createPitReplayArchive(ownerSaveCreatedAt, matchResult.completedAt);
        const next = withLatestPitReplay(
          current,
          recordedReplay,
          matchResult.completedAt,
        );
        const written = writePitReplayArchive(next, { ownerSaveCreatedAt });
        if (written.persisted) return;
        if (
          attempt < 2 &&
          (written.failure === "stale-revision" ||
            written.failure === "read-failed")
        ) {
          continue;
        }
        setToast("Replay THE PIT conservé en mémoire ; archive locale non confirmée.");
        return;
      }
    };

    const persistSafely = (): PitMatchPersistenceAck => {
      if (!sessionAliveRef.current || saveRef.current.createdAt !== ownerSaveCreatedAt) {
        const message = "La campagne active a changé : résultat THE PIT non enregistré.";
        setToast(message);
        return failed(message);
      }

      let acknowledgement: PitMatchPersistenceAck;
      try {
        acknowledgement = persistResult();
      } catch {
        const message = "Résultat THE PIT conservé à l’écran, mais son écriture a échoué.";
        setToast(message);
        acknowledgement = failed(message);
      }
      try {
        persistReplay();
      } catch {
        setToast("Replay THE PIT conservé en mémoire ; archive locale non confirmée.");
      }
      return acknowledgement;
    };

    return withPitWriteLock({
      key,
      operation: persistSafely,
      failed,
      notify: setToast,
      messages: {
        busy: "Résultat THE PIT en attente : une autre session écrit les archives.",
        unavailable: "Résultat THE PIT en attente : verrou local indisponible.",
        unreadable: "Résultat THE PIT en attente : verrou local illisible.",
        replaced: "Résultat THE PIT en attente : verrou local repris par une autre session.",
        browser: "Résultat THE PIT non confirmé par le verrou navigateur.",
      },
    });
  }, []);

  const recordPitRunTransition = useCallback((
    transition: PitRunTransition,
  ): Promise<PitMatchPersistenceAck> => {
    const ownerSaveCreatedAt = saveRef.current.createdAt;
    const key = pitSaveStorageKey(ownerSaveCreatedAt);
    const failed = (message: string): PitMatchPersistenceAck => ({
      persisted: false,
      message,
    });

    const persistTransition = (): PitMatchPersistenceAck => {
      if (!sessionAliveRef.current || saveRef.current.createdAt !== ownerSaveCreatedAt) {
        const message = "La campagne active a changé : route THE PIT non enregistrée.";
        setToast(message);
        return failed(message);
      }
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const loaded = loadPitSave({
          key,
          expectedOwnerSaveCreatedAt: ownerSaveCreatedAt,
        });
        if (loaded.failure) {
          if (loaded.failure === "read-failed" && attempt < 2) continue;
          const message = loaded.failure === "owner-conflict"
            ? "Archives THE PIT liées à une autre campagne : route non enregistrée."
            : "Archives THE PIT indisponibles : route non enregistrée.";
          setToast(message);
          return failed(message);
        }

        const updatedAt = new Date().toISOString();
        const current = loaded.save ?? createPitSave(ownerSaveCreatedAt, updatedAt);
        try {
          const application = transition.kind === "circuit-persist"
            ? persistPitCircuitRun(current, transition.run, updatedAt)
            : transition.kind === "circuit-replace"
              ? replacePitCircuitRun(current, transition.run, updatedAt)
              : transition.kind === "descent-persist"
                ? persistPitDescentRun(current, transition.run, updatedAt)
                : replacePitDescentRun(current, transition.run, updatedAt);

          if (!application.applied) {
            const snapshots = pitRunSnapshots(application.save);
            setPitUnlockedCosmeticIds([...application.save.unlockedCosmeticIds]);
            setPitCircuitRuns(snapshots.circuitRuns);
            setPitDescentRuns(snapshots.descentRuns);
            return { persisted: true };
          }

          const written = writePitSave(application.save, {
            key,
            expectedOwnerSaveCreatedAt: ownerSaveCreatedAt,
          });
          if (written.persisted && written.save) {
            const snapshots = pitRunSnapshots(written.save);
            setPitUnlockedCosmeticIds([...written.save.unlockedCosmeticIds]);
            setPitCircuitRuns(snapshots.circuitRuns);
            setPitDescentRuns(snapshots.descentRuns);
            setToast(
              (transition.kind.startsWith("descent") ? "Descente" : "Circuit") +
                " THE PIT enregistré · aucun gain de campagne.",
            );
            return { persisted: true };
          }
          if (
            attempt < 2 &&
            (written.failure === "stale-sequence" ||
              written.failure === "stale-revision" ||
              written.failure === "read-failed")
          ) {
            continue;
          }
          const message = "Route THE PIT non confirmée par le stockage local.";
          setToast(message);
          return failed(message);
        } catch {
          const message = "Transition THE PIT incompatible avec la sauvegarde durable.";
          setToast(message);
          return failed(message);
        }
      }
      const message = "Route THE PIT non confirmée après plusieurs tentatives.";
      setToast(message);
      return failed(message);
    };

    return withPitWriteLock({
      key,
      operation: persistTransition,
      failed,
      notify: setToast,
      messages: {
        busy: "Route THE PIT en attente : une autre session écrit les archives.",
        unavailable: "Route THE PIT en attente : verrou local indisponible.",
        unreadable: "Route THE PIT en attente : verrou local illisible.",
        replaced: "Route THE PIT en attente : verrou local repris par une autre session.",
        browser: "Route THE PIT non confirmée par le verrou navigateur.",
      },
    });
  }, []);

  // City choices are acknowledged only after durable storage confirms the write.
  // A failed write must not announce a completed investigation or apply a reward.
  const persistSocialProgress = useCallback((update: Partial<Pick<SaveGame, "biomaskCampaignV2" | "lifePathsV1" | "apprenticeMentorshipV2" | "badBloodPredationV2" | "badBloodNativeV3" | "enforcerPursuitV5" | "codex" | "badlandsNativeV1" | "amengiCampaignV1" | "supportFacilitiesV2" | "fieldSupplyV3" | "loadout" | "appearance" | "customizationV146" | "prologue" | "quatzaRij" | "bloodedTempleV174" | "eliteRecognitionV174" | "buriedCradle" | "warNarrativeR2M035" | "warConquestR2M037" | "elderPassageJudgmentV168" | "elderMentoringV168" | "elderAssemblyV168" | "elderWorkshopV172" | "eliteMasteryV170" | "companionResidence" | "clanShipIncidents" | "clanShipTrophyHearing" | "clanShipReturnEscort" | "inventory" | "profile" | "homeworld" | "justice" | "tribunalV147" | "gameReserveV66" | "reserveHuntV1" | "reserveCaptureExpeditionV2" | "reserveCaptureIntakeV2" | "lastLooks" | "clanLeaderV212" | "endgameV213" | "homeworldWildsV229" | "homeworldHuntsV242" | "homeworldHuntContentV243" | "homeworldQuestsV244" | "homeworldQuestsV245" | "reserveSurvey" | "homeworldPassageV67" | "homeworldRegionV68" | "parkedSpeeder" | "shipPreparationV88" | "shipAcquisitionV89" | "gauntletV134" | "spaceRoutesV159" | "spaceBoardingJournalV2" | "spaceBoardingResumeV4" | "firstInterstellarV173" | "earthV171" | "queenHuntV163" | "trophies" | "clanShipDocking" | "clanShipOperations" | "clanHullProjectV171" | "wolfCastle" | "planetArrival" | "planetArrivalRun" | "expeditionRoster" | "shipInsertionEnergy" | "shipAppearance" | "playerAnchorage" | "mobilityV1" | "mountsV153" | "mountRidesV156" | "trophyTutorialV6" | "houndsV147" | "prostheticsV1" | "residenceV149" | "residenceLifeV150" | "originV151" | "legacyFinaleR2" | "residenceScenesV154" | "pathObjectsV158" | "heritageV152" | "hardcoreV155" | "blackGodV162" | "exileFinaleV1" | "minorArcsV160" | "warpEpochsV165" | "tantalusV164">>, reviewedTemporal?:TemporalConsentV1): boolean => {
    if (!sessionAliveRef.current) return false;
    const current = saveRef.current;
    if (current.planetaryExpeditionsV1?.active || planetaryWriteStateRefV1.current.pending) return false;
    if (current.spaceRoutesV159?.trip?.distressR1C && update.profile && update.profile.rankId !== current.profile.rankId) {
      const refusal = rescueRankChangeRefusalR1EF(current, current.profile.rankId, update.profile.rankId);
      if (refusal) { setToast(refusal); return false; }
    }
    if (current.amengiCampaignV1?.activeRun && update.amengiCampaignV1 === undefined) {
      setToast("Termine le parcours Amengi engagé avant de modifier les activités de ta campagne."); return false;
    }
    if (pendingTrophyCommitRef.current) {
      setToast("Confirmez la sauvegarde du rite avant de modifier la campagne."); return false;
    }
    if (pendingTerminalRunRef.current) {
      setToast("Termine la sauvegarde du résultat de chasse avant de poursuivre le dossier.");
      return false;
    }
    const updateSerialized = JSON.stringify({ biomaskCampaignV2: update.biomaskCampaignV2, lifePathsV1: update.lifePathsV1, apprenticeMentorshipV2: update.apprenticeMentorshipV2, badBloodPredationV2: update.badBloodPredationV2, badBloodNativeV3: update.badBloodNativeV3, enforcerPursuitV5: update.enforcerPursuitV5, codex: update.codex, badlandsNativeV1: update.badlandsNativeV1, amengiCampaignV1: update.amengiCampaignV1, supportFacilitiesV2: update.supportFacilitiesV2, fieldSupplyV3: update.fieldSupplyV3, loadout: update.loadout, appearance: update.appearance, customizationV146: update.customizationV146, prologue: update.prologue, warNarrativeR2M035: update.warNarrativeR2M035, warConquestR2M037: update.warConquestR2M037, bloodedTempleV174: update.bloodedTempleV174, eliteRecognitionV174: update.eliteRecognitionV174, buriedCradle: update.buriedCradle, elderPassageJudgmentV168: update.elderPassageJudgmentV168, elderWorkshopV172: update.elderWorkshopV172, companionResidence: update.companionResidence, clanShipIncidents: update.clanShipIncidents, clanShipTrophyHearing: update.clanShipTrophyHearing, clanShipReturnEscort: update.clanShipReturnEscort, inventory: update.inventory, profile: update.profile, homeworld: update.homeworld, justice: update.justice, tribunalV147: update.tribunalV147, gameReserveV66: update.gameReserveV66, reserveHuntV1: update.reserveHuntV1, reserveCaptureExpeditionV2: update.reserveCaptureExpeditionV2, reserveCaptureIntakeV2: update.reserveCaptureIntakeV2, lastLooks: update.lastLooks, clanLeaderV212: update.clanLeaderV212, endgameV213: update.endgameV213, homeworldWildsV229: update.homeworldWildsV229, homeworldHuntsV242: update.homeworldHuntsV242, homeworldHuntContentV243: update.homeworldHuntContentV243, homeworldQuestsV244: update.homeworldQuestsV244, homeworldQuestsV245: update.homeworldQuestsV245, reserveSurvey: update.reserveSurvey, homeworldPassageV67: update.homeworldPassageV67, homeworldRegionV68: update.homeworldRegionV68, parkedSpeeder: update.parkedSpeeder, shipPreparationV88: update.shipPreparationV88, shipAcquisitionV89: update.shipAcquisitionV89, gauntletV134: update.gauntletV134, spaceRoutesV159: update.spaceRoutesV159, spaceBoardingJournalV2: update.spaceBoardingJournalV2, spaceBoardingResumeV4: update.spaceBoardingResumeV4, firstInterstellarV173: update.firstInterstellarV173, earthV171: update.earthV171, queenHuntV163: update.queenHuntV163, trophies: update.trophies, clanShipDocking: update.clanShipDocking, clanShipOperations: update.clanShipOperations, wolfCastle: update.wolfCastle, planetArrival: update.planetArrival, planetArrivalRun: update.planetArrivalRun, expeditionRoster: update.expeditionRoster, shipInsertionEnergy: update.shipInsertionEnergy, shipAppearance: update.shipAppearance, playerAnchorage: update.playerAnchorage, mobilityV1: update.mobilityV1, mountsV153: update.mountsV153, mountRidesV156: update.mountRidesV156, trophyTutorialV6: update.trophyTutorialV6, houndsV147: update.houndsV147, prostheticsV1: update.prostheticsV1, residenceV149: update.residenceV149, residenceLifeV150: update.residenceLifeV150, originV151: update.originV151, legacyFinaleR2: update.legacyFinaleR2, residenceScenesV154: update.residenceScenesV154, pathObjectsV158: update.pathObjectsV158, heritageV152: update.heritageV152, hardcoreV155: update.hardcoreV155, blackGodV162: update.blackGodV162, exileFinaleV1: update.exileFinaleV1, minorArcsV160: update.minorArcsV160, warpEpochsV165: update.warpEpochsV165, tantalusV164: update.tantalusV164 });
    const pending = pendingSocialWriteRef.current;
    if (reserveCapturePendingUpdateRefV1.current !== null && reserveCapturePendingUpdateRefV1.current !== updateSerialized) {
      setToast("Le geste de capture attend sa confirmation. Réessaie son enregistrement avant une autre action.");
      return false;
    }
    if (pending) {
      if (reserveIntakeStateChangedV1(pending.attempt.save, current)) {
        trackReserveCaptureWriteV1(pending.updateSerialized);
        if (pending.updateSerialized !== updateSerialized) {
          setToast("Le geste de capture attend sa confirmation. Réessaie son enregistrement avant une autre action.");
          return false;
        }
      }
      const recovered = reconcileSaveWrite(pending.attempt, current.createdAt);
      if (recovered.status === "refused") {
        if (pending.attempt.save.createdAt !== current.createdAt) {
          pendingSocialWriteRef.current = null;
          trackReserveCaptureWriteV1(null);
        }
        setSaveFailure(recovered.failure);
        setToast("Sauvegarde précédente non confirmée : aucune autre progression n’a été remplacée. Réessaie après vérification de la campagne.");
        return false;
      }
      pendingSocialWriteRef.current = null;
      if (recovered.status === "confirmed") {
        trackReserveCaptureWriteV1(null);
        saveRef.current = recovered.save;
        setSave(recovered.save);
        setSaveFailure(null);
        if (pending.updateSerialized === updateSerialized) return true;
        // This request was computed before the preceding write was confirmed.
        // Refresh the caller first; never overwrite that progress with old data.
        setToast("Sauvegarde précédente récupérée. Réessaie cette nouvelle action depuis le dossier actualisé.");
        return false;
      }
    }
    let next = { ...current, ...update };
    if (update.prologue && tribunalBlocksChroniclePromotionV147(current.tribunalV147,
      getChronicleRank(current.prologue?.chronicle), getChronicleRank(update.prologue.chronicle))) {
      setToast("Le rang est gelé. Termine la réparation avant de valider ce rite."); return false;
    }
    const session = activeHuntSessionRef.current;
    if (session && isExplorationMission(session.missionId)) {
      const failure = explorationWriteFailure(session, next, reconcileHuntWrite());
      if (failure) { setSaveFailure(failure); return false; }
    }
    // The current rank and mission ceremonies do not themselves change the
    // galactic calendar. If a later one DOES, the same warning gate applies
    // before any durable write, including an update coming from an elder rite.
    const nextTime=confirmedMainlineYearV1(next),previousTime=confirmedMainlineYearV1(current);
    // Preview the roster after the intended rank/mission command but BEFORE
    // applying any calendar change. This also notices newly recruited allies.
    const stagedBefore={...next,spaceRoutesV159:current.spaceRoutesV159};
    const integrityIssue=nextTime!==previousTime
      ? temporalHistoricalSaveIntegrityV1(stagedBefore,nextTime):null;
    if(integrityIssue){setToast(integrityIssue);return false;}
    const loss=nextTime!==previousTime
      ? temporalDepartureWarningV1(stagedBefore,nextTime):null;
    if(loss&&!temporalConsentMatchesV1(reviewedTemporal,loss,reviewedTemporal?.tripId??"")) {
      const existing=pendingTemporalProgressionRefV1.current;
      if(!existing) {
        const pending={update:structuredClone(update) as Partial<SaveGame>,
          fingerprint:temporalWarningFingerprintV1(current),warning:loss};
        pendingTemporalProgressionRefV1.current=pending;
        setPendingTemporalProgressionV1(pending);
      }
      setToast("Ce rite ou cette mission modifie l'époque et ferait partir des compagnons. Confirme ou annule dans l'avertissement.");
      return false;
    }
    if(loss) {
      const blocked=temporalDeparturePreflightBlockV1(stagedBefore,loss);
      if(blocked) {setToast(blocked);return false;}
      if(!next.spaceRoutesV159 ||
        inspectSpaceRoutesV159(next.spaceRoutesV159,current.createdAt).status!=="valid") {
        setToast("Le nouveau registre temporel n'est pas validé. Rien n'a été écrit.");return false;
      }
      // A future RANK-driven year jump uses the SAME atomic film-departure
      // reducer as a completed route, never just a cosmetic warning.
      const departure=historicalDepartureOnArrivalV1(stagedBefore,next.spaceRoutesV159);
      if(!departure.accepted){setToast(departure.reason);return false;}
      next={...next,...departure.patch};
    }
    const result = writeCampaignAfterMimicryV276(next);
    setSaveFailure(result.failure);
    if (!result.persisted) {
      if (result.failure === "write-failed") pendingSocialWriteRef.current = { attempt: result, updateSerialized };
      if (reserveIntakeStateChangedV1(next, current)) trackReserveCaptureWriteV1(updateSerialized);
      return false;
    }
    trackReserveCaptureWriteV1(null);
    saveRef.current = result.save;
    setSave(result.save);
    return true;
  }, [reconcileHuntWrite, trackReserveCaptureWriteV1, writeCampaignAfterMimicryV276]);

  const flushHuntSupportServiceV2 = useCallback((): boolean => {
    const draft = supportServiceDraftRef.current;
    if (!draft) return true;
    const current = saveRef.current;
    const registry = current.supportFacilitiesV2;
    if (!sessionAliveRef.current || current.createdAt !== draft.ownerCreatedAt || !registry) return false;
    if (JSON.stringify(registry) === JSON.stringify(draft.state)) {
      supportServiceDraftRef.current = null;
      setSupportServiceWriteBlockedV2(false);
      return true;
    }
    if (registry.revision !== draft.baseRevision) {
      // Another confirmed campaign action owns the newer register. Discard only
      // this unconfirmed fraction of service time; never replace the new state.
      supportServiceDraftRef.current = null;
      setSupportServiceWriteBlockedV2(false);
      setToast('Le registre a changé. Le service reprend depuis son dernier état enregistré.');
      return false;
    }
    if (!persistSocialProgress({ supportFacilitiesV2: draft.state })) {
      draft.blocked = true;
      setSupportServiceWriteBlockedV2(true);
      return false;
    }
    supportServiceDraftRef.current = null;
    setSupportServiceWriteBlockedV2(false);
    return true;
  }, [persistSocialProgress]);

  const huntSupportContextV2 = useCallback((observation: ClanShipSupportFacilityObservationV2): HuntSupportFacilityContextV2 | null => {
    const current = saveRef.current;
    const docking = current.clanShipDocking;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt ||
        observation.ownerCreatedAt !== current.createdAt || screen !== 'clan-ship' ||
        !gameFocusedV89 || settingsOpen || trophyWorkshop || archiveTransferBusy || archiveRecoveryIssue ||
        campaignSaveBusy || resumableHunt || pendingHuntResult || activeHuntSessionRef.current || current.planetArrival || current.planetArrivalRun || current.spaceBoardingResumeV4 || current.reserveHuntV1?.active ||
        !tribunalAccessV147(current.tribunalV147).clanShip || docking?.status !== 'aboard' ||
        docking.roomId !== observation.roomId || !observation.active || !observation.accessible ||
        !Number.isFinite(observation.ownerDistancePx) || observation.ownerDistancePx < 0 || observation.ownerDistancePx > 64) return null;
    return { ...observation, paused: false, unlockedKinds: unlockedHuntSupportKindsV2(current) };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt,
    gameFocusedV89, resumableHunt, pendingHuntResult, screen, settingsOpen, trophyWorkshop]);

  const commitHuntSupportFacilityV2 = useCallback((command: HuntSupportFacilityCommandV2,
    observation: ClanShipSupportFacilityObservationV2): { ok: boolean; message: string } => {
    const context = huntSupportContextV2(observation);
    if (!context) return { ok: false, message: 'Rejoins le poste actif de cette installation avant de confirmer.' };
    if (!flushHuntSupportServiceV2()) return { ok: false, message: 'Le service attend la confirmation de sa sauvegarde. Réessaie depuis le registre.' };
    const current = saveRef.current;
    const initialized = campaignHuntSupportStateV2(current);
    if (!initialized.ok || !initialized.state) return { ok: false, message: 'Le registre des soutiens ne peut pas être chargé.' };
    const result = applyHuntSupportFacilityV2(initialized.state, command, context, current.profile.clanMarks);
    if (!result.ok) return { ok: false, message: result.message };
    // Preparing at the post also selects the corresponding native arsenal model.
    // The existing armor-capacity and family-unlock rules still decide admission.
    const equipped = command.type === 'assign' && command.kind ? equipProducedArsenal(current, command.kind) : null;
    if (equipped && !equipped.ok) return { ok: false, message: equipped.failure === 'capacity-exceeded'
      ? 'L’armure ne permet pas cet emport. Ajuste ton équipement avant de préparer cet éclaireur.'
      : 'La famille de reconnaissance doit être débloquée avant de préparer cet éclaireur.' };
    if (!persistSocialProgress({ supportFacilitiesV2: result.state,
      profile: { ...current.profile, clanMarks: result.clanMarks },
      ...(equipped?.ok ? { loadout: equipped.save.loadout, appearance: equipped.save.appearance } : {}) })) {
      return { ok: false, message: 'Sauvegarde non confirmée. Aucune opération supplémentaire n’a été engagée ; réessaie.' };
    }
    return { ok: true, message: equipped?.ok ? 'Éclaireur préparé, équipé et enregistré pour la prochaine chasse.' : result.message };
  }, [flushHuntSupportServiceV2, huntSupportContextV2, persistSocialProgress]);

  const advanceHuntSupportFacilityV2 = useCallback((seconds: number, observation: ClanShipSupportFacilityObservationV2) => {
    const context = huntSupportContextV2(observation);
    if (!context || !Number.isFinite(seconds) || seconds <= 0) return;
    const current = saveRef.current;
    const registry = current.supportFacilitiesV2;
    if (!registry?.operation) return;
    let draft = supportServiceDraftRef.current;
    if (draft && (draft.ownerCreatedAt !== current.createdAt || draft.baseRevision !== registry.revision)) {
      supportServiceDraftRef.current = null;
      setSupportServiceWriteBlockedV2(false);
      draft = null;
    }
    if (draft?.blocked) return;
    const before = draft?.state ?? registry;
    const next = stepHuntSupportFacilityV2(before, Math.min(seconds, 0.05), context);
    if (next === before) return;
    const elapsed = (draft?.elapsed ?? 0) + Math.min(seconds, 0.05);
    supportServiceDraftRef.current = { ownerCreatedAt: current.createdAt, baseRevision: registry.revision,
      state: next, elapsed, blocked: false };
    if (elapsed >= 1 || !next.operation) flushHuntSupportServiceV2();
  }, [flushHuntSupportServiceV2, huntSupportContextV2]);

  const commitFieldSupplyRestockV3 = useCallback((command: FieldSupplyRestockCommandV3,
    observation: ClanShipSupportFacilityObservationV2): { ok: boolean; message: string } => {
    const observed = huntSupportContextV2(observation);
    if (!observed || observed.kind !== 'drone-bay') return { ok: false, message: 'Rejoins le poste de la baie de reconnaissance pour réapprovisionner la mallette.' };
    if (!flushHuntSupportServiceV2()) return { ok: false, message: 'Confirme la sauvegarde du service en cours avant de réapprovisionner la mallette.' };
    const current = saveRef.current;
    const initialized = campaignFieldSupplyStateV3(current);
    if (!initialized.ok || !initialized.state) return { ok: false, message: initialized.message };
    const result = applyFieldSupplyRestockV3(initialized.state, command, {
      ...observed, ...campaignFieldSupplyAccessV3(current),
      huntActive: !!resumableHunt || !!activeHuntSessionRef.current || !!current.planetArrival,
    }, current.profile.clanMarks);
    if (!result.ok) return { ok: false, message: result.message };
    if (!persistSocialProgress({ fieldSupplyV3: result.state, profile: { ...current.profile, clanMarks: result.clanMarks } })) {
      return { ok: false, message: 'Réapprovisionnement non confirmé. Aucune autre dose n’a été achetée ; réessaie depuis le registre.' };
    }
    return { ok: true, message: result.message };
  }, [flushHuntSupportServiceV2, huntSupportContextV2, persistSocialProgress, resumableHunt]);

  const supportFacilityViewV2 = campaignHuntSupportStateV2(save);
  const fieldSupplyViewV3 = campaignFieldSupplyStateV3(save);
  const fieldSupplyAccessV3 = campaignFieldSupplyAccessV3(save);
  const fieldSuppliesControlV3: FieldSupplyControlledV3 | undefined = fieldSupplyViewV3.ok && fieldSupplyViewV3.state ? {
    state: fieldSupplyViewV3.state, clanMarks: save.profile.clanMarks, capacities: fieldSupplyAccessV3.capacities,
    unlockedGearIds: fieldSupplyAccessV3.unlockedGearIds, equippedGearIds: save.loadout.gearIds,
    onRestock: commitFieldSupplyRestockV3, blocked: supportServiceWriteBlockedV2 || !!resumableHunt,
  } : undefined;
  const supportModelV2 = selectedProducedArsenal(save.appearance, 'recon-drone');
  const supportEmbarkReadyV2 = !!supportFacilityViewV2.state && !!supportModelV2 && isHuntScoutKindV1(supportModelV2.id) &&
    supportFacilityViewV2.state.preparedKind === supportModelV2.id &&
    huntSupportReadyV2(supportFacilityViewV2.state, supportModelV2.id) && unlockedHuntSupportKindsV2(save).includes(supportModelV2.id);
  const supportFacilitiesControlV2: HuntSupportFacilityControlledV2 | undefined = supportFacilityViewV2.ok && supportFacilityViewV2.state ? {
    state: supportFacilityViewV2.state, clanMarks: save.profile.clanMarks, unlockedKinds: unlockedHuntSupportKindsV2(save),
    onAction: commitHuntSupportFacilityV2, onAdvance: advanceHuntSupportFacilityV2, onCheckpoint: flushHuntSupportServiceV2,
    checkpointFailed: supportServiceWriteBlockedV2, onRetry: flushHuntSupportServiceV2,
    fieldSupplies: fieldSuppliesControlV3,
  } : undefined;

  const commitLastLook = useCallback((change: LookChange) => {
    if (!sessionAliveRef.current || !gameFocusedV89 || settingsOpen || campaignSaveBusy || archiveTransferBusy ||
        archiveRecoveryIssue || saveRef.current.createdAt !== entry.ownerCreatedAt) return false;
    const lastLooks = advanceLook(saveRef.current.lastLooks, change);
    return lastLooks !== null && persistSocialProgress({ lastLooks });
  }, [gameFocusedV89, settingsOpen, campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue,
    entry.ownerCreatedAt, persistSocialProgress]);

  const playerWorkshopPresenceV1 = useCallback((): PlayerWorkshopPresenceV1 => {
    if (screen !== "medbay") return { kind: "remote" };
    if (hubLocation === "homeworld") return playerHomeworldWorkshopPresenceV1(saveRef.current);
    if (hubLocation === "deck") return playerShipWorkshopPresenceV1(medicalStationObserverRefV1.current?.() ?? null);
    return { kind: "remote" };
  }, [screen, hubLocation]);

  // Rendering uses the confirmed entry observation; each treatment separately
  // rechecks the live actor through playerWorkshopPresenceV1 above.
  const medicalWorkshopDisplayPresenceV1: PlayerWorkshopPresenceV1 = screen !== "medbay" ? { kind: "remote" }
    : hubLocation === "homeworld" ? playerHomeworldWorkshopPresenceV1(save)
      : hubLocation === "deck" && medicalStationDisplayV1?.ownerCreatedAt === save.createdAt
        ? medicalStationDisplayV1.presence : { kind: "remote" };

  const commitPlayerProstheticsV1 = useCallback((command: PlayerProstheticsCommandV1) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "medbay" ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        pendingHuntResult || resumableHunt || activeHuntSessionRef.current || current.planetArrival || current.planetArrivalRun || current.spaceBoardingResumeV4 || current.reserveHuntV1?.active ||
        current.reserveCaptureExpeditionV2 && current.reserveCaptureExpeditionV2.status !== "settled")
      return { ok: false, message: "L’intervention attend la fin de la chasse et la disponibilité du dossier." };
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (rescueRefusal) return { ok: false, message: rescueRefusal };
    const result = transactPlayerProstheticsV1(current.prostheticsV1, {
      ownerCreatedAt: current.createdAt, clanMarks: current.profile.clanMarks,
      isBadBlood: current.justice.declaration === "bad-blood", presence: playerWorkshopPresenceV1(), now: new Date().toISOString(),
    }, command);
    const patch = playerProstheticsSavePatchV1(result, current.profile);
    if (!result.ok || !patch) return { ok: false, message: result.message };
    if (!persistSocialProgress(patch)) return { ok: false, message: "Intervention non confirmée dans la sauvegarde. Relisez le dossier avant de réessayer." };
    return { ok: true, message: result.message };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, persistSocialProgress, playerWorkshopPresenceV1, resumableHunt, screen, settingsOpen]);

  // Display only the confirmed owner-bound observation. Transactions below
  // re-read the live actor and session; a rendered quote grants no service access.
  const biomaskWorkshopDisplayPresenceV2: BiomaskWorkshopPresenceV2 = hubLocation === "homeworld"
    ? homeworldBiomaskWorkshopPresenceV2(save)
    : hubLocation === "deck" && biomaskWorkshopDisplayV2?.ownerCreatedAt === save.createdAt
      ? biomaskWorkshopDisplayV2.presence : { kind: "remote", inInteractionRange: false };
  const biomaskWorkshopDisplayContextV2: BiomaskWorkshopContextV2 = {
    ...biomaskWorkshopDisplayPresenceV2, ownerCreatedAt: save.createdAt,
    active: hydrated && save.createdAt === entry.ownerCreatedAt && !newGamePhase &&
      (screen === "armory" || screen === "customization"),
    accessible: hubLocation !== "homeworld" || tribunalAccessV147(save.tribunalV147).city,
    paused: !gameFocusedV89 || settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy,
    huntActive: !!(pendingHuntResult || resumableHunt || save.biomaskCampaignV2?.activeSortie || save.planetArrival ||
      save.planetArrivalRun || save.spaceBoardingResumeV4 || save.reserveHuntV1?.active ||
      save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled"),
  };

  const biomaskWorkshopContextV2 = useCallback((): BiomaskWorkshopContextV2 => {
    const current = saveRef.current;
    const presence: BiomaskWorkshopPresenceV2 = hubLocation === "homeworld"
      ? homeworldBiomaskWorkshopPresenceV2(current)
      : hubLocation === "deck" ? shipBiomaskWorkshopPresenceV2(biomaskWorkshopObserverRefV2.current?.() ?? null)
        : { kind: "remote", inInteractionRange: false };
    return { ...presence, ownerCreatedAt: current.createdAt,
      active: sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && !newGamePhase &&
        (screen === "armory" || screen === "customization"),
      accessible: hubLocation !== "homeworld" || tribunalAccessV147(current.tribunalV147).city,
      paused: !gameFocusedV89 || settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy,
      huntActive: !!(pendingHuntResult || resumableHunt || activeHuntSessionRef.current || current.planetArrival ||
        current.planetArrivalRun || current.spaceBoardingResumeV4 || current.reserveHuntV1?.active ||
        current.reserveCaptureExpeditionV2 && current.reserveCaptureExpeditionV2.status !== "settled") };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt,
    gameFocusedV89, hubLocation, newGamePhase, pendingHuntResult, resumableHunt, screen, settingsOpen]);

  const openBiomaskWorkshopV2 = useCallback(() => {
    const current = saveRef.current, context = biomaskWorkshopContextV2();
    if (!context.active || context.paused) return;
    const initialized = initializeBiomaskCampaignV2(current.biomaskCampaignV2, current.createdAt);
    const maskId = hunterBiomaskIdentityV2(campaignAppearanceV146(current));
    if (initialized.ok && initialized.state && maskId && !context.huntActive && !initialized.state.activeSortie) {
      const registered = registerBiomaskPieceV2(initialized.state, { ownerCreatedAt: current.createdAt,
        expectedRevision: initialized.state.revision, maskId });
      if (!registered.ok || !registered.repeated && !persistSocialProgress({ biomaskCampaignV2: registered.state })) {
        setToast(registered.ok ? "Le registre du biomask attend sa sauvegarde. Réessaie d’ouvrir l’établi." : registered.message); return;
      }
    }
    setBiomaskWorkshopOpenV2(true);
  }, [biomaskWorkshopContextV2, persistSocialProgress]);

  const commitBiomaskWorkshopV2 = useCallback((command: BiomaskWorkshopCommandV2) => {
    const current = saveRef.current, context = biomaskWorkshopContextV2();
    if (!biomaskWorkshopOpenV2 || !context.active || context.paused || context.huntActive)
      return { ok: false, message: "L’intervention attend la fin de la chasse et la disponibilité de la sauvegarde." };
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (rescueRefusal) return { ok: false, message: rescueRefusal };
    const initialized = initializeBiomaskCampaignV2(current.biomaskCampaignV2, current.createdAt);
    if (!initialized.ok || !initialized.state) return { ok: false, message: initialized.message };
    const result = applyBiomaskWorkshopV2(initialized.state, command, context, current.profile.clanMarks);
    if (!result.ok) return { ok: false, message: result.message };
    if (!result.repeated && !persistSocialProgress({ biomaskCampaignV2: result.state,
      profile: { ...current.profile, clanMarks: result.clanMarks } }))
      return { ok: false, message: "L’intervention n’est pas confirmée dans la sauvegarde. Le devis reste à vérifier avant de réessayer." };
    return { ok: true, message: result.message };
  }, [biomaskWorkshopContextV2, biomaskWorkshopOpenV2, persistSocialProgress]);

  const biomaskWorkshopV2 = <section className="panel" aria-label="Établi du biomask" data-biomask-workshop-entry-v2>
    <h3>Établi du biomask</h3>
    <p>Consulte les pièces enregistrées et l’intégrité du masque équipé. Les réparations se font au poste de l’armurerie du vaisseau ou à l’établi des Forges du monde natal.</p>
    {!biomaskWorkshopOpenV2 ? <button type="button" className="alien-button" onClick={openBiomaskWorkshopV2}
      disabled={!biomaskWorkshopDisplayContextV2.active || biomaskWorkshopDisplayContextV2.paused}>Ouvrir l’établi du biomask</button>
      : <Suspense fallback={<p>Ouverture de l’établi…</p>}><BiomaskWorkshopPanelV2
        state={save.biomaskCampaignV2} ownerCreatedAt={save.createdAt} appearance={campaignAppearanceV146(save)}
        selectedMaskId={hunterBiomaskIdentityV2(campaignAppearanceV146(save))} clanMarks={save.profile.clanMarks}
        context={biomaskWorkshopDisplayContextV2} onCommand={commitBiomaskWorkshopV2}
        onClose={() => setBiomaskWorkshopOpenV2(false)} /></Suspense>}
  </section>;

  const elderRiteAvailable = useCallback((allowLifeOperation = false) => sessionAliveRef.current &&
    saveRef.current.createdAt === entry.ownerCreatedAt && screen === "clan-chronicle" &&
    !(saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") &&
    (allowLifeOperation || !activeLifeActivityV2(saveRef.current)) &&
    gameFocusedV89 && !settingsOpen && !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy &&
    !pendingTemporalRouteRefV1.current && !pendingTemporalProgressionRefV1.current &&
    !resumableHunt && !activeHuntSessionRef.current,
  [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    resumableHunt, screen, settingsOpen]);

  const onLifePathActionV1 = useCallback((command: LifePathCommandV1): boolean => {
    if (!lifePathsOpen || !elderRiteAvailable(true)) return false;
    const outcome = actLifePathV1(saveRef.current, command);
    if (!outcome.ok) { setToast(outcome.message); return false; }
    if (!persistSocialProgress({ lifePathsV1: outcome.state })) return false;
    if (command.type !== "field") setToast(outcome.message);
    return true;
  }, [elderRiteAvailable, lifePathsOpen, persistSocialProgress]);

  const onApprenticeActionV2 = useCallback((command: ApprenticeMentorshipCommandV2): boolean => {
    if (!lifePathsOpen || !elderRiteAvailable(true) || command.type === "trial-assemble" || command.type === "trial-recognize" || command.type === "trial-return") return false;
    const outcome = actApprenticeMentorshipV2(saveRef.current, command);
    if (!outcome.ok) { setToast(outcome.message); return false; }
    if (!persistSocialProgress({ apprenticeMentorshipV2: outcome.state })) return false;
    if (command.type !== "field") setToast(outcome.message);
    return true;
  }, [elderRiteAvailable, lifePathsOpen, persistSocialProgress]);

  const onBadBloodPredationCommandV2 = useCallback((command: BadBloodPredationCommandV2): { ok: boolean; message: string } => {
    if (!lifePathsOpen || !elderRiteAvailable(true)) return { ok: false, message: "Rouvre le dossier depuis la campagne active." };
    const outcome = actBadBloodPredationV2(saveRef.current, command);
    if (!outcome.ok) return outcome;
    if (!persistSocialProgress({ badBloodPredationV2: outcome.save.badBloodPredationV2,
      justice: outcome.save.justice, profile: outcome.save.profile })) {
      return { ok: false, message: "Le geste n’a pas été confirmé. La dernière position enregistrée est conservée." };
    }
    return { ok: true, message: outcome.message };
  }, [elderRiteAvailable, lifePathsOpen, persistSocialProgress]);

  const onBadBloodNativeCommandV3 = useCallback((command: BadBloodNativeCommandV3): boolean => {
    if (!lifePathsOpen || !elderRiteAvailable(true)) return false;
    const outcome = actBadBloodNativeV3(saveRef.current, command);
    if (!outcome.ok) { setToast(outcome.message); return false; }
    if (!persistSocialProgress({ badBloodNativeV3: outcome.save.badBloodNativeV3,
      justice: outcome.save.justice, profile: outcome.save.profile, hardcoreV155: outcome.save.hardcoreV155 })) return false;
    if (command.type !== "checkpoint") setToast(outcome.message);
    return true;
  }, [elderRiteAvailable, lifePathsOpen, persistSocialProgress]);

  const onEnforcerPursuitCommandV5 = useCallback((command: EnforcerPursuitCommandV5): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "enforcer-pursuit" ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || activeHuntSessionRef.current || pendingHuntResult || command.type === "start" || command.type === "consume") return false;
    const before = current.enforcerPursuitV5?.active;
    const outcome = actEnforcerPursuitV5(current, command);
    if (!outcome.ok) { setToast(outcome.message); return false; }
    if (!persistSocialProgress({ enforcerPursuitV5: outcome.save.enforcerPursuitV5, justice: outcome.save.justice })) return false;
    if (command.type !== "checkpoint") setToast(outcome.message);
    if (command.type === "settle" && before && !saveRef.current.enforcerPursuitV5?.active) {
      if (saveRef.current.justice.detention) {
        setJusticeJurisdiction("clan-core"); setJusticeReturnScreen("map"); setScreen("justice");
      } else if (before.destination.kind === "hunt") {
        setSelectedMission(MISSION_BY_ID[before.destination.missionId]);
        setPreparingFirstVoyage(false); setBriefingAtAirlock(false); setScreen("briefing");
      } else setScreen("map");
    }
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, persistSocialProgress, resumableHunt, screen, settingsOpen]);

  // The departure owner, rather than a portable dossier, starts the encounter.
  // A passage is only consumed in the later atomic arrival/route write.
  const checkEnforcerDepartureV5 = useCallback((destination: EnforcerPursuitDestinationV5): "clear" | "clearance" | false => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !gameFocusedV89 || settingsOpen ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt || activeHuntSessionRef.current || pendingHuntResult) return false;
    const gate = enforcerPursuitGateV5(current, destination);
    if (gate.kind === "clear" || gate.kind === "clearance") return gate.kind;
    if (gate.kind === "active") { setScreen("enforcer-pursuit"); setToast(gate.reason); return false; }
    if (gate.kind === "blocked") { setToast(gate.reason); return false; }
    const result = actEnforcerPursuitV5(current, { type: "start", destination,
      expectedRevision: current.enforcerPursuitV5?.revision ?? 0 });
    if (!result.ok) { setToast(result.message); return false; }
    if (!persistSocialProgress({ enforcerPursuitV5: result.save.enforcerPursuitV5, justice: result.save.justice })) return false;
    // Interception precedes the journey: any previous temporal review must be
    // read again after its outcome, against the new, confirmed campaign.
    pendingTemporalRouteRefV1.current = null; setPendingTemporalRouteV1(null);
    pendingTemporalProgressionRefV1.current = null; setPendingTemporalProgressionV1(null);
    setNewGamePhase(null); setScreen("enforcer-pursuit"); setToast(result.message);
    return false;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, persistSocialProgress, resumableHunt, settingsOpen]);

  const onEliteRecognitionCommandV174 = useCallback((command: EliteRecognitionCommand) => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre la salle depuis le dossier de la campagne active." };
    const outcome = commitEliteRecognition(saveRef.current, command);
    if (!outcome.ok) return outcome;
    return persistSocialProgress({ eliteRecognitionV174: outcome.state, ...(outcome.prologue ? { prologue: outcome.prologue } : {}) })
      ? { ok: true, message: outcome.message }
      : { ok: false, retryable: true, message: "Le résultat attend la confirmation de sauvegarde." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const clanLeaderContextV212 = (current: SaveGame) => ({ owner: current.createdAt, honor: current.profile.honor,
    rank: current.prologue ? getChronicleRank(current.prologue.chronicle) : current.profile.rankId,
    reserveSurveyArchived: current.reserveSurvey?.phase === "archived" });
  const onClanLeaderCommandV212 = useCallback((command: ClanLeaderCommandV212) => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier depuis la campagne active." };
    const current = saveRef.current;
    const standing = getHunterSocialStandingV1(current);
    if (!standing.clanOfficeAllowed) return { ok: false, message: standing.reasons[0] ?? "Le clan doit reconnaître ta situation avant une charge officielle." };
    const outcome = actClanLeaderV212(current.clanLeaderV212, command, clanLeaderContextV212(current));
    if (!outcome.ok) return outcome;
    return persistSocialProgress({ clanLeaderV212: outcome.state })
      ? { ok: true, message: outcome.message } : { ok: false, message: "Le geste attend la confirmation de sauvegarde." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onEndgameCommandV213 = useCallback((command: EndgameCommandV213) => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier depuis la campagne active." };
    const current = saveRef.current;
    const outcome = actEndgameV213(current.endgameV213, command, endgameContextV213(current));
    if (!outcome.ok) return outcome;
    return persistSocialProgress({ endgameV213: outcome.state })
      ? { ok: true, message: outcome.message } : { ok: false, retryable: true, message: "Le geste attend la confirmation de sauvegarde." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onReserveCaptureIntakeV1 = useCallback((command: ReserveHuntCommandV1) => {
    if (!elderRiteAvailable() || command.type !== "admit-capture") {
      return { ok: false, message: "Rouvre le dossier de capture depuis la campagne active." };
    }
    const current = saveRef.current;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (rescueRefusal) return { ok: false, message: rescueRefusal };
    const shipOwnership = mainMenuBrowserShipContextV81(current);
    const result = runReserveHuntCommand(current, command, {
      shipId: loadShipProgression(current).selectedShipId,
      personalShipAvailable: shipOwnership.personalShipAvailable === true,
    });
    if (!result.ok) return result;
    return persistSocialProgress(result.update)
      ? { ok: true, message: result.message }
      : { ok: false, retryable: true, message: "L’admission attend la confirmation de sauvegarde. Réessaie son enregistrement depuis ce dossier." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onBloodedTempleCommandV174 = useCallback((command: TempleCommandV174) => {
    if (!elderRiteAvailable()) return { ok: false, notice: "Rouvre le temple depuis le dossier de la campagne active." };
    const outcome = advanceBloodedTempleV174(saveRef.current, command, Date.now());
    if (!outcome.ok) return outcome;
    return persistSocialProgress(outcome.update)
      ? { ok: true, notice: outcome.notice }
      : { ok: false, notice: "Le dernier geste reste en attente de sauvegarde." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onQuatzaCommand = useCallback((command: QuatzaCommand): boolean => {
    if (!elderRiteAvailable()) return false;
    const result = commitQuatzaRij(saveRef.current, command);
    if (!result.ok) return false;
    return JSON.stringify(saveRef.current.quatzaRij) === JSON.stringify(result.state) ||
      persistSocialProgress({ quatzaRij: result.state });
  }, [elderRiteAvailable, persistSocialProgress]);

  // L-03: one durable write once the whole mask ceremony was played (Young Blood).
  const onQuatzaMaskCeremony = useCallback((gestures: readonly QuatzaMaskCeremonyGesture[]) => {
    if (!elderRiteAvailable()) return { ok: false as const, message: "Rouvre la salle depuis le dossier de la campagne active." };
    const outcome = completeQuatzaMaskCeremonyL03(saveRef.current, gestures);
    if (!outcome.ok) return outcome;
    return persistSocialProgress({ prologue: outcome.prologue })
      ? outcome : { ok: false as const, message: "La cérémonie attend la confirmation de sauvegarde. Réessaie le dernier geste." };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onElderPassageCommand = useCallback((command: PassageCommand): PassageResponse => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier lorsque la campagne sera disponible." };
    const result = commitElderPassageJudgment(saveRef.current, command);
    if (!result.ok) return result;
    if (!persistSocialProgress({ elderPassageJudgmentV168: result.state })) {
      return { ok: false, message: "Inscription en attente. Vérifie la sauvegarde puis reprends l’action." };
    }
    return { ok: true, message: result.message };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onElderMentoringCommand = useCallback((command: MentoringCommand): MentoringResponse => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier lorsque la campagne sera disponible." };
    const result = commitElderMentoring(saveRef.current, command);
    if (!result.ok) return result;
    if (!persistSocialProgress({ elderMentoringV168: result.state })) {
      return { ok: false, message: "Inscription en attente. Vérifie la sauvegarde puis reprends l’action." };
    }
    return { ok: true, message: result.message };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onEliteMasteryCommand = useCallback((command: MasteryCommand): MasteryResponse => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier lorsque la campagne sera disponible." };
    const result = commitEliteMastery(saveRef.current, command);
    if (!result.ok) return result;
    if (!persistSocialProgress({ eliteMasteryV170: result.state })) {
      return { ok: false, message: "Inscription en attente. Vérifie la sauvegarde puis reprends l’action." };
    }
    return { ok: true, message: result.message, destination: result.destination };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onElderAssemblyCommand = useCallback((command: AssemblyCommand): AssemblyResponse => {
    if (!elderRiteAvailable()) return { ok: false, message: "Rouvre le dossier lorsque la campagne sera disponible." };
    const result = commitElderAssembly(saveRef.current, command);
    if (!result.ok) return result;
    if (!persistSocialProgress({ elderAssemblyV168: result.state, ...(result.prologue ? { prologue: result.prologue } : {}) })) {
      return { ok: false, message: "Inscription en attente. Vérifie la sauvegarde puis reprends l’action." };
    }
    return { ok: true, message: result.message };
  }, [elderRiteAvailable, persistSocialProgress]);

  const onElderWorkshopCommandV172 = useCallback((command: ElderWorkshopCommandV172): AssemblyResponse => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "clan-ship" ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || trophyWorkshop !== null || activeHuntSessionRef.current) {
      return { ok: false, message: "Rouvre l’atelier depuis l’armurerie lorsque la campagne est disponible." };
    }
    const result = commitElderWorkshopV172(current, command);
    if (!result.ok) return result;
    return persistSocialProgress({ elderWorkshopV172: result.state })
      ? { ok: true, message: result.message }
      : { ok: false, message: "L’établi attend la confirmation de la sauvegarde. Vérifie-la puis reprends le geste." };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  /** V152: legacy sealing and the bequeathed original's single location, written before anything is announced. */
  const heritageActionV152 = useCallback((action: HeritageActionV152): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    const change = action.kind === "seal"
      ? sealHeritageTestamentV152(current, { trigger: "elder-retirement", weaponId: action.weaponId }, new Date().toISOString())
      : moveHeritageWeaponV152(current, action.to);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ heritageV152: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);

  const commitHeritageLineageV152 = useCallback((attempt: HeritageLineageAttemptV152) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "mausoleum" ||
        !gameFocusedV89 || settingsOpen || campaignSaveBusy || archiveTransferBusy || archiveRecoveryIssue)
      return { ok: false, message: "Le registre de la lignée est indisponible." };
    const change = advanceHeritageLineageV152(current, attempt);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ heritageV152: change.state })
      ? { ok: true, message: change.message }
      : { ok: false, message: "Preuve en attente. Vérifie la sauvegarde puis réessaie." };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, screen, settingsOpen]);

  const commitHeritageFieldReadingV152 = useCallback((reading: HeritageFieldReadingV152) => {
    const current = saveRef.current;
    const session = activeHuntSessionRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "mission" ||
        !gameFocusedV89 || settingsOpen || campaignSaveBusy || archiveTransferBusy || archiveRecoveryIssue ||
        missionSettlementRef.current || !session || session.missionId !== reading.missionId ||
        session.ownerSaveCreatedAt !== current.createdAt)
      return { ok: false, message: "La lecture attend une chasse active sur le terrain attesté." };
    const change = recordHeritageFieldV152(current, reading);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ heritageV152: change.state })
      ? { ok: true, message: change.message }
      : { ok: false, message: "Lecture en attente. Vérifie la sauvegarde puis relève la balise." };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, screen, settingsOpen]);

  /** V155: a Hardcore death is written at once (no retry exists); closure waits for the player's confirmation. */
  const recordHardcoreDeathV155Session = useCallback(() => {
    const current = saveRef.current, missionId = activeHuntSessionRef.current?.missionId;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !missionId || hardcoreStatusV155(current) !== "alive") return;
    const change = recordHardcoreDeathV155(current, missionId as MissionId, new Date().toISOString());
    if (!change.ok || !persistSocialProgress({ hardcoreV155: change.hardcore })) setToast("Mort Hardcore non encore inscrite : elle le sera avec le rapport de mort.");
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const closeHardcoreChronicleSession = useCallback((choice: HardcoreCloseChoiceV155): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    const change = closeHardcoreChronicleV155(current, choice, new Date().toISOString());
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ hardcoreV155: change.hardcore, ...(change.heritage ? { heritageV152: change.heritage } : {}) })
      ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; la chronique n’est pas close." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);

  /** Exile finale: every step is written before it is announced. */
  const commandExileFinaleSession = useCallback((command: ExileFinaleCommandV1): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (activeHuntSessionRef.current || pendingTerminalRunRef.current)
      return { ok: false, message: "Termine la chasse et confirme son résultat avant ce rendez-vous." };
    const change = actExileFinaleV1(current, command, new Date().toISOString());
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress(change.update) ? { ok: true, message: change.message }
      : { ok: false, message: "Sauvegarde refusée ; rien n’a été inscrit." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);

  /** V162: Black God (hors canon). Trial outcome and sacrifice are written before anything is announced. */
  const recordBlackGodTrialSession = useCallback((run: BlackGodTrialRunV162): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    const change = recordBlackGodTrialV162(current, run, new Date().toISOString());
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress(change.hardcore ? { blackGodV162: change.state, hardcoreV155: change.hardcore } : { blackGodV162: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a été inscrit." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const sacrificeBlackGodSession = useCallback((choice: BlackGodSacrificeChoiceV162): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (screen !== "mausoleum" || settingsOpen || campaignOperationRef.current || archiveTransferBusy || archiveRecoveryIssue) {
      return { ok: false, message: "Le sacrifice doit être confirmé au mausolée, après les opérations de sauvegarde." };
    }
    if (activeHuntSessionRef.current || resumableHunt || current.planetArrival || current.planetArrivalRun ||
        pendingHuntResult || pendingTerminalRunRef.current) {
      return { ok: false, message: "Termine la chasse et confirme son résultat avant de clore cette chronique." };
    }
    // A sidecar may have appeared after hydration in another tab.
    const latest = loadActiveHuntSave();
    if (latest.failure) {
      return { ok: false, message: "Les archives de chasse sont indisponibles. Vérifie-les avant de confirmer le sacrifice." };
    }
    if (latest.save?.ownerSaveCreatedAt === current.createdAt) {
      return { ok: false, message: "Une chasse à reprendre appartient à cette chronique. Termine-la avant de te sacrifier." };
    }
    const change = sacrificeBlackGodV162(current, choice, new Date().toISOString());
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ blackGodV162: change.state, ...(change.heritage ? { heritageV152: change.heritage } : {}) })
      ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; le sacrifice n’est pas accompli." };
  }, [archiveRecoveryIssue, archiveTransferBusy, entry.ownerCreatedAt, pendingHuntResult, persistSocialProgress,
    resumableHunt, screen, settingsOpen]);

  const commitTrophyTutorialCheckpoint = useCallback((candidate: TrophyTutorialStateV6): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "trophies" ||
        !trophyTutorialOpen || !gameFocusedV89 || settingsOpen || trophyWorkshop || pendingHuntResult ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt || activeHuntSessionRef.current ||
        current.planetArrival && current.planetArrival.status !== 'complete' ||
        current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status)) return false;
    const confirmed = inspectTrophyTutorialV6(current.trophyTutorialV6, current.createdAt);
    const proposed = inspectTrophyTutorialV6(candidate, current.createdAt);
    // A previous reconciliation may already have published this exact durable
    // checkpoint. Acknowledge it without replaying a gesture or writing again.
    if (confirmed.status === 'valid' && proposed.status === 'valid' &&
        JSON.stringify(confirmed.state) === JSON.stringify(proposed.state)) return true;
    const next = acceptTrophyTutorialCheckpointV6(current.trophyTutorialV6, candidate, current.createdAt);
    return !!next && persistSocialProgress({ trophyTutorialV6: next });
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, persistSocialProgress, resumableHunt, screen, settingsOpen, trophyTutorialOpen, trophyWorkshop]);

  const commitCompanionResidence = useCallback((action: CompanionResidenceAction, observation: CompanionResidenceObservation): boolean => {
    const current = saveRef.current;
    if (screen === "clan-ship" && !tribunalAccessV147(current.tribunalV147).clanShip) return false;
    const active = sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && gameFocusedV89 &&
      !settingsOpen && !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !campaignOperationRef.current && !trophyWorkshop &&
      !activeHuntSessionRef.current && !resumableHunt && !pendingHuntResult && !current.planetArrival && !current.planetArrivalRun &&
      !pendingTrophyCommitRef.current && !pendingTerminalRunRef.current &&
      !pendingTemporalRouteRefV1.current && !pendingTemporalProgressionRefV1.current &&
      !(current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status)) &&
      (screen === 'deck' || screen === 'clan-ship');
    if (!active) return false;
    const fleet = loadShipProgression(current);
    const result = actCompanionResidence(action, { save: current, selectedShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, active, site: screen === 'clan-ship' ? 'clan' : 'personal', observation });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && !persistSocialProgress({ companionResidence: result.state,
        profile: { ...current.profile, clanMarks: result.clanMarks },
        ...(result.inventory ? { inventory: result.inventory } : {}),
        ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) })) return false;
    setToast(result.message); return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress,
    pendingHuntResult, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const onApprenticeTrialActionV5 = useCallback((command: ApprenticeTrialCommandV5): boolean => {
    const current = saveRef.current;
    if (command.type !== "trial-assemble" && command.type !== "trial-recognize" || !sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        campaignOperationRef.current || trophyWorkshop || activeHuntSessionRef.current || resumableHunt || pendingHuntResult ||
        current.planetArrival || current.planetArrivalRun || activeLifeActivityV2(current) ||
        pendingTrophyCommitRef.current || pendingTerminalRunRef.current ||
        pendingTemporalRouteRefV1.current || pendingTemporalProgressionRefV1.current ||
        current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status) ||
        screen !== "deck" && screen !== "clan-ship") return false;
    const fleet = loadShipProgression(current);
    if (screen === "deck" ? command.host.kind !== "personal" || command.host.shipId !== fleet.selectedShipId ||
        !fleet.unlockedShipIds.includes(command.host.shipId) : command.host.kind !== "clan" ||
        !tribunalAccessV147(current.tribunalV147).clanShip || current.clanShipDocking?.status !== "aboard") return false;
    const outcome = actApprenticeMentorshipV2(current, command);
    if (!outcome.ok) { setToast(outcome.message); return false; }
    if (!persistSocialProgress({ apprenticeMentorshipV2: outcome.state })) return false;
    setToast(outcome.message); return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const commitClanShipIncident = useCallback((action: ClanShipIncidentAction, observation: ClanShipIncidentObservation): boolean => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return false;
    const active = sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && screen === 'clan-ship' &&
      current.clanShipDocking?.status === 'aboard' && gameFocusedV89 && !settingsOpen && !trophyWorkshop &&
      !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !activeHuntSessionRef.current &&
      !resumableHunt && !current.planetArrival &&
      !(current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status));
    if (!active) return false;
    const result = actClanShipIncident(action, { save: current, active, observation });
    if (!result.accepted) { setToast(result.message); return false; }
    const reward = result.clanMarksReward;
    if (!Number.isSafeInteger(reward) || reward < 0 || reward > 0 && (!result.changed ||
        !Number.isSafeInteger(current.profile.clanMarks) || current.profile.clanMarks < 0 ||
        current.profile.clanMarks > Number.MAX_SAFE_INTEGER - reward)) {
      setToast('Le solde ne permet pas de confirmer cette gratification. Le dossier reste disponible.'); return false;
    }
    if (result.changed && (!result.state || !persistSocialProgress({ clanShipIncidents: result.state,
        ...(result.hearingState ? { clanShipTrophyHearing: result.hearingState } : {}),
        ...(reward > 0 ? { profile: { ...current.profile, clanMarks: current.profile.clanMarks + reward } } : {}),
    }))) return false;
    setToast(result.message); return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const commitClanShipTrophyHearing = useCallback((action: ClanShipTrophyHearingAction, observation: ClanShipIncidentObservation): boolean => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return false;
    const active = sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && screen === 'clan-ship' &&
      current.clanShipDocking?.status === 'aboard' && gameFocusedV89 && !settingsOpen && !trophyWorkshop &&
      !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !activeHuntSessionRef.current &&
      !resumableHunt && !current.planetArrival &&
      !(current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status));
    if (!active) return false;
    const result = actClanShipTrophyHearing(action, { save: current, active, observation });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && (!result.state || !persistSocialProgress({ clanShipTrophyHearing: result.state }))) return false;
    setToast(result.message); return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const commitClanShipReturnEscort = useCallback((action: ClanShipReturnEscortAction, observation: ClanShipReturnEscortObservation): boolean => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return false;
    const active = sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && screen === 'clan-ship' &&
      current.clanShipDocking?.status === 'aboard' && gameFocusedV89 && !settingsOpen && !trophyWorkshop &&
      !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !activeHuntSessionRef.current &&
      !resumableHunt && !current.planetArrival &&
      !(current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status));
    if (!active) return false;
    const result = actClanShipReturnEscort(action, { save: current, active, observation });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && (!result.state || !persistSocialProgress({ clanShipReturnEscort: result.state,
      ...(result.dockingState ? { clanShipDocking: result.dockingState } : {}),
    }))) return false;
    if (action.type !== 'advance') setToast(result.message);
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const retryClanShipReturnEscort = useCallback((): boolean => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return false;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'clan-ship' ||
        current.clanShipDocking?.status !== 'aboard' || !gameFocusedV89 || settingsOpen || trophyWorkshop ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || activeHuntSessionRef.current ||
        resumableHunt || current.planetArrival ||
        current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status)) return false;
    // Reconcile an uncertain write through its existing owner. If it confirms
    // a newer snapshot, persistSocialProgress publishes that snapshot and asks
    // the scene to refresh; it never replaces it with this older proposal.
    return persistSocialProgress({ clanShipReturnEscort: current.clanShipReturnEscort });
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const commitMobility = useCallback((command: MobilityCommand): MobilityReceipt => {
    const current=saveRef.current;
    const refused=(message:string):MobilityReceipt=>({accepted:false,message,state:saveRef.current.mobilityV1??null});
    if(!sessionAliveRef.current || current.createdAt!==entry.ownerCreatedAt || screen!=="mobility" ||
       stationReturnScreen!=="homeworld" || !atMobilityForge(current) || archiveTransferBusy || archiveRecoveryIssue ||
       campaignSaveBusy || resumableHunt || activeHuntSessionRef.current ||
       (command.type!=="drive" && (!gameFocusedV89 || settingsOpen))) return refused("Service suspendu ou présence au comptoir non confirmée.");
    // V156 : l'aire est occupée pendant une chevauchée ; le registre mobilityV1 reste inchangé.
    if(current.mountRidesV156?.active) return refused("Aire des convois occupée par une monture : reviens au sas d’abord.");
    const result=actMobility(current,command);
    if(!result.accepted||!result.state)return refused(result.message);
    if(!persistSocialProgress({mobilityV1:result.state,profile:{...current.profile,clanMarks:result.clanMarks}}))
      return refused("Écriture non confirmée : conduite suspendue, marques et commande à réconcilier avant toute suite.");
    if(command.type!=="drive")setToast(result.message);
    return {accepted:true,message:result.message,state:saveRef.current.mobilityV1??null};
  },[entry.ownerCreatedAt,screen,stationReturnScreen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,resumableHunt,gameFocusedV89,settingsOpen,persistSocialProgress]);

  // MOB-012: same presence and write guards as commitMobility; the screen
  // only reflects the mount register once persistSocialProgress confirms it.
  const commitMounts = useCallback((command: MountCommandV153): MountReceiptV153 => {
    const current=saveRef.current;
    const refused=(message:string):MountReceiptV153=>({accepted:false,message,state:saveRef.current.mountsV153??null});
    if(!sessionAliveRef.current || current.createdAt!==entry.ownerCreatedAt || screen!=="mobility" ||
       stationReturnScreen!=="homeworld" || !atMobilityForge(current) || archiveTransferBusy || archiveRecoveryIssue ||
       campaignSaveBusy || resumableHunt || activeHuntSessionRef.current || !gameFocusedV89 || settingsOpen)
      return refused("Service suspendu ou présence au comptoir non confirmée.");
    const result=actMountsV153(current,command);
    if(!result.accepted||!result.state)return refused(result.message);
    if(!persistSocialProgress({mountsV153:result.state,profile:{...current.profile,clanMarks:result.clanMarks}}))
      return refused("Écriture non confirmée : action sur la monture à réconcilier avant toute suite.");
    setToast(result.message);
    return {accepted:true,message:result.message,state:saveRef.current.mountsV153??null};
  },[entry.ownerCreatedAt,screen,stationReturnScreen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,resumableHunt,gameFocusedV89,settingsOpen,persistSocialProgress]);

  const commitMountSaddleV19 = useCallback((mountId:string,clanId:string):boolean=>{
    const current=saveRef.current;
    if(!sessionAliveRef.current||current.createdAt!==entry.ownerCreatedAt||screen!=="mobility"||
       stationReturnScreen!=="homeworld"||!atMobilityForge(current)||!gameFocusedV89||
       settingsOpen||archiveTransferBusy||!!archiveRecoveryIssue||campaignSaveBusy||
       !!resumableHunt||!!activeHuntSessionRef.current){
      setToast("Sellerie indisponible : rejoins le véritable comptoir des Forges.");
      return false;
    }
    const result=forgeMountSaddleV19(current,mountId,clanId,{atStable:true});
    if(!result.ok){setToast(result.message);return false;}
    const committed=persistSocialProgress({
      inventory:result.save.inventory,mountsV153:result.save.mountsV153,
    });
    setToast(committed?result.message:
      "Sellerie non enregistrée : ni matériaux ni équipement accordés.");
    return committed;
  },[entry.ownerCreatedAt,screen,stationReturnScreen,gameFocusedV89,settingsOpen,
     archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,resumableHunt,persistSocialProgress]);

  // V156 : chevauchée sur l'aire. Une seule écriture confirme à la fois le
  // registre des chevauchées et, au retour, le registre des montures.
  const commitMountRide = useCallback((command: MountRideCommandV156): MountRideReceiptV156 => {
    const current=saveRef.current;
    const refused=(message:string):MountRideReceiptV156=>({accepted:false,message,state:saveRef.current.mountRidesV156??null});
    if(!sessionAliveRef.current || current.createdAt!==entry.ownerCreatedAt || screen!=="mobility" ||
       stationReturnScreen!=="homeworld" || !atMobilityForge(current) || archiveTransferBusy || archiveRecoveryIssue ||
       campaignSaveBusy || resumableHunt || activeHuntSessionRef.current ||
       (command.type!=="ride" && (!gameFocusedV89 || settingsOpen))) return refused("Service suspendu ou présence au comptoir non confirmée.");
    const result=actMountRideV156(current,command);
    if(!result.accepted||!result.rides)return refused(result.message);
    if(!persistSocialProgress(result.mounts?{mountRidesV156:result.rides,mountsV153:result.mounts}:{mountRidesV156:result.rides}))
      return refused("Écriture non confirmée : chevauchée suspendue, à réconcilier avant toute suite.");
    if(command.type!=="ride")setToast(result.message);
    return {accepted:true,message:result.message,state:saveRef.current.mountRidesV156??null};
  },[entry.ownerCreatedAt,screen,stationReturnScreen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,resumableHunt,gameFocusedV89,settingsOpen,persistSocialProgress]);

  const companionBriefingActiveV29 = useCallback((forNavigation = false): boolean => {
    const current = saveRef.current;
    return sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && screen === 'briefing' && gameFocusedV89 &&
      !settingsOpen && !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !campaignOperationRef.current &&
      !trophyWorkshop && !pendingHuntResult && !pendingTerminalRunRef.current && !activeHuntSessionRef.current && !resumableHunt &&
      !current.planetArrival && !current.planetArrivalRun && !pendingTemporalRouteRefV1.current && !pendingTemporalProgressionRefV1.current &&
      evaluateClanShipAccess(current).allowed &&
      // Navigation still goes through `go`, which preserves its rite refusal
      // and its physical return route from the Cradle. Neither may permit a write.
      (forNavigation || !pendingTrophyCommitRef.current &&
        !(current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status)));
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    pendingHuntResult, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const recruitExpeditionHunter = useCallback((id: ExpeditionMemberId) => {
    const current = saveRef.current;
    if (!companionBriefingActiveV29()) return;
    const fleet = loadShipProgression(current);
    const offer = companionDepartureOfferV29({ save: current, selectedShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, active: true }, id);
    if (!offer || !(offer.legacy.canRecruit || offer.canRegisterInstalled)) {
      setToast(offer?.reason ?? 'Le dossier du compagnon doit être vérifié avant son recrutement.'); return;
    }
    if (isExpeditionCrewId(id)) {
      const roster = registerInstalledExpeditionCrew(current, id, fleet.selectedShipId);
      if (!roster) { setToast('Confirme l’accord du compagnon et son alcôve sur cette coque au quai.'); return; }
      if (persistSocialProgress({ expeditionRoster: roster })) setToast(`${expeditionMember(id)?.name} : place de terrain confirmée.`);
      return;
    }
    const roster = recruitExpeditionMember(current.expeditionRoster, current.createdAt, id);
    if (persistSocialProgress({ expeditionRoster: roster })) setToast(`${expeditionMember(id)?.name} : recrutement confirmé. Choisis ensuite son affectation.`);
  }, [companionBriefingActiveV29, persistSocialProgress]);

  const assignExpeditionHunter = useCallback((id: ExpeditionMemberId, expectedShipId: ShipId) => {
    const current = saveRef.current;
    if (isExpeditionCrewId(id)) return;
    if (!companionBriefingActiveV29()) return;
    const fleet = loadShipProgression(current), shipId = fleet.selectedShipId;
    if (shipId !== expectedShipId) {
      setSelectedShipId(shipId);
      setToast('La coque sélectionnée a changé. Vérifie le vaisseau avant de confirmer l’affectation.'); return;
    }
    const offer = companionDepartureOfferV29({ save: current, selectedShipId: shipId,
      ownedShipIds: fleet.unlockedShipIds, active: true }, id);
    if (!offer?.legacy.canAssign) {
      setToast(offer?.reason ?? 'Le dossier du compagnon doit être vérifié avant son affectation.'); return;
    }
    const roster = assignExpeditionMember(current.expeditionRoster, current.createdAt, shipId, id);
    if (persistSocialProgress({ expeditionRoster: roster })) setToast(`${expeditionMember(id)?.name} : affectation au vaisseau confirmée.`);
  }, [companionBriefingActiveV29, persistSocialProgress]);

  const reserveExpeditionHunter = useCallback((id: ExpeditionMemberId, expectedShipId: ShipId) => {
    const current = saveRef.current;
    if (isExpeditionCrewId(id)) return;
    if (!companionBriefingActiveV29()) return;
    const fleet = loadShipProgression(current);
    const offer = companionDepartureOfferV29({ save: current, selectedShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, active: true }, id);
    if (!offer?.legacy.canReserve) {
      setToast(offer?.reason ?? 'Le dossier du compagnon doit être vérifié avant sa mise en réserve.'); return;
    }
    if (current.expeditionRoster?.members.find(member => member.id === id)?.assignedShipId !== expectedShipId) {
      setToast('L’affectation a changé. Vérifie le dossier du compagnon avant sa mise en réserve.'); return;
    }
    const roster = reserveExpeditionMember(current.expeditionRoster, current.createdAt, id);
    if (persistSocialProgress({ expeditionRoster: roster })) setToast(`${expeditionMember(id)?.name} : mise en réserve confirmée. Son recrutement et son état sont conservés.`);
  }, [companionBriefingActiveV29, persistSocialProgress]);

  const rechargeInsertionShip = useCallback((expectedShipId: ShipId, expectedCharge: number) => {
    const current = saveRef.current;
    if (screen !== 'briefing' || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        activeHuntSessionRef.current || resumableHunt || current.planetArrival || !evaluateClanShipAccess(current).allowed) return;
    const shipId = loadShipProgression(current).selectedShipId;
    if (shipId !== expectedShipId) {
      setSelectedShipId(shipId);
      setToast('La coque sélectionnée a changé. Vérifie sa réserve avant de demander la recharge.'); return;
    }
    const service = rechargeShipInsertionEnergy(current.shipInsertionEnergy, current.createdAt, shipId,
      current.profile.clanMarks, expectedCharge);
    if (!service) { setToast('Recharge indisponible : vérifie la réserve affichée et les marques du clan.'); return; }
    if (persistSocialProgress({ shipInsertionEnergy: service.state, profile: { ...current.profile, clanMarks: service.clanMarks } }))
      setToast('Recharge confirmée. La réserve auxiliaire du vaisseau est à 100.');
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, persistSocialProgress, resumableHunt, screen, settingsOpen]);

  const commitShipAppearance = useCallback((shipId: ShipId, expected: ShipPaint, draft: ShipPaint) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "ship" ||
        settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        activeHuntSessionRef.current || resumableHunt || current.planetArrival) return false;
    const fleet = loadShipProgression(current);
    const owned = shipReceiptV161(current).receipt;
    const instanceId = owned?.shipId === shipId ? owned.instanceId : null;
    if (fleet.selectedShipId !== shipId ||
        !shipPaintMatches(shipPaintForHullV15(current.shipAppearance, shipId, instanceId), expected)) {
      setToast("La coque ou sa livrée a changé. Rouvre le hangar pour actualiser l’aperçu.");
      return false;
    }
    // A real chantier receipt scopes its cosmetic to the physical hull.
    // Preview/model palettes remain V1 until that hull has truly been acquired.
    const shipAppearance = instanceId
      ? repaintOwnedHullV15(current.shipAppearance, shipId, instanceId, draft)
      : repaintShip(current.shipAppearance, shipId, draft);
    if (!shipAppearance || !persistSocialProgress({ shipAppearance })) return false;
    setToast("Livrée enregistrée pour cette coque.");
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt,
    persistSocialProgress, resumableHunt, screen, settingsOpen]);

  // Research is awarded only from a real trophy/rite/mission receipt and
  // confirmed by the existing transactional campaign-save writer.
  const claimGauntletResearchV134 = (id:string):boolean=>{
    const claim=gauntletCampaignClaimV134(saveRef.current,id);
    if(!claim.ok||!claim.archive){setToast(claim.reason);return false;}
    const stored=persistSocialProgress({gauntletV134:claim.archive});
    if(stored) setToast(`Dossier ${gauntletByIdV132(id)?.name??id} étudié ; reconstitution cosmétique disponible.`);
    return stored;
  };
  const equipGauntletCampaignV134 = (id:string):boolean=>{
    const claim=gauntletCampaignEquipV134(saveRef.current,id);
    if(!claim.ok||!claim.archive){setToast(claim.reason);return false;}
    const stored=persistSocialProgress({gauntletV134:claim.archive});
    if(stored){
      // An old local preference is still updated for the V133 fallback, but
      // the V134 campaign archive becomes the authoritative equipment slot.
      hunterGauntlet.equip(id);
      playGauntletSignal(gauntletByIdV132(id)?.theme??"classic");
      setToast(`Gauntlet ${gauntletByIdV132(id)?.name??id} équipé et sauvegardé avec la campagne.`);
    }
    return stored;
  };

  // The observed position comes from the nearby button on the physical deck.
  // Read the owned fleet without creating or adopting a fallback registration.
  const shipPreparationContextV88 = (current: SaveGame) => {
    let fleet: ReturnType<typeof readShipPreparationFleetV88> = null;
    try { fleet = readShipPreparationFleetV88(current, window.localStorage); } catch { /* Unavailable storage cannot attest a hull. */ }
    const firstDestination = (preparingFirstVoyage || !!current.firstInterstellarV173) &&
      !firstInterstellarReceiptV173(current, current.firstInterstellarV173);
    return { save: current, shipId: selectedShipId,
      selectedMissionId: firstDestination ? FIRST_INTERSTELLAR_V173.missionId : selectedMission?.id ?? null, fleet,
      active: deckVisible && screen === 'deck' && current.createdAt === entry.ownerCreatedAt,
      focused: gameFocusedV89 && typeof document !== 'undefined' && readGameFocusV89(),
      suspended: shipStationOpen || settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy };
  };
  const shipPreparationEvaluationV88 = evaluateShipPreparationV88(save.shipPreparationV88, shipPreparationContextV88(save));
  const onInspectShipPreparationV88 = (observation: ShipPreparationObservationV88): ShipPreparationResultV88 => {
    const current = saveRef.current;
    const refused = (message: string): ShipPreparationResultV88 => ({ accepted: false, changed: false, state: current.shipPreparationV88 ?? null, message });
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* Storage cannot attest a free archive transaction. */ }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || transferPending || campaignOperationRef.current) {
      return refused('Inspection suspendue : la campagne active doit être confirmée.');
    }
    const result = inspectShipPreparationV88(current.shipPreparationV88, observation, shipPreparationContextV88(current));
    if (!result.accepted || !result.changed) return result;
    if (!persistSocialProgress({ shipPreparationV88: result.state })) {
      return refused('Inspection non confirmée dans la sauvegarde. Le dernier relevé enregistré reste conservé ; réessaie à ce poste.');
    }
    return result;
  };

  const hasFirstInterstellarReceipt = (current: SaveGame) =>
    Boolean(firstInterstellarReceiptV173(current, current.firstInterstellarV173));
  const firstJourneyAccess = (current: SaveGame) => firstInterstellarAccessV173(current, selectedShipId,
    evaluateShipPreparationV88(current.shipPreparationV88, shipPreparationContextV88(current)).ready,
    current.firstInterstellarV173);
  const voyageContextAvailable = (current: SaveGame) => {
    if (rescuePhysicalActivityRefusalR1EE(current)) return false;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !gameFocusedV89 ||
        settingsOpen || trophyWorkshop !== null || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        campaignOperationRef.current || resumableHunt || activeHuntSessionRef.current ||
        (current.planetArrival && current.planetArrival.status !== 'complete') ||
        (current.wolfCastle && current.wolfCastle.status !== 'departed') ||
        (current.clanShipDocking && current.clanShipDocking.status !== 'free-flight')) return false;
    try { return !archiveTransferPending(window.localStorage); }
    catch { return false; }
  };
  const firstJourneyComplete = hasFirstInterstellarReceipt(save);
  const firstJourneyAccessAtDeck = screen === 'deck' && firstJourneyAccess(save).allowed;
  const firstJourneyPlannable = screen === 'deck' && shipReceiptV161(save).receipt?.shipId === selectedShipId &&
    !firstJourneyComplete && !preparingFirstVoyage && !save.firstInterstellarV173;
  const openCampaignVoyage = () => {
    const current = saveRef.current;
    if (screen !== 'deck' || !voyageContextAvailable(current)) return;
    const access = firstJourneyAccess(current);
    if (!access.allowed) { setToast(access.reason); return; }
    go('first-interstellar-v173');
  };
  const onFirstInterstellarAction = (command: FirstInterstellarActionV173) => {
    const current = saveRef.current;
    const refuse = (message: string) => ({ accepted: false, state: current.firstInterstellarV173 ?? null, message });
    if (screen !== 'first-interstellar-v173' || !voyageContextAvailable(current)) {
      return refuse('Trajet suspendu : confirmez la campagne active.');
    }
    const result = commitFirstInterstellarV173(current.firstInterstellarV173, command, firstJourneyAccess(current));
    if (!result.accepted) return result;
    if (!persistSocialProgress({ firstInterstellarV173: result.state })) {
      return refuse('Trajet non sauvegardé. Réessayez depuis le dernier repère confirmé.');
    }
    return { ...result, state: saveRef.current.firstInterstellarV173 ?? null };
  };
  const shipAcquisitionContextV89 = (current: SaveGame): ShipAcquisitionContextV89 => {
    const mounted = screen === 'ship-acquisition-v89' && current.createdAt === entry.ownerCreatedAt;
    const scene = mounted ? shipAcquisitionSceneFactsV89() : { host: null, candidate: null };
    // V161 : attestation « moyens et accord » (proposée, voir shipReceiptV161.ts) ; null avant Blooded.
    return { save: current, active: mounted, ...scene, authority: shipAcquisitionAuthorityV161(current),
      focused: gameFocusedV89 && typeof document !== 'undefined' && readGameFocusV89(),
      suspended: settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy };
  };
  const openShipAcquisitionV89 = () => {
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    if (pendingTrophyCommitRef.current) { setToast("Le rite en attente doit être confirmé avant de rejoindre le chantier naval."); return; }
    const current = saveRef.current;
    if (current.clanShipDocking && current.clanShipDocking.status !== "free-flight") {
      setToast("Désamarre ton vaisseau personnel avant de rejoindre le chantier naval."); return;
    }
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* Cannot attest a free archive transaction. */ }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || transferPending || campaignOperationRef.current || pendingTerminalRunRef.current) {
      setToast('Chantier suspendu : confirme d’abord la campagne et ses sauvegardes.'); return;
    }
    if (!shipAcquisitionEligibleV89(current)) { setToast('Le chantier attend le rang Blooded réellement acquis. Aucun rite ni accès de campagne n’est attribué par ce raccourci.'); return; }
    if (current.shipAcquisitionV89 && !normalizeShipAcquisitionV89(current.shipAcquisitionV89, current.createdAt)) {
      setToast('Checkpoint du chantier incompatible : ses données sont conservées.'); return;
    }
    setShipAcquisitionReturnV89(screen === 'homeworld' || hubLocation === 'homeworld' ? 'homeworld' : 'deck');
    setScreen('ship-acquisition-v89');
  };
  const onShipAcquisitionActionV89 = (action: ShipAcquisitionActionV89): ShipAcquisitionResultV89 => {
    const current = saveRef.current;
    const refused = (message: string): ShipAcquisitionResultV89 => ({ accepted: false, changed: false, state: current.shipAcquisitionV89 ?? null, message });
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* Preserve work if storage cannot attest the active owner. */ }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || transferPending || campaignOperationRef.current) return refused('Chantier suspendu : campagne active non confirmée.');
    const result = actShipAcquisitionV89(current.shipAcquisitionV89, action, shipAcquisitionContextV89(current));
    if (!result.accepted || !result.changed) return result;
    if (!persistSocialProgress({ shipAcquisitionV89: result.state })) return refused('Travail non confirmé dans la sauvegarde. Le dernier repère enregistré reste conservé ; réessaie.');
    return { ...result, state: saveRef.current.shipAcquisitionV89 ?? null };
  };

  const spaceShipV159 = useMemo(() => screen === 'map' ? spacePersonalShipV159(save) : null, [save, screen]);
  // The actual clan posts determine whether a rescue RADIO may be acknowledged.
  // This is deliberately separate from dispatch, boarding and passenger transfer.
  const rescueCrewAvailableR1E = useMemo(() => !!spaceRescueCrewProofR1E(save), [save]);
  // The same pure reducer used by the durable action supplies the hangar's
  // refusal. Preparing this result neither writes a receipt nor spends marks.
  const rescueRecoveryReservationRefusalR1EH = useMemo(() => {
    if (!rescuePresenceR1EE.clanArrival || rescueRecoveryActiveR1EH) return null;
    const action = { kind: 'rescue-recovery', command: 'reserve' } as const;
    const ship = spacePersonalShipV159(save);
    const blocked = spaceRescueContactBlockedV1(save.spaceRoutesV159, action, {
      ownerCreatedAt: save.createdAt, ship,
    });
    if (blocked) return blocked;
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, {
      ownerCreatedAt: save.createdAt, ship, clanMarks: save.profile.clanMarks,
      rescueCrewProof: spaceRescueCrewProofR1E(save),
      rescueRecoveryArrival: rescueRecoveryArrivalContextR1EH(save),
    });
    return result.accepted ? null : result.message;
  }, [save, rescuePresenceR1EE.clanArrival, rescueRecoveryActiveR1EH]);
  const spaceTravelContactV1 = useMemo(() => screen === 'map' || screen === 'clan-war'
    ? pendingSpaceTravelContactV1(save.spaceRoutesV159, spacePersonalShipV159(save)) : null, [save, screen]);
  const resumeSpaceBoardingV4 = spaceTravelContactV1
    ? matchingShipBoardingResumeV4(save.spaceBoardingResumeV4, save.createdAt, spaceTravelContactV1) : null;
  const spaceRouteIncidentPilotV1 = useMemo(() => screen === 'map' || screen === 'clan-war'
    ? pendingSpaceRouteIncidentPilotV1(save.spaceRoutesV159, spacePersonalShipV159(save)) : null, [save, screen]);
  // Either full-screen route fight (boarding of a contact, piloted incident) holds the screen under it.
  const spaceTravelFightingV1 = !!spaceTravelBoardingV1?.fighting || !!spaceRouteIncidentBattleV1?.fighting;
  const onWarNarrativeCommandR2M035 = (command: WarNarrativeCommandR2M035) => {
    const current = saveRef.current;
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* No attested archive state. */ }
    if (!sessionAliveRef.current || screen !== "clan-war" || archiveReturnV85 !== "clan-ship" || current.createdAt !== entry.ownerCreatedAt ||
        transferPending || campaignOperationRef.current || !gameFocusedV89 || settingsOpen || trophyWorkshop !== null ||
        archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || resumableHunt || activeHuntSessionRef.current) {
      return { ok: false, message: "Poste suspendu. Vérifie l’état de la campagne et de sa sauvegarde." };
    }
    const result = advanceWarNarrativeR2M035(current, command);
    if (!result.ok) return result;
    return persistSocialProgress({ warNarrativeR2M035: result.state })
      ? { ok: true, message: result.message }
      : { ok: false, message: "Le geste attend la confirmation de la sauvegarde." };
  };

  const onConquestCommandR2M037 = (command: ConquestCommandR2M037) => {
    const current = saveRef.current;
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* No attested archive state. */ }
    if (!sessionAliveRef.current || screen !== "clan-war" || !["deck", "clan-ship"].includes(archiveReturnV85) ||
        current.createdAt !== entry.ownerCreatedAt || transferPending || campaignOperationRef.current || !gameFocusedV89 ||
        settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || activeHuntSessionRef.current) {
      return { ok: false, message: "Le poste de commandement attend la campagne active et sa sauvegarde." };
    }
    const result = advanceConquestR2M037(current, command);
    if (!result.ok) return result;
    return persistSocialProgress({ warConquestR2M037: result.state })
      ? { ok: true, message: result.message }
      : { ok: false, message: "Le geste attend la confirmation de la sauvegarde." };
  };

  // SYS-02 R1D: no repair from the star map or a menu. The hunter must actually
  // be in the Clan Ship hangar; the V159 locker and existing clan marks are
  // committed in ONE campaign save. Failed writes grant neither kit nor repair.
  const onHullRepairR1D = (action: SpaceHullDockActionR1D): { accepted:boolean; message:string } => {
    const current=saveRef.current;
    let transferPending=true;
    try { transferPending=archiveTransferPending(window.localStorage); } catch { /* No safe owner attestation. */ }
    if (!sessionAliveRef.current || current.createdAt!==entry.ownerCreatedAt ||
        screen!=='clan-ship' || current.clanShipDocking?.status!=='aboard' ||
        current.clanShipDocking.roomId!=='hangar' || !gameFocusedV89 || settingsOpen ||
        trophyWorkshop!==null || transferPending || archiveTransferBusy ||
        !!archiveRecoveryIssue || campaignSaveBusy || campaignOperationRef.current ||
        resumableHunt || activeHuntSessionRef.current) {
      return {accepted:false,message:'Rejoignez le hangar actif ; l’atelier ne peut pas modifier une campagne suspendue.'};
    }
    const result=actSpaceHullDockServiceR1D(current,action);
    if (!result.accepted || !result.state) return {accepted:false,message:result.message};
    if (!persistSocialProgress({spaceRoutesV159:result.state,
      profile:{...current.profile,clanMarks:result.clanMarks}})) {
      return {accepted:false,message:'Achat ou réparation non confirmé dans la sauvegarde : rien n’a été remis ni débité.'};
    }
    return {accepted:true,message:result.message};
  };

  // V159: routes typées. L’action est écrite avant d’être annoncée ; l’écran relit la sauvegarde confirmée.
  const spaceRouteRefusalV159 = (current: SaveGame): string | null => {
    if (current.enforcerPursuitV5?.active) return "Reprends l’interception engagée avant de modifier la route ou la coque.";
    if (current.reserveHuntV1?.active) return "Confirme le retour et le bilan de la chasse de réserve avant de reprendre la navigation.";
    if (hardcoreStatusV155(current) === 'death-pending' || hardcoreStatusV155(current) === 'closed')
      return 'La chronique du chasseur est close : cette opération ne peut pas le rétablir.';
    let transferPending = true;
    try { transferPending = archiveTransferPending(window.localStorage); } catch { /* Cannot attest a free archive transaction. */ }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || transferPending || campaignOperationRef.current ||
        settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy) {
      return 'Poste de route suspendu : confirme d’abord la campagne et ses sauvegardes.';
    }
    if (firstInterstellarInFlightV173(current.firstInterstellarV173, current.createdAt)) {
      return 'Regagnez le pont après le premier trajet avant d’engager une autre route.';
    }
    return null;
  };
  const onSpaceRouteActionV159 = (action: SpaceRoutesActionV159,
    reviewed?:NonNullable<typeof pendingTemporalRouteV1>): SpaceRoutesResultV159 => {
    const current = saveRef.current;
    const refused = (message: string): SpaceRoutesResultV159 => ({ accepted: false, changed: false, state: current.spaceRoutesV159 ?? null, message });
    if (current.planetaryExpeditionsV1?.active || planetaryWriteStateRefV1.current.pending)
      return refused('La reconnaissance engagée conserve le vaisseau : reprends-la et confirme son retour.');
    if ((action.kind === 'engage' || action.kind === 'w3-engage') && current.mountRidesV156?.active)
      return refused('Reviens au sas et descends de ta monture avant de prendre une route spatiale.');
    const fingerprint=temporalWarningFingerprintV1(current);
    // A previous confirmation belongs to one precise owner, roster, mission
    // history and journey. A new save/reload/rank invalidates it.
    if(reviewed && (reviewed!==pendingTemporalRouteRefV1.current ||
      reviewed.fingerprint!==fingerprint || reviewed.warning.owner!==current.createdAt ||
      JSON.stringify(reviewed.action)!==JSON.stringify(action))) {
      pendingTemporalRouteRefV1.current=null;
      setPendingTemporalRouteV1(null);
      return refused("La sauvegarde, le rang ou les passagers ont changé : relis l'avertissement avant ce voyage.");
    }
    if(!reviewed && pendingTemporalRouteRefV1.current)
      return refused("Une décision de départ historique est en attente : choisis Annuler ou Confirmer.");
    const refusal = spaceRouteRefusalV159(current);
    if (refusal) return refused(refusal);
    const presence = spaceRescuePlayerPresenceR1EE(current);
    const recovery = currentSpaceRescueRecoveryR1EH(current)?.readout;
    const recoveryActive = !!recovery && !['cancelled', 'closed-returned'].includes(recovery.phase);
    if ((presence.clanArrival && action.kind !== 'rescue-recovery') ||
      (recoveryActive && action.kind !== 'rescue-recovery') ||
      (presence.activeTransfer && action.kind !== 'rescue-sortie'))
      return refused('La coque personnelle reste à son emplacement. Termine le passage et le retour du cotre avant toute autre action.');
    if (action.kind === 'rescue-recovery') {
      if (!gameFocusedV89 || resumableHunt || activeHuntSessionRef.current ||
          spaceTravelBoardingV1?.fighting || spaceRouteIncidentBattleV1?.fighting)
        return refused('Le retour vers la coque attend le poste actif et la fin de toute autre scène.');
      if (['reserve', 'enter'].includes(action.command) &&
          (screen !== 'clan-ship' || hubLocation !== 'clan-ship' ||
           current.clanShipDocking?.status !== 'aboard' || current.clanShipDocking.roomId !== 'hangar'))
        return refused('Rejoins le hangar de réception du clan pour préparer le retour vers ta coque.');
      if (!['reserve', 'enter', 'cancel'].includes(action.command) && !rescueRecoveryOwnsSceneR1EH(recovery?.phase))
        return refused('Aucun passage de récupération n’est engagé dans cette scène.');
    }
    if (action.kind === 'rescue-sortie' && action.command === 'player-transfer-enter' &&
      (screen !== 'deck' || !gameFocusedV89 || resumableHunt || activeHuntSessionRef.current ||
       selectedShipId !== current.spaceRoutesV159?.trip?.manifest.shipId ||
       spaceTravelBoardingV1?.fighting || spaceRouteIncidentBattleV1?.fighting ||
       current.clanShipDocking && current.clanShipDocking.status !== 'free-flight'))
      return refused('Rejoins réellement le sas de ta coque pour commencer le passage.');
    if (action.kind === 'rescue-sortie' && action.command === 'player-transfer-enter') {
      const admissionRefusal = spaceRescuePlayerEntryRefusalR1EE(current);
      if (admissionRefusal) return refused(admissionRefusal);
    }
    if (action.kind === 'rescue-sortie' && (action.command === 'intervention-start' || action.command === 'transport-confirm') &&
        (activeHuntSessionRef.current || resumableHunt || spaceTravelBoardingV1?.fighting || spaceRouteIncidentBattleV1?.fighting ||
         current.planetArrival && current.planetArrival.status !== 'complete' ||
         current.wolfCastle && current.wolfCastle.status !== 'departed' ||
         current.buriedCradle && ['active', 'suspended'].includes(current.buriedCradle.status)))
      return refused('Termine ou reprends la scène active avant de commencer l’intervention de secours.');
    if (action.kind === 'rescue-sortie' && action.command === 'transport-confirm' &&
        !tribunalAccessV147(current.tribunalV147).clanShip)
      return refused('L’accès au clan est fermé pendant l’exil. Le repli sans passager reste disponible.');
    // A finished contact whose durable write was refused must be settled before
    // either sailing forward or starting a return; do not erase its real result.
    const unsettledContact = spaceTravelBoardingV1 && !spaceTravelBoardingV1.fighting &&
      spaceTravelBoardingV1.result && current.spaceRoutesV159?.trip?.tripId === spaceTravelBoardingV1.contact.tripId;
    if (unsettledContact && (action.kind === 'advance' || action.kind === 'begin-return')) {
      return refused('Un résultat d’abordage reste à enregistrer : confirmez ce rapport avant de déplacer un vaisseau.');
    }
    // Reserve is guarded too: otherwise a prepared cutter prevents settlement
    // of the hostile contact that in turn prevents cancelling that same cutter.
    // Only journal-proved cancellation or the cutter's safe return can break
    // that old lock; neither advances the hunter or erases a combat report.
    const blockedRescueR1EB = spaceRescueContactBlockedV1(current.spaceRoutesV159, action, {
      ownerCreatedAt: current.createdAt, ship: spacePersonalShipV159(current),
      unsettledBoarding: !!unsettledContact || current.spaceBoardingResumeV4?.version === 3,
      unsettledIncident: !!(spaceRouteIncidentBattleV1 && !spaceRouteIncidentBattleV1.fighting &&
        spaceRouteIncidentBattleV1.report && current.spaceRoutesV159?.trip?.tripId === spaceRouteIncidentBattleV1.pilot.tripId),
    });
    if (blockedRescueR1EB) return refused(blockedRescueR1EB);
    if (current.spaceBoardingResumeV4?.version === 3 &&
        !(action.kind === 'rescue-sortie' && (action.command === 'recall' || action.command === 'safe-return-step')))
      return refused("La route attend la fin de l’abordage engagé. Reprends le combat ou son retour au sas.");
    // A ship that has boarded the hunter's vessel holds the route until the boarding is fought.
    const boarded = spaceTravelAdvanceBlockedV1(current.spaceRoutesV159, action, spacePersonalShipV159(current));
    if (boarded) return refused(boarded);
    // A fought incident whose report is not saved yet cannot be overwritten by one of its two buttons.
    const fought = spaceRouteIncidentChooseBlockedV1(current.spaceRoutesV159, action,
      spaceRouteIncidentBattleV1 && !spaceRouteIncidentBattleV1.fighting && spaceRouteIncidentBattleV1.report ? spaceRouteIncidentBattleV1.pilot : null,
      spacePersonalShipV159(current));
    if (fought) return refused(fought);
    if ((action.kind === "space-hunt-start" || action.kind === "station-dock" ||
         action.kind === "station-purchase" || action.kind === "station-move" ||
         action.kind === "station-undock" || action.kind === "station-service") &&
        (spaceTravelFightingV1 || activeHuntSessionRef.current || resumableHunt || screen !== "map")) {
      return refused("Termine le combat ou la chasse de campagne avant une nouvelle expédition spatiale.");
    }
    const result = actSpaceRoutesV159(current.spaceRoutesV159, action,
      {
        ownerCreatedAt: current.createdAt,
        elapsedGameMs: planetaryClockRefV1.current?.elapsedGameMs ?? current.planetaryClockV1?.elapsedGameMs ?? 0,
        ship: spacePersonalShipV159(current),
        rescueCrewProof: (action.kind === 'rescue-homing' && action.command === 'request-clan') ||
          (action.kind === 'rescue-sortie' && action.command === 'reserve') ||
          (action.kind === 'rescue-recovery' && action.command === 'reserve')
          ? spaceRescueCrewProofR1E(current) : null,
        rescueRecoveryArrival: rescueRecoveryArrivalContextR1EH(current),
        clanMarks: current.profile.clanMarks,
        confirmedYear: current.warpEpochsV165?.activeWarpTripId &&
          current.warpEpochsV165.activeTripBranchId === "warp-tantalus-2204" ? 2204 : confirmedMainlineYearV1(current),
        stationEconomyV6: {
          marks: current.profile.clanMarks,
          honor: current.profile.honor,
          unlockedGearIds: current.inventory.unlockedGearIds,
          gearUpgrades: current.inventory.gearUpgrades,
          completedMissionIds: Object.entries(current.missionProgress)
            .filter(([, progress]) => progress.completions > 0)
            .map(([id]) => id as MissionId),
        },
      });
    if (!result.accepted || !result.changed) return result;
    if (!result.state) return refused('Le carnet de route ne contient pas de voyage validé.');
    const newTrip=result.state.trip;
    const journeyStart=(action.kind==="engage" || action.kind==="w3-engage")&&
      newTrip?.legsDone===0;
    const enforcerDestinationV5 = journeyStart && (action.kind === "engage" || action.kind === "w3-engage")
      ? enforcerSpaceDepartureV5(current, action.routeId) : null;
    if (enforcerDestinationV5 && checkEnforcerDepartureV5(enforcerDestinationV5) === false)
      return refused("Le relais interrompt ce départ. Reprends son contrôle avant d’engager la route.");
    let preparedArrivalReview:TemporalConsentV1|undefined;
    if(journeyStart&&newTrip) {
      // Warn at launch using the next confirmed arrival. Cancelled or
      // returning departures keep their trip IDs without ageing the crew.
      const nextArrival=nextArrivalSequenceV8(result.state,current.createdAt);
      if(nextArrival===null)return refused("Le calendrier des arrivées n'est pas lisible. Aucun départ n'a été enregistré.");
      const futureYear=galacticYearAfterArrivalsV1(nextArrival);
      const integrity=temporalHistoricalSaveIntegrityV1(current,futureYear);
      if(integrity)return refused(integrity);
      const warning=temporalDepartureWarningV1(current,futureYear);
      if(warning) {
        const blocker=temporalDeparturePreflightBlockV1(current,warning);
        if(blocker)return refused(blocker);
        if(!reviewed) {
          const decision={action,fingerprint,warning,trigger:"route" as const,tripId:newTrip.tripId};
          pendingTemporalRouteRefV1.current=decision;
          setPendingTemporalRouteV1(decision);
          return refused("Alerte avant voyage : des compagnons historiques vont quitter l'escouade. Confirme ou annule.");
        }
        if(reviewed.trigger!=="route" || reviewed.tripId!==newTrip.tripId ||
            !temporalConsentMatchesV1(
              temporalConsentForTripV1(reviewed.warning,newTrip.tripId),warning,newTrip.tripId))
          return refused("Le destin des compagnons a changé : cette confirmation n'autorise pas le voyage.");
        // The consent is carried with this exact ship voyage, so returning
        // after a save/load does not ask again for the identical crew.
        newTrip.manifest.temporalConsentV1=temporalConsentForTripV1(warning,newTrip.tripId);
        if(inspectSpaceRoutesV159(result.state,current.createdAt).status!=="valid")
          return refused("Le manifeste de consentement n'a pas été accepté par le carnet de route.");
      } else if(reviewed)return refused("L'alerte n'a plus de raison valable. Réexamine le voyage.");
    }
    const fate = result.arrivedAt ? historicalDepartureOnArrivalV1(current,result.state) : null;
    if (fate && !fate.accepted) return refused(fate.reason);
    if(result.arrivedAt){
      const nextYear=confirmedMainlineYearV1({...current,spaceRoutesV159:result.state});
      const integrity=temporalHistoricalSaveIntegrityV1(current,nextYear);
      if(integrity)return refused(integrity);
      const warning=temporalDepartureWarningV1(current,nextYear);
      if(warning) {
        const tripId=current.spaceRoutesV159?.trip?.tripId??"";
        const accepted=current.spaceRoutesV159?.trip?.manifest.temporalConsentV1;
        const consentIsCurrent=temporalConsentMatchesV1(accepted,warning,tripId);
        const blocker=temporalDeparturePreflightBlockV1(current,warning);
        if(blocker)return refused(blocker);
        if(!consentIsCurrent && !reviewed){
          // Recovery path: older in-flight saves have no consent record.
          // Never force an unsuspecting player's crew to depart at arrival.
          const decision={action,fingerprint,warning,trigger:"arrival" as const,tripId};
          pendingTemporalRouteRefV1.current=decision;
          setPendingTemporalRouteV1(decision);
          return refused("Alerte avant l'arrivée historique : plusieurs compagnons partiront. Confirme ou annule.");
        }
        if(!consentIsCurrent && (!reviewed || reviewed.trigger!=="arrival" ||
          reviewed.tripId!==tripId ||
          !temporalConsentMatchesV1(
            temporalConsentForTripV1(reviewed.warning,tripId),warning,tripId)))
          return refused("Le manifeste du voyage ne correspond plus à ce départ historique.");
        preparedArrivalReview=consentIsCurrent?accepted:
          temporalConsentForTripV1(warning,tripId);
      }else if(reviewed)return refused("L'alerte de cette ancienne sauvegarde n'est plus applicable.");
    }
    // The existing armory quote/purchase engine is the sole price authority.
    // A station cannot underprice an upgrade, create a free weapon, skip
    // levels or charge twice. Upgrade and V159 receipt share one durable write.
    const stationPurchase = result.stationPurchaseV6;
    const stationRequest = stationPurchase
      ? { domain: "gear" as const, id: stationPurchase.gearId } : null;
    const stationQuote = stationRequest ? quoteUpgrade(current, stationRequest) : null;
    if (stationPurchase && (!stationQuote?.canPurchase ||
        stationQuote.cost !== stationPurchase.cost ||
        stationQuote.nextLevel !== stationPurchase.nextLevel))
      return refused('Achat rejeté : prix, niveau et inventaire diffèrent de l’armurerie.');
    const stationUpgrade = stationRequest ? purchaseUpgrade(current, stationRequest) : null;
    if (stationRequest && !stationUpgrade?.ok)
      return refused('L’armurerie a refusé ce palier ; aucun achat ne sera enregistré.');
    const stationPatch = stationUpgrade?.ok ? {
      profile: stationUpgrade.save.profile,
      inventory: stationUpgrade.save.inventory,
    } : {};
    // Space arrival, film departure, roster, purchase and cabin release are
    // ONE durable snapshot, never independent saves.
    const candidate = spaceRescueRecoveryCampaignR1EH(spaceRescueCampaignArrivalR1EE({
      ...current, spaceRoutesV159: result.state, ...(fate?.patch ?? {}), ...stationPatch,
      ...(result.clanMarksAfterRescueR1EB === undefined ? {} : {
        profile: { ...(stationUpgrade?.ok ? stationUpgrade.save.profile : current.profile),
          clanMarks: result.clanMarksAfterRescueR1EB },
      }),
    }));
    const pursuitPassageV5 = enforcerDestinationV5 && newTrip
      ? consumeEnforcerClearanceV5(current, enforcerDestinationV5, newTrip.tripId) : null;
    if (pursuitPassageV5 && !pursuitPassageV5.ok) return refused(pursuitPassageV5.message);
    const delta = { spaceRoutesV159: candidate.spaceRoutesV159, ...(fate?.patch ?? {}), ...stationPatch,
      ...(pursuitPassageV5?.ok && pursuitPassageV5.save.enforcerPursuitV5 !== current.enforcerPursuitV5
        ? { enforcerPursuitV5: pursuitPassageV5.save.enforcerPursuitV5 } : {}),
      ...(result.clanMarksAfterRescueR1EB === undefined ? {} : { profile: candidate.profile }),
      ...(candidate.clanShipDocking !== current.clanShipDocking ? { clanShipDocking: candidate.clanShipDocking } : {}),
    };
    if (!persistSocialProgress(delta, preparedArrivalReview))
      return refused('Route et transaction non confirmées dans la sauvegarde. Réessaie sans quitter le poste.');
    const recovered = currentSpaceRescueRecoveryR1EH(saveRef.current)?.readout;
    if (action.kind === 'rescue-recovery' &&
        (recovered?.phase === 'closed-returned' || rescueRecoveryOwnsSceneR1EH(recovered?.phase))) {
      setHubLocation('deck'); setScreen('deck');
    } else if (spaceRescuePlayerPresenceR1EE(saveRef.current).clanArrival) {
      setHubLocation('clan-ship'); setScreen('clan-ship');
    }
    return { ...result,state: saveRef.current.spaceRoutesV159 ?? null,
      message:fate?.departedIds.length ? result.message+' '+fate.reason : result.message };
  };

  // The shared preparation validates the captured contact, route, journal and
  // passengers before the campaign owner attempts one durable write. A receipt
  // is acknowledged only after persistSocialProgress confirms or reconciles it.
  const settleSpaceTravelContactV1 = (
    resolution: SpaceTravelContactResolutionV1, expectedContact: SpaceTravelContactStateV1,
    supportReports?: BoardingNativeTerminalSupportsV14,
  ): boolean => {
    const current = saveRef.current;
    const refusal = spaceRouteRefusalV159(current);
    if (refusal) { setToast(refusal); return false; }
    const prepared = prepareSpaceTravelContactSettlementV15(current, resolution, expectedContact);
    if (!prepared.accepted) { setToast(prepared.message); return false; }
    let boardingSupportPatch: BoardingSupportPatchV14 = {};
    let boardingBiomaskPatch: BoardingBiomaskPatchV3 = {};
    if (resolution.kind === "boarding" && current.spaceBoardingResumeV4?.version === 3) {
      const support = settleBoardingSupportV14(current, expectedContact,
        current.spaceBoardingResumeV4.configuration, resolution.result, supportReports);
      if (!support.ok) { setToast(support.message); return false; }
      boardingSupportPatch = support.patch;
    }
    if (resolution.kind === "boarding" && current.spaceBoardingResumeV4) {
      const biomask = settleBoardingBiomaskV3(current, expectedContact, resolution.result, supportReports);
      if (!biomask.ok) { setToast(biomask.message); return false; }
      boardingBiomaskPatch = biomask.patch;
    }
    // Route, passengers, journal and real support stock share one durable write.
    if (!persistSocialProgress({ ...prepared.patch, ...boardingSupportPatch, ...boardingBiomaskPatch })) {
      setToast('Contact non confirmé dans la sauvegarde. Le dernier relevé enregistré reste conservé ; réessaie.');
      return false;
    }
    setToast(prepared.message);
    return true;
  };
  const cancelTemporalDepartureV1=useCallback(() => {
    pendingTemporalRouteRefV1.current=null;
    pendingTemporalProgressionRefV1.current=null;
    setPendingTemporalRouteV1(null);
    setPendingTemporalProgressionV1(null);
    setToast("Le saut d'époque est annulé. Tes compagnons et leurs missions restent disponibles.");
  }, []);
  const confirmTemporalDepartureV1=() => {
    const pendingRoute=pendingTemporalRouteRefV1.current;
    const pendingProgression=pendingTemporalProgressionRefV1.current;
    if(pendingRoute){
      if(temporalWarningFingerprintV1(saveRef.current)!==pendingRoute.fingerprint){
        cancelTemporalDepartureV1();
        setToast("La campagne a changé : la décision est périmée. Relis le nouveau calendrier avant de partir.");
        return;
      }
      const result=onSpaceRouteActionV159(pendingRoute.action,pendingRoute);
      if(result.accepted && result.changed){
        pendingTemporalRouteRefV1.current=null;
        setPendingTemporalRouteV1(null);
      }
      setToast(result.message);
      return;
    }
    if(pendingProgression){
      if(temporalWarningFingerprintV1(saveRef.current)!==pendingProgression.fingerprint) {
        cancelTemporalDepartureV1();
        setToast("Le rang, la mission ou l'escouade ont changé. Aucune confirmation ancienne n'est réutilisée.");
        return;
      }
      const ticket=temporalConsentForTripV1(pendingProgression.warning,
        "mission-or-rank:"+pendingProgression.warning.owner);
      if(persistSocialProgress(pendingProgression.update,ticket)){
        pendingTemporalProgressionRefV1.current=null;
        setPendingTemporalProgressionV1(null);
        setToast("Progression temporelle confirmée dans les archives. Les départs connus restent fidèles aux films.");
      }else setToast("Progression non sauvegardée. Le choix reste disponible ou peut être annulé.");
    }
  };
  const saveSpaceBoardingCheckpointV4 = (
    contact: SpaceTravelContactStateV1, state: BoardingEscapeStateV2,
    decision: ShipBoardingResumeV4["decision"], base: ShipBoardingResultV1,
  ): boolean => {
    const current = saveRef.current;
    const live = pendingSpaceTravelContactV1(current.spaceRoutesV159, spacePersonalShipV159(current));
    if (!live || live.contactId !== contact.contactId || live.tripId !== contact.tripId ||
        live.seed !== contact.seed || live.routeId !== contact.routeId ||
        live.atLeg !== contact.atLeg || live.shipClassId !== contact.shipClassId) {
      setToast("Abordage suspendu : le contact spatial ne correspond plus à la mission.");
      return false;
    }
    const checkpoint = captureShipBoardingResumeV4(current.createdAt, contact,
      state.approach, decision, base, state);
    if (!checkpoint) {
      setToast("Point de reprise d'abordage illisible : aucune progression enregistrée.");
      return false;
    }
    const previous = matchingShipBoardingResumeV4(current.spaceBoardingResumeV4, current.createdAt, contact);
    if (current.spaceBoardingResumeV4 && !previous || previous && previous.version !== 1) {
      setToast("Une reprise native est déjà enregistrée : elle ne peut pas être remplacée par un ancien état d'évacuation.");
      return false;
    }
    if (previous) {
      const physicalDisarm = previous.escape.mission === 'sabotage' &&
        previous.escape.sabotageArmed && checkpoint.decision === 'leave' &&
        checkpoint.escape.mission === 'return' && checkpoint.escape.method === 'none' &&
        checkpoint.escape.reactorDisarmedV5 === true &&
        checkpoint.escape.disarmHoldSecondsV5 === BOARDING_REACTOR_DISARM_SECONDS_V5 &&
        checkpoint.escape.secondsLeft === 0 && checkpoint.escape.secondsTotal === 0 &&
        !checkpoint.escape.sabotageArmed &&
        // Shutting down the reactor does not magically repair piping.
        JSON.stringify(previous.escape.breaches) === JSON.stringify(checkpoint.escape.breaches) &&
        previous.escape.sealedBreaches.every(id => checkpoint.escape.sealedBreaches.includes(id));
      // Monotone irreversible acts: an armed reactor cannot be silently reset;
      // a sealed hatch cannot reopen, an enemy already evaded cannot respawn.
      if (JSON.stringify(previous.baseResult) !== JSON.stringify(checkpoint.baseResult) ||
          (previous.escape.sabotageArmed && !checkpoint.escape.sabotageArmed && !physicalDisarm) ||
          (previous.escape.reactorDisarmedV5 && !checkpoint.escape.reactorDisarmedV5) ||
          (previous.escape.hatchSealed && !checkpoint.escape.hatchSealed) ||
          (previous.escape.secondsLeft > 0 && checkpoint.escape.mission === "sabotage" &&
            previous.escape.mission === "sabotage" &&
            checkpoint.escape.secondsLeft > previous.escape.secondsLeft + .001) ||
          (previous.decision !== checkpoint.decision &&
            !(previous.decision === "sabotage" && checkpoint.decision === "leave" &&
              (!previous.escape.sabotageArmed || physicalDisarm))) ||
          previous.escape.cleared.some(id => !checkpoint.escape.cleared.includes(id)) ||
          previous.escape.sealedBreaches.some(id => !checkpoint.escape.sealedBreaches.includes(id)) ||
          previous.escape.integrity < checkpoint.escape.integrity - .001 ||
          previous.escape.playerHullPercent !== checkpoint.escape.playerHullPercent ||
          previous.escape.shipSeparation > checkpoint.escape.shipSeparation ||
          JSON.stringify(previous.escape.route) !== JSON.stringify(checkpoint.escape.route) ||
          JSON.stringify(previous.escape.nativeHazardsV5) !==
            JSON.stringify(checkpoint.escape.nativeHazardsV5) ||
          JSON.stringify(previous.escape.returnWorldV7) !==
            JSON.stringify(checkpoint.escape.returnWorldV7) ||
          (Boolean(previous.escape.returnBodyV7) !==
            Boolean(checkpoint.escape.returnBodyV7)) ||
          (previous.escape.nativeElapsedV5 !== undefined &&
            (checkpoint.escape.nativeElapsedV5 === undefined ||
              checkpoint.escape.nativeElapsedV5 < previous.escape.nativeElapsedV5 - .001)) ||
          previous.escape.contacts.length !== checkpoint.escape.contacts.length ||
          previous.escape.contacts.some(contact => {
            const next = checkpoint.escape.contacts.find(item => item.id === contact.id);
            return !next || next.at !== contact.at ||
              next.yV9 !== contact.yV9 || next.heightV9 !== contact.heightV9 ||
              (contact.status !== "active" && next.status === "active");
          }) ||
          !boardingResumePassengersCanAdvanceV12(previous.escape,checkpoint.escape)) {
        setToast("Reprise refusée : ce point reviendrait avant un événement irréversible.");
        return false;
      }
    }
    if (!persistSocialProgress({ spaceBoardingResumeV4: checkpoint })) {
      setToast("Point de reprise non confirmé dans la sauvegarde. Vérifie l'espace de stockage.");
      return false;
    }
    return true;
  };
  const saveSpaceBoardingNativeCheckpointV13 = (
    contact: SpaceTravelContactStateV1, base: ShipBoardingResultV1, persistence: HuntPersistencePayload,
  ): boolean => {
    const current = saveRef.current;
    const live = pendingSpaceTravelContactV1(current.spaceRoutesV159, spacePersonalShipV159(current));
    if (!live || live.direction !== "attack" || live.contactId !== contact.contactId || live.tripId !== contact.tripId ||
        live.seed !== contact.seed || live.routeId !== contact.routeId || live.atLeg !== contact.atLeg ||
        live.shipClassId !== contact.shipClassId) {
      setToast("Abordage suspendu : le contact spatial ne correspond plus à cette chasse.");
      return false;
    }
    const checkpoint = captureShipBoardingNativeResumeV13(current.createdAt, contact,
      base.approach ?? "assault", base, persistence);
    if (!checkpoint) {
      setToast("Point de reprise natif refusé : le vaisseau, les acteurs ou la simulation ne correspondent pas.");
      return false;
    }
    const previous = matchingShipBoardingResumeV4(current.spaceBoardingResumeV4, current.createdAt, contact);
    if (current.spaceBoardingResumeV4 && !previous || previous &&
        (previous.version !== 2 || !boardingNativeResumeCanAdvanceV13(previous, checkpoint))) {
      setToast("Reprise refusée : ce point changerait de mission ou reviendrait avant un événement déjà enregistré.");
      return false;
    }
    if (!persistSocialProgress({ spaceBoardingResumeV4: checkpoint })) {
      setToast("La sauvegarde n'a pas confirmé l'abordage. La simulation reste suspendue pour permettre un nouvel essai.");
      return false;
    }
    return true;
  };
  const saveSpaceBoardingNativeCheckpointV14 = (
    contact: SpaceTravelContactStateV1, approach: BoardingApproachV2,
    configuration: BoardingNativeConfigurationV14, base: ShipBoardingResultV1 | null,
    persistence: HuntPersistencePayload,
  ): boolean => {
    const current = saveRef.current;
    const checkpoint = current.createdAt === entry.ownerCreatedAt
      ? prepareShipBoardingNativeCheckpointV14(current, contact, approach, configuration, base, persistence)
      : null;
    if (!checkpoint) {
      setToast("Reprise refusée : le contact, l’équipement ou la progression ne correspondent plus à cet abordage.");
      return false;
    }
    const support = commitBoardingSupportCheckpointV14(current, contact, configuration, checkpoint);
    if (!support.ok) { setToast(support.message); return false; }
    const biomask = commitBoardingBiomaskCheckpointV3(current, contact, configuration, checkpoint);
    if (!biomask.ok) { setToast(biomask.message); return false; }
    if (!persistSocialProgress({ ...support.patch, ...biomask.patch, spaceBoardingResumeV4: checkpoint })) {
      setToast("L’abordage attend la confirmation de sa sauvegarde. Réessaie depuis le dialogue de pause.");
      return false;
    }
    return true;
  };
  const engageSpaceTravelContactV1 = (contact: SpaceTravelContactStateV1) => {
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    const refusal = spaceRouteRefusalV159(saveRef.current);
    if (refusal) { setToast(refusal); return; }
    if (contact.direction === "attack") {
      const support = prepareBoardingSupportDepartureV14(saveRef.current, contact);
      if (!support.ok) { setToast(support.message); return; }
      const biomask = prepareBoardingBiomaskDepartureV3(saveRef.current, contact);
      if (!biomask.ok) { setToast(biomask.message); return; }
    }
    setSpaceTravelBoardingV1({ contact, fighting: true, result: null });
  };
  const concludeSpaceTravelBoardingV1 = (contact: SpaceTravelContactStateV1, result: ShipBoardingResultV1) => {
    // Native returns are settled at their physical end, before the vignette.
    // Closing that report must not award or resolve this contact a second time.
    if (spaceTravelBoardingV1?.resultRecordedV13 && spaceTravelBoardingV1.contact.tripId === contact.tripId &&
        spaceTravelBoardingV1.contact.contactId === contact.contactId &&
        JSON.stringify(spaceTravelBoardingV1.result) === JSON.stringify(result)) {
      setSpaceTravelBoardingV1(null);
      return;
    }
    const saved = settleSpaceTravelContactV1({ kind: 'boarding', contactId: contact.contactId, tripId: contact.tripId, result }, contact);
    setSpaceTravelBoardingV1(saved ? null : { contact, fighting: false, result });
  };
  // A fought boarding whose save was refused, still matching the ship met on this leg.
  const spaceTravelUnsettledV1 = spaceTravelContactV1 && spaceTravelBoardingV1 && !spaceTravelBoardingV1.fighting &&
    spaceTravelBoardingV1.result && spaceTravelBoardingV1.contact.contactId === spaceTravelContactV1.contactId &&
    spaceTravelBoardingV1.contact.tripId === spaceTravelContactV1.tripId ? spaceTravelBoardingV1.result : null;
  // This is a pure preparation. The first checkpoint owns the only durable
  // departure transaction; merely opening or cancelling the briefing spends nothing.
  const spaceBoardingSupportDepartureV14 = spaceTravelBoardingV1?.fighting && spaceTravelBoardingV1.contact.direction === "attack"
    ? prepareBoardingSupportDepartureV14(save, spaceTravelBoardingV1.contact) : null;
  const spaceBoardingBiomaskDepartureV3 = spaceTravelBoardingV1?.fighting && spaceTravelBoardingV1.contact.direction === "attack"
    ? prepareBoardingBiomaskDepartureV3(save, spaceTravelBoardingV1.contact) : null;
  const spaceTravelContactPromptV1 = spaceTravelContactV1 ? <SpaceTravelContactV1 contact={spaceTravelContactV1}
    disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || spaceTravelFightingV1}
    unsettled={!!spaceTravelUnsettledV1} resumeAvailable={!!resumeSpaceBoardingV4}
    resumePhase={resumeSpaceBoardingV4?.version === 3 ? resumeSpaceBoardingV4.nativeV14.phase :
      resumeSpaceBoardingV4?.version === 2 ? resumeSpaceBoardingV4.nativeV13.phase : "return"}
    onEngage={() => engageSpaceTravelContactV1(spaceTravelContactV1)}
    onDiscardResume={resumeSpaceBoardingV4?.version === 3 ? undefined : () => {
      const current = saveRef.current;
      const stillPending = pendingSpaceTravelContactV1(current.spaceRoutesV159, spacePersonalShipV159(current));
      const resume = stillPending
        ? matchingShipBoardingResumeV4(current.spaceBoardingResumeV4, current.createdAt, stillPending)
        : null;
      if (!stillPending || !resume || stillPending.contactId !== spaceTravelContactV1.contactId ||
        stillPending.tripId !== spaceTravelContactV1.tripId) {
        setToast("Le point de reprise ne correspond plus à ce voyage.");
        return;
      }
      if (resume.version === 3) {
        setToast("Cet abordage est engagé. Reprends la rencontre puis regagne physiquement le sas pour te replier.");
        return;
      }
      const biomask = abandonLegacyBoardingBiomaskV3(current, stillPending);
      if (!biomask.ok) { setToast(biomask.message); return; }
      if (persistSocialProgress({ ...biomask.patch, spaceBoardingResumeV4: null })) {
        setToast("Point de reprise abandonné. Aucun trophée, navire ou crédit n'a été attribué.");
      }
    }}
    onPass={() => { settleSpaceTravelContactV1({ kind: 'pass', contactId: spaceTravelContactV1.contactId, tripId: spaceTravelContactV1.tripId }, spaceTravelContactV1); }}
    onSettle={() => { if (spaceTravelUnsettledV1) concludeSpaceTravelBoardingV1(spaceTravelContactV1, spaceTravelUnsettledV1); }} /> : null;

  // Combat incidents of a space route (« Piloter soi-même »): the battle's report names one of the incident's two
  // sourced choices, written like its button, then announced. Returns whether the save confirmed it.
  const settleSpaceRouteIncidentBattleV1 = (pilot: SpaceRouteIncidentPilotStateV1, report: SpaceRouteIncidentBattleReportV1): boolean => {
    const current = saveRef.current;
    const refusal = spaceRouteRefusalV159(current);
    if (refusal) { setToast(refusal); return false; }
    const result = resolveSpaceRouteIncidentBattleV1(current.spaceRoutesV159, { incidentId: pilot.incidentId, tripId: pilot.tripId, report },
      { ownerCreatedAt: current.createdAt, ship: spacePersonalShipV159(current) });
    if (!result.accepted) { setToast(result.message); return false; }
    if (!persistSocialProgress({ spaceRoutesV159: result.state })) {
      setToast('Incident non confirmé dans la sauvegarde. Le dernier relevé enregistré reste conservé ; réessaie.');
      return false;
    }
    setToast(result.message);
    return true;
  };
  const engageSpaceRouteIncidentBattleV1 = (pilot: SpaceRouteIncidentPilotStateV1) => {
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    const refusal = spaceRouteRefusalV159(saveRef.current);
    if (refusal) { setToast(refusal); return; }
    setSpaceRouteIncidentBattleV1({ pilot, fighting: true, report: null });
  };
  const concludeSpaceRouteIncidentBattleV1 = (pilot: SpaceRouteIncidentPilotStateV1, report: SpaceRouteIncidentBattleReportV1) => {
    const saved = settleSpaceRouteIncidentBattleV1(pilot, report);
    setSpaceRouteIncidentBattleV1(saved ? null : { pilot, fighting: false, report });
  };
  // A fought battle whose save was refused, still matching the incident waiting on this leg.
  const spaceRouteIncidentUnsettledV1 = spaceRouteIncidentPilotV1 && spaceRouteIncidentBattleV1 && !spaceRouteIncidentBattleV1.fighting &&
    spaceRouteIncidentBattleV1.report && spaceRouteIncidentBattleV1.pilot.incidentId === spaceRouteIncidentPilotV1.incidentId &&
    spaceRouteIncidentBattleV1.pilot.tripId === spaceRouteIncidentPilotV1.tripId ? spaceRouteIncidentBattleV1.report : null;
  const spaceRouteIncidentPilotPromptV1 = spaceRouteIncidentPilotV1 ? <SpaceRouteIncidentPilotV1 pilot={spaceRouteIncidentPilotV1}
    disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || spaceTravelFightingV1}
    unsettled={!!spaceRouteIncidentUnsettledV1}
    onPilot={() => engageSpaceRouteIncidentBattleV1(spaceRouteIncidentPilotV1)}
    onSettle={() => { if (spaceRouteIncidentUnsettledV1) concludeSpaceRouteIncidentBattleV1(spaceRouteIncidentPilotV1, spaceRouteIncidentUnsettledV1); }} /> : null;

  const advanceRivalRace = useCallback((order: RivalRaceOrderO6) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || !current.originV151) return false;
    const result = playRivalRaceO6(current, order);
    if (!result || !persistSocialProgress({ originV151: { ...current.originV151, rivalRaceO6: result } })) return false;
    if (result.resolved) setToast(result.success ? "Le fanion est atteint. Harek se souvient de la course." :
      "Le fanion est atteint par le palier. Harek se souvient du retour.");
    return true;
  }, [persistSocialProgress]);

  const playLittleTrailCue = useCallback((cue: LittleTrailCueO6) => {
    const audio = audioRef.current, journal = saveRef.current.originV151?.littleTrailO6?.journal.length;
    if (!audio || journal === undefined) return;
    void audio.unlock().then(() => {
      const trail = saveRef.current.originV151?.littleTrailO6;
      if (audioRef.current === audio && trail && !trail.resolved && trail.journal.length === journal) audio.littleTrailCueO6(cue);
    });
  }, []);
  const advanceLittleTrail = useCallback((order: LittleTrailOrderO6) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || !current.originV151) return false;
    const result = playLittleTrailO6(current, order);
    if (!result || !persistSocialProgress({ originV151: { ...current.originV151, littleTrailO6: result } })) return false;
    if (result.resolved) setToast(result.success ? "Saar a consigné ton relevé de piste." :
      "Saar a consigné la recherche depuis les traces anciennes.");
    return true;
  }, [persistSocialProgress]);

  const persistHomeworldProgress = useCallback((homeworld: HomeworldProgress, townBell?: TownBellRecordO6,
    workshopTrial?: RivalRaceRecordO6 | LittleTrailRecordO6 | TwilightReturnRecordO6, horizons?: HorizonsRecordO6): boolean => {
    const current = saveRef.current;
    const originProgress = townBell || workshopTrial || horizons;
    if (originProgress && !current.originV151) return false;
    const originV151 = current.originV151 && originProgress ? {
      ...current.originV151, ...(townBell ? { townBellO6: townBell } : {}),
      ...(horizons ? { horizonsO6: horizons } : {}),
      ...(workshopTrial ? "trail" in workshopTrial ? { twilightReturnO6: workshopTrial } :
        "rival" in workshopTrial ? { littleTrailO6: workshopTrial } : { rivalRaceO6: workshopTrial } : {}),
    } : undefined;
    const reward = Math.max(0, contractMarksV68(homeworld.contractsV68) - contractMarksV68(current.homeworld.contractsV68));
    // Completed orders pay once, in the same durable write as the signed report.
    const saved = persistSocialProgress({ homeworld,
      ...(originV151 ? { originV151 } : {}),
      ...(reward ? {profile: {...current.profile, clanMarks: current.profile.clanMarks + reward}} : {}) });
    if (saved && townBell?.journal.at(-1)?.action === "ring" &&
        (current.originV151?.townBellO6?.journal.length ?? 0) < townBell.journal.length) audioRef.current?.townDeliveryBellO6();
    return saved;
  }, [persistSocialProgress]);
  // V160 : l'écran n'annonce une épreuve acceptée ou remise qu'après écriture confirmée.
  const persistMinorArcsV160 = useCallback((minorArcsV160: MinorArcsV160): boolean =>
    persistSocialProgress({ minorArcsV160 }), [persistSocialProgress]);
  const persistJusticeProgress = useCallback((justice: JusticeProgress) =>
    persistSocialProgress({ justice }), [persistSocialProgress]);
  // V147: honour, frozen rank, Bad Blood declaration and dossier change together.
  const persistTribunalV147 = useCallback((update: Pick<SaveGame, "profile" | "justice" | "tribunalV147">) =>
    persistSocialProgress(update), [persistSocialProgress]);

  const openGameReserveV66 = useCallback((fresh = false, version: GameReserveChoiceV109 = 1): boolean => {
    if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") {
      setToast("Clôture le retour de l’expédition de capture avant de préparer une autre réserve."); return false;
    }
    if (activeLifeActivityV2(saveRef.current)) { setToast("Termine l’opération de vie ou confirme son repli avant de partir en réserve."); return false; }
    if (saveRef.current.reserveHuntV1?.active) return false;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return false; }
    // The autonomous expedition cannot lend a ship or adult arsenal to a youth save.
    if (!sessionAliveRef.current || saveRef.current.createdAt !== entry.ownerCreatedAt || !mainMenuModeAccessV81(saveRef.current,mainMenuBrowserShipContextV81(saveRef.current))['game-reserve']) return false;
    if (saveRef.current.clanShipDocking && saveRef.current.clanShipDocking.status !== "free-flight") {
      setToast("Désamarre ton vaisseau personnel avant de partir vers une réserve de chasse."); return false;
    }
    const existing = saveRef.current.gameReserveV66;
    const random = new Uint32Array(1); globalThis.crypto.getRandomValues(random);
    const next = fresh || !existing
      ? typeof version === "string" ? createGameReserveV109(random[0], version) : version === 4 ? createGameReserveV108(random[0]) : version === 3 ? createGameReserveV107(random[0]) : version === 2 ? createGameReserveV104(random[0]) : createGameReserveV66(random[0])
      : existing;
    if (!persistSocialProgress({ gameReserveV66: next })) return false;
    setScreen("game-reserve"); return true;
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const checkpointGameReserveV66 = useCallback((state: GameReserveV66State): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !mainMenuModeAccessV81(current,mainMenuBrowserShipContextV81(current))['game-reserve'] || !current.gameReserveV66 ||
        !canAdvanceGameReserveV66(current.gameReserveV66, state)) return false;
    return persistSocialProgress({ gameReserveV66: state });
  }, [entry.ownerCreatedAt, persistSocialProgress]);

  const orderReserveSurvey = useCallback((command: ReserveSurveyCommand): ReserveSurveyResponse => {
    const current = saveRef.current;
    const result = runReserveSurvey(current.reserveSurvey, command, current, mainMenuBrowserShipContextV81(current));
    if (!result.ok) return result;
    return persistSocialProgress({ reserveSurvey: result.state })
      ? { ok: true, message: result.message }
      : { ok: false, message: "Le relevé n’a pas été sauvegardé. Réessaie depuis le dossier." };
  }, [persistSocialProgress]);

  const orderReserveHunt = useCallback((command: ReserveHuntCommandV1) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "reserve-command" ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || activeHuntSessionRef.current || current.spaceBoardingResumeV4 || current.planetArrival || current.planetArrivalRun || pendingHuntResult ||
        current.reserveCaptureExpeditionV2 && current.reserveCaptureExpeditionV2.status !== "settled") {
      return { ok: false, message: "La console est en pause. Reviens dans la campagne active avant de poursuivre." };
    }
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (rescueRefusal) return { ok: false, message: rescueRefusal };
    const shipOwnership = mainMenuBrowserShipContextV81(current);
    const fleet = loadShipProgression(current);
    const result = runReserveHuntCommand(current, command, {
      shipId: fleet.selectedShipId,
      personalShipAvailable: shipOwnership.personalShipAvailable === true,
    });
    if (!result.ok) return result;
    return persistSocialProgress(result.update)
      ? { ok: true, message: result.message }
      : { ok: false, retryable: true, message: "La sauvegarde n’est pas confirmée. L’ordre reste en attente ; réessaie sans quitter la console." };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, pendingHuntResult, screen, settingsOpen]);

  // The shared intervention clock advances only in active hubs/navigation.
  // It never erases a warrant and does not write once per animation frame.
  useEffect(() => {
    if (settingsOpen || rescueRecoverySceneR1EH || rescuePresenceR1EE.activeTransfer || rescueInterventionActiveR1EF || !["deck", "homeworld", "map", "justice"].includes(screen)) return;
    const timer = window.setInterval(() => {
      const current = saveRef.current.justice;
      if (document.hidden || current.detention || current.intervention.cooldownTicks <= 0) return;
      persistJusticeProgress(advanceJusticeTime(current, 300));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [screen, settingsOpen, rescueRecoverySceneR1EH, rescuePresenceR1EE.activeTransfer, rescueInterventionActiveR1EF, persistJusticeProgress]);

  const go = useCallback(
    (next: Screen, arrivalMessage?: string) => {
      if (planetaryWriteStateRefV1.current.pending) { setToast('Confirme la sauvegarde planétaire avant de changer de lieu.'); return; }
      if (activeWarpPrototypeSearchV10(saveRef.current) && next !== "warp-epochs") {
        setScreen("warp-epochs");
        setToast("Rejoins le point de retour de Saal et enregistre le relevé ou le repli avant de changer de lieu."); return;
      }
      if (saveRef.current.planetaryExpeditionsV1?.active && next !== 'map') {
        setScreen('map'); setToast('Reprends la reconnaissance engagée puis rapporte ses observations avant un autre départ.'); return;
      }
      if (reserveCapturePendingUpdateRefV1.current !== null) {
        setToast("Confirme l’enregistrement de la capture avant de changer de lieu.");
        return;
      }
      if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled" && next !== "reserve-command") {
        setScreen("reserve-command"); setToast("Reprends l’expédition de capture, ou suspends-la depuis sa pause avant de quitter."); return;
      }
      if (saveRef.current.enforcerPursuitV5?.active) {
        setScreen("enforcer-pursuit");
        if (next !== "enforcer-pursuit") setToast("Termine l’interception ou reprends son point de sauvegarde avant de changer de lieu.");
        return;
      }
      if (activeLifeActivityV2(saveRef.current) && next !== "clan-chronicle") {
        setLifePathsOpen(true); setScreen("clan-chronicle");
        setToast("Reprends l’opération de vie, confirme son retour ou ordonne le repli avant de changer de lieu."); return;
      }
      if (saveRef.current.amengiCampaignV1?.activeRun && next !== "amengi-campaign") {
        setScreen("amengi-campaign"); setToast("Reprends le parcours Amengi engagé, ou abandonne depuis sa pause, puis conserve son rapport."); return;
      }
      if ((screen === "badlands-native" || screen === "amengi-campaign") && badlandsNativePlayingV1 && next !== screen) { setToast("Termine la sortie ou abandonne depuis sa pause, puis enregistre le rapport avant de quitter."); return; }
      if (saveRef.current.reserveHuntV1?.active && next !== "reserve-command") {
        setScreen("reserve-command"); setToast("Rapporte les survivants et confirme le bilan de réserve avant de changer de destination."); return;
      }
      if (rescueRecoveryOwnsSceneR1EH(currentSpaceRescueRecoveryR1EH(saveRef.current)?.readout.phase)) {
        setToast('Le passage du cotre conserve ta présence. Termine le retour vers ta coque ou reprends son dernier seuil.');
        return;
      }
      if (activeSpaceRescuePresenceR1EF(saveRef.current)?.interventionActive &&
          !['map', 'title'].includes(next)) {
        setScreen('map');
        setToast('Le secours ou le transport est engagé. Poursuis sa procédure enregistrée avant de changer de lieu.');
        return;
      }
      if(next!=="clan-war"){if(screen==="clan-war"&&!warHeroExitReadyRef.current){setToast("Mets le raid en pause puis sauvegarde-le, ou ordonne son repli, avant de quitter la guerre.");return;}}
      if (screen === "mobility" && saveRef.current.mobilityV1?.active && next !== "mobility") { setToast("Remise au hangar ou retour de sécurité requis avant de quitter l’aire."); return; }
      if (pendingTrophyCommitRef.current) { setToast("Confirmez la sauvegarde du rite ou exportez son résultat avant de changer de lieu."); return; }
      const currentFirstTrip = saveRef.current;
      const rescuePresence = spaceRescuePlayerPresenceR1EE(currentFirstTrip);
      if (rescuePresence.activeTransfer) {
        setToast('Le passage de secours conserve ta présence. Termine le franchissement ou reprends son dernier seuil.'); return;
      }
      if (rescuePresence.clanArrival && !RESCUE_CLAN_SCREENS_R1EE.has(next)) {
        setToast('Ta coque personnelle reste sur sa route. Les installations du clan sont accessibles depuis le hangar de réception.');
        setHubLocation('clan-ship'); setScreen('clan-ship'); return;
      }
      if (next === "clan-ship" && currentFirstTrip.spaceRoutesV159?.trip &&
          (!currentFirstTrip.clanShipDocking || currentFirstTrip.clanShipDocking.status === "free-flight")) {
        setToast("Termine le trajet spatial et le retour du cotre avant d’approcher le Clan Ship."); return;
      }
      if (["homeworld", "map", "mission", "briefing", "game-reserve", "reserve-command", "clan-ship", "wolf-castle"].includes(next) &&
          firstInterstellarInFlightV173(currentFirstTrip.firstInterstellarV173, currentFirstTrip.createdAt)) {
        setScreen("first-interstellar-v173");
        setToast("Terminez le retour à bord avant de choisir une autre destination.");
        return;
      }
      const cradle = saveRef.current.buriedCradle;
      if (cradle && ['active', 'suspended'].includes(cradle.status) && !['buried-cradle', 'buried-cradle-briefing'].includes(next)) {
        setScreen(cradle.status === 'active' ? 'buried-cradle' : 'buried-cradle-briefing');
        setToast('Rejoins une balise de repli dans le Berceau pour rentrer physiquement au vaisseau.'); return;
      }
      const arrival = saveRef.current.planetArrival;
      if (arrival && arrival.status !== 'complete' && next !== 'planet-arrival') {
        setScreen('planet-arrival'); setToast("Termine l’arrivée ou utilise son retour au menu avant de changer de destination."); return;
      }
      const castle = saveRef.current.wolfCastle;
      if (castle && castle.status !== 'departed' && next !== 'wolf-castle') {
        setScreen('wolf-castle'); setToast("Rejoins la baie royale pour repartir avec ton vaisseau."); return;
      }
      const docking = saveRef.current.clanShipDocking;
      // V147: an exile loses access to the city and the clan ship (bible, voie Bad Blood).
      const tribunalAccess = tribunalAccessV147(saveRef.current.tribunalV147);
      if ((next === "homeworld" && !tribunalAccess.city) || (next === "clan-ship" && !tribunalAccess.clanShip && !tribunalClanShipDepartureV147(docking?.status))) {
        setToast("Exil prononcé par le tribunal : la cité et le navire de clan te sont fermés. Le dossier de justice reste ouvert depuis le pont."); return;
      }
      if (docking && docking.status !== "free-flight" && ["homeworld", "map", "briefing", "mission", "game-reserve", "reserve-command", "ship-acquisition-v89", "wolf-castle", "planet-arrival"].includes(next)) {
        setToast("Désamarre le vaisseau personnel du Clan Ship avant de choisir une autre destination."); return;
      }
      if (docking?.status === "aboard" && (next === "deck" || next === "ship")) {
        setHubLocation("clan-ship"); setScreen("clan-ship");
        setToast("Rejoins le hangar du Clan Ship pour retourner dans ton vaisseau personnel."); return;
      }
      const chronicle = saveRef.current.prologue?.chronicle;
      if (chronicle && ["deck", "ship", "clan-ship", "map", "mission", "briefing", "title", "armory", "customization", "training", "medbay", "pit", "pit-narrative", "game-reserve", "reserve-command"].includes(next) &&
          !["blooded", "adjutant", "elite", "elder", "ancient"].includes(getChronicleRank(chronicle) ?? "")) {
        setToast("Le vaisseau personnel et les chasses autonomes attendent le rite Blooded. Ton apprentissage se poursuit sur le Homeworld."); return;
      }
      void playSound("ui");
      // A proximity prompt belongs to the scene that produced it. Do not carry
      // the ship airlock hint over the city HUD after changing location.
      setToast(arrivalMessage ?? null);
      if (next === "deck" || next === "ship") setHubLocation("deck");
      if (next === "homeworld") setHubLocation("homeworld");
      if (next === "clan-ship") setHubLocation("clan-ship");
      if (next !== "trophies") setTrophyTutorialOpen(false);
      setScreen(next);
    },
    [playSound, screen, badlandsNativePlayingV1],
  );

  const openClanShip = useCallback(() => {
    const current = saveRef.current;
    if (current.spaceRoutesV159?.trip && (!current.clanShipDocking || current.clanShipDocking.status === "free-flight")) {
      setToast("Termine le trajet spatial et le retour du cotre avant d’approcher le Clan Ship."); return;
    }
    if (!tribunalAccessV147(current.tribunalV147).clanShip && !tribunalClanShipDepartureV147(current.clanShipDocking?.status)) {
      setToast("Le navire de clan est fermé pendant l’exil."); return;
    }
    if ((current.wolfCastle && current.wolfCastle.status !== 'departed') || current.planetArrival) return;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt) return;
    if (current.prologue && !["blooded", "adjutant", "elite", "elder", "ancient"].includes(getChronicleRank(current.prologue.chronicle) ?? "")) return;
    const personalShipId = loadShipProgression(current).selectedShipId;
    const state = normalizeClanShipDocking(current.clanShipDocking, current.createdAt, personalShipId);
    if (!state) { setToast("L’escale ne peut pas être relue. Les données restent intactes."); return; }
    if (!current.clanShipDocking && !persistSocialProgress({ clanShipDocking: state })) {
      setToast("L’ouverture de l’escale n’a pas été sauvegardée. Réessaie depuis le pont."); return;
    }
    setSelectedShipId(personalShipId); go("clan-ship");
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, go, persistSocialProgress, resumableHunt, settingsOpen]);

  const commitCradleReturn = useCallback((action: { type: CradleReturnOperation; expectedRevision: number }, observation: CradleReturnObservation): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'deck' || !gameFocusedV89 ||
        settingsOpen || trophyWorkshop || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || activeHuntSessionRef.current) return false;
    const fleet = loadShipProgression(current);
    const result = actBuriedCradleCampaign(current, action, { personalShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, returnActive: true, returnObservation: observation });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && !persistSocialProgress({ buriedCradle: result.state, prologue: result.prologue })) return false;
    if (result.changed && action.type === "treat-return") {
      playGameplaySound("medicomp");
      playGameplaySound("armor-repair");
    }
    setToast(result.message); return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, playGameplaySound, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const commitCradleAction = useCallback((action: CradleCampaignAction): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !gameFocusedV89 || settingsOpen ||
      archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt || activeHuntSessionRef.current ||
      !['buried-cradle', 'buried-cradle-briefing'].includes(screen)) return false;
    const fleet = loadShipProgression(current);
    if (action.type === 'prepare' && !action.approach) return false;
    const result = actBuriedCradleCampaign(current, action, { personalShipId: fleet.selectedShipId, ownedShipIds: fleet.unlockedShipIds });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && !persistSocialProgress({ buriedCradle: result.state, prologue: result.prologue })) return false;
    if (result.changed && action.type === 'extract') audioRef.current?.resetCradleReturnMusic();
    if (action.type !== 'checkpoint') setToast(result.message);
    if (action.type === 'depart') { setHubLocation('deck'); setScreen('buried-cradle'); }
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress, resumableHunt, screen, settingsOpen]);
  const leaveCradle = useCallback((): boolean => {
    if (saveRef.current.buriedCradle?.status === 'active' && !commitCradleAction({ type: 'suspend' })) return false;
    setHubLocation('deck'); setScreen('buried-cradle-briefing'); return true;
  }, [commitCradleAction]);

  const openWolfCastle = useCallback(() => {
    const current = saveRef.current;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !gameFocusedV89 || settingsOpen ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt || current.planetArrival ||
        (current.clanShipDocking && current.clanShipDocking.status !== 'free-flight')) return;
    if (current.prologue && !['blooded', 'adjutant', 'elite', 'elder', 'ancient'].includes(getChronicleRank(current.prologue.chronicle) ?? '')) return;
    const personalShipId = loadShipProgression(current).selectedShipId;
    const existing = inspectWolfCastleVisit(current.wolfCastle, current.createdAt);
    if (existing.status === 'future-version' || existing.status === 'invalid-save') return;
    // This invitation introduces an original game protocol, not a new canonical comic event.
    const visit = existing.state ?? createWolfCastleVisit(current.createdAt, personalShipId,
      { mode: 'hub', invitationId: `wolf-protocol:${current.createdAt}` });
    const next = visit.status === 'departed'
      ? actWolfCastle(visit, { type: 'approach' }, { ownerCreatedAt: current.createdAt, personalShipId }).state : visit;
    if (!persistSocialProgress({ wolfCastle: next })) return;
    setSelectedShipId(personalShipId); setNewGamePhase(null); setScreen('wolf-castle');
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress, resumableHunt, settingsOpen]);

  const commitWolfCastleAction = useCallback((action: WolfCastleAction): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'wolf-castle' ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || !current.wolfCastle) return false;
    const result = actWolfCastle(current.wolfCastle, action,
      { ownerCreatedAt: current.createdAt, personalShipId: loadShipProgression(current).selectedShipId });
    if (!result.accepted) { setToast(result.message); return false; }
    const reward = result.clanMarksReward ?? 0;
    if (!Number.isSafeInteger(reward) || reward < 0 || (reward > 0 && (!result.changed ||
        !Number.isSafeInteger(current.profile.clanMarks) || current.profile.clanMarks < 0 ||
        current.profile.clanMarks > Number.MAX_SAFE_INTEGER - reward))) {
      setToast('Récompense non enregistrée : le solde de marques de clan est incompatible. Le mandat reste disponible.');
      return false;
    }
    // The completion receipt and the existing campaign currency share one
    // confirmed write, including recovery after an uncertain storage readback.
    if (result.changed && !persistSocialProgress({ wolfCastle: result.state,
      ...(reward > 0 ? { profile: { ...current.profile, clanMarks: current.profile.clanMarks + reward } } : {}),
    })) return false;
    if (result.state.status === 'departed') { setHubLocation('deck'); setScreen('deck'); }
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress, screen, settingsOpen]);

  // A scene may checkpoint its last visible frame while losing focus or opening
  // settings. The owning campaign and room must still match; no new action is
  // performed here, and a failed durable write never advances the saved visit.
  const checkpointWolfCastle = useCallback((checkpoint: WolfCastleCheckpoint): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'wolf-castle' ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || !current.wolfCastle) return false;
    const result = applyWolfCastleCheckpoint(current.wolfCastle, checkpoint,
      { ownerCreatedAt: current.createdAt, personalShipId: loadShipProgression(current).selectedShipId });
    return result.accepted && (!result.changed || persistSocialProgress({ wolfCastle: result.state }));
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, persistSocialProgress, screen]);

  const commitClanShipAction = useCallback((action: ClanShipDockingAction): boolean => {
    const current = saveRef.current;
    if (rescueRecoveryOwnsSceneR1EH(currentSpaceRescueRecoveryR1EH(current)?.readout.phase)) {
      setToast('Le chasseur a quitté le hangar par le cotre. Termine sa traversée avant de changer de salle.'); return false;
    }
    if (activeSpaceRescuePresenceR1EF(current)?.interventionActive) {
      setToast('L’intervention à bord doit être terminée avant une manœuvre au Clan Ship.'); return false;
    }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "clan-ship" || !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt) return false;
    const routeRefusal = spaceRescueClanVisitRefusalR1E(current, action);
    if (routeRefusal) { setToast(routeRefusal); return false; }
    if (action.type === 'move-room' && action.roomId === 'soins' && current.clanShipDocking?.roomId === 'hangar' &&
        current.clanShipReturnEscort?.phase === 'escorting' && current.clanShipReturnEscort.actors[0].roomId === 'hangar') {
      setToast('Accompagne toute l’équipe jusqu’au passage avant de changer de salle.'); return false;
    }
    const personalShipId = loadShipProgression(current).selectedShipId;
    const state = normalizeClanShipDocking(current.clanShipDocking, current.createdAt, personalShipId);
    if (!state) return false;
    const rescueDepartureRoom = !!spaceRescuePlayerPresenceR1EE(current).clanArrival &&
      action.type === 'move-room' && clanShipInteriorRoomRoute(state.roomId, 'hangar')[1] === action.roomId;
    if (!tribunalAccessV147(current.tribunalV147).clanShip &&
        action.type !== tribunalClanShipDepartureV147(state.status) && !rescueDepartureRoom) {
      setToast("Le navire de clan est fermé pendant l’exil. Rejoins le pont personnel."); return false;
    }
    const result = actClanShipDocking(state, action, { ownerCreatedAt: current.createdAt, personalShipId });
    if (!result.accepted) { setToast(result.message); return false; }
    if (result.changed && !persistSocialProgress({ clanShipDocking: result.state })) {
      setToast("Manœuvre non confirmée : l’escale reste à la dernière étape sauvegardée. Réessaie."); return false;
    }
    setSelectedShipId(personalShipId);
    if (action.type === "undock" || action.type === "cancel-approach" ||
        (action.type === "return-to-personal" && !current.spaceRoutesV159?.trip && tribunalAccessV147(current.tribunalV147).clanShip)) {
      setHubLocation("deck"); setScreen("deck");
    }
    setToast(result.message);
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress, resumableHunt, screen, settingsOpen]);

  const legacyDeckSiteR2 = screen === "deck" && legacyOriginEndingR2(save) &&
    shipReceiptV161(save).receipt?.shipId === selectedShipId ? legacyShipSiteR2(save) : null;
  const legacyClanTrophySiteR2 = screen === "trophies" && hubLocation === "clan-ship" &&
    stationReturnScreen === "clan-ship" ? legacyClanShipSiteR2(save) : null;
  const legacyClanReadoutR2 = legacyClanShipReadoutR2(save.legacyFinaleR2);
  const legacyHaltReadout = legacyVisitR2?.site.kind === "halt" ? legacyHaltReadoutR2(save) : null;
  const legacyPersonalReadout = legacyVisitR2?.site.kind === "ship" ? legacyPersonalShipReadoutR2(save, legacyVisitR2.site) : null;
  const noviceDeparture = legacyDepartureStatusR2(save);
  const legacySuspendedR2 = settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue ||
    campaignSaveBusy || !!resumableHunt || !gameFocusedV89;
  const openLegacyFinaleR2 = useCallback((scene: LegacySceneR2, site: LegacySiteR2, siteLabel: string) => {
    if (legacySuspendedR2 || (screen !== "deck" && screen !== "homeworld-region-v68" && screen !== "trophies")) return;
    if (site.kind === "clan-ship"
      ? screen !== "trophies" || !legacyClanTrophySiteR2 || Boolean(trophyWorkshop) || pendingTrophyCommitRef.current
      : screen === "trophies" || (site.kind === "halt" && screen !== "homeworld-region-v68")) return;
    const current = saveRef.current;
    if (legacySceneRefusalR2(current, site, scene)) return;
    setLegacyVisitR2({ scene, site, siteLabel, from: screen });
    setLegacyNoticeR2("");
    go("legacy-finale-r2");
  }, [go, legacyClanTrophySiteR2, legacySuspendedR2, screen, trophyWorkshop]);

  const closeLegacyFinaleR2 = useCallback(() => {
    if (legacyVisitR2) go(legacyVisitR2.from);
    setLegacyVisitR2(null);
  }, [go, legacyVisitR2]);

  const onLegacyCommandR2 = useCallback((command: LegacyCommandR2) => {
    if (legacySuspendedR2 || screen !== "legacy-finale-r2" || !legacyVisitR2 || command.scene !== legacyVisitR2.scene) return;
    const outcome = advanceLegacyFinaleR2(saveRef.current, legacyVisitR2.site, command);
    if (outcome.next && !persistSocialProgress({ legacyFinaleR2: outcome.next })) {
      setLegacyNoticeR2("L’écriture est en attente. Le dernier geste n’a pas été consigné.");
      return;
    }
    setLegacyNoticeR2(outcome.message);
  }, [legacySuspendedR2, legacyVisitR2, persistSocialProgress, screen]);

  const commitClanShipOperations = useCallback((action: ClanShipOperationsAction): boolean => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return false;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "clan-ship" ||
        current.clanShipDocking?.status !== "aboard" || !gameFocusedV89 || settingsOpen ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || resumableHunt) return false;
    const inspection = inspectClanShipOperations(current.clanShipOperations, current.createdAt);
    if (inspection.status === "invalid-save" || inspection.status === "future-version") return false;
    const state = inspection.state ?? createClanShipOperations(current.createdAt);
    const result = actClanShipOperations(state, action, {
      ownerCreatedAt: current.createdAt, docking: current.clanShipDocking, campaign: current,
      availableCrewIds: availableClanResidenceCrew(current),
      crewPostRooms: action.type === 'collective-check' || action.type === 'ancient-hearing' ? clanResidenceCrewPostRooms(current) : undefined,
    });
    if (!result.accepted) { setToast(result.message); return false; }
    const reward = result.clanMarksReward;
    if (!Number.isSafeInteger(reward) || reward < 0 || (reward > 0 && (!result.changed ||
        !Number.isSafeInteger(current.profile.clanMarks) || current.profile.clanMarks < 0 ||
        current.profile.clanMarks > Number.MAX_SAFE_INTEGER - reward))) {
      setToast("Le solde ne permet pas d’enregistrer cette récompense. Le dossier reste disponible."); return false;
    }
    const recruitment = action.type === 'recruit' && result.changed
      ? registerCompanionResidenceRecruitment(current, { ...current, clanShipOperations: result.state }, action.npcId) : null;
    if (recruitment && !recruitment.accepted) { setToast(recruitment.message); return false; }
    if (result.ancientChronicle && !current.prologue) return false;
    if (result.changed && !persistSocialProgress({ clanShipOperations: result.state,
      ...(result.ancientChronicle && current.prologue ? { prologue: { ...current.prologue, chronicle: result.ancientChronicle } } : {}),
      ...(reward > 0 ? { profile: { ...current.profile, clanMarks: current.profile.clanMarks + reward } } : {}),
      ...(recruitment?.changed ? { companionResidence: recruitment.state } : {}),
    })) {
      setToast("L’opération attend la confirmation de sauvegarde. Aucune progression supplémentaire n’a été accordée.");
      return false;
    }
    setToast(recruitment?.changed ? recruitment.message : result.message);
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, persistSocialProgress, resumableHunt, screen, settingsOpen]);

  const onClanHullProject = useCallback((command: ClanHullProjectCommandV171, contact: ClanShipNpcId | null): ClanHullProjectResponseV171 => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "clan-ship" ||
        !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        resumableHunt || activeHuntSessionRef.current || trophyWorkshop !== null) {
      return { ok: false, message: "Rouvre le dossier lorsque le bord sera disponible." };
    }
    const result = commitClanHullProject(current, command, contact);
    if (!result.ok) return result;
    return persistSocialProgress({ clanHullProjectV171: result.state })
      ? { ok: true, message: result.message }
      : { ok: false, message: "La sauvegarde attend sa confirmation. Relis le dossier avant de reprendre." };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89,
    persistSocialProgress, resumableHunt, screen, settingsOpen, trophyWorkshop]);

  const openHomeworldExpedition = useCallback((regionId: "ash-marches" | "glass-desert" = "ash-marches") => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return;
    if (!tribunalAccessV147(current.tribunalV147).city) { setToast("La cité est fermée pendant l’exil."); return; }
    const access = canEnterHomeworldPassageV67(current, regionId);
    if (!access.allowed) { setToast(access.reason); return; }
    if (current.homeworldRegionV68) { setToast("Reviens par le sentier du village avant de lancer une enquête."); return; }
    const existing = current.homeworldPassageV67;
    if (existing && existing.status !== "at-city" && existing.regionId !== regionId) {
      setToast("Reviens au départ du passage en cours avant de choisir une autre route."); return;
    }
    const passage = existing && existing.status !== "at-city" ? existing
      : createHomeworldPassageV67(regionId, "outbound", globalThis.crypto.randomUUID());
    if (!persistSocialProgress({ homeworldPassageV67: passage })) { setToast("Départ non enregistré. Réessaie depuis la cité."); return; }
    expeditionOwnerRef.current = current.createdAt; setHubLocation("homeworld");
    setScreen(passage.status === "at-biome" ? regionId === "ash-marches" ? "homeworld-expedition" : "glass-desert-expedition" : "homeworld-passage-v67");
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  // Homeworld regional hunts (V1). The hub stays mounted and suspended while
  // the full-viewport hunt runs; only the outcome is written, to the optional
  // ledger `homeworld.regionHuntsV1` (homeworldRegionHuntLedgerV1.ts), through
  // the same social write as the V67 passages. Leaving from the briefing or
  // closing the tab mid-hunt records nothing.
  // `campaignStepId`: the five-act campaign step this trail serves (homeworldCampaignActsV1), fixed at departure.
  const [regionHuntV1, setRegionHuntV1] = useState<{ owner: string; regionId: string; seed: number; campaignStepId: string | null;
    reusedTerrainR5A: boolean; rider: HomeworldHuntRiderV1 | null } | null>(null);
  const regionHuntSessionRefV1 = useRef<typeof regionHuntV1>(null);
  const regionHuntReturnRefV1 = useRef<{
    result: HomeworldRegionHuntResultV1; playedAt: string; baseHomeworld: HomeworldProgress;
    homeworld: HomeworldProgress; campaignMessage: string | null; writeAttempt: SaveWriteResult | null;
  } | null>(null);
  const regionHuntActiveV1 = regionHuntV1 !== null && regionHuntV1.owner === save.createdAt;
  const startBadlandsNativeV1 = useCallback((origin: "homeworld" | "armory"): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== origin ||
        settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || regionHuntV1 ||
        badlandsNativePlayingV1 || !!pendingSocialWriteRef.current) return false;
    if (resumableHunt || activeHuntSessionRef.current) { setToast("Reprends ou abandonne la chasse suspendue avant la sortie côtière."); return false; }
    if (origin === "armory" && hubLocation !== "homeworld") { setToast("Rejoins le monde natal puis le seuil du Désert de Verre pour cette sortie côtière."); return false; }
    if (!tribunalAccessV147(current.tribunalV147).city) { setToast("La cité est fermée pendant l’exil."); return false; }
    const refused = badlandsBaseDepartureRefusalV1(current);
    if (refused) { setToast(refused); return false; }
    if (origin === "homeworld" && !atBadlandsDesertThresholdV1(current)) { setToast("Rejoins le seuil du Désert de Verre et enregistre ta position avant le départ côtier."); return false; }
    setBadlandsNativeReturnV1(origin); setBadlandsNativePlayingV1(false); go("badlands-native"); return true;
  }, [entry.ownerCreatedAt, screen, settingsOpen, archiveTransferBusy, archiveRecoveryIssue, campaignSaveBusy,
    regionHuntV1, badlandsNativePlayingV1, resumableHunt, hubLocation, go]);
  const startAmengiCampaignV1 = useCallback((origin: "homeworld" | "armory" | "badlands-native" | "mausoleum"): boolean => {
    const current = saveRef.current;
    if (reserveCapturePendingUpdateRefV1.current !== null || activeLifeActivityV2(current) ||
        current.reserveCaptureExpeditionV2 && current.reserveCaptureExpeditionV2.status !== "settled") {
      setToast("Confirme l’activité ou la capture engagée avant de suivre le récit Amengi."); return false;
    }
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== origin ||
        settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || regionHuntV1 ||
        badlandsNativePlayingV1 || pendingSocialWriteRef.current) return false;
    if (resumableHunt || activeHuntSessionRef.current || current.reserveHuntV1?.active) {
      setToast("Termine ou abandonne la chasse engagée avant de suivre ce récit."); return false;
    }
    const physicalRefusal = rescuePhysicalActivityRefusalR1EE(current);
    if (physicalRefusal) { setToast(physicalRefusal); return false; }
    if (origin === "mausoleum") {
      if (!amengiMemoryUnlockedV1(current.amengiCampaignV1, current.createdAt)) {
        setToast("Le reliquaire attend sous les statues. Rapporte-le depuis la Rive des Idoles."); return false;
      }
    } else {
      if (hubLocation !== "homeworld" || !tribunalAccessV147(current.tribunalV147).city) {
        setToast("Rejoins le monde natal pour suivre les camps de la Rive des Idoles."); return false;
      }
      const refused = badlandsBaseDepartureRefusalV1(current);
      if (refused) { setToast(refused); return false; }
      if (origin === "homeworld" && !atBadlandsDesertThresholdV1(current)) {
        setToast("Rejoins le seuil du Désert de Verre et conserve ta position avant le départ."); return false;
      }
    }
    setAmengiCampaignOriginV1(origin); setBadlandsNativePlayingV1(false); go("amengi-campaign"); return true;
  }, [entry.ownerCreatedAt, screen, settingsOpen, archiveTransferBusy, archiveRecoveryIssue, campaignSaveBusy,
    regionHuntV1, badlandsNativePlayingV1, resumableHunt, hubLocation, go]);
  const startRegionHuntV1 = useCallback((regionId: string): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "homeworld" || regionHuntV1 ||
        settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy ||
        !HOMEWORLD_REGION_HUNT_IDS_V1.includes(regionId)) return false;
    if (!tribunalAccessV147(current.tribunalV147).city) { setToast("La cité est fermée pendant l’exil."); return false; }
    const lockedReasonV1 = homeworldRegionHuntLockedReasonV1(regionId, current.homeworld.expeditions);
    if (lockedReasonV1) { setToast(lockedReasonV1); return false; }
    if (resumableHunt || activeHuntSessionRef.current) { setToast("Reprends ou abandonne la chasse suspendue avant de prendre un sentier de chasse."); return false; }
    if (current.homeworldPassageV67 && current.homeworldPassageV67.status !== "at-city") { setToast("Reviens au départ du passage en cours avant de prendre un sentier de chasse."); return false; }
    if (current.homeworldRegionV68 && current.homeworldRegionV68.status !== "at-city") { setToast("Reviens par le sentier du village avant de prendre un sentier de chasse."); return false; }
    // R5A: an unfinished hunt returns to the same physical region layout.
    // After a trophy has been taken, a new seeded trail is a distinct sortie.
    const attempts = homeworldRegionHuntAttemptsV1(current.homeworld.regionHuntsV1, regionId, HOMEWORLD_REGION_IDS_V1);
    const freshSeed = homeworldRegionHuntSeedV1(`${current.createdAt}:${regionId}:${attempts}`);
    const route = chooseHomeworldRegionTrailR5A(current.homeworld.regionHuntsV1, regionId, HOMEWORLD_REGION_IDS_V1, freshSeed);
    if (!route) { setToast("Le registre régional ne peut pas déterminer un sentier valide."); return false; }
    const nextHunt = { owner: current.createdAt, regionId, seed: route.seed,
      reusedTerrainR5A: route.reusedTerrain,
      campaignStepId: homeworldCampaignHuntStepForRegionV1(current.homeworld, regionId),
      // Mount trail: best-suited recruited mount (BOND ≥ 50) when the riding licence is held; never a default animal.
      // Licence: « Licence des enclos », granted by Act I of the Homeworld campaign.
      rider: homeworldHuntRiderForRegionV1(current.mountsV153, homeworldCampaignHasRidingLicenceV1(current.homeworld), regionId) };
    regionHuntSessionRefV1.current = nextHunt;
    regionHuntReturnRefV1.current = null;
    setRegionHuntV1(nextHunt);
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, regionHuntV1, resumableHunt, screen, settingsOpen, setRegionHuntV1]);
  const completeRegionHuntV1 = useCallback((result: HomeworldRegionHuntResultV1): boolean => {
    const hunt = regionHuntV1;
    const current = saveRef.current;
    if (!hunt || regionHuntSessionRefV1.current !== hunt || !sessionAliveRef.current ||
        current.createdAt !== hunt.owner || result.regionId !== hunt.regionId) return false;
    const name = HOMEWORLD_REGIONS.find(region => region.id === result.regionId)?.name ?? result.regionId;
    let pending = regionHuntReturnRefV1.current;
    if (pending && JSON.stringify(pending.result) !== JSON.stringify(result)) return false;
    const socialBefore = pendingSocialWriteRef.current;
    const awaitingOwnWrite = !!pending?.writeAttempt && socialBefore?.attempt === pending.writeAttempt;
    // Another social callback may already have confirmed this exact return.
    // Its receipt is atomic with any campaign step, so never count it again.
    const alreadyConfirmed = !!pending &&
      JSON.stringify(current.homeworld.regionHuntsV1?.[result.regionId] ?? null) ===
      JSON.stringify(pending.homeworld.regionHuntsV1?.[result.regionId] ?? null);
    if (!pending || (!awaitingOwnWrite && !alreadyConfirmed &&
        JSON.stringify(pending.baseHomeworld) !== JSON.stringify(current.homeworld))) {
      const playedAt = pending?.playedAt ?? new Date().toISOString();
      const ledger = recordHomeworldRegionHuntV1(current.homeworld.regionHuntsV1, result,
        { seed: hunt.seed, at: playedAt }, HOMEWORLD_REGION_IDS_V1);
      if (!ledger) return false;
      // Freeze the entire return write, including its timestamp. The social
      // writer can then recognize an earlier write whose acknowledgement was
      // lost, instead of incrementing this same hunt a second time on retry.
      const campaign = hunt.campaignStepId
        ? recordHomeworldCampaignHuntV1(current.homeworld, hunt.campaignStepId, result, { seed: hunt.seed, at: playedAt }) : null;
      pending = { result: { ...result }, playedAt, baseHomeworld: current.homeworld,
        homeworld: { ...current.homeworld, regionHuntsV1: ledger,
        ...(campaign?.ok && campaign.ledger ? { campaignActsV1: campaign.ledger } : {}) },
        campaignMessage: campaign?.message ?? null, writeAttempt: null };
      regionHuntReturnRefV1.current = pending;
    }
    if (!alreadyConfirmed && !persistSocialProgress({ homeworld: pending.homeworld })) {
      const socialAfter = pendingSocialWriteRef.current;
      if (socialAfter && socialAfter !== socialBefore) regionHuntReturnRefV1.current = { ...pending, writeAttempt: socialAfter.attempt };
      // Keep uncertain bytes frozen until the writer reconciles them. Once
      // resolved, the next retry rebases on any other confirmed social change
      // without changing this report's result or original timestamp.
      setToast(`${name} : rapport conservé à l’écran. Réessaie l’enregistrement avant de quitter.`);
      return false;
    }
    regionHuntSessionRefV1.current = null;
    regionHuntReturnRefV1.current = null;
    setRegionHuntV1(null);
    if (pending.campaignMessage) { setToast(pending.campaignMessage); return true; }
    const entryV1 = pending.homeworld.regionHuntsV1?.[result.regionId];
    const kept = result.outcome !== "trophy-taken" && entryV1?.trophyId ? " Le trophée déjà pris reste acquis." : "";
    const marks = result.dishonour > 0 ? ` Marques de déshonneur : ${result.dishonour}.` : "";
    setToast(result.outcome === "trophy-taken" ? `${name} : trophée pris et consigné au registre des chasses.${marks}`
      : result.outcome === "withdrawn" ? `${name} : retrait du sentier consigné (tentative ${entryV1?.attempts ?? 1}).${kept}${marks}`
        : `${name} : chute sur le sentier consignée (tentative ${entryV1?.attempts ?? 1}).${kept}${marks}`);
    return true;
  }, [persistSocialProgress, regionHuntV1, setRegionHuntV1]);
  const [regionalLoopNoticeM014, setRegionalLoopNoticeM014] = useState("");
  const showRegionalLoopM014 = useMemo(() => regionalLoopAdmissionM014(save), [save]);
  const regionalLoopSuspendedM014 = settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue ||
    campaignSaveBusy || !!resumableHunt || !gameFocusedV89;
  const openRegionalLoopM014 = useCallback((): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "homeworld" ||
        regionalLoopSuspendedM014 || current.homeworldPassageV67 || current.homeworldRegionV68 ||
        !tribunalAccessV147(current.tribunalV147).city) return false;
    const loop = startRegionalLoopM014(current);
    if (!loop || loop.phase === "complete") return false;
    if (loop.phase === "return-to-instructor") {
      const result = advanceRegionalLoopM014(loop, { type: "return-bag" });
      if (!result.state || !persistHomeworldProgress({ ...current.homeworld, regionalLoopM014: result.state })) return false;
      setToast(result.message);
      return true;
    }
    if (!current.homeworld.regionalLoopM014 &&
        !persistHomeworldProgress({ ...current.homeworld, regionalLoopM014: loop })) return false;
    setRegionalLoopNoticeM014("");
    setHubLocation("homeworld");
    setScreen("homeworld-regional-loop-m014");
    return true;
  }, [entry.ownerCreatedAt, persistHomeworldProgress, regionalLoopSuspendedM014, screen]);
  const commandRegionalLoopM014 = useCallback((command: RegionalLoopCommandM014) => {
    const current = saveRef.current;
    const loop = current.homeworld.regionalLoopM014;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt ||
        screen !== "homeworld-regional-loop-m014" || regionalLoopSuspendedM014 || !loop ||
        !regionalLoopAdmissionM014(current) || command.type === "return-bag") return;
    const result = advanceRegionalLoopM014(loop, command);
    if (result.state && !persistHomeworldProgress({ ...current.homeworld, regionalLoopM014: result.state })) {
      setRegionalLoopNoticeM014("Action non sauvegardée. Réessaie depuis le dernier repère confirmé.");
      return;
    }
    setRegionalLoopNoticeM014(result.message);
  }, [entry.ownerCreatedAt, persistHomeworldProgress, regionalLoopSuspendedM014, screen]);
  const reachCityRegionalLoopM014 = useCallback(() => {
    const current = saveRef.current;
    const loop = current.homeworld.regionalLoopM014;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt ||
        screen !== "homeworld-regional-loop-m014" || regionalLoopSuspendedM014 || !loop || loop.passage?.position) return;
    setHubLocation("homeworld");
    setScreen("homeworld");
  }, [entry.ownerCreatedAt, regionalLoopSuspendedM014, screen]);

  const canCommitOpenTravelV229 = useCallback((owner: string): boolean => {
    const current = saveRef.current;
    return sessionAliveRef.current && current.createdAt === entry.ownerCreatedAt && owner === current.createdAt &&
      screen === "mobility" && stationReturnScreen === "homeworld" && atMobilityForge(current) &&
      !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !resumableHunt &&
      !activeHuntSessionRef.current && gameFocusedV89 && !settingsOpen;
  }, [entry.ownerCreatedAt, screen, stationReturnScreen, archiveTransferBusy, archiveRecoveryIssue,
    campaignSaveBusy, resumableHunt, gameFocusedV89, settingsOpen]);

  const commitHomeworldRegionV68 = useCallback((regionId: HomeworldRegionIdV68, arrival?: HomeworldSkiffArrivalW3S09,
    terminal?: { exit: OpenWorldExitV225; travel: OpenTravelDepartureV229 },
    traversalUpdate?: TraversalSettlementUpdateV236): OpenTravelCommitResultV229 => {
    const current = saveRef.current;
    const refused = (message: string): OpenTravelCommitResultV229 => ({ status: "gate-refused", message });
    if ((terminal || traversalUpdate) && !canCommitOpenTravelV229(terminal?.travel.ownerCreatedAt ?? current.createdAt))
      return { status: "write-refused", message: "Service suspendu ou départ de traversée non confirmé." };
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || current.homeworldPassageV67)
      return refused("Reviens au terme du passage en cours avant de rejoindre cette région.");
    if (!tribunalAccessV147(current.tribunalV147).city) return refused("La cité est fermée pendant l’exil.");
    const access = canEnterHomeworldRegionV68(current, regionId);
    if (!access.allowed) return refused(access.reason);
    const previous = current.homeworldRegionV68;
    if (previous && previous.status !== "at-city" && previous.regionId !== regionId)
      return refused("Reviens au seuil de la cité avant de changer de région.");
    const resumed = previous && previous.status !== "at-city" ? previous : null;
    // A terminal retry keeps both the travel receipt and its destination stable.
    const runId = resumed?.runId ?? terminal?.travel.runId ?? globalThis.crypto.randomUUID();
    const skiffReceipt = regionId === "thermal-caves" && !resumed ? skiffArrivalReceiptW3S09(arrival, runId) : null;
    if (regionId === "thermal-caves" && !resumed && !skiffReceipt)
      return refused("Termine la traversée avec le passeur pour ouvrir cette rive.");
    const state = resumed ?? createHomeworldRegionV68(regionId, runId, false, skiffReceipt ?? undefined, current.parkedSpeeder);
    const binding = bindContractsVillageRunV68(current.homeworld.contractsV68, regionId, state.runId);
    // V160 : la même sortie est liée aux épreuves de mini-arc suivies, dans la même écriture.
    const arcsBinding = bindMinorArcsRunV160(current.minorArcsV160, current.createdAt, regionId, state.runId);
    if (!binding.ok || !arcsBinding.ok) return refused("Le registre régional ne permet pas ce départ.");
    // Admission comes first: a refused gate never consumes the continuing journey.
    const settled = terminal ? prepareOpenTravelSettlementV229(current, terminal.exit, terminal.travel) : null;
    if (settled?.status === "refused") return { status: "write-refused", message: settled.message };
    if (settled?.status === "already-settled") {
      if (resumed) { setHubLocation("homeworld"); setScreen("homeworld-region-v68"); }
      return { status: "already-settled" };
    }
    if (!persistSocialProgress({ ...traversalUpdate, ...(settled?.status === "ready" ? settled.update : {}),
      homeworldRegionV68: state, ...(state.speeder && { parkedSpeeder: null }), homeworld: { ...current.homeworld, contractsV68: binding.state },
      ...(arcsBinding.changed && arcsBinding.state ? { minorArcsV160: arcsBinding.state } : {}) }))
      return { status: "write-refused", message: "Entrée et traversée non confirmées. Réessaie leur sauvegarde." };
    if (settled?.status === "ready" && settled.lines.length) setToast(settled.lines.join(" "));
    if (arrival) acknowledgeSkiffReceiptW3S09(arrival);
    setHubLocation("homeworld"); setScreen("homeworld-region-v68"); return { status: "accepted" };
  }, [entry.ownerCreatedAt, persistSocialProgress, canCommitOpenTravelV229]);
  const openHomeworldRegionV68 = useCallback((regionId: HomeworldRegionIdV68, arrival?: HomeworldSkiffArrivalW3S09, traversalUpdate?: TraversalSettlementUpdateV236): boolean => {
    const result = commitHomeworldRegionV68(regionId, arrival, undefined, traversalUpdate);
    if (result.status === "gate-refused" || result.status === "write-refused") { setToast(result.message); return false; }
    return true;
  }, [commitHomeworldRegionV68]);
  // The same durable receipt covers rewards, companion changes and transport wear.
  const onWildsReportV229 = useCallback((exit: OpenWorldExitV225, travel: OpenTravelDepartureV229): OpenTravelCommitResultV229 => {
    if (!canCommitOpenTravelV229(travel.ownerCreatedAt))
      return { status: "write-refused", message: "Service suspendu ou départ de traversée non confirmé." };
    const current = saveRef.current;
    const settled = prepareOpenTravelSettlementV229(current, exit, travel);
    if (settled.status === "already-settled") return { status: "already-settled" };
    if (settled.status === "refused") return { status: "write-refused", message: settled.message };
    if (Object.keys(settled.update).length && !persistSocialProgress(settled.update))
      return { status: "write-refused", message: "Traversée non confirmée. Réessaie la sauvegarde du relevé." };
    if (settled.lines.length) setToast(settled.lines.join(" "));
    return { status: "accepted" };
  }, [canCommitOpenTravelV229, persistSocialProgress]);
  // V236: same replay, one durable transaction for rewards and transport wear, with stable run identity.
  const onTraversalReturnV236 = useCallback((exit: OpenWorldExitV225, checkpoint: TraversalCheckpointV236, regionId?: HomeworldRegionIdV68): TraversalReceiptV236 => {
    const current = saveRef.current;
    if (!canCommitOpenTravelV229(checkpoint.baseline.ownerCreatedAt) || !sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || checkpoint.baseline.ownerCreatedAt !== current.createdAt ||
        exit.runId !== checkpoint.runId || JSON.stringify(exit.setup) !== JSON.stringify(checkpoint.baseline.setup) ||
        JSON.stringify(exit.segments) !== JSON.stringify(checkpoint.segments) || !ownsTraversalCheckpointV236(checkpoint)) {
      return { accepted: false, lines: ['Le relevé a changé ou appartient à une autre session. Il reste conservé.'] };
    }
    const plan = planTraversalReturnV236(current, checkpoint);
    if (!plan.accepted) return plan;
    // Gate checks and the return share the existing entry transaction. A refused gate settles nothing.
    const accepted = regionId ? openHomeworldRegionV68(regionId, undefined, plan.update ?? undefined)
      : !plan.update || persistSocialProgress(plan.update);
    return accepted ? { accepted: true, lines: plan.lines } : { accepted: false, lines: ['Retour non confirmé. Le relevé est conservé ; réessaie sans quitter la traversée.'] };
  }, [entry.ownerCreatedAt, openHomeworldRegionV68, persistSocialProgress, canCommitOpenTravelV229]);
  // V225 : traversée du monde natal depuis les Forges ; les portes ouvrent la vraie région.
  const activeHoundForTravel = activeHoundV147(save.houndsV147);
  const mobilityOpenWorldV225 = useMemo(() => ({
    companions: [
      ...(activeHoundForTravel ? [{ kind: "hound" as const, id: activeHoundForTravel.id, name: activeHoundForTravel.name, bond: activeHoundForTravel.bond,
        aptitude: houndAptitudeV147(activeHoundForTravel.catalogueId) }] : []),
      ...(save.clanShipOperations?.recruitedNpcIds ?? []).slice(0, 2).map(id => ({ kind: "recruit" as const, id, name: CLAN_SHIP_CREW_NAMES[id], bond: 100 })),
    ],
    expeditions: save.homeworld.expeditions as Readonly<Record<string, unknown>>,
    onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225, travel: OpenTravelDepartureV229) =>
      commitHomeworldRegionV68(regionId, undefined, { exit, travel }),
    onWildsReport: onWildsReportV229,
    onTraversalReturnV236,
    net: save.inventory.unlockedGearIds.includes("netgun" as never),
    wilds: save.homeworldWildsV229,
  }), [activeHoundForTravel, save.clanShipOperations?.recruitedNpcIds, save.homeworld.expeditions, commitHomeworldRegionV68, onWildsReportV229, onTraversalReturnV236, save.inventory.unlockedGearIds, save.homeworldWildsV229]);
  /** V150: guests set out / go home and absence is counted with each region checkpoint (same write). */
  const settleResidenceLifeForRegionV150 = useCallback((current: SaveGame, state: HomeworldRegionStateV68): { residenceLifeV150?: SaveGame["residenceLifeV150"] } => {
    if (isFutureResidenceLifeV150(current.residenceLifeV150) || isFutureResidenceV149(current.residenceV149)) return {};
    const residence = normalizeResidenceV149(current.residenceV149);
    const before = normalizeResidenceLifeV150(current.residenceLifeV150);
    if (!residence?.activeResidenceId && !before) return {};
    const settled = settleResidenceLifeV150(before ?? emptyResidenceLifeV150(), residence ?? emptyResidenceV149(),
      { regionId: state.regionId, runId: state.runId, tick: state.tick, zone: state.zone, buildingId: state.buildingId });
    if (JSON.stringify(settled.state) === JSON.stringify(before)) return {};
    if (settled.events.length) setToast(settled.events.join(" "));
    return { residenceLifeV150: settled.state };
  }, []);
  const checkpointHomeworldRegionV68 = useCallback((state: HomeworldRegionStateV68): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !current.homeworldRegionV68 ||
      !canEnterHomeworldRegionV68(current, state.regionId).allowed || !canAdvanceHomeworldRegionV68(current.homeworldRegionV68, state)) return false;
    return persistSocialProgress({ homeworldRegionV68: state, ...settleResidenceLifeForRegionV150(current, state) });
  }, [entry.ownerCreatedAt, persistSocialProgress, settleResidenceLifeForRegionV150]);
  const openLegacyHaltEpilogueR2 = useCallback((region: HomeworldRegionStateV68): boolean => {
    const current = saveRef.current;
    if (screen !== "homeworld-region-v68" || legacySuspendedR2) return false;
    const site = legacyHaltSiteR2(current, region);
    if (!site || !legacyOriginEndingR2(current) ||
        (current.legacyFinaleR2?.epilogue && current.legacyFinaleR2.epilogue.site.kind !== "halt") ||
        !checkpointHomeworldRegionV68(region)) return false;
    openLegacyFinaleR2("epilogue", site, BIBLE_CULTURAL_BINDING_V86.villageName);
    return true;
  }, [checkpointHomeworldRegionV68, legacySuspendedR2, openLegacyFinaleR2, screen]);

  const setupTrainingYardO6 = useCallback((order: TrainingYardOrderO6 | ContinuationOrderO6 | SoloReturnOrderO6 | DepartureOrderO6, region: HomeworldRegionStateV68): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "homeworld-region-v68" ||
        settingsOpen || archiveRecoveryIssue || archiveTransferBusy || campaignSaveBusy || !gameFocusedV89 ||
        !current.homeworldRegionV68 || !canAdvanceHomeworldRegionV68(current.homeworldRegionV68, region) ||
        !canEnterHomeworldRegionV68(current, region.regionId).allowed || isFutureOriginV151(current.originV151)) return false;
    if (isDepartureOrderO6(order)) {
      const next = advanceLegacyDepartureR2(current, region, order);
      return !!next && persistSocialProgress({ legacyFinaleR2: next, homeworldRegionV68: region,
        ...settleResidenceLifeForRegionV150(current, region) });
    }
    const origin = originOfSaveV151(current.originV151);
    const context = { rankId: current.profile.rankId,
      regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed };
    const next = isSoloReturnOrderO6(order) ? applySoloReturnO6(current, region, order)
      : isContinuationOrderO6(order) ? applyContinuationO6(current, origin, region, context, order)?.origin
      : applyTrainingYardO6(origin, current.residenceV149, region, context, order);
    return !!next && persistSocialProgress({ originV151: next, homeworldRegionV68: region,
      ...settleResidenceLifeForRegionV150(current, region) });
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt,
    gameFocusedV89, persistSocialProgress, screen, settingsOpen, settleResidenceLifeForRegionV150]);
  const fieldHomeworldRegionV68 = useCallback((event: RegionFieldEventV68, state: HomeworldRegionStateV68): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !current.homeworldRegionV68 ||
      JSON.stringify(state.pendingFieldEvent) !== JSON.stringify(event) || !canEnterHomeworldRegionV68(current, event.regionId).allowed) return false;
    // Use the same authoritative visit and tick as the rendered guide. The
    // pending proof supplies no NPC coordinates and is erased on acceptance.
    const visitingGuide = event.action === "report"
      ? guestsInSceneV150(normalizeResidenceLifeV150(current.residenceLifeV150) ?? emptyResidenceLifeV150(), state)
        .find(guest => guest.residentId === "guide")
      : undefined;
    const reportAt = state.zone !== "village" || visitingGuide?.inside ? null : visitingGuide;
    if (!canAdvanceHomeworldRegionV68(current.homeworldRegionV68, state, reportAt)) return false;
    const context = { regionId: state.regionId, runId: state.runId, reportAt };
    const result = recordContractsFieldEventV68(current.homeworld.contractsV68, event, context);
    if (!result.ok) return false;
    // V149: the same visible action raises local respect and advances threshold missions (one write).
    const residence = isFutureResidenceV149(current.residenceV149) ? { state: current.residenceV149, completed: [] as string[] }
      : recordResidenceFieldEventV149(normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149(),
        { regionId: event.regionId, runId: event.runId, action: event.action });
    const arcs = recordMinorArcsFieldEventV160(current.minorArcsV160, current.createdAt, event, context);
    const saved = persistSocialProgress({ homeworldRegionV68: acknowledgeHomeworldRegionEventV68(state), homeworld: {...current.homeworld, contractsV68:result.state},
      residenceV149: residence.state, ...settleResidenceLifeForRegionV150(current, state),
      ...(arcs.changed && arcs.state ? { minorArcsV160: arcs.state } : {}) });
    if (saved && residence.completed.length) setToast(`Mission de seuil vérifiée : ${residence.completed.map(id => houseV149(id)?.title ?? id).join(", ")}. Retourne à la demeure pour recevoir la clé.`);
    return saved;
  }, [entry.ownerCreatedAt, persistSocialProgress, settleResidenceLifeForRegionV150]);
  const residenceActionV149 = useCallback((houseId: string, action: ResidenceActionV149): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureResidenceV149(current.residenceV149)) return { ok: false, message: "Registre de résidence d’une version plus récente : rien n’est modifié." };
    const region = current.homeworldRegionV68;
    const atHouseId = region && region.zone === "interior" ? houseForBuildingV149(region.regionId, region.buildingId)?.id ?? null : null;
    const atThreshold = !!region && homeworldRegionInteractionV68(region)?.kind === "exit-interior";
    const context = { rankId: current.profile.rankId, atHouseId, atThreshold,
      regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed };
    const change = applyResidenceActionV149(normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149(), houseId, action, context);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ residenceV149: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const craftResidenceSconceActionV1 = useCallback((houseId: string, clanId: string): { ok: boolean; message: string } => {
    const current=saveRef.current;
    const region=current.homeworldRegionV68;
    if(!sessionAliveRef.current||current.createdAt!==entry.ownerCreatedAt||screen!=="homeworld-region-v68"||
       settingsOpen||archiveTransferBusy||!!archiveRecoveryIssue||campaignSaveBusy||!region||
       region.zone!=="interior")return {ok:false,message:"Fabrication suspendue : rejoins l'intérieur de ta maison."};
    const atHouseId=houseForBuildingV149(region.regionId,region.buildingId)?.id??null;
    const context={
      rankId:current.profile.rankId,atHouseId,
      regionAllowed:(regionId:string)=>canEnterHomeworldRegionV68(current,regionId).allowed,
    };
    const made=craftResidenceSconceV1(current,houseId,clanId,context);
    if(!made.ok)return {ok:false,message:made.message};
    if(!persistSocialProgress({
      inventory:made.save.inventory,residenceV149:made.save.residenceV149,
    }))return {ok:false,message:"Forge non confirmée : aucun matériau ni objet accordé."};
    return {ok:true,message:made.message};
  },[entry.ownerCreatedAt,screen,settingsOpen,archiveTransferBusy,archiveRecoveryIssue,campaignSaveBusy,persistSocialProgress]);
  const residenceLifeActionV150 = useCallback((action: { kind: "invite"; guestId: string } | { kind: "inspect" } | { kind: "read"; id: string }): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureResidenceLifeV150(current.residenceLifeV150) || isFutureResidenceV149(current.residenceV149)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const residence = normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149();
    const life = normalizeResidenceLifeV150(current.residenceLifeV150) ?? emptyResidenceLifeV150();
    const region = current.homeworldRegionV68;
    const atHouseId = region && region.zone === "interior" ? houseForBuildingV149(region.regionId, region.buildingId)?.id ?? null : null;
    const context = { rankId: current.profile.rankId, atHouseId, regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed };
    if (action.kind === "read") return persistSocialProgress({ residenceLifeV150: readReminderV150(life, action.id) }) ? { ok: true, message: "" } : { ok: false, message: "Sauvegarde refusée." };
    const change = action.kind === "invite" ? inviteGuestV150(life, residence, action.guestId, context) : inspectThresholdMarkV150(life, residence, context);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ residenceLifeV150: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const residenceSceneActionV154 = useCallback((action: SceneActionV154): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureResidenceScenesV154(current.residenceScenesV154) || isFutureResidenceV149(current.residenceV149) || isFutureResidenceLifeV150(current.residenceLifeV150) || isFuturePathObjectsV158(current.pathObjectsV158))
      return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const residence = normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149();
    const region = current.homeworldRegionV68;
    const atHouseId = region && region.zone === "interior" ? houseForBuildingV149(region.regionId, region.buildingId)?.id ?? null : null;
    const guests = atHouseId ? guestsAtHouseV154(normalizeResidenceLifeV150(current.residenceLifeV150), atHouseId, region ? { runId: region.runId, tick: region.tick } : null) : { present: [], pending: false };
    const context = { rankId: current.profile.rankId, atHouseId, regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed,
      runId: region?.runId ?? null, guestsPresent: guests.present, invitationPending: guests.pending };
    // V158: a confirmed option takes its materials from the real reserve, in the same write as the decision.
    const objects = normalizePathObjectsV158(current.pathObjectsV158) ?? emptyPathObjectsV158();
    const change = applySceneActionWithStockV158(normalizeResidenceScenesV154(current.residenceScenesV154) ?? emptyResidenceScenesV154(), objects, residence, action, context);
    if (!change.ok) return { ok: false, message: change.reason };
    const update = change.objects === objects ? { residenceScenesV154: change.scenes } : { residenceScenesV154: change.scenes, pathObjectsV158: change.objects };
    return persistSocialProgress(update) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  // V219 : prologue de voie O1–O5 ; l'issue est rejouée depuis le départ avant d'être écrite.
  const originPrologueRecordV219 = useCallback((run: PrologueRunV219, giveUp: boolean): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const change = recordPrologueV219(originOfSaveV151(current.originV151), run, current.prologue?.status === "completed", giveUp);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ originV151: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  // V217 : O6-M27, gestes et choix écrits une fois dans originV151.consumed.
  const originCompanionsActionV217 = useCallback((action: O6M27ActionV217): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const origin = originOfSaveV151(current.originV151);
    const elite = rankAtLeastV149(current.profile.rankId, "elite");
    const change = action.kind === "step" ? o6M27StepV217(origin, action.step, elite) : o6M27ChooseV217(origin, action.choice, elite);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ originV151: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const originActionV151 = useCallback((action: { kind: "step"; index: number } | { kind: "choose"; choice: 0 | 1 }): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151) || isFutureResidenceV149(current.residenceV149)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const region = current.homeworldRegionV68;
    const atHouseId = region && region.zone === "interior" ? houseForBuildingV149(region.regionId, region.buildingId)?.id ?? null : null;
    const context = { rankId: current.profile.rankId, atHouseId, regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed };
    const residence = normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149();
    // An older save is read with the documented default origin; it is written only now, once used.
    const origin = originOfSaveV151(current.originV151);
    const change = action.kind === "step" ? houseTransitionStepV151(origin, residence, action.index, context) : houseTransitionChooseV151(origin, residence, action.choice, context);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ originV151: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  // V157: STORY5-TR-Ox-02, played at the trophy workshop (trophy wall) with a trophy the save really holds.
  const originTrophyActionV157 = useCallback((action: OriginTrophyActionV157): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151) || isFuturePathObjectsV158(current.pathObjectsV158)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const objects = normalizePathObjectsV158(current.pathObjectsV158) ?? emptyPathObjectsV158();
    const context = { atWorkshop: screen === "trophies" && !trophyTutorialOpen && !trophyWorkshop && pendingTrophyCommit === null,
      ownedTrophyIds: current.trophies.map((trophy: { id: string }) => trophy.id), heldOriginalIds: heldPathOriginalIdsV158(objects) };
    // An older save is read with the documented default origin; it is written only now, once used.
    const origin = originOfSaveV151(current.originV151);
    if (action.kind === "step") {
      const step = trophyTransitionStepV157(origin, action.trophyId, action.index, context);
      if (!step.ok) return { ok: false, message: step.reason };
      return persistSocialProgress({ originV151: step.state }) ? { ok: true, message: step.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
    }
    // V158: the voie original really held lets the scene succeed; O4 « archives » moves it in the same write.
    const change = trophyChooseWithOriginalsV158(origin, objects, action.trophyId, action.choice, context);
    if (!change.ok) return { ok: false, message: change.reason };
    const update = change.objects === objects ? { originV151: change.origin } : { originV151: change.origin, pathObjectsV158: change.objects };
    return persistSocialProgress(update) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress, screen, trophyTutorialOpen, trophyWorkshop, pendingTrophyCommit]);
  // V170: voie ending (Ox-M29), chosen once at Elite; only the origin record is written, never a common rank.
  const originEndingActionV170 = useCallback((action: OriginEndingActionV170): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const context = { rankId: current.profile.rankId,
      atWorkshop: screen === "trophies" && !trophyTutorialOpen && !trophyWorkshop && pendingTrophyCommit === null };
    // An older save is read with the documented default origin; it is written only now, once used.
    const origin = originOfSaveV151(current.originV151);
    const change = action.kind === "examine" ? examineEndingV170(origin, action.endingId, context)
      : confirmEndingV170(origin, action.endingId, action.confirmation, context);
    if (!change.ok) return { ok: false, message: change.reason };
    if (!change.changed) return { ok: true, message: change.message };
    return persistSocialProgress({ originV151: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress, screen, trophyTutorialOpen, trophyWorkshop, pendingTrophyCommit]);
  // V158: voie mission that puts the -02 object in play (provenance), at the workshop or on a region route.
  const pathMissionActionV158 = useCallback((action: PathMissionActionV158, place: Omit<PathPlaceContextV158, "originId" | "rankId">): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFutureOriginV151(current.originV151) || isFuturePathObjectsV158(current.pathObjectsV158)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const origin = originOfSaveV151(current.originV151);
    const region = current.homeworldRegionV68;
    // The place is re-read from the save: the workshop flag from the screen, the region from the last checkpoint.
    const context: PathPlaceContextV158 = { originId: origin.originId, rankId: current.profile.rankId,
      atWorkshop: place.atWorkshop && screen === "trophies" && !trophyTutorialOpen && !trophyWorkshop && pendingTrophyCommit === null,
      region: !place.atWorkshop && region ? { regionId: region.regionId, runId: region.runId, zone: region.zone, eventReceipts: region.eventReceipts } : null };
    const change = applyPathMissionActionV158(normalizePathObjectsV158(current.pathObjectsV158) ?? emptyPathObjectsV158(), action, context);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ pathObjectsV158: change.state }) ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress, screen, trophyTutorialOpen, trophyWorkshop, pendingTrophyCommit]);
  // V158: one material unit bought at the quarter workshop; clan marks and reserve change in one write.
  const buyMaterialActionV158 = useCallback((item: string): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt) return { ok: false, message: "Session expirée." };
    if (isFuturePathObjectsV158(current.pathObjectsV158) || isFutureResidenceV149(current.residenceV149)) return { ok: false, message: "Registre d’une version plus récente : rien n’est modifié." };
    const region = current.homeworldRegionV68;
    const atHouseId = region && region.zone === "interior" ? houseForBuildingV149(region.regionId, region.buildingId)?.id ?? null : null;
    const context = { rankId: current.profile.rankId, atHouseId, regionAllowed: (regionId: string) => canEnterHomeworldRegionV68(current, regionId).allowed };
    const residence = normalizeResidenceV149(current.residenceV149) ?? emptyResidenceV149();
    const change = buyMaterialV158(normalizePathObjectsV158(current.pathObjectsV158) ?? emptyPathObjectsV158(), current.profile.clanMarks, item, residence, context);
    if (!change.ok) return { ok: false, message: change.reason };
    return persistSocialProgress({ pathObjectsV158: change.state, profile: { ...current.profile, clanMarks: change.clanMarks } })
      ? { ok: true, message: change.message } : { ok: false, message: "Sauvegarde refusée ; rien n’a changé." };
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const bibleActionHomeworldV86 = useCallback((action: BibleSceneActionV86, state: HomeworldRegionStateV68): BibleSceneResultV86 => {
    const previous=normalizeBibleSceneLedgerV86(saveRef.current.homeworld.bibleScenesV86)??defaultBibleSceneLedgerV86(entry.ownerCreatedAt);
    const fail=(message:string):BibleSceneResultV86=>({ok:false,changed:false,ledger:previous,message});
    if(bibleActionBusyRefV86.current)return fail('Une écriture de halte est déjà en cours.');
    bibleActionBusyRefV86.current=true;
    const b=BIBLE_CULTURAL_BINDING_V86;
    const validRegion=()=>sessionAliveRef.current&&saveRef.current.createdAt===entry.ownerCreatedAt&&!!saveRef.current.homeworldRegionV68
      &&!state.pendingFieldEvent&&canAdvanceHomeworldRegionV68(saveRef.current.homeworldRegionV68,state);
    const context=()=>bibleCulturalContextV86({save:saveRef.current,ownerSaveCreatedAt:entry.ownerCreatedAt,region:state,
      sceneActive:screen==='homeworld-region-v68'&&validRegion(),focused:!document.hidden&&document.hasFocus(),
      suspended:settingsOpen||!!archiveRecoveryIssue||archiveTransferBusy,
      host:state.regionId===b.regionId&&state.zone==='village'?{id:b.npcId,present:true,alive:true,conscious:true}:null,
      table:state.regionId===b.regionId&&state.zone==='village'?{id:b.tableId,...b.table}:null});
    try{
      if(!validRegion())return fail('Le trajet ou le propriétaire a changé ; aucune preuve remplacée.');
      return createBibleSceneTransactionV86(()=>saveRef.current.homeworld.bibleScenesV86,context,next=>{
        if(!validRegion())return false;
        return persistSocialProgress({homeworldRegionV68:state,homeworld:{...saveRef.current.homeworld,bibleScenesV86:next}});
      })(action);
    }finally{bibleActionBusyRefV86.current=false;}
  },[entry.ownerCreatedAt,screen,settingsOpen,archiveRecoveryIssue,archiveTransferBusy,persistSocialProgress]);
  const reachCityHomeworldRegionV68 = useCallback((arrival?: HomeworldRegionStateV68): boolean => {
    const current = saveRef.current, state = normalizeHomeworldRegionV68(arrival ?? current.homeworldRegionV68);
    // Arrival and clearing the journey form one transaction. A readback failure
    // retries this same clear without acknowledging a competing checkpoint first.
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !current.homeworldRegionV68 || state?.status !== "at-city" ||
        !canAdvanceHomeworldRegionV68(current.homeworldRegionV68, state) || !persistSocialProgress({homeworldRegionV68:null, ...(state.speeder && { parkedSpeeder: state.speeder })})) return false;
    setHomeworldArrivalV67({pointId:"region-"+state.regionId,requestId:globalThis.crypto.randomUUID()});
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const checkpointHomeworldPassageV67 = useCallback((state: HomeworldPassageStateV67): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !current.homeworldPassageV67 ||
        !canEnterHomeworldPassageV67(current, state.regionId).allowed || !canAdvanceHomeworldPassageV67(current.homeworldPassageV67, state)) return false;
    return persistSocialProgress({ homeworldPassageV67: state });
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const reachHomeworldBiomeV67 = useCallback((regionId: "ash-marches" | "glass-desert"): boolean => {
    const current = saveRef.current, passage = normalizeHomeworldPassageV67(current.homeworldPassageV67);
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || passage?.regionId !== regionId || passage.status !== "at-biome" ||
        !canEnterHomeworldPassageV67(current, regionId).allowed || !persistSocialProgress({ homeworldPassageV67: passage })) return false;
    expeditionOwnerRef.current = current.createdAt;
    setScreen(regionId === "ash-marches" ? "homeworld-expedition" : "glass-desert-expedition"); return true;
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const reachHomeworldCityV67 = useCallback((): boolean => {
    const current = saveRef.current, passage = normalizeHomeworldPassageV67(current.homeworldPassageV67);
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || passage?.status !== "at-city" ||
        !persistSocialProgress({ homeworldPassageV67: null })) return false;
    setHomeworldArrivalV67({ pointId: "region-" + passage.regionId, requestId: globalThis.crypto.randomUUID() });
    setHubLocation("homeworld"); setScreen("homeworld"); return true;
  }, [entry.ownerCreatedAt, persistSocialProgress]);
  const returnByHomeworldPassageV67 = useCallback((): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || expeditionOwnerRef.current !== current.createdAt) return false;
    // Legacy regional sessions without the new connector keep their original exit.
    if (!current.homeworldPassageV67) { setScreen("homeworld"); return true; }
    const returning = beginReturnHomeworldPassageV67(current.homeworldPassageV67);
    if (!returning || !persistSocialProgress({ homeworldPassageV67: returning })) { setToast("Retour non enregistré. Réessaie depuis le terrain ; tes preuves restent conservées."); return false; }
    setScreen("homeworld-passage-v67"); return true;
  }, [entry.ownerCreatedAt, persistSocialProgress]);

  const completeHomeworldExpedition = useCallback((raw: HomeworldExpeditionProof) => {
    const proof = normalizeHomeworldExpeditionProof(raw);
    const current = saveRef.current;
    if (!proof || expeditionOwnerRef.current !== current.createdAt ||
        !current.homeworld.evidenceIds.includes("suspect-trophy")) {
      return { persisted: false, message: "Rapport ou propriétaire de campagne incompatible. Aucun progrès n’a été ajouté." };
    }
    const previous = current.homeworld.expeditions["ash-marches"];
    const report = previous ? { ...proof, secretFound: previous.secretFound || proof.secretFound, ticks: Math.min(previous.ticks, proof.ticks) } : proof;
    const npcReport = recordNpcMissionReportV66(current.homeworld.npcMissionsV66, proof);
    if (!npcReport.ok) return { persisted: false, message: npcReport.message };
    const persisted = persistHomeworldProgress({ ...current.homeworld, npcMissionsV66: npcReport.state, expeditions: { ...current.homeworld.expeditions, "ash-marches": report } });
    if (persisted) setToast("Rapport des Marches conservé : le convoi confirme le transfert suspect. Aucun trophée du convoi n’est attribué au chasseur.");
    return { persisted, message: persisted ? undefined : "Écriture non confirmée. Reste à la navette et réessaie ; le rapport n’est pas encore acquis." };
  }, [persistHomeworldProgress]);

  const completeGlassDesert = useCallback((proof: GlassDesertProof) => {
    const current = saveRef.current;
    if (expeditionOwnerRef.current !== current.createdAt) return { persisted: false, message: "Le propriétaire de campagne a changé. Aucun rapport ajouté." };
    const result = recordGlassDesertExpedition(current.homeworld, proof);
    if (!result.ok) return { persisted: false, message: result.message };
    // Even an identical revisit must confirm the current durable campaign.
    const npcReport = recordNpcMissionReportV66(current.homeworld.npcMissionsV66, proof);
    if (!npcReport.ok) return { persisted: false, message: npcReport.message };
    const persisted = persistHomeworldProgress({ ...result.progress, npcMissionsV66: npcReport.state });
    if (persisted) setToast(result.message);
    return { persisted, message: persisted ? undefined : "Rapport non confirmé. Reste à la navette et réessaie la sauvegarde." };
  }, [persistHomeworldProgress]);

  const openPit = useCallback((request?: PitHonorRouteRequestV1) => {
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    if (pendingTrophyCommitRef.current) { setToast("Confirmez le rite avant de changer d’arène ou de progresser dans THE PIT."); return; }
    // Interaction hints belong to the hub that emitted them, not the duel menu.
    // Clear before loading so a new PIT storage diagnostic remains visible.
    setToast(null);
    setPitHonorRoute(normalizePitHonorRouteV1(request));
    setPitReturnScreen(hubLocation === "clan-ship" ? "clan-ship" : screen === "homeworld" || (shipStationOpen && hubLocation === "homeworld") ? "homeworld" : "deck");
    const ownerSaveCreatedAt = saveRef.current.createdAt;
    const loaded = loadPitSave({
      key: pitSaveStorageKey(ownerSaveCreatedAt),
      expectedOwnerSaveCreatedAt: ownerSaveCreatedAt,
    });
    if (loaded.save) {
      const snapshots = pitRunSnapshots(loaded.save);
      setPitUnlockedCosmeticIds([...loaded.save.unlockedCosmeticIds]);
      setPitCircuitRuns(snapshots.circuitRuns);
      setPitDescentRuns(snapshots.descentRuns);
    } else {
      setPitUnlockedCosmeticIds([]);
      setPitCircuitRuns({});
      setPitDescentRuns({});
    }
    if (loaded.failure) {
      setToast("Progression THE PIT indisponible ; les routes et palettes restent protégées.");
    }
    go("pit");
  }, [go, screen, shipStationOpen, hubLocation]);

  useEffect(() => {
    if (!hydrated || !entry.menuMode || menuModeStartedRefV81.current || !sessionAliveRef.current || archiveRecoveryIssue) return;
    // Defer until hydration and owner checks have completed. No story scene,
    // checkpoint or unlock is fabricated to service this title-menu shortcut.
    const task = window.setTimeout(() => {
      if (!sessionAliveRef.current || menuModeStartedRefV81.current) return;
      menuModeStartedRefV81.current = true;
      if (!mainMenuModeAccessV81(saveRef.current,mainMenuBrowserShipContextV81(saveRef.current))[entry.menuMode!]) { setToast('Le palier de cet accès n’est plus confirmé dans cette campagne. Reviens au menu pour choisir l’accès libre ; la campagne reste protégée.'); return; }
      if (entry.menuMode === 'the-pit') openPit();
      else if (!openGameReserveV66()) setToast('L’expédition n’a pas pu être sauvegardée. Aucun checkpoint existant n’a été remplacé.');
    }, 0);
    return () => window.clearTimeout(task);
  }, [hydrated, entry.menuMode, archiveRecoveryIssue, openPit, openGameReserveV66]);

  const openMap = useCallback(
    (returnScreen: MapReturnScreen) => {
      if (pendingTrophyCommitRef.current) { setToast("Confirmez le rite en attente avant de changer de destination."); return; }
      if (saveRef.current.clanShipDocking && saveRef.current.clanShipDocking.status !== "free-flight") {
        setToast("Désamarre d’abord ton vaisseau personnel pour ouvrir une nouvelle route."); return;
      }
      setHubLocation(returnScreen === "homeworld" ? "homeworld" : returnScreen === "clan-ship" ? "clan-ship" : "deck");
      setMapReturnScreen(returnScreen);
      go("map");
    },
    [go],
  );

  const earthAccessV171 = earthOkavangoAccessV171(save, selectedShipId);
  const earthViewV171 = useMemo(() => inspectEarthOkavangoV171(save.earthV171, save.createdAt).view,
    [save.earthV171, save.createdAt]);
  const mimicryCompletedV276 = useMemo(() => mimicryCapturedGoalsV276(earthViewV171.field, save.earthV171, save.createdAt),
    [earthViewV171.field, save.earthV171, save.createdAt]);
  const goPlayerAnchorage = () => {
    const current = saveRef.current;
    if (screen !== "deck" || !voyageContextAvailable(current) || !hasPlayerAnchorageRank(current)) return;
    if (!current.playerAnchorage && !persistSocialProgress({ playerAnchorage: openPlayerAnchorage() })) {
      setToast("Arrivée en attente de la sauvegarde. Réessaie depuis le pont.");
      return;
    }
    go("player-anchorage");
  };

  const commandPlayerAnchorage = (action: AnchorageAction) => {
    const current = saveRef.current;
    if (screen !== "player-anchorage" || !voyageContextAvailable(current) ||
        !hasPlayerAnchorageRank(current) || !current.playerAnchorage) return;
    const playerAnchorage = actAtPlayerAnchorage(current.playerAnchorage, action);
    if (playerAnchorage && !persistSocialProgress({ playerAnchorage }))
      setToast("Le relevé du poste attend la confirmation de la sauvegarde.");
  };

  const openEarthV171 = () => {
    const current = saveRef.current;
    if (screen !== "map" || !voyageContextAvailable(current)) return;
    const access = earthOkavangoAccessV171(current, selectedShipId);
    if (!access.allowed) { setToast(access.reason); return; }
    setEarthNoticeV171("");
    go("earth-okavango-v171");
  };
  const commandEarthV171 = (order: EarthOkavangoOrderV171) => {
    const current = saveRef.current;
    if (screen !== "earth-okavango-v171" || !voyageContextAvailable(current)) return false;
    const result = commitEarthOkavangoV171(current.earthV171, order, earthOkavangoAccessV171(current, selectedShipId));
    if (!result.accepted) { setEarthNoticeV171(result.reason); return false; }
    if (!persistSocialProgress({ earthV171: result.state })) {
      setEarthNoticeV171("Relevé non enregistré. Reprends le geste depuis le dernier point confirmé.");
      return false;
    }
    setEarthNoticeV171("");
    return true;
  };

  /** Real-time Earth missions (V1): the receipt is written as the button orders, all or nothing. */
  const settleEarthRealtime = (receipt: EarthRealtimeResultV1) => {
    const current = saveRef.current;
    if (screen !== "earth-okavango-v171" || !voyageContextAvailable(current)) return false;
    const result = settleEarthRealtimeV1(current.earthV171, earthOkavangoAccessV171(current, selectedShipId), receipt);
    if (!result.accepted) { setEarthNoticeV171(result.message); return false; }
    if (!result.changed) { setEarthNoticeV171(result.message); return true; }
    if (!result.state || !persistSocialProgress({ earthV171: result.state })) {
      setEarthNoticeV171("Relevé non enregistré. Le résultat reste disponible : réessaie son inscription au registre.");
      return false;
    }
    setEarthNoticeV171(result.message);
    return true;
  };

  const openStationScreen = useCallback(
    (next: StationScreen, returnScreen: StationReturnScreen, facility?: ChromaticFacilityV115, openedAtTrophyPost = false) => {
      const access = tribunalAccessV147(saveRef.current.tribunalV147);
      if ((returnScreen === "homeworld" && !access.city) || (returnScreen === "clan-ship" && !access.clanShip)) {
        setToast("Les services du clan sont fermés pendant l’exil. Le dossier de justice est accessible depuis le pont."); return;
      }
      if (pendingTrophyCommitRef.current) { setToast("Confirmez le rite en attente avant de changer d’installation."); return; }
      setBiomaskWorkshopOpenV2(false);
      setFieldToolPostDisplayV2({ownerCreatedAt:saveRef.current.createdAt,
        post:fieldToolPostPresenceV2(saveRef.current,{
          site:returnScreen==="homeworld"?"homeworld":returnScreen==="deck"?"personal":"remote",
          selectedShipId:loadShipProgression(saveRef.current).selectedShipId,
          observation:biomaskWorkshopObserverRefV2.current?.()??null,
        })});
      setBiomaskWorkshopDisplayV2(next === "armory" && returnScreen === "deck" ? {
        ownerCreatedAt: saveRef.current.createdAt,
        presence: shipBiomaskWorkshopPresenceV2(biomaskWorkshopObserverRefV2.current?.() ?? null),
      } : null);
      setMedicalStationDisplayV1(next === "medbay" && returnScreen === "deck" ? {
        ownerCreatedAt: saveRef.current.createdAt,
        presence: playerShipWorkshopPresenceV1(medicalStationObserverRefV1.current?.() ?? null),
      } : null);
      setHubLocation(returnScreen === "homeworld" ? "homeworld" : returnScreen === "clan-ship" ? "clan-ship" : "deck");
      setStationReturnScreen(returnScreen);
      setOpenedTrophyHallAtPost(next === "trophies" && returnScreen === "deck" && openedAtTrophyPost);
      if (next === "customization") setChromaticFacilityV115(facility ?? (returnScreen === "homeworld" ? "forge" : "ship"));
      if (next === "justice") setJusticeReturnScreen(returnScreen === "homeworld" ? "homeworld" : returnScreen === "clan-ship" ? "clan-ship" : "deck");
      go(next);
    },
    [go],
  );

  // Resolve the next physical step without changing the hull, docking state
  // or actor position. `go` remains the authority for movement restrictions.
  const visitCompanionDestinationV29 = useCallback((location: CompanionDepartureNextActionV29['location'], message: string) => {
    const current = saveRef.current, fleet = loadShipProgression(current);
    const docking = current.clanShipDocking?.ownerCreatedAt === current.createdAt ? current.clanShipDocking : null;
    if (location.site === 'personal' && location.host.shipId !== fleet.selectedShipId) {
      const hull = shipForId(location.host.shipId).name;
      if (docking?.status === 'aboard')
        go('clan-ship', `${message} Rejoins le hangar, retourne dans ton vaisseau puis ouvre la liaison au Clan Ship pour désamarrer avant de choisir ${hull}.`);
      else if (docking?.status === 'docked')
        go('clan-ship', `${message} Désamarre depuis la liaison au Clan Ship avant de choisir ${hull}.`);
      else if (docking?.status === 'approach')
        go('clan-ship', `${message} Annule l’approche du Clan Ship avant de choisir ${hull}.`);
      else go('ship', `${message} Choisis ${hull} dans la flotte disponible.`);
      return;
    }
    if (location.site === 'clan') {
      if (docking?.status === 'aboard') go('clan-ship', message);
      else go('clan-ship', `${message} ${docking?.status === 'docked' ? 'Confirme l’embarquement depuis la liaison au Clan Ship.'
        : docking?.status === 'approach' ? 'Termine l’amarrage puis embarque à bord du Clan Ship.'
          : 'Approche le Clan Ship, amarre ton vaisseau puis confirme l’embarquement.'}`);
      return;
    }
    if (docking?.status === 'aboard') {
      go('clan-ship', `${message} Rejoins le hangar pour retourner dans ton vaisseau personnel.`); return;
    }
    const quay = location.roomId === 'launch-airlock' && docking?.status !== 'docked';
    go(quay ? 'clan-ship' : 'deck', quay ? `${message} ${docking?.status === 'approach' ? 'Termine l’amarrage'
      : 'Approche le Clan Ship et amarre ton vaisseau'}, puis reviens au pont et rejoins le registre au sas.` : message);
  }, [go]);

  // The briefing only routes the player. Payment and medical state are
  // confirmed by the observed station's native residence transaction.
  const visitCompanionCareV28 = useCallback((id: ExpeditionMemberId, expectedAvailability: 'recovering' | 'missing') => {
    const current = saveRef.current;
    if (!companionBriefingActiveV29(true)) return;
    const fleet = loadShipProgression(current);
    const offer = companionCareOfferV28({ save: current, selectedShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, active: false, site: 'personal', observation: null }, id);
    if (!offer || offer.expectedAvailability !== expectedAvailability) {
      setToast('L’état du compagnon a changé. Consulte son dossier avant de préparer une intervention.'); return;
    }
    if (!offer.location) { setToast(offer.reason); return; }
    const location = offer.location;
    const service = expectedAvailability === 'missing' ? 'le quai de rapatriement' : 'l’infirmerie';
    const destination = location.site === 'clan'
      ? 'du Clan Ship' : `de ${shipForId(location.host.shipId).name}`;
    const message = `${expeditionMember(id)?.name ?? 'Ce compagnon'} : rejoins ${service} ${destination}. ` +
      `${offer.cost} marques seront à confirmer au poste.`;
    visitCompanionDestinationV29(location, message);
  }, [companionBriefingActiveV29, visitCompanionDestinationV29]);

  const visitCompanionPreparationV29 = useCallback((id: ExpeditionMemberId, expectedShipId: ShipId) => {
    const current = saveRef.current;
    if (!companionBriefingActiveV29(true)) return;
    const fleet = loadShipProgression(current);
    if (fleet.selectedShipId !== expectedShipId) {
      setSelectedShipId(fleet.selectedShipId);
      setToast('La coque sélectionnée a changé. Vérifie le vaisseau avant de préparer cet embarquement.'); return;
    }
    const offer = companionDepartureOfferV29({ save: current, selectedShipId: fleet.selectedShipId,
      ownedShipIds: fleet.unlockedShipIds, active: false }, id);
    if (!offer?.nextAction) { setToast(offer?.reason ?? 'Le dossier du compagnon doit être vérifié avant le départ.'); return; }
    if (offer.nextAction.kind === 'care' && offer.nextAction.expectedAvailability) {
      visitCompanionCareV28(id, offer.nextAction.expectedAvailability); return;
    }
    const location = offer.nextAction.location;
    const room = isClanShipRoomId(location.roomId) ? CLAN_SHIP_INTERIOR_ROOMS[location.roomId].label
      : SHIP_INTERIOR_25D_ROOMS[location.roomId].label;
    const host = location.site === 'clan' ? 'Clan Ship' : shipForId(location.host.shipId).name;
    visitCompanionDestinationV29(location, `${expeditionMember(id)?.name ?? 'Ce compagnon'} : ${offer.reason} Rejoins ${room} (${host}).`);
  }, [companionBriefingActiveV29, visitCompanionCareV28, visitCompanionDestinationV29]);

  const openClanShipService = useCallback((service: ClanShipService) => {
    const current = saveRef.current;
    if (!tribunalAccessV147(current.tribunalV147).clanShip) return;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "clan-ship" ||
        current.clanShipDocking?.status !== "aboard" || !gameFocusedV89 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy) return;
    const roomForService = { armory: "armurerie", trophies: "trophees", medbay: "soins", training: "entrainement", codex: "archives", "clan-war": "conseil" } as const;
    if (current.clanShipDocking.roomId !== roomForService[service]) return;
    if (service === "clan-war") {
      setSpaceWarPlanetId(null);
      setArchiveReturnV85("clan-ship");
      go("clan-war");
    }
    else openStationScreen(service, "clan-ship");
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, gameFocusedV89, go, openStationScreen, screen, settingsOpen]);

  const openHomeworldService = useCallback((service: HomeworldService) => {
    if (!tribunalAccessV147(saveRef.current.tribunalV147).city) { setToast("La cité est fermée pendant l’exil."); return; }
    if (pendingTrophyCommitRef.current) { setToast("Confirmez le rite en attente avant d’utiliser un autre service."); return; }
    const youth = saveRef.current.prologue;
    if (youth && !["blooded", "adjutant", "elite", "elder", "ancient"].includes(getChronicleRank(youth.chronicle) ?? "") &&
        ["armory", "customization", "training", "medbay", "pit", "mobility"].includes(service)) {
      const training = saveRef.current.youthTraining;
      setToast(training?.status === "completed"
        ? youthCampaignObjective(training) + " Les installations des chasseurs autonomes restent fermées."
        : training
          ? "Ta formation est en cours. Rejoins le mentor pour reprendre les exercices à l’étape sauvegardée ; cet accès ne remplace pas les exercices du dojo."
          : "Rencontre d’abord le chef du clan puis l’instructeur des terrasses. Son dialogue ouvre le dojo ; la lame et le biomask se reçoivent uniquement aux étapes réussies de la formation."); return;
    }
    if (service === "medbay" && playerHomeworldWorkshopPresenceV1(saveRef.current).kind === "remote") { setToast("Rejoins le soigneur dans la chambre des soins et enregistre ta position."); return; }
    if (service === "mobility" && !atMobilityForge(saveRef.current)) { setToast("Rejoins le comptoir des Forges et enregistre ta position."); return; }
    if (service === "justice") setJusticeJurisdiction("homeworld");
    if (service === "pit") openPit();
    else openStationScreen(service, "homeworld");
  }, [openPit, openStationScreen]);

  const chooseMission = useCallback(
    (mission: MissionDefinition) => {
      if (saveRef.current.enforcerPursuitV5?.active) { setScreen("enforcer-pursuit"); return; }
      if (saveRef.current.planetaryExpeditionsV1?.active || planetaryWriteStateRefV1.current.pending) {
        setToast('Confirme le retour de la reconnaissance avant de préparer une chasse.'); return;
      }
      if (activeLifeActivityV2(saveRef.current)) {
        setLifePathsOpen(true); setScreen("clan-chronicle");
        setToast("Termine l’exercice ou la traque en cours avant de préparer une autre chasse."); return;
      }
      if (save.missionProgress[mission.id].status === "locked") return;
      if (normalizeSpaceRoutesV159(saveRef.current.spaceRoutesV159, saveRef.current.createdAt)?.trip) {
        setToast("Le vaisseau personnel est en route : achève le trajet engagé avant de préparer une chasse."); return;
      }
      const departure = enforcerHuntDepartureV5(saveRef.current, mission.id);
      const pursuit = departure ? checkEnforcerDepartureV5(departure) : "clear";
      if (pursuit === false) return;
      const justice = saveRef.current.justice;
      const control = getJusticeRouteControl(justice, "clan-core");
      if (pursuit !== "clearance" && (justice.intervention.stage !== "none" || justice.detention || control.kind === "identity-check" || control.kind === "summons")) {
        const jurisdiction = justice.detention?.jurisdictionId ?? justice.intervention.jurisdictionId ?? "clan-core";
        if (!justice.detention && justice.intervention.stage === "none") {
          const result = applyJusticeAction(justice, { type: "request-control", jurisdictionId: jurisdiction });
          if (!result.ok || result.changed && !persistJusticeProgress(result.progress)) return;
        }
        setJusticeJurisdiction(jurisdiction);
        setJusticeReturnScreen("map");
        setScreen("justice");
        setToast("Contrôle connu sur la route : identité, contestation, reddition ou route de repli. Le dossier reste distinct de la chasse.");
        return;
      }
      void playSound("select");
      setPreparingFirstVoyage(false);
      setSelectedMission(mission);
      setBriefingAtAirlock(false);
      setScreen("briefing");
    },
    [checkEnforcerDepartureV5, playSound, save.missionProgress, persistJusticeProgress],
  );

  // V163 — Queen Hunt : prise, abandon et départ d'un contrat de ruche.
  const queenHuntBusy = campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !!save.planetArrival;
  const queenHuntAccess = evaluateQueenHuntAccessV163(save, mainMenuBrowserShipContextV81(save));
  const openQueenHunt = useCallback(() => {
    const current = saveRef.current;
    const state = normalizeQueenHuntV163(current.queenHuntV163, current.createdAt) ?? (current.queenHuntV163 == null ? emptyQueenHuntV163(current.createdAt) : null);
    if (state) {
      const sync = syncFirstQueenFromCradleV163(state, current, new Date().toISOString());
      if (sync.changed) persistSocialProgress({ queenHuntV163: sync.state });
    }
    setScreen("queen-hunt");
  }, [persistSocialProgress]);
  const takeQueenHunt = useCallback((contractId: string) => {
    const current = saveRef.current;
    const update = takeQueenHuntContractV163(current.queenHuntV163, current, mainMenuBrowserShipContextV81(current), contractId, new Date().toISOString());
    if (update.accepted && update.changed && !persistSocialProgress({ queenHuntV163: update.state })) {
      setToast("Contrat non confirmé par la sauvegarde."); return;
    }
    setToast(update.message);
  }, [persistSocialProgress]);
  const playQueenDescent = useCallback((action: QueenDescentAction, revision: number) => {
    const current = saveRef.current;
    const update = playQueenDescentV163(current.queenHuntV163, current, mainMenuBrowserShipContextV81(current), action, revision);
    if (update.changed && !persistSocialProgress({ queenHuntV163: update.state })) {
      setToast("Progression dans la ruche à confirmer par la sauvegarde.");
      return;
    }
    setToast(update.message);
  }, [persistSocialProgress]);
  // Descente jouée à pied : le relevé est écrit en une fois, par les commandes de la version d'origine.
  const settleQueenDescentAction = useCallback((receipt: QueenDescentActionResultV1) => {
    const current = saveRef.current;
    const update = settleQueenDescentActionV1(current.queenHuntV163, current, mainMenuBrowserShipContextV81(current), receipt);
    if (update.changed && !persistSocialProgress({ queenHuntV163: update.state })) {
      setToast("Relevé de descente à confirmer par la sauvegarde.");
      return;
    }
    setToast(update.message);
  }, [persistSocialProgress]);
  const abandonQueenHunt = useCallback(() => {
    const current = saveRef.current;
    if (!current.queenHuntV163) return;
    const update = abandonQueenHuntContractV163(current.queenHuntV163);
    if (update.changed && !persistSocialProgress({ queenHuntV163: update.state })) { setToast("Abandon non confirmé par la sauvegarde."); return; }
    setToast(update.message);
  }, [persistSocialProgress]);
  // Ruche jouée : résultat, crâne, matériaux et honneur partent dans la même écriture, une seule fois.
  const settleQueenContract = useCallback((report: QueenContractReportV1) => {
    const update = settleQueenContractV1(saveRef.current, report);
    if (!update.changed) return { settled: update.accepted, message: update.message };
    return persistSocialProgress(update.patch) ? { settled: true, message: update.message }
      : { settled: false, message: "Résultat non confirmé par la sauvegarde. Réessaie." };
  }, [persistSocialProgress]);

  const clearHuntSession = useCallback(() => {
    if (!sessionAliveRef.current) return false;
    reconcileHuntWrite();
    const session = activeHuntSessionRef.current;
    const result = session ? clearActiveHuntSave({ expectedRunId: session.runId, expectedSequence: session.sequence }) : { cleared: true, failure: null };
    activeHuntSessionRef.current = null;
    activeHuntWriteFailureRef.current = result.failure;
    setResumableHunt(null);
    setHuntResumePayload(null);
    setHuntRuntimeSave(null);
    return result.cleared;
  }, [reconcileHuntWrite]);

  // The completed montage is a recovery point only until this hunt ends.
  // Retire it before deleting a snapshot, otherwise a reload could interpret
  // a dead/rejected hunt as the crash window immediately after arrival.
  const retireArrivalRecovery = useCallback((expected: Pick<ActiveHuntSession,
    'ownerSaveCreatedAt' | 'missionId' | 'encounterRun' | 'runId' | 'sequence'> | null = activeHuntSessionRef.current,
    releaseContract = false, reports: HuntRetirementReportsV3 = {}): boolean => {
    if (!sessionAliveRef.current) return false;
    const current = saveRef.current;
    const hasArrival = !!(current.planetArrival || current.planetArrivalRun);
    const operations = current.clanShipOperations;
    const needsRelease = releaseContract && !!operations?.activeContract && operations.activeContract.missionEncounterRun !== null;
    const residenceRelease = releaseContract && !!current.companionResidence &&
      (current.companionResidence.contacts.some(contact => contact.encounterRun !== null) ||
       current.companionResidence.members.some(member => member.deployment));
    const terminal = !!reports.supportReport || !!reports.fieldSupplyReport || !!reports.biomaskReportV2;
    const supportRelease = (releaseContract || terminal) && !!current.supportFacilitiesV2?.activeSortie;
    const fieldSupplyRelease = (releaseContract || terminal) && !!current.fieldSupplyV3?.activeSortie;
    const biomaskReleaseV2 = (releaseContract || terminal) && !!current.biomaskCampaignV2?.activeSortie;
    if (!hasArrival && !needsRelease && !residenceRelease && !supportRelease && !fieldSupplyRelease && !biomaskReleaseV2 && !(releaseContract && expected)) return !pendingSocialWriteRef.current;
    const arrival = current.planetArrival;
    if (!expected || current.createdAt !== expected.ownerSaveCreatedAt ||
        (hasArrival && (!arrival || arrival.status !== 'complete' || arrival.ownerCreatedAt !== current.createdAt ||
        arrival.missionId !== expected.missionId || arrival.encounterRun !== expected.encounterRun))) {
      setSaveFailure('save-conflict'); return false;
    }
    const latest = reconcileHuntWrite();
    if (latest.failure || (latest.save
      ? latest.save.runId !== expected.runId || latest.save.sequence !== expected.sequence ||
        latest.save.ownerSaveCreatedAt !== expected.ownerSaveCreatedAt || latest.save.missionId !== expected.missionId ||
        latest.save.encounterRun !== expected.encounterRun
      : expected.sequence > 0)) {
      setSaveFailure(latest.failure === 'storage-unavailable' ? 'storage-unavailable'
        : latest.failure === 'read-failed' ? 'read-failed' : 'save-conflict');
      return false;
    }
    const released = needsRelease && operations ? releaseClanShipMissionBinding(operations, {
      ownerCreatedAt: current.createdAt, missionId: expected.missionId as MissionId,
      encounterRun: expected.encounterRun, expectedRevision: operations.revision,
    }) : null;
    if (released && !released.accepted) { setSaveFailure('save-conflict'); setToast(released.message); return false; }
    const companions = residenceRelease ? releaseCompanionResidenceMission(current, {
      ownerCreatedAt: current.createdAt, missionId: expected.missionId as MissionId, encounterRun: expected.encounterRun,
    }) : null;
    if (companions && !companions.accepted) { setSaveFailure('save-conflict'); setToast(companions.message); return false; }
    const live = activeHuntSessionRef.current;
    const configuration = latest.save?.configuration ?? (live?.runId === expected.runId ? live.configuration : undefined)
      ?? current.planetArrivalRun?.configuration;
    // Explicitly renouncing an old sortie can close its verified support records
    // without importing a biomask that this campaign and departure never recorded.
    const legacyBiomaskConfigurationV2 = latest.save ? latest.save.configuration : configuration;
    const legacyRenouncementWithoutBiomaskV2 = releaseContract && !terminal && !!reports.renounce &&
      reports.supportReport === undefined && reports.fieldSupplyReport === undefined && reports.biomaskReportV2 === undefined &&
      current.biomaskCampaignV2 === undefined && isJsonObject(legacyBiomaskConfigurationV2) && legacyBiomaskConfigurationV2.biomaskFlightV2 === undefined;
    if (terminal && (supportRelease && !reports.supportReport || fieldSupplyRelease && !reports.fieldSupplyReport || biomaskReleaseV2 && !reports.biomaskReportV2)) {
      setSaveFailure('save-conflict'); setToast('Le bilan de fin doit inclure tous les soutiens et consommables emportés.'); return false;
    }
    const repeatedLegacySupportV2 = legacyRenouncementWithoutBiomaskV2 && !supportRelease && reports.renounce?.supportRevision !== undefined;
    const support = (supportRelease || repeatedLegacySupportV2) && configuration
      ? reports.renounce?.supportRevision !== undefined && releaseContract && !terminal
        ? renounceUnreadableHuntSupportV2(current, configuration, reports.renounce.supportRevision)
        : abandonCampaignHuntSupportV2(current, configuration, latest.save?.snapshot ?? null, reports.supportReport) : null;
    if ((supportRelease || repeatedLegacySupportV2) && (!support?.ok || !support.state) ||
        repeatedLegacySupportV2 && !support?.repeated) {
      setSaveFailure('save-conflict');
      setToast(support?.message ?? 'Le retour des soutiens doit être confirmé avant de retirer cette chasse.');
      return false;
    }
    const repeatedLegacyFieldSupplyV3 = legacyRenouncementWithoutBiomaskV2 && !fieldSupplyRelease &&
      reports.renounce?.fieldSupplyRevision !== undefined;
    const previousFieldSupplyV3 = repeatedLegacyFieldSupplyV3 ? restoreFieldSupplyV3(current.fieldSupplyV3, current.createdAt) : null;
    const previousFieldFlightV3 = configuration?.fieldSupplyFlightV3;
    const repeatedFieldSupplyV3 = previousFieldSupplyV3 && !previousFieldSupplyV3.activeSortie &&
      previousFieldSupplyV3.revision === (reports.renounce?.fieldSupplyRevision ?? -2) + 1 &&
      isFieldSupplyFlightV3(previousFieldFlightV3, current.createdAt, expected.missionId) &&
      previousFieldFlightV3.lease.runId === reports.renounce?.fieldSupplyRunId
      ? forfeitFieldSupplySortieV3(previousFieldSupplyV3, { lease: previousFieldFlightV3.lease,
        expectedRevision: previousFieldSupplyV3.revision }) : null;
    const fieldSupply = repeatedLegacyFieldSupplyV3 ? repeatedFieldSupplyV3 : fieldSupplyRelease && configuration
      ? reports.renounce?.fieldSupplyRevision !== undefined && reports.renounce.fieldSupplyRunId && releaseContract && !terminal
        ? forfeitCampaignFieldSupplyV3(current, { runId: reports.renounce.fieldSupplyRunId, missionId: expected.missionId,
          expectedRevision: reports.renounce.fieldSupplyRevision })
        : abandonCampaignFieldSupplyV3(current, configuration, latest.save?.snapshot ?? null, reports.fieldSupplyReport) : null;
    if ((fieldSupplyRelease || repeatedLegacyFieldSupplyV3) && (!fieldSupply?.ok || !fieldSupply.state) ||
        repeatedLegacyFieldSupplyV3 && !fieldSupply?.repeated) {
      setSaveFailure('save-conflict');
      setToast(fieldSupply?.message ?? 'Le retour des consommables doit être confirmé avant de retirer cette chasse.');
      return false;
    }
    const biomaskV2 = !legacyRenouncementWithoutBiomaskV2 && (biomaskReleaseV2 || releaseContract)
      ? reports.renounce?.biomaskRevisionV2 !== undefined && reports.renounce.biomaskRunIdV2 && releaseContract && !terminal
        ? forfeitCampaignBiomaskV2(current, { runId: reports.renounce.biomaskRunIdV2, missionId: expected.missionId,
          expectedRevision: reports.renounce.biomaskRevisionV2 })
        : abandonCampaignBiomaskV2(current, configuration ?? {}, latest.save?.snapshot ?? null, expected.sequence + 1, reports.biomaskReportV2, false,
          { runId: expected.runId, missionId: expected.missionId, maskId: legacyHuntBiomaskIdentityV2(configuration) })
      : null;
    if (biomaskV2 && !biomaskV2.ok || biomaskReleaseV2 && !biomaskV2?.state) {
      setSaveFailure("save-conflict"); setToast(biomaskV2?.message ?? "Le biomask attend la confirmation de son retour."); return false;
    }
    const update = { planetArrival: null, planetArrivalRun: null,
      ...(released?.changed ? { clanShipOperations: released.state } : {}),
      ...(companions?.changed ? { companionResidence: companions.state } : {}),
      ...(support?.state ? { supportFacilitiesV2: support.state } : {}),
      ...(fieldSupply?.state ? { fieldSupplyV3: fieldSupply.state } : {}),
      ...(biomaskV2?.state ? { biomaskCampaignV2: biomaskV2.state } : {}),
    };
    const pending = pendingSocialWriteRef.current;
    if (pending) {
      let requested: unknown;
      try { requested = JSON.parse(pending.updateSerialized); } catch { return false; }
      const requestedUpdate = requested;
      if (!isJsonObject(requestedUpdate) || pending.attempt.save.createdAt !== current.createdAt ||
          Object.keys(requestedUpdate).length !== Object.keys(update).length ||
          Object.entries(update).some(([key, value]) => JSON.stringify(requestedUpdate[key]) !== JSON.stringify(value))) {
        setToast('Une autre progression attend sa confirmation ; son reçu reste conservé.'); return false;
      }
    } else if (legacyRenouncementWithoutBiomaskV2 && !hasArrival && !released?.changed && !companions?.changed &&
        (support?.repeated || fieldSupply?.repeated) &&
        (reports.renounce?.supportRevision === undefined || support?.repeated) &&
        (reports.renounce?.fieldSupplyRevision === undefined || fieldSupply?.repeated)) return true;
    return persistSocialProgress(update);
  }, [persistSocialProgress, reconcileHuntWrite]);

  const invalidateActiveHuntPersistence = useCallback((supportReport?: HuntSupportSortieReportV2, fieldSupplyReport?: FieldSupplyReportV3,
    biomaskReportV2?: BiomaskSortieReportV2) => {
    if (!sessionAliveRef.current) return;
    reconcileHuntWrite();
    const session = activeHuntSessionRef.current;
    // Managed normal hunts keep their durable retry point after death. Retiring
    // it here would strand the sortie register on a reload before choosing retry
    // or the failure report. Hardcore supplies the actual terminal scout state.
    if ((session?.configuration.supportSortieV2 !== undefined || session?.configuration.fieldSupplyFlightV3 !== undefined || session?.configuration.biomaskFlightV2 !== undefined) &&
        !supportReport && !fieldSupplyReport && !biomaskReportV2) return;
    if (!retireArrivalRecovery(session, false, { supportReport, fieldSupplyReport, biomaskReportV2 })) {
      setToast('La fin de l’arrivée n’a pas pu être sauvegardée. Les archives de chasse restent conservées.'); return;
    }
    const result = session ? clearActiveHuntSave({ expectedRunId: session.runId, expectedSequence: session.sequence }) : { cleared: true, failure: null };
    if (session) session.lastPersisted = null;
    activeHuntWriteFailureRef.current = result.failure;
    setResumableHunt(null);
  }, [reconcileHuntWrite, retireArrivalRecovery]);

  const offerUnreadableHuntRecoveryV2 = useCallback((expected: Pick<ActiveHuntSession,
    'ownerSaveCreatedAt' | 'missionId' | 'encounterRun' | 'runId' | 'sequence'> | null,
    configuration: unknown): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || !expected || expected.ownerSaveCreatedAt !== current.createdAt) return false;
    const flight = readCampaignHuntSupportFlightV2(current, configuration);
    const fieldSupply = readCampaignFieldSupplyFlightV3(current, configuration);
    const biomaskV2 = initializeBiomaskCampaignV2(current.biomaskCampaignV2, current.createdAt);
    if (!flight.ok || !fieldSupply.ok ||
        flight.flight && flight.flight.lease.missionId !== expected.missionId ||
        fieldSupply.flight && fieldSupply.flight.lease.missionId !== expected.missionId ||
        !biomaskV2.ok || biomaskV2.state?.activeSortie && biomaskV2.state.activeSortie.flight.lease.missionId !== expected.missionId ||
        !current.supportFacilitiesV2?.activeSortie && !current.fieldSupplyV3?.activeSortie && !biomaskV2.state?.activeSortie) return false;
    setUnreadableHuntRecoveryV2({ ownerSaveCreatedAt: expected.ownerSaveCreatedAt, missionId: expected.missionId,
      encounterRun: expected.encounterRun, runId: expected.runId, sequence: expected.sequence,
      supportRevision: flight.flight ? current.supportFacilitiesV2?.revision : undefined, supportKind: flight.flight?.lease.kind ?? null,
      fieldSupplyRevision: fieldSupply.flight ? current.fieldSupplyV3?.revision : undefined,
      fieldSupplyRunId: fieldSupply.flight?.lease.runId,
      biomaskRevisionV2: biomaskV2.state?.activeSortie ? biomaskV2.state.revision : undefined,
      biomaskRunIdV2: biomaskV2.state?.activeSortie?.flight.lease.runId });
    setToast('Cette reprise est illisible. Conserve ses archives ou confirme son abandon sans récupérer les réserves non vérifiées.');
    return true;
  }, []);

  const rejectActiveHuntResume = useCallback(() => {
    const session = activeHuntSessionRef.current;
    if (offerUnreadableHuntRecoveryV2(session, session?.configuration)) return;
    if (!retireArrivalRecovery(activeHuntSessionRef.current, true) || !clearHuntSession()) {
      setToast('La reprise ne peut pas encore être écartée durablement. Les archives sont conservées.'); return;
    }
    setSelectedMission(null);
    setScreen("title");
    setToast("La reprise de chasse était corrompue et a été écartée.");
  }, [clearHuntSession, offerUnreadableHuntRecoveryV2, retireArrivalRecovery]);

  const confirmUnreadableHuntRecoveryV2 = useCallback(() => {
    const expected = unreadableHuntRecoveryV2;
    if (!expected || !sessionAliveRef.current || archiveTransferBusy || campaignSaveBusy ||
        saveRef.current.createdAt !== expected.ownerSaveCreatedAt) return false;
    if (!retireArrivalRecovery(expected, true, { renounce: expected })) return false;
    // Keep the sidecar until the campaign has confirmed its losses and released
    // its contracts. A failed deletion can retry this exact identity, never a
    // newer run that appeared in another tab.
    const cleared = clearActiveHuntSave({ expectedRunId: expected.runId, expectedSequence: expected.sequence });
    if (!cleared.cleared) {
      setToast('L’abandon est enregistré, mais les archives de cette reprise restent à libérer. Réessaie sans lancer une autre chasse.');
      return false;
    }
    activeHuntSessionRef.current = null;
    activeHuntWriteFailureRef.current = null;
    setResumableHunt(null); setHuntResumePayload(null); setHuntRuntimeSave(null);
    setSelectedMission(null); setUnreadableHuntRecoveryV2(null); setScreen('title');
    setToast('Reprise abandonnée. Aucun soutien ni réserve non vérifié n’a été restitué ; le reste de la campagne est conservé.');
    return true;
  }, [archiveTransferBusy, campaignSaveBusy, retireArrivalRecovery, unreadableHuntRecoveryV2]);

  const keepUnreadableHuntRecoveryV2 = useCallback(() => {
    if (!unreadableHuntRecoveryV2) return;
    const latest = loadActiveHuntSave();
    if (latest.failure) { setToast('Les archives restent conservées ; leur lecture doit revenir avant de quitter cette reprise.'); return; }
    activeHuntSessionRef.current = null;
    setResumableHunt(latest.save); setHuntResumePayload(null); setHuntRuntimeSave(null);
    setSelectedMission(null); setUnreadableHuntRecoveryV2(null); setScreen('title');
    setToast('La reprise et ses réserves restent conservées. Tu peux exporter la campagne depuis les réglages.');
  }, [unreadableHuntRecoveryV2]);

  const persistActiveHunt = useCallback(
    (payload: HuntPersistencePayload): ActiveHuntSaveV1 | null => {
      if (!sessionAliveRef.current) return null;
      if (pendingSocialWriteRef.current && !persistSocialProgress({})) {
        activeHuntWriteFailureRef.current = "write-failed"; return null;
      }
      const session = activeHuntSessionRef.current;
      if (!session) return null;

      if (session.lastAttempted && session.lastAttempted.sequence > session.sequence) reconcileHuntWrite();
      const sequence = session.sequence + 1;
      const configuration: JsonObject = {
        ...session.configuration,
        elapsedSeconds: Math.max(
          0,
          Number.isFinite(payload.elapsed) ? payload.elapsed : 0,
        ),
      };
      session.configuration = configuration;
      const biomaskCheckpointV2 = recordCampaignBiomaskCheckpointV2(saveRef.current, configuration, payload.snapshot, sequence);
      if (!biomaskCheckpointV2.ok) {
        activeHuntWriteFailureRef.current = "save-conflict";
        setToast(biomaskCheckpointV2.message); return null;
      }
      const savedAt = new Date().toISOString();
      const result = writeActiveHuntSave({
        version: ACTIVE_HUNT_SAVE_VERSION,
        runtimeRevision: ACTIVE_HUNT_RUNTIME_REVISION,
        ownerSaveCreatedAt: session.ownerSaveCreatedAt,
        missionId: session.missionId,
        difficultyId: session.difficultyId,
        encounterRun: session.encounterRun,
        runId: session.runId,
        sequence,
        startedAt: session.startedAt,
        savedAt,
        configuration,
        snapshot: payload.snapshot,
        retryCheckpoint: payload.retryCheckpoint,
      });
      if (result.persisted || result.failure === "write-failed") session.lastAttempted = result.save;
      activeHuntWriteFailureRef.current = result.failure;
      if (result.persisted && result.save) {
        session.sequence = sequence;
        session.lastPersisted = result.save;
        if (biomaskCheckpointV2.state && !biomaskCheckpointV2.repeated &&
            !persistSocialProgress({ biomaskCampaignV2: biomaskCheckpointV2.state })) {
          activeHuntWriteFailureRef.current = "write-failed";
          setToast("Le checkpoint de chasse est conservé, mais l’état du biomask attend encore la confirmation de la campagne.");
          return null;
        }
      }
      if (result.failure === "stale-sequence" || result.failure === "stale-run" || result.failure === "protected-save") return null;
      return result.persisted ? result.save : session.lastPersisted;
    },
    [persistSocialProgress, reconcileHuntWrite],
  );

  const persistActiveHuntCheckpoint = useCallback((payload: HuntPersistencePayload): boolean => {
    const sidecar = persistActiveHunt(payload);
    // A recoverable older autosave does not confirm this checkpoint's write.
    return sidecar !== null && activeHuntWriteFailureRef.current === null;
  }, [persistActiveHunt]);

  const persistCompanionDeathsV4 = useCallback((payload: HuntPersistencePayload): boolean => {
    const current = saveRef.current, session = activeHuntSessionRef.current;
    if (!sessionAliveRef.current || !session || !readCompanionDeathsFromCanvasV4 ||
        current.createdAt !== session.ownerSaveCreatedAt || missionSettlementRef.current || pendingTerminalRunRef.current) return false;
    const lease = reconcileHuntWrite();
    if (lease.failure || (lease.save ? lease.save.runId !== session.runId || lease.save.sequence !== session.sequence
      : session.sequence > 0 || session.lastPersisted !== null)) return false;
    const plan = normalizePlanetInsertionPlan(session.configuration.insertion), shipId = session.configuration.insertionShipId;
    const departureRunId = session.departureRunId ?? session.runId;
    if (!plan || plan.team !== 'triad' || !isShipId(shipId) ||
        !companionDeathResumeAllowedV4(current, departureRunId, shipId, plan) ||
        current.planetArrival?.missionId !== session.missionId || current.planetArrival.encounterRun !== session.encounterRun) return false;
    const receipts = readCompanionDeathsFromCanvasV4(payload, {
      runId: departureRunId, missionId: session.missionId, encounterRun: session.encounterRun, plan,
    });
    if (!receipts?.length) return false;
    const roster = recordExpeditionDeathsV4(current.expeditionRoster, current.createdAt, departureRunId, plan, shipId, receipts);
    if (!roster || !persistSocialProgress({ expeditionRoster: roster })) return false;
    // The permanent fact is written first. If the checkpoint write fails,
    // the same frozen candidate is retried and an older checkpoint receives
    // this campaign's terminal receipts before it can simulate again.
    return persistActiveHuntCheckpoint(payload);
  }, [persistActiveHuntCheckpoint, persistSocialProgress, reconcileHuntWrite]);

  const mountArrivalHunt = useCallback((arrival: PlanetArrivalState, run: PlanetArrivalRun): boolean => {
    if (saveRef.current.reserveHuntV1?.active) return false;
    if (blackGodStatusV162(saveRef.current) === "sacrificed" || exileChronicleClosedV1(saveRef.current)) return false;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return false; }
    if (!sessionAliveRef.current || arrivalMountedRunRef.current === arrival.runId) return arrivalMountedRunRef.current === arrival.runId;
    const current = saveRef.current;
    const mission = MISSIONS.find(item => item.id === arrival.missionId);
    const runtime = normalizeHuntConfiguration(current, run);
    if (!mission || !runtime || current.createdAt !== arrival.ownerCreatedAt ||
        run.ownerCreatedAt !== arrival.ownerCreatedAt || run.runId !== arrival.runId ||
        current.missionProgress[mission.id].attempts !== arrival.encounterRun) return false;
    arrivalMountedRunRef.current = arrival.runId;
    activeHuntSessionRef.current = {
      ownerSaveCreatedAt: current.createdAt, missionId: mission.id, difficultyId: run.difficultyId,
      encounterRun: arrival.encounterRun, runId: arrival.runId, departureRunId: arrival.runId, sequence: 0, startedAt: run.startedAt,
      configuration: run.configuration, lastPersisted: null, lastAttempted: null,
    };
    missionSettlementRef.current = false;
    setPendingHuntResult(null); setLastResult(null); setLastRewardSummary(null);
    setSelectedMission(mission); setHuntRuntimeSave(runtime); setResumableHunt(null);
    // Pin the accepted run's cosmetic without inventing a resumed world snapshot.
    setHuntResumePayload({ snapshot: null, retryCheckpoint: null,
      supportSortieV2: readCampaignHuntSupportFlightV2(current, run.configuration).flight ?? undefined,
      fieldSupplyFlightV3: readCampaignFieldSupplyFlightV3(current, run.configuration).flight ?? undefined,
      apprenticeTrialV5: inspectApprenticeTrialIntentV5(run.configuration.apprenticeTrialV5) ?? undefined,
      biomaskFlightV2: readCampaignBiomaskFlightV2(current, run.configuration).flight ?? undefined,
      biomaskAppearanceV2: run.configuration.biomaskAppearanceV2 !== undefined ? runtime.appearance : undefined,
      insertionPlan: normalizePlanetInsertionPlan(run.configuration.insertion) ?? undefined,
      insertionRunId: arrival.runId,
      insertionShipId: isShipId(run.configuration.insertionShipId) ? run.configuration.insertionShipId : undefined,
      gauntletVariantId: resumeHuntGauntletV142(run.configuration, hunterGauntlet.equippedId,
        current.profile.rankId, current.gauntletV134?.claimedStudies ?? []),
    });
    setNewGamePhase(null); setScreen('mission');
    return true;
  }, [hunterGauntlet.equippedId]);

  const checkpointPlanetArrival = useCallback((state: PlanetArrivalState): boolean => {
    const current = saveRef.current;
    const before = current.planetArrival;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'planet-arrival' ||
        settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || !before || before.status === 'complete' ||
        inspectPlanetArrival(state, current.createdAt, before.runId).status !== 'valid' ||
        state.missionId !== before.missionId || state.encounterRun !== before.encounterRun ||
        state.personalShipId !== before.personalShipId || state.hunterPresetId !== before.hunterPresetId ||
        !samePlanetInsertion(state.insertion, before.insertion)) return false;
    return persistSocialProgress({ planetArrival: state });
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, persistSocialProgress, screen, settingsOpen]);

  const finishPlanetArrival = useCallback((state: PlanetArrivalState): boolean => {
    const current = saveRef.current;
    const before = current.planetArrival;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== 'planet-arrival' ||
        settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || !before ||
        inspectPlanetArrival(state, current.createdAt, before.runId).status !== 'valid' ||
        state.missionId !== before.missionId || state.personalShipId !== before.personalShipId ||
        state.hunterPresetId !== before.hunterPresetId || state.encounterRun !== before.encounterRun ||
        !samePlanetInsertion(state.insertion, before.insertion) ||
        !['handoff-pending', 'complete'].includes(state.status)) return false;
    const run = inspectPlanetArrivalRun(current.planetArrivalRun, before).state;
    if (!run) return false;
    const latest = loadActiveHuntSave();
    if (latest.failure || latest.save) {
      setToast('Une chasse existe déjà ou les archives sont indisponibles. Reprends depuis le menu pour éviter un second départ.'); return false;
    }
    // A single confirmed campaign write preserves the completed arrival and frozen
    // configuration. Until Canvas saves its first real snapshot, this is the recovery point.
    const completed = before.status === 'complete' ? before : completePlanetArrivalHandoff(state);
    if (completed.status !== 'complete' || !persistSocialProgress({ planetArrival: completed })) return false;
    return mountArrivalHunt(completed, run);
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, mountArrivalHunt, persistSocialProgress, screen, settingsOpen]);

  const launchMission = useCallback(() => {
    if (saveRef.current.enforcerPursuitV5?.active) { setScreen("enforcer-pursuit"); return; }
    if (blackGodStatusV162(saveRef.current) === "sacrificed" || exileChronicleClosedV1(saveRef.current)) return;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    if (normalizeSpaceRoutesV159(saveRef.current.spaceRoutesV159, saveRef.current.createdAt)?.trip) {
      setToast('Termine le voyage et le repli de secours avant de lancer une chasse.'); return;
    }
    if(saveRef.current.mobilityV1?.active){setToast("Remise au hangar requise avant une chasse : reprends la sortie depuis le comptoir des Forges.");return;}
    if (pendingTrophyCommitRef.current) { setToast("Confirmez le rite en attente avant de lancer une chasse."); return; }
    if (!sessionAliveRef.current) return;
    if (resumableHunt || activeHuntSessionRef.current) {
      setToast("Reprends ou abandonne la chasse suspendue avant de prendre un autre contrat.");
      return;
    }
    // Resolve an uncertain paid departure before a baseline write can replace
    // the writer's observation of the previous campaign bytes.
    if (pendingSocialWriteRef.current && !persistSocialProgress({})) return;
    if (saveRef.current.buriedCradle && ['active', 'suspended'].includes(saveRef.current.buriedCradle.status)) {
      setToast('Termine l’extraction du Berceau avant de préparer une autre chasse.'); return;
    }
    if (saveRef.current.wolfCastle && saveRef.current.wolfCastle.status !== 'departed') {
      setToast('Rejoins ton vaisseau depuis la baie royale avant de partir en chasse.'); return;
    }
    if (saveRef.current.planetArrival && saveRef.current.planetArrival.status !== 'complete') {
      setScreen('planet-arrival'); return;
    }
    if (saveRef.current.clanShipDocking && saveRef.current.clanShipDocking.status !== "free-flight") {
      setToast("La chasse attend le désamarrage de ton vaisseau personnel."); return;
    }
    if (!selectedMission || save.missionProgress[selectedMission.id].status === "locked") return;
    const chosenInsertion = normalizePlanetInsertionPlan(insertionPlan);
    const chosenShip = loadShipProgression(saveRef.current).selectedShipId;
    if (!chosenInsertion) { setToast('Le plan d’insertion doit être vérifié avant le départ.'); return; }
    if ((chosenInsertion.method === 'ship' || chosenInsertion.team === 'triad') && !evaluateClanShipAccess(saveRef.current).allowed) {
      setToast('Le rite Blooded doit être reconnu avant une incursion autonome en trio ou un atterrissage personnel.'); return;
    }
    if (chosenInsertion.method === 'ship' && !shipSupportsSurfaceInsertion(chosenShip)) {
      setToast('Cette coque reste en orbite. Choisis une capsule ou une coque compatible avec l’atterrissage.'); return;
    }
    for (const id of expeditionMemberIds(chosenInsertion)) {
      const issue = expeditionBoardingIssue(saveRef.current, id, chosenShip);
      if (issue) { setToast(`${expeditionMember(id)?.name} · ${issue}`); return; }
    }
    const enforcerDestinationV5 = enforcerHuntDepartureV5(saveRef.current, selectedMission.id);
    if (!enforcerDestinationV5) { setToast("Le départ doit être relié à la tentative et au système présents."); return; }
    if (checkEnforcerDepartureV5(enforcerDestinationV5) === false) return;
    if (chosenInsertion.shipCloak) {
      const charge = shipInsertionCharge(saveRef.current.shipInsertionEnergy, saveRef.current.createdAt, chosenShip);
      if (charge === null || charge - SHIP_INSERTION_ENERGY.cloakCost < SHIP_INSERTION_ENERGY.safetyReserve) {
        setToast('Énergie insuffisante : recharge le vaisseau ou désactive le camouflage avant le départ.'); return;
      }
    }
    // A sidecar can only survive a reload when its owning campaign snapshot is
    // durable too. Fresh profiles have not necessarily written the main save
    // yet, so establish that owner before the first hunt autosave.
    const runtimeWrite = writeCampaignAfterMimicryV276(normalizeSave(saveRef.current));
    const runtimeSave = runtimeWrite.save;
    if (!runtimeWrite.persisted) {
      saveRef.current = runtimeSave;
      setSave(runtimeSave);
      setSaveFailure(runtimeWrite.failure);
      activeHuntWriteFailureRef.current = runtimeWrite.failure;
      setToast("Impossible de sécuriser la progression : exportez-la ou rétablissez la sauvegarde avant de lancer une chasse.");
      return;
    }
    const now = new Date().toISOString();
    const clearResult = clearActiveHuntSave();
    if (!clearResult.cleared) {
      setToast("La chasse précédente n’a pas pu être libérée. Aucun nouveau départ n’a été lancé.");
      return;
    }
    const runId = createHuntRunId();
    const supportDeparture = prepareCampaignHuntSupportV2(runtimeSave, runId, selectedMission.id);
    if (!supportDeparture.ok || !supportDeparture.state || !supportDeparture.flight) {
      setToast(supportDeparture.message); return;
    }
    const fieldSupplyDeparture = prepareCampaignFieldSupplyV3(runtimeSave, runId, selectedMission.id);
    if (!fieldSupplyDeparture.ok || !fieldSupplyDeparture.state || !fieldSupplyDeparture.flight) {
      setToast(fieldSupplyDeparture.message); return;
    }
    const biomaskDepartureV2 = prepareCampaignBiomaskV2(runtimeSave, runId, selectedMission.id, campaignAppearanceV146(runtimeSave));
    if (!biomaskDepartureV2.ok || !biomaskDepartureV2.state || !biomaskDepartureV2.flight) {
      setToast(biomaskDepartureV2.message); return;
    }
    const personalShipId = loadShipProgression(runtimeSave).selectedShipId;
    let arrival: PlanetArrivalState;
    try {
      arrival = createPlanetArrival({ ownerCreatedAt: runtimeSave.createdAt, runId, missionId: selectedMission.id,
        encounterRun: runtimeSave.missionProgress[selectedMission.id].attempts, personalShipId,
        hunterPresetId: campaignAppearanceV146(runtimeSave).presetId, insertion: chosenInsertion });
    } catch { setToast('Cette mission ne possède pas encore de destination d’arrivée valide.'); return; }
    const apprenticeTrialV5 = apprenticeTrialIntentForHuntV5(runtimeSave, chosenInsertion, personalShipId, {
      runId, missionId: selectedMission.id, encounterRun: runtimeSave.missionProgress[selectedMission.id].attempts });
    const run: PlanetArrivalRun = { version: 1, ownerCreatedAt: runtimeSave.createdAt, runId, startedAt: now,
      difficultyId: runtimeSave.settings.difficultyId, configuration: { ...huntConfiguration(runtimeSave, hunterGauntlet.equippedId),
        departureRunIdV5: runId,
        supportSortieV2: supportDeparture.flight as unknown as JsonObject,
        fieldSupplyFlightV3: fieldSupplyDeparture.flight as unknown as JsonObject,
        ...(apprenticeTrialV5 ? { apprenticeTrialV5: apprenticeTrialV5 as unknown as JsonObject } : {}),
        biomaskFlightV2: biomaskDepartureV2.flight as unknown as JsonObject,
        insertion: chosenInsertion as unknown as JsonObject, insertionShipId: personalShipId,
        ...(chosenInsertion.shipCloak ? { insertionEnergyRunId: runId } : {}) } };
    const cloakDebit = chosenInsertion.shipCloak
      ? debitShipInsertionCloak(runtimeSave.shipInsertionEnergy, runtimeSave.createdAt, personalShipId, runId, chosenInsertion) : null;
    if (chosenInsertion.shipCloak && !cloakDebit) { setToast('Le camouflage ne peut pas être engagé avec cette réserve.'); return; }
    const operations = runtimeSave.clanShipOperations;
    const acceptedContract = operations?.activeContract ? clanShipContract(operations.activeContract.contractId) : null;
    const binding = operations && acceptedContract?.kind === 'field' && acceptedContract.missionId === selectedMission.id
      ? bindClanShipMission(operations, { ownerCreatedAt: runtimeSave.createdAt, missionId: selectedMission.id,
        encounterRun: runtimeSave.missionProgress[selectedMission.id].attempts, expectedRevision: operations.revision }) : null;
    if (binding && !binding.accepted) { setToast(binding.message); return; }
    const companions = bindCompanionResidenceMission(runtimeSave, {
      ownerCreatedAt: runtimeSave.createdAt, missionId: selectedMission.id,
      encounterRun: runtimeSave.missionProgress[selectedMission.id].attempts, shipId: personalShipId, insertion: chosenInsertion,
    });
    if (!companions.accepted) { setToast(companions.message); return; }
    const tribunal = bindTribunalReparationDepartureV147(runtimeSave, arrival, run);
    const pursuitPassageV5 = consumeEnforcerClearanceV5(runtimeSave, enforcerDestinationV5, runId);
    if (!pursuitPassageV5.ok) { setToast(pursuitPassageV5.message); return; }
    if (!persistSocialProgress({ planetArrival: arrival, planetArrivalRun: run,
      ...(pursuitPassageV5.save.enforcerPursuitV5 !== runtimeSave.enforcerPursuitV5
        ? { enforcerPursuitV5: pursuitPassageV5.save.enforcerPursuitV5 } : {}),
      supportFacilitiesV2: supportDeparture.state,
      fieldSupplyV3: fieldSupplyDeparture.state,
      biomaskCampaignV2: biomaskDepartureV2.state,
      ...(cloakDebit ? { shipInsertionEnergy: cloakDebit.state } : {}),
      ...(binding?.changed ? { clanShipOperations: binding.state } : {}),
      ...(companions.changed ? { companionResidence: companions.state } : {}),
      ...(tribunal !== runtimeSave.tribunalV147 ? { tribunalV147: tribunal } : {}),
    })) {
      setToast('Le départ n’a pas été confirmé dans la campagne. Réessaie depuis le briefing.'); return;
    }
    arrivalStartupRef.current = true;
    setPendingHuntResult(null);
    missionSettlementRef.current = false;
    setLastResult(null);
    setLastRewardSummary(null);
    setSaveFailure(runtimeWrite.failure);
    setResumableHunt(null);
    setHuntResumePayload(null);
    setHuntRuntimeSave(runtimeSave);
    activeHuntWriteFailureRef.current =
      runtimeWrite.failure ?? clearResult.failure;
    activeHuntSessionRef.current = null;
    setSelectedShipId(personalShipId);
    void playSound("select");
    setNewGamePhase(null);
    setScreen("planet-arrival");
    if (runtimeSave.loadout.weaponIds.includes('recon-drone') && !supportDeparture.flight.lease.kind) {
      setToast('Départ sans éclaireur : le modèle équipé n’est pas préparé ou disponible au poste du clan.');
    }
  }, [checkEnforcerDepartureV5, hunterGauntlet.equippedId, insertionPlan, persistSocialProgress, playSound, resumableHunt, save, selectedMission, writeCampaignAfterMimicryV276]);

  const resumeActiveHunt = useCallback(() => {
    if (saveRef.current.reserveHuntV1?.active) { setScreen("reserve-command"); return; }
    if (!sessionAliveRef.current || blackGodStatusV162(saveRef.current) === "sacrificed" || exileChronicleClosedV1(saveRef.current)) return;
    const rescueRefusal = rescuePhysicalActivityRefusalR1EE(saveRef.current);
    if (rescueRefusal) { setToast(rescueRefusal); return; }
    if (!resumableHunt) return;
    const latest = loadActiveHuntSave();
    if (!latest.save || latest.save.runId !== resumableHunt.runId || latest.save.sequence !== resumableHunt.sequence) {
      setResumableHunt(latest.save);
      setToast("La reprise a changé dans une autre session. Vérifiez la nouvelle proposition avant de reprendre.");
      return;
    }
    const mission = MISSIONS.find(({ id }) => id === resumableHunt.missionId);
    const progress = mission ? save.missionProgress[mission.id] : null;
    const allowedDifficultyIds = DIFFICULTIES.filter(
      ({ id }) => id !== "elder" || save.storyCompleted,
    ).map(({ id }) => id);
    const compatibility =
      mission && progress
        ? checkActiveHuntCompatibility(resumableHunt, {
            ownerSaveCreatedAt: save.createdAt,
            encounterRun: progress.attempts,
            missionAvailable: progress.status !== "locked",
            allowedMissionIds: MISSIONS.map(({ id }) => id),
            allowedDifficultyIds,
          })
        : { compatible: false as const, reason: "mission" as const };
    const runtimeSave = compatibility.compatible
      ? normalizeHuntConfiguration(save, resumableHunt)
      : null;
    if (!mission || !compatibility.compatible || !runtimeSave) {
      if (offerUnreadableHuntRecoveryV2(resumableHunt, resumableHunt.configuration)) return;
      if (!retireArrivalRecovery(resumableHunt, true)) {
        setToast('Cette reprise est incompatible mais sa clôture n’a pas pu être confirmée. Les archives restent conservées.'); return;
      }
      clearHuntSession();
      setToast("Cette reprise de chasse n’est plus compatible.");
      return;
    }

    const biomaskResumeV2 = recordCampaignBiomaskCheckpointV2(saveRef.current, resumableHunt.configuration,
      resumableHunt.snapshot, resumableHunt.sequence);
    if (!biomaskResumeV2.ok) {
      offerUnreadableHuntRecoveryV2(resumableHunt, resumableHunt.configuration);
      setToast(biomaskResumeV2.message); return;
    }
    const claimed = claimActiveHuntSave(resumableHunt, createHuntRunId());
    if (!claimed.persisted || !claimed.save) {
      setResumableHunt(loadActiveHuntSave().save);
      setToast("Reprise non confirmée : elle a changé dans une autre session ou le stockage est indisponible.");
      return;
    }
    const resumed = claimed.save;
    const departureRunId = huntDepartureRunIdV5(runtimeSave, resumed);
    if (!departureRunId) {
      setResumableHunt(resumed); setToast("L’identité du départ ne correspond plus à cette reprise. Le checkpoint est conservé."); return;
    }
    if (biomaskResumeV2.state && !biomaskResumeV2.repeated &&
        !persistSocialProgress({ biomaskCampaignV2: biomaskResumeV2.state })) {
      setResumableHunt(resumed); setToast("La reprise est conservée. Confirme son état de biomask avant de retourner sur le terrain."); return;
    }
    setPendingHuntResult(null);
    missionSettlementRef.current = false;
    activeHuntWriteFailureRef.current = null;
    activeHuntSessionRef.current = {
      ownerSaveCreatedAt: resumed.ownerSaveCreatedAt,
      missionId: resumed.missionId,
      difficultyId: resumed.difficultyId as DifficultyId,
      encounterRun: resumed.encounterRun,
      runId: resumed.runId,
      departureRunId,
      sequence: resumed.sequence,
      startedAt: resumed.startedAt,
      configuration: resumed.configuration,
      lastPersisted: resumed,
      lastAttempted: resumed,
    };
    setSelectedMission(mission);
    setHuntRuntimeSave(runtimeSave);
    setHuntResumePayload({
      snapshot: resumed.snapshot,
      retryCheckpoint: resumed.retryCheckpoint,
      supportSortieV2: readCampaignHuntSupportFlightV2(runtimeSave, resumed.configuration).flight ?? undefined,
      fieldSupplyFlightV3: readCampaignFieldSupplyFlightV3(runtimeSave, resumed.configuration).flight ?? undefined,
      apprenticeTrialV5: inspectApprenticeTrialIntentV5(resumed.configuration.apprenticeTrialV5) ?? undefined,
      biomaskFlightV2: readCampaignBiomaskFlightV2(runtimeSave, resumed.configuration).flight ?? undefined,
      biomaskAppearanceV2: resumed.configuration.biomaskAppearanceV2 !== undefined ? runtimeSave.appearance : undefined,
      insertionPlan: normalizePlanetInsertionPlan(resumed.configuration.insertion) ?? undefined,
      insertionRunId: departureRunId,
      insertionShipId: isShipId(resumed.configuration.insertionShipId) ? resumed.configuration.insertionShipId : undefined,
      gauntletVariantId: resumeHuntGauntletV142(
        resumed.configuration,
        hunterGauntlet.equippedId,
        save.profile.rankId,
        save.gauntletV134?.claimedStudies??[],
      ),
    });
    void playSound("select");
    setScreen("mission");
  }, [clearHuntSession, hunterGauntlet.equippedId, offerUnreadableHuntRecoveryV2, persistSocialProgress, playSound, resumableHunt, retireArrivalRecovery, save]);

  useEffect(() => {
    if (!hydrated || arrivalStartupRef.current || !save.planetArrival) return;
    const timer = window.setTimeout(() => {
      if (arrivalStartupRef.current || !sessionAliveRef.current) return;
      arrivalStartupRef.current = true;
      const current = saveRef.current;
      // An older completed arrival must not replace the currently deployed
      // reserve manifest. Consume startup without deleting that history.
      if (current.reserveHuntV1?.active) return;
      if (blackGodStatusV162(current) === "sacrificed" || exileChronicleClosedV1(current)) return;
      const arrival = inspectPlanetArrival(current.planetArrival, current.createdAt).state;
      const run = inspectPlanetArrivalRun(current.planetArrivalRun, arrival).state;
      if (!arrival || !run) return;
      const fleet = loadShipProgression(current);
      const latest = loadActiveHuntSave();
      if (fleet.selectedShipId !== arrival.personalShipId || latest.failure) {
        setArchiveRecoveryIssue('L’arrivée ne correspond plus à la flotte ou les archives de chasse sont indisponibles. La progression reste conservée.'); return;
      }
      if (latest.save) {
        if (arrival.status !== 'complete' || !resumableHunt || latest.save.missionId !== arrival.missionId ||
            latest.save.encounterRun !== arrival.encounterRun) {
          setArchiveRecoveryIssue('Une autre chasse occupe ce départ. Les deux états restent protégés pour vérification.'); return;
        }
        startupResumeRef.current = true;
        resumeActiveHunt(); return;
      }
      setSelectedShipId(arrival.personalShipId);
      setSelectedMission(MISSIONS.find(item => item.id === arrival.missionId) ?? null);
      setHuntRuntimeSave(normalizeHuntConfiguration(current, run));
      setNewGamePhase(null);
      if (arrival.status === 'complete') mountArrivalHunt(arrival, run);
      else setScreen('planet-arrival');
    }, 0);
    return () => window.clearTimeout(timer);
  }, [hydrated, mountArrivalHunt, resumableHunt, resumeActiveHunt, save.planetArrival]);

  useEffect(() => {
    if (!hydrated || startupResumeRef.current || entry.location !== "mission") return;
    const timer = window.setTimeout(() => {
      if (startupResumeRef.current) return;
      startupResumeRef.current = true;
      if (saveRef.current.reserveHuntV1?.active) return;
      if (resumableHunt) resumeActiveHunt();
      else setCampaignSaveMessage("Le checkpoint de chasse n’est pas reprenable. Les archives sont conservées ; choisissez une autre sauvegarde depuis le menu.");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [entry.location, hydrated, resumableHunt, resumeActiveHunt]);

  const suspendActiveHunt = useCallback(
    (payload: HuntPersistencePayload) => {
      const sidecar = persistActiveHunt(payload);
      const failure = activeHuntWriteFailureRef.current;
      if (!sidecar) {
        setToast(
          failure
            ? "Sauvegarde locale indisponible : la chasse reste ouverte en pause."
            : "Aucune reprise valide : la chasse reste ouverte en pause.",
        );
        return;
      }
      activeHuntSessionRef.current = null;
      setHuntResumePayload(null);
      setHuntRuntimeSave(null);
      setSelectedMission(null);
      setResumableHunt(sidecar);
      setToast(
        failure
          ? "Chasse suspendue. Le dernier autosave valide reste disponible."
          : "Chasse suspendue. La reprise est conservée sur cet appareil.",
      );
      setScreen("title");
    },
    [persistActiveHunt],
  );

  const checkHuntSessionForSettlement = useCallback(() => {
    if (!sessionAliveRef.current) return false;
    const session = activeHuntSessionRef.current;
    if (!session) return false;
    const latest = reconcileHuntWrite();
    if (latest.failure === "read-failed" || latest.failure === "storage-unavailable") {
      activeHuntWriteFailureRef.current = latest.failure;
      setToast("Lecture des archives indisponible. Le résultat reste en attente de vérification sur cet écran.");
      return false;
    }
    const conflict = latest.save
      ? latest.save.runId !== session.runId || latest.save.sequence !== session.sequence
      : latest.failure === "future-version" || latest.failure === "invalid-save" ||
        (!latest.failure && session.lastPersisted !== null);
    if (!conflict) return true;
    // A superseded runtime must never settle rewards or retire its successor.
    setPendingHuntResult(null);
    activeHuntSessionRef.current = null;
    activeHuntWriteFailureRef.current = "stale-run";
    setHuntResumePayload(null);
    setHuntRuntimeSave(null);
    setSelectedMission(null);
    setResumableHunt(latest.save);
    setScreen("title");
    setToast("Cette chasse a été reprise ou modifiée ailleurs. Son ancienne session n’a pas remplacé la progression ; vérifiez la reprise actuelle.");
    return false;
  }, [reconcileHuntWrite]);

  const persistExplorationProgress = useCallback((progress: ExplorationProgress) => {
    // Discoveries remain in the native hunt while an earlier campaign write cannot be reconciled.
    if (reconcileMimicryAttemptV276()) return;
    if (pendingTrophyCommitRef.current) { setToast("Une sauvegarde de trophée attend sa confirmation ; les découvertes ne peuvent pas remplacer cette archive."); return; }
    if (!sessionAliveRef.current) return;
    const session = activeHuntSessionRef.current;
    if (!session || !isExplorationMission(session.missionId) || missionSettlementRef.current || pendingTerminalRunRef.current) return;
    const current = saveRef.current;
    const missionProgress = current.missionProgress[session.missionId];
    if (current.createdAt !== session.ownerSaveCreatedAt || !missionProgress ||
        missionProgress.attempts !== session.encounterRun || missionProgress.status === "locked") {
      setSaveFailure("save-conflict");
      return;
    }
    const exploration = mergeExplorationProgress(current.exploration, explorationForMission(session.missionId, progress));
    if (JSON.stringify(exploration) === JSON.stringify(current.exploration)) return;
    const next = { ...current, exploration };
    const failure = explorationWriteFailure(session, current, reconcileHuntWrite());
    if (failure) {
      // Transient storage failures retain discoveries in this tab. A superseded
      // owner/run must not inject its discoveries into the replacement campaign.
      if (failure === "read-failed" || failure === "storage-unavailable") {
        saveRef.current = next;
        setSave(next);
      }
      setSaveFailure(failure);
      return;
    }
    // Do not reload the campaign here: that would bless another tab's newer
    // bytes and defeat writeSaveWithStatus's optimistic concurrency check.
    const written = writeCampaignAfterMimicryV276(next);
    if (written.persisted || written.failure === "write-failed" ||
        written.failure === "read-failed" || written.failure === "storage-unavailable") {
      saveRef.current = written.save;
      setSave(written.save);
    }
    setSaveFailure(written.failure);
  }, [reconcileHuntWrite, writeCampaignAfterMimicryV276, reconcileMimicryAttemptV276]);

  const completeMission = useCallback(
    (result: MissionResult, returnToDeck = false) => {
      if (pendingTrophyCommitRef.current) { setToast("Un rite attend sa sauvegarde ; le résultat de chasse ne peut pas remplacer la campagne."); return; }
      // Runtime callbacks can race at a terminal frame. Settle this run once.
      if (!sessionAliveRef.current || missionSettlementRef.current) return;
      if (pendingSocialWriteRef.current && !persistSocialProgress({})) {
        setPendingHuntResult({ result, returnToDeck });
        setToast("Le résultat attend la confirmation du dernier état du biomask. Réessaie son enregistrement depuis cet écran.");
        return;
      }
      if (reconcileMimicryAttemptV276()) {
        setPendingHuntResult({ result, returnToDeck });
        setToast("Le résultat de chasse est conservé. Réessaie sa sauvegarde pour confirmer aussi les réglages des pièges.");
        return;
      }
      if (!checkHuntSessionForSettlement()) {
        if (activeHuntSessionRef.current) setPendingHuntResult({ result, returnToDeck });
        return;
      }
      const delivery=deliverHarvestV112(saveRef.current,result.specimensV112,result.toolUseIdsV112,huntCargoWasExtractedV1(result),result.missionId,result.harvestEncounterRunV112);
      if(!delivery.ok) {
        setPendingHuntResult({result,returnToDeck});setToast(delivery.reason);return;
      }
      const current = saveRef.current;
      const session = activeHuntSessionRef.current;
      if (!session || session.missionId !== result.missionId) return;
      const fieldSession = { ...session, runId: session.departureRunId ?? session.runId };
      const support = settleCampaignHuntSupportV2(current, session.configuration, result);
      if (!support.ok) {
        setPendingHuntResult({ result, returnToDeck });
        setToast(support.message); return;
      }
      const fieldSupply = settleCampaignFieldSupplyV3(current, session.configuration, result);
      if (!fieldSupply.ok) {
        setPendingHuntResult({ result, returnToDeck });
        setToast(fieldSupply.message); return;
      }
      const biomaskV2 = settleCampaignBiomaskV2(current, session.configuration, result, session.sequence + 1,
        { runId: session.runId, missionId: session.missionId, maskId: legacyHuntBiomaskIdentityV2(session.configuration) });
      if (!biomaskV2.ok) {
        setPendingHuntResult({ result, returnToDeck }); setToast(biomaskV2.message); return;
      }
      const settled = applyMissionResult(current, result);
      if (settled.missionProgress[result.missionId]?.attempts !== current.missionProgress[result.missionId]?.attempts + 1) {
        setPendingHuntResult({ result, returnToDeck });
        setToast("Le résultat ne correspond pas à la tentative active. La chasse et ses archives sont conservées.");
        return;
      }
      let next: SaveGame = { ...settled, planetArrival: null, planetArrivalRun: null,
        ...(support.state ? { supportFacilitiesV2: support.state } : {}),
        ...(fieldSupply.state ? { fieldSupplyV3: fieldSupply.state } : {}),
        ...(biomaskV2.state ? { biomaskCampaignV2: biomaskV2.state } : {}) };
      // An identified Guardian strike carries its exact arm; generic failure
      // after Second Wind remains a torso trauma and never invents limb loss.
      // The first guided hunt and the supervised youth campaign remain protected.
      const protectedMedicalEncounterV1 = !evaluateClanShipAccess(current).allowed ||
        result.missionId === "jungle-vey" && current.missionProgress["jungle-vey"].status !== "completed";
      const medicalV1 = settlePlayerProstheticsHuntV1(current.prostheticsV1, current.createdAt, result, fieldSession, {
        beforeAttempts: current.missionProgress[result.missionId].attempts,
        afterAttempts: settled.missionProgress[result.missionId].attempts, protectedEncounter: protectedMedicalEncounterV1,
      });
      if (!medicalV1.ok) {
        setPendingHuntResult({ result, returnToDeck });
        setToast("Le dossier de reconstruction doit être vérifié avant de clôturer cette chasse."); return;
      }
      if (medicalV1.state) next = { ...next, prostheticsV1: medicalV1.state };
      const runInsertion = normalizePlanetInsertionPlan(session?.configuration.insertion);
      if (runInsertion?.team === 'triad' && session) {
        const shipId = session.configuration.insertionShipId;
        const roster = isShipId(shipId) ? settleExpeditionOutcome(current.expeditionRoster, current.createdAt,
          fieldSession.runId, runInsertion, shipId, result.insertionOutcome) : null;
        if (!roster) {
          setPendingHuntResult({ result, returnToDeck });
          setToast('Le bilan de la triade doit être confirmé avant de clôturer cette chasse.'); return;
        }
        next = { ...next, expeditionRoster: roster };
      }
      const companions = settleCompanionResidenceMission(current, next, result, fieldSession);
      if (!companions.accepted) {
        setPendingHuntResult({ result, returnToDeck }); setToast(companions.message); return;
      }
      if (companions.changed) next = { ...next, companionResidence: companions.state };
      const apprenticeTrialV5 = settleApprenticeTrialV5(current, next, result, fieldSession);
      if (apprenticeTrialV5 && !apprenticeTrialV5.ok) {
        setPendingHuntResult({ result, returnToDeck }); setToast(apprenticeTrialV5.message); return;
      }
      if (apprenticeTrialV5?.ok) next = { ...next, apprenticeMentorshipV2: apprenticeTrialV5.state };
      if (current.clanShipOperations && session) {
        const settlement = settleClanShipMission(current.clanShipOperations, current, next, result, fieldSession);
        const reward = settlement.clanMarksReward;
        if (!settlement.accepted) {
          setPendingHuntResult({ result, returnToDeck });
          setToast(settlement.message); return;
        }
        if (!Number.isSafeInteger(reward) || reward < 0 || (reward > 0 && (!settlement.changed ||
            !Number.isSafeInteger(next.profile.clanMarks) || next.profile.clanMarks < 0 ||
            next.profile.clanMarks > Number.MAX_SAFE_INTEGER - reward))) {
          setPendingHuntResult({ result, returnToDeck });
          setToast('Le résultat reste en attente : le solde ne permet pas de confirmer la récompense du clan.'); return;
        }
        if (settlement.changed) {
          next = { ...next, clanShipOperations: settlement.state,
            ...(reward > 0 ? { profile: { ...next.profile, clanMarks: next.profile.clanMarks + reward } } : {}) };
        }
      }
      // The tribunal accepts only this bound departure's actual, settled return.
      if (session) next = settleTribunalReparationHuntV147(current, next, result, fieldSession);
      setPendingHuntResult(null);
      missionSettlementRef.current = true;
      const written = writeCampaignAfterMimicryV276(next);
      saveRef.current = written.save;
      setSave(written.save);
      setSaveFailure(written.failure);
      // Commit campaign rewards before retiring the recoverable hunt.
      if (written.persisted) {
        clearHuntSession();
      } else {
        pendingTerminalRunRef.current = activeHuntSessionRef.current?.runId ?? null;
        pendingTerminalWriteAttemptRef.current = written.failure === "write-failed" ? written : null;
        activeHuntSessionRef.current = null;
        setHuntResumePayload(null);
        setHuntRuntimeSave(null);
        setResumableHunt(null);
      }
      // A new serious wound deserves a visible handoff to the physical care
      // station even when the hunter abandons. Ordinary returns keep their route.
      if (returnToDeck && medicalV1.reason !== "recorded") {
        setLastResult(null);
        setLastRewardSummary(null);
        setSelectedMission(null);
        setScreen("deck");
        void playSound("ui");
        return;
      }
      setLastMedicalReturnRunIdV1(fieldSession.runId);
      setLastResult(result);
      setLastRewardSummary({
        honor: next.profile.honor - current.profile.honor,
        clanMarks: next.profile.clanMarks - current.profile.clanMarks,
      });
      setScreen(
        result.outcome === "success" &&
          !current.storyCompleted &&
          next.storyCompleted
          ? "ending"
          : "debrief",
      );
      void playSound(result.outcome === "success" ? "victory" : "defeat");
    },
    [checkHuntSessionForSettlement, clearHuntSession, persistSocialProgress, playSound, writeCampaignAfterMimicryV276, reconcileMimicryAttemptV276],
  );

  const updateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      const current=saveRef.current;
      persist({
        ...current,
        settings: {
          ...current.settings,
          ...patch,
        },
      });
    },
    [persist],
  );

  const selectArmor = useCallback(
    (armorId: ArmorId) => {
      if (!save.inventory.unlockedArmorIds.includes(armorId)) return;
      setSelectedCatalogueEntryId(null);
      persist({
        ...save,
        loadout: { ...save.loadout, armorId },
        appearance: { ...save.appearance, presetId: "custom" },
      });
      void playSound("select");
    },
    [persist, playSound, save],
  );

  const selectWeapon = useCallback(
    (weaponId: WeaponId) => {
      if (!save.inventory.unlockedWeaponIds.includes(weaponId)) return;
      setSelectedCatalogueEntryId(null);
      const secondary =
        weaponId === "wristblades"
          ? save.loadout.weaponIds.find((id) => id !== "wristblades") ??
            "combistick"
          : weaponId;
      persist({
        ...save,
        loadout: {
          ...save.loadout,
          weaponIds: ["wristblades", secondary],
        },
        appearance: { ...save.appearance, presetId: "custom" },
      });
      void playSound("select");
    },
    [persist, playSound, save],
  );

  const selectProducedArsenal = useCallback((modelId: string): boolean => {
    if (!sessionAliveRef.current || screen !== "armory" || settingsOpen ||
      campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue ||
      !!pendingTrophyCommitRef.current || !!pendingSocialWriteRef.current ||
      !!pendingTerminalRunRef.current || !!nurseryWriteAttemptRef.current) return false;
    const choice = equipProducedArsenal(saveRef.current, modelId);
    if (!choice.ok) {
      setToast(choice.failure === "capacity-exceeded"
        ? "Cette combinaison dépasse l’emport de l’armure. Choisis une armure plus adaptée ou un équipement plus léger."
        : choice.failure === "locked" ? "Cette famille d’armes n’est pas encore débloquée."
          : choice.failure === "era-unavailable" ? "Les modèles Badlands attendent l’âge lointain confirmé par tes voyages."
          : "Ce modèle n’est plus disponible dans l’arsenal.");
      return false;
    }
    const result = commitHunterCustomizationV146({
      current: saveRef.current,
      expectedOwnerCreatedAt: entry.ownerCreatedAt,
      apply: current => { const selection = equipProducedArsenal(current, modelId); return selection.ok ? selection.save : null; },
      write: next => writeCampaignAfterMimicryV276(next),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner),
    });
    if (!result.ok) {
      if (result.failure !== "refused") setSaveFailure(result.failure);
      setToast("L’équipement n’a pas pu être enregistré. Vérifie la sauvegarde, puis réessaie.");
      return false;
    }
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(null);
    setSelectedCatalogueEntryId(null);
    setToast(`${producedArsenalById(modelId)?.label ?? "Équipement"} équipé et enregistré.`);
    void playSound("select");
    return true;
  }, [screen, settingsOpen, campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue,
    entry.ownerCreatedAt, playSound, writeCampaignAfterMimicryV276]);

  const selectGear = useCallback(
    (gearId: GearId) => {
      if (!save.inventory.unlockedGearIds.includes(gearId)) return;
      setSelectedCatalogueEntryId(null);
      const other =
        save.loadout.gearIds.find((id) => id !== gearId) ?? "motion-sensor";
      persist({
        ...save,
        loadout: {
          ...save.loadout,
          gearIds: [gearId, other],
        },
        appearance: { ...save.appearance, presetId: "custom" },
      });
      void playSound("select");
    },
    [persist, playSound, save],
  );

  const purchasePermanentFieldTool = useCallback((id: string) => {
    const current = saveRef.current;
    const result = purchaseFieldToolV111(current, id);
    if (!result.ok) {
      setToast(result.quote.failure === "already-owned"
        ? "Cet outil de terrain est déjà acquis."
        : result.quote.failure === "insufficient-clan-marks"
          ? `Cet outil requiert ${result.quote.cost ?? 0} marques du clan.`
          : "Échange indisponible : vérifie l’outil et le solde du clan.");
      return;
    }
    if (!persistSocialProgress({profile: result.save.profile, inventory: result.save.inventory})) {
      setToast("Échange non confirmé : aucun outil accordé. Réessaie son enregistrement avant de poursuivre.");
      return;
    }
    setToast(`Outil de dépeçage acquis pour ${result.spentClanMarks} marques du clan.`);
    void playSound("select");
  }, [persistSocialProgress, playSound]);

  const readFieldToolPostV2=useCallback((current:SaveGame):FieldToolPostV2|null=>{
    if(!sessionAliveRef.current||current.createdAt!==entry.ownerCreatedAt||newGamePhase||
      !(screen==="armory"||screen==="customization"))return null;
    const personal=hubLocation==="deck"&&stationReturnScreen==="deck";
    const fleet=personal?loadShipProgression(current):null;
    if(personal&&fleet?.selectedShipId!==selectedShipId)return null;
    return fieldToolPostPresenceV2(current,{
      site:hubLocation==="homeworld"&&stationReturnScreen==="homeworld"?"homeworld":
        hubLocation==="deck"&&stationReturnScreen==="deck"?"personal":"remote",
      selectedShipId:fleet?.selectedShipId??"",
      observation:biomaskWorkshopObserverRefV2.current?.()??null,
    });
  },[entry.ownerCreatedAt,hubLocation,newGamePhase,screen,selectedShipId,stationReturnScreen]);
  const displayedFieldToolPostV2=fieldToolPostDisplayV2?.ownerCreatedAt===save.createdAt
    ?fieldToolPostDisplayV2.post:null;

  const performConservationActionV112=useCallback((action:ConservationPanelActionV112,id:string)=>{
    if(settingsOpen||archiveTransferBusy||archiveRecoveryIssue||campaignSaveBusy||!(screen==="armory"||screen==="trophies"))
      return {ok:false,message:"Atelier suspendu : reprenez le poste actif avant de travailler."};
    const current=saveRef.current;
    if(current.createdAt!==entry.ownerCreatedAt)return {ok:false,message:"Cette campagne a changé de propriétaire."};
    if(action==="forge-tool" || action.startsWith("tool-service-")) {
      const hunt=loadActiveHuntSave();
      if(activeHuntSessionRef.current || hunt.failure || hunt.save?.ownerSaveCreatedAt===current.createdAt)
        return {ok:false,message:"Termine et enregistre la chasse engagée avant de déposer ou reprendre cet outil."};
    }
    const post=action==="forge-tool"||action.startsWith("tool-service-")?readFieldToolPostV2(current):null;
    const context={atForge:screen==="armory"&&!!post,post};
    const result=action.startsWith("tool-service-")?actFieldToolServiceV1(current,action,id,context):
      action==="start"?startConservationV112(current,id):
      action==="work"?workConservationV112(current,id):
      action==="pause"?pauseConservationV112(current,id):
      action==="resume"?resumeConservationV112(current,id):
      action==="archive"?archiveMountedSpecimenV112(current,id):
      action==="forge-tool"?forgeReinforcedFieldToolV1(current,id,context):
      repairFieldToolV112(current);
    if(!result.ok)return {ok:false,message:result.message};
    if(!persistSocialProgress({profile:result.save.profile,inventory:result.save.inventory}))
      return {ok:false,message:"Travail non confirmé : aucun succès annoncé. Réessayez le même geste pour récupérer son enregistrement."};
    return {ok:true,message:result.message};
  },[archiveRecoveryIssue,archiveTransferBusy,campaignSaveBusy,entry.ownerCreatedAt,persistSocialProgress,readFieldToolPostV2,screen,settingsOpen]);

  const purchaseEquipmentUpgrade = useCallback(
    (request: UpgradePurchaseRequest) => {
      const current = saveRef.current;
      if (screen !== "armory" || settingsOpen || campaignSaveBusy ||
          archiveTransferBusy || archiveRecoveryIssue || nurseryWriteAttemptRef.current ||
          current.createdAt !== entry.ownerCreatedAt) return;

      const itemName =
        request.domain === "weapon"
          ? WEAPONS.find(({ id }) => id === request.id)?.name
          : request.domain === "gear"
            ? GEAR.find(({ id }) => id === request.id)?.name
            : ARMORS.find(({ id }) => id === request.id)?.name;
      const label = itemName ?? "Équipement";

      const displayedQuote = quoteUpgrade(save, request);
      const result = purchaseUpgrade(current, request);
      if (result.quote.nextLevel !== displayedQuote.nextLevel || result.quote.cost !== displayedQuote.cost) {
        setToast("L’estimation du forgeron a changé. Vérifie le niveau et le coût avant de confirmer.");
        return;
      }
      if (!result.ok || result.newLevel === null) {
        const { failure, cost } = result.quote;
        setToast(failure === "max-level"
          ? `${label} est déjà au niveau maximum.`
          : failure === "insufficient-clan-marks"
            ? `${label} requiert ${cost ?? 0} marques du clan.`
            : `${label} doit être déverrouillé avant son amélioration.`);
        return;
      }

      if (!persistSocialProgress({ profile: result.save.profile, inventory: result.save.inventory })) {
        setToast("Amélioration non confirmée. Vérifie la sauvegarde et réessaie le même échange.");
        return;
      }
      setToast(
        `${label} · niveau ${result.newLevel}/2 acquis pour ${result.spentClanMarks} marques.`,
      );
      void playSound("select");
    },
    [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt,
      persistSocialProgress, playSound, save, screen, settingsOpen],
  );

  /** Honour, materials and the mounted piece leave in one durable write, or nothing does. */
  const forgeWeaponPieceV1 = useCallback((weaponId: WeaponId, branch: CraftBranchV1, step: 1 | 2): { ok: boolean; message: string } => {
    const current = saveRef.current;
    if (screen !== "armory" || settingsOpen || campaignSaveBusy || archiveTransferBusy || archiveRecoveryIssue ||
        nurseryWriteAttemptRef.current || current.createdAt !== entry.ownerCreatedAt)
      return { ok: false, message: "La forge attend la fin de l’enregistrement en cours." };
    const result = forgeWeaponCraftV1(current, weaponId, branch, step);
    if (!result.ok) return { ok: false, message: "Le devis a changé : relis le coût avant de confirmer." };
    if (!persistSocialProgress({ profile: result.save.profile, inventory: result.save.inventory }))
      return { ok: false, message: "Pièce non confirmée. Vérifie la sauvegarde et réessaie le même geste." };
    void playSound("select");
    return { ok: true, message: `« ${result.quote.rung?.name} » : pièce montée pour ${result.quote.honor} honneur.` };
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, persistSocialProgress, playSound, screen, settingsOpen]);

  const commitChromaticsV113 = useCallback((draft: HunterChromaticsV113): boolean => {
    if (!sessionAliveRef.current || screen !== "customization" || settingsOpen ||
      campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue ||
      !!pendingTrophyCommitRef.current || !!pendingSocialWriteRef.current ||
      !!pendingTerminalRunRef.current) return false;
    // persist() publishes its candidate in memory even on a failed write.
    // This cosmetic path must preserve the last durable appearance instead.
    const result = commitHunterChromaticsV116({
      current: saveRef.current,
      expectedOwnerCreatedAt: entry.ownerCreatedAt,
      draft,
      write: next => writeCampaignAfterMimicryV276(next),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner),
    });
    if (!result.ok) {
      setSaveFailure(result.failure);
      setToast("Palette non confirmée (" + result.failure +
        "). Aucun changement permanent annoncé. Vérifie ta sauvegarde avant de réessayer.");
      return false;
    }
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(null);
    setSelectedCatalogueEntryId(null);
    setToast(result.recovered
      ? "Palette récupérée à partir des octets exacts de cette campagne."
      : "Teintes et matières enregistrées dans la campagne.");
    void playSound("select");
    return true;
  }, [screen, settingsOpen, campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue,
      entry.ownerCreatedAt, playSound, writeCampaignAfterMimicryV276]);

  /** V146: per-piece colours, outfits, clan palette and repairs share one durable write path. */
  const commitCustomizationV146 = useCallback((apply: CustomizationApplyV146, confirmation: string): boolean => {
    if (!sessionAliveRef.current || screen !== "customization" || settingsOpen ||
      campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue ||
      !!pendingTrophyCommitRef.current || !!pendingSocialWriteRef.current ||
      !!pendingTerminalRunRef.current) return false;
    const result = commitHunterCustomizationV146({
      current: saveRef.current,
      expectedOwnerCreatedAt: entry.ownerCreatedAt,
      apply,
      write: next => writeCampaignAfterMimicryV276(next),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner),
    });
    if (!result.ok) {
      if (result.failure !== "refused") setSaveFailure(result.failure);
      setToast(result.failure === "refused"
        ? "Changement refusé (matériaux insuffisants ou tenue invalide)."
        : "Personnalisation non confirmée (" + result.failure + "). Aucun changement permanent annoncé.");
      return false;
    }
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(null);
    setToast(confirmation);
    void playSound("select");
    return true;
  }, [screen, settingsOpen, campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue,
      entry.ownerCreatedAt, playSound, writeCampaignAfterMimicryV276]);


  const updateAppearance = useCallback(
    <Key extends keyof HunterAppearance>(
      key: Key,
      value: HunterAppearance[Key],
    ) => {
      if (key === "skinId") {
        const tone = SKIN_OPTIONS.find(option => option.id === value);
        if (tone && commitCustomizationV146(current => ({
          ...current,
          appearance: appearanceWithSkinTone(current.appearance, tone.id),
        }), "Teinte de peau enregistrée.")) setSelectedCatalogueEntryId(null);
        return;
      }
      const appearance: HunterAppearance = {
        ...save.appearance,
        [key]: value,
      };
      // Persist this class identity BEFORE the preset becomes "custom";
      // changing even a dread color must not lock an Alpha/Samurai out.
      const maskOwnerOrigin = maskOriginForCustomizationV135(save.appearance);
      if (key !== "presetId") appearance.presetId = "custom";
      // A standard swatch deliberately clears only the custom override of its channel.
      const baseChromatics = normalizeHunterChromaticsV113(appearance.chromaticsV113);
      if (key !== "presetId") {
        baseChromatics.maskOriginId = maskOwnerOrigin;
        appearance.chromaticsV113 = baseChromatics;
      }
      if (key === "dreadTintId") appearance.chromaticsV113 = { ...baseChromatics, dreadHex: null, dreadMaterialId: null };
      if (key === "armorTintId") appearance.chromaticsV113 = { ...baseChromatics, armorHex: null, armorMaterialId: null };
      setSelectedCatalogueEntryId(null);
      persist({
        ...save,
        appearance,
      });
      void playSound("select");
    },
    [commitCustomizationV146, persist, playSound, save],
  );

  const equipBiomask = useCallback((biomaskId: BiomaskId | null) => {
    if (nurseryWriteAttemptRef.current) return;
    const committed = commitCustomizationV146(current => ({
      ...current,
      appearance: {
        ...current.appearance,
        presetId: "custom",
        biomaskId,
        chromaticsV113: {
          ...normalizeHunterChromaticsV113(current.appearance.chromaticsV113),
          maskOriginId: maskOriginForCustomizationV135(current.appearance),
        },
      },
    }), biomaskId === null ? "Biomask retiré." : "Biomask équipé.");
    if (!committed) return;
    setSelectedCatalogueEntryId(null);
    setPreviewMaskWorn(hunterAppearanceHasMask(saveRef.current.appearance));
  }, [commitCustomizationV146]);

  const confirmHunterLook = useCallback((appearance: HunterAppearance, field: HunterLookField) => {
    if (field === "biomaskId") {
      equipBiomask(appearance.biomaskId);
    } else if (field === "skinId") {
      updateAppearance(field, appearance.skinId);
    } else if (commitCustomizationV146(current => ({
      ...current,
      appearance: applyHunterLookChoice(current.appearance, field, appearance[field]),
    }), "Apparence enregistrée.")) {
      setSelectedCatalogueEntryId(null);
      if (field === "userVariant" || field === "biomaskFitsV1") {
        setPreviewMaskWorn(hunterAppearanceHasMask(saveRef.current.appearance));
        if (field === "biomaskFitsV1") {
          setPreviewBiomaskInspectionV1(true);
          setPreviewAiming(false);
          setPreviewViewV180(current => current === "rear" ? "right" : current);
        }
      }
    }
  }, [commitCustomizationV146, equipBiomask, updateAppearance]);

  /** V147: trophy usages reuse the owner-bound durable write of V146 (nothing is announced before it is confirmed). */
  const commitTrophyUsageV147 = useCallback((action: TrophyUsageActionV147, confirmation: string): boolean => {
    if (reconcileMimicryAttemptV276()) return false;
    if (!sessionAliveRef.current || screen !== "trophies" || settingsOpen ||
      campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue ||
      !!pendingTrophyCommitRef.current || !!pendingSocialWriteRef.current ||
      !!pendingTerminalRunRef.current) return false;
    const current = saveRef.current;
    if (action.kind === "style-display") {
      if (!gameFocusedV89 || !atPersonalTrophyHall || trophyWorkshop || resumableHunt || activeHuntSessionRef.current) return false;
      const snapshot = loadSaveWithStatus();
      const storedPlacement = snapshot.save.trophyUsagesV147?.assignments[action.trophyId];
      const openPlacement = current.trophyUsagesV147?.assignments[action.trophyId];
      if (snapshot.source !== "primary" || snapshot.save.createdAt !== current.createdAt || snapshot.save.updatedAt !== current.updatedAt ||
          JSON.stringify(storedPlacement) !== JSON.stringify(openPlacement)) {
        setToast("La campagne a changé. Recharge-la avant de modifier la présentation.");
        return false;
      }
    }
    const result = commitHunterCustomizationV146({
      current,
      expectedOwnerCreatedAt: entry.ownerCreatedAt,
      apply: candidate => applyTrophyUsageV147(candidate, action, undefined, {
        atPersonalTrophyHall,
        personalShipDisplayVisible: action.kind === "style-display" &&
          personalShipTrophyExhibitsV147(candidate).some(exhibit => exhibit.id === action.trophyId),
      }),
      write: next => writeCampaignAfterMimicryV276(next),
      reconcile: (attempt, owner) => reconcileSaveWrite(attempt, owner),
    });
    if (!result.ok) {
      if (result.failure !== "refused") setSaveFailure(result.failure);
      setToast(result.failure === "refused"
        ? "Usage refusé : vérifiez l’état du trophée."
        : "Usage du trophée non confirmé (" + result.failure + "). Aucun changement permanent annoncé.");
      return false;
    }
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(null);
    setToast(confirmation);
    void playSound("select");
    return true;
  }, [screen, settingsOpen, campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue,
      entry.ownerCreatedAt, playSound, atPersonalTrophyHall, gameFocusedV89, trophyWorkshop, resumableHunt, writeCampaignAfterMimicryV276, reconcileMimicryAttemptV276]);

  const refitTrophyHall = useCallback((command: Extract<MobilityCommand, { type: "refit-trophy-hall" }>) => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "trophies" ||
      !atPersonalTrophyHall || !gameFocusedV89 || settingsOpen || trophyWorkshop || campaignSaveBusy ||
      archiveTransferBusy || archiveRecoveryIssue || resumableHunt || activeHuntSessionRef.current ||
      current.mountRidesV156?.active || pendingTrophyCommitRef.current || pendingTerminalRunRef.current) return;
    // Repeating the same action lets persistSocialProgress reconcile an uncertain write.
    const result = actMobility(current, command, { atPersonalTrophyHall });
    if (!result.accepted || !result.state) {
      setToast(result.message);
      return;
    }
    if (!persistSocialProgress({ mobilityV1: result.state, profile: { ...current.profile, clanMarks: result.clanMarks } })) {
      setToast("Écriture non confirmée. Vérifie l’estimation et reprends la confirmation.");
      return;
    }
    setToast(result.message);
    void playSound("select");
  }, [entry.ownerCreatedAt, screen, atPersonalTrophyHall, gameFocusedV89, settingsOpen, trophyWorkshop,
    campaignSaveBusy, archiveTransferBusy, archiveRecoveryIssue, resumableHunt, persistSocialProgress, playSound]);

  const applyShipLoadout = useCallback(
    (loadout: Loadout, appearance: HunterAppearance) => {
      setSelectedCatalogueEntryId(null);
      const persisted = persist({ ...save, loadout, appearance: preserveBiomaskFitsV1(save.appearance, appearance) });
      setPreviewMaskWorn(hunterAppearanceHasMask(persisted.appearance));
      setToast(
        persisted.appearance.presetId === appearance.presetId
          ? "Configuration de chasse chargée."
          : "Configuration chargée comme chasseur personnalisé.",
      );
      void playSound("select");
    },
    [persist, playSound, save],
  );

  const selectHunterPreset = useCallback(
    (presetId: HunterLorePresetId) => {
      const preset = HUNTER_PRESETS.find((entry) => entry.id === presetId);
      if (!preset) return;
      const { appearance, loadout } = hunterPresetSelection(presetId,
        preserveBiomaskFitsV1(save.appearance, appearanceForPreset(presetId)), save);

      setSelectedCatalogueEntryId(null);
      const persisted = persist({
        ...save,
        appearance,
        loadout,
      });
      setPreviewMaskWorn(hunterAppearanceHasMask(appearance));
      const exactKit =
        persisted.loadout.armorId === loadout.armorId &&
        loadout.weaponIds.every((id) =>
          persisted.loadout.weaponIds.includes(id),
        ) &&
        loadout.gearIds.every((id) => persisted.loadout.gearIds.includes(id));
      setToast(
        exactKit
          ? `${preset.name} · configuration ${preset.year} chargée.`
          : `${preset.name} · apparence chargée, équipement verrouillé remplacé.`,
      );
      void playSound("select");
    },
    [persist, playSound, save],
  );

  const selectCatalogueHunter = useCallback(
    (
      entry: CatalogueYautjaEntry,
      selection: CataloguePlayableSelection,
    ) => {
      if (typeof selection === "string") {
        selectHunterPreset(selection);
        setSelectedCatalogueEntryId(entry.id);
        return;
      }
      setSelectedCatalogueEntryId(entry.id);
      const appearance: HunterAppearance = preserveBiomaskFitsV1(save.appearance, {
        ...selection,
        laserColorId: save.appearance.laserColorId ?? "crimson",
        trophyAdornmentId:
          selection.trophyAdornmentId === "skull-spine" &&
          save.trophies.length === 0
            ? "none"
            : selection.trophyAdornmentId,
      });
      const referencePresetId = referencePresetForCatalogueEntry(entry);
      const referencePreset = HUNTER_PRESET_BY_ID[referencePresetId];
      // Reconstructed appearances borrow a visual reference only. They are not
      // the named hunter selected by the preset branch above.
      const referenceLoadout = loadoutForPreset(referencePresetId);
      const persisted = persist({
        ...save,
        appearance,
        loadout: referenceLoadout,
      });
      setPreviewMaskWorn(hunterAppearanceHasMask(appearance));
      const exactKit =
        persisted.loadout.armorId === referenceLoadout.armorId &&
        referenceLoadout.weaponIds.every((id) =>
          persisted.loadout.weaponIds.includes(id),
        ) &&
        referenceLoadout.gearIds.every((id) =>
          persisted.loadout.gearIds.includes(id),
        );
      setToast(
        exactKit
          ? `${entry.name} · reconstruction guidée par ${referencePreset.name} (archive ${entry.id}).`
          : `${entry.name} · apparence reconstruite; arsenal verrouillé remplacé sans déblocage.`,
      );
      void playSound("select");
    },
    [persist, playSound, save, selectHunterPreset],
  );

  const retryTrophyWorkshopSave = useCallback(() => {
    if (reconcileMimicryAttemptV276()) return;
    const receipt = pendingTrophyCommitRef.current;
    if (!receipt || !sessionAliveRef.current) return;
    const allowed = !archiveTransferBusy && !archiveRecoveryIssue && !campaignOperationRef.current &&
      !nurseryWriteAttemptRef.current && !pendingSocialWriteRef.current &&
      !pendingTerminalRunRef.current && !activeHuntSessionRef.current;
    const outcome = receipt.run(saveRef.current, allowed);
    if (outcome.status === "ignored") return;
    if (outcome.status === "pending") {
      setSaveFailure(outcome.failure);
      setToast("Rite accompli, sauvegarde non confirmée. Le résultat est conservé ; réessayez sans rejouer la séquence.");
      return;
    }
    // Only a confirmed write (or exact readback reconciliation) becomes live.
    saveRef.current = outcome.save; setSave(outcome.save); setSaveFailure(null);
    trophyRecovery.confirmed(receipt);
    pendingTrophyCommitRef.current = null; setPendingTrophyCommit(null);
    setTrophyWorkshop(null);
    setToast(`${receipt.target.trophyName} · ${receipt.target.action} enregistré, grade ${receipt.grade}.`);
    void playSound("trophy");
  }, [archiveTransferBusy, archiveRecoveryIssue, playSound, trophyRecovery, reconcileMimicryAttemptV276]);

  const completeTrophyWorkshop = useCallback((result: TrophyWorkshopResult) => {
    if (!sessionAliveRef.current || !trophyRecovery.isIdle() || !trophyWorkshop || pendingTrophyCommitRef.current) return;
    const receipt = createTrophyWorkshopCommitV94(saveRef.current, trophyWorkshop, result);
    if (!receipt) { setToast("Résultat d’atelier invalide ou prérequis absent. Aucune progression accordée."); return; }
    // Publish before attempting the write: reentrant completion cannot replay it.
    pendingTrophyCommitRef.current = receipt; setPendingTrophyCommit(receipt);
    trophyRecovery.backup(receipt);
    retryTrophyWorkshopSave();
  }, [trophyWorkshop, retryTrophyWorkshopSave, trophyRecovery]);

  const resetProgress = useCallback(() => {
    if (planetaryWriteStateRefV1.current.pending) { setToast('Confirme la sauvegarde planétaire en attente avant de réinitialiser la campagne.'); return; }
    if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") { setToast("Clôture le retour de l’expédition de capture avant de remplacer la campagne."); return; }
    if (reserveCapturePendingUpdateRefV1.current !== null) { setToast("Confirme l’enregistrement de la capture avant de remplacer la campagne."); return; }
    if (pendingTrophyCommitRef.current) { setToast("La réinitialisation est bloquée tant que le rite attend sa sauvegarde. Confirmez-le ou exportez le résultat avant de quitter."); return; }
    if (!sessionAliveRef.current) return;
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    const previousOwnerSaveCreatedAt = saveRef.current.createdAt;
    const fresh = defaultSave();
    const written = replaceSaveWithStatus(fresh);
    setSaveFailure(written.failure);
    if (!written.persisted || written.failure) {
      setToast("Réinitialisation non confirmée. Gardez cette session ouverte et exportez la campagne avant de réessayer.");
      return;
    }
    mimicryWriteAttemptRefV276.current = null;
    resetPlanetaryRuntimeV1(written.save);
    const shipReset = resetShipProgressionWithStatus(written.save);
    arrivalStartupRef.current = false;
    arrivalMountedRunRef.current = null;
    setSelectedShipId(shipReset.state.selectedShipId);
    const huntReset = clearActiveHuntSave();
    const pitReset = clearPitSave(previousOwnerSaveCreatedAt);
    const pitReplayReset = clearPitReplayArchive({
      ownerSaveCreatedAt: previousOwnerSaveCreatedAt,
    });
    clearHuntSession();
    pendingTerminalRunRef.current = null;
    pendingTerminalWriteAttemptRef.current = null;
    setPendingHuntResult(null);
    saveRef.current = written.save;
    setSave(written.save);
    setSaveLoadIssue(null);
    setResetArmed(false);
    setSettingsOpen(false);
    setSelectedMission(null);
    setLastResult(null);
    setLastRewardSummary(null);
    setLastPitReplay(null);
    setPitUnlockedCosmeticIds([]);
    setPitCircuitRuns({});
    setPitDescentRuns({});
    setScreen("title");
    setToast(shipReset.persisted && huntReset.cleared && pitReset.cleared && pitReplayReset.cleared
      ? "Archives de chasse et du PIT réinitialisées."
      : "Campagne réinitialisée. Le nettoyage des archives annexes n’est pas confirmé ; les données d’un autre profil sont ignorées.");
  }, [clearHuntSession, resetArmed, resetPlanetaryRuntimeV1]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else setToast("Le plein écran n’est pas disponible sur cet appareil.");
    } catch { setToast("Le plein écran a été refusé par cet appareil."); }
  }, []);

  const exportCampaign = useCallback(() => {
    try {
      const blob = new Blob([exportSave(pendingTrophyCommitRef.current?.candidate() ?? save)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `yautja-campagne-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setSaveTransferMessage(pendingTrophyCommitRef.current
        ? "Export de la campagne incluant le résultat d’atelier non confirmé préparé. Cet export ne confirme pas son enregistrement local et n’inclut pas les annexes du vaisseau ou THE PIT."
        : nurseryWriteAttemptRef.current
        ? "Export de la dernière progression confirmée préparé. L’action de jeunesse encore en attente n’y figure pas : gardez la scène ouverte et utilisez Reprendre pour confirmer son enregistrement. La chasse active, les configurations du vaisseau et THE PIT ne sont pas inclus.":
          "Export de la campagne préparé. La chasse active, les configurations du vaisseau et les données THE PIT ne sont pas incluses.");
    } catch { setSaveTransferMessage("Impossible de préparer cet export. Les archives locales restent intactes."); }
  }, [save]);

  const downloadArchiveFile = useCallback((serialized: string, filename: string) => {
    const url = URL.createObjectURL(new Blob([serialized], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = filename; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const exportComplete = useCallback(async () => {
    if (pendingTrophyCommitRef.current) { setSaveTransferMessage("Archive intégrale différée : elle n’inclurait pas le rite non confirmé. Exportez d’abord la campagne légère avec son résultat, puis réessayez la sauvegarde."); return; }
    if (archiveTransferBusy) return;
    setArchiveTransferBusy(true);
    try {
      const locked = await withArchiveTransferLock(() => createCompleteArchive(saveRef.current, window.localStorage));
      if (!locked.acquired) throw new Error(locked.reason);
      const result = locked.value;
      const hunt = result.archive.attachments.activeHunt;
      if (hunt && !(await import("./HuntCanvas")).isRestorableHuntArchive(hunt.snapshot, hunt.retryCheckpoint)) {
        throw new Error("Le checkpoint suspendu est illisible. Exportez la campagne légère pour la conserver.");
      }
      if (!await isRestorableEnforcerCampaignV5(result.archive.campaign)) {
        throw new Error("Le point de reprise de l’interception est illisible. Exportez la campagne légère pour conserver les données.");
      }
      downloadArchiveFile(result.serialized, `yautja-integrale-${new Date().toISOString().slice(0, 10)}.json`);
      setSaveTransferMessage("Archive intégrale préparée depuis les données enregistrées. " + result.warnings.join(" "));
    } catch (error) {
      setSaveTransferMessage(error instanceof Error ? error.message : "Impossible de préparer l’archive intégrale. Les données locales restent intactes.");
    } finally { setArchiveTransferBusy(false); }
  }, [archiveTransferBusy, downloadArchiveFile]);

  const readArchiveFile = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (planetaryWriteStateRefV1.current.pending) { setSaveTransferMessage('Confirme la sauvegarde planétaire en attente avant de préparer un import.'); return; }
    if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") { setSaveTransferMessage("L’expédition de capture conserve son point de reprise. Clôture son retour avant un import."); return; }
    if (reserveCapturePendingUpdateRefV1.current !== null) { setSaveTransferMessage("Confirme l’enregistrement de la capture avant de préparer un import."); return; }
    if (pendingTrophyCommitRef.current) { setSaveTransferMessage("Rite en attente : confirmez sa sauvegarde avant de préparer un import."); return; }
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    const selection = ++archiveSelectionRef.current;
    setImportCandidate(null); setCompleteImportPlan(null);
    if (!sessionAliveRef.current || !file || screen !== "title" || archiveTransferBusy) return;
    if (file.size > COMPLETE_ARCHIVE_MAX_BYTES) { setSaveTransferMessage("Archive trop volumineuse (3 Mio maximum pour l’intégrale)."); return; }
    setArchiveTransferBusy(true);
    try {
      const text = await file.text();
      const envelope: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
      if (isJsonObject(envelope) && envelope.format === COMPLETE_ARCHIVE_FORMAT) {
        const parsed = parseCompleteArchive(text);
        if (!parsed.archive) throw new Error("Archive intégrale refusée (" + parsed.failure + "). Aucune donnée remplacée.");
        const hunt = parsed.archive.attachments.activeHunt;
        if (hunt && !(await import("./HuntCanvas")).isRestorableHuntArchive(hunt.snapshot, hunt.retryCheckpoint)) {
          throw new Error("Le checkpoint ne peut pas être repris par cette version du jeu. Aucune donnée remplacée.");
        }
        if (!await isRestorableEnforcerCampaignV5(parsed.archive.campaign)) {
          throw new Error("L’interception enregistrée ne peut pas être reprise par cette version. Aucune donnée remplacée.");
        }
        if (!sessionAliveRef.current || selection !== archiveSelectionRef.current) return;
        setCompleteImportPlan(prepareCompleteArchiveImport(parsed.archive, window.localStorage));
        setSaveTransferMessage("Archive intégrale vérifiée. Examinez son contenu avant de confirmer le remplacement.");
      } else {
        const parsed = parseSaveImport(text);
        if (parsed.save && !await isRestorableEnforcerCampaignV5(parsed.save)) {
          throw new Error("Le point de reprise de l’interception est incomplet. Aucune donnée remplacée.");
        }
        if (!sessionAliveRef.current || selection !== archiveSelectionRef.current) return;
        if ((parsed.save?.clanShipDocking && parsed.save.clanShipDocking.status !== "free-flight" &&
            parsed.save.clanShipDocking.personalShipId !== DEFAULT_SHIP_ID) ||
            (parsed.save?.wolfCastle && parsed.save.wolfCastle.status !== 'departed' && parsed.save.wolfCastle.personalShipId !== DEFAULT_SHIP_ID) ||
            (parsed.save?.planetArrival && parsed.save.planetArrival.personalShipId !== DEFAULT_SHIP_ID)) {
          throw new Error("Ce voyage utilise une autre coque personnelle. Importe l’archive intégrale avec sa flotte pour le reprendre.");
        }
        setImportCandidate(parsed.save);
        setSaveTransferMessage(parsed.save ? "Archive légère vérifiée. Confirmez son remplacement ci-dessous." : `Archive refusée (${parsed.failure}). Aucune donnée remplacée.`);
      }
    } catch (error) {
      if (selection === archiveSelectionRef.current) setSaveTransferMessage(error instanceof Error ? error.message : "Impossible de lire le fichier. Aucune donnée remplacée.");
    } finally { if (selection === archiveSelectionRef.current) setArchiveTransferBusy(false); }
  }, [archiveTransferBusy, screen]);

  const confirmCompleteImport = useCallback(async () => {
    if (planetaryWriteStateRefV1.current.pending) { setSaveTransferMessage('Confirme la sauvegarde planétaire en attente avant de remplacer les archives.'); return; }
    if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") { setSaveTransferMessage("Clôture le retour de l’expédition de capture avant de remplacer les archives."); return; }
    if (reserveCapturePendingUpdateRefV1.current !== null) { setSaveTransferMessage("Confirme l’enregistrement de la capture avant de remplacer les archives."); return; }
    if (pendingTrophyCommitRef.current) { setSaveTransferMessage("Confirmez le rite en attente avant de remplacer les archives."); return; }
    if (!sessionAliveRef.current || !completeImportPlan || screen !== "title" || archiveTransferBusy) return;
    setArchiveTransferBusy(true);
    try {
      const result = await withArchiveTransferLock(() => {
        if (!sessionAliveRef.current) throw new Error("Session terminée : import annulé.");
        if (planetaryWriteStateRefV1.current.pending) throw new Error('Un résultat planétaire attend sa confirmation : import annulé.');
        return importCompleteArchive(completeImportPlan, window.localStorage);
      });
      if (!result.acquired) { setSaveTransferMessage(result.reason); return; }
      if (result.value.persisted) {
        // Reload every mounted service and its ownership observations from the
        // verified set, including the checkpoint. Never reset these sidecars.
        window.location.reload();
        return;
      }
      setSaveTransferMessage(result.value.recovery.message || "Import non confirmé. Les anciennes archives n’ont pas été remplacées.");
      setCompleteImportPlan(null);
      if (result.value.recovery.status === "blocked" || window.localStorage.getItem(ARCHIVE_TRANSFER_JOURNAL_KEY) !== null) {
        setArchiveRecoveryIssue(result.value.recovery.message || "Un import attend sa récupération.");
      }
    } catch (error) {
      setSaveTransferMessage(error instanceof Error ? error.message : "Import refusé. Aucune confirmation de remplacement.");
    } finally { setArchiveTransferBusy(false); }
  }, [archiveTransferBusy, completeImportPlan, screen]);

  const retryArchiveRecovery = useCallback(async () => {
    if (archiveTransferBusy) return;
    setArchiveTransferBusy(true);
    try {
      const result = await withArchiveTransferLock(() => recoverAnyArchiveV71(window.localStorage));
      if (!result.acquired) { setArchiveRecoveryIssue(result.reason); return; }
      if (result.value.status === "blocked") setArchiveRecoveryIssue(result.value.message);
      else window.location.reload();
    } catch { setArchiveRecoveryIssue("La lecture reste indisponible. Le journal est conservé."); }
    finally { setArchiveTransferBusy(false); }
  }, [archiveTransferBusy]);

  const exportRecoveryJournal = useCallback(() => {
    try {
      const raw = window.localStorage.getItem(ARCHIVE_TRANSFER_JOURNAL_KEY);
      if (raw === null) { setSaveTransferMessage("Aucun journal local : réessayez la récupération pour recharger les archives confirmées."); return; }
      downloadArchiveFile(raw, "yautja-journal-recuperation.json");
      setSaveTransferMessage("Journal sauvegardé localement. Ce fichier de secours contient les archives avant et après import, pas un diagnostic à publier.");
    } catch { setSaveTransferMessage("Le journal n’est pas lisible. Aucun fichier incomplet n’a été préparé."); }
  }, [downloadArchiveFile]);

  const confirmImport = useCallback(() => {
    if (planetaryWriteStateRefV1.current.pending) { setSaveTransferMessage('Confirme la sauvegarde planétaire en attente avant de remplacer la campagne.'); return; }
    if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") { setSaveTransferMessage("Clôture le retour de l’expédition de capture avant de remplacer la campagne."); return; }
    if (reserveCapturePendingUpdateRefV1.current !== null) { setSaveTransferMessage("Confirme l’enregistrement de la capture avant de remplacer la campagne."); return; }
    if (pendingTrophyCommitRef.current) { setSaveTransferMessage("Confirmez le rite en attente avant de remplacer la campagne."); return; }
    if (!sessionAliveRef.current || !importCandidate || screen !== "title" || archiveTransferBusy) return;
    if ((importCandidate.clanShipDocking && importCandidate.clanShipDocking.status !== "free-flight" &&
        importCandidate.clanShipDocking.personalShipId !== DEFAULT_SHIP_ID) ||
        (importCandidate.wolfCastle && importCandidate.wolfCastle.status !== 'departed' && importCandidate.wolfCastle.personalShipId !== DEFAULT_SHIP_ID) ||
        (importCandidate.planetArrival && importCandidate.planetArrival.personalShipId !== DEFAULT_SHIP_ID)) {
      setSaveTransferMessage("L’archive intégrale avec sa flotte est nécessaire pour reprendre ce voyage. Aucune donnée remplacée."); return;
    }
    let result: ReturnType<typeof importSaveWithStatus>;
    try { result = importSaveWithStatus(exportSave(importCandidate)); }
    catch { setSaveTransferMessage("Import impossible à préparer. Aucune donnée remplacée par cet import."); return; }
    if (!result.persisted || result.failure || !result.save) {
      setSaveTransferMessage(`Import non confirmé (${result.failure ?? "erreur"}). Gardez cette session ouverte et exportez la campagne avant de réessayer.`);
      return;
    }
    mimicryWriteAttemptRefV276.current = null;
    resetPlanetaryRuntimeV1(result.save);
    const huntReset = clearActiveHuntSave();
    const importedPit = loadPitSave({
      key: pitSaveStorageKey(result.save.createdAt),
      expectedOwnerSaveCreatedAt: result.save.createdAt,
    });
    const importedPitSnapshots = importedPit.save
      ? pitRunSnapshots(importedPit.save)
      : null;
    const importedReplay = hydratePitReplayForOwner(result.save.createdAt);
    clearHuntSession();
    pendingTerminalRunRef.current = null;
    pendingTerminalWriteAttemptRef.current = null;
    setPendingHuntResult(null);
    saveRef.current = result.save;
    setSave(result.save);
    setSaveFailure(null);
    setSaveLoadIssue(null);
    arrivalStartupRef.current = false;
    arrivalMountedRunRef.current = null;
    const shipReset = resetShipProgressionWithStatus(result.save);
    setSelectedShipId(shipReset.state.selectedShipId);
    setSelectedMission(null);
    setLastResult(null);
    setLastRewardSummary(null);
    setLastPitReplay(importedReplay.replay);
    setPitUnlockedCosmeticIds(
      importedPit.save ? [...importedPit.save.unlockedCosmeticIds] : [],
    );
    setPitCircuitRuns(importedPitSnapshots?.circuitRuns ?? {});
    setPitDescentRuns(importedPitSnapshots?.descentRuns ?? {});
    setImportCandidate(null);
    setScreen("title");
    const pitHydrationConfirmed =
      !importedPit.failure && !importedReplay.diagnostic;
    setSaveTransferMessage(
      shipReset.persisted && huntReset.cleared && pitHydrationConfirmed
        ? "Campagne importée. La chasse suspendue a été retirée ; les données THE PIT locales liées à cette campagne ont été conservées et rechargées."
        : shipReset.persisted && huntReset.cleared
          ? "Campagne importée. Les archives THE PIT locales ont été préservées, mais leur reprise automatique n’est pas confirmée."
          : "Campagne importée. Le nettoyage de la chasse suspendue ou la reprise du vaisseau n’est pas confirmé ; vérifiez l’état avant de jouer.",
    );
  }, [clearHuntSession, importCandidate, screen, archiveTransferBusy, resetPlanetaryRuntimeV1]);

  const campaignLocation: CampaignResumeLocation = rescueRecoveryActiveR1EH || rescueTransportActiveR1EG ? 'rescue-transport' : screen === "game-reserve" ? "game-reserve" : screen === "youth-training" || screen === "solo-v66" || screen === "solo-v67" || screen === "solo-v68" || screen === "solo-v69" || screen === "solo-v70" || screen === "solo-v90" || soloV90NeedsScene(save.soloV90) || soloV70NeedsScene(save.soloV70) || soloV69NeedsScene(save.soloV69) || soloV68NeedsScene(save.soloV68) || soloV67NeedsScene(save.soloV67) || soloV66NeedsScene(save.soloV66) || youthCampaignNeedsScene(save.youthTraining) ? "youth-training" : screen === "prologue" || save.prologue?.status === "active" ? "prologue" : screen === "mission" || resumableHunt ? "mission"
    : newGamePhase ? "new-game" : save.planetArrival ? "planet-arrival"
    : screen === "wolf-castle" || (save.wolfCastle && save.wolfCastle.status !== 'departed') ? 'wolf-castle'
    : save.buriedCradle && ['active', 'suspended'].includes(save.buriedCradle.status) ? 'buried-cradle'
    : !tribunalAccessV147(save.tribunalV147).city ? tribunalClanShipDepartureV147(save.clanShipDocking?.status) ? "clan-ship" : "deck"
    : screen === "clan-ship" || save.clanShipDocking?.status === "aboard" || save.clanShipDocking?.status === "approach" ? "clan-ship" : hubLocation === "homeworld" ? "homeworld" : "deck";
  // Menu scenery V1: finer place recorded with each checkpoint (cosmetic, never read by gameplay).
  const campaignMenuSceneKey = deriveMenuSceneKeyV1({
    location: campaignLocation, screen,
    clanShipStatus: save.clanShipDocking?.status ?? null, clanShipRoomId: save.clanShipDocking?.roomId ?? null,
    wolfCastleRoomId: save.wolfCastle && save.wolfCastle.status !== "departed" ? save.wolfCastle.roomId : null,
    cradleCheckpointId: save.buriedCradle?.progress.checkpointId ?? null, cradleBossDefeated: !!save.buriedCradle?.progress.bossDefeated,
    planetId: save.planetArrival ? planetArrivalDestination(save.planetArrival.missionId)?.body.id.replace(/^planet-/, "") ?? null : null,
    homeworldRegionId: screen === "homeworld-region-v68" ? save.homeworldRegionV68?.regionId ?? null
      : screen === "homeworld-passage-v67" && save.homeworldPassageV67?.status === "at-biome" ? save.homeworldPassageV67.regionId : null,
    gameReserveId: save.gameReserveV66?.reserveId ?? null,
  });
  const checkpointBlockedReason = reserveCaptureWritePendingV1 ? "Une capture attend son enregistrement. Ferme les réglages et réessaie ce geste depuis son dossier."
    : (screen === "badlands-native" || screen === "amengi-campaign") && badlandsNativePlayingV1 ? "Le rapport de la sortie Badlands est enregistré au retour. Termine ou abandonne cette sortie avant de créer un checkpoint."
    : pendingTrophyCommit ? "Un rite attend sa sauvegarde : réessayez ou exportez son résultat avant de quitter."
    : pendingHuntResult || saveFailure ? "La progression principale attend sa sauvegarde. Réessayez avant de créer un checkpoint."
    : ["homeworld-expedition", "glass-desert-expedition"].includes(screen) ? "Rapportez ou quittez l’expédition avant de sauvegarder son retour. Une expédition non rapportée n’est pas un checkpoint."
    : screen === "mission" ? "Suspendez la chasse depuis sa pause pour enregistrer un checkpoint manuel ou changer de partie." : null;
  const saveManagedCheckpoint = useCallback(async (kind: "manual" | "auto", index?: number, expectedRevision?: number, captureCheckpoint?: ReserveCaptureCheckpointHandoffV2): Promise<boolean> => {
    if (reserveCapturePendingUpdateRefV1.current !== null) return false;
    const capture = saveRef.current.reserveCaptureExpeditionV2;
    if (capture && capture.status !== "settled" && (capture.status !== "active" || !captureCheckpoint || captureCheckpoint.runId !== capture.config.sourceRunId ||
        captureCheckpoint.revision !== capture.revision || captureCheckpoint.checksum !== capture.snapshot?.checksum || capture.lastCommand.type !== "checkpoint")) return false;
    if ((screen === "badlands-native" || screen === "amengi-campaign") && badlandsNativePlayingV1) return false;
    if (pendingTrophyCommitRef.current || !sessionAliveRef.current || !hydrated || campaignOperationRef.current || archiveTransferBusy || pendingHuntResult || (saveFailure && !((screen === "prologue" || screen === "youth-training" || screen === "solo-v66" || screen === "solo-v67" || screen === "solo-v68" || screen === "solo-v69" || screen === "solo-v70" || screen === "solo-v90") && nurseryPersistenceHealthyRef.current))) return false;
    const catalog = kind === "manual" ? campaignCatalog : loadCampaignSlots();
    const slot = catalog?.slots.find(item => item.id === entry.slotId);
    if (!slot || slot.status !== "ready" || slot.ownerCreatedAt !== saveRef.current.createdAt) {
      setCampaignSaveMessage("Cette session ne possède plus la partie. Aucune sauvegarde créée."); return false;
    }
    campaignOperationRef.current = true; setCampaignCheckpointKind(kind);
    try {
      const result = await saveCampaignCheckpoint(entry.slotId, { kind, index, expectedRevision: expectedRevision ?? slot.revision, location: campaignLocation, menuSceneKey: campaignMenuSceneKey });
      if (!sessionAliveRef.current) return false;
      setCampaignCatalog(result.catalog); setCampaignSaveMessage(result.ok ? `${kind === "manual" ? "Sauvegarde manuelle " + index : "Autosauvegarde"} confirmée.` : result.message);
      return result.ok;
    } catch (error) {
      if (sessionAliveRef.current) setCampaignSaveMessage(error instanceof Error ? error.message : "Sauvegarde non confirmée. Aucun changement de partie effectué.");
      return false;
    } finally { campaignOperationRef.current = false; if (sessionAliveRef.current) setCampaignCheckpointKind(null); }
  }, [archiveTransferBusy, campaignCatalog, campaignLocation, campaignMenuSceneKey, entry.slotId, hydrated, pendingHuntResult, saveFailure, screen, badlandsNativePlayingV1]);
  const latestCampaignCheckpointRef = useRef(saveManagedCheckpoint);
  useEffect(() => { latestCampaignCheckpointRef.current = saveManagedCheckpoint; }, [saveManagedCheckpoint]);
  useEffect(() => {
    if (!hydrated || saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") return;
    const timer = window.setTimeout(() => { void latestCampaignCheckpointRef.current("auto"); }, 0);
    return () => window.clearTimeout(timer);
  }, [campaignLocation, hydrated]);
  const returnToMainMenu = useCallback(async (captureCheckpoint?: ReserveCaptureCheckpointHandoffV2) => {
    if (planetaryWriteStateRefV1.current.pending || planetarySceneOpenV1) {
      setToast('Suspends la reconnaissance depuis sa pause et confirme sa sauvegarde avant de quitter.'); return;
    }
    if (reserveCapturePendingUpdateRefV1.current !== null) { setCampaignSaveMessage("Confirme l’enregistrement de la capture avant de quitter son dossier."); return; }
    const capture = saveRef.current.reserveCaptureExpeditionV2;
    if (capture && capture.status !== "settled" && (capture.status !== "active" || !captureCheckpoint || captureCheckpoint.runId !== capture.config.sourceRunId ||
        captureCheckpoint.revision !== capture.revision || captureCheckpoint.checksum !== capture.snapshot?.checksum || capture.lastCommand.type !== "checkpoint")) {
      setCampaignSaveMessage("Suspends l’expédition de capture depuis sa pause pour conserver son point de reprise avant de quitter."); return;
    }
    if ((screen === "badlands-native" || screen === "amengi-campaign") && badlandsNativePlayingV1) { setToast("Termine ou abandonne la sortie Badlands puis enregistre son rapport."); return; }
    if(screen==="clan-war"&&!warHeroExitReadyRef.current){setToast("Mets le raid en pause puis sauvegarde-le, ou ordonne son repli, avant de quitter la guerre.");return;}
    if (pendingTrophyCommitRef.current) { setCampaignSaveMessage("Rite non confirmé : réessayez sa sauvegarde ou exportez son résultat avant de quitter."); return; }
    if (!sessionAliveRef.current) { onMainMenu(); return; }
    if (checkpointBlockedReason && !((screen === "prologue" || screen === "youth-training" || screen === "solo-v66" || screen === "solo-v67" || screen === "solo-v68" || screen === "solo-v69" || screen === "solo-v70" || screen === "solo-v90") && nurseryPersistenceHealthyRef.current)) { setCampaignSaveMessage(checkpointBlockedReason); return; }
    setSettingsOpen(true);
    if (!(await saveManagedCheckpoint("auto", undefined, undefined, captureCheckpoint))) return;
    // Invalidate synchronous and delayed child callbacks BEFORE removing the tree.
    sessionAliveRef.current = false; activeHuntSessionRef.current = null; ++archiveSelectionRef.current;
    onMainMenu();
  }, [checkpointBlockedReason, onMainMenu, saveManagedCheckpoint, screen, badlandsNativePlayingV1, planetarySceneOpenV1]);

  const commitCaptureExpeditionV2 = useCallback((command: ReserveCaptureExpeditionCommandV2): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "reserve-command") return false;
    const commandKey = JSON.stringify(command), retained = captureExpeditionCandidateRefV2.current;
    if (retained && retained.commandKey !== commandKey) return false;
    let candidate = retained;
    if (!candidate) {
      const result = runReserveCaptureExpeditionCommandV2(current, command);
      if (!result.ok) { setCaptureExpeditionFailureV2(result.message); return false; }
      if (result.repeated) {
        setCaptureExpeditionFailureV2(""); setCaptureExpeditionMessageV2(result.message); return true;
      }
      candidate = { commandKey, command, update: result.update, message: result.message };
      captureExpeditionCandidateRefV2.current = candidate;
    }
    if (archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || !persistSocialProgress(candidate.update)) {
      setCaptureExpeditionWritePendingV2(true);
      setCaptureExpeditionFailureV2("L’enregistrement de cette expédition attend sa confirmation. Réessaie la même opération avant de reprendre ou de quitter.");
      return false;
    }
    captureExpeditionCandidateRefV2.current = null;
    setCaptureExpeditionWritePendingV2(false); setCaptureExpeditionFailureV2(""); setCaptureExpeditionMessageV2(candidate.message);
    return true;
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, persistSocialProgress, screen]);

  const launchCaptureExpeditionV2 = useCallback((profileSource: ReserveCaptureSourceV2, profileDefinitionId: string) => {
    const current = saveRef.current;
    if (settingsOpen || !gameFocusedV89 || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || captureExpeditionCandidateRefV2.current ||
        reserveCapturePendingUpdateRefV1.current !== null || current.reserveHuntV1?.active || resumableHunt || activeHuntSessionRef.current || pendingHuntResult ||
        current.spaceBoardingResumeV4 || current.planetArrival || current.planetArrivalRun) return;
    const refusal = rescuePhysicalActivityRefusalR1EE(current), ship = shipReceiptV161(current);
    if (refusal || !ship.receipt) { setCaptureExpeditionFailureV2(refusal ?? ship.reason ?? "Le départ attend un vaisseau personnel acquis."); return; }
    const revision = current.reserveCaptureExpeditionV2?.revision ?? 0, batch = (current.reserveCaptureIntakeV2?.batches.hunt ?? 0) + 1;
    captureExpeditionFinishRefV2.current = null; captureExpeditionSuspendRefV2.current = false;
    commitCaptureExpeditionV2({ type: "start", expectedRevision: revision, commandId: `capture-start:${batch}:${revision}`, profileSource, profileDefinitionId });
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, commitCaptureExpeditionV2, gameFocusedV89, pendingHuntResult, resumableHunt, settingsOpen]);

  const checkpointCaptureExpeditionV2 = useCallback((payload: HuntPersistencePayload): boolean => {
    const session = saveRef.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== "active" || captureExpeditionCandidateRefV2.current) return false;
    if (session.snapshot?.checksum === payload.snapshot.checksum && session.elapsed === payload.elapsed) return true;
    return commitCaptureExpeditionV2(reserveCaptureCheckpointCommandV2(session, payload));
  }, [commitCaptureExpeditionV2]);
  const returnFromUnavailableCaptureV3 = useCallback((runId: string) => {
    const current = saveRef.current, session = current.reserveCaptureExpeditionV2;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || !session || session.status !== 'active' ||
        session.config.sourceRunId !== runId || session.biomaskV3 !== undefined || captureExpeditionCandidateRefV2.current ||
        reserveCapturePendingUpdateRefV1.current !== null || pendingSocialWriteRef.current || pendingTrophyCommitRef.current ||
        pendingTerminalRunRef.current || campaignOperationRef.current || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy) return;
    // The wrapper has mounted no simulation and changed no archive. Returning
    // to the menu must preserve this conflicting historical save byte for byte.
    sessionAliveRef.current = false; activeHuntSessionRef.current = null; ++archiveSelectionRef.current;
    onMainMenu();
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, entry.ownerCreatedAt, onMainMenu]);
  const reconcileCaptureBiomaskV4 = useCallback((command: ReserveCaptureBiomaskReconcileCommandV4): boolean => {
    const current = saveRef.current;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || settingsOpen || !gameFocusedV89 ||
        archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || campaignOperationRef.current ||
        captureExpeditionCandidateRefV2.current || reserveCapturePendingUpdateRefV1.current !== null || pendingSocialWriteRef.current ||
        pendingTrophyCommitRef.current || pendingTerminalRunRef.current || captureExpeditionFinishRefV2.current ||
        captureExpeditionSuspendRefV2.current) return false;
    return commitCaptureExpeditionV2(command);
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, commitCaptureExpeditionV2, entry.ownerCreatedAt, gameFocusedV89, settingsOpen]);
  const finishCaptureExpeditionV2 = useCallback((result: HuntCaptureResultV2) => {
    const session = saveRef.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== "active") { captureExpeditionFinishRefV2.current = null; return; }
    captureExpeditionFinishRefV2.current = result;
    if (captureExpeditionCandidateRefV2.current) return;
    if (commitCaptureExpeditionV2(reserveCaptureFinishCommandV2(session, result))) captureExpeditionFinishRefV2.current = null;
  }, [commitCaptureExpeditionV2]);
  const exitCaptureExpeditionV2 = useCallback(() => {
    const session = saveRef.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== "active" || !session.snapshot || captureExpeditionCandidateRefV2.current) return;
    // Let the confirmed write clear saveFailure in React before the menu uses
    // that render's checkpoint guard; retry must not call its stale closure.
    setCaptureExpeditionExitRevisionV2(revision => revision + 1);
  }, []);
  useEffect(() => {
    if (!captureExpeditionExitRevisionV2 || !captureExpeditionSuspendRefV2.current || captureExpeditionWritePendingV2 || captureExpeditionFailureV2 || saveFailure) return;
    const session = saveRef.current.reserveCaptureExpeditionV2;
    if (!session || session.status !== "active" || !session.snapshot || captureExpeditionCandidateRefV2.current) return;
    captureExpeditionSuspendRefV2.current = false;
    void returnToMainMenu({ runId: session.config.sourceRunId, revision: session.revision, checksum: String(session.snapshot.checksum) });
  }, [captureExpeditionExitRevisionV2, captureExpeditionFailureV2, captureExpeditionWritePendingV2, returnToMainMenu, saveFailure]);
  const suspendCaptureExpeditionV2 = useCallback((payload: HuntPersistencePayload) => {
    captureExpeditionSuspendRefV2.current = true;
    if (checkpointCaptureExpeditionV2(payload)) exitCaptureExpeditionV2();
  }, [checkpointCaptureExpeditionV2, exitCaptureExpeditionV2]);
  const retryCaptureExpeditionV2 = useCallback(() => {
    const candidate = captureExpeditionCandidateRefV2.current;
    if (candidate && !commitCaptureExpeditionV2(candidate.command)) return;
    if (captureExpeditionFinishRefV2.current) finishCaptureExpeditionV2(captureExpeditionFinishRefV2.current);
    if (!captureExpeditionCandidateRefV2.current && captureExpeditionSuspendRefV2.current) exitCaptureExpeditionV2();
  }, [commitCaptureExpeditionV2, exitCaptureExpeditionV2, finishCaptureExpeditionV2]);
  const settleCaptureExpeditionV2 = useCallback(() => {
    const session = saveRef.current.reserveCaptureExpeditionV2;
    if (settingsOpen || !gameFocusedV89 || !session || session.status !== "terminal" || captureExpeditionCandidateRefV2.current) return;
    commitCaptureExpeditionV2({ type: "settle", expectedRevision: session.revision, commandId: `capture-settle:${session.config.sourceBatch}:${session.revision}` });
  }, [commitCaptureExpeditionV2, gameFocusedV89, settingsOpen]);
  const commitCaptureMimicryProgramV2 = useCallback((program: MimicryProgramV275): boolean => {
    const current = saveRef.current, session = current.reserveCaptureExpeditionV2;
    if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "reserve-command" ||
        !session || session.status !== "active" || settingsOpen || !gameFocusedV89 || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        captureExpeditionCandidateRefV2.current || captureExpeditionFinishRefV2.current || captureExpeditionSuspendRefV2.current ||
        reserveCapturePendingUpdateRefV1.current !== null) return false;
    // Keep the native programme receipt and reconciliation boundary. A source
    // command will use writeCampaignAfterMimicryV276 before its own write.
    return commitMimicryProgramV276(program);
  }, [archiveRecoveryIssue, archiveTransferBusy, campaignSaveBusy, commitMimicryProgramV276,
    entry.ownerCreatedAt, gameFocusedV89, screen, settingsOpen]);
  const captureExpeditionSessionV2 = save.reserveCaptureExpeditionV2 ?? null;
  const captureExpeditionOwnsSceneV2 = !!captureExpeditionSessionV2 && captureExpeditionSessionV2.status !== "settled";
  const captureExpeditionReadoutV2 = useMemo(() => screen === "reserve-command" && (captureExpeditionOpenV2 || captureExpeditionOwnsSceneV2)
    ? reserveCaptureExpeditionReadoutV2(save) : null, [save, screen, captureExpeditionOpenV2, captureExpeditionOwnsSceneV2]);
  useEffect(() => {
    if (!hydrated || !sessionAliveRef.current) return;
    const timer = window.setInterval(() => {
      // The clan journals orders at the table. Rotating a slot during flight or
      // boarding would suspend the host and reopen the hunt pause every 30s.
      // Read the current owner at tick time, including the lazy scene hand-off.
      if (screen === "clan-ship" && document.querySelector("[data-clan-operations][data-clan-realtime]")) return;
      // Driving and the Saal sortie already confirm their canonical inputs.
      // Rotating a slot here would suspend those controllers and interrupt
      // their next command. Continue keeps the current campaign; manual saves
      // and menu exit still use the normal checkpoint boundary.
      if (!document.hidden && !(screen === "mobility" && saveRef.current.mobilityV1?.active) && !(screen === "reserve-command" && saveRef.current.reserveHuntV1?.active) &&
          !activeWarpPrototypeSearchV10(saveRef.current) &&
          !(saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled")) {
        void saveManagedCheckpoint("auto");
      }
    }, 30000);
    return () => window.clearInterval(timer);
  }, [hydrated, saveManagedCheckpoint, screen]);

  const menuBack = useCallback(() => {
    if (archiveTransferBusy || archiveRecoveryIssue) return;
    if (pendingTemporalRouteRefV1.current || pendingTemporalProgressionRefV1.current) {
      cancelTemporalDepartureV1();
      return;
    }
    if (settingsOpen) { setSettingsOpen(false); setResetArmed(false); setImportCandidate(null); setCompleteImportPlan(null); ++archiveSelectionRef.current; setArchiveTransferBusy(false); }
    else if (trophyTutorialOpen) closeTrophyTutorial();
    else if (pendingHuntResult) setToast("Le résultat attend sa vérification. Réessayez avant de quitter cette chasse.");
    else if (exileDuelLive) return;
    else if (screen === "warp-epochs" && exileFinaleOpen) setExileFinaleOpen(false);
    else if (screen === "enforcer-pursuit" || screen === "clan-chronicle" && activeLifeActivityV2(saveRef.current) ||
        screen === "warp-epochs" && activeWarpPrototypeSearchV10(saveRef.current)) setSettingsOpen(true);
    else if (screen === "amengi-campaign") go(amengiCampaignOriginV1);
    else if (screen === "badlands-native") go(badlandsNativeReturnV1);
    else if (screen === "clan-chronicle") go(chronicleReturnScreen);
    else if (screen === "legacy-finale-r2") closeLegacyFinaleR2();
    else if (screen === "clan-war" || screen === "sprite-library") go(archiveReturnV85);
    else if (newGamePhase === "identity") void returnToMainMenu();
    else if (newGamePhase === "briefing") { setNewGamePhase("identity"); setScreen("customization"); }
    else if (screen !== "title") go(hubLocation);
  }, [archiveRecoveryIssue, archiveTransferBusy, go, hubLocation, pendingHuntResult, trophyTutorialOpen, closeTrophyTutorial, screen, settingsOpen, newGamePhase, returnToMainMenu, chronicleReturnScreen, closeLegacyFinaleR2, archiveReturnV85, cancelTemporalDepartureV1, amengiCampaignOriginV1, badlandsNativeReturnV1, exileDuelLive, exileFinaleOpen]);
  const warHeroOwnsInput=screen==="clan-war"&&warHeroInputOwner;
  useEffect(() => {
    if (!["clan-chronicle", "clan-war", "sprite-library"].includes(screen) || settingsOpen || warHeroOwnsInput || spaceTravelFightingV1) return;
    const onBack = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.repeat || event.defaultPrevented) return;
      // A clan-war real-time run (V114/V115 field or command layer, Outer Ops sortie led in person) owns Escape:
      // its hunt pause menu listens on window, after this document listener, and leaving clan war would drop the run.
      if (document.querySelector("[data-war-realtime-run]")) return;
      event.preventDefault();
      menuBack();
    };
    document.addEventListener("keydown", onBack);
    return () => document.removeEventListener("keydown", onBack);
  }, [screen, settingsOpen, menuBack, warHeroOwnsInput, spaceTravelFightingV1]);
  const temporalDecisionOpen = Boolean(pendingTemporalRouteV1 || pendingTemporalProgressionV1);
  const planetaryElapsedGameMsV1 = usePlanetaryClockV1({
    ownerCreatedAt: save.createdAt, savedClock: save.planetaryClockV1, clockRef: planetaryClockRefV1,
    resetKey: planetaryClockResetKeyV1,
    enabled: hydrated && !newGamePhase,
    paused: settingsOpen || temporalDecisionOpen || ceremonyPaused || planetaryScenePausedV1 ||
      trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || !!saveFailure ||
      (!!save.planetaryExpeditionsV1?.active && !planetarySceneOpenV1),
    onCheckpoint: () => {
      if (!sessionAliveRef.current || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
        planetaryWriteStateRefV1.current.pending && planetaryWriteStateRefV1.current.pending.key !== 'clock') return false;
      const requestedGameMs = planetaryClockRefV1.current?.elapsedGameMs ?? saveRef.current.planetaryClockV1?.elapsedGameMs ?? 0;
      return commitPlanetaryCampaignV1('clock', saveRef.current) &&
        (saveRef.current.planetaryClockV1?.elapsedGameMs ?? 0) >= requestedGameMs;
    },
  });
  const beginPlanetarySceneV1 = (bodyId: string, routeId: PlanetaryExpeditionRouteIdV1,
    approach: PlanetaryExpeditionApproachV1, options: PlanetaryDepartureOptionsV2): boolean => {
    const current = saveRef.current;
    if (screen !== 'map' || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
      activeHuntSessionRef.current || resumableHunt || spaceTravelFightingV1 || temporalDecisionOpen) return false;
    if (!options || typeof options !== 'object' || Array.isArray(options) ||
      Object.keys(options).some(key => !['regionId', 'insertionSiteId', 'allocateCampKit', 'campCargo'].includes(key))) {
      setToast('Les options de cette reconnaissance ne sont pas reconnues.'); return false;
    }
    const elapsedGameMs = planetaryClockRefV1.current?.elapsedGameMs ?? current.planetaryClockV1?.elapsedGameMs ?? 0;
    const access = planetaryExpeditionAccessV1(current, bodyId, approach, elapsedGameMs);
    if (!access.allowed) { setToast(access.reason); return false; }
    const change = beginPlanetaryExpeditionV4(current.planetaryExpeditionsV1, current.createdAt,
      { bodyId, routeId, regionId: options.regionId,
        ...(options.insertionSiteId === undefined ? {} : { insertionSiteId: options.insertionSiteId }),
        ...(options.allocateCampKit === undefined ? {} : { allocateCampKit: options.allocateCampKit }) },
      { elapsedGameMsAtDeparture: elapsedGameMs, surfaceConditionsAtDeparture: planetaryDepartureConditionsV1(bodyId, elapsedGameMs) });
    if (!change.accepted || !change.state) { setToast(change.message); return false; }
    const cargo = preparePlanetaryCampCargoDepartureV1(current, change.state, options.campCargo);
    if (!cargo.accepted) { setToast(cargo.message); return false; }
    const key = `begin:${bodyId}:${options.regionId}:${routeId}:${options.insertionSiteId ?? 'landing'}:${options.allocateCampKit === true}:${JSON.stringify(options.campCargo ?? {})}`;
    if (!commitPlanetaryCampaignV1(key, cargo.save)) return false;
    setPlanetarySceneOpenV1(true); return true;
  };
  const checkpointPlanetarySceneV1 = (runId: string, payload: import('./HuntCanvas').HuntPersistencePayload): boolean => {
    const current = saveRef.current;
    const change = current.planetaryExpeditionsV1?.version === 4
      ? checkpointPlanetaryExpeditionV4(current.planetaryExpeditionsV1, current.createdAt, runId, payload)
      : current.planetaryExpeditionsV1?.version === 3
      ? checkpointPlanetaryExpeditionV3(current.planetaryExpeditionsV1, current.createdAt, runId, payload)
      : current.planetaryExpeditionsV1?.version === 2
      ? checkpointPlanetaryExpeditionV2(current.planetaryExpeditionsV1, current.createdAt, runId, payload)
      : checkpointPlanetaryExpeditionV1(current.planetaryExpeditionsV1, current.createdAt, runId, payload);
    if (!change.accepted || !change.state) { setToast(change.message); return false; }
    return commitPlanetaryCampaignV1(`checkpoint:${runId}`, { ...current, planetaryExpeditionsV1: change.state });
  };
  const suspendPlanetarySceneV1 = (runId: string, payload?: import('./HuntCanvas').HuntPersistencePayload): boolean => {
    if (saveRef.current.planetaryExpeditionsV1?.active?.runId !== runId) return false;
    if (payload && !checkpointPlanetarySceneV1(runId, payload) || planetaryWriteStateRefV1.current.pending) return false;
    setPlanetarySceneOpenV1(false); setScreen('map'); return true;
  };
  const reportPlanetaryReturnV1 = (runId: string, result: MissionResult): boolean => {
    const current = saveRef.current;
    const change = current.planetaryExpeditionsV1?.version === 4
      ? settlePlanetaryExpeditionV4(current.planetaryExpeditionsV1, current.createdAt, runId, result)
      : current.planetaryExpeditionsV1?.version === 3
      ? settlePlanetaryExpeditionV3(current.planetaryExpeditionsV1, current.createdAt, runId, result)
      : current.planetaryExpeditionsV1?.version === 2
      ? settlePlanetaryExpeditionV2(current.planetaryExpeditionsV1, current.createdAt, runId, result)
      : settlePlanetaryExpeditionV1(current.planetaryExpeditionsV1, current.createdAt, runId, result);
    if (!change.accepted || !change.state) { setToast(change.message); return false; }
    const cargo = change.state.version === 3 || change.state.version === 4
      ? settlePlanetaryCampCargoV1(current, change.state, result)
      : { accepted: true, save: { ...current, planetaryExpeditionsV1: change.state }, message: change.message };
    if (!cargo.accepted) { setToast(cargo.message); return false; }
    if (!commitPlanetaryCampaignV1(`report:${runId}`, cargo.save)) return false;
    setPlanetarySceneOpenV1(false); setScreen('map'); setToast(change.message); return true;
  };
  const transferPlanetaryCampV1 = (command: PlanetaryCampCargoCommandV1): boolean => {
    if (!planetarySceneOpenV1 || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || temporalDecisionOpen)
      return false;
    const current = saveRef.current;
    const key = `camp:${command.runId}:${command.expectedRevision}:${command.direction}:${command.gearId}:${command.quantity}`;
    const pending = planetaryWriteStateRefV1.current.pending;
    if (pending) return pending.key === key && commitPlanetaryCampaignV1(key, pending.candidate);
    const change = transferPlanetaryCampCargoV1(current, command);
    if (!change.accepted) { setToast(change.message); return false; }
    return commitPlanetaryCampaignV1(key, change.save);
  };

  const rankChronologyAlertV1 = screen==="clan-chronicle"
    ? historicalCompanionDeadlinesV13(save).entries.filter(entry=>
        (entry.state==="active"||entry.state==="contact"||entry.state==="pending-reconciliation") &&
        entry.priority!=="later") : [];
  // The controller must be scoped to this ALERT dialog on map and in clan
  // chronicle, never to buttons behind the film-departure confirmation.
  const menuGamepadEnabled = temporalDecisionOpen || Boolean(archiveRecoveryIssue) ||
    (!trophyWorkshop && !trophyTutorialOpen && !exileDuelLive && (settingsOpen || Boolean(pendingHuntResult) ||
    !((screen === "badlands-native" || screen === "amengi-campaign") && badlandsNativePlayingV1) && !["prologue", "youth-training", "solo-v66", "solo-v67", "solo-v68", "solo-v69", "solo-v70", "solo-v90", "homeworld-region-v68", "homeworld-passage-v67", "game-reserve", "reserve-command", "mobility", "mission", "enforcer-pursuit", "deck", "ship", "clan-ship", "wolf-castle", "planet-arrival", "buried-cradle", "map", "medbay", "training", "pit", "pit-narrative", "mausoleum", "homeworld", "homeworld-expedition", "glass-desert-expedition"].includes(screen)));
  const conservationPadButtonsV112=normalizeHuntAccessibilityV112(save.settings.huntAccessibility).gamepadButtons;
  const conservationPadActiveV112=!temporalDecisionOpen&&!trophyTutorialOpen&&!settingsOpen&&!pendingHuntResult&&!archiveRecoveryIssue&&(screen==="armory"||screen==="trophies");
  useMenuGamepad(gameShellRef, menuGamepadEnabled&&!warHeroOwnsInput, `${screen}:${settingsOpen}:${Boolean(pendingHuntResult)}:${Boolean(archiveRecoveryIssue)}:${warHeroOwnsInput}:${temporalDecisionOpen}`, menuBack,
    conservationPadActiveV112?{confirmButton:conservationPadButtonsV112.jump,backButton:conservationPadButtonsV112.interact}:undefined);

  const primaryWeapon =
    WEAPONS.find((weapon) => weapon.id === save.loadout.weaponIds[1]) ??
    WEAPONS[0];
  const activeMissionSave = huntRuntimeSave ?? save;
  const knownCompanionDeathsV4 = useMemo(() => getExpeditionDeathsV4(save.expeditionRoster, save.createdAt),
    [save.expeditionRoster, save.createdAt]);
  const hunterProstheticsVisualV1 = useMemo(() => playerProstheticsVisualV1(
    save.prostheticsV1, save.createdAt,
  ), [save.prostheticsV1, save.createdAt]);
  // The field actor uses the same departure snapshot as its injuries and kit.
  const missionProstheticsVisualV1 = useMemo(() => playerProstheticsVisualV1(
    activeMissionSave.prostheticsV1, activeMissionSave.createdAt, true,
  ), [activeMissionSave.prostheticsV1, activeMissionSave.createdAt]);
  const lineageField = useMemo(() => heritageFieldRouteV152(
    normalizeHeritageV152(save.heritageV152, save.createdAt)?.inheritance ?? null,
  ), [save.createdAt, save.heritageV152]);
  const arrivalVisualSave = save.planetArrivalRun ? normalizeHuntConfiguration(save, save.planetArrivalRun) ?? save : save;
  const selectedArmor =
    ARMORS.find((armor) => armor.id === save.loadout.armorId) ?? ARMORS[0];
  const permanentExplorationBonus = explorationBonuses(save.exploration);
  const selectedArmorMaxEnergy = Math.round(
    effectiveArmorStats(selectedArmor.id, save.inventory.armorUpgrades[selectedArmor.id] ?? 0).maxEnergy +
      permanentExplorationBonus.maxEnergy,
  );
  const selectedGear = save.loadout.gearIds
    .map((gearId) => GEAR.find((gear) => gear.id === gearId))
    .filter(Boolean);
  const activeHunterPreset =
    save.appearance.presetId === "custom"
      ? null
      : HUNTER_PRESET_BY_ID[save.appearance.presetId];
  const activeHunterKit = activeHunterPreset
    ? playableKitForPreset(activeHunterPreset.id, save.inventory.unlockedWeaponIds)
    : null;
  const pitPersonalV147 = useMemo(() => pitPersonalFighterV147(save), [save]);
  const trophyRecords = useMemo(
    () =>
      [...save.trophies].sort(
        (a, b) => Date.parse(b.claimedAt) - Date.parse(a.claimedAt),
      ),
    [save.trophies],
  );
  const trophyAssignments = save.trophyUsagesV147?.assignments;
  const deckTrophyDisplays = useMemo(() => personalShipTrophyExhibitsV147(save), [save]);
  const resumableMission = resumableHunt
    ? MISSIONS.find(({ id }) => id === resumableHunt.missionId) ?? null
    : null;
  const companionDepartureContextV29 = screen === 'briefing' ? {
    save, selectedShipId, ownedShipIds: loadShipProgression(save).unlockedShipIds,
    // Render from reactive state; event callbacks additionally check the live
    // refs so a click cannot race a synchronous save or terminal settlement.
    active: hydrated && save.createdAt === entry.ownerCreatedAt && gameFocusedV89 && !settingsOpen &&
      !archiveTransferBusy && !archiveRecoveryIssue && !campaignSaveBusy && !trophyWorkshop && !pendingTrophyCommit && !pendingHuntResult &&
      !resumableHunt && !save.planetArrival && !save.planetArrivalRun && !temporalDecisionOpen &&
      !(save.buriedCradle && ['active', 'suspended'].includes(save.buriedCradle.status)),
  } : null;

  const topBar =
    screen !== 'wolf-castle' && screen !== 'planet-arrival' && screen !== 'buried-cradle' &&
    screen !== 'first-interstellar-v173' && screen !== "earth-okavango-v171" &&
    !newGamePhase && !clanShipVisible && screen !== "prologue" && screen !== "youth-training" && screen !== "solo-v66" && screen !== "solo-v67" && screen !== "solo-v68" && screen !== "solo-v69" && screen !== "solo-v70" && screen !== "solo-v90" && screen !== "homeworld-region-v68" && screen !== "homeworld-passage-v67" && screen !== "game-reserve" && screen !== "reserve-command" && screen !== "ship-acquisition-v89" && screen !== "title" && screen !== "clan-chronicle" && screen !== "warp-epochs" && screen !== "mausoleum" && screen !== "mission" && screen !== "pit" && screen !== "pit-narrative" ? (
      <TopBar
        save={save}
        onShip={() => {
          const docking = save.clanShipDocking?.status;
          const access = tribunalAccessV147(save.tribunalV147);
          go((docking === "aboard" || docking === "approach" || (!access.clanShip && tribunalClanShipDepartureV147(docking)))
            ? "clan-ship" : save.prologue && access.city ? "homeworld" : "deck");
        }}
        onSettings={() => {
          void playSound("ui");
          setSettingsOpen(true);
        }}
        onFullscreen={toggleFullscreen}
      />
    ) : null;

  const settingsDialogR1EE = settingsOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target && !archiveTransferBusy) {
              setCompleteImportPlan(null); setImportCandidate(null); ++archiveSelectionRef.current;
              setSettingsOpen(false);
              setResetArmed(false);
            }
          }}
        >
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            ref={settingsDialogRef}
          >
            <h2 id="settings-title">Réglages du biomask</h2>
            <button type="button" className="ghost-button" disabled={archiveTransferBusy || Boolean(archiveRecoveryIssue)} onClick={openCloudAccountV71}>Compte & sauvegardes synchronisées</button>
            <p>
              La difficulté modifie la résistance, les dégâts et la détection
              des proies. La progression n’est jamais supprimée après un échec.
            </p>
            <CampaignSavePanel slot={campaignCatalog?.slots.find(slot => slot.id === entry.slotId) ?? null}
              busy={campaignSaveBusy || archiveTransferBusy} message={campaignSaveMessage}
              disabledReason={checkpointBlockedReason ?? (save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled"
                ? "Suspends l’expédition de capture depuis sa pause pour conserver son point de reprise avant de quitter." : null)}
              onSave={(index, expectedRevision) => void saveManagedCheckpoint("manual", index, expectedRevision)} onMainMenu={() => void returnToMainMenu()} />
            <div className="settings-list">
              <div className="setting-row">
                <label htmlFor="difficulty-select">Difficulté</label>
                <select
                  id="difficulty-select"
                  value={save.settings.difficultyId}
                  onChange={(event) =>
                    updateSettings({
                      difficultyId: event.target.value as DifficultyId,
                    })
                  }
                >
                  {DIFFICULTIES.map((difficulty) => (
                    <option
                      key={difficulty.id}
                      value={difficulty.id}
                      disabled={
                        difficulty.id === "elder" && !save.storyCompleted
                      }
                    >
                      {difficulty.name}
                    </option>
                  ))}
                </select>
              </div>
              <SettingToggle
                label="Audio procédural"
                checked={save.settings.masterVolume > 0}
                onChange={(checked) => {
                  if (!checked && save.settings.masterVolume > 0) {
                    previousMasterVolumeRef.current =
                      save.settings.masterVolume;
                  }
                  updateSettings({
                    masterVolume: checked
                      ? previousMasterVolumeRef.current
                      : 0,
                  });
                }}
              />
              <SettingSlider
                label="Volume musique"
                value={save.settings.musicVolume}
                onChange={(musicVolume) =>
                  updateSettings({ musicVolume })
                }
              />
              <SettingSlider
                label="Volume effets"
                value={save.settings.effectsVolume}
                onChange={(effectsVolume) =>
                  updateSettings({ effectsVolume })
                }
              />
              <SettingToggle
                label="Secousse d’écran"
                checked={save.settings.screenShake}
                onChange={(screenShake) => updateSettings({ screenShake })}
              />
              <SettingToggle
                label="Violence atténuée"
                checked={save.settings.reducedGore}
                onChange={(reducedGore) => updateSettings({ reducedGore })}
              />
              <SettingToggle
                label="Vision à contraste élevé"
                checked={save.settings.highContrastVision}
                onChange={(highContrastVision) =>
                  updateSettings({ highContrastVision })
                }
              />
              <Suspense fallback={<p role="status">Chargement des aides de chasse…</p>}>
                <HuntAccessibilityPanelV112 value={save.settings.huntAccessibility} onChange={(huntAccessibility) => updateSettings({ huntAccessibility })}/>
              </Suspense>
              <section aria-labelledby="keyboard-controls-title">
                <h3 id="keyboard-controls-title">Commandes clavier</h3>
                <Suspense
                  fallback={
                    <p role="status" aria-live="polite">
                      Chargement des commandes…
                    </p>
                  }
                >
                  <ControlBindingsPanel
                    bindings={save.settings.controlBindings}
                    onChange={(controlBindings) =>
                      updateSettings({ controlBindings })
                    }
                  />
                </Suspense>
              </section>
            </div>
            <section className="save-transfer" aria-labelledby="save-transfer-title">
              <h3 id="save-transfer-title">Archives et récupération</h3>
              <p>L’export léger conserve la campagne, les options, l’inventaire, l’apparence, les trophées, Homeworld et la Justice. L’archive intégrale ajoute la chasse suspendue et son checkpoint, le vaisseau, ses préréglages, l’atelier, l’entraînement, l’infirmerie, THE PIT et son dernier replay.</p>
              <p>Seules les données déjà enregistrées sont transférées. La position instantanée d’une visite du hub et une expédition non rapportée ne sont pas des checkpoints sauvegardés. Sans compte connecté, aucun cloud ni envoi automatique. Le panneau Compte permet de synchroniser les cinq parties entre appareils.</p>
              <div className="modal-actions">
                <button type="button" className="ghost-button" onClick={exportCampaign}>Exporter la campagne légère</button>
                <button type="button" className="ghost-button" disabled={archiveTransferBusy} onClick={exportComplete}>Exporter l’archive intégrale</button>
                <button type="button" className="ghost-button" onClick={() => persist(save)}>Réessayer la sauvegarde</button>
              </div>
              <p>Pour une nouvelle progression, créez une autre partie au menu principal. L’import JSON de remplacement et la remise à zéro sont protégés dans ce gestionnaire ; les exports restent disponibles.</p>
              <label className="save-import-label">Charger une archive JSON (remplacement protégé)
                <input type="file" accept="application/json,.json" disabled={true} onChange={readArchiveFile} />
              </label>
              {screen !== "title" && <p>Pour remplacer les archives, suspendez la chasse éventuelle puis revenez au titre.
                {screen !== "mission" && !save.prologue && !pendingHuntResult && <button type="button" className="ghost-button" disabled={reserveCaptureWritePendingV1 || Boolean(save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== "settled")} onClick={() => {
                  if (saveRef.current.reserveCaptureExpeditionV2 && saveRef.current.reserveCaptureExpeditionV2.status !== "settled") { setSaveTransferMessage("Suspends l’expédition de capture depuis sa pause avant de quitter."); return; }
                  if (reserveCapturePendingUpdateRefV1.current !== null) { setSaveTransferMessage("Confirme l’enregistrement de la capture avant de quitter son dossier."); return; }
                  if (pendingTrophyCommitRef.current) { setSaveTransferMessage("Rite en attente : confirmez la sauvegarde avant de quitter."); return; }
                  setSettingsOpen(false); setScreen("title");
                }}>Revenir au titre pour importer</button>}
              </p>}
              {reserveCaptureWritePendingV1 && <p role="status" data-reserve-capture-navigation-locked>Une capture attend son enregistrement. Ferme les réglages et utilise « Réessayer l’enregistrement » dans son dossier.</p>}
              {archiveTransferBusy && <p role="status">Vérification des archives…</p>}
              {completeImportPlan && <div className="save-import-confirm" aria-label="Prévisualisation de l’archive intégrale">
                <p><strong>{completeImportPlan.archive.campaign.profile.hunterName}</strong> · {completeImportPlan.archive.campaign.statistics.missionsCompleted} chasses terminées · contenu {completeImportPlan.archive.contentVersion}</p>
                <ul>{completeArchiveSummary(completeImportPlan.archive).map((line) => <li key={line}>{line}</li>)}</ul>
                <p>Fermez les autres fenêtres du jeu avant cette opération. Elle remplace la campagne et toutes les annexes indiquées. Une annexe absente retire la donnée correspondante pour cette campagne ; les archives THE PIT d’autres campagnes restent intactes. Exportez l’état actuel avant remplacement. Un changement local depuis cette prévisualisation annule la confirmation.</p>
                <button type="button" className="ghost-button danger" disabled={archiveTransferBusy || reserveCaptureWritePendingV1} onClick={confirmCompleteImport}>Confirmer le remplacement intégral</button>
                <button type="button" className="ghost-button" disabled={archiveTransferBusy} onClick={() => { ++archiveSelectionRef.current; setCompleteImportPlan(null); }}>Annuler l’import intégral</button>
              </div>}
              {importCandidate && <div className="save-import-confirm">
                <p><strong>{importCandidate.profile.hunterName}</strong> · {importCandidate.statistics.missionsCompleted} chasses terminées · {formatTime(importCandidate.profile.playTimeSeconds)}</p>
                <p>Cette opération remplace la campagne actuelle et retire sa chasse suspendue. Les archives THE PIT ne sont ni importées ni supprimées ; les données locales déjà liées à cette campagne seront reprises.</p>
                <button type="button" className="ghost-button danger" disabled={reserveCaptureWritePendingV1} onClick={confirmImport}>Confirmer le remplacement par cette archive</button>
                <button type="button" className="ghost-button" onClick={() => setImportCandidate(null)}>Annuler l’import</button>
              </div>}
              {saveTransferMessage && <p role="status">{saveTransferMessage}</p>}
              <p className="source-badge">Manette : croix ou stick pour naviguer, A pour valider, B pour revenir ; gauche/droite pour ajuster un réglage.</p>
            </section>
            <details className="game-credits">
              <summary>Crédits et statut du projet</summary>
              <GameVersionBadge />
              <p>Version de contenu {GAME_CONTENT_VERSION} · {GAME_CONTENT_LABEL}</p>
              <p>La Longue Chasse : projet original de fan inspiré de Predator. Création et intégration des visuels avec OpenAI ; ambiances et effets sonores procéduraux.</p>
              <p>Projet non commercial, sans affiliation officielle revendiquée. Les références de franchise restent identifiées dans le codex. Une diffusion commerciale et une certification sur consoles ou Steam Deck ne sont pas acquises.</p>
            </details>
            <div className="modal-actions">
              <button
                type="button"
                className="ghost-button danger"
                onClick={resetProgress}
                disabled={true}
              >
                {resetArmed
                  ? "Confirmer la réinitialisation"
                  : "Réinitialiser la progression"}
              </button>
              <button
                type="button"
                className="alien-button small"
                disabled={archiveTransferBusy}
                onClick={() => {
                  setCompleteImportPlan(null); setImportCandidate(null); ++archiveSelectionRef.current;
                  setSettingsOpen(false);
                  setResetArmed(false);
                }}
              >
                Fermer
              </button>
            </div>
          </section>
        </div>
      );

  if (!hydrated && !archiveRecoveryIssue) return <DeferredGameScreen />;

  if (archiveRecoveryIssue) return (
    <main className="game-shell" ref={gameShellRef} data-game-screen={screen}
      data-menu-gamepad-enabled={menuGamepadEnabled&&!warHeroOwnsInput} data-war-hero-input-owner={warHeroOwnsInput} data-war-hero-exit-ready={warHeroExitReady} data-game-content-version={GAME_CONTENT_VERSION}>
      <section className="screen panel-screen" role="alertdialog" aria-modal="true" aria-labelledby="archive-recovery-title">
        <div className="screen-safe">
          <h1 id="archive-recovery-title">Archives protégées</h1>
          <button type="button" className="ghost-button" onClick={onMainMenu}>Revenir au menu principal sans écrire</button>
          <p>{archiveRecoveryIssue}</p>
          <p>Le jeu attend la vérification du transfert. Les données du journal ne sont ni effacées ni publiées.</p>
          <div className="modal-actions">
            <button type="button" className="alien-button" disabled={archiveTransferBusy} onClick={retryArchiveRecovery}>Réessayer la récupération</button>
            <button type="button" className="ghost-button" onClick={exportRecoveryJournal}>Exporter le journal de récupération</button>
            <button type="button" className="ghost-button" onClick={exportCampaign}>Exporter la campagne en mémoire</button>
          </div>
          {saveTransferMessage && <p role="status">{saveTransferMessage}</p>}
        </div>
      </section>
    </main>
  );

  // V155: after a Hardcore death nothing else is played; the hunt screen stays until its death report.
  const hardcoreStatus = hardcoreStatusV155(save);
  if ((hardcoreStatus === "death-pending" || hardcoreStatus === "closed") && screen !== "mission" && !exileDuelLive) return (
    <main className="game-shell" ref={gameShellRef} data-game-screen={screen}
      data-menu-gamepad-enabled={menuGamepadEnabled&&!warHeroOwnsInput} data-war-hero-input-owner={warHeroOwnsInput} data-war-hero-exit-ready={warHeroExitReady} data-game-content-version={GAME_CONTENT_VERSION} data-campaign-session={entry.slotId} data-campaign-owner={entry.ownerCreatedAt}>
      <HardcoreChroniclePanelV155 save={save} busy={campaignSaveBusy} onClose={closeHardcoreChronicleSession} onMainMenu={() => { void returnToMainMenu(); }} />
      {campaignSaveMessage && <p role="status">{campaignSaveMessage}</p>}
    </main>
  );

  // V162: a chronicle closed by the Black God sacrifice is read-only; nothing else is played.
  if (blackGodStatusV162(save) === "sacrificed") return (
    <main className="game-shell" ref={gameShellRef} data-game-screen={screen}
      data-menu-gamepad-enabled={menuGamepadEnabled&&!warHeroOwnsInput} data-war-hero-input-owner={warHeroOwnsInput} data-war-hero-exit-ready={warHeroExitReady} data-game-content-version={GAME_CONTENT_VERSION} data-campaign-session={entry.slotId} data-campaign-owner={entry.ownerCreatedAt}>
      <BlackGodChronicleClosedV162 save={save} busy={campaignSaveBusy} onMainMenu={() => { void returnToMainMenu(); }} />
      {campaignSaveMessage && <p role="status">{campaignSaveMessage}</p>}
    </main>
  );

  // Exile finale: after a lost last hunt the chronicle is read-only.
  if (exileChronicleClosedV1(save) && !exileDuelLive) return (
    <main className="game-shell" ref={gameShellRef} data-game-screen={screen}
      data-menu-gamepad-enabled={menuGamepadEnabled&&!warHeroOwnsInput} data-war-hero-input-owner={warHeroOwnsInput} data-war-hero-exit-ready={warHeroExitReady} data-game-content-version={GAME_CONTENT_VERSION} data-campaign-session={entry.slotId} data-campaign-owner={entry.ownerCreatedAt}>
      <ExileChronicleClosedV1 save={save} busy={campaignSaveBusy} onMainMenu={() => { void returnToMainMenu(); }} />
      {campaignSaveMessage && <p role="status">{campaignSaveMessage}</p>}
    </main>
  );

  // Voluntary retirement closes this hunter's active slot, preserving the
  // same sealed testament used by the existing lineage selection.
  if (lifePathRetiredV1(save)) return (
    <main className="game-shell" ref={gameShellRef} data-game-screen="life-retired"
      data-game-content-version={GAME_CONTENT_VERSION} data-campaign-session={entry.slotId} data-campaign-owner={entry.ownerCreatedAt}>
      <section className="screen panel-screen"><div className="screen-safe">
        <Suspense fallback={<DeferredGameScreen />}>
          <LifeChronicleClosedV1 save={save} onMainMenu={onMainMenu} onExport={exportCampaign} exportMessage={saveTransferMessage} />
        </Suspense>
      </div></section>
    </main>
  );

  // The recovery journal takes over the same received hunter. Keeping the old
  // E receipt in the save must not mount its clan avatar behind this scene.
  if (rescueRecoverySceneR1EH && rescueRecoveryReadoutR1EH) return (
    <main ref={gameShellRef} className="game-shell" data-rescue-recovery-session-r1eh>
      <div className="screen-safe">
        <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Pause / réglages</button>
        <button type="button" className="ghost-button" onClick={() => { void returnToMainMenu(); }}>Menu · retour conservé</button>
        <SpaceRescueRecoverySceneR1EH save={save} readout={rescueRecoveryReadoutR1EH}
          suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89}
          onAction={onSpaceRouteActionV159} />
        {toast && <p role="status">{toast}</p>}
      </div>
      {settingsDialogR1EE}
    </main>
  );

  // The rescue journal owns the only rendered player during passage and reception.
  if (rescuePresenceR1EE.activeTransfer && rescuePresenceR1EE.readout) return (
    <main ref={gameShellRef} className="game-shell" data-rescue-player-session-r1ee>
      <div className="screen-safe">
        <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Pause / réglages</button>
        <SpaceRescueTransferSceneR1EE save={save} readout={rescuePresenceR1EE.readout}
          suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89}
          onAction={onSpaceRouteActionV159}
          onReturnToDeck={() => { setHubLocation('deck'); setScreen('deck'); }} />
        {toast && <p role="status">{toast}</p>}
      </div>
      {settingsDialogR1EE}
    </main>
  );
  if (rescuePresenceR1EE.clanArrival && (!RESCUE_CLAN_SCREENS_R1EE.has(screen) || hubLocation !== 'clan-ship')) return <DeferredGameScreen />;
  if (rescueInterventionActiveR1EF && screen !== 'map') return <DeferredGameScreen />;

  return (
    <PlanetaryClockContextV1.Provider value={reportPlanetarySceneV1}>
    <HuntFieldAudioProviderV275 createSceneAudio={createSceneAudio} createYautjaVocalAudio={createYautjaVocalAudio}
      mimicryCompletedV275={mimicryCompletedV276} mimicryProfileV276={save.mimicryProfileV276}
      commitMimicryProgramV276={commitMimicryProgramV276}>
    <LastLooksContext.Provider value={{ ledger: save.lastLooks, commit: commitLastLook, playSound: playGameplaySound,
      effectsLevel: save.settings.masterVolume * save.settings.effectsVolume }}>
    <main
      ref={gameShellRef} data-game-screen={screen}
      data-menu-gamepad-enabled={menuGamepadEnabled&&!warHeroOwnsInput} data-war-hero-input-owner={warHeroOwnsInput} data-war-hero-exit-ready={warHeroExitReady}
      className="game-shell"
      data-game-shell="yautja-long-hunt"
      data-high-contrast={
        screen === "mission"
          ? activeMissionSave.settings.highContrastVision
          : save.settings.highContrastVision
      }
      aria-label="Yautja : La Longue Chasse"
      data-game-content-version={GAME_CONTENT_VERSION}
      data-campaign-session={entry.slotId}
      data-campaign-location={campaignLocation}
      data-campaign-owner={entry.ownerCreatedAt}
    >
      <div hidden={screen === "homeworld" || screen === "sprite-library" || trophyTutorialOpen} inert={shipStationOpen || settingsOpen || screen === "sprite-library"}>{topBar}</div>

      {screen === "clan-war" && <section className="screen panel-screen" inert={settingsOpen}>
        <Suspense fallback={<DeferredGameScreen />}>
          <ClanWarPanelV85 save={save} initialPlanetId={spaceWarPlanetId ?? undefined}
            createSceneAudio={createSceneAudio} createYautjaVocalAudio={createYautjaVocalAudio} onClose={() => go(archiveReturnV85)}
            suspended={settingsOpen}
            commandOnly={!!rescuePresenceR1EE.clanArrival}
            heroHunter={importWarHeroHunterV116(save,resolveHunterPresentationV3(save,"multiplayer",normalizeHunterAppearanceV146).appearance,null,save.gauntletV134?.equippedId??null)}
            onHeroSound={playGameplaySound} onHeroMusicContext={setWarHeroMusicContext}
            onHeroInputOwnerChange={setWarHeroInputOwner} onHeroExitReadyChange={reportWarHeroExitReady}
            onGauntletSound={playGauntletSignal} onEquipGauntlet={equipGauntletCampaignV134} onClaimGauntletStudy={claimGauntletResearchV134}
            onNarrativeCommand={archiveReturnV85 === "clan-ship" ? onWarNarrativeCommandR2M035 : undefined}
            onConquestCommand={["deck", "clan-ship"].includes(archiveReturnV85) ? onConquestCommandR2M037 : undefined}
            campaignRoutesPanel={<SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} save={save}
              state={normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt)} ship={spacePersonalShipV159(save)}
              disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
              onAction={onSpaceRouteActionV159} travelContact={spaceTravelContactPromptV1}
              onWalkToRescueAirlock={() => go('deck')}
              rescuePlayerEntryRefusal={rescueEntryRefusalR1EE}
              boardingHistory={save.spaceBoardingJournalV2?.entries}
              incidentPilot={spaceRouteIncidentPilotPromptV1} rescueCrewReady={rescueCrewAvailableR1E} clanMarks={save.profile.clanMarks} />}
          />
        </Suspense>
      </section>}
      {screen === "sprite-library" && <Suspense fallback={<DeferredGameScreen />}>
        <RecentSpriteLibraryV85 onClose={() => go(archiveReturnV85)} />
      </Suspense>}

      {screen === "game-reserve" && hydrated && save.gameReserveV66 && <section inert={settingsOpen} data-game-reserve-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <GameReserveV66 key={save.createdAt + ":" + save.gameReserveV66.version + ":" + (save.gameReserveV66.reserveId ?? "legacy") + ":" + save.gameReserveV66.seed} checkpoint={save.gameReserveV66} bindings={save.settings.controlBindings}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} onOpenSettings={() => setSettingsOpen(true)}
            onCheckpoint={checkpointGameReserveV66} onExit={() => { if (entry.menuMode) return returnToMainMenu(); setScreen("clan-chronicle"); }} />
        </Suspense>
      </section>}

      {screen === "reserve-command" && hydrated && <Suspense fallback={<DeferredGameScreen />}>
        {captureExpeditionReadoutV2 ? <ReserveCaptureExpeditionPanelV2 save={save} readout={captureExpeditionReadoutV2}
          blocked={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy || campaignSaveBusy}
          pendingWrite={captureExpeditionWritePendingV2} failure={captureExpeditionFailureV2} message={captureExpeditionMessageV2}
          onLaunch={launchCaptureExpeditionV2} onSettle={settleCaptureExpeditionV2} onRetry={retryCaptureExpeditionV2}
          onClose={() => {
            const session = saveRef.current.reserveCaptureExpeditionV2;
            if (reserveCapturePendingUpdateRefV1.current !== null || captureExpeditionCandidateRefV2.current || session && session.status !== "settled") return;
            setCaptureExpeditionOpenV2(false); setCaptureExpeditionFailureV2(""); setCaptureExpeditionMessageV2("");
          }}
          scene={captureExpeditionSessionV2?.status === "active" ? <ReserveCaptureExpeditionRunV2 key={`${captureExpeditionSessionV2.config.sourceRunId}:${captureExpeditionSessionV2.biomaskReconciliationV4?.appliedRevision ?? 0}`}
            save={save} appearance={campaignAppearanceV146(save)} session={captureExpeditionSessionV2}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy || campaignSaveBusy || !gameFocusedV89 || captureExpeditionWritePendingV2 || !!captureExpeditionFailureV2}
            onCheckpoint={checkpointCaptureExpeditionV2} onSuspend={suspendCaptureExpeditionV2} onFinish={finishCaptureExpeditionV2}
            onUnavailableReturn={returnFromUnavailableCaptureV3}
            onReconcileBiomaskV4={reconcileCaptureBiomaskV4}
            onPersistMimicryProgramV276={commitCaptureMimicryProgramV2}
            onResumeFailure={() => setCaptureExpeditionFailureV2("Le point de reprise de cette capture n’a pas pu être rétabli. Il reste conservé ; aucune nouvelle rencontre n’a remplacé cette expédition.")}
            createYautjaVocalAudio={createYautjaVocalAudio} onSound={playGameplaySound} onMusicContext={setHuntMusicContext} /> : undefined} /> :
        <ReserveHuntCommandV1 save={save}
          context={{ shipId: selectedShipId, personalShipAvailable: mainMenuBrowserShipContextV81(save).personalShipAvailable === true }}
          blocked={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy || campaignSaveBusy}
          onCommand={orderReserveHunt}
          onCaptureExpedition={() => {
            if (reserveCapturePendingUpdateRefV1.current !== null || saveRef.current.reserveHuntV1?.active) return;
            setCaptureExpeditionOpenV2(true); setCaptureExpeditionFailureV2(""); setCaptureExpeditionMessageV2("");
          }}
          onClose={() => { if (saveRef.current.reserveHuntV1?.active) { reserveFieldExitRef.current?.saveAndExit(); } else go("clan-chronicle"); }}
          onLegacy={() => { openGameReserveV66(false); }}
          fieldSlot={save.reserveHuntV1?.active ? save.reserveHuntV1.active.hybrid ? <ReserveHuntFieldV2 key={save.reserveHuntV1.active.runId} save={save}
            onCommand={orderReserveHunt} reducedMotion={reducedMotionV90} exitRef={reserveFieldExitRef}
            createSceneAudio={createSceneAudio}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy || campaignSaveBusy || !gameFocusedV89}
            onExit={returnToMainMenu} onSettings={() => setSettingsOpen(true)} /> : <ReserveHuntFieldV1 key={save.reserveHuntV1.active.runId} save={save}
            onCommand={orderReserveHunt} reducedMotion={reducedMotionV90} exitRef={reserveFieldExitRef}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy || campaignSaveBusy || !gameFocusedV89}
            onExit={returnToMainMenu} onSettings={() => setSettingsOpen(true)} /> : undefined} />}
      </Suspense>}

      {screen === "solo-v90" && hydrated && save.soloV90 && <section inert={settingsOpen} data-solo-v90-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstHuntSoloV90 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV90.checkpoint} bindings={save.settings.controlBindings}
            reducedMotion={reducedMotionV90}
            templeBeforeCombat={save.prologue?.templeTriadFirstM017 === true && chronicleUsesLegacyRiteOrder(save.prologue.chronicle) && save.soloV70?.status !== "completed"}
            onEnterTemple={enterSoloV70}
            soundEnabled={save.settings.masterVolume > 0 && save.settings.effectsVolume > 0}
            masterVolume={save.settings.masterVolume} effectsVolume={save.settings.effectsVolume}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV90} onProgress={progressSoloV90}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV90} />
        </Suspense>
      </section>}

      {screen === "solo-v70" && hydrated && save.soloV70 && <section inert={settingsOpen} data-solo-v70-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstHuntSoloV70 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV70.checkpoint} bindings={save.settings.controlBindings}
            reducedMotion={reducedMotionV90}
            continueTriad={save.prologue?.templeTriadFirstM017 === true && chronicleUsesLegacyRiteOrder(save.prologue.chronicle) && soloV90NeedsScene(save.soloV90)}
            soundEnabled={save.settings.masterVolume > 0 && save.settings.effectsVolume > 0}
            masterVolume={save.settings.masterVolume} effectsVolume={save.settings.effectsVolume}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV70} onProgress={progressSoloV70}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV70} />
        </Suspense>
      </section>}

      {screen === "solo-v69" && hydrated && save.soloV69 && <section inert={settingsOpen} data-solo-v69-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstHuntSoloV69 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV69.checkpoint} bindings={save.settings.controlBindings}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV69} onProgress={progressSoloV69}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV69} />
        </Suspense>
      </section>}

      {screen === "solo-v68" && hydrated && save.soloV68 && <section inert={settingsOpen} data-solo-v68-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstHuntSoloV68 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV68.checkpoint} bindings={save.settings.controlBindings}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV68} onProgress={progressSoloV68}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV68} onRecognitionAudio={setRecognitionAudio} />
        </Suspense>
      </section>}

      {screen === "solo-v67" && hydrated && save.soloV67 && <section inert={settingsOpen} data-solo-v67-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstHuntSoloV67 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV67.checkpoint} bindings={save.settings.controlBindings}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV67} onProgress={progressSoloV67}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV67} />
        </Suspense>
      </section>}

      {screen === "solo-v66" && hydrated && save.soloV66 && <section inert={settingsOpen} data-solo-v66-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstTracksSoloV66 key={save.createdAt} trainingKey={trainingKey} checkpoint={save.soloV66.checkpoint} bindings={save.settings.controlBindings}
            externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} persistenceError={nurseryPersistenceError}
            onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointSoloV66} onProgress={progressSoloV66}
            onExit={returnToMainMenu} onReturnToCity={returnFromSoloV66} />
        </Suspense>
      </section>}

      {screen === "youth-training" && hydrated && save.youthTraining && <section inert={settingsOpen} data-youth-campaign>
          <Suspense fallback={<DeferredGameScreen />}>
            <YouthTrainingScreen key={save.createdAt} trainingKey={trainingKey} checkpoint={save.youthTraining.checkpoint}
              bindings={save.settings.controlBindings} externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy}
              persistenceError={nurseryPersistenceError} soundEnabled={save.settings.masterVolume > 0 && save.settings.effectsVolume > 0}
              masterVolume={save.settings.masterVolume} effectsVolume={save.settings.effectsVolume}
              onOpenSettings={() => setSettingsOpen(true)} onCheckpoint={checkpointYouth} onProgress={progressYouth} onExit={returnToMainMenu} onReturnToCity={returnFromYouthTraining} />
          </Suspense>
      </section>}

      {screen === "prologue" && hydrated && save.prologue && <section className="screen panel-screen" inert={settingsOpen} data-nursery-campaign>
        <div className="screen-safe">
          <div className="physical-deck-toolbar"><button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button></div>
          {nurseryChapterError && <div role="status" className="save-transfer"><p>{nurseryChapterError}</p><button type="button" onClick={() => { setNurseryChapterError(null); setNurseryChapterLoadAttempt(value => value + 1); }}>Réessayer le chargement de la cité</button></div>}
          <Suspense fallback={<DeferredGameScreen />}>
            <NurseryPrologueScreen key={save.createdAt} trainingKey={trainingKey} appearance={save.appearance} hunterName={save.profile.hunterName} checkpoint={save.prologue.checkpoint}
              originId={save.originV151?.source === "creation" ? save.originV151.originId : undefined}
              bindings={save.settings.controlBindings} nextChapterReady={nurseryNextChapterReady}
              externallyPaused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy}
              persistenceError={nurseryPersistenceError} soundEnabled={save.settings.masterVolume > 0 && save.settings.effectsVolume > 0}
              masterVolume={save.settings.masterVolume} effectsVolume={save.settings.effectsVolume}
              onCheckpoint={checkpointNursery} onComplete={completeNursery} onExit={returnToMainMenu} />
          </Suspense>
        </div>
      </section>}

      {screen === "title" && (
        <section className="screen title-screen" aria-labelledby="game-title">
          <div className="title-layout">
            <div className="title-panel">
              <p className="eyebrow">Chronique de chasse // 01</p>
              <h1 className="game-title" id="game-title">
                Yautja
                <span>La Longue Chasse</span>
              </h1>
              <GameVersionBadge />
              <p className="title-copy">
                Parcourez la galaxie depuis votre vaisseau, étudiez des proies
                dignes, choisissez l’arme juste et revenez avec un trophée — ou
                ne revenez pas.
              </p>
              <div className="title-actions">
                <button type="button" className="ghost-button" disabled={campaignSaveBusy} onClick={() => void returnToMainMenu()}>Menu principal · parties et sauvegardes</button>
                {resumableHunt && resumableMission && (
                  <button
                    type="button"
                    className="alien-button"
                    aria-label={`Reprendre la chasse : ${resumableMission.title}, ${formatTime(activeHuntElapsed(resumableHunt))}`}
                    onClick={resumeActiveHunt}
                  >
                    Reprendre la chasse
                    <span aria-hidden="true">
                      {" "}· {resumableMission.planetName} ·{" "}
                      {formatTime(activeHuntElapsed(resumableHunt))}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  className="alien-button"
                  onClick={() => {
                    void playSound("select");
                    go(save.clanShipDocking?.status === "aboard" || save.clanShipDocking?.status === "approach" ? "clan-ship" : "deck");
                  }}
                >
                  Jouer
                </button>
                <button type="button" className="ghost-button" onClick={() => { setChronicleReturnScreen("title"); go("clan-chronicle"); }}>
                  Dossier de campagne
                </button>
                {save.statistics.missionsStarted > 0 && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => openMap("deck")}
                  >
                    Contrats
                  </button>
                )}
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => setSettingsOpen(true)}
                >
                  Réglages
                </button>
              </div>
              <p className="title-foot">
                Fan game original non commercial · clavier · manette · tactile
                <br />
                {saveFailure
                  ? "Progression temporaire : sauvegarde locale indisponible"
                  : "Sauvegarde automatique sur cet appareil"}
              </p>
            </div>
            <div className="hero-stage" aria-hidden="true">
              <HunterRigPreview
                prostheticsVisualV1={hunterProstheticsVisualV1}
                className="hero-hunter-rig"
                appearance={campaignAppearanceV146(save)}
                armorId={save.loadout.armorId}
                weaponIds={save.loadout.weaponIds}
                gearIds={save.loadout.gearIds}
                gauntletVariantId={hunterGauntlet.equippedId}
                size="clamp(320px, 44svh, 500px)"
                aiming
                bladesExtended
              />
            </div>
          </div>
        </section>
      )}

      {screen === "queen-hunt" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <QueenHuntPanelV163 access={queenHuntAccess} onDescent={playQueenDescent}
            descentInPerson={{ seedKey: save.createdAt, onComplete: settleQueenDescentAction,
              hunter: { loadout: save.loadout, inventory: save.inventory, appearance: campaignAppearanceV146(save), difficulty: save.settings.difficultyId,
                controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
                reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake,
                highContrastVision: save.settings.highContrastVision, onSound: playGameplaySound } }}
            state={normalizeQueenHuntV163(save.queenHuntV163, save.createdAt)}
            departureRefusal={queenContractDepartureRefusalV1(save)}
            busy={queenHuntBusy} onTake={takeQueenHunt} onAbandon={abandonQueenHunt} onSettle={settleQueenContract}
            onClose={() => go("deck")} />
        </Suspense>
      )}

      {screen === "clan-chronicle" && (
        <section className="screen panel-screen" inert={settingsOpen || temporalDecisionOpen}>
          <div className="screen-safe">
            <div className="physical-deck-toolbar">
              <button type="button" className="ghost-button" disabled={campaignSaveBusy || archiveTransferBusy}
                onClick={() => setSettingsOpen(true)}>Pause / réglages</button>
              <button type="button" className="ghost-button" disabled={campaignSaveBusy || archiveTransferBusy}
                onClick={() => { void returnToMainMenu(); }}>Menu · progression conservée</button>
            </div>
            <button type="button" className="ghost-button" data-life-path-entry-v1
              disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !!activeLifeActivityV2(save) || reserveCaptureWritePendingV1}
              onClick={() => {
                if (reserveCapturePendingUpdateRefV1.current !== null) { setToast("Confirme l’enregistrement de la capture avant de changer de dossier."); return; }
                setLifePathsOpen(value => !value);
              }}>
              {lifePathsOpen ? "Consulter les rites et les rangs" : activeLifeActivityV2(save) ? "Reprendre l’opération de vie" : "Vie, fonctions et alliances"}
            </button>
            {!!rankChronologyAlertV1.length && <aside data-rank-temporal-preview-v1
              style={{padding:14,margin:"8px 0 16px",background:"#242822",
                border:"1px solid #b79d68",borderRadius:8,color:"#ece0be"}}>
              <strong>Époque et rang · {rankChronologyAlertV1.length} compagnon(s) historique(s) concerné(s)</strong>
              <p>Les rites de rang disponibles actuellement n’avancent pas automatiquement l’année.
                Mais le prochain voyage interstellaire peut faire partir les chasseurs ci-dessous.
                Termine leurs contrats de loyauté et les dialogues en attente avant de franchir leur échéance.</p>
              <ul>{rankChronologyAlertV1.map(item=><li key={item.id}
                data-rank-temporal-companion={item.id}>
                <strong>{item.name}</strong> — {item.film} ({item.fateYear}) :
                {" "}{item.arrivalsRemaining===0?"échéance déjà atteinte":
                  item.arrivalsRemaining===1?"dernier voyage avant départ":
                  item.arrivalsRemaining+" voyages restants"} ;
                {" "}loyauté {item.loyaltyCompleted}/{item.loyaltyTotal}.
                <span style={{display:"block",fontSize:12}}>{item.nextAction}</span>
              </li>)}</ul>
              <p>La confirmation obligatoire Annuler / Confirmer apparaît avant un voyage dangereux.
                Un futur rang ou une mission modifiant réellement l’année devra respecter le même contrôle.</p>
            </aside>}
            <Suspense fallback={<DeferredGameScreen />}>
              {lifePathsOpen ? <LifePathsPanelV1 save={save} onAction={onLifePathActionV1}
                apprenticePanel={<ApprenticeMentorshipPanelV2 save={save} onAction={onApprenticeActionV2}
                  onPrepareHunt={missionId => {
                    if (!elderRiteAvailable()) return;
                    const mission = MISSIONS.find(item => item.id === missionId);
                    if (mission) chooseMission(mission);
                  }}
                  onOpenCompanions={() => {
                    if (!elderRiteAvailable()) return;
                    go(saveRef.current.clanShipDocking?.status === "aboard" ? "clan-ship" : "deck",
                      "Rejoins les archives pour son accord de terrain, puis le quai pour son alcôve. Ton apprenti reste accompagné ; son état et ses exercices comptent avant le départ.");
                  }}
                  disabled={settingsOpen || temporalDecisionOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89} />}
                badBloodPanel={<BadBloodPredationPanelV2 save={save} onCommand={onBadBloodPredationCommandV2}
                  nativePanel={<BadBloodNativeHuntV3 save={save} onCommand={onBadBloodNativeCommandV3}
                    disabled={settingsOpen || temporalDecisionOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89} />}
                  disabled={settingsOpen || temporalDecisionOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89} />}
                disabled={settingsOpen || temporalDecisionOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89}
                onClose={() => {
                  if (activeLifeActivityV2(saveRef.current)) { setToast("Consigne le retour ou prépare le repli avant de fermer l’opération. Le menu permet de sauvegarder et reprendre plus tard."); return; }
                  setLifePathsOpen(false);
                }}
                onNavigate={destination => {
                  if (!elderRiteAvailable()) { setToast("Consigne le retour ou prépare le repli avant de changer d’activité."); return; }
                  if (destination === "clan-chronicle") { setLifePathsOpen(false); return; }
                  const returnScreen = chronicleReturnScreen === "homeworld" ? "homeworld" : "deck";
                  if (destination === "clan-war") { setSpaceWarPlanetId(null); setArchiveReturnV85(returnScreen); go("clan-war"); }
                  else if (destination === "reserve") go("reserve-command");
                  else {
                    if (destination === "justice") setJusticeJurisdiction("homeworld");
                    openStationScreen(destination, returnScreen);
                  }
                }} /> : <>
              <LastLooksArchive />
              <ClanChroniclePanel save={save} onGameReserveV66={openGameReserveV66} onReserveCommand={() => go("reserve-command")} onClose={() => go(chronicleReturnScreen)}
                navigationLocked={reserveCaptureWritePendingV1}
                reserveSurveyPanel={<ReserveSurveyPanel save={save} onOrder={orderReserveSurvey}
                  blocked={reserveSurveyAccess(save, mainMenuBrowserShipContextV81(save))}
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || reserveCaptureWritePendingV1} />}
                clanLeaderPanel={<ClanLeaderPanelV212 state={save.clanLeaderV212} ctx={clanLeaderContextV212(save)} onCommand={onClanLeaderCommandV212}
                  disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || reserveCaptureWritePendingV1} />}
                endgamePanel={<EndgamePanelV213 state={save.endgameV213} ctx={endgameContextV213(save)} onCommand={onEndgameCommandV213}
                  playerPresentation={{ name: save.profile.hunterName, appearance: campaignAppearanceV146(save), loadout: save.loadout,
                    gauntletVariantId: hunterGauntlet.equippedId, heavyWear: save.customizationV146?.heavyWear }} reducedMotion={reducedMotionV90}
                  intake={getReserveHuntView(save, { shipId: selectedShipId, personalShipAvailable: mainMenuBrowserShipContextV81(save).personalShipAvailable === true }).intake}
                  intakeRevision={save.reserveHuntV1?.revision ?? 0} onIntakeCommand={onReserveCaptureIntakeV1}
                  disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89} />}
                onQuatzaCommand={onQuatzaCommand} onBloodedTempleCommand={onBloodedTempleCommandV174} onEliteRecognitionCommand={onEliteRecognitionCommandV174} onMaskCeremony={onQuatzaMaskCeremony}
                quatzaSuspended={settingsOpen || temporalDecisionOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt || !gameFocusedV89}
                onPassageCommand={onElderPassageCommand} onMentoringCommand={onElderMentoringCommand} onAssemblyCommand={onElderAssemblyCommand} onMasteryCommand={onEliteMasteryCommand}
                onOpenCradle={campaignSaveBusy || archiveTransferBusy || archiveRecoveryIssue || resumableHunt
                  ? undefined : () => go("buried-cradle-briefing")} />
              </>}
            </Suspense>
            {!lifePathsOpen && <p className="source-badge">
              <button type="button" className="ghost-button" data-warp-entry-v165 disabled={reserveCaptureWritePendingV1}
                onClick={() => { setWarpReturnScreen("clan-chronicle"); go("warp-epochs"); }}>
                Warp · expéditions temporelles
              </button>
            </p>}
          </div>
        </section>
      )}

      {screen === "warp-epochs" && (
        <section className="screen panel-screen" inert={settingsOpen}>
          <div className="screen-safe">
            <Suspense fallback={<DeferredGameScreen />}>
              {exileFinaleOpen ? <ExileFinaleV1 save={save} onCommand={commandExileFinaleSession} onDuelLive={setExileDuelLive}
                disabled={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt || !!pendingHuntResult}
                onSound={playGameplaySound} onMusicContext={setHuntMusicContext} onClose={() => setExileFinaleOpen(false)} /> :
              <WarpEpochsPanelV165 save={save} onOpenExileFinale={() => setExileFinaleOpen(true)} createYautjaVocalAudio={createYautjaVocalAudio} onSound={playGameplaySound} shipContext={mainMenuBrowserShipContextV81(save)}
                suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy ||
                  !!resumableHunt || !!pendingHuntResult}
                onPersist={(state, clearLegacyTantalus) => {
                  const current = saveRef.current;
                  const prototypeChangedV9 = JSON.stringify(current.warpEpochsV165?.prototypeLeadV9) !== JSON.stringify(state.prototypeLeadV9);
                  const prototypeChangedV10 = JSON.stringify(current.warpEpochsV165?.prototypeSearchV10) !== JSON.stringify(state.prototypeSearchV10);
                  if ((prototypeChangedV9 || prototypeChangedV10) && (settingsOpen || archiveTransferBusy || archiveRecoveryIssue ||
                      campaignSaveBusy || resumableHunt || pendingHuntResult || activeHuntSessionRef.current)) {
                    setToast("Le relevé attend la fin de la chasse ou de l’opération de sauvegarde en cours.");
                    return false;
                  }
                  const update: Partial<Pick<SaveGame, "warpEpochsV165" | "tantalusV164" | "prologue">> = {
                    warpEpochsV165: state, ...(clearLegacyTantalus ? { tantalusV164: null } : {}),
                  };
                  if (state.commonRouteR2 && state.warpModuleInstalled && !current.warpEpochsV165?.warpModuleInstalled && current.prologue) {
                    const proof = CHRONICLE_EVIDENCE.find(entry => entry.id === "warp-module-quest")!;
                    const receipt = recordChronicleEvidence(current.prologue.chronicle, { id: proof.id, sourceId: proof.sourceId });
                    if (!receipt.accepted || !receipt.changed) return false;
                    update.prologue = { ...current.prologue, chronicle: receipt.state };
                  }
                  return persistSocialProgress(update);
                }}
                onClose={() => go(warpReturnScreen)} onOpenNavigation={() => go("map")} />}
            </Suspense>
          </div>
        </section>
      )}

      {firstShock && save.prologue && <section className="screen panel-screen" inert={settingsOpen} data-nursery-origin-episode>
        <div className="screen-safe">
          <div className="physical-deck-toolbar"><button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button><button type="button" className="ghost-button" onClick={() => void returnToMainMenu()}>Menu principal</button></div>
          <Suspense fallback={<DeferredGameScreen />}>
            <OriginFirstShockO6 key={save.createdAt} trainingKey={trainingKey} record={firstShock} checkpoint={save.prologue.checkpoint}
              bindings={save.settings.controlBindings} paused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy}
              persistenceError={nurseryPersistenceError} onOrder={advanceFirstShock} />
          </Suspense>
        </div>
      </section>}

      {cohortRace && save.prologue && <section className="screen panel-screen" inert={settingsOpen} data-nursery-origin-course>
        <div className="screen-safe">
          <div className="physical-deck-toolbar"><button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button><button type="button" className="ghost-button" onClick={() => void returnToMainMenu()}>Menu principal</button></div>
          <Suspense fallback={<DeferredGameScreen />}>
            <OriginCohortRaceO6 key={save.createdAt} trainingKey={trainingKey} record={cohortRace} checkpoint={save.prologue.checkpoint}
              bindings={save.settings.controlBindings} paused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy}
              persistenceError={nurseryPersistenceError} onOrder={advanceCohortRace} />
          </Suspense>
        </div>
      </section>}

      {rivalRace && <section className="screen panel-screen" inert={settingsOpen} data-o6-rival-roofs>
        <div className="screen-safe">
          <div className="physical-deck-toolbar">
            <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button>
            <button type="button" className="ghost-button" onClick={() => void returnToMainMenu()}>Menu principal</button>
          </div>
          <Suspense fallback={<DeferredGameScreen />}>
            <OriginRivalRaceO6 key={save.createdAt} trainingKey={trainingKey} record={rivalRace} bindings={save.settings.controlBindings}
              paused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} onOrder={advanceRivalRace} />
          </Suspense>
        </div>
      </section>}

      {littleTrail && <section className="screen panel-screen" inert={settingsOpen} data-o6-little-trail>
        <div className="screen-safe">
          <div className="physical-deck-toolbar">
            <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button>
            <button type="button" className="ghost-button" onClick={() => void returnToMainMenu()}>Menu principal</button>
          </div>
          <Suspense fallback={<DeferredGameScreen />}>
            <OriginLittleTrailO6 key={save.createdAt} trainingKey={trainingKey} record={littleTrail} bindings={save.settings.controlBindings}
              paused={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} onOrder={advanceLittleTrail} onCue={playLittleTrailCue} />
          </Suspense>
        </div>
      </section>}

      {homeworldMounted && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" hidden={screen !== "homeworld"} inert={screen !== "homeworld" || settingsOpen || trophyWorkshop !== null || regionHuntActiveV1}>
            <div className="screen-safe">
              <ClanPaletteContextV146.Provider value={save.customizationV146?.clanPalette ?? null}>
              <HomeworldHub key={save.createdAt} save={save} gauntletVariantId={hunterGauntlet.equippedId} selectedShipId={selectedShipId} arrivalV67={homeworldArrivalV67}
                navigation={<>
                {!save.prologue && <button type="button" className="ghost-button" onClick={() => openMap("homeworld")}>Carte galactique</button>}
                {canStartCohortRaceO6(save) && <button type="button" className="ghost-button" data-o6-cohort-entry
                  disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
                  onClick={joinCohortRace}>Retour à la cour · Course des sacs</button>}
                <button type="button" className="ghost-button" onClick={() => {
                  setJusticeJurisdiction("homeworld"); openStationScreen("justice", "homeworld");
                }}>Dossier · {getJusticeStatus(save.justice).label}</button>
                <button type="button" className="ghost-button" data-life-homeworld-entry-v1
                  disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt}
                  onClick={() => { setLifePathsOpen(true); setChronicleReturnScreen("homeworld"); go("clan-chronicle"); }}>
                  Vie, fonctions et alliances
                </button>
                {(canEnterQuatza(save, "triad") || quatzaMaskCeremonyReadyL03(save) || !!save.bloodedTempleV174 || templeAvailableV174(save)) && <button type="button" className="ghost-button" data-open-quatza-homeworld
                  disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt}
                  onClick={() => { setChronicleReturnScreen("homeworld"); go("clan-chronicle"); }}>
                  {save.bloodedTempleV174 ? "Dossier de campagne · rites" : "Dossier de campagne · Quatza-Rij"}
                </button>}
                {!save.prologue && <button type="button" className="ghost-button" onClick={() => go("deck")}>Rejoindre le vaisseau</button>}
                <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages</button>
                <button type="button" className="ghost-button" onClick={openShipAcquisitionV89}>Chantier naval · inspection</button>
                <button type="button" className="ghost-button" onClick={() => { setSpaceWarPlanetId(null); setArchiveReturnV85("homeworld"); setScreen("clan-war"); }}>Guerres des clans · exercices</button>
                <button type="button" className="ghost-button" onClick={() => { setArchiveReturnV85("homeworld"); setScreen("sprite-library"); }}>Archives visuelles</button>
                </>}
                welcome={save.prologue?.status === "completed" && <section className="save-transfer" aria-label="Accueil Unblooded" data-unblooded-welcome>
                  {usesHomeworldYouthAppearanceV69(save) && <TrainingPortraitV214 appearance={save.appearance} />}
                <h2>{campaignWelcomeV69(save).title}</h2>
                <p>{save.profile.hunterName}, {campaignWelcomeV69(save).intro}</p>
                <p>{campaignWelcomeV69(save).next}</p>
              </section>}
                suspended={screen !== "homeworld" || settingsOpen || trophyWorkshop !== null || regionHuntActiveV1}
                onRegionHuntV1={startRegionHuntV1} regionHuntIdsV1={HOMEWORLD_REGION_HUNT_IDS_V1}
                onBadlandsCoastV1={() => startBadlandsNativeV1("homeworld")}
                onAmengiCampaignV1={() => startAmengiCampaignV1("homeworld")}
                kennelLockedByHunt={!!resumableHunt}
                onKennelActionV147={action => {
                  if (resumableHunt || activeHuntSessionRef.current) {
                    setToast("Reprends ou abandonne la chasse suspendue avant de gérer le chenil.");
                    return false;
                  }
                  const current = saveRef.current;
                  const admissions = residentKennelAdmissionsV147(current, loadShipProgression(current).selectedShipId);
                  const change = applyKennelActionV147(current, action, HOUND_KENNEL_LOCATION_V147, admissions);
                  if (!change.ok) { setToast(kennelRefusalTextV147(change.reason)); return false; }
                  const persisted = persistSocialProgress({
                    houndsV147: change.houndsV147,
                    ...(change.clanMarks !== current.profile.clanMarks
                      ? { profile: { ...current.profile, clanMarks: change.clanMarks } } : {}),
                  });
                  if (persisted) setToast(change.message);
                  return persisted;
                }}
                onKennelHarnessForgeV18={(houndId,clanId)=>{
                  const current=saveRef.current;
                  if(!sessionAliveRef.current||current.createdAt!==entry.ownerCreatedAt||
                     screen!=="homeworld"||settingsOpen||archiveTransferBusy||!!archiveRecoveryIssue||
                     campaignSaveBusy||!!resumableHunt||!!activeHuntSessionRef.current){
                    setToast("Chenil ou session de sauvegarde indisponible pour cette fabrication.");
                    return false;
                  }
                  const animal=current.houndsV147?.hounds.find(h=>h.id===houndId);
                  const admissions=residentKennelAdmissionsV147(current,loadShipProgression(current).selectedShipId);
                  const permitted=!animal||!isResidentHoundIdV147(animal.catalogueId)||
                    admissions.includes(animal.catalogueId);
                  const forged=forgeHoundHarnessV18(current,houndId,clanId,{atKennel:true,residentAdmitted:permitted});
                  if(!forged.ok){setToast(forged.message);return false;}
                  const committed=persistSocialProgress({
                    houndsV147:forged.save.houndsV147,
                    inventory:forged.save.inventory,
                  });
                  setToast(committed?forged.message:"Fabrication non enregistrée : ni matériau ni harnais attribué.");
                  return committed;
                }}
                onProgress={persistHomeworldProgress}
                onAdjutantAppointment={(homeworld, prologue) => persistSocialProgress({ homeworld, prologue })}
                onRegionalLoopM014={openRegionalLoopM014}
                regionalLoopM014Admission={showRegionalLoopM014}
                onService={openHomeworldService} onYouthTraining={enterYouthTraining} onChildhoodSound={playGameplaySound} onChildhoodCeremonyAudio={setCeremonyAudio} onSoloV66={enterSoloV66} onSoloV67={enterSoloV67} onSoloV68={enterSoloV68} onSoloV69={enterSoloV69} onSoloV70={enterSoloV70} onSoloV90={enterSoloV90} onRegionV68={openHomeworldRegionV68} onMinorArcsV160={persistMinorArcsV160}
                onReturnShip={() => go("deck")} onExpedition={openHomeworldExpedition} onNotify={setToast} />
              </ClanPaletteContextV146.Provider>
            </div>
          </section>
        </Suspense>
      )}

      {screen === "mausoleum" && (<Suspense fallback={<DeferredGameScreen />}><Mausoleum key={save.createdAt} save={save} suspended={settingsOpen} source={stationReturnScreen === "homeworld" ? "homeworld" : "menu"} onProgress={progress => persistHomeworldProgress({ ...saveRef.current.homeworld, mausoleum: progress })} onSound={playGameplaySound} onExit={() => go(stationReturnScreen)} onLineage={commitHeritageLineageV152} heritage={<><section data-mausoleum-amengi-memory>
        <h3>Le biomask ancestral · La Première Chasse</h3>
        <p>{amengiMemoryUnlockedV1(save.amengiCampaignV1, save.createdAt)
          ? "Le reliquaire retrouvé sous les statues conserve des fragments de la révolte de Kaail. Approche le masque pour revivre ces passages."
          : "Un reliquaire est encore dissimulé sous les statues de la Rive des Idoles. La piste « Sous les idoles » commence au seuil du Désert de Verre."}</p>
        <button type="button" className="button" data-amengi-memory-open disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !amengiMemoryUnlockedV1(save.amengiCampaignV1, save.createdAt)}
          onClick={() => startAmengiCampaignV1("mausoleum")}>Revivre La Première Chasse</button>
      </section><HeritagePanelV152 save={save} disabled={settingsOpen} onAction={heritageActionV152} /><BlackGodPanelV162 save={save} disabled={settingsOpen || campaignSaveBusy} onTrialEnd={recordBlackGodTrialSession} onSacrifice={sacrificeBlackGodSession} /></>} /></Suspense>)}
      {screen === "earth-okavango-v171" && <section className="screen panel-screen" inert={settingsOpen}>
        <Suspense fallback={<DeferredGameScreen />}>
          <EarthOkavangoV171 key={save.createdAt} view={earthViewV171} appearance={campaignAppearanceV146(save)} loadout={save.loadout}
            voiceVolume={save.settings.masterVolume * save.settings.effectsVolume}
            fieldAdmission={earthAccessV171.allowed ? earthAccessV171.fieldAdmission : undefined}
            blocked={settingsOpen || !earthAccessV171.allowed || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
            notice={earthNoticeV171} onOrder={commandEarthV171}
            inPerson={{ onSettle: settleEarthRealtime, hunter: { loadout: save.loadout, inventory: save.inventory, appearance: campaignAppearanceV146(save),
              ownerSaveCreatedAt: save.createdAt,
              settlementContextV1: earthRealtimeSettlementContextV1(save.earthV171, earthOkavangoAccessV171(save, selectedShipId)),
              prostheticsVisualV1: hunterProstheticsVisualV1,
              playerRecoverySpeedV1: playerProstheticsEffectsV1(save.prostheticsV1, save.createdAt).moveSpeedMultiplier,
              playerInjuryModeV1: inspectPlayerProstheticsV1(save.prostheticsV1, save.createdAt).state?.mode ?? "standard",
              difficulty: save.settings.difficultyId, controlBindings: save.settings.controlBindings,
              huntAccessibility: save.settings.huntAccessibility, reducedGore: save.settings.reducedGore,
              screenShake: save.settings.screenShake, highContrastVision: save.settings.highContrastVision, onSound: playGameplaySound } }}
            onClose={() => go(earthViewV171.phase === "returned" ? "deck" : "map")}
            onSettings={() => setSettingsOpen(true)} />
        </Suspense>
      </section>}

      {screen === 'first-interstellar-v173' && <section inert={settingsOpen}>
        <Suspense fallback={<DeferredGameScreen />}>
          <FirstInterstellarV173 key={save.createdAt} owner={save.createdAt} state={save.firstInterstellarV173 ?? null}
            access={firstJourneyAccess(save)} onAction={onFirstInterstellarAction} onExit={() => go('deck')}
            onOpenSettings={() => setSettingsOpen(true)} />
        </Suspense>
      </section>}
      {screen === "player-anchorage" && save.playerAnchorage && <section className="screen panel-screen">
        <div className="screen-safe">
          <Suspense fallback={<DeferredGameScreen />}>
            <PlayerAnchorage key={save.createdAt} state={save.playerAnchorage} appearance={campaignAppearanceV146(save)} loadout={save.loadout}
              suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
              onAction={commandPlayerAnchorage} onBack={() => go("deck")}
              onService={service => service === "forge" ? openStationScreen("armory", "deck") : service === "gallery" ? openStationScreen("trophies", "deck") : go("clan-ship")} />
          </Suspense>
        </div>
      </section>}
      {screen === 'ship-acquisition-v89' && <section inert={settingsOpen} data-ship-acquisition-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <ShipAcquisitionV89 key={save.createdAt} appearance={campaignAppearanceV146(save)} loadout={save.loadout}
            controlled={{ state: save.shipAcquisitionV89 ?? null, context: shipAcquisitionContextV89(save), onAction: onShipAcquisitionActionV89 }}
            onOpenSettings={() => setSettingsOpen(true)} onExit={() => go(shipAcquisitionReturnV89)} />
        </Suspense>
      </section>}

      {screen === "homeworld-regional-loop-m014" && hydrated && save.homeworld.regionalLoopM014 && (
        <section className="screen panel-screen" inert={settingsOpen}>
          <Suspense fallback={<DeferredGameScreen />}>
            <HomeworldRegionalLoopM014 trainingKey={trainingKey} loop={save.homeworld.regionalLoopM014} suspended={regionalLoopSuspendedM014}
              notice={regionalLoopNoticeM014} onCommand={commandRegionalLoopM014} onCity={reachCityRegionalLoopM014}
              onSettings={() => setSettingsOpen(true)} />
          </Suspense>
        </section>
      )}
      {screen === "legacy-finale-r2" && legacyVisitR2 && <section className="screen panel-screen" inert={settingsOpen}>
        <div className="screen-safe">
          <Suspense fallback={<DeferredGameScreen />}>
            <LegacyFinaleSceneR2 key={save.createdAt + ":" + legacyVisitR2.scene + ":" + legacyVisitR2.site.id}
              scene={legacyVisitR2.scene} site={legacyVisitR2.site} siteLabel={legacyVisitR2.siteLabel}
              noviceWaiting={legacyVisitR2.scene === "epilogue" && legacyVisitR2.site.kind === "residence" &&
                noviceDeparture?.stage === "waiting"}
              identity={save} state={save.legacyFinaleR2} endingTitle={originEndingV170(legacyOriginEndingR2(save))?.title ?? ""}
              disabled={legacySuspendedR2} notice={legacyNoticeR2} onCommand={onLegacyCommandR2} onClose={closeLegacyFinaleR2}
              belongings={legacyHaltReadout ? legacyHaltReadout.belongings :
                legacyVisitR2.site.kind === "clan-ship" ? legacyClanReadoutR2.belongings :
                [...(legacyPersonalReadout?.belongings ?? []),
                ...(legacyVisitR2.site.kind === "residence" ? residenceTrophiesR2M038(save, legacyVisitR2.site.id) :
                  save.trophies.filter(item => isPersonalShipTrophyDisplayV147(save.trophyUsagesV147?.assignments[item.id])))
                  .map(item => item.targetName)]}
              relations={legacyPersonalReadout ? legacyPersonalReadout.relations : legacyHaltReadout ? legacyHaltReadout.relations :
                legacyVisitR2.site.kind === "clan-ship" ? legacyClanReadoutR2.relations :
                Object.values(save.originV151?.relations ?? {}).map(item => item.name)} />
          </Suspense>
        </div>
      </section>}
      {screen === "homeworld-region-v68" && hydrated && save.homeworldRegionV68 && <section inert={settingsOpen} data-homeworld-region-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <HomeworldRegionV68 contractsValue={save.homeworld.contractsV68} key={save.createdAt+":"+save.homeworldRegionV68.runId} save={save} gauntletVariantId={hunterGauntlet.equippedId} regionId={save.homeworldRegionV68.regionId} checkpoint={save.homeworldRegionV68}
            suspended={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy} onCheckpoint={checkpointHomeworldRegionV68}
            onFieldEvent={fieldHomeworldRegionV68} onTrainingYardO6={setupTrainingYardO6} onBibleSceneAction={bibleActionHomeworldV86} onReachCity={reachCityHomeworldRegionV68} onOpenSettings={() => setSettingsOpen(true)}
            onOpenHaltEpilogue={legacyOriginEndingR2(save) && (!save.legacyFinaleR2?.epilogue ||
              save.legacyFinaleR2.epilogue.site.kind === "halt") ? openLegacyHaltEpilogueR2 : undefined}
            residenceV149={(buildingId: string, disabled: boolean, threshold = false) => {
              const house = houseForBuildingV149(save.homeworldRegionV68!.regionId, buildingId);
              if (!house) return null;
              const legacySite = legacyOriginEndingR2(save) ? legacyResidenceSiteR2(save, house.id) : null;
              return <>
                <ResidencePanelV149 house={house} residence={save.residenceV149} rankId={save.profile.rankId} disabled={disabled} threshold={threshold}
                  forgingSave={save} onForge={clanId=>craftResidenceSconceActionV1(house.id,clanId)}
                  displayedTrophies={residenceTrophiesR2M038(save, house.id)}
                  regionAllowed={regionId => canEnterHomeworldRegionV68(save, regionId).allowed} onAction={action => residenceActionV149(house.id, action)} />
                {legacySite && !legacySceneRefusalR2(save, legacySite, "cohort") && <button type="button" className="ghost-button"
                  data-open-legacy-cohort-r2 data-legacy-cohort-entry={threshold ? "threshold" : "service"}
                  disabled={disabled || legacySuspendedR2} onClick={() => openLegacyFinaleR2("cohort", legacySite, house.title)}>
                  {threshold ? "Recevoir la nouvelle cohorte au seuil" : "Accueillir la nouvelle cohorte"}
                </button>}
                {!threshold && <>
                  <ResidenceLifePanelV150 house={house} residence={save.residenceV149} life={save.residenceLifeV150} rankId={save.profile.rankId} disabled={disabled}
                    regionAllowed={regionId => canEnterHomeworldRegionV68(save, regionId).allowed} onAction={residenceLifeActionV150} />
                  <OriginTransitionPanelV151 house={house} residence={save.residenceV149} origin={save.originV151} rankId={save.profile.rankId} disabled={disabled}
                    regionAllowed={regionId => canEnterHomeworldRegionV68(save, regionId).allowed} onAction={originActionV151} />
                  <HouseScenesPanelV154 house={house} residence={save.residenceV149} life={save.residenceLifeV150} scenes={save.residenceScenesV154}
                    region={save.homeworldRegionV68 ? { runId: save.homeworldRegionV68.runId, tick: save.homeworldRegionV68.tick } : null} rankId={save.profile.rankId} disabled={disabled}
                    regionAllowed={(regionId: string) => canEnterHomeworldRegionV68(save, regionId).allowed} onAction={residenceSceneActionV154}
                    stock={(() => { const objects = normalizePathObjectsV158(save.pathObjectsV158) ?? emptyPathObjectsV158(); return { materials: objects.materials, receipts: objects.receipts }; })()} />
                  {legacySite && !legacySceneRefusalR2(save, legacySite, "epilogue") &&
                    <button type="button" className="ghost-button" data-open-legacy-epilogue-r2 disabled={disabled || legacySuspendedR2}
                      onClick={() => openLegacyFinaleR2("epilogue", legacySite, house.title)}>Revoir les traces du foyer</button>}
                  <HouseMaterialsPanelV158 house={house} objects={save.pathObjectsV158} clanMarks={save.profile.clanMarks} disabled={disabled} onBuy={buyMaterialActionV158} />
                </>}
              </>;
            }}
            guestsV150={(view: { regionId: string; runId: string; tick: number; zone: string; buildingId: string | null }) => guestsInSceneV150(normalizeResidenceLifeV150(save.residenceLifeV150) ?? emptyResidenceLifeV150(), view)}
            pathMissionV158={(disabled: boolean) => {
              // Read from the last durable checkpoint, the same state the action handler checks.
              const checkpoint = save.homeworldRegionV68;
              if (!checkpoint) return null;
              const place = { atWorkshop: false, region: { regionId: checkpoint.regionId, runId: checkpoint.runId, zone: checkpoint.zone, eventReceipts: checkpoint.eventReceipts } };
              return <PathMissionPanelV158 origin={save.originV151} objects={save.pathObjectsV158} rankId={save.profile.rankId} disabled={disabled}
                place={place} onAction={(action: PathMissionActionV158) => pathMissionActionV158(action, place)} />;
            }} />
        </Suspense>
      </section>}
      {screen === "homeworld-passage-v67" && hydrated && save.homeworldPassageV67 && <section inert={settingsOpen} data-homeworld-passage-campaign>
        <Suspense fallback={<DeferredGameScreen />}>
          <HomeworldPassageV67 key={save.createdAt + ":" + save.homeworldPassageV67.journeyId + ":" + save.homeworldPassageV67.direction}
            save={save} gauntletVariantId={hunterGauntlet.equippedId} regionId={save.homeworldPassageV67.regionId} checkpoint={save.homeworldPassageV67} direction={save.homeworldPassageV67.direction}
            suspended={settingsOpen || Boolean(archiveRecoveryIssue) || archiveTransferBusy}
            onCheckpoint={checkpointHomeworldPassageV67} onReachBiome={reachHomeworldBiomeV67} onReachCity={reachHomeworldCityV67}
            onOpenSettings={() => setSettingsOpen(true)} />
        </Suspense>
      </section>}

      {screen === "homeworld-expedition" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen">
            <div className="screen-safe">
              <HomeworldExpedition key={save.createdAt} save={save} suspended={settingsOpen}
                onComplete={completeHomeworldExpedition} onExit={returnByHomeworldPassageV67} />
            </div>
          </section>
        </Suspense>
      )}

      {screen === "glass-desert-expedition" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen">
            <div className="screen-safe">
              <GlassDesertExpedition key={save.createdAt} save={save} suspended={settingsOpen}
                onComplete={completeGlassDesert} onExit={returnByHomeworldPassageV67} />
            </div>
          </section>
        </Suspense>
      )}

      {screen === 'buried-cradle-briefing' && <section className="screen panel-screen">
        <div className="screen-safe">
          <PanelHeader eyebrow="Xeno Prime · Après les huit chasses" title="Le Berceau enfoui"
            subtitle="Depuis la lèvre de la ruche, descends vers le bassin de la reine. La reine vaincue et la crête rapportée sont deux preuves distinctes."
            id="buried-cradle-heading" onBack={() => go('deck')} />
          <div className="briefing-layout"><article className="panel" style={{ padding: 24 }}>
            <h3>Préparer l’expédition</h3>
            <p>Douze lieux reliés, deux détours facultatifs, trois raccourcis et une arène à plusieurs hauteurs. Les balises de repli restent accessibles à pied.</p>
            <p>Deux reprises intermédiaires en Young Blood, une en Hunter, aucune en Élite ou Elder. La balise d’entrée reste le point de départ.</p>
            {save.buriedCradle?.status === 'suspended' && <p role="status">L’expédition est suspendue sur Xeno Prime. Reprends l’exploration et rejoins une balise de repli pour rentrer à bord. {save.buriedCradle.snapshot ? 'La position, la santé et le combat enregistrés sont conservés.' : 'Sans relevé de position, la reprise se fait à la balise et la reine vivante retrouve ses défenses.'}</p>}
            {(() => {
              const fleet = hydrated ? loadShipProgression(save) : { selectedShipId, unlockedShipIds: [] };
              const access = evaluateBuriedCradleAccess(save, fleet.selectedShipId, fleet.unlockedShipIds);
              const state = save.buriedCradle;
              return <><ul>{access.missing.map(message => <li key={message}>{message}</li>)}</ul>
                {!state && access.allowed && <Suspense fallback={<DeferredGameScreen />}>
                  <BuriedCradleApproach appearance={campaignAppearanceV146(save)} loadout={save.loadout}
                    disabled={campaignSaveBusy || settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !gameFocusedV89}
                    onComplete={approach => commitCradleAction({ type: 'prepare', approach })} />
                </Suspense>}
                {state?.approach && <p data-cradle-approach-receipt>{state.approach.route === 'reconnaissance'
                  ? 'Reconnaissance consignée à la balise.' : 'Itinéraire direct consigné à la balise.'}</p>}
                {state && (['prepared', 'suspended', 'active'].includes(state.status) || state.status === 'reported' && !state.crownDelivered) && <button type="button" className="alien-button"
                  disabled={!access.allowed || campaignSaveBusy || settingsOpen} onClick={() => commitCradleAction({ type: 'depart' })}>
                  {state.status === 'prepared' ? 'Rejoindre Xeno Prime' : state.status === 'reported' ? 'Repartir en expédition'
                    : state.snapshot ? 'Reprendre au point enregistré' : `Reprendre à la balise ${state.progress.checkpointId}`}</button>}
                {state?.status === 'extracted' && !state.returnVisit && <button type="button" className="alien-button" disabled={campaignSaveBusy || settingsOpen}
                  onClick={() => commitCradleAction({ type: 'report' })}>Présenter le rapport de chasse</button>}
                {state?.returnVisit && ['extracted', 'reported'].includes(state.status) && <button type="button" className="alien-button"
                  disabled={campaignSaveBusy || settingsOpen} onClick={() => go('deck')}>
                  {state.status === 'reported' ? 'Revoir le trophée ou les relevés à bord' : 'Rejoindre les soins et le débrief à bord'}</button>}
                {state?.status === 'reported' && <p role="status">{state.crownDelivered ? 'Crête rapportée et preuve de chasse inscrite au dossier.' : 'Repli et observations consignés, sans trophée.'}</p>}
              </>;
            })()}
          </article><article className="panel" style={{ padding: 24 }}>
            <h3>Relevé d’expédition</h3>
            <p>Lieux découverts : {save.buriedCradle?.progress.visitedRoomIds.length ?? 0}/12</p>
            <p>Raccourcis ouverts : {save.buriedCradle?.progress.shortcutIds.length ?? 0}/3</p>
            <p>Réservoir : {save.buriedCradle?.progress.drainageOpened ? 'drainé' : 'non drainé'}</p>
            <p>Reine : {save.buriedCradle?.progress.bossDefeated ? 'neutralisée' : 'chasse non résolue'}</p>
            {(() => {
              const state = save.buriedCradle;
              const condition = state ? getCradleCrownCondition(state.progress) : 'unclaimed';
              const source = cradleArt.assets[condition === 'marked' ? 'A012' : '100'];
              const status = condition === 'lost' ? 'détruite par l’acide' : condition === 'marked' ? 'marquée par l’acide' :
                state?.crownDelivered ? 'présentée au débrief' : condition === 'intact' ? 'prélevée' : 'non prélevée';
              return <><p>Crête : {status}</p>{state?.crownDelivered && <img src={source.src}
                alt={condition === 'marked' ? 'Crête de la reine marquée par l’acide' : 'Crête de la reine rapportée'}
                style={{ width: '100%', maxHeight: 270, objectFit: 'contain' }} />}</>;
            })()}
          </article></div>
        </div>
      </section>}
      {screen === 'buried-cradle' && save.buriedCradle && <Suspense fallback={<DeferredGameScreen />}>
        <section className="screen panel-screen"><div className="screen-safe">
          <BuriedCradleScene key={save.createdAt} progress={save.buriedCradle.progress} snapshot={save.buriedCradle.snapshot} appearance={campaignAppearanceV146(save)} loadout={save.loadout}
            difficultyId={save.buriedCradle.difficultyId} controlBindings={save.settings.controlBindings}
            reducedMotion={reducedMotionV90} highContrast={save.settings.highContrastVision}
            suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89}
            onCheckpoint={(progress, snapshot) => commitCradleAction({ type: 'checkpoint', progress, snapshot })}
            onExtract={(progress, snapshot) => commitCradleAction({ type: 'extract', progress, snapshot })} onExit={leaveCradle} onSound={playGameplaySound} />
        </div></section>
      </Suspense>}

      {screen === 'wolf-castle' && save.wolfCastle && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" inert={settingsOpen}>
            <div className="screen-safe">
              <WolfCastleScene visit={save.wolfCastle} appearance={campaignAppearanceV146(save)} loadout={save.loadout}
                createSceneAudio={createSceneAudio}
                suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || !gameFocusedV89}
                checkpointBlocked={campaignSaveBusy}
                reducedMotion={reducedMotionV90} highContrast={save.settings.highContrastVision}
                controlBindings={save.settings.controlBindings} onAction={commitWolfCastleAction}
                onCheckpoint={checkpointWolfCastle} onMenu={() => setSettingsOpen(true)} />
            </div>
          </section>
        </Suspense>
      )}

      {screen === 'planet-arrival' && save.planetArrival && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" inert={settingsOpen}>
            <div className="screen-safe">
              <PlanetArrivalCinematic key={save.planetArrival.runId} state={save.planetArrival}
                appearance={arrivalVisualSave.appearance} loadout={arrivalVisualSave.loadout}
                gauntletVariantId={typeof save.planetArrivalRun?.configuration.gauntletVariantId === 'string' ? save.planetArrivalRun.configuration.gauntletVariantId : undefined}
                suspended={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || !gameFocusedV89}
                checkpointBlocked={campaignSaveBusy}
                createSceneAudio={createSceneAudio} reducedMotion={reducedMotionV90} onCheckpoint={checkpointPlanetArrival}
                onHandoff={finishPlanetArrival} onExit={() => { void returnToMainMenu(); }} />
            </div>
          </section>
        </Suspense>
      )}

      {clanShipMounted && clanShipState && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" hidden={screen !== "clan-ship"} style={screen !== "clan-ship" ? { display: "none" } : undefined} inert={screen !== "clan-ship" || settingsOpen || trophyWorkshop !== null}>
            <div className="screen-safe">
              <ClanShipHub
                createSceneAudio={createSceneAudio}
                key={save.createdAt}
                state={clanShipState}
                save={save}
                selectedShipId={selectedShipId}
                suspended={screen !== "clan-ship" || settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89}
                onAction={commitClanShipAction}
                onOperations={commitClanShipOperations}
                onHullProject={onClanHullProject}
                onHullRepairR1D={onHullRepairR1D}
                rescueRecovery={rescuePresenceR1EE.clanArrival ? {
                  readout: rescueRecoveryReadoutR1EH,
                  refusal: rescueRecoveryReservationRefusalR1EH,
                  onAction: onSpaceRouteActionV159,
                } : undefined}
                elderWorkshop={canWorkWithClanArmorerV172(save) ? (
                  <ElderWorkshopV172 save={save} disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy ||
                    !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89} onCommand={onElderWorkshopCommandV172} />
                ) : null}
                companions={{ save, selectedShipId, ownedShipIds: loadShipProgression(save).unlockedShipIds, onAction: commitCompanionResidence,
                  onApprenticeTrialActionV5: onApprenticeTrialActionV5 }}
                incidents={{ save, onAction: commitClanShipIncident, onHearingAction: commitClanShipTrophyHearing }}
                returnEscort={{ save, onAction: commitClanShipReturnEscort, onRetry: retryClanShipReturnEscort, checkpointFailed: saveFailure !== null }}
                supportFacilities={supportFacilitiesControlV2}
                onService={openClanShipService}
                onExit={() => go("deck")}
                onOpenSettings={() => setSettingsOpen(true)}
              />
            </div>
          </section>
        </Suspense>
      )}

      {deckVisible && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen physical-deck-screen" hidden={personalLegacyOverlayR2}
            inert={shipStationOpen || settingsOpen || personalLegacyOverlayR2}>
            <div className="screen-safe">
              <div className="physical-deck-toolbar">
                <button type="button" className="ghost-button" aria-expanded={quickAccessOpen}
                  onClick={() => setQuickAccessOpen((open) => !open)}>
                  Accès rapide aux installations
                </button>
                <button type="button" className="ghost-button" onClick={() => go("ship")}>
                  Console du vaisseau
                </button>
                {hasPlayerAnchorageRank(save) && <button type="button" className="ghost-button" data-player-anchorage-entry
                  onClick={goPlayerAnchorage} disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt ||
                    !!(save.clanShipDocking && save.clanShipDocking.status !== "free-flight")}>
                  {save.playerAnchorage?.commissioned ? "Retour à l’Ancrage" : save.playerAnchorage ? "Reprendre le relevé de l’Ancrage" : "Ancrage privé · rejoindre le quai"}
                </button>}
                <button type="button" className="ghost-button" onClick={openClanShip}
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}>
                  {save.clanShipDocking?.status === "docked" ? "Clan Ship AVP · amarrage en cours" : "Clan Ship AVP · vaisseau-mère"}
                </button>
                {clanShipActiveContract?.kind === 'field' && <button type="button" className="ghost-button"
                  data-clan-contract-briefing
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt ||
                    !!(save.clanShipDocking && save.clanShipDocking.status !== 'free-flight')}
                  onClick={() => {
                    const mission = MISSIONS.find(candidate => candidate.id === clanShipActiveContract.missionId);
                    if (mission) chooseMission(mission);
                  }}>
                  Contrat du clan · {clanShipActiveContract.name}
                </button>}
                <button type="button" className="ghost-button" onClick={openWolfCastle} data-open-wolf-castle data-wolf-castle-entry
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt ||
                    !!save.planetArrival || !!(save.clanShipDocking && save.clanShipDocking.status !== 'free-flight')}>
                  Château du Roi · système Wolf
                </button>
                <button type="button" className="ghost-button" onClick={() => { setChronicleReturnScreen("deck"); go("clan-chronicle"); }}>
                  Dossier de campagne
                </button>
                <button type="button" className="ghost-button" data-life-deck-entry-v1
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}
                  onClick={() => { setLifePathsOpen(true); setChronicleReturnScreen("deck"); go("clan-chronicle"); }}>
                  Vie, fonctions et alliances
                </button>
                <button type="button" className="ghost-button" data-reserve-orbital-entry
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}
                  onClick={() => go("reserve-command")}>
                  Réserves · préparer la prochaine chasse
                </button>
                <button type="button" className="ghost-button" data-warp-deck-entry
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}
                  onClick={() => { setWarpReturnScreen("deck"); go("warp-epochs"); }}>
                  Warp · expéditions temporelles
                </button>
                <button type="button" className="ghost-button" data-open-queen-hunt-v163 disabled={queenHuntBusy} onClick={openQueenHunt}>
                  Queen Hunt · Contrats et Descente{queenHuntAccess.allowed ? "" : " (fermé)"}
                </button>
                <button type="button" className="ghost-button" data-open-buried-cradle
                  disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}
                  onClick={() => setScreen('buried-cradle-briefing')}>Xeno Prime · Le Berceau enfoui</button>
                <button type="button" className="ghost-button" onClick={() => go("homeworld")}>
                  Yautja Prime · monde natal
                </button>
                <button type="button" className="ghost-button" onClick={() => {
                  setJusticeJurisdiction("homeworld"); openStationScreen("justice", "deck");
                }}>Mandats et alignement</button>
                <button type="button" className="ghost-button" onClick={() => openPit()}>
                  THE PIT · combat
                </button>
                <button type="button" className="ghost-button" onClick={openShipAcquisitionV89}>
                  Chantier naval · inspection
                </button>
                <button type="button" className="ghost-button" onClick={() => { setSpaceWarPlanetId(null); setArchiveReturnV85("deck"); setScreen("clan-war"); }}>Guerres des clans · carte et mandats</button>
                <button type="button" className="ghost-button" onClick={() => { setArchiveReturnV85("deck"); setScreen("sprite-library"); }}>Archives visuelles</button>
                <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>
                  Pause / réglages
                </button>
              </div>
              <ShipInterior25D
                rescueTransfer={rescueRecoveryReturnedR1EH || rescueCanEnterR1EE || rescueSourceR1EF || rescuePassageReadoutR1EE?.player?.stage === 'cancelled' ? {
                  restoreKey: rescueRecoveryReturnedR1EH ? rescueRecoveryR1EH!.record.missionId + ':recovered-airlock'
                    : rescuePassageReadoutR1EE?.player?.stage === 'cancelled'
                    ? rescuePresenceR1EE.missionId + ':personal-airlock'
                    : rescueSourceR1EF ? rescuePresenceR1EE.missionId + ':intervention-source:' + rescuePassageReadoutR1EE?.intervention?.steps : undefined,
                  restoreSource: rescueRecoveryReturnedR1EH ? undefined : rescueSourceR1EF ?? undefined,
                  entryRefusal: rescueEntryRefusalR1EE,
                  onBegin: rescueCanEnterR1EE ? (observation) => onSpaceRouteActionV159({kind:'rescue-sortie',
                    command:'player-transfer-enter',observation}).accepted : undefined,
                } : undefined}
                appearance={campaignAppearanceV146(save)}
                loadout={save.loadout}
                prostheticsVisualV1={hunterProstheticsVisualV1}
                hullId={selectedShipId}
                activeShipPaint={shipPaintForHullV15(save.shipAppearance, selectedShipId,
                  shipReceiptV161(save).receipt?.shipId === selectedShipId
                    ? shipReceiptV161(save).receipt?.instanceId : null)}
                cradleReturn={{ save, selectedShipId, onAction: commitCradleReturn }}
                trophyDisplays={deckTrophyDisplays}
                trophyHallSlots={mobilityTrophyHallSlots(save.mobilityV1)}
                rankLabel={RANK_LABELS[save.profile.rankId]}
                selectedDestination={selectedMission?.planetName}
                companions={{ save, selectedShipId, ownedShipIds: loadShipProgression(save).unlockedShipIds, onAction: commitCompanionResidence,
                  onApprenticeTrialActionV5: onApprenticeTrialActionV5 }}
              preflightV88={{ evaluation: shipPreparationEvaluationV88, onInspect: onInspectShipPreparationV88 }}
                suspended={
                  // A background checkpoint keeps its transaction lock without
                  // invoking stop() and discarding the local walking itinerary.
                  // Medical writes still use campaignSaveBusy; manual saves and
                  // every actual overlay, transfer or focus loss remain blocking.
                  shipStationOpen || settingsOpen || trophyWorkshop !== null || personalLegacyOverlayR2 ||
                  archiveTransferBusy || !!archiveRecoveryIssue || campaignCheckpointKind === "manual" || !gameFocusedV89}
                showShortcuts={quickAccessOpen}
                highContrast={save.settings.highContrastVision}
                controlBindings={save.settings.controlBindings}
                onOpenMap={() => openMap("deck")}
                campaignVoyages={{
                  prepare: firstJourneyPlannable ? () => {
                    if (!voyageContextAvailable(saveRef.current)) return;
                    setPreparingFirstVoyage(true);
                    setToast('Couronne des Départs : inspectez les huit postes de prévol.');
                  } : undefined,
                  travel: firstJourneyAccessAtDeck && !firstJourneyComplete ? openCampaignVoyage : undefined,
                }}
                onOpenArmory={() => openStationScreen("armory", "deck")}
                onOpenTrophies={() => openStationScreen("trophies", "deck")}
                onOpenPersonalTrophyHall={() => openStationScreen("trophies", "deck", undefined, true)}
                onOpenArchives={() => openStationScreen("codex", "deck")}
                onOpenLegacyArchive={legacyDeckSiteR2 && !legacySuspendedR2 && !legacySceneRefusalR2(save, legacyDeckSiteR2, "epilogue")
                  ? () => openLegacyFinaleR2("epilogue", legacyDeckSiteR2, "Archives du vaisseau personnel") : undefined}
                onOpenAppearanceForge={() => openStationScreen("customization", "deck")}
                onMedicalStationObserverV1={registerMedicalStationObserverV1}
                onBiomaskWorkshopObserverV2={registerBiomaskWorkshopObserverV2}
                onOpenMedbay={() => openStationScreen("medbay", "deck")}
                onOpenTraining={() => openStationScreen("training", "deck")}
                onOpenAirlock={() => {
                  if (!selectedMission) { openMap("deck"); return; }
                  setBriefingAtAirlock(true);
                  go("briefing");
                }}
                onNotify={setToast}
              />
            </div>
          </section>
        </Suspense>
      )}

      {screen === "enforcer-pursuit" && <section className="screen panel-screen" aria-label="Interception au relais">
        <div className="screen-safe">
          <PanelHeader eyebrow="Mandat reçu par le relais" title="Interception du départ" id="enforcer-pursuit-heading"
            subtitle="Sommation, capture vivante ou sortie du secteur : le mandat reste lié aux faits transmis."
            onBack={() => setSettingsOpen(true)} />
          <Suspense fallback={<DeferredGameScreen />}><EnforcerPursuitHuntV5 save={save}
            onCommand={onEnforcerPursuitCommandV5}
            disabled={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !gameFocusedV89} /></Suspense>
        </div>
      </section>}

      {shipStationOpen && (
        <div className="ship-station-layer" data-station-screen={screen} role="dialog" aria-modal="true"
          aria-label={rescueTransportActiveR1EG ? "Passage du chasseur par le cotre de secours" : hubLocation === "homeworld" ? "Service du monde natal" : hubLocation === "clan-ship" ? "Installation du Clan Ship AVP" : "Installation du vaisseau personnel"} ref={stationDialogRef} tabIndex={-1}
          inert={settingsOpen || trophyWorkshop !== null}>
          {!newGamePhase && <div className="ship-station-toolbar" inert={shipDrillActive}>
            <button type="button" className="ghost-button" onClick={() => rescueTransportActiveR1EG ? void returnToMainMenu() : go(hubLocation)}>
              {rescueTransportActiveR1EG ? "Menu · passage conservé" : hubLocation === "homeworld" ? "← Retour à la cité · Échap" : hubLocation === "clan-ship" ? "← Retour au Clan Ship · Échap" : "← Retour au pont · Échap"}
            </button>
            <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>
              Réglages
            </button>
          </div>}
      {screen === "mobility" && (<Suspense fallback={<DeferredGameScreen />}><MobilityGarage key={save.createdAt} save={save} openWorld={mobilityOpenWorldV225} suspended={settingsOpen || Boolean(trophyWorkshop) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy} onCommand={commitMobility} onMountCommand={commitMounts} onRideCommand={commitMountRide} onSaddleForge={commitMountSaddleV19} onClose={() => go("homeworld")} onSound={playGameplaySound} createSceneAudio={createSceneAudio} /></Suspense>)}
      {screen === "justice" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <JusticePanel progress={save.justice} jurisdictionId={justiceJurisdiction}
            onProgress={persistJusticeProgress} onNotify={setToast} embedded
            onClose={() => {
              // An exile pronounced while in the city returns to the personal deck.
              const access = tribunalAccessV147(saveRef.current.tribunalV147);
              go((justiceReturnScreen === "homeworld" && !access.city) || (justiceReturnScreen === "clan-ship" && !access.clanShip && !tribunalClanShipDepartureV147(saveRef.current.clanShipDocking?.status)) ? "deck" : justiceReturnScreen);
            }} />
          <HonorTribunalPanelV147 save={save} onCommit={persistTribunalV147} onNotify={setToast} />
        </Suspense>
      )}

      {screen === "ship" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <ShipHub
            embedded
            suspended={settingsOpen || trophyWorkshop !== null}
            onTrainingActiveChange={setShipDrillActive}
            save={save}
            controlBindings={save.settings.controlBindings}
            onOpenDeck={() => go("deck")}
            onOpenMap={() => openMap("ship")}
            onOpenArmory={() => openStationScreen("armory", "ship")}
            onOpenTrophies={() => openStationScreen("trophies", "ship")}
            onOpenArchives={() => openStationScreen("codex", "ship")}
            onOpenCustomization={() =>
              openStationScreen("customization", "ship")
            }
            onOpenPit={openPit}
            onApplyLoadout={applyShipLoadout}
            onShipAppearanceChange={commitShipAppearance}
            onSelectedShipChange={setSelectedShipId}
            lockShipSelection={!!resumableHunt || rescueRecoveryActiveR1EH || !!rescuePresenceR1EE.clanArrival}
            onNotify={setToast}
          />
        </Suspense>
      )}

      {(screen === "medbay" || screen === "training") && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen physical-medbay-entry">
            <button
              type="button"
              className="physical-medbay-entry__back ghost-button"
              onClick={() => go(hubLocation)}
            >
              {hubLocation === "homeworld" ? "← Retour à la cité" : hubLocation === "clan-ship" ? "← Retour au Clan Ship" : "← Retour au pont physique"}
            </button>
            {screen === "medbay" && <aside className="pigment-lab-access" aria-label="Atelier des chromatophores">
              <strong>Maison des soins · Étude pigmentaire</strong>
              <p>Motifs de peau et pigments de surface. Aucune modification génétique instantanée n’est revendiquée.</p>
              <button type="button" className="alien-button"
                disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
                onClick={() => openStationScreen("customization", hubLocation, "lab")}>
                Examiner ma pigmentation
              </button>
            </aside>}
            {screen === "medbay" && (hubLocation === "homeworld" || hubLocation === "deck") &&
              <ProstheticsWorkshopPanelV1 state={save.prostheticsV1} ownerCreatedAt={save.createdAt}
                appearance={save.appearance}
                clanMarks={save.profile.clanMarks} isBadBlood={save.justice.declaration === "bad-blood"}
                presence={medicalWorkshopDisplayPresenceV1} onCommand={commitPlayerProstheticsV1}
                disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt || !!pendingHuntResult || !!save.spaceBoardingResumeV4 || !!save.reserveHuntV1?.active || !!rescuePhysicalActivityRefusalR1EE(save)}
              />}
            {(screen === "training" || hubLocation === "clan-ship") && <ShipHub
              embedded
              suspended={settingsOpen || trophyWorkshop !== null}
              onTrainingActiveChange={setShipDrillActive}
              save={save}
              controlBindings={save.settings.controlBindings}
              key={screen}
              initialRoomId={screen === "training" ? "training" : "medbay"}
              installationLabel={hubLocation === "clan-ship" ? "Clan Ship AVP // Services du clan" : undefined}
              roomLocked={hubLocation === "clan-ship"}
              onOpenDeck={() => go(hubLocation)}
              onOpenMap={() => openMap(hubLocation)}
              onOpenArmory={() => openStationScreen("armory", hubLocation)}
              onOpenTrophies={() => openStationScreen("trophies", hubLocation)}
              onOpenArchives={() => openStationScreen("codex", hubLocation)}
              onOpenCustomization={() =>
                openStationScreen("customization", hubLocation, screen === "medbay" ? "lab" : undefined)
              }
              onOpenPit={openPit}
              onApplyLoadout={applyShipLoadout}
              onSelectedShipChange={setSelectedShipId}
              lockShipSelection={!!resumableHunt || rescueRecoveryActiveR1EH || !!rescuePresenceR1EE.clanArrival}
              onNotify={setToast}
            />}
          </section>
        </Suspense>
      )}

      {screen === "map" && rescueTransportActiveR1EG && rescueMissionR1EF && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" data-rescue-transport-campaign-r1eg>
            <SpaceRescueSortiePanelR1EB origin={rescueMissionR1EF.record}
              ackProof={rescueMissionR1EF.readout.proof} record={rescueMissionR1EF.record}
              save={save} crewReady={false} clanMarks={save.profile.clanMarks}
              disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
              onAction={onSpaceRouteActionV159} />
          </section>
        </Suspense>
      )}
      {screen === "map" && !rescueTransportActiveR1EG && (
        <Suspense fallback={<DeferredGameScreen />}>
          <GalaxyMapPanel
            planetaryElapsedGameMs={planetaryElapsedGameMsV1}
            renderPlanetaryDossier={(body, approach) => <Suspense fallback={<p>Lecture du relevé…</p>}>
              <PlanetaryDestinationDossierV1 key={body.id} body={body} save={save} approach={approach}
                elapsedGameMs={planetaryElapsedGameMsV1} suspended={settingsOpen || archiveTransferBusy ||
                  !!archiveRecoveryIssue || campaignSaveBusy || planetarySceneOpenV1 || planetaryPendingWriteKeyV1 !== null}
                onBegin={beginPlanetarySceneV1} /></Suspense>}
            suspended={settingsOpen || temporalDecisionOpen || trophyWorkshop !== null || spaceTravelFightingV1 ||
              !!save.spaceRoutesV159?.spaceHuntsV4?.active || !!save.planetaryExpeditionsV1?.active || planetarySceneOpenV1 ||
              planetaryPendingWriteKeyV1 !== null}
            missionProgress={save.missionProgress}
            selectedShipId={selectedShipId}
            shipHullPaint={shipPaintForHullV15(save.shipAppearance, selectedShipId,
                  shipReceiptV161(save).receipt?.shipId === selectedShipId
                    ? shipReceiptV161(save).receipt?.instanceId : null).hull}
            controlBindings={save.settings.controlBindings}
            initialState={galaxyNavigationState}
            onStateChange={setGalaxyNavigationState}
            activeReserveId={save.gameReserveV66?.reserveId ?? null}
            confirmedYear={save.warpEpochsV165?.activeWarpTripId &&
              save.warpEpochsV165.activeTripBranchId === "warp-tantalus-2204" ? 2204 : confirmedMainlineYearV1(save)}
            routeContact={spaceTravelContactV1}
            routeContactBoardingBlocked={!!spaceTravelUnsettledV1 || spaceTravelFightingV1 ||
              temporalDecisionOpen || settingsOpen || !!archiveRecoveryIssue || archiveTransferBusy || campaignSaveBusy}
            onEngageRouteContact={spaceTravelContactV1
              ? () => { if (!spaceTravelUnsettledV1 && !spaceTravelFightingV1 &&
                    !settingsOpen && !archiveTransferBusy && !campaignSaveBusy && !archiveRecoveryIssue)
                  engageSpaceTravelContactV1(spaceTravelContactV1); }
              : undefined}
            onOpenClanWar={settingsOpen || archiveTransferBusy || campaignSaveBusy || !!archiveRecoveryIssue
              ? undefined : (planetId?: string) => {
                  setSpaceWarPlanetId(planetId ?? null);
                  setArchiveReturnV85("deck");
                  go("clan-war");
                }}
            onOpenReserveDossier={settingsOpen || archiveTransferBusy || campaignSaveBusy || !!archiveRecoveryIssue
              ? undefined : () => { setChronicleReturnScreen("deck"); go("clan-chronicle"); }}
            onBack={() => go(mapReturnScreen)}
            onChooseMission={chooseMission}
            onVisitHomeworld={() => go("homeworld")}
            onOpenWarp={campaignSaveBusy || archiveTransferBusy || archiveRecoveryIssue || resumableHunt
              ? undefined : () => { setWarpReturnScreen("map"); go("warp-epochs"); }}
            onVisitEarth={earthAccessV171.allowed ? openEarthV171 : undefined}
            earthRouteLabel={earthViewV171.phase === "ground" ? "Sol · Reprendre le repérage"
              : earthViewV171.phase === "returned" ? "Sol · Consulter le relevé" : "Sol · Terre"}
            justiceControlLabel={getJusticeRouteControl(save.justice, "clan-core").label}
            onOpenJustice={() => { setJusticeJurisdiction("clan-core"); openStationScreen("justice", hubLocation); setJusticeReturnScreen("map"); }}
            orbitalLog={{
              routes: save.spaceRoutesV159 ?? createSpaceRoutesV159(save.createdAt),
              ship: spaceShipV159 ?? spacePersonalShipV159(save),
              disabled: settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy,
              onAction: onSpaceRouteActionV159,
              stationEconomyV6: {
                marks: save.profile.clanMarks,
                honor: save.profile.honor,
                unlockedGearIds: save.inventory.unlockedGearIds,
                gearUpgrades: save.inventory.gearUpgrades,
                completedMissionIds: Object.entries(save.missionProgress)
                  .filter(([, progress]) => progress.completions > 0)
                  .map(([id]) => id as MissionId),
              },
            }}
            routesPanel={
              <SpaceRoutesPanelV159
                ownerCreatedAt={save.createdAt}
                save={save}
                state={normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt)}
                ship={spaceShipV159 ?? spacePersonalShipV159(save)}
                disabled={settingsOpen || trophyWorkshop !== null || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy}
                onAction={onSpaceRouteActionV159}
                onWalkToRescueAirlock={() => go('deck')}
                rescuePlayerEntryRefusal={rescueEntryRefusalR1EE}
                travelContact={spaceTravelContactPromptV1}
                incidentPilot={spaceRouteIncidentPilotPromptV1}
                boardingHistory={save.spaceBoardingJournalV2?.entries}
                rescueCrewReady={rescueCrewAvailableR1E} clanMarks={save.profile.clanMarks}
              />
            }
          />
        </Suspense>
      )}



      {screen === "briefing" && selectedMission && (
        <section
          className="screen panel-screen"
          aria-labelledby="briefing-title"
        >
          <div className="screen-safe">
            <PanelHeader
              eyebrow={`${selectedMission.planetName} // Transmission du biomask`}
              title="Préparation de chasse"
              subtitle="Le code récompense la mesure, l’observation et une proie capable de rendre les coups."
              id="briefing-heading"
              onBack={() => newGamePhase ? (setNewGamePhase("identity"), setScreen("customization")) : go("map")}
            />
            <div className="briefing-layout">
              <div className={`briefing-visual ${newGamePhase ? campaignMenuStyles.openingVisual : ""}`}>
                <img src={missionBackground(selectedMission)} alt="" />
                <div
                  className={`target-cutout ${
                    targetSprite(selectedMission).sheet ? "target-cutout-sheet" : ""
                  }`}
                >
                  <img
                    src={targetSprite(selectedMission).src}
                    alt={`Silhouette complète de ${selectedMission.targetName}`}
                  />
                </div>
                <div className="briefing-visual-copy">
                  <small>Cible Apex // niveau {selectedMission.threatLevel}</small>
                  <strong>{selectedMission.targetName}</strong>
                </div>
              </div>
              <div className={`briefing-panel ${stationStyles.briefingDrawer}`}>
                <p className="mission-planet">{selectedMission.planetName}</p>
                <h2 id="briefing-title">{selectedMission.title}</h2>
                {newGamePhase === "briefing" && <section className="save-transfer" aria-label="Première chasse guidée" data-first-hunt-briefing>
                  <h3>Observer · suivre la piste · ramener la prise</h3>
                  <p>Tu prends le contrôle du chasseur dans la clairière d’Oseris-IV. Commence par te déplacer et sauter ; le guide en jeu indiquera ensuite comment analyser les traces et récupérer le transpondeur.</p>
                  <p>Aucun exercice ne bloque la chasse. Les commandes affichées suivent tes réglages ; clavier, manette et boutons tactiles restent utilisables.</p>
                  <button type="button" className="alien-button" data-launch-mission onClick={launchMission}>Commencer la première chasse guidée</button>
                  <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Vérifier mes commandes</button>
                </section>}
                <details key={selectedMission.id} className={stationStyles.readout} data-full-hunt-briefing>
                <summary>Briefing complet, objectifs, code et équipement</summary>
                <p>{selectedMission.briefing}</p>
                {save.missionProgress[selectedMission.id].preyContinuityV1 && (() => {
                  const trace = save.missionProgress[selectedMission.id].preyContinuityV1!;
                  return <p className="source-badge" data-hunt-prey-continuity>
                    Piste ancienne · {trace.disposition === "unclaimed" ? "Dépouille non récupérée" :
                      trace.disposition === "escaped" ? "Cible blessée ayant quitté l'arène" :
                      "Cible blessée lors de la dernière rencontre"} ·
                    {" "}État vital relevé : {Math.round(trace.healthFraction * 100)} % ·
                    {" "}Le même individu reste à retrouver dans le secteur.
                    {trace.lastSeenR4
                      ? ` Dernier contact biomask : ${preySectorLabelR4(trace.lastSeenR4.sectorId) ?? "secteur connu"} (position non actualisée).`
                      : ""}
                  </p>;
                })()}
                {save.missionProgress[selectedMission.id].lastPhysicalRetreatV1 && (() => {
                  const retreat = save.missionProgress[selectedMission.id].lastPhysicalRetreatV1!;
                  return <p className="source-badge" data-hunt-retreat-memory>
                    Mémoire du chasseur · Dernier repli confirmé ·
                    {" "}{retreat.secondaryTrophies} prise(s) secondaire(s) et {retreat.anatomicalSpecimens} prélèvement(s) rapatriés ·
                    {" "}{retreat.scans} scan(s) · Aucun trophée Apex obtenu lors de ce repli.
                  </p>;
                })()}
                {lineageField?.stage === "travel" && lineageField.missionId === selectedMission.id && (
                  <p className="source-badge" data-lineage-field-briefing>
                    Enquête de lignée · Relève la balise de {lineageField.hunterName} à l’arrivée sur {lineageField.planetName}.
                  </p>
                )}
                {selectedMission.id === "jungle-vey" && (
                  <p className="source-badge">
                    Exploration permanente ·{" "}
                    {save.exploration.abilityIds.includes("aerial-boost")
                      ? "Impulsion aérienne acquise"
                      : "Impulsion aérienne à découvrir"}
                    {" · "}
                    {save.exploration.secretIds.includes("jungle-clan-cache")
                      ? "Cache du clan récupérée (+15 énergie maximale)"
                      : "Cache du clan à découvrir"}
                  </p>
                )}
                {selectedMission.id === "ice-cryostalker" && (
                  <p className="source-badge">
                    Branche de la mine facultative ·{" "}
                    {save.exploration.abilityIds.includes("aerial-boost")
                      ? "Impulsion aérienne de Vey disponible"
                      : "Impulsion aérienne de Vey requise pour cette branche seulement ; le contrat principal reste accessible"}
                    {" · "}
                    {save.exploration.secretIds.includes("ice-clan-cache")
                      ? "Cache de glace récupérée (+15 énergie maximale)"
                      : "Cache de glace à découvrir"}
                  </p>
                )}
                {isEnemyV7RosterEncounter(
                  selectedMission.id,
                  save.missionProgress[selectedMission.id].attempts,
                ) && (
                  <p className="source-badge">
                    Écologie rare ·{" "}
                    {enemyV7IdsForMission(selectedMission.id).length} espèces
                    secondaires accessibles pendant cette chasse
                  </p>
                )}
                <ul className="objective-list">
                  {selectedMission.objectives.map((objective, index) => (
                    <li key={objective.id}>
                      <span>{(index + 1).toString().padStart(2, "0")}</span>
                      <div>
                        <strong>{objective.label}</strong>
                        <small>
                          {objective.description}
                          {objective.required ? " · requis" : " · optionnel"}
                        </small>
                      </div>
                    </li>
                  ))}
                </ul>
                <section aria-labelledby="hunt-code-title">
                  <h2 id="hunt-code-title">Code de cette chasse</h2>
                  <ul className="objective-list honor-rule-list">
                    {selectedMission.honorRules.map((rule) => (
                      <li key={rule.id}>
                        <span>+{rule.bonus}</span>
                        <div>
                          <strong>{rule.label}</strong>
                          <small>
                            {rule.description}
                            {rule.violationPenalty > 0
                              ? ` · violation −${rule.violationPenalty}`
                              : ""}
                          </small>
                        </div>
                      </li>
                    ))}
                    {[huntPlanetCodeV1(selectedMission.id)].map((trial) => trial && (
                      <li key="planet-code" data-planet-code-v1={trial.condition}>
                        <span>+{trial.bonus}</span>
                        <div>
                          <strong>{trial.label}</strong>
                          <small>{trial.description} · épreuve facultative de {selectedMission.planetName}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
                <p className="source-badge">
                  Arsenal recommandé ·{" "}
                  {
                    ARMORS.find(
                      ({ id }) => id === selectedMission.recommendedArmorId,
                    )?.name
                  }{" "}
                  ·{" "}
                  {selectedMission.recommendedWeaponIds
                    .map(
                      (id) =>
                        WEAPONS.find((weapon) => weapon.id === id)?.name ?? id,
                    )
                    .join(" / ")}
                </p>
                <div className="briefing-loadout">
                  <div>
                    <small>Armure équipée</small>
                    <strong>{selectedArmor.name}</strong>
                    <small>Énergie maximale : {selectedArmorMaxEnergy}</small>
                  </div>
                  <div>
                    <small>Arme équipée</small>
                    <strong>{primaryWeapon.name}</strong>
                  </div>
                  <div>
                    <small>Difficulté</small>
                    <strong>
                      {DIFFICULTY_LABELS[save.settings.difficultyId]}
                    </strong>
                  </div>
                </div>
                </details>
                <details className={stationStyles.readout}>
                  <summary>Plan d’insertion et équipage</summary>
                  <InsertionPlanPanel plan={insertionPlan} missionId={selectedMission.id} shipId={selectedShipId}
                  shipEnergy={save.shipInsertionEnergy} onRecharge={rechargeInsertionShip}
                  ownerCreatedAt={save.createdAt} roster={save.expeditionRoster} clanMarks={save.profile.clanMarks}
                  campaignAccess={evaluateClanShipAccess(save)}
                  boardingIssue={id => expeditionBoardingIssue(save, id, selectedShipId)}
                  departureFor={id => companionDepartureContextV29 ? companionDepartureOfferV29(companionDepartureContextV29, id) : null}
                  busy={!companionDepartureContextV29?.active}
                  onChange={setInsertionPlan} onRecruit={recruitExpeditionHunter} onAssign={assignExpeditionHunter}
                  onReserve={reserveExpeditionHunter} onCare={visitCompanionCareV28} onPrepare={visitCompanionPreparationV29} />
                  {(() => {
                    const pupil = save.apprenticeMentorshipV2?.records.find(record =>
                      record.id === save.apprenticeMentorshipV2?.activeId && record.trialV5?.status === "prepared" &&
                      record.trialV5.missionId === selectedMission.id);
                    if (!pupil) return null;
                    const actor = expeditionMember(pupil.id);
                    if (!actor) return null;
                    const selected = expeditionMemberIds(insertionPlan), present = selected.includes(actor.id);
                    const witness = present ? selected.find(id => id !== actor.id) : null;
                    return <aside className="save-transfer" data-apprentice-trial-departure-v5>
                      <strong>Épreuve personnelle de {actor.name}</strong>
                      <p>{present && witness ? `${expeditionMember(witness)?.name} pourra en être témoin. Leurs gestes seront suivis dès ce nouveau départ, sous réserve de leur disponibilité à l’embarquement.` :
                        "Pour entreprendre cette épreuve, choisis l’apprenti et un second chasseur comme témoin dans la triade. La proposition reste conservée si tu pars autrement."}</p>
                      <p>Les frappes et le geste personnel appartiennent à l’apprenti. Son témoin doit voir le coup décisif, puis les deux doivent revenir vivants.</p>
                    </aside>;
                  })()}
                </details>
                {resumableHunt && <p role="status">Une chasse est suspendue. Reprends-la avant un nouveau départ.</p>}
                {save.loadout.weaponIds.includes('recon-drone') && <section className="save-transfer" data-hunt-support-briefing>
                  <strong>Éclaireur de reconnaissance · {supportModelV2?.label ?? 'Modèle indisponible'}</strong>
                  <p>{supportEmbarkReadyV2
                    ? 'Préparé pour cette chasse. Ses réserves et son état enregistrés seront embarqués ; rappelle-le ou récupère-le avant l’extraction.'
                    : 'Cette chasse partira sans éclaireur. Prépare le modèle équipé à la volière ou à la baie de reconnaissance du vaisseau de clan.'}</p>
                </section>}
                <div className="briefing-actions">
                  {resumableHunt && <button type="button" className="alien-button" onClick={resumeActiveHunt}>
                    Reprendre la chasse suspendue
                  </button>}
                  <button
                    type="button"
                    className="alien-button"
                    disabled={briefingAtAirlock && !!resumableHunt}
                    onClick={briefingAtAirlock ? launchMission : () => {
                      go("deck");
                      setToast("Destination confirmée. Rejoins le sas pour vérifier ton arsenal et partir.");
                    }}
                  >
                    {briefingAtAirlock ? "Déployer le chasseur" : "Valider la destination"}
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() =>
                      openStationScreen("armory", "briefing")
                    }
                  >
                    Modifier l’arsenal
                  </button>
                  {!briefingAtAirlock && (
                    <button type="button" className="ghost-button" data-launch-mission disabled={!!resumableHunt} onClick={launchMission}>
                      Départ rapide
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {screen === "armory" && (
        <section className="screen panel-screen" aria-labelledby="armory-title">
          <div className="screen-safe">
            <PanelHeader
              eyebrow="Vaisseau // Pont d’armement"
              title="Armurerie"
              subtitle="Les lames de poignet restent toujours disponibles. Choisissez une arme secondaire, une armure et deux outils de chasse."
              id="armory-title"
              onBack={() => go(stationReturnScreen)}
            />
            <section className="armory-war-room" aria-labelledby="armory-wall-title">
              <img
                className="armory-war-room-background"
                src="/game/backgrounds/armory-war-room-v6.png"
                alt="Armurerie murale du vaisseau, avec biomasks et armes suspendus"
              />
              <div className="armory-war-room-copy">
                <p className="eyebrow">Pont inférieur // Râtelier mural</p>
                <h2 id="armory-wall-title">Équipement accroché, modules séparés</h2>
                <p>
                  Biomasks, armes, gauntlet, bras articulé et canon du
                  plasmacaster disposent chacun de leur propre emplacement.
                </p>
              </div>
              <div className="armory-atlas-shelves">
                <section
                  className="armory-exact-kit"
                  aria-labelledby="armory-exact-kit-title"
                >
                  <h3 id="armory-exact-kit-title">
                    Masques des chasseurs · références officielles
                  </h3>
                  <p style={{ margin: "0 0 12px", color: "#aab4aa", fontSize: "0.75rem", lineHeight: 1.5 }}>Recréations guidées par les références licenciées. Fidélité 1:1 non certifiée ; les anciennes études restent dans les créations du clan.</p>
                  <div
                    className="armory-module-rack hunter-kit-rack"
                    role="list"
                  >
                    {[
                      ...REFERENCE_BIOMASKS_V62.map((mask) => ({ id: mask.id, name: mask.label, work: mask.work, runtimeUrl: hunterMaskThumbnailPath(mask.id) })),
                      ...(V14_FERAL_SPEARGUN?.available
                        ? [V14_FERAL_SPEARGUN]
                        : []),
                    ].map((asset) => (
                      <figure key={asset.id} role="listitem">
                        <img
                          src={asset.runtimeUrl}
                          alt=""
                          loading="lazy"
                        />
                        <figcaption>
                          {asset.name} · {asset.work}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
                <section aria-labelledby="armory-modules-title">
                  <h3 id="armory-modules-title">
                    Équipements complémentaires
                  </h3>
                  <div className="armory-module-rack" role="list">
                    {V6_ARMORY_RACK_ORDER.map((visualId) => (
                      <figure key={visualId} role="listitem">
                        <V6AtlasSprite id={visualId} decorative />
                        <figcaption>{V6_VISUAL_CELLS[visualId].label}</figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
                <section aria-labelledby="armory-masks-title">
                  <h3 id="armory-masks-title">
                    Variantes originales du clan
                  </h3>
                  <div className="armory-module-rack armory-mask-rack" role="list">
                    {V14_ORIGINAL_MASK_ASSETS.map((asset) => (
                      <figure key={asset.id} role="listitem"><img src={asset.runtimeUrl} alt="" loading="lazy" /><figcaption>{asset.name}</figcaption></figure>
                    ))}
                    {PRESERVED_BIOMASKS_V62.map((mask) => (
                      <figure key={mask.id} role="listitem"><img src={hunterMaskThumbnailPath(mask.id)} alt="" loading="lazy" /><figcaption>{mask.label} · création originale</figcaption></figure>
                    ))}
                    {V6_ALL_VISUAL_IDS.filter(
                      (visualId) => V6_VISUAL_CELLS[visualId].kind === "mask",
                    ).map((visualId) => (
                      <figure key={visualId} role="listitem">
                        <V6AtlasSprite id={visualId} decorative />
                        <figcaption>{V6_VISUAL_CELLS[visualId].label}</figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              </div>
            </section>
            <div className="armory-layout">
              <aside className="loadout-preview" aria-label="Équipement actuel">
                <div className="loadout-rig-stage">
                  <HunterRigPreview
                    prostheticsVisualV1={hunterProstheticsVisualV1}
                    className="loadout-rig"
                    framing="contain"
                    appearance={save.appearance}
                    armorId={save.loadout.armorId}
                    weaponIds={save.loadout.weaponIds}
                    gearIds={save.loadout.gearIds}
                    size="100%"
                    facing={previewFacing}
                    maskWorn={
                      previewMaskWorn && hunterAppearanceHasMask(save.appearance)
                    }
                    gauntletOpen={previewGauntletOpen}
                    gauntletVariantId={hunterGauntlet.equippedId}
                    bladesExtended={previewBladesExtended}
                    aiming={previewAiming}
                  />
                </div>
                <RigStateControls
                  maskWorn={previewMaskWorn}
                  facing={previewFacing}
                  onFacing={togglePreviewFacing}
                  maskAvailable={hunterAppearanceHasMask(save.appearance)}
                  gauntletOpen={previewGauntletOpen}
                  bladesExtended={previewBladesExtended}
                  aiming={previewAiming}
                  onMask={() => setPreviewMaskWorn((value) => !value)}
                  onGauntlet={() =>
                    setPreviewGauntletOpen((value) => !value)
                  }
                  onBlades={() =>
                    setPreviewBladesExtended((value) => !value)
                  }
                  onAim={() => setPreviewAiming((value) => !value)}
                />
                <div className="loadout-summary">
                  <h3>Configuration active</h3>
                  <div className="loadout-tags">
                    <span>{selectedArmor.name}</span>
                    <span>Gauntlet : {gauntletByIdV132(hunterGauntlet.equippedId)?.name ?? "Jungle Hunter"}</span>
                    <span>Énergie maximale {selectedArmorMaxEnergy}</span>
                    <span>{primaryWeapon.name}</span>
                    {selectedGear.map((gear) => (
                      <span key={gear!.id}>{gear!.name}</span>
                    ))}
                  </div>
                </div>
              </aside>
              <div className="armory-sections">
                {!newGamePhase && biomaskWorkshopV2}
                <section className="panel" data-testid="hunter-gauntlet-slot-v133" aria-label="Gauntlet équipé du chasseur">
                  <h3>Ordinateur de poignet · emplacement indépendant</h3>
                  <p>Gauntlet équipé : <strong>{gauntletByIdV132(hunterGauntlet.equippedId)?.name ?? "Jungle Hunter"}</strong>. Utilisé dans l&apos;aperçu du chasseur et la projection des guerres de clans. Cosmétique et lecture tactique seulement.</p>
                  <Suspense fallback={<p>Ouverture de l&apos;armurerie des gauntlets…</p>}>
                    <ClanWarGauntletLockerV132 hunterRank={save.profile.rankId}
                      equippedId={hunterGauntlet.equippedId}
                      claimedStudies={save.gauntletV134?.claimedStudies??[]}
                      campaignEvidence={save}
                      disabled={settingsOpen||archiveTransferBusy||campaignSaveBusy||Boolean(archiveRecoveryIssue)}
                      onClaimStudy={claimGauntletResearchV134}
                      onEquip={equipGauntletCampaignV134}/>
                  </Suspense>
                  {hunterGauntlet.storageWarning && <p role="status">{hunterGauntlet.storageWarning}</p>}
                  <small>Préférence V134 incluse dans la sauvegarde de campagne. Les modèles à étude exigent des preuves de chasse réelles, puis une validation au comptoir. Les anciens réglages V133 restent lisibles.</small>
                </section>
                <ArmorySection title="Outils de terrain permanents">
                  {FIELD_TOOLS_V111.map((tool) => {
                    const quote = quoteFieldToolV111(save, tool.id);
                    return <article key={tool.id} className="panel" aria-label={tool.name}>
                      <h3>{tool.name}</h3>
                      <p>{tool.description}</p>
                      <p>Outil permanent · aucun emplacement d’équipement actif.</p>
                      {quote.owned&&<p>Affûtage {harvestInventoryForV112(save.inventory).toolCondition}/100 · entretien gratuit dans l’atelier.</p>}
                      <button type="button" className="button" disabled={!quote.canPurchase}
                        onClick={() => purchasePermanentFieldTool(tool.id)}>
                        {quote.owned ? "Acquis" : quote.canPurchase
                          ? `Acquérir · ${tool.clanMarkCost} marques`
                          : `Solde insuffisant · ${tool.clanMarkCost} marques`}
                      </button>
                    </article>;
                  })}
                </ArmorySection>
                <ConservationPanelV112 inventory={save.inventory} clanMarks={save.profile.clanMarks}
                  atForge={!!displayedFieldToolPostV2} fieldToolPost={displayedFieldToolPostV2}
                  reducedGore={save.settings.reducedGore} reducedMotion={reducedMotionV90}
              gamepadButtons={conservationPadButtonsV112} onClose={menuBack}
                  disabled={settingsOpen||archiveTransferBusy||!!archiveRecoveryIssue||campaignSaveBusy} onAction={performConservationActionV112}/>
                <p>Emport de l’armure : {capacityForArmorV112(save.loadout.armorId).massKg} kg / {capacityForArmorV112(save.loadout.armorId).volumeUnits} volumes. Au maximum : déplacement −32 %, saut −16 %, effort d’escalade +60 %, bruit +80 %. Une partie trop lourde reste sur la proie.</p>
                <ArmorySection title="Badlands · Yautja Prime">
                  <p>Le Littoral des Strates prolonge le Désert de Verre sur Yautja Prime. Tu peux aussi partir depuis son seuil dans le monde natal. Ton chasseur, tes armes et tes équipements restent ceux de ta campagne.</p>
                  {badlandsBaseDepartureRefusalV1(save) && <p>{badlandsBaseDepartureRefusalV1(save)}</p>}
                  {save.badlandsNativeV1 && <p>{save.badlandsNativeV1.victories} retour(s) réussi(s) · {save.badlandsNativeV1.scans} scan(s) conservé(s) dans le journal Badlands.</p>}
                  <button type="button" className="button" data-badlands-native-open disabled={hubLocation !== "homeworld" || settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt || badlandsNativePlayingV1 || !!badlandsBaseDepartureRefusalV1(save)}
                    onClick={() => startBadlandsNativeV1("armory")}>Préparer la chasse sur Yautja Prime</button>
                  <button type="button" className="button" data-amengi-campaign-open disabled={hubLocation !== "homeworld" || settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy || !!resumableHunt || badlandsNativePlayingV1 || !!badlandsBaseDepartureRefusalV1(save)}
                    onClick={() => startAmengiCampaignV1("armory")}>Sous les idoles · suivre les camps Amengi</button>
                </ArmorySection>
                <ProducedArsenalSection save={save} onEquip={selectProducedArsenal}
                  disabled={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy} />
                {!newGamePhase && <WeaponCraftPanelV1 save={save} onForge={forgeWeaponPieceV1}
                  disabled={settingsOpen || archiveTransferBusy || !!archiveRecoveryIssue || campaignSaveBusy} />}
                <ArmorySection title="Armes de chasse">
                  {WEAPONS.map((weapon) => {
                    const unlocked =
                      save.inventory.unlockedWeaponIds.includes(weapon.id);
                    const selected = save.loadout.weaponIds.includes(weapon.id);
                    const effectiveWeapon = effectiveWeaponStats(weapon.id, save.inventory.weaponUpgrades[weapon.id] ?? 0, save.inventory.weaponCraftV1);
                    const upgradeQuote = quoteUpgrade(save, {
                      domain: "weapon",
                      id: weapon.id,
                    });
                    return (
                      <EquipmentCard
                        key={weapon.id}
                        type={weapon.attackType}
                        name={weapon.name}
                        description={weapon.description}
                        producedVisual={producedArsenalVisualFor(save.appearance, weapon.id)}
                        stats={[
                          `DMG ${Math.round(effectiveWeapon.damage)}`,
                          `PORTÉE ${Math.round(effectiveWeapon.rangePx)}`,
                          `POIDS ${weapon.weight}`,
                        ]}
                        selected={selected}
                        unlocked={unlocked}
                        lockedText={`${weapon.unlock.minimumHonor} honneur requis`}
                        onSelect={() => selectWeapon(weapon.id)}
                        upgradeQuote={upgradeQuote}
                        onUpgrade={() =>
                          purchaseEquipmentUpgrade({
                            domain: "weapon",
                            id: weapon.id,
                          })
                        }
                        visualIds={
                          weapon.id === "plasma-caster"
                            ? [
                                V6_PLASMA_CASTER_ASSEMBLY.articulatedArmId,
                                V6_PLASMA_CASTER_ASSEMBLY.cannonId,
                              ]
                            : [V6_WEAPON_VISUAL_BY_ID[weapon.id]].filter((id): id is V6VisualId => id !== undefined)
                        }
                      />
                    );
                  })}
                </ArmorySection>
                <ArmorySection title="Armures de clan">
                  {ARMORS.map((armor) => {
                    const unlocked =
                      save.inventory.unlockedArmorIds.includes(armor.id);
                    const effectiveArmor = effectiveArmorStats(
                      armor.id,
                      save.inventory.armorUpgrades[armor.id] ?? 0,
                    );
                    const upgradeQuote = quoteUpgrade(save, {
                      domain: "armor",
                      id: armor.id,
                    });
                    return (
                      <EquipmentCard
                        key={armor.id}
                        type="armure"
                        name={armor.name}
                        description={armor.description}
                        stats={[
                          `PV ${Math.round(effectiveArmor.maxHealth)}`,
                          `ÉNERGIE ${Math.round(effectiveArmor.maxEnergy + permanentExplorationBonus.maxEnergy)}`,
                          `CAP. ${effectiveArmor.carryingCapacity}`,
                        ]}
                        selected={save.loadout.armorId === armor.id}
                        unlocked={unlocked}
                        lockedText={`${armor.unlock.minimumHonor} honneur requis`}
                        onSelect={() => selectArmor(armor.id)}
                        upgradeQuote={upgradeQuote}
                        onUpgrade={() =>
                          purchaseEquipmentUpgrade({
                            domain: "armor",
                            id: armor.id,
                          })
                        }
                      />
                    );
                  })}
                </ArmorySection>
                <ArmorySection title="Équipement tactique">
                  {GEAR.map((gear) => {
                    const unlocked =
                      save.inventory.unlockedGearIds.includes(gear.id);
                    const effectiveGear = effectiveGearStats(
                      gear.id,
                      save.inventory.gearUpgrades[gear.id] ?? 0,
                      save.settings.difficultyId,
                    );
                    const upgradeQuote = quoteUpgrade(save, {
                      domain: "gear",
                      id: gear.id,
                    });
                    return (
                      <EquipmentCard
                        key={gear.id}
                        type={gear.role}
                        name={gear.name}
                        description={gear.description}
                        stats={[
                          `${effectiveGear.maxCharges} CHARGES`,
                          `POIDS ${gear.weight}`,
                          `PORTÉE ${Math.round(effectiveGear.rangePx)}`,
                        ]}
                        selected={save.loadout.gearIds.includes(gear.id)}
                        unlocked={unlocked}
                        lockedText={`${gear.unlock.minimumHonor} honneur requis`}
                        onSelect={() => selectGear(gear.id)}
                        upgradeQuote={upgradeQuote}
                        onUpgrade={() =>
                          purchaseEquipmentUpgrade({
                            domain: "gear",
                            id: gear.id,
                          })
                        }
                        visualIds={V6_GEAR_VISUAL_BY_ID[gear.id] ? [V6_GEAR_VISUAL_BY_ID[gear.id]!] : []}
                        producedVisual={producedArsenalVisualFor(save.appearance, gear.id)}
                      />
                    );
                  })}
                </ArmorySection>
              </div>
            </div>
          </div>
        </section>
      )}

      {screen === "customization" && (
        <section
          className="screen panel-screen"
          aria-labelledby="customization-title"
        >
          <div className="screen-safe">
            <PanelHeader
              eyebrow={newGamePhase ? "Nouvelle partie // Identité du chasseur"
                : chromaticFacilityV115 === "lab" ? "Maison des soins // Chromatophores"
                : chromaticFacilityV115 === "forge" ? "Homeworld // Teinturerie des Forges"
                : "Vaisseau // Quartier du chasseur"}
              title="Personnalisation du Yautja"
              subtitle="Choisis la silhouette et les couleurs du chasseur, puis retrouve les pigments, les décalcomanies et les pièces dans les établis."
              id="customization-title"
              onBack={() => newGamePhase ? void returnToMainMenu() : go(stationReturnScreen)}
            />
            {!newGamePhase && biomaskWorkshopV2}
            {newGamePhase === "identity" && <section className="save-transfer" aria-label="Début de campagne jouable" data-new-game-identity>
              <h2>{save.profile.hunterName} · Première chasse</h2>
              <p>Ce checkpoint conserve l’ancien départ de campagne : personnalisation, briefing de Vey puis chasse en jungle. Aucun rite de jeunesse n’est attribué par ce raccourci historique. Pour commencer par la nurserie et poursuivre la formation Unblooded, crée une nouvelle partie dans un emplacement libre depuis le menu principal ; cette sauvegarde restera disponible.</p>
              <button type="button" className="alien-button" onClick={() => { setSelectedMission(MISSIONS.find(mission => mission.id === "jungle-vey")!); setBriefingAtAirlock(true); setNewGamePhase("briefing"); setScreen("briefing"); }}>Confirmer le chasseur et ouvrir le premier briefing</button>
              <button type="button" className="ghost-button" onClick={() => setSettingsOpen(true)}>Réglages et sauvegardes</button>
            </section>}
            <HunterLookBasics loadout={save.loadout} gauntletVariantId={hunterGauntlet.equippedId} trainingPreview={usesHomeworldYouthAppearanceV69(save)}
              badBlood={save.justice.declaration === "bad-blood"}
              appearance={save.appearance}
              skinOptions={SKIN_OPTIONS}
              armorName={selectedArmor.name}
              editorLinks={{
                preview: "#customization-look-preview",
                chromatics: "#customization-chromatic-editor",
                pieces: "#customization-piece-editor",
              }}
              disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
              onChange={confirmHunterLook}
              onInspectFace={() => { setPreviewBiomaskInspectionV1(true); setPreviewMaskWorn(false); setPreviewAiming(false); setPreviewViewV180("right"); }}
              onInspectRear={() => { setPreviewBiomaskInspectionV1(false); setPreviewViewV180("rear"); }}
              onInspectMask={appearance => {
                setPreviewBiomaskInspectionV1(true);
                setPreviewMaskWorn(hunterAppearanceHasMask(appearance));
                setPreviewAiming(false);
                setPreviewViewV180(current => current === "rear" ? "right" : current);
              }}
              assemblyProgressV188={progressFromSaveV196(save)}
            />
            <HunterOfficialAssemblyPickerV183
              appearance={save.appearance}
              disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
              onApply={assemblyId => {
                const assembly = officialAssemblyByIdV183(assemblyId);
                if (!assembly) return;
                const confirmed = commitCustomizationV146(current => ({
                  ...current,
                  appearance: applyHunterOfficialAssemblyV183(current.appearance, assemblyId),
                }), assembly.label + " : références enregistrées ensemble ; les sprites manquants restent à produire.");
                if (confirmed) setSelectedCatalogueEntryId(null);
              }}
            />
            <HunterOfficialVariantArchiveV181
              appearance={save.appearance}
              disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
              onApply={(variantId, arsenalModelId) => {
                const variant = officialVariantByIdV181(variantId);
                if (!variant) return;
                const modularPart = hunterOfficialModularPartV250(variantId);
                const nativeTarget = hunterOfficialNativeBodyTargetV251(saveRef.current.appearance, variant);
                const confirmation = arsenalModelId
                  ? "Modèle d’arsenal choisi. Il sera visible quand sa famille sera portée ; inventaire et emport conservés."
                  : modularPart
                  ? "Pièce modulaire appliquée. Adaptation à valider, non certifiée 1:1."
                  : nativeTarget
                  ? `Pièce appliquée au corps natif « ${nativeTarget.label} ». Couleurs, modèles d’arsenal et emport conservés.`
                  : variant.integration === "reference-a-illustrer"
                  ? "Référence enregistrée dans la tenue : sprite officiel non intégré."
                  : variant.integration === "etude-materiau-local"
                    ? officialMaterialAvailableV181(saveRef.current.appearance, variant)
                      ? "Étude de matière existante appliquée. Non certifiée 1:1."
                      : "Référence biomask conservée : cette finition nécessite une classe Alpha ou Samurai compatible."
                  : variant.integration === "teinte-interpretee"
                    ? "Étude de teinte enregistrée. Palette adaptée, non 1:1."
                    : "Module graphique existant sélectionné ; vérification 1:1 encore requise.";
                const applied = commitCustomizationV146(current => ({
                  ...current,
                  appearance: applyHunterOfficialVariantV181(current.appearance, variantId, arsenalModelId),
                }), confirmation);
                if (!applied) return;
                setSelectedCatalogueEntryId(null);
                if (variant.native?.field === "biomaskId" || modularPart?.parts.some(part => part.slot === "mask")) {
                  setPreviewMaskWorn(hunterAppearanceHasMask(saveRef.current.appearance));
                  setPreviewViewV180("right");
                }
              }}
            />
            <div id="customization-chromatic-editor" tabIndex={-1}>
              <HunterChromaticForgeV113
                key={save.createdAt + ":" + chromaticFacilityV115 + ":" + JSON.stringify(save.appearance.chromaticsV113 ?? null)}
                appearance={save.appearance}
                onPreview={setDraftChromaticsV114}
                facility={chromaticFacilityV115}
                homeworld={stationReturnScreen === "homeworld"}
                disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
                onCommit={commitChromaticsV113}
              />
            </div>
            <div id="customization-piece-editor" tabIndex={-1}>
              <HunterPieceForgeV146
                key={save.createdAt + ":pieces:" + JSON.stringify([save.appearance.piecesV146 ?? null, save.appearance.lightsV146 ?? null, save.appearance.marksV146 ?? null, save.appearance.skinPatternIdV146 ?? null])}
                save={save}
                onPreview={setDraftAppearanceV146}
                onInspectMask={appearance => {
                  setPreviewBiomaskInspectionV1(true);
                  setPreviewMaskWorn(hunterAppearanceHasMask(appearance));
                  setPreviewAiming(false);
                  setPreviewViewV180(current => current === "rear" ? "right" : current);
                }}
                disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
                allowEquipmentUpgrades={!newGamePhase && chromaticFacilityV115 !== "lab"}
                atFieldToolForge={!newGamePhase && chromaticFacilityV115 === "forge" && !!displayedFieldToolPostV2}
                fieldToolPost={displayedFieldToolPostV2} resolveFieldToolPost={readFieldToolPostV2}
                onToolUpgrade={!newGamePhase && chromaticFacilityV115 !== "lab" && !resumableHunt ? (apply, confirmation) => {
                  const hunt = loadActiveHuntSave();
                  return !activeHuntSessionRef.current && !hunt.failure && hunt.save?.ownerSaveCreatedAt !== saveRef.current.createdAt &&
                    commitCustomizationV146(apply, confirmation);
                } : undefined}
                onCommit={commitCustomizationV146}
                onOpenGauntletLocker={newGamePhase ? undefined : () => go("armory")}
              />
            </div>
            <details className="save-transfer" data-customization-shared-appearance>
              <summary>Jungle Hunter · apparence partagée et vues indépendantes</summary>
              <HunterAppearanceSyncPreviewV3
                appearance={draftChromaticsV114
                  ? applyBiomaskPigmentV116(draftAppearanceV146 ?? save.appearance, draftChromaticsV114)
                  : draftAppearanceV146 ?? save.appearance}
                loadout={save.loadout}
                identity={normalizeHunterAppearanceIdentityV3(save.appearanceIdentityV3, save.createdAt)}
                gauntletVariantId={save.gauntletV134?.equippedId ?? null}
                heavyWearV146={save.customizationV146?.heavyWear}
                profileLabel="Aperçu de la personnalisation, brouillons inclus" />
              {resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).outfitName && <p>
                Une tenue enregistrée est affectée à la campagne : « {resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).outfitName} ».
                Enregistre tes changements dans cette tenue ou retire son affectation pour porter l’apparence en cours.
              </p>}
            </details>
            <div className="customization-layout">
              <aside id="customization-look-preview" className="customization-preview" tabIndex={-1}
                data-biomask-workbench={previewViewV180 !== "rear" ? "true" : undefined}>
                <div role="group" aria-label="Vue du chasseur"
                  style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: ".35rem", marginBottom: ".6rem" }}>
                  <button type="button" className="ghost-button" aria-pressed={previewViewV180 === "right"}
                    onClick={() => setPreviewViewV180("right")}>Profil droit</button>
                  <button type="button" className="ghost-button" aria-pressed={previewViewV180 === "left"}
                    onClick={() => setPreviewViewV180("left")}>Profil opposé</button>
                  <button type="button" className="ghost-button" aria-pressed={previewViewV180 === "rear"}
                    onClick={() => { setPreviewBiomaskInspectionV1(false); setPreviewViewV180("rear"); }}>Dos · inspection</button>
                </div>
                <div style={{ textAlign: "center", marginBlockEnd: ".75rem" }}>
                  <button type="button" className="ghost-button"
                    aria-pressed={previewBodyBuildV186}
                    onClick={() => setPreviewBodyBuildV186(current => !current)}>
                    {previewBodyBuildV186
                      ? "Afficher le gabarit source"
                      : "Afficher les proportions en jeu"}
                  </button>
                  <p style={{ fontSize: ".82rem", opacity: .8, margin: ".35rem auto", maxWidth: "28rem" }}>
                    Le corps et ses équipements suivent ensemble les proportions choisies pour le monde natal.
                    Les profils signalés comme références attendent encore leurs pièces dédiées.
                  </p>
                </div>
                {previewViewV180 === "rear" ? <div className="customization-rig-stage"><HunterRearInspectionV180
                    appearance={draftChromaticsV114
                      ? applyBiomaskPigmentV116(draftAppearanceV146 ?? save.appearance, draftChromaticsV114)
                      : draftAppearanceV146 ?? save.appearance}
                    weaponIds={save.loadout.weaponIds}
                    size="min(88%, 440px)"
                  /></div> : <BiomaskInspectionPreviewV1
                    prostheticsVisualV1={hunterProstheticsVisualV1}
                    enabled={previewBiomaskInspectionV1}
                    onEnabledChange={setPreviewBiomaskInspectionV1}
                    disabled={settingsOpen || campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue}
                    stageClassName="customization-rig-stage"
                    className="customization-rig"
                    framing="contain"
                    worldMorphologyV246={previewBodyBuildV186}
                    heavyWearV146={save.customizationV146?.heavyWear}
                    appearance={draftChromaticsV114
                      ? applyBiomaskPigmentV116(draftAppearanceV146 ?? save.appearance, draftChromaticsV114)
                      : draftAppearanceV146 ?? save.appearance}
                    armorId={save.loadout.armorId}
                    weaponIds={save.loadout.weaponIds}
                    gearIds={save.loadout.gearIds}
                    size="100%"
                    facing={previewFacing}
                    maskWorn={
                      previewMaskWorn && hunterAppearanceHasMask(draftAppearanceV146 ?? save.appearance)
                    }
                    gauntletOpen={previewGauntletOpen}
                    gauntletVariantId={hunterGauntlet.equippedId}
                    bladesExtended={previewBladesExtended}
                    aiming={previewAiming}
                  />}
                {previewViewV180 !== "rear" && <RigStateControls
                  inspectionMode={previewBiomaskInspectionV1}
                  maskWorn={previewMaskWorn}
                  facing={previewFacing}
                  onFacing={togglePreviewFacing}
                  maskAvailable={hunterAppearanceHasMask(draftAppearanceV146 ?? save.appearance)}
                  gauntletOpen={previewGauntletOpen}
                  bladesExtended={previewBladesExtended}
                  aiming={previewAiming}
                  onMask={() => setPreviewMaskWorn((value) => !value)}
                  onGauntlet={() =>
                    setPreviewGauntletOpen((value) => !value)
                  }
                  onBlades={() =>
                    setPreviewBladesExtended((value) => !value)
                  }
                  onAim={() => setPreviewAiming((value) => !value)}
                />}
                <p className="customization-note">
                  Les deux profils sont de véritables orientations du rig 2D. Le dos est encore une maquette technique
                  tant que les sprites arrière 1:1 ne sont pas validés. Retirer le masque
                  en aperçu ne modifie pas le biomask équipé.
                </p>
              </aside>

              <div className="customization-sections">
                <CustomizationSection
                  title="Archives cinéma"
                  detail={`${HUNTER_FILM_GROUPS.reduce((count, group) => count + group.presets.length, 0)} plaques · ${HUNTER_FILM_GROUPS.length} dossiers film par film`}
                >
                  {HUNTER_FILM_GROUPS.map((group) => (
                    <section className="hunter-film-group" key={group.work}>
                      <header>
                        <div>
                          <small>Archive {group.year}</small>
                          <h3>{group.work}</h3>
                        </div>
                        <span>{group.presets.length} plaques</span>
                      </header>
                      <div className="hunter-film-grid">
                        {group.presets.map((preset) => (
                          <HunterPresetCard
                            key={preset.id}
                            preset={preset}
                            selected={save.appearance.presetId === preset.id}
                            onSelect={selectHunterPreset}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                  <section className="hunter-film-group hunter-expanded-group">
                    <header>
                      <div>
                        <small>Continuités séparées</small>
                        <h3>Jeux, comics et romans</h3>
                      </div>
                      <span>{HUNTER_EXPANDED_PRESETS.length} chasseurs</span>
                    </header>
                    <div className="hunter-film-grid">
                      {HUNTER_EXPANDED_PRESETS.map((preset) => (
                        <HunterPresetCard
                          key={preset.id}
                          preset={preset}
                          selected={save.appearance.presetId === preset.id}
                          onSelect={selectHunterPreset}
                        />
                      ))}
                    </div>
                  </section>
                  {activeHunterPreset && (
                    <article
                      className={`hunter-preset-dossier${hunterFilmPlatePath(activeHunterPreset) ? " has-plate" : ""}`}
                      aria-live="polite"
                    >
                      {hunterFilmPlatePath(activeHunterPreset) && (
                        <figure className="hunter-preset-dossier-art">
                          <img
                            alt={`Plaque complète de ${activeHunterPreset.name}`}
                            src={hunterFilmPlatePath(activeHunterPreset) ?? ""}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src =
                                activeHunterPreset.biomaskId !== null
                                  ? hunterMaskThumbnailPath(
                                      activeHunterPreset.biomaskId,
                                    )
                                  : hunterBodyFullPath(
                                      activeHunterPreset.bodyMorphId,
                                    );
                            }}
                          />
                          <figcaption>Étude du clan · corps entier</figcaption>
                        </figure>
                      )}
                      <div>
                        <small>Dossier sélectionné</small>
                        <h3>{activeHunterPreset.name}</h3>
                        <p>{activeHunterPreset.description}</p>
                      </div>
                      <div>
                        <small>Fidélité visuelle</small>
                        <p>{activeHunterPreset.fidelityNote}</p>
                        <nav aria-label={`Sources de ${activeHunterPreset.name}`}>
                          {activeHunterPreset.sourceUrls.map(
                            (sourceUrl, sourceIndex) => (
                              <a
                                href={sourceUrl}
                                key={sourceUrl}
                                rel="noreferrer"
                                target="_blank"
                              >
                                Référence {sourceIndex + 1}
                              </a>
                            ),
                          )}
                        </nav>
                      </div>
                      {activeHunterKit && (
                        <div className="hunter-preset-kit">
                          <small>Arsenal documenté complet</small>
                          <p>
                            Armes :{" "}
                            {activeHunterPreset.signatureWeaponIds
                              .map(
                                (weaponId) =>
                                  WEAPONS.find(({ id }) => id === weaponId)?.name ??
                                  weaponId,
                              )
                              .join(" · ") || "Aucune attestée"}
                            {" · "}Outils :{" "}
                            {activeHunterPreset.signatureGearIds
                              .map(
                                (gearId) =>
                                  GEAR.find(({ id }) => id === gearId)?.name ?? gearId,
                              )
                              .join(" · ") || "Aucun attesté"}
                          </p>
                          <small>Configuration de chasse · deux armes / deux outils</small>
                          <p>
                            {activeHunterKit.loadout.weaponIds
                              .map(
                                (weaponId) =>
                                  WEAPONS.find(({ id }) => id === weaponId)?.name ??
                                  weaponId,
                              )
                              .join(" · ")}
                            {" · "}
                            {activeHunterKit.loadout.gearIds
                              .map(
                                (gearId) =>
                                  GEAR.find(({ id }) => id === gearId)?.name ?? gearId,
                              )
                              .join(" · ")}
                          </p>
                          {!activeHunterKit.isFullyDocumented && (
                            <p className="hunter-preset-runtime-warning">
                              Complément de chasse non attesté :{" "}
                              {[
                                ...activeHunterKit.supplementalWeaponIds.map(
                                  (weaponId) =>
                                    WEAPONS.find(({ id }) => id === weaponId)?.name ??
                                    weaponId,
                                ),
                                ...activeHunterKit.supplementalGearIds.map(
                                  (gearId) =>
                                    GEAR.find(({ id }) => id === gearId)?.name ?? gearId,
                                ),
                              ].join(" · ")} occupe les emplacements requis pour partir.
                            </p>
                          )}
                        </div>
                      )}
                    </article>
                  )}
                  <Suspense
                    fallback={
                      <p className="loading-mark" role="status" aria-live="polite">
                        Chargement du catalogue de chasse…
                      </p>
                    }
                  >
                    <CatalogueHunterBrowser
                      selectedEntryId={selectedCatalogueEntryId}
                      onSelect={selectCatalogueHunter}
                    />
                  </Suspense>
                </CustomizationSection>

                <CustomizationSection
                  title="Morphologie"
                  detail="Six corps modulaires · quatre familles de têtes · mêmes articulations"
                >
                  {BODY_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      detail={option.detail}
                      art={<HomeworldModularHunter morphId={option.id} dreadStyleId="classic" style={{ position: "relative", display: "block", width: "100%", height: "100%" }} />}
                      selected={save.appearance.bodyMorphId === option.id}
                      onSelect={() =>
                        updateAppearance("bodyMorphId", option.id)
                      }
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection title="Tête du chasseur" detail="Deux modèles conservés · choix indépendant de la morphologie">
                  {([['reference', 'Anatomie référencée', 'Têtes Classic, Elder, Super et Feral · V62'], ['legacy-clan', 'Ancienne tête du clan', 'Dessin original V3 conservé · aucune identité canonique attribuée']] as const).map(([id, label, detail]) => (
                    <AppearanceOption key={id} label={label} detail={detail}
                      art={<svg viewBox="75 0 130 120" width="100%" height="100%" data-head-choice={id} aria-hidden="true"><image href={hunterBodyPartPath(save.appearance.bodyMorphId, 'head', id)} {...(hunterBodyPartPlacement(save.appearance.bodyMorphId, 'head', id) ?? { x: 0, y: 0, width: 256, height: 384 })} /></svg>}
                      selected={(save.appearance.headStyleId ?? 'reference') === id}
                      onSelect={() => updateAppearance('headStyleId', id)} />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Pigmentation"
                  detail="Changer la teinte de base réinitialise le pigment principal et la matière de peau"
                >
                  {SKIN_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      detail={option.detail}
                      swatch={option.swatch}
                      selected={save.appearance.skinId === option.id}
                      onSelect={() => updateAppearance("skinId", option.id)}
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Biomask"
                  detail="Le masque peut être porté ou retiré à tout moment"
                >
                  {MASK_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id ?? "unmasked"}
                      label={option.label}
                      detail={option.detail}
                      image={option.image}
                      visualId={
                        option.id === null || option.preferImage
                          ? undefined
                          : V6_MASK_VISUAL_BY_ID[option.id]
                      }
                      glyph={option.id === null ? "◌" : undefined}
                      selected={save.appearance.biomaskId === option.id}
                      onSelect={() => equipBiomask(option.id)}
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Spectre du laser"
                  detail="Choisis un spectre du biomasque. La palette libre est dans l’onglet Lumières de l’atelier des pièces."
                >
                  {HUNTER_LASER_SPECTRA.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      detail={option.detail}
                      swatch={option.swatch}
                      visualId={V6_LASER_VISUAL_BY_COLOR_ID[option.id]}
                      selected={!customHunterLaserHex(save.appearance) && hunterLaserSpectrum(save.appearance).id === option.id}
                      onSelect={() => commitCustomizationV146(current => ({
                        ...current,
                        appearance: setHunterLaserAppearance(current.appearance, option.id, null),
                      }), "Spectre du laser enregistré.")}
                    />
                  ))}
                  <figure className="laser-rank-atlas">
                    <V6AtlasSprite
                      id={V6_RANK_VISUAL_BY_ID[save.profile.rankId]}
                      label={`Insigne du rang ${RANK_LABELS[save.profile.rankId]}`}
                    />
                    <figcaption>
                      Insigne actif · {RANK_LABELS[save.profile.rankId]}
                    </figcaption>
                  </figure>
                </CustomizationSection>

                <CustomizationSection
                  title="Dreadlocks"
                  detail="Silhouette et mouvement naturel distincts"
                >
                  {DREAD_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      detail={option.detail}
                      image={option.image}
                      selected={save.appearance.dreadStyleId === option.id}
                      onSelect={() =>
                        confirmHunterLook({ ...save.appearance, dreadStyleId: option.id }, "dreadStyleId")
                      }
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Teinte des dreadlocks"
                  detail="Couleur des mèches et anneaux"
                >
                  {DREAD_TINT_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      swatch={option.swatch}
                      selected={save.appearance.dreadTintId === option.id}
                      onSelect={() =>
                        confirmHunterLook({ ...save.appearance, dreadTintId: option.id }, "dreadTintId")
                      }
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Famille d’armure"
                  detail="Famille de référence. L’atelier des pièces permet de choisir le plastron et l’épaulette séparément."
                >
                  {ARMOR_STYLE_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      detail={option.detail}
                      image={option.image}
                      selected={save.appearance.armorStyleId === option.id}
                      onSelect={() =>
                        confirmHunterLook({ ...save.appearance, armorStyleId: option.id }, "armorStyleId")
                      }
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Métal de l’armure"
                  detail={`${selectedArmor.name} · teinte générale, ajustable par pièce dans l’atelier`}
                >
                  {ARMOR_TINT_OPTIONS.map((option) => (
                    <AppearanceOption
                      key={option.id}
                      label={option.label}
                      swatch={option.swatch}
                      selected={save.appearance.armorTintId === option.id}
                      onSelect={() =>
                        confirmHunterLook({ ...save.appearance, armorTintId: option.id }, "armorTintId")
                      }
                    />
                  ))}
                </CustomizationSection>

                <CustomizationSection
                  title="Parure de trophée"
                  detail="Les prises physiques peuvent être portées sur l’armure"
                >
                  <AppearanceOption
                    label="Aucune parure"
                    glyph="◇"
                    selected={save.appearance.trophyAdornmentId === "none"}
                    onSelect={() =>
                      updateAppearance("trophyAdornmentId", "none")
                    }
                  />
                  <AppearanceOption
                    label="Crâne et colonne"
                    detail={
                      save.trophies.length > 0
                        ? "Prise nettoyée et montée"
                        : "Rapportez d’abord un trophée digne"
                    }
                    image="/game/assets/v2/actors/yautja/hunter/trophies/skull-spine.webp"
                    selected={
                      save.appearance.trophyAdornmentId === "skull-spine"
                    }
                    locked={save.trophies.length === 0}
                    onSelect={() =>
                      updateAppearance("trophyAdornmentId", "skull-spine")
                    }
                  />
                </CustomizationSection>
              </div>
            </div>
          </div>
        </section>
      )}

      {screen === "trophies" && (trophyTutorialOpen ? (
        <Suspense fallback={<DeferredGameScreen />}>
          <TrophyTutorialBay owner={save.createdAt} save={save} initialState={save.trophyTutorialV6}
            onCheckpoint={commitTrophyTutorialCheckpoint} onExit={closeTrophyTutorial}
            suspended={settingsOpen || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy || !gameFocusedV89} />
        </Suspense>
      ) : (
        <section
          className="screen panel-screen"
          aria-labelledby="trophies-title"
        >
          <div className="screen-safe">
            <PanelHeader
              eyebrow="Vaisseau // Mémoire du clan"
              title="Mur des trophées"
              subtitle="Chaque prise conserve sa difficulté, sa qualité et le score de la chasse. Un trophée ne vaut que par la proie qui l’a défendu."
              id="trophies-title"
              onBack={() => go(stationReturnScreen)}
            />
            {legacyClanTrophySiteR2 && !legacySceneRefusalR2(save, legacyClanTrophySiteR2, "epilogue") &&
              <button type="button" className="ghost-button" data-open-clan-legacy-epilogue-r2
                disabled={legacySuspendedR2 || Boolean(trophyWorkshop) || Boolean(pendingTrophyCommit)}
                onClick={() => openLegacyFinaleR2("epilogue", legacyClanTrophySiteR2, "Galerie du navire du clan")}>
                Relire les traces du navire
              </button>}
            <article className="trophy-card" aria-labelledby="trophy-tutorial-title">
              <h2 id="trophy-tutorial-title">L’atelier de transmission</h2>
              <p>Apprends les 18 gestes avec l’artisan, sur un modèle pédagogique à transporter entre les postes.</p>
              <div className="trophy-workshop-actions">
                <button ref={trophyTutorialEntryRef} type="button" data-trophy-tutorial-open
                  disabled={settingsOpen || Boolean(trophyWorkshop) || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy || !gameFocusedV89}
                  onClick={() => setTrophyTutorialOpen(true)}>
                  {save.trophyTutorialV6?.events.length ? 'Reprendre le parcours de l’artisan' : 'Apprendre les 18 gestes'}
                </button>
              </div>
            </article>
            <PathMissionPanelV158 origin={save.originV151} objects={save.pathObjectsV158} rankId={save.profile.rankId}
              place={{ atWorkshop: !trophyWorkshop && pendingTrophyCommit === null, region: null }}
              disabled={settingsOpen || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
              onAction={(action: PathMissionActionV158) => pathMissionActionV158(action, { atWorkshop: true, region: null })} />
            <OriginProloguePanelV219 origin={save.originV151} commonPrologueDone={save.prologue?.status === "completed"}
              disabled={settingsOpen || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
              onRecord={originPrologueRecordV219} />
            <OriginCompanionsPanelO6M27 origin={save.originV151} eliteReached={rankAtLeastV149(save.profile.rankId, "elite")}
              disabled={settingsOpen || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
              onAction={originCompanionsActionV217} />
            <OriginEndingPanelV170 origin={save.originV151} rankId={save.profile.rankId} departure={noviceDeparture} atWorkshop={!trophyWorkshop && pendingTrophyCommit === null}
              disabled={settingsOpen || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
              onAction={originEndingActionV170} />
            <OriginTrophyTransitionPanelV157 origin={save.originV151} atWorkshop={!trophyWorkshop && pendingTrophyCommit === null}
              heldOriginalIds={heldPathOriginalIdsV158(normalizePathObjectsV158(save.pathObjectsV158))}
              disabled={settingsOpen || Boolean(pendingHuntResult) || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
              trophies={trophyRecords.map(trophy => ({
                id: trophy.id, label: `${trophy.targetName} · ${new Date(trophy.claimedAt).toLocaleDateString("fr-FR")}`,
                record: trophy, usage: trophyAssignments?.[trophy.id]?.usage ?? "reserve",
              }))}
              onAction={originTrophyActionV157} />
            <Suspense fallback={<p>Lecture des distinctions THE PIT…</p>}>
              <PitHonorsPanel owner={save.createdAt} onOpenPit={openPit} />
            </Suspense>
            <ConservationPanelV112 inventory={save.inventory} clanMarks={save.profile.clanMarks} fieldToolPost={null}
              reducedGore={save.settings.reducedGore} reducedMotion={reducedMotionV90}
              gamepadButtons={conservationPadButtonsV112} onClose={menuBack}
              disabled={settingsOpen||archiveTransferBusy||!!archiveRecoveryIssue||campaignSaveBusy} onAction={performConservationActionV112}/>
            <TrophyUsageSummaryV147 save={save} />
            <EarthFieldTrophyCollection journal={earthViewV171.field} />
            {atPersonalTrophyHall && !trophyWorkshop && <TrophyHallRefitPanel save={save}
              disabled={!gameFocusedV89 || settingsOpen || campaignSaveBusy || archiveTransferBusy ||
                !!archiveRecoveryIssue || !!pendingTrophyCommit || !!resumableHunt || !!save.mountRidesV156?.active}
              onRefit={refitTrophyHall} />}
            {trophyRecords.length > 0 && !atPersonalTrophyHall && (
              <p>Pour déposer ou reprendre une prise à bord, rejoins le poste de la Salle des trophées du vaisseau personnel.</p>
            )}
            <div className="trophy-grid">
              <details className="franchise-trophy-archive">
                <summary>
                  <span>Archives de la franchise</span>
                  <strong>
                    {FRANCHISE_TROPHY_MANIFEST_SUMMARY.planned} designs
                    physiques sourcés · non jouables
                  </strong>
                </summary>
                <div className="trophy-grid franchise-trophy-archive-grid">
                  {FRANCHISE_TROPHY_ARCHIVE_ASSETS.map((asset) => {
                    const primaryAppearance = asset.appearances[0];
                    return (
                      <article
                        className="trophy-card trophy-reference-card"
                        key={asset.id}
                      >
                        <div className="trophy-art">
                          <img
                            src={asset.runtimeUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        </div>
                        <p className="mission-planet">
                          {primaryAppearance.work} · {primaryAppearance.year}
                          {asset.appearances.length > 1
                            ? ` · ${asset.appearances.length} apparitions`
                            : ""}
                        </p>
                        <h3>{asset.name}</h3>
                        <p>{asset.visualAnchor}</p>
                        {asset.guardrail && (
                          <p className="trophy-archive-guardrail">
                            Nomenclature : {asset.guardrail}
                          </p>
                        )}
                        <div className="trophy-tags">
                          <span>
                            {franchiseTrophyMediumLabel(
                              primaryAppearance.medium,
                            )}
                          </span>
                          <span>
                            {franchiseTrophyEvidenceLabel(
                              primaryAppearance.status,
                            )}
                          </span>
                          <span>
                            {franchiseTrophyContinuityLabel(primaryAppearance)}
                          </span>
                        </div>
                        <a
                          className="trophy-archive-source"
                          href={primaryAppearance.sourcePage}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Source de l’œuvre
                        </a>
                        <span className="trophy-score">
                          DOSSIER DU CLAN · NON JOUABLE
                        </span>
                      </article>
                    );
                  })}
                </div>
              </details>
              {trophyRecords.length > 0 ? (
                trophyRecords.map((trophy) => {
                  const mission = MISSIONS.find(
                    (entry) => entry.id === trophy.missionId,
                  );
                  const exactVisual = trophyWallVisualForDefinitionId(
                    trophy.definitionId,
                  );
                  const enemyGameplayVisual =
                    enemyTrophyGameplayForDefinitionId(trophy.definitionId) ??
                    enemyTrophyGameplayForEnemyId(trophy.sourceEnemyId);
                  const missionTrophy =
                    mission?.trophy.id === trophy.definitionId
                      ? mission.trophy
                      : null;
                  const fallbackTrophyName =
                    trophy.partId === "mask"
                      ? `Biomask de ${trophy.targetName}`
                      : trophy.partId === "insignia"
                        ? `Insigne de ${trophy.targetName}`
                        : trophy.partId === "skull-and-spine"
                          ? `Crâne et colonne de ${trophy.targetName}`
                          : `Crâne de ${trophy.targetName}`;
                  const fallbackTrophyDescription =
                    trophy.partId === "mask"
                      ? "Biomask arraché à un adversaire du clan."
                      : trophy.partId === "insignia"
                        ? "Insigne tactique prélevé sur une proie digne."
                        : trophy.partId === "skull-and-spine"
                          ? "Crâne et colonne extraits après une chasse honorable."
                          : "Crâne prélevé, nettoyé et consigné dans les archives.";
                  const quality = {
                    worthy: "Digne",
                    blooded: "Blooded",
                    elite: "Élite",
                    flawless: "Sans défaut",
                  }[trophy.quality];
                  const condition = {
                    damaged: "Endommagé",
                    intact: "Intact",
                    pristine: "Parfait",
                  }[trophy.condition];
                  const completedWorkshopActions =
                    trophy.workshop?.completedActions ?? [];
                  const displayTrophyName =
                    missionTrophy?.name ??
                    exactVisual?.name ??
                    enemyGameplayVisual?.name ??
                    fallbackTrophyName;
                  const displayTrophyDescription =
                    missionTrophy?.description ??
                    exactVisual?.description ??
                    (enemyGameplayVisual
                      ? `Prise secondaire scellée après la chasse de ${trophy.targetName}.`
                      : fallbackTrophyDescription);
                  const trophyImageUrl =
                    exactVisual?.runtimeUrl ??
                    enemyGameplayVisual?.runtimeUrl;
                  return (
                    <article className="trophy-card" key={trophy.id}>
                      <div className="trophy-art" aria-hidden="true">
                        {trophyImageUrl ? (
                          <img
                            src={trophyImageUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <V6AtlasSprite
                            id={resolveV6TrophyVisualId(trophy)}
                            decorative
                          />
                        )}
                      </div>
                      <p className="mission-planet">
                        {mission?.planetName ?? "Monde inconnu"}
                      </p>
                      <h3>{displayTrophyName}</h3>
                      <p>{displayTrophyDescription}</p>
                      <div className="trophy-tags">
                        <span>{quality}</span>
                        <span>{condition}</span>
                        <span>{trophy.targetKind}</span>
                      </div>
                      <span className="trophy-score">
                        {trophy.score} PTS · {trophy.difficultyId.toUpperCase()}
                      </span>
                      <time dateTime={trophy.claimedAt}>
                        {new Date(trophy.claimedAt).toLocaleDateString("fr-FR")}
                      </time>
                      <div
                        className="trophy-workshop-actions"
                        aria-label={`Préparation de ${trophy.targetName}`}
                      >
                        {TROPHY_WORKSHOP_ORDER.map((action, actionIndex) => {
                          const completed = completedWorkshopActions.includes(action);
                          const prerequisite = TROPHY_WORKSHOP_ORDER[actionIndex - 1];
                          const available =
                            actionIndex === 0 ||
                            completedWorkshopActions.includes(prerequisite);
                          return (
                            <button
                              type="button"
                              key={action}
                              className={completed ? "completed" : ""}
                              disabled={!available || pendingTrophyCommit !== null}
                              onClick={() => {
                                if (reconcileMimicryAttemptV276()) return;
                                setTrophyWorkshop({
                                  trophyId: trophy.id,
                                  trophyName: displayTrophyName,
                                  trophyImageUrl,
                                  action,
                                });
                              }}
                            >
                              {completed ? "✓ " : ""}
                              {TROPHY_WORKSHOP_LABELS[action]}
                            </button>
                          );
                        })}
                      </div>
                      <TrophyUsageControlsV147
                        save={save}
                        trophy={trophy}
                        disabled={pendingTrophyCommit !== null || settingsOpen || campaignSaveBusy ||
                          archiveTransferBusy || !!archiveRecoveryIssue}
                        station={{ atPersonalTrophyHall, personalShipDisplayVisible:
                          deckTrophyDisplays.some(exhibit => exhibit.id === trophy.id) }}
                        onApply={commitTrophyUsageV147}
                      />
                    </article>
                  );
                })
              ) : (
                <article className="trophy-card empty trophy-empty-state">
                  <div>
                    <strong>MUR EN ATTENTE</strong>
                    <p>
                      Affaiblissez une proie digne, approchez son corps et
                      maintenez l’extraction pour arracher votre première prise.
                    </p>
                  </div>
                </article>
              )}
            </div>
          </div>
        </section>
      ))}

      {screen === "codex" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <section className="screen panel-screen" aria-labelledby="codex-title">
          <div className="screen-safe">
            <PanelHeader
              eyebrow="Biomask // Archives interprétées"
              title="Codex de chasse"
              subtitle="Les entrées distinguent le noyau de l’univers des éléments originaux créés pour cette campagne. Le code juge une chasse, pas une morale humaine."
              id="codex-title"
              onBack={() => go(stationReturnScreen)}
            />
            <EnemyBestiaryV8
              discoveredEnemyIds={save.codex.discoveredEnemyIds}
            />
            <section className="visual-codex-gallery" aria-label="Archives visuelles du clan">
              <article>
                <h2>Bestiaire</h2>
                <div className="visual-codex-sprite-grid">
                  {V6_PREY_GALLERY_ORDER.map((visualId) => (
                    <figure key={visualId}>
                      <V6AtlasSprite id={visualId} />
                      <figcaption>{V6_VISUAL_CELLS[visualId].label}</figcaption>
                    </figure>
                  ))}
                </div>
              </article>
              <article>
                <h2>Flotte du clan</h2>
                <div className="visual-codex-sprite-grid">
                  {Object.values(V6_SHIP_VISUAL_BY_ROLE).map((visualId) => (
                    <figure key={visualId}>
                      <V6AtlasSprite id={visualId} />
                      <figcaption>{V6_VISUAL_CELLS[visualId].label}</figcaption>
                    </figure>
                  ))}
                </div>
              </article>
              <article>
                <h2>Rangs et castes</h2>
                <div className="visual-codex-sprite-grid">
                  {V6_RANK_AND_CASTE_ORDER.map((visualId) => (
                    <figure key={visualId}>
                      <V6AtlasSprite id={visualId} />
                      <figcaption>{V6_VISUAL_CELLS[visualId].label}</figcaption>
                    </figure>
                  ))}
                </div>
              </article>
            </section>
            <YautjaGlossaryV147 />
            <div className="codex-grid">
              {CODEX_ENTRIES.map((entry) => {
                const unlocked =
                  save.codex.unlockedEntryIds.includes(entry.id);
                return (
                  <article className="codex-card" key={entry.id}>
                    <span className="codex-label">{entry.category}</span>
                    <h3>{unlocked ? entry.title : "SIGNAL CHIFFRÉ"}</h3>
                    <p>
                      {unlocked
                        ? entry.text
                        : "Scannez les indices puis terminez le contrat associé pour décoder cette archive."}
                    </p>
                    <span className="source-badge">
                      {entry.category === "planet" || entry.category === "prey"
                        ? "Contenu original"
                        : "Référence de franchise"}
                    </span>
                  </article>
                );
              })}
            </div>
          </div>
          </section>
        </Suspense>
      )}

        </div>
      )}

      {screen === "pit" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <PitCanvas
            key={save.createdAt}
            ownerSaveCreatedAt={save.createdAt}
            bonusRecordOwnerCreatedAt={save.createdAt}
            initialHonorRoute={pitHonorRoute ?? undefined}
            onOpenNarrativeTrials={() => { setPitHonorRoute(null); go("pit-narrative"); }}
            controlBindings={save.settings.controlBindings}
            highContrast={save.settings.highContrastVision}
            lastReplay={lastPitReplay}
            personalFighterV147={pitPersonalV147}
            campaignCareer={{ completed: save.pitCareer?.completedEvents ?? 0,
              onWin: (index: number, rules: number) => {
                if (rules !== PIT_CAREER_RULES_VERSION || !sessionAliveRef.current || screen !== "pit" ||
                  archiveRecoveryIssue || archiveTransferBusy || campaignSaveBusy || !reconcileNurseryAttempt()) return false;
                const next = settlePitCareerWin(saveRef.current, entry.ownerCreatedAt, index);
                return next !== null && persistNursery(next);
              } }}
            reducedGore={save.settings.reducedGore}
            screenShake={save.settings.screenShake}
            unlockedCosmeticIds={pitUnlockedCosmeticIds}
            savedCircuitRuns={pitCircuitRuns}
            savedDescentRuns={pitDescentRuns}
            onMatchComplete={recordPitMatch}
            onRunTransition={recordPitRunTransition}
            exitLabel={entry.menuMode ? "Retour au menu principal" : pitReturnScreen === "homeworld" ? "Retour à la cité" : pitReturnScreen === "clan-ship" ? "Retour au vaisseau du clan" : "Retour au vaisseau"}
            onExit={() => { if (entry.menuMode) void returnToMainMenu(); else go(pitReturnScreen); }}
          />
        </Suspense>
      )}

      {screen === "pit-narrative" && (
        <Suspense fallback={<DeferredGameScreen />}>
          <PitNarrativeTrials controlBindings={save.settings.controlBindings}
            highContrast={save.settings.highContrastVision} reducedGore={save.settings.reducedGore}
            screenShake={save.settings.screenShake} onExit={() => go("pit")} />
        </Suspense>
      )}

      {screen === "mission" && selectedMission && (
        <Suspense fallback={<DeferredGameScreen />}>
          <HuntCanvas
            createYautjaVocalAudio={createYautjaVocalAudio}
            createSceneAudio={createSceneAudio}
            mimicryCompletedV275={mimicryCompletedV276}
            mission={selectedMission}
            externallyPaused={!!unreadableHuntRecoveryV2}
            houndV147={activeKennelHoundV147(save, huntResumePayload?.insertionShipId ?? selectedShipId)}
            firstHuntGuideEnabled={selectedMission.id === "jungle-vey" && save.missionProgress["jungle-vey"].status !== "completed"}
            encounterRun={save.missionProgress[selectedMission.id].attempts}
            preyContinuityV1={activeMissionSave.missionProgress[selectedMission.id].preyContinuityV1 ?? null}
            insertionPlan={huntResumePayload?.insertionPlan}
            supportSortieV2={huntResumePayload?.supportSortieV2}
            fieldSupplyFlightV3={huntResumePayload?.fieldSupplyFlightV3}
            apprenticeTrialV5={huntResumePayload?.apprenticeTrialV5}
            biomaskFlightV2={huntResumePayload?.biomaskFlightV2}
            insertionRunId={huntResumePayload?.insertionRunId}
            insertionShipId={huntResumePayload?.insertionShipId}
            loyaltyCombatV26={verifiedLoyaltyCombatForHuntV26(
              activeMissionSave,
              huntResumePayload?.insertionPlan ?? DEFAULT_PLAN,
              huntResumePayload?.insertionShipId ?? selectedShipId,
              {missionId:selectedMission.id,encounterRun:activeMissionSave.missionProgress[selectedMission.id].attempts,
                runId:huntResumePayload?.insertionRunId},
            )}
            companionWardrobesV21={activeMissionSave.companionResidence?.wardrobesV21 ?? []}
            companionTrainingV23={activeMissionSave.companionResidence?.trainingV23 ?? []}
            companionBracersV24={activeMissionSave.companionResidence?.bracersV24 ?? []}
            loadout={activeMissionSave.loadout}
            inventory={activeMissionSave.inventory}
            explorationProgress={activeMissionSave.exploration}
            onExplorationProgress={persistExplorationProgress}
            heritageFieldRoute={lineageField}
            onHeritageFieldReading={commitHeritageFieldReadingV152}
            appearance={huntResumePayload?.biomaskAppearanceV2 ?? huntRuntimeSave?.appearance ?? campaignAppearanceV146(activeMissionSave)}
            prostheticsVisualV1={missionProstheticsVisualV1}
            heavyWearV146={activeMissionSave.customizationV146?.heavyWear}
            wornTrophiesV1={wornTrophyHuntV1(activeMissionSave)}
            playerRecoverySpeedV1={playerProstheticsEffectsV1(activeMissionSave.prostheticsV1, activeMissionSave.createdAt).moveSpeedMultiplier}
            playerInjuryModeV1={inspectPlayerProstheticsV1(activeMissionSave.prostheticsV1, activeMissionSave.createdAt).state?.mode ?? "standard"}
            playerTraumaEnabledV1={evaluateClanShipAccess(activeMissionSave).allowed &&
              (selectedMission.id !== "jungle-vey" || activeMissionSave.missionProgress["jungle-vey"].status === "completed")}
            gauntletVariantId={huntResumePayload?.gauntletVariantId ?? hunterGauntlet.equippedId}
            difficulty={activeMissionSave.settings.difficultyId}
            controlBindings={activeMissionSave.settings.controlBindings}
            huntAccessibility={activeMissionSave.settings.huntAccessibility}
            reducedGore={activeMissionSave.settings.reducedGore}
            screenShake={activeMissionSave.settings.screenShake}
            highContrastVision={
              activeMissionSave.settings.highContrastVision
            }
            resumeSnapshot={huntResumePayload?.snapshot ?? null}
            resumeRetryCheckpoint={
              huntResumePayload?.retryCheckpoint ?? null
            }
            onPersistHunt={persistActiveHuntCheckpoint}
            onCompanionDeathsV4={persistCompanionDeathsV4}
            knownCompanionDeathsV4={knownCompanionDeathsV4}
            onSuspendHunt={suspendActiveHunt}
            onInvalidateHunt={invalidateActiveHuntPersistence}
            hardcore={hardcoreStatusV155(activeMissionSave) === "alive"}
            onHardcoreDeath={recordHardcoreDeathV155Session}
            onResumeFailure={rejectActiveHuntResume}
            onSound={playGameplaySound}
            onMusicContext={setHuntMusicContext}
            onFinish={completeMission}
            onAbort={(result) => completeMission(result, true)}
          />
        </Suspense>
      )}

      {screen === "debrief" && lastResult && selectedMission && (
        <section className="screen debrief-screen" aria-labelledby="debrief-title">
          <div className="debrief-panel">
            <div className="grade-ring" aria-label={`Grade ${gradeFor(lastResult.score)}`}>
              {gradeFor(lastResult.score)}
            </div>
            <p className="eyebrow">
              {lastResult.outcome === "success"
                ? "Chasse accomplie"
                : lastResult.physicalExtractionV1 ? "Repli confirmé — sans victoire Apex" : "Chasse interrompue"}
            </p>
            <h1 id="debrief-title">{selectedMission.targetName}</h1>
            <p>
              {lastResult.outcome === "success"
                ? selectedMission.debrief.success
                : lastResult.physicalExtractionV1
                  ? "Le chasseur a regagné son vaisseau. Les prélèvements et prises secondaires réellement embarqués sont conservés ; la cible et les récompenses Apex restent à conquérir."
                  : selectedMission.debrief.failureHint}
            </p>
            {lastResult.outcome === "success" &&
              selectedMission.debrief.nextLead && (
                <p className="source-badge">
                  Trace suivante · {selectedMission.debrief.nextLead}
                </p>
              )}
            <div className="debrief-stats">
              <DebriefStat label="Score" value={lastResult.score.toString()} />
              <DebriefStat
                label="Temps"
                value={formatTime(lastResult.elapsedSeconds)}
              />
              <DebriefStat label="Scans" value={lastResult.scans.toString()} />
              <DebriefStat
                label="Prises"
                value={lastResult.trophyClaims.length.toString()}
              />
              <DebriefStat
                label="Trophée Apex"
                value={qualityLabel(lastResult)}
              />
              <DebriefStat
                label="Honneur gagné"
                value={`${(lastRewardSummary?.honor ?? 0) >= 0 ? "+" : ""}${
                  lastRewardSummary?.honor ?? 0
                }`}
              />
              <DebriefStat
                label="Marques gagnées"
                value={`+${lastRewardSummary?.clanMarks ?? 0}`}
              />
            </div>
            <PlayerMedicalReturnNoticeV1 state={save.prostheticsV1} ownerCreatedAt={save.createdAt}
              identity={lastMedicalReturnRunIdV1 ? { sessionId: lastMedicalReturnRunIdV1,
                missionId: lastResult.missionId, completedAt: lastResult.completedAt } : null}
              persisted={!saveFailure && !pendingHuntResult} />
            {lastResult.insertionOutcome?.plan.team === 'triad' && <section aria-label="Bilan de la triade" className="source-badge">
              <h2>Retour de la triade</h2>
              {lastResult.insertionOutcome.members.map(member => <p key={member.id}>{expeditionMember(member.id)?.name} : {member.status === 'dead'
                ? 'décédé dans la lave — dossier et souvenirs conservés'
                : lastResult.insertionOutcome?.leftBehind.includes(member.id)
                ? 'resté sur le terrain — rapatriement du clan nécessaire'
                : lastResult.insertionOutcome?.injured.includes(member.id) ? 'extrait — soins nécessaires' : 'extrait — apte au prochain départ'}</p>)}
            </section>}
            {(() => {
              const proof = lastResult.apprenticeTrialV5;
              if (!proof || pendingHuntResult) return null;
              const record = save.apprenticeMentorshipV2?.records.find(row => row.id === proof.intent.id);
              if (record?.trialV5?.status !== "awaiting-ceremony" || record.trialV5.receipt?.native.intent.runId !== proof.intent.runId) return null;
              return <section className="source-badge" aria-label="Retour de l’épreuve personnelle" data-apprentice-trial-return-v5>
                <h2>Épreuve personnelle consignée</h2>
                <p>{expeditionMember(proof.intent.id)?.name} a accompli son geste et est revenu avec {expeditionMember(proof.intent.witnessId)?.name}, son témoin.</p>
                <p>Après les soins nécessaires, réunis-les aux archives de leur coque pour choisir la marque. La reconnaissance Blooded attend encore cette rencontre.</p>
              </section>;
            })()}
            {lastResult.honorEvents.length > 0 && (
              <details>
                <summary>Journal d’honneur</summary>
                <ul className="objective-list honor-event-list">
                  {lastResult.honorEvents.map((event) => (
                    <li key={event.id}>
                      <span>{event.value >= 0 ? `+${event.value}` : event.value}</span>
                      <strong>{event.label}</strong>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div className="debrief-actions">
              {save.clanShipOperations?.mandateAccepted && <button type="button" className="ghost-button"
                data-clan-contract-return onClick={openClanShip}
                disabled={campaignSaveBusy || archiveTransferBusy || !!archiveRecoveryIssue || !!resumableHunt}>
                Présenter le rapport au Clan Ship
              </button>}
              <button
                type="button"
                className="alien-button"
                onClick={() => {
                  setSelectedMission(null);
                  go("deck");
                }}
              >
                Retour au vaisseau
              </button>
              <button
                type="button"
                className="ghost-button"
                data-launch-mission onClick={launchMission}
              >
                Rejouer la chasse
              </button>
            </div>
          </div>
        </section>
      )}

      {screen === "ending" && lastResult && selectedMission && (
        <section
          className="screen debrief-screen ending-screen"
          aria-labelledby="ending-title"
        >
          <div className="debrief-panel">
            <p className="eyebrow">Chronique accomplie // Acheron-Sigma</p>
            <h1 id="ending-title">La Longue Chasse devient mémoire</h1>
            <p>{selectedMission.debrief.success}</p>
            {selectedMission.debrief.nextLead && (
              <p className="source-badge">
                Épilogue · {selectedMission.debrief.nextLead}
              </p>
            )}
            <div className="debrief-stats">
              <DebriefStat label="Grade final" value={gradeFor(lastResult.score)} />
              <DebriefStat
                label="Trophée Apex"
                value={qualityLabel(lastResult)}
              />
              <DebriefStat
                label="Honneur gagné"
                value={`${(lastRewardSummary?.honor ?? 0) >= 0 ? "+" : ""}${
                  lastRewardSummary?.honor ?? 0
                }`}
              />
              <DebriefStat label="Nouveau rite" value="Difficulté Elder" />
            </div>
            <p>
              Le rite Elder est désormais accessible. Les huit chasses restent
              rejouables avec une perception accrue, aucun relais et une seule
              charge de Medicomp.
            </p>
            <div className="debrief-actions">
              <button
                type="button"
                className="alien-button"
                onClick={() => {
                  updateSettings({ difficultyId: "elder" });
                  setSelectedMission(null);
                  openMap("deck");
                }}
              >
                Ouvrir les contrats Elder
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => {
                  setSelectedMission(null);
                  go("deck");
                }}
              >
                Retour au vaisseau
              </button>
            </div>
          </div>
        </section>
      )}

      {trophyWorkshop && (
        <Suspense fallback={<DeferredGameScreen />}>
          <TrophyWorkshop
            action={trophyWorkshop.action}
            trophyId={trophyWorkshop.trophyId}
            trophyName={trophyWorkshop.trophyName}
            trophyImageUrl={trophyWorkshop.trophyImageUrl}
            controlBindings={save.settings.controlBindings}
            onComplete={completeTrophyWorkshop}
            suspended={settingsOpen || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
            persistencePending={pendingTrophyCommit !== null}
            onRetryPersistence={retryTrophyWorkshopSave}
            onCancel={() => setTrophyWorkshop(null)}
          />
        </Suspense>
      )}

      {save.planetaryExpeditionsV1?.active && !planetarySceneOpenV1 && <aside className="save-recovery-note" data-planetary-resume-v1>
        <strong>Reconnaissance engagée</strong>
        <p>Le site, la position sauvegardée et les observations restent liés à cette sortie.</p>
        <button type="button" className="alien-button" disabled={settingsOpen || archiveTransferBusy || campaignSaveBusy || !!archiveRecoveryIssue}
          onClick={() => { setScreen('map'); setPlanetarySceneOpenV1(true); }}>Reprendre la reconnaissance</button>
      </aside>}
      {save.planetaryExpeditionsV1?.active && planetarySceneOpenV1 && <Suspense fallback={<DeferredGameScreen />}>
        <PlanetaryExpeditionV1 key={save.planetaryExpeditionsV1.active.runId} save={save}
          active={save.planetaryExpeditionsV1.active} onSound={playGameplaySound}
          suspended={settingsOpen || archiveTransferBusy || campaignSaveBusy || !!archiveRecoveryIssue ||
            (!!saveFailure && planetaryPendingWriteKeyV1 === 'clock')}
          onCheckpoint={checkpointPlanetarySceneV1} onSuspend={suspendPlanetarySceneV1} onReport={reportPlanetaryReturnV1}
          onCampTransfer={transferPlanetaryCampV1} />
      </Suspense>}
      {settingsDialogR1EE}

      {screen === "amengi-campaign" && <Suspense fallback={<DeferredGameScreen />}>
        <AmengiCampaignV1 key={save.createdAt} save={save} onSound={playGameplaySound}
          memoryOnly={amengiCampaignOriginV1 === "mausoleum"}
          returnLabel={amengiCampaignOriginV1 === "mausoleum" ? "au Mausolée" : amengiCampaignOriginV1 === "armory" ? "à l’armurerie" : amengiCampaignOriginV1 === "badlands-native" ? "au départ du littoral" : "au seuil du Désert de Verre"}
          suspended={settingsOpen || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
          onActivity={setBadlandsNativePlayingV1} onExit={() => go(amengiCampaignOriginV1)}
          onBegin={(missionKey, runId, startedAt) => {
            const current = saveRef.current;
            if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "amengi-campaign" ||
                reserveCapturePendingUpdateRefV1.current !== null || activeLifeActivityV2(current) ||
                current.reserveCaptureExpeditionV2 && current.reserveCaptureExpeditionV2.status !== "settled" ||
                settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy || activeHuntSessionRef.current || resumableHunt ||
                amengiCampaignOriginV1 === "mausoleum" && !missionKey.startsWith("AME-A-") ||
                runId !== amengiNextRunIdV1(current.amengiCampaignV1, current.createdAt, missionKey)) return false;
            const progress = beginAmengiMissionV1(current.amengiCampaignV1, current.createdAt, missionKey, runId, startedAt,
              { origin: amengiCampaignOriginV1, hubLocation, coastReturn: badlandsNativeReturnV1, stationReturn: stationReturnScreen });
            return !!progress && persistSocialProgress({ amengiCampaignV1: progress });
          }}
          onReport={(runId, result) => {
            const current = saveRef.current;
            if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || screen !== "amengi-campaign" ||
                settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy) return false;
            const patch = amengiPlayerReturnPatchV1(current, runId, result);
            if (!patch || !persistSocialProgress(patch)) return false;
            setBadlandsNativePlayingV1(false); return true;
          }} />
      </Suspense>}
      {screen === "badlands-native" && <Suspense fallback={<DeferredGameScreen />}>
        <BadlandsNativeHuntV1 key={save.createdAt} save={save} onSound={playGameplaySound}
          suspended={settingsOpen || archiveTransferBusy || Boolean(archiveRecoveryIssue) || campaignSaveBusy}
          returnLabel={badlandsNativeReturnV1 === "homeworld" ? "au seuil du Désert de Verre" : "à l’armurerie"}
          onActivity={setBadlandsNativePlayingV1} onExit={() => go(badlandsNativeReturnV1)}
          onAmengiCampaign={() => startAmengiCampaignV1("badlands-native")}
          onEquip={modelId => {
            const current = saveRef.current;
            if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || badlandsNativePlayingV1 ||
                settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy ||
                !BADLANDS_NATIVE_ARSENAL_IDS_V1.some(id => id === modelId) || !badlandsEquipmentEraV1(current).available) return false;
            const choice = equipProducedArsenal(current, modelId);
            if (!choice.ok) return false;
            return persistSocialProgress({ loadout: choice.save.loadout, appearance: choice.save.appearance });
          }}
          onReport={result => {
            const current = saveRef.current;
            if (!sessionAliveRef.current || current.createdAt !== entry.ownerCreatedAt || settingsOpen || archiveTransferBusy || archiveRecoveryIssue || campaignSaveBusy) return false;
            const patch = badlandsNativeReportSavePatchV1(current, result);
            if (!patch || !persistSocialProgress(patch)) return false;
            setBadlandsNativePlayingV1(false); setScreen(badlandsNativeReturnV1); return true;
          }} />
      </Suspense>}
      {regionHuntActiveV1 && regionHuntV1 && (
        <Suspense fallback={<p role="status">Le sentier de chasse se dessine…</p>}>
          <HomeworldRegionHuntFromSaveV1 key={regionHuntV1.owner + ":" + regionHuntV1.regionId + ":" + regionHuntV1.seed} save={save}
            regionId={regionHuntV1.regionId} seed={regionHuntV1.seed} reusedTerrainR5A={regionHuntV1.reusedTerrainR5A} campaignStepId={regionHuntV1.campaignStepId} rider={regionHuntV1.rider} onSound={playGameplaySound}
            onComplete={completeRegionHuntV1} onExit={() => {
              regionHuntSessionRefV1.current = null; regionHuntReturnRefV1.current = null; setRegionHuntV1(null);
            }} />
        </Suspense>
      )}

      {screen === "map" && save.spaceRoutesV159?.spaceHuntsV4?.active && (
        <Suspense fallback={<p role="status">Chargement du terrain de chasse spatiale…</p>}>
          <div data-space-hunt-overlay-v4 style={{
            position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#05090b",
          }}>
            <SpaceHuntHandoffV4
              key={save.spaceRoutesV159.spaceHuntsV4.active.runId}
              active={save.spaceRoutesV159.spaceHuntsV4.active}
              hunter={{
                loadout: save.loadout, inventory: save.inventory, appearance: campaignAppearanceV146(save),
                difficulty: save.settings.difficultyId,
                controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
                reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake,
                highContrastVision: save.settings.highContrastVision, onSound: playGameplaySound,
              }}
              onAction={onSpaceRouteActionV159}
            />
          </div>
        </Suspense>
      )}

      {spaceTravelBoardingV1?.fighting && (
        <Suspense fallback={<p role="status">Les grappins se tendent…</p>}>
          <SpaceTravelBoardingHandoffV1 key={spaceTravelBoardingV1.contact.tripId + ":" + spaceTravelBoardingV1.contact.contactId}
            contact={spaceTravelBoardingV1.contact}
            resume={matchingShipBoardingResumeV4(save.spaceBoardingResumeV4, save.createdAt, spaceTravelBoardingV1.contact)}
            onCheckpoint={(state, decision, base) =>
              saveSpaceBoardingCheckpointV4(spaceTravelBoardingV1.contact, state, decision, base)}
            onNativeCheckpoint={(base, persistence) =>
              saveSpaceBoardingNativeCheckpointV13(spaceTravelBoardingV1.contact, base, persistence)}
            onNativeCheckpointV14={(approach, configuration, base, persistence) =>
              saveSpaceBoardingNativeCheckpointV14(spaceTravelBoardingV1.contact, approach, configuration, base, persistence)}
            onNativeResult={(result, reports) => {
              const contact = spaceTravelBoardingV1.contact;
              if (!settleSpaceTravelContactV1({ kind: 'boarding', contactId: contact.contactId, tripId: contact.tripId, result }, contact, reports)) return false;
              setSpaceTravelBoardingV1(current => current?.contact.tripId === contact.tripId &&
                current.contact.contactId === contact.contactId
                ? { ...current, result, resultRecordedV13: true } : current);
              return true;
            }}
            hunter={{ loadout: save.loadout, inventory: save.inventory, appearance: campaignAppearanceV146(save), difficulty: save.settings.difficultyId,
              controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
              reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake,
              highContrastVision: save.settings.highContrastVision, onSound: playGameplaySound,
              personalShipId: spacePersonalShipV159(save).owned ? spacePersonalShipV159(save).shipId : null,
              playerShipId: spacePersonalShipV159(save).shipId ?? undefined,
              boardingCrewCandidatesV6: eligibleShipBoardingCrewV6(save, spacePersonalShipV159(save).shipId),
              ...(spaceBoardingSupportDepartureV14?.ok ? spaceBoardingSupportDepartureV14.configuration : {}),
              ...(spaceBoardingBiomaskDepartureV3?.ok ? spaceBoardingBiomaskDepartureV3.configuration : {}) }}
            onComplete={result => concludeSpaceTravelBoardingV1(spaceTravelBoardingV1.contact, result)}
            onExit={() => setSpaceTravelBoardingV1(null)} />
        </Suspense>
      )}

      {spaceRouteIncidentBattleV1?.fighting && (
        <Suspense fallback={<p role="status">Le vaisseau se met en ordre de combat…</p>}>
          <SpaceRouteIncidentBattleHandoffV1 pilot={spaceRouteIncidentBattleV1.pilot} suspended={settingsOpen}
            initialHullPercent={spaceHullForPersonalShipV159(
              normalizeSpaceRoutesV159(save.spaceRoutesV159, save.createdAt), spacePersonalShipV159(save),
            )?.integrityPercent}
            hunter={{ loadout: save.loadout, inventory: save.inventory, appearance: campaignAppearanceV146(save), difficulty: save.settings.difficultyId,
              controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
              reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake,
              highContrastVision: save.settings.highContrastVision, onSound: playGameplaySound }}
            onComplete={report => concludeSpaceRouteIncidentBattleV1(spaceRouteIncidentBattleV1.pilot, report)}
            onExit={() => setSpaceRouteIncidentBattleV1(null)} />
        </Suspense>
      )}

      {(pendingTemporalRouteV1||pendingTemporalProgressionV1) && <TemporalDepartureDialogV1
        warning={(pendingTemporalRouteV1??pendingTemporalProgressionV1)!.warning}
        trigger={pendingTemporalRouteV1?.trigger??"rank-or-mission"}
        disabled={archiveTransferBusy||campaignSaveBusy||!!archiveRecoveryIssue}
        onCancel={cancelTemporalDepartureV1}
        onConfirm={confirmTemporalDepartureV1} />}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}

      {pendingHuntResult && <div className="save-warning" role="alert">
        Résultat conservé en attente : la lecture des archives doit revenir avant de vérifier et enregistrer cette chasse. Gardez cet écran ouvert.
        <button type="button" onClick={() => completeMission(pendingHuntResult.result, pendingHuntResult.returnToDeck)}>Vérifier et enregistrer le résultat</button>
      </div>}
      {unreadableHuntRecoveryV2 && <div className="save-warning" role="alert" data-unreadable-hunt-recovery-v2>
        <strong>Cette reprise ne peut pas être chargée.</strong>
        <p>Tu peux conserver ses archives ou abandonner uniquement cette chasse.
          {unreadableHuntRecoveryV2.supportKind === 'clan-wing-scout-original'
            ? ' Sans preuve de récupération, l’animal sera déclaré manquant ; son remplacement au clan sera payant.'
            : unreadableHuntRecoveryV2.supportKind === 'witch-scout-drone-phg'
              ? ' Les unités jetables emportées seront déclarées perdues, sans remboursement.'
              : unreadableHuntRecoveryV2.supportKind === 'falconer-drone'
                ? ' Sans preuve de récupération, le drone sera déclaré perdu ; son remplacement au clan sera payant.'
                : ' Aucun soutien n’était emporté dans cette chasse.'}
          {unreadableHuntRecoveryV2.fieldSupplyRevision !== undefined && ' Les doses emportées dans la mallette seront déclarées perdues ; le stock resté au dépôt est conservé.'}
          {' '}Le reste de la campagne reste conservé.</p>
        <button type="button" disabled={archiveTransferBusy || campaignSaveBusy} onClick={keepUnreadableHuntRecoveryV2}>Conserver la reprise et revenir au titre</button>
        <button type="button" disabled={archiveTransferBusy || campaignSaveBusy} onClick={confirmUnreadableHuntRecoveryV2}>Abandonner cette reprise et ses réserves</button>
      </div>}
      {saveLoadIssue && !saveFailure && !pendingHuntResult && <div className="save-recovery-note" role="status">
        {saveLoadIssue === "backup-recovered" ? "Campagne récupérée depuis la copie de secours. Exportez-la par précaution." : "La lecture des archives locales nécessite votre attention dans les réglages."}
      </div>}
      {saveFailure && !pendingHuntResult && (
        <div className="save-warning" role="alert">
          {planetaryPendingWriteKeyV1 === 'clock'
            ? 'Le temps de campagne attend sa sauvegarde. Réessaie pour confirmer la progression conservée.'
            : planetaryPendingWriteKeyV1?.startsWith('begin:')
            ? 'Le départ attend sa sauvegarde. Réessaie pour confirmer ce même trajet et son matériel réservé.'
            : planetaryPendingWriteKeyV1 !== null
            ? 'La sauvegarde planétaire attend sa confirmation. Reprends le bouton de sauvegarde ou de rapport dans la reconnaissance ; cette écriture conserve la priorité.'
            : save.planetaryExpeditionsV1?.active
            ? 'La reconnaissance conserve sa progression et son équipement. Confirme son retour avant une autre modification de campagne.'
            : pendingTrophyCommit
            ? "Rite accompli, sauvegarde non confirmée. Le résultat reste disponible même après fermeture de l’atelier. Réessayez sans rejouer, ou exportez la campagne avec ce résultat avant de quitter."
            : nurseryPersistenceError
            ? "La dernière action de jeunesse attend sa confirmation. Gardez cet écran ouvert et utilisez Reprendre dans la scène de campagne. Cet export contient uniquement la dernière progression confirmée."
            : saveFailure === "save-conflict"
            ? "Une autre session a modifié la campagne. Exportez cette progression avant de recharger. Aucun écrasement automatique."
            : saveFailure === "protected-save"
              ? "Les archives existantes sont illisibles ou plus récentes et restent protégées. Importez une archive valide ou confirmez une réinitialisation."
              : "Progression conservée en mémoire seulement. Libérez le stockage puis réessayez, ou exportez la campagne avant de quitter."}
          <button type="button" disabled={Boolean(nurseryPersistenceError) || planetaryPendingWriteKeyV1 !== null &&
            planetaryPendingWriteKeyV1 !== 'clock' && !planetaryPendingWriteKeyV1.startsWith('begin:')}
            onClick={() => planetaryPendingWriteKeyV1 !== null ? retryPlanetaryPendingWriteV1() : pendingTrophyCommitRef.current ? retryTrophyWorkshopSave()
            : supportServiceDraftRef.current?.blocked ? flushHuntSupportServiceV2() : persist(save)}>Réessayer</button>
          <button type="button" onClick={exportCampaign}>{nurseryPersistenceError ? "Exporter la progression confirmée" : "Exporter"}</button>
        </div>
      )}
    </main>
    </LastLooksContext.Provider>
    </HuntFieldAudioProviderV275>
    </PlanetaryClockContextV1.Provider>
  );
}

function TopBar({
  save,
  onShip,
  onSettings,
  onFullscreen,
}: {
  save: SaveGame;
  onShip: () => void;
  onSettings: () => void;
  onFullscreen: () => void;
}) {
  return (
    <header className="top-bar">
      <button
        type="button"
        className="brand-lockup ghost-button"
        onClick={onShip}
        aria-label={save.prologue && tribunalAccessV147(save.tribunalV147).city ? "Retour à la cité" : "Retour au vaisseau"}
      >
        <span className="brand-rune" aria-hidden="true">
          <span>Y</span>
        </span>
        <span className="brand-caption">
          <span className="brand-name">La Longue Chasse</span>
          <GameVersionBadge compact />
        </span>
      </button>
      <div className="hunter-stats" aria-label="Progression">
        <span className="stat-chip">
          <small>Rang</small>
          <strong>{save.prologue ? chronicleRankLabelV211(save.prologue.chronicle) ?? CHRONICLE_RANK_LABELS.youngling : RANK_LABELS[save.profile.rankId]}</strong>
        </span>
        <span className="stat-chip">
          <small>Honneur</small>
          <strong>{save.profile.honor}</strong>
        </span>
        <span className="stat-chip">
          <small>Marques</small>
          <strong>{save.profile.clanMarks}</strong>
        </span>
      </div>
      <div className="top-actions">
        <button
          type="button"
          className="icon-button"
          aria-label="Plein écran"
          onClick={onFullscreen}
        >
          ⛶
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="Réglages"
          onClick={onSettings}
        >
          ⚙
        </button>
      </div>
    </header>
  );
}

function PanelHeader({
  eyebrow,
  title,
  subtitle,
  id,
  onBack,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  id: string;
  onBack: () => void;
}) {
  return (
    <header className="panel-header">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="panel-title" id={id}>
          {title}
        </h1>
        <p className="panel-subtitle">{subtitle}</p>
      </div>
      <button type="button" className="back-button" onClick={onBack}>
        ← Retour
      </button>
    </header>
  );
}

function ArmorySection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="armory-section">
      <h2>{title}</h2>
      <div className="equipment-grid">{children}</div>
    </section>
  );
}

function EquipmentCard({
  type,
  name,
  description,
  stats,
  selected,
  unlocked,
  lockedText,
  onSelect,
  upgradeQuote,
  onUpgrade,
  visualIds = [],
  producedVisual,
}: {
  type: string;
  name: string;
  description: string;
  stats: string[];
  selected: boolean;
  unlocked: boolean;
  lockedText: string;
  onSelect: () => void;
  upgradeQuote: UpgradeQuote;
  onUpgrade: () => void;
  visualIds?: readonly V6VisualId[];
  producedVisual?: ProducedArsenalVisual | null;
}) {
  const upgradeState =
    upgradeQuote.nextLevel === null
      ? "NIVEAU MAXIMUM"
      : `NIVEAU ${upgradeQuote.currentLevel}/2 · ${upgradeQuote.cost ?? 0} MARQUES`;
  const upgradeAction =
    upgradeQuote.nextLevel === null
      ? "Amélioration maximale"
      : !upgradeQuote.unlocked
        ? "Amélioration verrouillée"
        : upgradeQuote.canPurchase
          ? `Améliorer au niveau ${upgradeQuote.nextLevel}`
          : `Solde insuffisant · ${upgradeQuote.cost ?? 0} marques`;

  return (
    <article
      className={`equipment-card${selected ? " selected" : ""}${!unlocked ? " locked" : ""}`}
      style={{ display: "flex", flexDirection: "column" }}
    >
      <p className="equipment-type">{type}</p>
      {producedVisual ? <div className="equipment-card-visuals" aria-hidden="true">
        <img src={producedVisual.src} alt="" width={producedVisual.width} height={producedVisual.height}
          loading="lazy" decoding="async" style={{ width: "100%", height: 128, objectFit: "contain" }} />
      </div> : visualIds.length > 0 ? (
        <div className="equipment-card-visuals" aria-hidden="true">
          {visualIds.map((visualId) => (
            <V6AtlasSprite key={visualId} id={visualId} decorative />
          ))}
        </div>
      ) : null}
      <h3>{name}</h3>
      <p>{description}</p>
      <div className="equipment-stats">
        {stats.map((stat) => (
          <span key={stat}>{stat}</span>
        ))}
      </div>
      <p
        className="equipment-type"
        aria-label={`Amélioration de ${name}`}
      >
        Forge · {upgradeState}
      </p>
      <div
        style={{
          display: "grid",
          gap: 6,
          marginTop: "auto",
          paddingTop: 12,
        }}
      >
        <button
          type="button"
          className="equipment-select"
          disabled={!unlocked}
          onClick={onSelect}
          style={{ position: "static", width: "100%" }}
        >
          {!unlocked ? lockedText : selected ? "Équipé" : "Équiper"}
        </button>
        <button
          type="button"
          className="equipment-select"
          disabled={!upgradeQuote.canPurchase}
          onClick={onUpgrade}
          style={{ position: "static", width: "100%" }}
        >
          {upgradeAction}
        </button>
      </div>
    </article>
  );
}

function HunterPresetCard({
  preset,
  selected,
  onSelect,
}: {
  preset: HunterPresetDefinition;
  selected: boolean;
  onSelect: (presetId: HunterLorePresetId) => void;
}) {
  const fallbackImage = preset.biomaskId
    ? hunterMaskThumbnailPath(preset.biomaskId)
    : hunterBodyFullPath(preset.bodyMorphId);
  const plateImage = hunterFilmPlatePath(preset);
  const continuity =
    preset.isArchetype
      ? "ARCHÉTYPE FILM"
      : preset.work.includes("scènes supprimées")
      ? "SCÈNE SUPPRIMÉE"
      : preset.continuity === "canon"
        ? "CANON FILM"
        : preset.continuity === "crossover"
          ? "CROSSOVER"
          : "UNIVERS ÉTENDU";

  return (
    <button
      type="button"
      className={`hunter-preset-card${selected ? " selected" : ""}${plateImage ? " has-film-plate" : ""}`}
      aria-pressed={selected}
      onClick={() => onSelect(preset.id)}
      title={preset.fidelityNote}
    >
      <span className="hunter-preset-art">
        <img
          src={plateImage ?? fallbackImage}
          alt={
            plateImage
              ? `${preset.name}, silhouette complète fidèle à ${preset.work}`
              : `Portrait d’archive de ${preset.name}`
          }
          loading="lazy"
          onError={(event) => {
            if (event.currentTarget.src.endsWith(fallbackImage)) return;
            event.currentTarget.src = fallbackImage;
          }}
        />
      </span>
      <span className="hunter-preset-copy">
        <small>
          {PRESET_MEDIA_LABEL[preset.media]} · {preset.year}
        </small>
        <strong>{preset.name}</strong>
        <em>{preset.work}</em>
      </span>
      <span className="hunter-preset-continuity">
        {preset.textInterpretation ? "INTERPRÉTATION TEXTE" : continuity}
      </span>
    </button>
  );
}

function CustomizationSection({
  title,
  detail,
  children,
}: {
  title: string;
  detail: string;
  children: React.ReactNode;
}) {
  return (
    <section className="customization-section">
      <header>
        <h2>{title}</h2>
        <p>{detail}</p>
      </header>
      <div className="appearance-options">{children}</div>
    </section>
  );
}

function AppearanceOption({
  label,
  detail,
  image,
  art,
  visualId,
  glyph,
  swatch,
  selected,
  locked = false,
  onSelect,
}: {
  label: string;
  detail?: string;
  image?: string;
  art?: React.ReactNode;
  visualId?: V6VisualId;
  glyph?: string;
  swatch?: string;
  selected: boolean;
  locked?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`appearance-option${selected ? " selected" : ""}`}
      aria-pressed={selected}
      disabled={locked}
      onClick={onSelect}
    >
      <span className="appearance-option-art" aria-hidden="true">
        {art ?? (visualId ? (
          <V6AtlasSprite id={visualId} decorative />
        ) : image ? (
          <img src={image} alt="" loading="lazy" decoding="async" />
        ) : null)}
        {swatch ? (
          <i
            className="appearance-swatch"
            style={{ backgroundColor: swatch }}
          />
        ) : null}
        {!art && !visualId && !image && !swatch ? <b>{glyph ?? "Y"}</b> : null}
      </span>
      <span className="appearance-option-copy">
        <strong>{label}</strong>
        {detail ? <small>{detail}</small> : null}
      </span>
      <span className="appearance-option-state" aria-hidden="true">
        {locked ? "VERROUILLÉ" : selected ? "ACTIF" : "+"}
      </span>
    </button>
  );
}

function RigStateControls({
  inspectionMode = false,
  maskWorn,
  facing,
  onFacing,
  maskAvailable,
  gauntletOpen,
  bladesExtended,
  aiming,
  onMask,
  onGauntlet,
  onBlades,
  onAim,
}: {
  inspectionMode?: boolean;
  maskWorn: boolean;
  facing: 1 | -1;
  onFacing: () => void;
  maskAvailable: boolean;
  gauntletOpen: boolean;
  bladesExtended: boolean;
  aiming: boolean;
  onMask: () => void;
  onGauntlet: () => void;
  onBlades: () => void;
  onAim: () => void;
}) {
  const wearingMask = maskAvailable && maskWorn;
  const actions = [
    {
      id: "facing",
      label: facing === 1 ? "Profil gauche" : "Profil droit",
      active: facing === -1,
      disabled: false,
      onClick: onFacing,
    },
    {
      id: "mask",
      label: wearingMask ? "Retirer masque" : "Porter masque",
      active: wearingMask,
      disabled: !maskAvailable,
      onClick: onMask,
    },
    {
      id: "gauntlet",
      label: gauntletOpen ? "Fermer gant" : "Ouvrir gant",
      active: !inspectionMode && gauntletOpen,
      disabled: inspectionMode,
      onClick: onGauntlet,
    },
    {
      id: "blades",
      label: bladesExtended ? "Rentrer griffes" : "Sortir griffes",
      active: !inspectionMode && bladesExtended,
      disabled: inspectionMode,
      onClick: onBlades,
    },
    {
      id: "aim",
      label: aiming ? "Relâcher visée" : "Cadrer plasma",
      active: !inspectionMode && aiming,
      disabled: inspectionMode,
      onClick: onAim,
    },
  ];

  return (
    <div className="rig-state-controls" aria-label="Essai des éléments mobiles">
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          className={action.active ? "active" : ""}
          aria-pressed={action.active}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}

function DebriefStat({ label, value }: { label: string; value: string }) {
  return (
    <span className="debrief-stat">
      <small>{label}</small>
      <strong>{value}</strong>
    </span>
  );
}

function SettingToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="setting-row">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

function SettingSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const percentage = Math.round(value * 100);
  return (
    <label className="setting-row">
      <span>{label}</span>
      <span
        style={{
          display: "flex",
          minWidth: 180,
          alignItems: "center",
          gap: 10,
        }}
      >
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={value}
          aria-valuetext={`${percentage} %`}
          onChange={(event) => onChange(Number(event.target.value))}
          style={{ width: "100%", accentColor: "var(--blood)" }}
        />
        <output style={{ minWidth: 42, textAlign: "right" }}>
          {percentage} %
        </output>
      </span>
    </label>
  );
}
