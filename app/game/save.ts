import { inspectMimicryProfileV276, normalizeMimicryProfileV276 } from "./systems/mimicryProfileV276";
import { createPlanetaryClockV1, readPlanetaryClockV1 } from './systems/planetaryClockV1';
import { normalizePlanetaryExpeditionJournalV2 } from './systems/planetaryJournalV2';
import { keepsPlanetaryProgressV1 } from './systems/planetaryPersistenceV1';
import { readPlanetaryCampCargoV1, validatePlanetaryCampCargoSaveV1,
  keepsPlanetaryCampCargoV1 } from './systems/planetaryCampCargoV1';
import { mimicryCapturedGoalsV276 } from "./systems/mimicryCapturedGoalsV276";
import { availableMimicryClipsV275 } from "./systems/mimicryTrapsV275";
import { isPitCareerProgress, pitCareerWriteBasis } from "./systems/pitCampaignCareerSave";
import { normalizeBadlandsNativeProgressV1 } from './systems/badlandsNativeProgressV1';
import { normalizeAmengiCampaignProgressV1 } from './systems/amengiCampaignV1';
import { normalizeYautjaEffectsPreferences } from "./biomaskStealthEffectsV267";
import { normalizeBiomaskFitProfilesV1 } from "./biomaskFitProfilesV1";
import { normalizeClanLeaderTentacleMountV265 } from "./hunterClanLeaderTentacleV265";
import { createHunterAppearanceIdentityV3, normalizeHunterAppearanceIdentityV3,
  type HunterAppearanceIdentityV3 } from "./systems/hunterAppearanceIdentityV3";
import { isLastLooksLedger, lastLooksSuccessor } from "./systems/lastLooks";
import { EQUIPPABLE_BIOMASK_EDITIONS } from "./biomaskEditions.ts";
import { EARTH_EMERGENCY_HONOR } from "./systems/earthExtractionWindows";
import { inspectPlayerProstheticsV1, isPlayerProstheticsSuccessorV1, playerProstheticsNewInterventionCostV1 } from "./systems/playerProstheticsV1";
import { phgBodyReferenceV177 } from "./phgCustomizationReferencesV177";
import { huntCargoWasExtractedV1, normalizeConfirmedHuntRetreatV1 } from "./systems/huntRetreatV1";
import { normalizePreyContinuityV1 } from "./systems/huntPreyContinuityV1";
import {
  HONOR_RANK_THRESHOLDS_V166,
  LEGACY_REPLAY_HONOR_RULES_V35,
  missionHonorRewardV166,
  resolveAcquiredRankV166,
} from "./systems/honorProgressionV166";
import { applyCampaignCoopGuestReward, projectCampaignCoopGuestReward, type CampaignCoopGuestReward, type CommittedCampaignCoopHunt } from "./systems/campaignCoopRewards";
import { hasEarthGiftHonorReceipt, honorForCampaignRankV169, honorSourcesStatusV169, settleHonorSourcesV169 } from "./systems/honorSourcesV169";
import { inspectMobilityLedger } from "./systems/mobility/ledger";
import { isFutureResidenceV149, normalizeResidenceV149 } from "./systems/residenceV149";
import { isFutureResidenceLifeV150, normalizeResidenceLifeV150 } from "./systems/residenceLifeV150";
import { isFutureResidenceScenesV154, normalizeResidenceScenesV154 } from "./systems/residenceScenesV154";
import { isFutureOriginV151, normalizeOriginV151 } from "./systems/originsV151";
import { continuationMatchesSaveO6, firstLessonMatchesSaveO6, keepsContinuationO6, keepsFirstLessonO6 } from "./systems/originContinuationO6";
import { keepsSoloReturnO6, soloReturnMatchesSaveO6 } from "./systems/originSoloReturnO6";
import { firstShockMatchesSaveO6, keepsFirstShockO6 } from "./systems/originFirstShockO6";
import { cohortRaceMatchesSaveO6, keepsCohortRaceO6 } from "./systems/originCohortRaceO6";
import { keepsTownBellO6, townBellMatchesSaveO6 } from "./systems/originTownBellO6";
import { townBellLocationsMatchO6 } from "./systems/originTownBellPlacesO6";
import { keepsRivalRaceO6, rivalRaceMatchesSaveO6 } from "./systems/originRivalRaceO6";
import { keepsLittleTrailO6, littleTrailMatchesSaveO6 } from "./systems/originLittleTrailO6";
import { keepsTwilightReturnO6, twilightReturnMatchesSaveO6 } from "./systems/originTwilightReturnO6";
import { horizonsMatchSaveO6, keepsHorizonsO6 } from "./systems/originHorizonsO6";
import { isFuturePathObjectsV158, normalizePathObjectsV158 } from "./systems/pathObjectsV158";
import { isFutureHeritageV152, keepsHeritageLineageV152, normalizeHeritageV152 } from "./systems/heritageV152";
import { hardcoreStatusV155, isFutureHardcoreV155, normalizeHardcoreV155, recordHardcoreDeathV155 } from "./systems/hardcoreV155";
import { isFutureBlackGodV162, normalizeBlackGodV162 } from "./systems/blackGodV162";
import { exileFinaleWriteAllowedV1, isFutureExileFinaleV1, normalizeExileFinaleV1 } from "./systems/exileFinaleStateV1";
import { inspectLifePathsV1, lifePathsSuccessorV1, retiredLifeWriteAllowedV1 } from "./systems/lifePathsV1";
import { inspectApprenticeMentorshipV2, apprenticeMentorshipSuccessorV2 } from "./systems/apprenticeMentorshipV2";
import { apprenticeTrialCampaignConsistencyV5 } from "./systems/apprenticeTrialV5";
import { inspectBadBloodPredationV2, badBloodPredationSuccessorV2, predationJusticeConsistentV2 } from "./systems/badBloodPredationV2";
import { inspectBadBloodNativeV3, badBloodNativeSuccessorV3, nativePredationJusticeConsistentV3 } from "./systems/badBloodNativeV3";
import { inspectEnforcerPursuitV5, enforcerPursuitSuccessorV5, enforcerPursuitJusticeConsistentV5 } from "./systems/enforcerPursuitV5";
import { lifeActivitiesCompatibleV2, lifeActivityWriteAllowedV2 } from "./systems/lifeActivitiesV2";
import { inspectMountsV153 } from "./systems/mobility/mountsV153";
import { inspectMountRidesV156 } from "./systems/mobility/mountRidingV156";
import { inspectTrophyTutorialV6 } from "./systems/trophyTutorialV6";
import {normalizeHomeworldArrivalRecoveryV111} from './systems/homeworldArrivalRecoveryLedgerV111';
import {normalizeHomeworldArchiveContinuationV111,archiveContinuationActiveV111} from './systems/homeworldArchiveContinuationLedgerV111';
import {emptyHarvestInventoryV112,normalizeHarvestInventoryV112,deliverHarvestV112} from "./systems/harvestInventoryV112";
import {normalizeWeaponCraftV1} from "./systems/weaponCraftV1";
import { normalizeHuntAccessibilityV112, DEFAULT_HUNT_ACCESSIBILITY_V112 } from "./systems/huntAccessibilityV112";
import { normalizeFieldToolIdsV111 } from "./systems/fieldToolsV111";
import { preservesFieldToolServiceV1 } from "./systems/fieldToolServiceSaveGuardV1";
import { DEFAULT_CHROMATICS_V113, hasCustomChromaticsV113, migrateLegacyPhgAppearanceV115 } from "./hunterChromaticsV113";
import { HUNTER_SKIN_TONES } from "./hunterSkinTones";
import {normalizeHomeworldArchiveV106} from './systems/homeworldArchiveLedgerV106';
import {normalizeHomeworldArchiveComparisonV107} from './systems/homeworldArchiveComparisonLedgerV107';
import {normalizeHomeworldCargoV108} from './systems/homeworldCargoLedgerV108';
import {normalizeHomeworldArchivePlaqueV109} from './systems/homeworldArchivePlaqueLedgerV109';
import { normalizeYouthCampaign, youthCampaignMatchesSave } from "./systems/youthCampaign";
import { normalizeNurseryCampaign } from "./systems/nurseryCampaign";
import { CHILDHOOD_LEDGER_VERSION_V175, hasChildhoodFoundationV175, isChildhoodSuccessorV175 } from "./systems/homeworldChildhoodV175";
import { youthCityDeliveryMatchesWriteV176 } from "./systems/youthCityErrandV172";
import { saarGuideLocationMatchesWriteM003 } from "./systems/youthCityGuideM003";
import { youthCityPlaceMatchesWriteM003 } from "./systems/youthCityPlacesM003";
import { homeworldAdjutantMatchesSaveM029, isHomeworldAdjutantSuccessorM029 } from "./systems/homeworldAdjutantM029";
import { isFutureRegionalLoopM014, isRegionalLoopSuccessorM014, regionalLoopMatchesSaveM014 } from "./systems/homeworldRegionalLoopM014";
import { archiveTransferPending } from "./systems/archiveTransferGuard";
import { defaultJusticeProgress, normalizeJusticeProgress } from "./systems/justice";
import {
  applyTribunalActionV147, effectiveRankV147, keepsTribunalDossierV147, normalizeHonorTribunalV147, recordInfractionV147,
  tribunalVersionStatusV147, type RecordInfractionInputV147, type TribunalActionResultV147, type TribunalActionV147,
} from "./systems/honorTribunalV147";
import { DEFENSELESS_INFRACTION_EVENT_PREFIX_V147, isDefenselessViolationV147 } from "./systems/huntCodeV1";
import { isTribunalSaveSuccessorV147, tribunalEvidenceMatchesCampaignV147 } from "./systems/tribunalReparationSaveV147";
import { defaultHomeworldProgress, normalizeHomeworldProgress } from "./systems/homeworld";
import { triadCityHasNewTempleOrderM016, triadCityMatchesSaveM016, triadCityMatchesWriteM016 } from "./systems/homeworldTriadM016";
import {normalizeCntlipLedgerV77} from './systems/cntlipLedgerV77';
import {homeworldCntlipEligibleV77} from './systems/homeworldCntlipPhysicalV77';
import {inspectHomeworldCheckpointV77} from './systems/homeworldCheckpointV77';
import {normalizeBibleSceneLedgerV86} from './systems/bibleSceneCulturalV86';
import {normalizeHomeworldCartographyV104} from './systems/homeworldCartographyLedgerV104';
import {normalizeHomeworldCartographyV105} from './systems/homeworldCartographyLedgerV105';
import { normalizeSoloV66Campaign, soloV66MatchesSave } from "./systems/campaignSoloV66";
import { normalizeSoloV67Campaign, soloV67MatchesSave } from "./systems/campaignSoloV67";
import { normalizeSoloV68Campaign, soloV68MatchesSave } from "./systems/campaignSoloV68";
import { normalizeSoloV69Campaign, soloV69MatchesSave } from "./systems/campaignSoloV69";
import { normalizeSoloV70Campaign, soloV70MatchesSave } from "./systems/campaignSoloV70";
import { bloodedTempleSessionAvailableV174, inspectBloodedTempleV174, templeHasFoundationV174, templeJournalSuccessorV174 } from "./systems/bloodedTempleV174";
import { eliteRecognitionMatchesSave, inspectEliteRecognition, isEliteRecognitionSuccessor } from "./systems/eliteRecognitionV174";
import { normalizeSoloV90Campaign, soloV90MatchesSave } from "./systems/campaignSoloV90";
import { normalizeHomeworldRegionV68, normalizeParkedSpeeder, canEnterHomeworldRegionV68 } from "./systems/homeworldRegionsV68";
import { normalizeHomeworldPassageV67, canEnterHomeworldPassageV67 } from "./systems/homeworldPassageV67";
import { isHomeworldSideStoryV66State } from "./systems/homeworldSideStoryV66";
import { isNpcMissionsV66 } from "./systems/homeworldNpcMissionsV66";
import { isHomeworldContractsV68 } from "./systems/homeworldContractsV68";
import { normalizeGameReserveV66, gameReserveV66Supported } from "./systems/gameReserveV66";
import { normalizeReserveSurvey, reserveSurveySuccessor } from "./systems/reserveSurvey";
import { normalizeReserveHuntV1, reserveHuntSuccessor } from "./systems/reserveHuntV1";
import { reserveHuntIntakeFutureVersionV1, reserveHuntIntakeHasProofV1, reserveHuntIntakeSaveValidV1 } from "./systems/reserveHuntIntakeV1";
import { normalizeReserveCaptureIntakeV2, reserveCaptureIntakeFutureVersionV2, reserveCaptureIntakeHasProofV2, reserveCaptureIntakeSaveValidV2, reserveCaptureIntakeSuccessorV2 } from "./systems/reserveCaptureIntakeV2";
import { normalizeReserveCaptureExpeditionV2, reserveCaptureExpeditionSaveValidV2, reserveCaptureExpeditionSuccessorV2 } from "./systems/reserveCaptureExpeditionV2";
import { normalizeShipPreparationV88 } from "./systems/shipPreparationV88";
import { normalizeShipAcquisitionV89 } from "./systems/shipAcquisitionV89";
import { inspectSpaceRoutesV159, spacePersonalShipV159 } from "./systems/spaceRoutesV159";
import { chronologyArrivalClockSuccessorV8 } from "./systems/chronologyArrivalClockV8";
import {activeSpaceRescuePresenceR1EF, currentSpaceRescueMissionR1EF} from "./systems/spaceRescuePresenceR1EF";
import {spaceRescueContactBlockedV1} from "./systems/spaceTravelBoardingV1";
import { spaceRescueClanVisitSuccessorR1E } from "./systems/spaceRescueContinuityR1E";
import { spaceRescueTransportSuccessorR1EG } from "./systems/spaceRescueTransportContinuityR1EG";
import { spaceRescueCampaignMatchesR1EE, spaceRescuePlayerSuccessorR1EE } from "./systems/spaceRescuePresenceR1EE";
import { inspectShipBoardingJournalV2 } from "./systems/shipBoardingJournalV2";
import { inspectShipBoardingResumeV4 } from "./systems/shipBoardingResumeV4";
import {spaceRescueRecoveryCampaignMatchesR1EH, spaceRescueRecoverySuccessorR1EH} from './systems/spaceRescueRecoveryPresenceR1EH';
import {spaceRescueCrewProofR1E} from './systems/spaceRescueCrewProofR1E';
import { isHuntSupportFacilitiesV2, restoreHuntSupportFacilitiesV2 } from "./systems/huntSupportFacilitiesV2";
import { isFieldSupplyV3, restoreFieldSupplyV3 } from "./systems/fieldSupplyV3";
import { isBiomaskCampaignV2, restoreBiomaskCampaignV2, isBiomaskCampaignSuccessorV2,
  biomaskNewWorkshopCostV2 } from "./systems/biomaskCampaignV2";
import { reserveCaptureBiomaskSaveIssueV3 } from './systems/biomaskReserveCaptureV3';
import { boardingBiomaskSaveIssueV3, boardingBiomaskSuccessorV3 } from './systems/biomaskBoardingV3';
import { SAVE_MAX_SERIALIZED_BYTES } from './systems/campaignSaveLimitsV1';
import { inspectFirstInterstellarV173, firstInterstellarInFlightV173 } from "./systems/firstInterstellarV173";
import { earthPackInfraction, PACK_SITES } from "./systems/earthPackOuting";
import { earthOkavangoAccessV171, earthOkavangoHistoryMatchesV171, earthOkavangoSuccessorV171,
  inspectEarthOkavangoV171 } from "./systems/earthOkavangoV171";
import { earthHuntInfractionV171 } from "./systems/earthHuntInfractionV171";
import { shipReceiptV161 } from "./systems/shipReceiptV161";
import { inspectClanShipDocking } from "./systems/clanShipDocking";
import { evaluateClanShipAccess, evaluateClanShipOperationsCampaign, inspectClanShipOperations } from "./systems/clanShipOperations";
import { ancientHearingNeedsNarrativeElder, ancientHearingRecognized, ancientHearingSaveSuccessor } from "./systems/ancientHearingR2M056";
import { seniorRiteMatchesRecord } from "./systems/elderNarrativeRank";
import { clanHullProjectMatchesOwnedHull, inspectClanHullProject, isClanHullProjectSuccessor } from "./systems/clanHullProjectV171";
import { inspectQuatzaRij, isQuatzaRijSuccessor, quatzaCampaignMatchesSave } from "./systems/quatzaRij";
import { inspectWolfCastleVisit } from "./systems/wolfCastle";
import { inspectBuriedCradleCampaign } from "./systems/buriedCradleCampaign";
import { inspectElderPassageJudgment } from "./systems/elderPassageJudgmentV168";
import { inspectElderMentoring, isElderMentoringSuccessor } from "./systems/elderMentoringV168";
import { elderReliefRecorded, inspectElderAssembly, isElderAssemblySuccessor } from "./systems/elderAssemblyV168";
import { canWorkWithClanArmorerV172, hasElderWorkshopFoundationV172, inspectElderWorkshopV172, isElderWorkshopSuccessorV172 } from "./systems/elderWorkshopV172";
import { inspectEliteMastery, isEliteMasterySuccessor } from "./systems/eliteMasteryV170";
import { inspectCompanionResidence, evaluateCompanionResidenceCampaign, expeditionCrewMatchesCabins } from "./systems/companionResidence";
import { inspectClanShipIncidents, evaluateClanShipIncidentsCampaign, evaluateClanShipTrophyHearingCampaign } from "./systems/clanShipIncidents";
import { inspectClanShipTrophyHearing } from "./systems/clanShipTrophyHearing";
import { inspectClanShipReturnEscort, evaluateClanShipReturnEscortCampaign } from "./systems/clanShipReturnEscort";
import { inspectPlanetArrival } from "./systems/planetArrival";
import { inspectPlanetArrivalRun } from "./systems/planetArrivalRun";
import { expeditionTrioReady, expeditionInsertionContinuityV4, inspectExpeditionRoster } from "./systems/planetInsertion";
import { companionDeathWriteAllowedV4 } from "./systems/companionDeathCampaignV4";
import { hasShipInsertionDebit, inspectShipInsertionEnergy } from "./systems/shipInsertionEnergy";
import { isFutureShipAppearance, normalizeShipAppearance } from "./systems/shipAppearance";
import { isFuturePlayerAnchorage, normalizePlayerAnchorage } from "./systems/playerAnchorage";
import { normalizeClanLeaderV212 } from "./systems/clanLeaderV212";
import { normalizeEndgameV213 } from "./systems/endgameV213";
import { endgameArenaInfractionV213, endgameCaptureIntakeSuccessorV1, keepsEndgameConductV213 } from "./systems/endgameCampaignV213";
import { normalizeWildsV229 } from "./systems/homeworldWildsV229";
import { normalizeHuntsCampaignV242 } from "./systems/homeworldHuntsV242";
import { normalizeHuntContentCampaignV243 } from "./systems/homeworldHuntDiscoveryV243";
import { normalizeQuestCampaignV244 } from "./systems/homeworldQuestsV244";
import { normalizeQuestCampaignV245 } from "./systems/homeworldQuestsV245";
import { emptyGauntletCampaignV134, normalizeGauntletCampaignV134 } from "./systems/gauntletCampaignV134";
import { inspectMinorArcsV160, recordMinorArcsHuntResultV160 } from "./systems/minorArcsV160";
import { inspectQueenHuntV163, normalizeQueenHuntV163, QUEEN_HUNT_VERSION_V163 } from "./systems/queenHuntV163";
import { mainMenuShipContextV81 } from "./systems/mainMenuModesV81";
import { inspectWarpEpochsV165, isWarpBranchEncounterSuccessorV165, isWarpContractSuccessorV165, warpConditionsV165, warpAccessContextFromSaveV165, isWarpFieldSurveySuccessorV165, isWarpFjordSuccessorW01, isWarpHarborSuccessorW03, isWarpPlainsSuccessorW04, isWarpSurveySuccessorR2 } from "./systems/warpEpochsV165";
import { legacyFinaleMatchesSaveR2, legacyFinaleSuccessorR2, normalizeLegacyFinaleR2 } from "./systems/legacyFinaleR2";
import { isWarpCommonSuccessorR2, warpCommonViewR2 } from "./systems/warpCommonRouteR2";
import { warpPrototypeLeadWriteAllowedV9 } from "./systems/warpPrototypeLeadCampaignV9";
import { warpPrototypeSearchCampaignMatchesV10, warpPrototypeSearchWriteAllowedV10 } from "./systems/warpPrototypeSearchCampaignV10";
import { inspectTantalusLedgerV164, normalizeTantalusLedgerV164 } from "./systems/tantalusV164";
import {
  ARMORS,
  CODEX_ENTRIES,
  DIFFICULTIES,
  DIFFICULTY_BY_ID,
  GEAR,
  MISSIONS,
  MISSION_BY_ID,
  WEAPONS,
  PRODUCED_WEAPON_FAMILY_IDS,
} from "./data";
import {
  HUNTER_PRESETS,
  appearanceForPreset,
  type HunterLorePresetId,
} from "./hunterLore";
import { ENEMY_V7_DEFINITIONS } from "./enemyRosterV7";
import { BADLANDS_FAUNA_V1 } from "./badlandsFaunaV1";
import { normalizeHunterArmorPlateStyles } from "./hunterArmorAppearance";
import { normalizeHunterExtrasV180 } from "./hunterCustomizationV180";
import { normalizeAssembliesV188 } from "./hunterAssembliesV188";
import { normalizeHunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import { normalizeOfficialSelectionsV181 } from "./hunterOfficialVariantsV181";
import { normalizeHunterKneeGuardsV259 } from "./hunterKneeGuardsV259";
import { normalizeProducedArsenalSelections } from "./producedArsenal";
import { normalizeClanLeaderTentacleMountV264 } from "./hunterClanLeaderTentacleV266";
import { normalizeUserHunterVariant, userHunterAppearanceForStandingV1 } from "./userHunterVariants";
import { normalizeHunterWeaponSkinsV5 } from "./hunterWeaponSkinsV5";
import { reconcileHunterBodyIdentityV253 } from "./hunterBodyIdentityV253";
import { HUNTER_PIECE_IDS_V146, hasCustomPiecesV146, normalizeLightsV146,
  normalizePieceColorsV146, type HunterPieceIdV146 } from "./hunterPiecesV146";
import { SKIN_PATTERN_IDS_V146, applyHeavyWearV146, earnedCosmeticsV146,
  emptyCustomizationV146, normalizeCustomizationV146, normalizeMarksDisplayV146 } from "./systems/hunterCustomizationV146";
import { isFutureTrophyUsagesV147, normalizeTrophyUsagesV147 } from "./systems/trophyUsagesV147";
import { canStartWarNarrativeR2M035, hasWarNarrativeCampaignR2M035, inspectWarNarrativeR2M035,
  isWarNarrativeSuccessorR2M035 } from "./systems/warNarrativeR2M035";
import { conquestMatchesCampaignR2M037, inspectConquestR2M037, isConquestSuccessorR2M037 } from "./systems/warConquestR2M037";
import { applyHoundHuntReportV147, huntSessionIdV147, isFutureHuntingHoundsV147,
  normalizeHoundHuntReportV147, normalizeHuntingHoundsV147, invalidHoundHarnessReceiptV18 } from "./systems/huntingHoundsV147";
import {
  ECOLOGY_V8_BOSS_ENEMY_IDS,
  ECOLOGY_V8_ENEMIES,
} from "./ecologyV8";
import {
  DEFAULT_CONTROL_BINDINGS,
  normalizeControlBindings,
} from "./systems/controlBindings";
import {
  defaultExplorationProgress,
  explorationForMission,
  mergeExplorationProgress,
  normalizeExplorationProgress,
} from "./systems/explorationProgress";
import type {
  ArmorId,
  CodexEntryId,
  DifficultyId,
  GearId,
  HunterAppearance,
  Loadout,
  MissionId,
  MissionProgress,
  MissionProgressStatus,
  MissionResult,
  RankId,
  SaveGame,
  TrophyClaim,
  TrophyCondition,
  TrophyPartId,
  TrophyQuality,
  TrophyRecord,
  UpgradeLevel,
  WeaponId,
} from "./types";

// ---------------------------------------------------------------------------
// Storage schema and defaults
// ---------------------------------------------------------------------------

export const SAVE_VERSION = 14;
export const SAVE_STORAGE_KEY = "yautja-long-hunt.save";
export { SAVE_MAX_SERIALIZED_BYTES } from './systems/campaignSaveLimitsV1';
const SAVE_EXPORT_FORMAT = "yautja-long-hunt.save-export";
const FINAL_STORY_MISSION_ID: MissionId = "ruins-ancient-guardian";

/**
 * V166 : seuils de la bible (« Seuils d'honneur — décision ») pour les rangs
 * que la piste de carrière connaît ; voir systems/honorProgressionV166.ts.
 * Avant V166 : blooded 250, elite 650, elder 1 800.
 */
export const RANK_THRESHOLDS: Readonly<Record<RankId, number>> = HONOR_RANK_THRESHOLDS_V166;

const DEFAULT_LOADOUT: Loadout = {
  armorId: "hunter",
  weaponIds: ["combistick", "plasma-caster"],
  gearIds: ["motion-sensor", "audio-decoy"],
};

export const DEFAULT_HUNTER_APPEARANCE: Readonly<HunterAppearance> = {
  presetId: "jungle-hunter",
  bodyMorphId: "classic",
  headStyleId: "reference",
  skinId: "ochre-mottle",
  biomaskId: "jungle",
  dreadStyleId: "classic",
  dreadTintId: "obsidian",
  armorStyleId: "classic",
  armorTintId: "bronze",
  trophyAdornmentId: "skull-spine",
  laserColorId: "crimson",
  chromaticsV113: { ...DEFAULT_CHROMATICS_V113 },
};

const WEAPON_IDS = WEAPONS.map((weapon) => weapon.id);
const STARTER_WEAPON_IDS = WEAPONS.filter((weapon) =>
  weapon.unlock.minimumHonor === 0 && weapon.unlock.requiredMissionId === null,
).map((weapon) => weapon.id);
const GEAR_IDS = GEAR.map((gear) => gear.id);
const ARMOR_IDS = ARMORS.map((armor) => armor.id);
const DIFFICULTY_IDS = DIFFICULTIES.map((difficulty) => difficulty.id);
const MISSION_IDS = MISSIONS.map((mission) => mission.id);
const HUNTER_SKIN_IDS = HUNTER_SKIN_TONES.map(({ id }) => id);
const LASER_COLOR_IDS = [
  "crimson",
  "electric",
  "amber",
  "violet",
  "cyan",
] as const;
const HUNTER_PRESET_IDS = [
  "custom",
  ...HUNTER_PRESETS.map(({ id }) => id),
] as const;
const HUNTER_BODY_MORPH_IDS = [
  "classic",
  "elder",
  "super",
  "feral",
  "huntress",
  "young",
] as const;
const HUNTER_ARMOR_STYLE_IDS = [
  "classic",
  "city",
  "avp",
  "super",
  "feral",
] as const;
const BIOMASK_IDS = [
  ...EQUIPPABLE_BIOMASK_EDITIONS.map(edition => edition.key),
  "jungle",
  "city",
  "elder",
  "scar",
  "celtic",
  "chopper",
  "wolf",
  "feral",
  "boar",
  "snake",
  "falconer",
  "berserker",
  "fugitive",
  "dek",
  "enforcer",
  "clan-voile-argent",
  "clan-cuivre-remparts",
  "clan-entrelacs-forge",
  "clan-os-grave",
  "clan-cendre-balafree",
  "clan-arete-acier",
  "clan-veilleur-cendres",
  "clan-carapace-sombre",
  "clan-filigrane-cuivre",
  "clan-patine-dunes",
  "clan-gardien-ivoire",
  "concept-v133-requiem",
  "concept-v133-nova",
  "concept-v133-instinct",
  "concept-v133-glypic",
  "concept-v133-tyrant",
  "concept-v133-warlord",
  "concept-v133-paroxysm",
] as const;
const DREAD_STYLE_IDS = [
  "classic",
  "ringed",
  "braided",
  "veteran",
  "elder",
  "temple",
  "feral",
  "huntress",
  "thick",
  "thin",
  "swept",
  "crest",
] as const;
const DREAD_TINT_IDS = ["obsidian", "umber", "ashen", "copper", "bone", "moss", "blue-black"] as const;
const ARMOR_TINT_IDS = ["gunmetal", "bronze", "obsidian", "crimson", "rust", "bone", "jade"] as const;
const TROPHY_ADORNMENT_IDS = ["none", "skull-spine"] as const;
const TROPHY_PART_IDS = [
  "skull",
  "skull-and-spine",
  "mask",
  "insignia",
] as const;
const TROPHY_CONDITIONS = ["damaged", "intact", "pristine"] as const;
const TROPHY_WORKSHOP_ACTION_IDS = [
  "clean",
  "prepare",
  "display",
  "rite",
] as const;
const DISCOVERABLE_ENEMY_IDS = [
  ...new Set([
    ...ENEMY_V7_DEFINITIONS.map(({ id }) => id),
    ...ECOLOGY_V8_ENEMIES.map(({ id }) => id),
    ...BADLANDS_FAUNA_V1.map(({ id }) => id),
  ]),
] as readonly string[];
const DISCOVERABLE_ENEMY_ID_SET = new Set(DISCOVERABLE_ENEMY_IDS);
// There cannot be more persisted discoveries than authored roster entries.
// The wider input cap also bounds work on hostile/corrupt payloads while
// tolerating duplicates from long mission sessions.
const MAX_DISCOVERED_ENEMY_IDS = DISCOVERABLE_ENEMY_IDS.length;
const MAX_DISCOVERED_ENEMY_INPUT_ITEMS = Math.max(
  512,
  MAX_DISCOVERED_ENEMY_IDS * 4,
);
// The V18 field guide exposes 228 enemy identities in addition to the eight
// Apex claims. Keep enough physical slots to complete that collection while
// still bounding malformed or endlessly replayed saves.
const MAX_TROPHY_RECORDS = 500;

const TROPHY_QUALITY_ORDER: Readonly<Record<TrophyQuality, number>> = {
  worthy: 1,
  blooded: 2,
  elite: 3,
  flawless: 4,
};

const DIFFICULTY_ORDER: Readonly<Record<DifficultyId, number>> = {
  "young-blood": 0,
  hunter: 1,
  elite: 2,
  elder: 3,
};

function initialWeaponUpgrades(): Record<WeaponId, UpgradeLevel> {
  return Object.fromEntries(WEAPON_IDS.map((id) => [id, 0])) as Record<WeaponId, UpgradeLevel>;
}

function initialGearUpgrades(): Record<GearId, UpgradeLevel> {
  return {
    netgun: 0,
    "motion-sensor": 0,
    "audio-decoy": 0,
    snare: 0,
    "wolf-trace-syringe": 0,
    "wolf-cleaner": 0,
  };
}

function initialArmorUpgrades(): Record<ArmorId, UpgradeLevel> {
  return {
    scout: 0,
    hunter: 0,
    berserker: 0,
  };
}

function emptyMissionProgress(
  status: MissionProgressStatus,
): MissionProgress {
  return {
    status,
    attempts: 0,
    completions: 0,
    bestScore: 0,
    bestTimeSeconds: null,
    bestDifficultyId: null,
    completedObjectiveIds: [],
    lastPlayedAt: null,
  };
}

function initialMissionProgress(): Record<MissionId, MissionProgress> {
  return Object.fromEntries(
    MISSIONS.map((mission) => [
      mission.id,
      emptyMissionProgress(
        mission.prerequisiteMissionId === null ? "available" : "locked",
      ),
    ]),
  ) as Record<MissionId, MissionProgress>;
}

/**
 * Create a fresh save. The optional timestamp and identity support reproducible
 * fixtures; production creates a new actor even for two equal timestamps.
 */
export function defaultSave(now = new Date().toISOString(),
  appearanceIdentityV3: HunterAppearanceIdentityV3 = createHunterAppearanceIdentityV3()): SaveGame {
  return {
    version: SAVE_VERSION,
    prologue: null,
    youthTraining: null,
    soloV66: null,
    soloV67: null,
    soloV68: null,
    soloV69: null,
    soloV70: null,
    homeworldRegionV68: null,
    parkedSpeeder: null,
    homeworldPassageV67: null,
    gameReserveV66: null,
    gauntletV134: emptyGauntletCampaignV134(now),
    createdAt: now,
    planetaryClockV1: createPlanetaryClockV1(now),
    updatedAt: now,
    profile: {
      hunterName: "Chasseur sans nom",
      rankId: "young-blood",
      acquiredRankIdV166: "young-blood",
      honor: 0,
      clanMarks: 0,
      playTimeSeconds: 0,
    },
    inventory: {
      fieldToolIds: [],
      harvestV112: emptyHarvestInventoryV112(),
      unlockedWeaponIds: [...STARTER_WEAPON_IDS],
      unlockedGearIds: ["motion-sensor", "audio-decoy"],
      unlockedArmorIds: ["hunter"],
      weaponUpgrades: initialWeaponUpgrades(),
      gearUpgrades: initialGearUpgrades(),
      armorUpgrades: initialArmorUpgrades(),
    },
    loadout: {
      armorId: DEFAULT_LOADOUT.armorId,
      weaponIds: [...DEFAULT_LOADOUT.weaponIds],
      gearIds: [...DEFAULT_LOADOUT.gearIds],
    },
    appearance: { ...DEFAULT_HUNTER_APPEARANCE },
    appearanceIdentityV3,
    missionProgress: initialMissionProgress(),
    trophies: [],
    exploration: defaultExplorationProgress(),
    codex: {
      unlockedEntryIds: [
        "yautja-honor",
        "biomask",
        "cloaking-device",
      ],
      scanCounts: {},
      discoveredEnemyIds: [],
    },
    statistics: {
      missionsStarted: 0,
      missionsCompleted: 0,
      missionsFailed: 0,
      totalKills: 0,
      totalScans: 0,
      secondWindsUsed: 0,
      bestHuntStreak: 0,
      currentHuntStreak: 0,
    },
    settings: {
      huntAccessibility: normalizeHuntAccessibilityV112(DEFAULT_HUNT_ACCESSIBILITY_V112),
      difficultyId: "hunter",
      masterVolume: 0.8,
      musicVolume: 0.65,
      effectsVolume: 0.85,
      screenShake: true,
      reducedGore: false,
      highContrastVision: false,
      controlBindings: DEFAULT_CONTROL_BINDINGS,
    },
    storyCompleted: false,
    homeworld: defaultHomeworldProgress(),
    justice: defaultJusticeProgress(),
  };
}

// ---------------------------------------------------------------------------
// Defensive parsing and schema migration
// ---------------------------------------------------------------------------

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : fallback;
}

function nonNegativeInteger(value: unknown, fallback: number): number {
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.round(finiteNumber(value, fallback))));
}

function boundedNumber(
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  return clamp(finiteNumber(value, fallback), minimum, maximum);
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function identifierValue(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }
  const trimmed = value.trim();
  return (trimmed.length > 0 ? trimmed : fallback).slice(0, 128);
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

function uniqueAllowedIds<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: readonly T[],
): T[] {
  if (!Array.isArray(value)) {
    return [...fallback];
  }

  return [
    ...new Set(
      value.filter((item): item is T => isOneOf(item, allowed)),
    ),
  ];
}

function normalizeDiscoveredEnemyIds(
  value: unknown,
  fallback: readonly string[] = [],
): string[] {
  const source = Array.isArray(value) ? value : fallback;
  const discoveredEnemyIds: string[] = [];
  const seen = new Set<string>();
  const inputLength = Math.min(
    source.length,
    MAX_DISCOVERED_ENEMY_INPUT_ITEMS,
  );

  for (let index = 0; index < inputLength; index += 1) {
    const id = source[index];
    if (
      typeof id !== "string" ||
      seen.has(id) ||
      !DISCOVERABLE_ENEMY_ID_SET.has(id)
    ) {
      continue;
    }
    seen.add(id);
    discoveredEnemyIds.push(id);
    if (discoveredEnemyIds.length >= MAX_DISCOVERED_ENEMY_IDS) {
      break;
    }
  }

  return discoveredEnemyIds;
}

function validIsoDate(value: unknown, fallback: string): string {
  if (typeof value !== "string") {
    return fallback;
  }

  return Number.isNaN(Date.parse(value)) ? fallback : value;
}

/**
 * Version zero was the pre-release shape used by early local builds. It used
 * the same top-level names but carried no explicit version, so migration only
 * needs to stamp the first public schema before normalization fills gaps.
 */
const SAVE_MIGRATIONS: Readonly<
  Record<number, (input: UnknownRecord) => UnknownRecord>
> = {
  0: (input) => ({ ...input, version: 1 }),
  1: (input) => ({
    ...input,
    version: 2,
    appearance: isRecord(input.appearance)
      ? input.appearance
      : { ...DEFAULT_HUNTER_APPEARANCE },
  }),
  2: (input) => ({
    ...input,
    version: 3,
    appearance: isRecord(input.appearance)
      ? {
          ...input.appearance,
          presetId: "jungle-hunter",
          bodyMorphId: "classic",
          armorStyleId: "classic",
          biomaskId:
            input.appearance.biomaskId === "scarred"
              ? "scar"
              : input.appearance.biomaskId,
        }
      : { ...DEFAULT_HUNTER_APPEARANCE },
  }),
  3: (input) => {
    const missionProgress = isRecord(input.missionProgress)
      ? input.missionProgress
      : {};
    const finalProgress = isRecord(missionProgress[FINAL_STORY_MISSION_ID])
      ? missionProgress[FINAL_STORY_MISSION_ID]
      : {};
    return {
      ...input,
      version: 4,
      // V3 ended at Cinder. V4 extends the campaign by five hunts, so the old
      // finale flag must not skip the new progression chain.
      storyCompleted: Number(finalProgress.completions) > 0,
    };
  },
  4: (input) => ({
    ...input,
    version: 5,
    // V4 had no permanent exploration. Never infer unlocks from mission wins.
    exploration: defaultExplorationProgress(),
  }),
  5: (input) => ({
    ...input,
    version: 6,
    // V5 authored only jungle exploration. Preserve those permanent unlocks;
    // future/foreign ice fields cannot pre-award a newly introduced branch.
    exploration: explorationForMission("jungle-vey", input.exploration),
  }),
  6: (input) => ({
    ...input,
    version: 7,
    // V6 had no social world. Never infer city proofs or affiliations from rank.
    homeworld: defaultHomeworldProgress(),
    justice: defaultJusticeProgress(),
  }),
  7: (input) => ({ ...input, version: 8, prologue: null }),
  8: (input) => ({ ...input, version: 9, youthTraining: null }),
  9: (input) => ({ ...input, version: 10, soloV69: input.soloV69 ?? null }),
  10: (input) => ({ ...input, version: 11, soloV70: input.soloV70 ?? null }),
  // Preserve all existing documents. Older clients must refuse new continuation
  // and restoration receipts instead of silently dropping their optional fields.
  11: (input) => ({ ...input, version: 12 }),
  // Never auto-award archive studies or fabricate research evidence in legacy V12 saves.
  12: (input) => ({ ...input, version: 13 }),
  // V14 gives every campaign one shared appearance identity. A V13 campaign
  // receives the deterministic owner-based actor derived from its creation date,
  // never a random one, so the same save always loads as the same hunter.
  13: (input) => {
    const ownerCreatedAt = typeof input.createdAt === "string" && !Number.isNaN(Date.parse(input.createdAt))
      ? input.createdAt : null;
    return ownerCreatedAt === null ? { ...input, version: 14 } : {
      ...input,
      version: 14,
      appearanceIdentityV3: normalizeHunterAppearanceIdentityV3(input.appearanceIdentityV3, ownerCreatedAt),
    };
  },
};

function migrateSavePayload(value: unknown): UnknownRecord | null {
  if (!isRecord(value)) {
    return null;
  }

  const detectedVersion = Number.isInteger(value.version)
    ? Number(value.version)
    : 0;

  // Never reinterpret a save made by a newer game build.
  if (detectedVersion > SAVE_VERSION || detectedVersion < 0) {
    return null;
  }

  let migrated: UnknownRecord = { ...value, version: detectedVersion };
  let version = detectedVersion;

  while (version < SAVE_VERSION) {
    const migration = SAVE_MIGRATIONS[version];
    if (!migration) {
      return null;
    }
    migrated = migration(migrated);
    version += 1;
  }

  return migrated;
}

function normalizeUpgradeRecord<T extends string>(
  source: unknown,
  ids: readonly T[],
  fallback: Record<T, UpgradeLevel>,
): Record<T, UpgradeLevel> {
  if (!isRecord(source)) {
    return { ...fallback };
  }

  const normalized = { ...fallback };
  for (const id of ids) {
    const level = source[id];
    normalized[id] =
      level === 1 || level === 2 ? level : level === 0 ? 0 : fallback[id];
  }
  return normalized;
}

/** V146: shared with outfits and share codes (same rules as campaign saves). */
export function normalizeHunterAppearanceV146(source: unknown): HunterAppearance {
  return normalizeAppearance(source);
}

function normalizeAppearance(source: unknown): HunterAppearance {
  if (!isRecord(source)) {
    return { ...DEFAULT_HUNTER_APPEARANCE };
  }

  const appearance: HunterAppearance = {
    presetId: isOneOf(source.presetId, HUNTER_PRESET_IDS)
      ? source.presetId
      : DEFAULT_HUNTER_APPEARANCE.presetId,
    bodyMorphId: isOneOf(source.bodyMorphId, HUNTER_BODY_MORPH_IDS)
      ? source.bodyMorphId
      : DEFAULT_HUNTER_APPEARANCE.bodyMorphId,
    headStyleId: source.headStyleId === "legacy-clan" ? "legacy-clan" : "reference",
    skinId: isOneOf(source.skinId, HUNTER_SKIN_IDS)
      ? source.skinId
      : DEFAULT_HUNTER_APPEARANCE.skinId,
    biomaskId:
      source.biomaskId === null
        ? null
        : isOneOf(source.biomaskId, BIOMASK_IDS)
          ? source.biomaskId
          : DEFAULT_HUNTER_APPEARANCE.biomaskId,
    dreadStyleId: isOneOf(source.dreadStyleId, DREAD_STYLE_IDS)
      ? source.dreadStyleId
      : DEFAULT_HUNTER_APPEARANCE.dreadStyleId,
    dreadTintId: isOneOf(source.dreadTintId, DREAD_TINT_IDS)
      ? source.dreadTintId
      : DEFAULT_HUNTER_APPEARANCE.dreadTintId,
    armorStyleId: isOneOf(
      source.armorStyleId,
      HUNTER_ARMOR_STYLE_IDS,
    )
      ? source.armorStyleId
      : DEFAULT_HUNTER_APPEARANCE.armorStyleId,
    armorTintId: isOneOf(source.armorTintId, ARMOR_TINT_IDS)
      ? source.armorTintId
      : DEFAULT_HUNTER_APPEARANCE.armorTintId,
    trophyAdornmentId: isOneOf(
      source.trophyAdornmentId,
      TROPHY_ADORNMENT_IDS,
    )
      ? source.trophyAdornmentId
      : DEFAULT_HUNTER_APPEARANCE.trophyAdornmentId,
    laserColorId: isOneOf(source.laserColorId, LASER_COLOR_IDS)
      ? source.laserColorId
      : DEFAULT_HUNTER_APPEARANCE.laserColorId,
    chromaticsV113: migrateLegacyPhgAppearanceV115(source),
  };
  const extrasV180 = normalizeHunterExtrasV180(source, appearance.bodyMorphId);
  Object.assign(appearance, extrasV180);
  const morphologyProfileV185=normalizeHunterMorphologyProfileV185(
    source.morphologyProfileIdV185, appearance.bodyMorphId,
  );
  if(morphologyProfileV185)appearance.morphologyProfileIdV185=morphologyProfileV185;
  const officialSelectionsV181 = normalizeOfficialSelectionsV181(source.officialSelectionsV181);
  if (officialSelectionsV181) appearance.officialSelectionsV181 = officialSelectionsV181;
  const kneeGuardsV259 = normalizeHunterKneeGuardsV259(source.kneeGuardsV259);
  if (kneeGuardsV259) { appearance.kneeGuardsV259 = kneeGuardsV259; appearance.presetId = "custom"; }
  const producedArsenalSelections = normalizeProducedArsenalSelections(source.producedArsenalSelections);
  if (producedArsenalSelections) appearance.producedArsenalSelections = producedArsenalSelections;
  const clanLeaderMount = normalizeClanLeaderTentacleMountV264(source.clanLeaderTentacleMountV264, appearance);
  if (clanLeaderMount) appearance.clanLeaderTentacleMountV264 = clanLeaderMount;
  const clanLeaderShoulder = normalizeClanLeaderTentacleMountV265(source.clanLeaderTentacleMountV265, appearance);
  if (clanLeaderShoulder) appearance.clanLeaderTentacleMountV265 = clanLeaderShoulder;
  const weaponSkinsV5 = normalizeHunterWeaponSkinsV5(source.weaponSkinsV5);
  if (weaponSkinsV5) appearance.weaponSkinsV5 = weaponSkinsV5;
  const userVariant = normalizeUserHunterVariant(source.userVariant);
  if (userVariant) { appearance.userVariant = userVariant; appearance.presetId = "custom"; }
  const biomaskFitsV1 = normalizeBiomaskFitProfilesV1(source.biomaskFitsV1);
  if (Object.keys(biomaskFitsV1).length) appearance.biomaskFitsV1 = biomaskFitsV1;
  // V188: structural normalisation only; unlock conditions are checked by the forge.
  const assembliesV188 = normalizeAssembliesV188(source.assembliesV188);
  if (assembliesV188) appearance.assembliesV188 = assembliesV188;
  // V146 fields are written only when present, so older appearances keep
  // their exact shape (and their bytes) after normalisation.
  const armorPlateStyles = normalizeHunterArmorPlateStyles(source.armorPlateStyles);
  if (armorPlateStyles) appearance.armorPlateStyles = armorPlateStyles;
  // Preserve only reviewed references whose installed rig matches the save.
  const phgReferenceV177 = phgBodyReferenceV177(source.phgBodyReferenceIdV177);
  if (phgReferenceV177?.closestRuntimeMorph === appearance.bodyMorphId) {
    appearance.phgBodyReferenceIdV177 = phgReferenceV177.id;
  }
  const piecesV146 = normalizePieceColorsV146(source.piecesV146);
  if (Object.keys(piecesV146).length) appearance.piecesV146 = piecesV146;
  const lightsV146 = normalizeLightsV146(source.lightsV146);
  if (Object.keys(lightsV146).length) appearance.lightsV146 = lightsV146;
  if (source.effectsV267 && typeof source.effectsV267 === "object" && !Array.isArray(source.effectsV267)) appearance.effectsV267 = normalizeYautjaEffectsPreferences(source.effectsV267);
  const marksV146 = normalizeMarksDisplayV146(source.marksV146);
  if (Object.keys(marksV146).length) appearance.marksV146 = marksV146;
  if (isOneOf(source.skinPatternIdV146, SKIN_PATTERN_IDS_V146)) appearance.skinPatternIdV146 = source.skinPatternIdV146;

  if (appearance.presetId !== "custom") {
    const expected = appearanceForPreset(
      appearance.presetId as HunterLorePresetId,
    );
    const matchesAuthoredModules =
      source.presetId === expected.presetId &&
      source.bodyMorphId === expected.bodyMorphId &&
      // Before V63 the head choice was implicit. An invalid explicit choice
      // must not keep a legendary label after its modules were repaired.
      (source.headStyleId === undefined
        ? (expected.headStyleId ?? "reference") === "reference"
        : source.headStyleId === (expected.headStyleId ?? "reference")) &&
      source.skinId === expected.skinId &&
      source.biomaskId === expected.biomaskId &&
      source.dreadStyleId === expected.dreadStyleId &&
      source.dreadTintId === expected.dreadTintId &&
      source.armorStyleId === expected.armorStyleId &&
      source.armorTintId === expected.armorTintId &&
      source.trophyAdornmentId === expected.trophyAdornmentId &&
      // laserColorId was optional in already-written v3 saves. Its only
      // legacy meaning is the authored crimson default.
      (source.laserColorId === undefined
        ? expected.laserColorId === "crimson"
        : source.laserColorId === expected.laserColorId);

    // A legendary id describes the complete authored plate, never a label
    // that can remain attached to a manually altered combination of modules.
    if (!matchesAuthoredModules || hasCustomChromaticsV113(appearance.chromaticsV113) ||
      armorPlateStyles !== undefined || hasCustomPiecesV146(appearance.piecesV146, appearance.lightsV146) ||
      appearance.biomaskFitsV1 !== undefined || appearance.effectsV267 !== undefined || appearance.marksV146 !== undefined || appearance.skinPatternIdV146 !== undefined ||
      appearance.phgBodyReferenceIdV177 !== undefined ||
      Object.values(weaponSkinsV5 ?? {}).some(skinId => skinId !== null) ||
      (Object.keys(extrasV180).length > 0 || officialSelectionsV181 !== undefined || morphologyProfileV185 !== undefined || assembliesV188 !== undefined)) appearance.presetId = "custom";
  }

  // Reconcile only an admitted body. Missing/invalid presets keep the native
  // reference fallback, including the existing Assassin proxy.
  return appearance.userVariant
    ? reconcileHunterBodyIdentityV253(appearance, appearance.userVariant.variantId)
    : appearance;
}

function normalizeMissionProgress(
  source: unknown,
  fallback: MissionProgress,
  missionId: MissionId,
): MissionProgress {
  if (!isRecord(source)) {
    return { ...fallback, completedObjectiveIds: [] };
  }

  const mission = MISSION_BY_ID[missionId];
  const validObjectiveIds = mission.objectives.map((objective) => objective.id);
  const rawStatus = source.status;
  const status: MissionProgressStatus =
    rawStatus === "available" ||
    rawStatus === "completed" ||
    rawStatus === "locked"
      ? rawStatus
      : fallback.status;
  const bestDifficultyId = isOneOf(
    source.bestDifficultyId,
    DIFFICULTY_IDS,
  )
    ? source.bestDifficultyId
    : null;
  const attempts = nonNegativeInteger(source.attempts, fallback.attempts);
  const lastPhysicalRetreatV1 = normalizeConfirmedHuntRetreatV1(source.lastPhysicalRetreatV1, attempts);
  const preyContinuityV1 = normalizePreyContinuityV1(source.preyContinuityV1, mission.trophy.id, attempts);

  return {
    status,
    attempts,
    ...(lastPhysicalRetreatV1 ? { lastPhysicalRetreatV1 } : {}),
    ...(preyContinuityV1 ? { preyContinuityV1 } : {}),
    completions: nonNegativeInteger(
      source.completions,
      fallback.completions,
    ),
    bestScore: boundedNumber(source.bestScore, fallback.bestScore, 0, 100),
    bestTimeSeconds:
      source.bestTimeSeconds === null
        ? null
        : nonNegativeInteger(source.bestTimeSeconds, 0) || null,
    bestDifficultyId,
    completedObjectiveIds: uniqueAllowedIds(
      source.completedObjectiveIds,
      validObjectiveIds,
      [],
    ),
    lastPlayedAt:
      source.lastPlayedAt === null
        ? null
        : validIsoDate(source.lastPlayedAt, fallback.lastPlayedAt ?? ""),
  };
}

function repairMissionOrder(
  progress: Record<MissionId, MissionProgress>,
): Record<MissionId, MissionProgress> {
  const repaired = Object.fromEntries(
    MISSIONS.map((mission) => [mission.id, { ...progress[mission.id] }]),
  ) as Record<MissionId, MissionProgress>;

  // Run in campaign order so an imported legacy save unlocks the whole chain
  // deterministically, including planets added after that save was written.
  for (const mission of MISSIONS.toSorted((left, right) => left.order - right.order)) {
    const current = repaired[mission.id];
    if (current.completions > 0) {
      current.status = "completed";
      continue;
    }
    const prerequisiteId = mission.prerequisiteMissionId;
    if (
      prerequisiteId === null ||
      repaired[prerequisiteId].status === "completed"
    ) {
      current.status = "available";
    } else {
      current.status = "locked";
    }
  }

  return repaired;
}

function conditionForQuality(quality: TrophyQuality): TrophyCondition {
  if (quality === "worthy") {
    return "damaged";
  }
  if (quality === "blooded") {
    return "intact";
  }
  return "pristine";
}

function qualityForCondition(condition: TrophyCondition): TrophyQuality {
  if (condition === "damaged") {
    return "worthy";
  }
  if (condition === "intact") {
    return "blooded";
  }
  return "flawless";
}

function defaultTrophyPart(missionId: MissionId): TrophyPartId {
  return MISSION_BY_ID[missionId].trophy.partId;
}

function preferredTrophy(
  current: TrophyRecord,
  candidate: TrophyRecord,
): TrophyRecord {
  const currentQuality = TROPHY_QUALITY_ORDER[current.quality];
  const candidateQuality = TROPHY_QUALITY_ORDER[candidate.quality];
  const preferred = candidateQuality !== currentQuality
    ? candidateQuality > currentQuality ? candidate : current
    : candidate.score !== current.score
      ? candidate.score > current.score ? candidate : current
      : Date.parse(candidate.claimedAt) >= Date.parse(current.claimedAt)
        ? candidate
        : current;
  const other = preferred === current ? candidate : current;
  if (!preferred.workshop && !other.workshop) return preferred;
  const completedActions = [
    ...new Set([
      ...(preferred.workshop?.completedActions ?? []),
      ...(other.workshop?.completedActions ?? []),
    ]),
  ];
  const preferredWorkshopTime = Date.parse(
    preferred.workshop?.lastCompletedAt ?? new Date(0).toISOString(),
  );
  const otherWorkshopTime = Date.parse(
    other.workshop?.lastCompletedAt ?? new Date(0).toISOString(),
  );
  return {
    ...preferred,
    workshop: {
      completedActions,
      bestScore: Math.max(
        preferred.workshop?.bestScore ?? 0,
        other.workshop?.bestScore ?? 0,
      ),
      lastCompletedAt:
        otherWorkshopTime > preferredWorkshopTime
          ? other.workshop?.lastCompletedAt ?? preferred.claimedAt
          : preferred.workshop?.lastCompletedAt ?? preferred.claimedAt,
    },
  };
}

function normalizeTrophies(source: unknown): TrophyRecord[] {
  if (!Array.isArray(source)) {
    return [];
  }

  const bestById = new Map<string, TrophyRecord>();
  for (const value of source) {
    if (!isRecord(value)) {
      continue;
    }

    if (
      !isOneOf(value.missionId, MISSION_IDS) ||
      !isOneOf(value.difficultyId, DIFFICULTY_IDS)
    ) {
      continue;
    }

    const mission = MISSION_BY_ID[value.missionId];
    const id = identifierValue(value.id, mission.trophy.id);
    const storedQuality: TrophyQuality | null =
      value.quality === "worthy" ||
      value.quality === "blooded" ||
      value.quality === "elite" ||
      value.quality === "flawless"
        ? value.quality
        : null;
    const condition = isOneOf(value.condition, TROPHY_CONDITIONS)
      ? value.condition
      : conditionForQuality(storedQuality ?? "worthy");
    const quality = storedQuality ?? qualityForCondition(condition);
    const claimedAt = validIsoDate(
      value.claimedAt,
      new Date(0).toISOString(),
    );
    const rawWorkshop = isRecord(value.workshop) ? value.workshop : null;
    const completedWorkshopActions = rawWorkshop
      ? uniqueAllowedIds(
          rawWorkshop.completedActions,
          TROPHY_WORKSHOP_ACTION_IDS,
          [],
        )
      : [];
    const trophy: TrophyRecord = {
      id,
      definitionId: identifierValue(
        value.definitionId,
        mission.trophy.id,
      ),
      ...(typeof value.sourceEnemyId === "string" &&
      value.sourceEnemyId.trim().length > 0
        ? {
            sourceEnemyId: value.sourceEnemyId.trim().slice(0, 128),
          }
        : {}),
      targetName: stringValue(value.targetName, mission.targetName).slice(
        0,
        96,
      ),
      targetKind:
        value.targetKind === "human" ||
        value.targetKind === "beast" ||
        value.targetKind === "yautja"
          ? value.targetKind
          : mission.targetKind,
      partId: isOneOf(value.partId, TROPHY_PART_IDS)
        ? value.partId
        : defaultTrophyPart(value.missionId),
      condition,
      missionId: value.missionId,
      quality,
      difficultyId: value.difficultyId,
      score: boundedNumber(value.score, 0, 0, 100),
      claimedAt,
      ...(completedWorkshopActions.length > 0
        ? {
            workshop: {
              completedActions: completedWorkshopActions,
              bestScore: boundedNumber(rawWorkshop?.bestScore, 0, 0, 10_000),
              lastCompletedAt: validIsoDate(
                rawWorkshop?.lastCompletedAt,
                claimedAt,
              ),
            },
          }
        : {}),
    };
    const existing = bestById.get(id);
    bestById.set(
      id,
      existing ? preferredTrophy(existing, trophy) : trophy,
    );
  }

  return [...bestById.values()]
    .sort(
      (left, right) =>
        Date.parse(left.claimedAt) - Date.parse(right.claimedAt),
    )
    .slice(-MAX_TROPHY_RECORDS);
}

function campaignRankForHonor(honor: number, acquiredRank: unknown, tribunal: SaveGame["tribunalV147"], honorSources: unknown): RankId {
  const campaignHonor = honorForCampaignRankV169(honor, honorSources);
  return effectiveRankV147(resolveAcquiredRankV166(campaignHonor, acquiredRank), tribunal);
}

function normalizeLoadout(
  source: unknown,
  unlockedWeaponIds: readonly WeaponId[],
  unlockedGearIds: readonly GearId[],
  unlockedArmorIds: readonly ArmorId[],
  armorUpgrades: Readonly<Record<ArmorId, UpgradeLevel>>,
): Loadout {
  if (!isRecord(source)) {
    return {
      armorId: DEFAULT_LOADOUT.armorId,
      weaponIds: [...DEFAULT_LOADOUT.weaponIds],
      gearIds: [...DEFAULT_LOADOUT.gearIds],
    };
  }

  const armorId =
    isOneOf(source.armorId, ARMOR_IDS) &&
    unlockedArmorIds.includes(source.armorId)
      ? source.armorId
      : DEFAULT_LOADOUT.armorId;
  const rawWeapons = uniqueAllowedIds(
    source.weaponIds,
    unlockedWeaponIds,
    DEFAULT_LOADOUT.weaponIds,
  );
  const rawGear = uniqueAllowedIds(
    source.gearIds,
    unlockedGearIds,
    DEFAULT_LOADOUT.gearIds,
  );
  const weaponIds: [WeaponId, WeaponId] =
    rawWeapons.length >= 2
      ? [rawWeapons[0], rawWeapons[1]]
      : [...DEFAULT_LOADOUT.weaponIds];
  const gearIds: [GearId, GearId] =
    rawGear.length >= 2
      ? [rawGear[0], rawGear[1]]
      : [...DEFAULT_LOADOUT.gearIds];
  const capacity =
    (ARMORS.find((armor) => armor.id === armorId)?.carryingCapacity ??
      8) + armorUpgrades[armorId];
  const weight =
    weaponIds.reduce(
      (sum, id) =>
        sum + (WEAPONS.find((weapon) => weapon.id === id)?.weight ?? 0),
      0,
    ) +
    gearIds.reduce(
      (sum, id) => sum + (GEAR.find((gear) => gear.id === id)?.weight ?? 0),
      0,
    );

  if (weight > capacity) {
    // Keep the requested armor instead of silently switching back to Hunter.
    // Wristblades have no carried weight, so replacing the heaviest selected
    // weapon with them always yields a coherent two-weapon Scout loadout.
    const secondaryWeapon =
      weaponIds
        .filter((id) => id !== "wristblades")
        .sort(
          (left, right) =>
            (WEAPONS.find((weapon) => weapon.id === left)?.weight ?? 0) -
            (WEAPONS.find((weapon) => weapon.id === right)?.weight ?? 0),
        )[0] ??
      unlockedWeaponIds.find((id) => id !== "wristblades") ??
      "combistick";
    return {
      armorId,
      weaponIds: ["wristblades", secondaryWeapon],
      gearIds,
    };
  }

  return { armorId, weaponIds, gearIds };
}

/**
 * Normalize both migrated and partially corrupt saves into the current schema.
 * Unknown fields are intentionally discarded so runtime state never leaks into
 * persistence.
 */
export function normalizeSave(value: unknown): SaveGame {
  const now = new Date().toISOString();
  // Loading must not mint a new random identity. Existing actors are retained;
  // older readable campaigns receive a deterministic owner-based migration.
  const fallback = defaultSave(now, normalizeHunterAppearanceIdentityV3(undefined, now));
  const source = migrateSavePayload(value);
  if (!source) {
    if (isRecord(value) && (value.supportFacilitiesV2 !== undefined || value.fieldSupplyV3 !== undefined || value.biomaskCampaignV2 !== undefined)) {
      throw new Error("Cannot normalize an invalid hunt support facilities ledger");
    }
    return fallback;
  }

  // A damaged reserve must never become an absent ledger: the facility's
  // one-time legacy migration could otherwise grant its starter stock again.
  const supportFacilitiesV2 = source.supportFacilitiesV2 === undefined ? undefined
    : typeof source.createdAt === "string" && validIsoDate(source.createdAt, "") === source.createdAt
      ? restoreHuntSupportFacilitiesV2(source.supportFacilitiesV2, source.createdAt) : null;
  if (supportFacilitiesV2 === null) throw new Error("Cannot normalize an invalid hunt support facilities ledger");
  const fieldSupplyV3 = source.fieldSupplyV3 === undefined ? undefined
    : typeof source.createdAt === "string" && validIsoDate(source.createdAt, "") === source.createdAt
      ? restoreFieldSupplyV3(source.fieldSupplyV3, source.createdAt) : null;
  if (fieldSupplyV3 === null) throw new Error("Cannot normalize an invalid field supply ledger");
  const biomaskCampaignV2 = source.biomaskCampaignV2 === undefined ? undefined
    : typeof source.createdAt === "string" && validIsoDate(source.createdAt, "") === source.createdAt
      ? restoreBiomaskCampaignV2(source.biomaskCampaignV2, source.createdAt) : null;
  if (biomaskCampaignV2 === null) throw new Error("Cannot normalize an invalid biomask campaign ledger");

  const rawProfile = isRecord(source.profile) ? source.profile : {};
  const rawInventory = isRecord(source.inventory)
    ? source.inventory
    : {};
  const rawMissionProgress = isRecord(source.missionProgress)
    ? source.missionProgress
    : {};
  const rawCodex = isRecord(source.codex) ? source.codex : {};
  const rawStatistics = isRecord(source.statistics)
    ? source.statistics
    : {};
  const rawSettings = isRecord(source.settings) ? source.settings : {};
  const normalizedControlBindings = normalizeControlBindings(
    rawSettings.controlBindings,
  );

  // Core starter tools can never disappear from a damaged or old save.
  const unlockedWeaponIds = [
    ...new Set<WeaponId>([
      ...STARTER_WEAPON_IDS,
      ...uniqueAllowedIds(
        rawInventory.unlockedWeaponIds,
        WEAPON_IDS,
        fallback.inventory.unlockedWeaponIds,
      ),
    ]),
  ];
  const unlockedGearIds = [
    ...new Set<GearId>([
      "motion-sensor",
      "audio-decoy",
      ...uniqueAllowedIds(
        rawInventory.unlockedGearIds,
        GEAR_IDS,
        fallback.inventory.unlockedGearIds,
      ),
    ]),
  ];
  const unlockedArmorIds = [
    ...new Set<ArmorId>([
      "hunter",
      ...uniqueAllowedIds(
        rawInventory.unlockedArmorIds,
        ARMOR_IDS,
        fallback.inventory.unlockedArmorIds,
      ),
    ]),
  ];

  const missionProgress = repairMissionOrder(
    Object.fromEntries(
      MISSIONS.map((mission) => [
        mission.id,
        normalizeMissionProgress(
          rawMissionProgress[mission.id],
          fallback.missionProgress[mission.id],
          mission.id,
        ),
      ]),
    ) as Record<MissionId, MissionProgress>,
  );
  const storyCompleted =
    booleanValue(source.storyCompleted, false) ||
    missionProgress[FINAL_STORY_MISSION_ID].completions > 0;
  const honor = nonNegativeInteger(
    rawProfile.honor,
    fallback.profile.honor,
  );
  // Additive content migration: an existing campaign keeps the new families
  // its already-earned honor and mission records unlock. Selecting artwork
  // never grants a family and does not participate in this calculation.
  for (const id of PRODUCED_WEAPON_FAMILY_IDS) {
    const definition = WEAPONS.find((weapon) => weapon.id === id)!;
    const missionId = definition.unlock.requiredMissionId;
    if (honor >= definition.unlock.minimumHonor &&
      (missionId === null || missionProgress[missionId].status === "completed") &&
      !unlockedWeaponIds.includes(id)) unlockedWeaponIds.push(id);
  }
  const tribunalV147 = source.tribunalV147 === undefined || source.tribunalV147 === null
    ? null : normalizeHonorTribunalV147(source.tribunalV147);
  const acquiredRankId = campaignRankForHonor(honor, rawProfile.acquiredRankIdV166, tribunalV147, source.honorSourcesV169);
  const requestedDifficultyId = isOneOf(
    rawSettings.difficultyId,
    DIFFICULTY_IDS,
  )
    ? rawSettings.difficultyId
    : fallback.settings.difficultyId;
  // Elder is a post-campaign rite. Legacy V3 saves can retain that setting
  // while V4 reopens the extended story, and malformed current payloads can
  // create the same impossible state. Keep the strongest unlocked difficulty.
  const difficultyId =
    requestedDifficultyId === "elder" && !storyCompleted
      ? "elite"
      : requestedDifficultyId;
  const unlockedEntryIds = uniqueAllowedIds(
    rawCodex.unlockedEntryIds,
    CODEX_ENTRIES.map(({ id }) => id) satisfies readonly CodexEntryId[],
    fallback.codex.unlockedEntryIds,
  );
  const rawScanCounts = isRecord(rawCodex.scanCounts)
    ? rawCodex.scanCounts
    : {};
  const completedLegacyBossEnemyIds = MISSIONS.flatMap((mission) => {
    if (missionProgress[mission.id].completions <= 0) return [];
    const enemyId = ECOLOGY_V8_BOSS_ENEMY_IDS[mission.id];
    return enemyId ? [enemyId] : [];
  });
  const discoveredEnemyIds = normalizeDiscoveredEnemyIds(
    rawCodex.discoveredEnemyIds,
    completedLegacyBossEnemyIds,
  );
  const weaponUpgrades = normalizeUpgradeRecord(
    rawInventory.weaponUpgrades,
    WEAPON_IDS,
    fallback.inventory.weaponUpgrades,
  );
  const weaponCraftV1 = normalizeWeaponCraftV1(rawInventory.weaponCraftV1);
  const gearUpgrades = normalizeUpgradeRecord(
    rawInventory.gearUpgrades,
    GEAR_IDS,
    fallback.inventory.gearUpgrades,
  );
  const armorUpgrades = normalizeUpgradeRecord(
    rawInventory.armorUpgrades,
    ARMOR_IDS,
    fallback.inventory.armorUpgrades,
  );
  const scanCounts: Partial<Record<CodexEntryId, number>> = {};
  for (const id of unlockedEntryIds) {
    const count = nonNegativeInteger(rawScanCounts[id], 0);
    if (count > 0) {
      scanCounts[id] = count;
    }
  }

  const trophies = normalizeTrophies(source.trophies);
  const planetaryOwnerV1 = validIsoDate(source.createdAt, fallback.createdAt);
  const planetaryClockV1 = source.planetaryClockV1 === undefined ? createPlanetaryClockV1(planetaryOwnerV1)
    : readPlanetaryClockV1(source.planetaryClockV1, planetaryOwnerV1);
  const planetaryExpeditionsV1 = source.planetaryExpeditionsV1 === undefined ? undefined
    : normalizePlanetaryExpeditionJournalV2(source.planetaryExpeditionsV1, planetaryOwnerV1);
  const planetaryCampCargoV1 = source.planetaryCampCargoV1 === undefined ? undefined
    : readPlanetaryCampCargoV1(source.planetaryCampCargoV1, planetaryOwnerV1);
  if (!planetaryClockV1 || planetaryExpeditionsV1 === null || planetaryCampCargoV1 === null)
    throw new Error("Invalid planetary campaign state");
  const normalized: SaveGame = {
    version: SAVE_VERSION,
    createdAt: validIsoDate(source.createdAt, fallback.createdAt),
    planetaryClockV1,
    ...(planetaryExpeditionsV1 ? { planetaryExpeditionsV1 } : {}),
    ...(planetaryCampCargoV1 ? { planetaryCampCargoV1 } : {}),
    appearanceIdentityV3: normalizeHunterAppearanceIdentityV3(source.appearanceIdentityV3,
      validIsoDate(source.createdAt, fallback.createdAt)),
    updatedAt: validIsoDate(source.updatedAt, fallback.updatedAt),
    profile: {
      hunterName: stringValue(
        rawProfile.hunterName,
        fallback.profile.hunterName,
      ).slice(0, 32),
      rankId: acquiredRankId,
      acquiredRankIdV166: acquiredRankId,
      ...(rawProfile.rankTrialsV168 == null ? {} : { rankTrialsV168: rawProfile.rankTrialsV168 }),
      honor,
      clanMarks: nonNegativeInteger(
        rawProfile.clanMarks,
        fallback.profile.clanMarks,
      ),
      playTimeSeconds: nonNegativeInteger(
        rawProfile.playTimeSeconds,
        fallback.profile.playTimeSeconds,
      ),
    },
    inventory: {
      fieldToolIds: normalizeFieldToolIdsV111(rawInventory.fieldToolIds),
      harvestV112: normalizeHarvestInventoryV112(rawInventory.harvestV112) ?? emptyHarvestInventoryV112(),
      unlockedWeaponIds,
      unlockedGearIds,
      unlockedArmorIds,
      weaponUpgrades,
      gearUpgrades,
      armorUpgrades,
      ...(weaponCraftV1 ? { weaponCraftV1 } : {}),
    },
    loadout: normalizeLoadout(
      source.loadout,
      unlockedWeaponIds,
      unlockedGearIds,
      unlockedArmorIds,
      armorUpgrades,
    ),
    // Reserved Bad Blood looks stay with those the clan has declared Bad Blood.
    appearance: userHunterAppearanceForStandingV1(normalizeAppearance(source.appearance), normalizeJusticeProgress(source.justice).declaration),
    ...(isPitCareerProgress(source.pitCareer, validIsoDate(source.createdAt, fallback.createdAt)) ? { pitCareer: source.pitCareer } : {}),
    ...(source.trophyTutorialV6 === undefined ? {} : {
      trophyTutorialV6: inspectTrophyTutorialV6(source.trophyTutorialV6, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.buriedCradle === undefined ? {} : {
      buriedCradle: inspectBuriedCradleCampaign(source.buriedCradle, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.elderPassageJudgmentV168 === undefined ? {} : {
      elderPassageJudgmentV168: inspectElderPassageJudgment(source.elderPassageJudgmentV168, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.elderMentoringV168 === undefined ? {} : {
      elderMentoringV168: inspectElderMentoring(source.elderMentoringV168, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.elderAssemblyV168 === undefined ? {} : {
      elderAssemblyV168: inspectElderAssembly(source.elderAssemblyV168, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.eliteRecognitionV174 === undefined ? {} : {
      eliteRecognitionV174: inspectEliteRecognition(source.eliteRecognitionV174, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.bloodedTempleV174 === undefined ? {} : {
      bloodedTempleV174: inspectBloodedTempleV174(source.bloodedTempleV174, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.elderWorkshopV172 === undefined ? {} : {
      elderWorkshopV172: inspectElderWorkshopV172(source.elderWorkshopV172, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.eliteMasteryV170 === undefined ? {} : {
      eliteMasteryV170: inspectEliteMastery(source.eliteMasteryV170, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.companionResidence === undefined ? {} : {
      companionResidence: inspectCompanionResidence(source.companionResidence, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanShipIncidents === undefined ? {} : {
      clanShipIncidents: inspectClanShipIncidents(source.clanShipIncidents, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanShipTrophyHearing === undefined ? {} : {
      clanShipTrophyHearing: inspectClanShipTrophyHearing(source.clanShipTrophyHearing, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanShipReturnEscort === undefined ? {} : {
      clanShipReturnEscort: inspectClanShipReturnEscort(source.clanShipReturnEscort, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    missionProgress,
    trophies,
    ...(source.warConquestR2M037 == null ? {} : {
      warConquestR2M037: inspectConquestR2M037(source.warConquestR2M037, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.warNarrativeR2M035 == null ? {} : {
      warNarrativeR2M035: inspectWarNarrativeR2M035(source.warNarrativeR2M035, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    // V147 is written only after a first usage; it never removes a trophy.
    ...(source.trophyUsagesV147 === undefined || source.trophyUsagesV147 === null ? {} : {
      trophyUsagesV147: normalizeTrophyUsagesV147(source.trophyUsagesV147, trophies,
        raw => normalizeTrophies([raw])[0] ?? null),
    }),
    // V147: written only once a tribunal record exists; older saves stay unchanged.
    ...(tribunalV147 ? { tribunalV147 } : {}),
    ...(source.mobilityV1 === undefined ? {} : {
      mobilityV1: inspectMobilityLedger(source.mobilityV1,validIsoDate(source.createdAt,fallback.createdAt)).state,
    }),
    ...(source.customizationV146 === undefined || source.customizationV146 === null ? {} : {
      customizationV146: normalizeCustomizationV146(source.customizationV146, raw => ({ ...userHunterAppearanceForStandingV1(normalizeAppearance(raw), normalizeJusticeProgress(source.justice).declaration) })),
    }),
    // V147: written only when present so older saves keep their exact shape.
    // Unsupported dossiers are retained verbatim; inspectSavePayload blocks their writes.
    ...(source.prostheticsV1 === undefined ? {} : {
      prostheticsV1: (() => {
        const inspected = inspectPlayerProstheticsV1(source.prostheticsV1, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "ready" || inspected.status === "legacy" ? inspected.state
          : source.prostheticsV1 as SaveGame["prostheticsV1"];
      })(),
    }),
    ...(source.houndsV147 === undefined || source.houndsV147 === null ? {} : {
      houndsV147: normalizeHuntingHoundsV147(source.houndsV147),
    }),
    ...(supportFacilitiesV2 === undefined ? {} : { supportFacilitiesV2 }),
    ...(fieldSupplyV3 === undefined ? {} : { fieldSupplyV3 }),
    ...(biomaskCampaignV2 === undefined ? {} : { biomaskCampaignV2 }),
    ...(source.mountsV153 === undefined ? {} : {
      mountsV153: inspectMountsV153(source.mountsV153,validIsoDate(source.createdAt,fallback.createdAt)).state,
    }),
    ...(source.mountRidesV156 === undefined ? {} : {
      mountRidesV156: inspectMountRidesV156(source.mountRidesV156,validIsoDate(source.createdAt,fallback.createdAt),
        inspectMountsV153(source.mountsV153,validIsoDate(source.createdAt,fallback.createdAt)).state).state,
    }),
    ...(source.gauntletV134 === undefined ? {} : {
      gauntletV134: normalizeGauntletCampaignV134(source.gauntletV134,validIsoDate(source.createdAt,fallback.createdAt)),
    }),
    // V149: written only once the player has a residence state; old saves keep their shape.
    ...(source.residenceV149 === undefined ? {} : { residenceV149: normalizeResidenceV149(source.residenceV149) }),
    ...(source.residenceLifeV150 === undefined ? {} : { residenceLifeV150: normalizeResidenceLifeV150(source.residenceLifeV150) }),
    ...(source.residenceScenesV154 === undefined ? {} : { residenceScenesV154: normalizeResidenceScenesV154(source.residenceScenesV154) }),
    // STATE5-01: never rewritten; an absent origin is read as the documented default and not written until used.
    ...(source.originV151 === undefined ? {} : { originV151: normalizeOriginV151(source.originV151) }),
    ...(source.legacyFinaleR2 === undefined ? {} : {
      legacyFinaleR2: normalizeLegacyFinaleR2(source.legacyFinaleR2, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    // V158: absent until a voie mission or a material purchase writes it; old saves keep their shape.
    ...(source.pathObjectsV158 === undefined ? {} : { pathObjectsV158: normalizePathObjectsV158(source.pathObjectsV158) }),
    // V152: written only once a legacy is sealed or received; old saves keep their exact shape.
    ...(source.heritageV152 === undefined ? {} : {
      heritageV152: source.heritageV152 === null ? null : normalizeHeritageV152(source.heritageV152, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    // V155: written only for a Hardcore chronicle; normal and old saves keep their exact shape.
    ...(source.hardcoreV155 === undefined ? {} : {
      hardcoreV155: source.hardcoreV155 === null ? null : normalizeHardcoreV155(source.hardcoreV155, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    // V162: written only once the Black God trial has been attempted; old saves keep their exact shape.
    ...(source.lifePathsV1 === undefined ? {} : {
      lifePathsV1: (() => {
        const inspected = inspectLifePathsV1(source.lifePathsV1, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "valid" || inspected.status === "absent" ? inspected.state
          : source.lifePathsV1 as SaveGame["lifePathsV1"];
      })(),
    }),
    ...(source.apprenticeMentorshipV2 === undefined ? {} : {
      apprenticeMentorshipV2: (() => {
        const inspected = inspectApprenticeMentorshipV2(source.apprenticeMentorshipV2, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "valid" || inspected.status === "absent" ? inspected.state
          : source.apprenticeMentorshipV2 as SaveGame["apprenticeMentorshipV2"];
      })(),
    }),
    ...(source.badBloodPredationV2 === undefined ? {} : {
      badBloodPredationV2: (() => {
        const inspected = inspectBadBloodPredationV2(source.badBloodPredationV2, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "valid" || inspected.status === "absent" ? inspected.state
          : source.badBloodPredationV2 as SaveGame["badBloodPredationV2"];
      })(),
    }),
    ...(source.badBloodNativeV3 === undefined ? {} : {
      badBloodNativeV3: (() => {
        const inspected = inspectBadBloodNativeV3(source.badBloodNativeV3, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "valid" || inspected.status === "absent" ? inspected.state
          : source.badBloodNativeV3 as SaveGame["badBloodNativeV3"];
      })(),
    }),
    ...(source.enforcerPursuitV5 === undefined ? {} : {
      enforcerPursuitV5: (() => {
        const inspected = inspectEnforcerPursuitV5(source.enforcerPursuitV5, validIsoDate(source.createdAt, fallback.createdAt));
        return inspected.status === "valid" || inspected.status === "absent" ? inspected.state
          : source.enforcerPursuitV5 as SaveGame["enforcerPursuitV5"];
      })(),
    }),
    ...(source.exileFinaleV1 === undefined ? {} : {
      exileFinaleV1: source.exileFinaleV1 === null ? null : normalizeExileFinaleV1(source.exileFinaleV1, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.blackGodV162 === undefined ? {} : {
      blackGodV162: source.blackGodV162 === null ? null : normalizeBlackGodV162(source.blackGodV162, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.spaceRoutesV159 === undefined ? {} : {
      spaceRoutesV159: inspectSpaceRoutesV159(source.spaceRoutesV159, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    // V2: keep the historical route-boarding journal only when it exists.
    ...(source.spaceBoardingJournalV2 === undefined ? {} : {
      spaceBoardingJournalV2: inspectShipBoardingJournalV2(source.spaceBoardingJournalV2,
        validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.spaceBoardingResumeV4 === undefined ? {} : {
      spaceBoardingResumeV4: inspectShipBoardingResumeV4(source.spaceBoardingResumeV4,
        validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.firstInterstellarV173 === undefined ? {} : {
      firstInterstellarV173: inspectFirstInterstellarV173(source.firstInterstellarV173, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.earthV171 === undefined ? {} : {
      earthV171: inspectEarthOkavangoV171(source.earthV171, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.mimicryProfileV276 === undefined ? {} : {
      mimicryProfileV276: normalizeMimicryProfileV276(source.mimicryProfileV276, {
        owner: validIsoDate(source.createdAt, fallback.createdAt),
        availableClipIds: availableMimicryClipsV275(mimicryCapturedGoalsV276(null, source.earthV171,
          validIsoDate(source.createdAt, fallback.createdAt))).map(clip => clip.id),
      }),
    }),
    // V160 : écrit seulement s'il existe déjà ; un registre illisible est retiré
    // ici, mais inspectSavePayload refuse avant tout import une version future.
    ...(source.minorArcsV160 === undefined || source.minorArcsV160 === null ? {} : {
      minorArcsV160: inspectMinorArcsV160(source.minorArcsV160, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.queenHuntV163 === undefined ? {} : {
      queenHuntV163: normalizeQueenHuntV163(source.queenHuntV163, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.warpEpochsV165 === undefined ? {} : {
      warpEpochsV165: inspectWarpEpochsV165(source.warpEpochsV165, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanShipDocking === undefined ? {} : {
      clanShipDocking: inspectClanShipDocking(source.clanShipDocking, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanShipOperations === undefined ? {} : {
      clanShipOperations: inspectClanShipOperations(source.clanShipOperations, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.clanHullProjectV171 === undefined ? {} : {
      clanHullProjectV171: inspectClanHullProject(source.clanHullProjectV171, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.quatzaRij === undefined ? {} : {
      quatzaRij: inspectQuatzaRij(source.quatzaRij, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.wolfCastle === undefined ? {} : {
      wolfCastle: inspectWolfCastleVisit(source.wolfCastle, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.planetArrival === undefined ? {} : {
      planetArrival: inspectPlanetArrival(source.planetArrival, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.planetArrivalRun === undefined ? {} : {
      planetArrivalRun: inspectPlanetArrivalRun(source.planetArrivalRun,
        inspectPlanetArrival(source.planetArrival, validIsoDate(source.createdAt, fallback.createdAt)).state).state,
    }),
    ...(source.expeditionRoster === undefined ? {} : {
      expeditionRoster: inspectExpeditionRoster(source.expeditionRoster, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.shipInsertionEnergy === undefined ? {} : {
      shipInsertionEnergy: inspectShipInsertionEnergy(source.shipInsertionEnergy, validIsoDate(source.createdAt, fallback.createdAt)).state,
    }),
    ...(source.shipAppearance === undefined ? {} : { shipAppearance: normalizeShipAppearance(source.shipAppearance) }),
    ...(source.playerAnchorage === undefined ? {} : { playerAnchorage: normalizePlayerAnchorage(source.playerAnchorage) }),
    ...(normalizeWildsV229(source.homeworldWildsV229, validIsoDate(source.createdAt, fallback.createdAt)) ? { homeworldWildsV229: normalizeWildsV229(source.homeworldWildsV229, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeBadlandsNativeProgressV1(source.badlandsNativeV1, validIsoDate(source.createdAt, fallback.createdAt)) ? { badlandsNativeV1: normalizeBadlandsNativeProgressV1(source.badlandsNativeV1, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeAmengiCampaignProgressV1(source.amengiCampaignV1, validIsoDate(source.createdAt, fallback.createdAt)) ? { amengiCampaignV1: normalizeAmengiCampaignProgressV1(source.amengiCampaignV1, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeHuntsCampaignV242(source.homeworldHuntsV242, validIsoDate(source.createdAt, fallback.createdAt)) ? { homeworldHuntsV242: normalizeHuntsCampaignV242(source.homeworldHuntsV242, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeHuntContentCampaignV243(source.homeworldHuntContentV243, validIsoDate(source.createdAt, fallback.createdAt)) ? { homeworldHuntContentV243: normalizeHuntContentCampaignV243(source.homeworldHuntContentV243, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeQuestCampaignV244(source.homeworldQuestsV244, validIsoDate(source.createdAt, fallback.createdAt)) ? { homeworldQuestsV244: normalizeQuestCampaignV244(source.homeworldQuestsV244, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeQuestCampaignV245(source.homeworldQuestsV245, validIsoDate(source.createdAt, fallback.createdAt)) ? { homeworldQuestsV245: normalizeQuestCampaignV245(source.homeworldQuestsV245, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeEndgameV213(source.endgameV213, validIsoDate(source.createdAt, fallback.createdAt)) ? { endgameV213: normalizeEndgameV213(source.endgameV213, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    ...(normalizeClanLeaderV212(source.clanLeaderV212, validIsoDate(source.createdAt, fallback.createdAt)) ? { clanLeaderV212: normalizeClanLeaderV212(source.clanLeaderV212, validIsoDate(source.createdAt, fallback.createdAt)) } : {}),
    codex: { unlockedEntryIds, scanCounts, discoveredEnemyIds },
    exploration: normalizeExplorationProgress(source.exploration),
    statistics: {
      missionsStarted: nonNegativeInteger(
        rawStatistics.missionsStarted,
        fallback.statistics.missionsStarted,
      ),
      missionsCompleted: nonNegativeInteger(
        rawStatistics.missionsCompleted,
        fallback.statistics.missionsCompleted,
      ),
      missionsFailed: nonNegativeInteger(
        rawStatistics.missionsFailed,
        fallback.statistics.missionsFailed,
      ),
      totalKills: nonNegativeInteger(
        rawStatistics.totalKills,
        fallback.statistics.totalKills,
      ),
      totalScans: nonNegativeInteger(
        rawStatistics.totalScans,
        fallback.statistics.totalScans,
      ),
      secondWindsUsed: nonNegativeInteger(
        rawStatistics.secondWindsUsed,
        fallback.statistics.secondWindsUsed,
      ),
      bestHuntStreak: nonNegativeInteger(
        rawStatistics.bestHuntStreak,
        fallback.statistics.bestHuntStreak,
      ),
      currentHuntStreak: nonNegativeInteger(
        rawStatistics.currentHuntStreak,
        fallback.statistics.currentHuntStreak,
      ),
    },
    settings: {
      huntAccessibility: normalizeHuntAccessibilityV112(rawSettings.huntAccessibility),
      difficultyId,
      masterVolume: boundedNumber(
        rawSettings.masterVolume,
        fallback.settings.masterVolume,
        0,
        1,
      ),
      musicVolume: boundedNumber(
        rawSettings.musicVolume,
        fallback.settings.musicVolume,
        0,
        1,
      ),
      effectsVolume: boundedNumber(
        rawSettings.effectsVolume,
        fallback.settings.effectsVolume,
        0,
        1,
      ),
      screenShake: booleanValue(
        rawSettings.screenShake,
        fallback.settings.screenShake,
      ),
      reducedGore: booleanValue(
        rawSettings.reducedGore,
        fallback.settings.reducedGore,
      ),
      highContrastVision: booleanValue(
        rawSettings.highContrastVision,
        fallback.settings.highContrastVision,
      ),
      controlBindings: normalizedControlBindings.valid
        ? normalizedControlBindings.bindings
        : fallback.settings.controlBindings,
    },
    storyCompleted,
    homeworld: normalizeHomeworldProgress(source.homeworld),
    justice: normalizeJusticeProgress(source.justice),
    prologue: normalizeNurseryCampaign(source.prologue),
    youthTraining: normalizeYouthCampaign(source.youthTraining),
    soloV66: normalizeSoloV66Campaign(source.soloV66),
    soloV67: normalizeSoloV67Campaign(source.soloV67),
    soloV68: normalizeSoloV68Campaign(source.soloV68),
    soloV69: normalizeSoloV69Campaign(source.soloV69),
    soloV70: normalizeSoloV70Campaign(source.soloV70),
    ...(source.soloV90 === undefined ? {} : { soloV90: normalizeSoloV90Campaign(source.soloV90) }),
    homeworldRegionV68: normalizeHomeworldRegionV68(source.homeworldRegionV68),
    parkedSpeeder: normalizeParkedSpeeder(source.parkedSpeeder),
    homeworldPassageV67: normalizeHomeworldPassageV67(source.homeworldPassageV67),
    gameReserveV66: normalizeGameReserveV66(source.gameReserveV66),
    ...(isLastLooksLedger(source.lastLooks) ? { lastLooks: source.lastLooks } : {}),
    ...(source.reserveHuntV1 === undefined ? {} : {
      reserveHuntV1: normalizeReserveHuntV1(source.reserveHuntV1, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.reserveCaptureIntakeV2 === undefined ? {} : {
      reserveCaptureIntakeV2: normalizeReserveCaptureIntakeV2(source.reserveCaptureIntakeV2, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.reserveCaptureExpeditionV2 === undefined ? {} : {
      reserveCaptureExpeditionV2: normalizeReserveCaptureExpeditionV2(source.reserveCaptureExpeditionV2, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.reserveSurvey === undefined ? {} : {
      reserveSurvey: normalizeReserveSurvey(source.reserveSurvey, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.shipPreparationV88 === undefined ? {} : {
      shipPreparationV88: normalizeShipPreparationV88(source.shipPreparationV88, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.shipAcquisitionV89 === undefined ? {} : {
      shipAcquisitionV89: normalizeShipAcquisitionV89(source.shipAcquisitionV89, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    ...(source.tantalusV164 === undefined ? {} : {
      tantalusV164: normalizeTantalusLedgerV164(source.tantalusV164, validIsoDate(source.createdAt, fallback.createdAt)),
    }),
    // The first honour award appends this key. Keep that order on readback
    // so the no-op checkpoint can compare the live and durable JSON exactly.
    ...(source.honorSourcesV169 == null ? {} : { honorSourcesV169: source.honorSourcesV169 }),
  };
  if (!validatePlanetaryCampCargoSaveV1(normalized)) throw new Error("Invalid planetary camp cargo");
  return normalized;
}

function browserStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export type SaveImportFailure =
  | "invalid-json"
  | "invalid-save"
  | "too-large"
  | "future-version";

export interface SaveImportParseResult {
  save: SaveGame | null;
  failure: SaveImportFailure | null;
  protectedHonorLedger?: true;
  /** Invalid/future scout stock cannot fall back to an older, replenished reserve. */
  protectedSupportFacilitiesV2?: true;
  /** A corrupt supply ledger cannot be replaced with a legacy full-stock backup. */
  protectedFieldSupplyV3?: true;
  /** Damage/loss cannot fall back to an older pristine or absent mask ledger. */
  protectedBiomaskCampaignV2?: true;
  /** Source capture consumption must not rewind to a pre-admission backup. */
  protectedReserveCaptureIntakeV1?: true;
  /** An unreadable planetary checkpoint cannot silently become an older visit. */
  protectedPlanetaryV1?: true;
}

export type SaveLoadFailure =
  | "storage-unavailable"
  | "read-failed"
  | "invalid-save"
  | "future-version"
  | "backup-recovered";

export interface SaveLoadResult {
  save: SaveGame;
  loaded: boolean;
  source: "primary" | "backup" | "fresh";
  failure: SaveLoadFailure | null;
}

export type SaveWriteFailure =
  | "storage-unavailable"
  | "read-failed"
  | "protected-save"
  | "save-conflict"
  | "invalid-save"
  | "write-failed";

export interface SaveWriteResult {
  save: SaveGame;
  persisted: boolean;
  failure: SaveWriteFailure | null;
}

export type SaveWriteReconciliation =
  | { status: "confirmed"; save: SaveGame; failure: null }
  | { status: "retry"; save: null; failure: null }
  | { status: "refused"; save: null; failure: SaveWriteFailure };

export interface SaveImportWriteResult {
  save: SaveGame | null;
  persisted: boolean;
  failure: SaveImportFailure | SaveWriteFailure | null;
}

function saveBackupKey(key: string): string {
  return `${key}.backup`;
}

// Each tab remembers the exact primary it loaded/wrote. A subsequent write
// from another tab is a conflict, never an invitation to replace its progress.
const observedCampaigns = new WeakMap<Storage, Map<string, string | null>>();
// Only an actual attempted write can be reconciled. Keep immutable bytes here,
// rather than trusting a caller's mutable SaveGame or accepting a newer save.
const unconfirmedCampaignWrites = new WeakMap<SaveWriteResult, {
  storage: Storage;
  key: string;
  ownerCreatedAt: string;
  serialized: string;
  previousSerialized: string | null;
  observedBefore: string | null | undefined;
}>();
function observeCampaign(storage: Storage, key: string, serialized: string | null): void {
  const observed = observedCampaigns.get(storage) ?? new Map<string, string | null>();
  observed.set(key, serialized);
  observedCampaigns.set(storage, observed);
}

/** Confirm one exact attempted primary without writing or loading another owner. */
export function reconcileSaveWrite(
  attempt: SaveWriteResult,
  ownerCreatedAt: string,
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveWriteReconciliation {
  const refused = (failure: SaveWriteFailure): SaveWriteReconciliation => ({ status: "refused", save: null, failure });
  if (!storage) return refused("storage-unavailable");
  if (archiveTransferPending(storage)) return refused("protected-save");
  const receipt = unconfirmedCampaignWrites.get(attempt);
  if (!receipt || receipt.storage !== storage || receipt.key !== key || receipt.ownerCreatedAt !== ownerCreatedAt) {
    return refused("save-conflict");
  }
  // Another local load/write can also supersede this attempt. Do not rewind its
  // observation, even if the primary has since been restored to older bytes.
  if (observedCampaigns.get(storage)?.get(key) !== receipt.observedBefore) return refused("save-conflict");
  let serialized: string | null;
  try { serialized = storage.getItem(key); } catch { return refused("read-failed"); }
  if (archiveTransferPending(storage)) return refused("protected-save");
  if (serialized === receipt.serialized) {
    const parsed = parseSaveImport(serialized);
    if (!parsed.save || parsed.save.createdAt !== ownerCreatedAt) return refused("save-conflict");
    observeCampaign(storage, key, serialized);
    unconfirmedCampaignWrites.delete(attempt);
    return { status: "confirmed", save: parsed.save, failure: null };
  }
  if (serialized === receipt.previousSerialized) {
    unconfirmedCampaignWrites.delete(attempt);
    return { status: "retry", save: null, failure: null };
  }
  return refused("save-conflict");
}

function inspectPlanetarySaveFieldsV1(value: unknown): SaveImportParseResult | null {
  if (!isRecord(value)) return null;
  for (const key of ['planetaryClockV1', 'planetaryExpeditionsV1', 'planetaryCampCargoV1'] as const) {
    const raw = value[key];
    if (raw === undefined) continue;
    const supportedVersion = key === 'planetaryExpeditionsV1' ? 4 : key === 'planetaryCampCargoV1' ? 2 : 1;
    if (isRecord(raw) && Number.isInteger(raw.version) && Number(raw.version) > supportedVersion)
      return { save: null, failure: 'future-version', protectedPlanetaryV1: true };
    if (typeof value.createdAt !== 'string' || validIsoDate(value.createdAt, '') !== value.createdAt ||
      !(key === 'planetaryClockV1' ? readPlanetaryClockV1(raw, value.createdAt)
        : key === 'planetaryCampCargoV1' ? readPlanetaryCampCargoV1(raw, value.createdAt)
          : normalizePlanetaryExpeditionJournalV2(raw, value.createdAt))) return { save: null, failure: 'invalid-save', protectedPlanetaryV1: true };
  }
  if (!validatePlanetaryCampCargoSaveV1(value)) return { save: null, failure: 'invalid-save', protectedPlanetaryV1: true };
  return null;
}

function inspectSavePayload(value: unknown): SaveImportParseResult {
  const planetaryFailure = inspectPlanetarySaveFieldsV1(value);
  // Preserve future-format diagnostics and every protected extension when refusing a save.
  const result = planetaryFailure?.failure === 'future-version'
    ? planetaryFailure : inspectSavePayloadContent(value, planetaryFailure);
  if (result.save) return result;
  return { ...result,
    ...(planetaryFailure ? { protectedPlanetaryV1: true as const } : {}),
    ...(reserveHuntIntakeHasProofV1(value) || reserveCaptureIntakeHasProofV2(value) ? { protectedReserveCaptureIntakeV1: true as const } : {}),
    ...(isRecord(value) && (value.biomaskCampaignV2 !== undefined ||
      isRecord(value.reserveCaptureExpeditionV2) && (value.reserveCaptureExpeditionV2.biomaskV3 !== undefined ||
        value.reserveCaptureExpeditionV2.biomaskReconciliationV4 !== undefined) ||
      isRecord(value.spaceBoardingResumeV4) && isRecord(value.spaceBoardingResumeV4.configuration) &&
        value.spaceBoardingResumeV4.configuration.biomaskFlightV2 !== undefined) ? { protectedBiomaskCampaignV2: true as const } : {}) };
}

function inspectSavePayloadContent(value: unknown, planetaryFailure: SaveImportParseResult | null): SaveImportParseResult {
  if (!isRecord(value)) return { save: null, failure: "invalid-save" };
  if (value.version !== undefined &&
      (!Number.isInteger(value.version) || Number(value.version) < 0)) {
    return { save: null, failure: "invalid-save",
      ...(value.supportFacilitiesV2 === undefined ? {} : { protectedSupportFacilitiesV2: true as const }),
      ...(value.fieldSupplyV3 === undefined ? {} : { protectedFieldSupplyV3: true as const }) };
  }
  if (Number(value.version) > SAVE_VERSION) {
    return { save: null, failure: "future-version",
      ...(value.supportFacilitiesV2 === undefined ? {} : { protectedSupportFacilitiesV2: true as const }),
      ...(value.fieldSupplyV3 === undefined ? {} : { protectedFieldSupplyV3: true as const }) };
  }
  if (value.supportFacilitiesV2 !== undefined) {
    const raw = value.supportFacilitiesV2;
    if (isRecord(raw) && Number.isInteger(raw.version) && Number(raw.version) > 2) {
      return { save: null, failure: "future-version", protectedSupportFacilitiesV2: true };
    }
    if (typeof value.createdAt !== "string" || validIsoDate(value.createdAt, "") !== value.createdAt ||
        !isHuntSupportFacilitiesV2(raw, value.createdAt)) {
      return { save: null, failure: "invalid-save", protectedSupportFacilitiesV2: true };
    }
  }
  if (value.fieldSupplyV3 !== undefined) {
    const raw = value.fieldSupplyV3;
    if (isRecord(raw) && Number.isInteger(raw.version) && Number(raw.version) > 3) {
      return { save: null, failure: "future-version", protectedFieldSupplyV3: true };
    }
    if (typeof value.createdAt !== "string" || validIsoDate(value.createdAt, "") !== value.createdAt ||
        !isFieldSupplyV3(raw, value.createdAt)) {
      return { save: null, failure: "invalid-save", protectedFieldSupplyV3: true };
    }
  }
  if (value.biomaskCampaignV2 !== undefined) {
    const raw = value.biomaskCampaignV2;
    if (isRecord(raw) && Number.isInteger(raw.version) && Number(raw.version) > 2)
      return { save: null, failure: "future-version", protectedBiomaskCampaignV2: true };
    if (typeof value.createdAt !== "string" || validIsoDate(value.createdAt, "") !== value.createdAt ||
        !isBiomaskCampaignV2(raw, value.createdAt))
      return { save: null, failure: "invalid-save", protectedBiomaskCampaignV2: true };
  }
  const hostedBiomaskIssueV3 = reserveCaptureBiomaskSaveIssueV3(value) ?? boardingBiomaskSaveIssueV3(value);
  if (hostedBiomaskIssueV3) return { save: null, failure: hostedBiomaskIssueV3, protectedBiomaskCampaignV2: true };
  const medical = inspectPlayerProstheticsV1(value.prostheticsV1, typeof value.createdAt === "string" ? value.createdAt : "");
  if (medical.status === "future") return { save: null, failure: "future-version" };
  if (medical.status === "invalid" || medical.status === "foreign") return { save: null, failure: "invalid-save" };
  const tutorial = inspectTrophyTutorialV6(value.trophyTutorialV6, typeof value.createdAt === "string" ? value.createdAt : "");
  if (tutorial.status === "future") return { save: null, failure: "future-version" };
  if (tutorial.status === "invalid") return { save: null, failure: "invalid-save" };
  const castle = value.wolfCastle == null ? { status: 'absent' as const, state: null }
    : inspectWolfCastleVisit(value.wolfCastle, typeof value.createdAt === "string" ? value.createdAt : "");
  const arrival = inspectPlanetArrival(value.planetArrival, typeof value.createdAt === "string" ? value.createdAt : "");
  const arrivalRun = inspectPlanetArrivalRun(value.planetArrivalRun, arrival.state);
  const expedition = inspectExpeditionRoster(value.expeditionRoster, typeof value.createdAt === 'string' ? value.createdAt : '');
  if (isFutureShipAppearance(value.shipAppearance) || isFuturePlayerAnchorage(value.playerAnchorage)) return { save: null, failure: "future-version" };
  const shipEnergy = inspectShipInsertionEnergy(value.shipInsertionEnergy, typeof value.createdAt === 'string' ? value.createdAt : '');
  const mobility = inspectMobilityLedger(value.mobilityV1, typeof value.createdAt === "string" ? value.createdAt : "");
  const mounts = inspectMountsV153(value.mountsV153, typeof value.createdAt === "string" ? value.createdAt : "");
  const mountRides = inspectMountRidesV156(value.mountRidesV156, typeof value.createdAt === "string" ? value.createdAt : "", mounts.state);
  const cradle = inspectBuriedCradleCampaign(value.buriedCradle, typeof value.createdAt === 'string' ? value.createdAt : '');
  const residence = inspectCompanionResidence(value.companionResidence, typeof value.createdAt === 'string' ? value.createdAt : '');
  const incidents = inspectClanShipIncidents(value.clanShipIncidents, typeof value.createdAt === 'string' ? value.createdAt : '');
  const trophyHearing = inspectClanShipTrophyHearing(value.clanShipTrophyHearing, typeof value.createdAt === 'string' ? value.createdAt : '');
  const returnEscort = inspectClanShipReturnEscort(value.clanShipReturnEscort, typeof value.createdAt === 'string' ? value.createdAt : '');
  const elderPassage = inspectElderPassageJudgment(value.elderPassageJudgmentV168, typeof value.createdAt === 'string' ? value.createdAt : '');
  const owner = typeof value.createdAt === "string" ? value.createdAt : "";
  const elderMentoring = inspectElderMentoring(value.elderMentoringV168, owner);
  const elderAssembly = inspectElderAssembly(value.elderAssemblyV168, owner);
  const elderWorkshop = inspectElderWorkshopV172(value.elderWorkshopV172, owner);
  const bloodedTemple = inspectBloodedTempleV174(value.bloodedTempleV174, owner);
  const eliteRecognition = inspectEliteRecognition(value.eliteRecognitionV174, owner);
  const eliteMastery = inspectEliteMastery(value.eliteMasteryV170, owner);
  const hullProject = inspectClanHullProject(value.clanHullProjectV171, owner);
  const quatza = inspectQuatzaRij(value.quatzaRij, owner);
  for (const inspection of [castle, arrival, arrivalRun, expedition, shipEnergy, cradle, residence, incidents, trophyHearing, returnEscort, mobility, mounts, mountRides, elderPassage, elderMentoring, elderAssembly, elderWorkshop, bloodedTemple, eliteMastery, eliteRecognition, hullProject, quatza]) {
    if (inspection.status === "future-version" || inspection.status === "invalid-save") {
      return { save: null, failure: inspection.status };
    }
  }
  if (!clanHullProjectMatchesOwnedHull(hullProject.state, value.shipAcquisitionV89, owner)) {
    return { save: null, failure: "invalid-save" };
  }
  if (elderAssembly.state && (!elderMentoring.state?.resolved || !elderPassage.state?.resolved)) {
    return { save: null, failure: "invalid-save" };
  }
  if (!expeditionCrewMatchesCabins(value as unknown as SaveGame)) return { save: null, failure: "invalid-save" };
  if (residence.state && (!isRecord(value.missionProgress) || !isRecord(value.profile) ||
      !evaluateCompanionResidenceCampaign(residence.state, value as unknown as SaveGame).allowed)) {
    return { save: null, failure: 'invalid-save' };
  }
  if (incidents.state && !evaluateClanShipIncidentsCampaign(incidents.state, value as unknown as SaveGame).allowed) {
    return { save: null, failure: 'invalid-save' };
  }
  if (trophyHearing.state && !evaluateClanShipTrophyHearingCampaign(trophyHearing.state, value as unknown as SaveGame).allowed) {
    return { save: null, failure: 'invalid-save' };
  }
  if (returnEscort.state && !evaluateClanShipReturnEscortCampaign(returnEscort.state, value as unknown as SaveGame).allowed) {
    return { save: null, failure: 'invalid-save' };
  }
  if (cradle.state && (!evaluateClanShipAccess(value as unknown as Pick<SaveGame, 'prologue'>).allowed ||
      !isRecord(value.missionProgress) || MISSIONS.some(mission => {
        const progress = (value.missionProgress as Record<string, unknown>)[mission.id];
        return !isRecord(progress) || progress.status !== 'completed';
      }))) return { save: null, failure: 'invalid-save' };
  if (cradle.state && ['active', 'suspended'].includes(cradle.state.status) && (arrival.state ||
      castle.state && castle.state.status !== 'departed' ||
      isRecord(value.clanShipDocking) && value.clanShipDocking.status !== 'free-flight')) {
    return { save: null, failure: 'invalid-save' };
  }
  if (mobility.state && !evaluateClanShipAccess(value as unknown as Pick<SaveGame, "prologue">).allowed)
    return { save: null, failure: "invalid-save" };
  if (arrival.state?.insertion?.shipCloak && !hasShipInsertionDebit(shipEnergy.state, arrival.state.ownerCreatedAt,
      arrival.state.runId, arrival.state.personalShipId)) return { save: null, failure: 'invalid-save' };
  if (((expedition.state?.members.length ?? 0) > 0 || (shipEnergy.state?.hulls.length ?? 0) > 0 || arrival.state?.insertion?.method === 'ship' ||
       arrival.state?.insertion?.team === 'triad') &&
      !evaluateClanShipAccess(value as unknown as Pick<SaveGame, 'prologue'>).allowed) return { save: null, failure: 'invalid-save' };
  if (arrival.state?.insertion?.team === 'triad' && !expeditionTrioReady(expedition.state,
      arrival.state.ownerCreatedAt, arrival.state.personalShipId, arrival.state.insertion) &&
      !expeditionInsertionContinuityV4(expedition.state, arrival.state.ownerCreatedAt,
        arrival.state.personalShipId, arrival.state.insertion, arrival.state)) return { save: null, failure: 'invalid-save' };
  if (arrival.state) {
    const progress = isRecord(value.missionProgress) ? value.missionProgress[arrival.state.missionId] : null;
    if (!isRecord(progress) || progress.status === "locked" || progress.attempts !== arrival.state.encounterRun ||
        (arrivalRun.state?.difficultyId === "elder" && !value.storyCompleted)) return { save: null, failure: "invalid-save" };
  }
  // A completed old arrival can remain as history when the hunter later walks
  // off the rescue cutter. The complete rescue proof is checked below.
  const completedArrivalBeforeRescue = arrival.state?.status === "complete" &&
    isRecord(value.clanShipDocking) && isRecord(value.clanShipDocking.arrival) &&
    value.clanShipDocking.arrival.kind === "rescue-cutter";
  if ((castle.state && castle.state.status !== "departed" && arrival.state) ||
      ((castle.state && castle.state.status !== "departed" || arrival.state && !completedArrivalBeforeRescue) &&
       isRecord(value.clanShipDocking) && value.clanShipDocking.status !== "free-flight")) {
    return { save: null, failure: "invalid-save" };
  }
  if (value.clanShipDocking !== undefined && value.clanShipDocking !== null) {
    const docking = inspectClanShipDocking(value.clanShipDocking, typeof value.createdAt === "string" ? value.createdAt : "");
    if (docking.status === "future-version" || docking.status === "invalid-save") {
      return { save: null, failure: docking.status };
    }
  }
  if (value.clanShipOperations !== undefined && value.clanShipOperations !== null) {
    const operations = inspectClanShipOperations(value.clanShipOperations, typeof value.createdAt === "string" ? value.createdAt : "");
    if (operations.status === "future-version" || operations.status === "invalid-save") {
      return { save: null, failure: operations.status };
    }
    if (operations.state && !evaluateClanShipOperationsCampaign(operations.state, value).allowed) {
      return { save: null, failure: "invalid-save" };
    }
  }
  // Preserve incompatible inspection bytes instead of silently clearing a
  // player's checkpoint during import, archive export or account transfer.
  // A newer or cross-owner gauntlet receipt cannot be silently dropped during import/export.
  if (isRecord(value.customizationV146) && Number(value.customizationV146.version) > 1)
    return { save: null, failure: "future-version" };
  const m037 = inspectConquestR2M037(value.warConquestR2M037, owner);
  if (m037.status === "future-version" || m037.status === "invalid-save") return { save: null, failure: m037.status };
  const m035 = inspectWarNarrativeR2M035(value.warNarrativeR2M035, owner);
  if (m035.status === "future-version" || m035.status === "invalid-save") return { save: null, failure: m035.status };
  // V147 trophy usages hold the exchange ledger: a newer format is never dropped silently.
  if (isFutureTrophyUsagesV147(value.trophyUsagesV147)) return { save: null, failure: "future-version" };
  if (isFutureHuntingHoundsV147(value.houndsV147))
    return { save: null, failure: "future-version" };
  if (invalidHoundHarnessReceiptV18(value.houndsV147))
    return { save: null, failure: "invalid-save" };
  // V147: a newer or unreadable tribunal record is refused, never silently cleared.
  // V168 trial archives are owned by the pilot branch until the canonical rites exist.
  // Refuse to replace them with a campaign that cannot read those receipts.
  if (isRecord(value.profile) && value.profile.rankTrialsV168 != null)
    return { save: null, failure: "future-version" };
  const honorStatusV169 = honorSourcesStatusV169(value.honorSourcesV169);
  if (honorStatusV169 === "future-version") return { save: null, failure: "future-version" };
  if (honorStatusV169 === "invalid") return { save: null, failure: "invalid-save", protectedHonorLedger: true };
  const tribunalStatusV147 = tribunalVersionStatusV147(value.tribunalV147);
  if (tribunalStatusV147 === "future-version") return { save: null, failure: "future-version" };
  if (tribunalStatusV147 === "invalid") return { save: null, failure: "invalid-save" };
  if (value.gauntletV134 !== undefined && value.gauntletV134 !== null) {
    if (isRecord(value.gauntletV134) && Number(value.gauntletV134.version) > 1)
      return { save:null, failure:"future-version" };
    if (typeof value.createdAt !== "string" ||
        !normalizeGauntletCampaignV134(value.gauntletV134,value.createdAt))
      return { save:null, failure:"invalid-save" };
  }
  if (value.residenceV149 !== undefined && value.residenceV149 !== null) {
    if (isFutureResidenceV149(value.residenceV149)) return { save: null, failure: "future-version" };
    if (!normalizeResidenceV149(value.residenceV149)) return { save: null, failure: "invalid-save" };
  }
  if (value.originV151 !== undefined && value.originV151 !== null) {
    if (isFutureOriginV151(value.originV151)) return { save: null, failure: "future-version" };
    if (!normalizeOriginV151(value.originV151)) return { save: null, failure: "invalid-save" };
  }
  if (value.residenceLifeV150 !== undefined && value.residenceLifeV150 !== null) {
    if (isFutureResidenceLifeV150(value.residenceLifeV150)) return { save: null, failure: "future-version" };
    if (!normalizeResidenceLifeV150(value.residenceLifeV150)) return { save: null, failure: "invalid-save" };
  }
  if (value.residenceScenesV154 !== undefined && value.residenceScenesV154 !== null) {
    if (isFutureResidenceScenesV154(value.residenceScenesV154)) return { save: null, failure: "future-version" };
    if (!normalizeResidenceScenesV154(value.residenceScenesV154)) return { save: null, failure: "invalid-save" };
  }
  if (value.pathObjectsV158 !== undefined && value.pathObjectsV158 !== null) {
    if (isFuturePathObjectsV158(value.pathObjectsV158)) return { save: null, failure: "future-version" };
    if (!normalizePathObjectsV158(value.pathObjectsV158)) return { save: null, failure: "invalid-save" };
  }
  if (value.heritageV152 !== undefined && value.heritageV152 !== null) {
    if (isFutureHeritageV152(value.heritageV152)) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !normalizeHeritageV152(value.heritageV152, value.createdAt)) return { save: null, failure: "invalid-save" };
  }
  if (value.hardcoreV155 !== undefined && value.hardcoreV155 !== null) {
    if (isFutureHardcoreV155(value.hardcoreV155)) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !normalizeHardcoreV155(value.hardcoreV155, value.createdAt)) return { save: null, failure: "invalid-save" };
  }
  if (value.exileFinaleV1 !== undefined && value.exileFinaleV1 !== null) {
    if (isFutureExileFinaleV1(value.exileFinaleV1)) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !normalizeExileFinaleV1(value.exileFinaleV1, value.createdAt)) return { save: null, failure: "invalid-save" };
  }
  if (value.blackGodV162 !== undefined && value.blackGodV162 !== null) {
    if (isFutureBlackGodV162(value.blackGodV162)) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !normalizeBlackGodV162(value.blackGodV162, value.createdAt)) return { save: null, failure: "invalid-save" };
  }
  const lifePaths = inspectLifePathsV1(value.lifePathsV1, typeof value.createdAt === "string" ? value.createdAt : "");
  if (lifePaths.status === "future-version" || lifePaths.status === "invalid-save") return { save: null, failure: lifePaths.status };
  const apprentices = inspectApprenticeMentorshipV2(value.apprenticeMentorshipV2, typeof value.createdAt === "string" ? value.createdAt : "");
  if (apprentices.status === "future-version" || apprentices.status === "invalid-save") return { save: null, failure: apprentices.status };
  const predation = inspectBadBloodPredationV2(value.badBloodPredationV2, typeof value.createdAt === "string" ? value.createdAt : "");
  if (predation.status === "future-version" || predation.status === "invalid-save") return { save: null, failure: predation.status };
  const nativePredation = inspectBadBloodNativeV3(value.badBloodNativeV3, typeof value.createdAt === "string" ? value.createdAt : "");
  if (nativePredation.status === "future-version" || nativePredation.status === "invalid-save") return { save: null, failure: nativePredation.status };
  const enforcerPursuit = inspectEnforcerPursuitV5(value.enforcerPursuitV5, typeof value.createdAt === "string" ? value.createdAt : "");
  if (enforcerPursuit.status === "future-version" || enforcerPursuit.status === "invalid-save") return { save: null, failure: enforcerPursuit.status };
  if (!lifeActivitiesCompatibleV2(value as unknown as SaveGame) || !predationJusticeConsistentV2(value as unknown as SaveGame) ||
      !nativePredationJusticeConsistentV3(value as unknown as SaveGame) || !enforcerPursuitJusticeConsistentV5(value as unknown as SaveGame) ||
      !apprenticeTrialCampaignConsistencyV5(value as unknown as SaveGame).allowed)
    return { save: null, failure: "invalid-save" };
  if (lifePaths.state?.retirement) {
    const testament = normalizeHeritageV152(value.heritageV152, String(value.createdAt))?.testament;
    if (!testament || testament.trigger !== "elder-retirement" || testament.id !== lifePaths.state.retirement.testamentId ||
        Date.parse(lifePaths.state.retirement.at) < Date.parse(testament.sealedAt))
      return { save: null, failure: "invalid-save" };
  }
  // A newer or foreign route log cannot be silently dropped during import/export.
  if (value.spaceRoutesV159 !== undefined && value.spaceRoutesV159 !== null) {
    const routes = inspectSpaceRoutesV159(value.spaceRoutesV159, typeof value.createdAt === "string" ? value.createdAt : "");
    if (routes.status === "future-version" || routes.status === "invalid-save") return { save: null, failure: routes.status };
  }
  const boardingJournal = inspectShipBoardingJournalV2(value.spaceBoardingJournalV2,
    typeof value.createdAt === "string" ? value.createdAt : "");
  if (boardingJournal.status === "future-version" || boardingJournal.status === "invalid-save") {
    return { save: null, failure: boardingJournal.status };
  }
  const boardingResume = inspectShipBoardingResumeV4(value.spaceBoardingResumeV4,
    typeof value.createdAt === "string" ? value.createdAt : "");
  if (boardingResume.status === "future-version" || boardingResume.status === "invalid-save") {
    return { save: null, failure: boardingResume.status };
  }
  const campaignOwner = typeof value.createdAt === "string" ? value.createdAt : "";
  // An active, foreign or newer Amengi journal must never disappear silently.
  if (value.amengiCampaignV1 !== undefined) {
    if (isRecord(value.amengiCampaignV1) && Number(value.amengiCampaignV1.version) > 1)
      return { save: null, failure: "future-version" };
    if (!normalizeAmengiCampaignProgressV1(value.amengiCampaignV1, campaignOwner))
      return { save: null, failure: "invalid-save" };
  }
  if (value.pitCareer !== undefined) {
    if (isRecord(value.pitCareer) && Number(value.pitCareer.version) > 1) return { save: null, failure: "future-version" };
    if (!isPitCareerProgress(value.pitCareer, campaignOwner)) return { save: null, failure: "invalid-save" };
  }
  const firstInterstellar = inspectFirstInterstellarV173(value.firstInterstellarV173, campaignOwner);
  if (firstInterstellar.status === "future-version")
    return { save: null, failure: "future-version" };
  if (firstInterstellar.status === "invalid")
    return { save: null, failure: "invalid-save" };
  const earth = inspectEarthOkavangoV171(value.earthV171, campaignOwner);
  if (earth.status === "future-version") return { save: null, failure: "future-version" };
  if (earth.status === "invalid") return { save: null, failure: "invalid-save" };
  if (value.mimicryProfileV276 !== undefined && value.mimicryProfileV276 !== null) {
    const mimicry = inspectMimicryProfileV276(value.mimicryProfileV276, { owner: campaignOwner,
      availableClipIds: availableMimicryClipsV275(mimicryCapturedGoalsV276(null, earth.state, campaignOwner)).map(clip => clip.id) });
    if (mimicry.status === "future-version") return { save: null, failure: "future-version" };
    if (mimicry.status !== "valid") return { save: null, failure: "invalid-save" };
  }
  // V160 : un registre de mini-arcs plus récent ou d'un autre propriétaire n'est jamais effacé à l'import.
  if (value.minorArcsV160 !== undefined && value.minorArcsV160 !== null) {
    const arcs = inspectMinorArcsV160(value.minorArcsV160, typeof value.createdAt === "string" ? value.createdAt : "");
    if (arcs.status === "future") return { save: null, failure: "future-version" };
    if (arcs.status !== "valid") return { save: null, failure: "invalid-save" };
  }
  // V163 : un registre Queen Hunt futur ou étranger est refusé, jamais effacé.
  if (value.queenHuntV163 !== undefined && value.queenHuntV163 !== null) {
    if (isRecord(value.queenHuntV163) && Number(value.queenHuntV163.version) > QUEEN_HUNT_VERSION_V163)
      return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" ||
        inspectQueenHuntV163(value.queenHuntV163, value.createdAt).status !== "valid")
      return { save: null, failure: "invalid-save" };
  }
  // V165 : une version future ou une forme invalide du Warp est refusée, jamais effacée.
  if (value.warpEpochsV165 !== undefined && value.warpEpochsV165 !== null) {
    const warp = inspectWarpEpochsV165(value.warpEpochsV165, typeof value.createdAt === "string" ? value.createdAt : "");
    if (warp.status === "future-version" || warp.status === "invalid-save") return { save: null, failure: warp.status };
  }
  if (value.shipPreparationV88 !== undefined && value.shipPreparationV88 !== null) {
    const raw = value.shipPreparationV88;
    if (isRecord(raw) && Number(raw.version) > 1) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)) || !normalizeShipPreparationV88(raw, value.createdAt)) {
      return { save: null, failure: "invalid-save" };
    }
  }
  // Refuse incompatible shipyard checkpoints instead of clearing their work
  // during local import, complete archive export or account synchronization.
  // V164 : un dossier Tantalus plus récent ou étranger n'est jamais remplacé par un dossier vide.
  {
    const status = inspectTantalusLedgerV164(value.tantalusV164, value.createdAt);
    if (status === "future-version") return { save: null, failure: "future-version" };
    if (status === "invalid") return { save: null, failure: "invalid-save" };
  }
  if (value.shipAcquisitionV89 !== undefined && value.shipAcquisitionV89 !== null) {
    const raw = value.shipAcquisitionV89;
    if (isRecord(raw) && Number(raw.version) > 1) return { save: null, failure: "future-version" };
    if (typeof value.createdAt !== "string" || !Number.isFinite(Date.parse(value.createdAt)) || !normalizeShipAcquisitionV89(raw, value.createdAt)) {
      return { save: null, failure: "invalid-save" };
    }
  }
  if(isRecord(value.homeworld)){
    if(value.homeworld.arrivalRecoveryV111!==undefined){
      const raw=value.homeworld.arrivalRecoveryV111;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const recovery=normalizeHomeworldArrivalRecoveryV111(raw);
      if(!recovery||recovery.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
    }
    if(value.homeworld.archiveContinuationV111!==undefined){
      const raw=value.homeworld.archiveContinuationV111;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const continuation=normalizeHomeworldArchiveContinuationV111(raw,value.homeworld.archivePlaqueV109);
      if(!continuation||continuation.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(continuation.receipt){
        if(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port'))return {save:null,failure:'invalid-save'};
        if(archiveContinuationActiveV111(continuation)){
          const ledgers=[normalizeHomeworldCartographyV104(value.homeworld.cartographyV104),normalizeHomeworldCartographyV105(value.homeworld.cartographyV105),normalizeHomeworldArchiveV106(value.homeworld.archiveV106),normalizeHomeworldArchiveComparisonV107(value.homeworld.archiveComparisonV107),normalizeHomeworldCargoV108(value.homeworld.cargoV108)];
          if(ledgers.some(ledger=>ledger?.receipt&&!['offer','completed'].includes(ledger.receipt.phase)))return {save:null,failure:'invalid-save'};
        }
        const study=continuation.receipt.study?.receipt;
        if(study&&(study.carrier||study.phase==='working'||study.phase==='return')){
          const location=value.homeworld.locationV77,status=inspectHomeworldCheckpointV77(location);
          if(status==='future-version')return {save:null,failure:'future-version'};
          if(status!=='valid'||!isRecord(location)||!isRecord(location.exterior)||location.ownerCreatedAt!==value.createdAt||location.levelId!=='0'||location.interiorId!==null||typeof location.exterior.x!=='number'||typeof location.exterior.y!=='number'||Math.hypot(location.exterior.x-study.last.x,location.exterior.y-study.last.y)>.001)return {save:null,failure:'invalid-save'};
        }
      }
    }
    if(value.homeworld.archivePlaqueV109!==undefined){
      const raw=value.homeworld.archivePlaqueV109;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldArchivePlaqueV109(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt){
        if(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port'))return {save:null,failure:'invalid-save'};
        if(!['offer','completed'].includes(ledger.receipt.phase)){
          const a=normalizeHomeworldCartographyV104(value.homeworld.cartographyV104),b=normalizeHomeworldCartographyV105(value.homeworld.cartographyV105);
          const c=normalizeHomeworldArchiveV106(value.homeworld.archiveV106),d=normalizeHomeworldArchiveComparisonV107(value.homeworld.archiveComparisonV107),e=normalizeHomeworldCargoV108(value.homeworld.cargoV108);
          if([a,b,c,d,e].some(l=>l?.receipt&&l.receipt.phase!=='completed'))return {save:null,failure:'invalid-save'};
        }
        if(ledger.receipt.carrier||ledger.receipt.phase==='working'||ledger.receipt.phase==='return'){
          const location=value.homeworld.locationV77,status=inspectHomeworldCheckpointV77(location);
          if(status==='future-version')return {save:null,failure:'future-version'};
          if(status!=='valid'||!isRecord(location)||!isRecord(location.exterior)||location.ownerCreatedAt!==value.createdAt||location.levelId!=='0'||location.interiorId!==null||typeof location.exterior.x!=='number'||typeof location.exterior.y!=='number'||Math.hypot(location.exterior.x-ledger.receipt.last.x,location.exterior.y-ledger.receipt.last.y)>.001)return {save:null,failure:'invalid-save'};
        }
      }
    }
    if(value.homeworld.cargoV108!==undefined){
      const raw=value.homeworld.cargoV108;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldCargoV108(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt){
        if(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port'))return {save:null,failure:'invalid-save'};
        if(ledger.receipt.phase!=='completed'){
          const a=normalizeHomeworldCartographyV104(value.homeworld.cartographyV104),b=normalizeHomeworldCartographyV105(value.homeworld.cartographyV105);
          const c=normalizeHomeworldArchiveV106(value.homeworld.archiveV106),d=normalizeHomeworldArchiveComparisonV107(value.homeworld.archiveComparisonV107);
          if(a?.receipt&&a.receipt.phase!=='completed'||b?.receipt&&b.receipt.phase!=='completed'||c?.receipt&&c.receipt.phase!=='completed'||d?.receipt&&d.receipt.phase!=='completed')return {save:null,failure:'invalid-save'};
        }
        if(ledger.receipt.carrier){
          const location=value.homeworld.locationV77,status=inspectHomeworldCheckpointV77(location);
          if(status==='future-version')return {save:null,failure:'future-version'};
          if(status!=='valid'||!isRecord(location)||!isRecord(location.exterior)||location.ownerCreatedAt!==value.createdAt||location.levelId!=='0'||location.interiorId!==null||typeof location.exterior.x!=='number'||typeof location.exterior.y!=='number'||Math.hypot(location.exterior.x-ledger.receipt.last.x,location.exterior.y-ledger.receipt.last.y)>.001)return {save:null,failure:'invalid-save'};
        }
      }
    }
    if(value.homeworld.archiveComparisonV107!==undefined){
      const raw=value.homeworld.archiveComparisonV107;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldArchiveComparisonV107(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt){
        const deposited=normalizeHomeworldArchiveV106(value.homeworld.archiveV106);
        if(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port')||!deposited?.receipt||deposited.ownerCreatedAt!==value.createdAt||deposited.receipt.phase!=='completed')return {save:null,failure:'invalid-save'};
        if(ledger.receipt.phase!=='completed'){
          const a=normalizeHomeworldCartographyV104(value.homeworld.cartographyV104),b=normalizeHomeworldCartographyV105(value.homeworld.cartographyV105);
          if(a?.receipt&&a.receipt.phase!=='completed'||b?.receipt&&b.receipt.phase!=='completed')return {save:null,failure:'invalid-save'};
        }
        if(ledger.receipt.evidence.place==='carried'){
          const location=value.homeworld.locationV77,status=inspectHomeworldCheckpointV77(location);
          if(status==='future-version')return {save:null,failure:'future-version'};
          if(status!=='valid'||!isRecord(location)||!isRecord(location.exterior)||location.ownerCreatedAt!==value.createdAt||location.levelId!=='0'||location.interiorId!==null||typeof location.exterior.x!=='number'||typeof location.exterior.y!=='number'||Math.hypot(location.exterior.x-ledger.receipt.last.x,location.exterior.y-ledger.receipt.last.y)>.001)return {save:null,failure:'invalid-save'};
        }
      }
    }
    if(value.homeworld.archiveV106!==undefined){
      const raw=value.homeworld.archiveV106;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldArchiveV106(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt){
        if(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port'))return {save:null,failure:'invalid-save'};
        if(ledger.receipt.phase!=='completed'){
          const a=normalizeHomeworldCartographyV104(value.homeworld.cartographyV104),b=normalizeHomeworldCartographyV105(value.homeworld.cartographyV105);
          if(a?.receipt&&a.receipt.phase!=='completed'||b?.receipt&&b.receipt.phase!=='completed')return {save:null,failure:'invalid-save'};
        }
        if(ledger.receipt.carrier){
          const location=value.homeworld.locationV77;
          if(!isRecord(location)||!isRecord(location.exterior)||location.levelId!=='0'||location.interiorId!==null||typeof location.exterior.x!=='number'||typeof location.exterior.y!=='number'||!Number.isFinite(location.exterior.x)||!Number.isFinite(location.exterior.y)||Math.hypot(Number(location.exterior.x)-ledger.receipt.last.x,Number(location.exterior.y)-ledger.receipt.last.y)>.01)return {save:null,failure:'invalid-save'};
        }
      }
    }

    if(value.homeworld.cartographyV105!==undefined){
      const raw=value.homeworld.cartographyV105;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldCartographyV105(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt&&(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port')))return {save:null,failure:'invalid-save'};
      const legacy=normalizeHomeworldCartographyV104(value.homeworld.cartographyV104);
      if(ledger.receipt&&ledger.receipt.phase!=='completed'&&legacy?.receipt&&legacy.receipt.phase!=='completed')return {save:null,failure:'invalid-save'};
    }
    if(value.homeworld.cartographyV104!==undefined){
      const raw=value.homeworld.cartographyV104;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeHomeworldCartographyV104(raw);
      if(!ledger||ledger.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipt&&(!Array.isArray(value.homeworld.visitedDistrictIds)||!value.homeworld.visitedDistrictIds.includes('port')))return {save:null,failure:'invalid-save'};
    }
    // Optional additive ledger: reject present incompatible bytes rather than
    // discarding a player's dialogue choices during load/export/cloud sync.
    if(value.homeworld.bibleScenesV86!==undefined){
      const raw=value.homeworld.bibleScenesV86;
      if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:'future-version'};
      const ledger=normalizeBibleSceneLedgerV86(raw);
      if(!ledger||ledger.ownerSaveCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
      if(ledger.receipts.length&&!isRecord(value.profile))return {save:null,failure:'invalid-save'};
      if(ledger.receipts.length&&!homeworldCntlipEligibleV77({profile:value.profile as unknown as SaveGame['profile'],prologue:normalizeNurseryCampaign(value.prologue),homeworld:normalizeHomeworldProgress(value.homeworld)}))return {save:null,failure:'invalid-save'};
    }
    const locationStatus=inspectHomeworldCheckpointV77(value.homeworld.locationV77);
    if(locationStatus==='future-version'||locationStatus==='invalid-save')return {save:null,failure:locationStatus};
    if(isRecord(value.homeworld.locationV77)&&value.homeworld.locationV77.ownerCreatedAt!==value.createdAt)return {save:null,failure:'invalid-save'};
    if(value.homeworld.cntlipV77!==undefined){
      const raw=value.homeworld.cntlipV77;
      if(isRecord(raw)&&(Number(raw.version)>1||isRecord(raw.state)&&Number(raw.state.version)>1))return {save:null,failure:'future-version'};
      const ledger=normalizeCntlipLedgerV77(raw);
      if(!ledger)return {save:null,failure:'invalid-save'};
      if(ledger.invitedSiteIds.length>0&&(!isRecord(value.profile)||!homeworldCntlipEligibleV77({profile:value.profile as unknown as SaveGame['profile'],prologue:normalizeNurseryCampaign(value.prologue),homeworld:normalizeHomeworldProgress(value.homeworld)})))return {save:null,failure:'invalid-save'};
    }
  }
  // Homeworld evolves additively within the campaign version. A newer nested
  // schema must retain its original bytes, not normalize into an empty dossier.
  if (isRecord(value.homeworld) && (Number(value.homeworld.version) > 1 ||
      (isRecord(value.homeworld.mausoleum) && Number(value.homeworld.mausoleum.version) > 1) ||
      (isRecord(value.homeworld.inquiry) && Number(value.homeworld.inquiry.version) > 1) ||
      (isRecord(value.homeworld.sideStoryV66) && Number(value.homeworld.sideStoryV66.version) > 1) ||
      (isRecord(value.homeworld.npcMissionsV66) && Number(value.homeworld.npcMissionsV66.version) > 1) ||
      (isRecord(value.homeworld.contractsV68) && Number(value.homeworld.contractsV68.version) > 2))) {
    return { save: null, failure: "future-version" };
  }
  if (isRecord(value.prologue) && (Number(value.prologue.version) > 1 ||
      (isRecord(value.prologue.chronicle) && Number(value.prologue.chronicle.version) > 1) ||
      (isRecord(value.prologue.checkpoint) && Number(value.prologue.checkpoint.version) > 1))) {
    return { save: null, failure: "future-version" };
  }
  if (value.prologue !== undefined && value.prologue !== null && !normalizeNurseryCampaign(value.prologue)) {
    return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.youthTraining) && (Number(value.youthTraining.version) > 1 ||
      (isRecord(value.youthTraining.checkpoint) && Number(value.youthTraining.checkpoint.version) > 1))) {
    return { save: null, failure: "future-version" };
  }
  if (value.youthTraining !== undefined && value.youthTraining !== null && !normalizeYouthCampaign(value.youthTraining)) {
    return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.soloV66) && (Number(value.soloV66.version) > 1 ||
      (isRecord(value.soloV66.checkpoint) && Number(value.soloV66.checkpoint.version) > 1))) {
    return { save: null, failure: "future-version" };
  }
  if (isRecord(value.soloV67) && (Number(value.soloV67.version) > 1 ||
      (isRecord(value.soloV67.checkpoint) && Number(value.soloV67.checkpoint.version) > 1))) {
    return { save: null, failure: "future-version" };
  }
  if (isRecord(value.soloV68) && (Number(value.soloV68.version) > 1 ||
      isRecord(value.soloV68.checkpoint) && Number(value.soloV68.checkpoint.version) > 1) ||
      isRecord(value.homeworldRegionV68) && Number(value.homeworldRegionV68.version) > 1) return { save: null, failure: "future-version" };
  if (isRecord(value.soloV69) && (Number(value.soloV69.version) > 1 ||
      isRecord(value.soloV69.checkpoint) && Number(value.soloV69.checkpoint.version) > 1)) return { save: null, failure: "future-version" };
  if (isRecord(value.soloV70) && (Number(value.soloV70.version) > 1 ||
      isRecord(value.soloV70.checkpoint) && Number(value.soloV70.checkpoint.version) > 1)) return { save: null, failure: "future-version" };
  if (isRecord(value.soloV90) && (Number(value.soloV90.version) > 1 ||
      isRecord(value.soloV90.checkpoint) && Number(value.soloV90.checkpoint.version) > 1)) return { save: null, failure: "future-version" };
  if (!soloV67MatchesSave(value) || !soloV68MatchesSave(value) || !soloV69MatchesSave(value) || !soloV70MatchesSave(value) || !soloV90MatchesSave(value)) return { save: null, failure: "invalid-save" };
  if (value.parkedSpeeder != null && (!normalizeParkedSpeeder(value.parkedSpeeder) ||
      isRecord(value.homeworldRegionV68) && value.homeworldRegionV68.regionId === "luminous-marshes")) return { save: null, failure: "invalid-save" };
  if (value.homeworldRegionV68 !== undefined && value.homeworldRegionV68 !== null) {
    const region = normalizeHomeworldRegionV68(value.homeworldRegionV68);
    if (!region || !canEnterHomeworldRegionV68({ prologue: normalizeNurseryCampaign(value.prologue), homeworld: normalizeHomeworldProgress(value.homeworld),
        youthTraining: normalizeYouthCampaign(value.youthTraining), soloV66: normalizeSoloV66Campaign(value.soloV66),
        soloV67: normalizeSoloV67Campaign(value.soloV67), soloV68: normalizeSoloV68Campaign(value.soloV68) }, region.regionId).allowed ||
        value.homeworldPassageV67 !== undefined && value.homeworldPassageV67 !== null) return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.homeworldPassageV67) && Number(value.homeworldPassageV67.version) > 1) return { save: null, failure: "future-version" };
  if (value.homeworldPassageV67 !== undefined && value.homeworldPassageV67 !== null) {
    const passage = normalizeHomeworldPassageV67(value.homeworldPassageV67);
    if (!passage || !isRecord(value.homeworld) || !canEnterHomeworldPassageV67({
      prologue: normalizeNurseryCampaign(value.prologue), homeworld: normalizeHomeworldProgress(value.homeworld),
    }, passage.regionId).allowed) return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.gameReserveV66) && Number(value.gameReserveV66.version) > 6) return { save: null, failure: "future-version" };
  if (!gameReserveV66Supported(value.gameReserveV66) || value.gameReserveV66 && isRecord(value.prologue)) return { save: null, failure: "invalid-save" };
  if (isRecord(value.lastLooks) && Number(value.lastLooks.version) > 1) return { save: null, failure: "future-version" };
  if (value.lastLooks !== undefined && !isLastLooksLedger(value.lastLooks)) return { save: null, failure: "invalid-save" };
  if (isRecord(value.reserveHuntV1) && Number(value.reserveHuntV1.version) > 1) return { save: null, failure: "future-version" };
  if (reserveHuntIntakeFutureVersionV1(value)) return { save: null, failure: "future-version" };
  if (reserveCaptureIntakeFutureVersionV2(value)) return { save: null, failure: "future-version" };
  if (!reserveHuntIntakeSaveValidV1(value)) return { save: null, failure: "invalid-save" };
  if (!reserveCaptureIntakeSaveValidV2(value) || !reserveCaptureExpeditionSaveValidV2(value)) return { save: null, failure: "invalid-save" };
  if (value.reserveHuntV1 != null && !normalizeReserveHuntV1(value.reserveHuntV1, campaignOwner)) {
    return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.reserveSurvey) && Number(value.reserveSurvey.version) > 1) return { save: null, failure: "future-version" };
  if (value.reserveSurvey != null && !normalizeReserveSurvey(value.reserveSurvey, campaignOwner)) {
    return { save: null, failure: "invalid-save" };
  }
  if (!soloV66MatchesSave(value) || isRecord(value.homeworld) && (
      value.homeworld.sideStoryV66 !== undefined && !isHomeworldSideStoryV66State(value.homeworld.sideStoryV66) ||
      value.homeworld.npcMissionsV66 !== undefined && !isNpcMissionsV66(value.homeworld.npcMissionsV66) ||
      value.homeworld.contractsV68 !== undefined && !isHomeworldContractsV68(value.homeworld.contractsV68))) {
    return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.inventory) && value.inventory.harvestV112 !== undefined) {
    const raw=value.inventory.harvestV112;
    if(isRecord(raw)&&Number(raw.version)>1)return {save:null,failure:"future-version"};
    const harvest=normalizeHarvestInventoryV112(raw);
    if(!harvest || ((harvest.reinforcedTool || harvest.fieldToolServiceV1) &&
        (!Array.isArray(value.inventory.fieldToolIds) || !value.inventory.fieldToolIds.includes("flaying-tool"))))
      return {save:null,failure:"invalid-save"};
  }
  if (isRecord(value.inventory) && value.inventory.weaponCraftV1 !== undefined && !normalizeWeaponCraftV1(value.inventory.weaponCraftV1))
    return { save: null, failure: isRecord(value.inventory.weaponCraftV1) && Number(value.inventory.weaponCraftV1.version) > 1 ? "future-version" : "invalid-save" };
  // Partial fields inside a campaign are repairable. An arbitrary JSON object
  // is not a campaign and must never replace the player's existing progress.
  if (!isRecord(value.profile) || !isRecord(value.missionProgress)) {
    return { save: null, failure: "invalid-save" };
  }
  if (quatza.state && !quatzaCampaignMatchesSave(value as unknown as SaveGame)) {
    return { save: null, failure: "invalid-save" };
  }
  const selectedChildhood = isRecord(value.homeworld) ? value.homeworld.childhoodV175 : undefined;
  if (isRecord(selectedChildhood) && Number(selectedChildhood.version) > CHILDHOOD_LEDGER_VERSION_V175) return { save: null, failure: "future-version" };
  const selectedAdjutant = isRecord(value.homeworld) ? value.homeworld.adjutantM029 : undefined;
  if (isRecord(selectedAdjutant) && Number(selectedAdjutant.version) > 1) return { save: null, failure: "future-version" };
  if (planetaryFailure) return planetaryFailure;
  const save = normalizeSave(value);
  if (!tribunalEvidenceMatchesCampaignV147(save)) {
    return { save: null, failure: "invalid-save" };
  }
  if (isRecord(value.legacyFinaleR2) && Number(value.legacyFinaleR2.version) > 2) {
    return { save: null, failure: "future-version" };
  }
  if (!firstLessonMatchesSaveO6(save)) return { save: null, failure: "invalid-save" };
  if (value.legacyFinaleR2 != null && (!save.legacyFinaleR2 || !legacyFinaleMatchesSaveR2(save))) {
    return { save: null, failure: "invalid-save" };
  }
  const rawErrand = isRecord(value.homeworld) ? value.homeworld.youthCityErrandV172 : undefined;
  const errand = save.homeworld.youthCityErrandV172;
  if (isRecord(rawErrand) && (rawErrand.delivery !== undefined || rawErrand.guideM003 !== undefined ||
      rawErrand.encounterM003 !== undefined || rawErrand.hearthM003 !== undefined) &&
      (!errand || errand.ownerCreatedAt !== save.createdAt || save.prologue?.status !== "completed" ||
        save.prologue.checkpoint.cohortV172?.steps !== 7)) return { save: null, failure: "invalid-save" };
  const childhood = save.homeworld.childhoodV175;
  if (selectedChildhood !== undefined && (!childhood || childhood.ownerCreatedAt !== save.createdAt ||
      !hasChildhoodFoundationV175(save))) return { save: null, failure: "invalid-save" };
  const triadCity = isRecord(value.homeworld) ? value.homeworld.triadCityM016 : undefined;
  if (isRecord(triadCity) && Number(triadCity.version) > 1) return { save: null, failure: "future-version" };
  if (triadCityHasNewTempleOrderM016(value.prologue) && isRecord(triadCity) &&
      (triadCity.alternates !== undefined || triadCity.roster !== undefined)) return { save: null, failure: "invalid-save" };
  if (triadCity !== undefined && !triadCityMatchesSaveM016(save)) return { save: null, failure: "invalid-save" };
  const regionalLoop = isRecord(value.homeworld) ? value.homeworld.regionalLoopM014 : undefined;
  if (isFutureRegionalLoopM014(regionalLoop)) return { save: null, failure: "future-version" };
  if (regionalLoop !== undefined && (!save.homeworld.regionalLoopM014 || !regionalLoopMatchesSaveM014(save))) {
    return { save: null, failure: "invalid-save" };
  }
  const adjutant = save.homeworld.adjutantM029;
  const playedWarp = save.warpEpochsV165?.commonRouteR2;
  const prototypeLeadV9 = save.warpEpochsV165?.prototypeLeadV9;
  if (prototypeLeadV9 && shipReceiptV161(save).receipt?.instanceId !== prototypeLeadV9.hullInstanceId)
    return { save: null, failure: "invalid-save" };
  if (!warpPrototypeSearchCampaignMatchesV10(save)) return { save: null, failure: "invalid-save" };
  const verifiedWarp = !!playedWarp && !!warpCommonViewR2(playedWarp).installed;
  const chronicleWarp = save.prologue?.chronicle.evidence.some(proof => proof.id === "warp-module-quest") === true;
  if (playedWarp && (shipReceiptV161(save).receipt?.instanceId !== playedWarp.hullInstanceId ||
      adjutant?.phase !== "appointed")) return { save: null, failure: "invalid-save" };
  if (chronicleWarp !== verifiedWarp) return { save: null, failure: "invalid-save" };
  const elderReliefVerified = elderReliefRecorded(save);
  const seniorAssemblyChronicle = save.prologue?.chronicle;
  const ancientHearing = save.clanShipOperations?.ancientHearing;
  const ancientRecognitionVerified = ancientHearingRecognized(ancientHearing);
  if ((save.elderAssemblyV168?.generationHandover && !elderReliefVerified) ||
      (ancientHearing && ancientHearingNeedsNarrativeElder(ancientHearing) && !elderReliefVerified) ||
      !seniorRiteMatchesRecord(seniorAssemblyChronicle, "elder-recognition", elderReliefVerified) ||
      !seniorRiteMatchesRecord(seniorAssemblyChronicle, "ancient-recognition", ancientRecognitionVerified)) {
    return { save: null, failure: "invalid-save" };
  }
  if ((selectedAdjutant != null && (!adjutant || bloodedTemple.view.stage !== "complete")) ||
      !homeworldAdjutantMatchesSaveM029(save) ||
      !youthCampaignMatchesSave(value, {
        bloodingVerified: bloodedTemple.view.stage === "complete",
        cradleBriefed: cradle.state !== null,
        crownReturned: cradle.state?.crownDelivered === true,
        adjutantVerified: adjutant?.phase === "appointed",
        warpVerified: verifiedWarp,
        eliteRecognitionVerified: eliteRecognition.state?.recognized === true,
        elderReliefVerified,
        ancientRecognitionVerified,
      })) return { save: null, failure: "invalid-save" };
  if (m037.state && !conquestMatchesCampaignR2M037(save, m037.state)) return { save: null, failure: "invalid-save" };
  if (!continuationMatchesSaveO6(save) || !soloReturnMatchesSaveO6(save) || !firstShockMatchesSaveO6(save) ||
      !cohortRaceMatchesSaveO6(save) || !townBellMatchesSaveO6(save) || !townBellLocationsMatchO6(save) || !rivalRaceMatchesSaveO6(save) ||
      !littleTrailMatchesSaveO6(save) || !twilightReturnMatchesSaveO6(save) || !horizonsMatchSaveO6(save))
    return { save: null, failure: "invalid-save" };
  if (save.originV151?.trainingYardO6 && Object.keys(save.originV151.trainingYardO6.houses).some(houseId =>
      !save.residenceV149?.rights.includes(houseId))) return { save: null, failure: "invalid-save" };
  if (m035.state && !hasWarNarrativeCampaignR2M035(save)) return { save: null, failure: "invalid-save" };
  if (firstInterstellar.state && (shipReceiptV161(save).receipt?.instanceId !== firstInterstellar.state.hullInstanceId ||
      (save.spaceRoutesV159?.trip && firstInterstellarInFlightV173(firstInterstellar.state, campaignOwner))))
    return { save: null, failure: "invalid-save" };
  // R1E: a radio acknowledgement must not import fictitious clan recruits.
  // Crew can be reassigned or lost later: require historical recruitment and a
  // revision that existed, NOT current presence on the day of save import.
  const rescueReceipts = save.spaceRoutesV159?.rescueHomingLogR1E?.flatMap(entry =>
    entry.orders.flatMap(order => order.kind === "request-clan" ? [order.proof] : [])) ?? [];
  const sortieReceipts = save.spaceRoutesV159?.rescueSortieLogR1EB?.flatMap(entry =>
    entry.orders.flatMap(order => order.kind === "reserve" ? [order.proof] : [])) ?? [];
  const recoveryReceipts = save.spaceRoutesV159?.rescueRecoveryLogR1EH?.flatMap(entry =>
    entry.orders.flatMap(order => order.kind === 'reserve' ? [order.proof] : [])) ?? [];
  if (rescueReceipts.length || sortieReceipts.length || recoveryReceipts.length) {
    const crewArchive = inspectClanShipOperations(save.clanShipOperations, save.createdAt).state;
    if (!crewArchive || [...rescueReceipts, ...sortieReceipts, ...recoveryReceipts].some(proof =>
      proof.rosterRevision > crewArchive.revision ||
      proof.crewIds.some(id => !crewArchive.recruitedNpcIds.includes(id))))
      return { save: null, failure: "invalid-save" };
  }
  if (!spaceRescueCampaignMatchesR1EE(save) || !spaceRescueRecoveryCampaignMatchesR1EH(save))
    return { save: null, failure: "invalid-save" };
  const rescuePresence = activeSpaceRescuePresenceR1EF(save);
  const rescueTransport = currentSpaceRescueMissionR1EF(save)?.readout.transport;
  // An imported F2 contract may not bypass the hostile-contact admission that
  // protects the live command. The source leg is fixed throughout transport.
  if (rescueTransport && rescueTransport.phase !== 'closed' &&
      spaceRescueContactBlockedV1(save.spaceRoutesV159,
        {kind:'rescue-sortie',command:'transport-step'},
        {ownerCreatedAt:save.createdAt,ship:spacePersonalShipV159(save)}))
    return {save:null,failure:'invalid-save'};
  if (rescuePresence?.interventionActive) {
    const sourceHull = save.spaceRoutesV159?.trip?.distressR1C?.hullInstanceId;
    const ownedHull = shipReceiptV161(save).receipt;
    // The intervention cannot coexist with another physical visit or borrow a
    // catalogue hull. Historical, completed rescue logs keep their old proof.
    if (ownedHull?.instanceId !== sourceHull || ownedHull?.shipId !== save.spaceRoutesV159?.trip?.manifest.shipId ||
        save.clanShipDocking && save.clanShipDocking.status !== 'free-flight' ||
        save.planetArrival && save.planetArrival.status !== 'complete' || save.wolfCastle && save.wolfCastle.status !== 'departed' ||
        save.buriedCradle && ['active', 'suspended'].includes(save.buriedCradle.status))
      return { save: null, failure: "invalid-save" };
  }
  if (earth.state && !earthOkavangoHistoryMatchesV171(save, earth.state)) {
    return { save: null, failure: "invalid-save" };
  }
  const recordedBlooding = save.prologue?.chronicle.rites.some(rite => rite.id === "blooding-mark") === true;
  if (recordedBlooding !== (bloodedTemple.view.stage === "complete") ||
      (bloodedTemple.state && !templeHasFoundationV174(save))) {
    return { save: null, failure: "invalid-save" };
  }
  if (!eliteRecognitionMatchesSave(save)) return { save: null, failure: "invalid-save" };
  if (elderWorkshop.state && !hasElderWorkshopFoundationV172(save)) {
    return { save: null, failure: "invalid-save" };
  }
  return { save, failure: null };
}

/** Parse first, without writing anything; callers can confirm a valid import. */
export function parseSaveImport(serialized: string): SaveImportParseResult {
  if (typeof serialized !== "string") return { save: null, failure: "invalid-json" };
  if (serialized.length > SAVE_MAX_SERIALIZED_BYTES ||
      new TextEncoder().encode(serialized).byteLength > SAVE_MAX_SERIALIZED_BYTES) {
    return { save: null, failure: "too-large" };
  }
  let value: unknown;
  try {
    value = JSON.parse(serialized.replace(/^\uFEFF/, ""));
  } catch {
    return { save: null, failure: "invalid-json" };
  }
  if (isRecord(value) && value.format === SAVE_EXPORT_FORMAT) {
    if (value.exportVersion !== 1) return { save: null, failure: "future-version" };
    value = value.save;
  }
  return inspectSavePayload(value);
}

/** Portable campaign export. Active hunts and ship sidecars are separate. */
export function exportSave(save: SaveGame): string {
  const validated = inspectSavePayload(save);
  if (!validated.save) throw new Error("Cannot export an invalid campaign save");
  const serialized = JSON.stringify({
    format: SAVE_EXPORT_FORMAT,
    exportVersion: 1,
    exportedAt: new Date().toISOString(),
    save: validated.save,
  }, null, 2);
  if (!parseSaveImport(serialized).save) throw new Error("Campaign export exceeds its size budget");
  return serialized;
}

/** Read-only recovery: never erase corrupt or newer data during hydration. */
export function loadSaveWithStatus(
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveLoadResult {
  const fresh = (failure: SaveLoadFailure | null): SaveLoadResult => ({
    save: defaultSave(), loaded: false, source: "fresh", failure,
  });
  if (!storage) return fresh("storage-unavailable");
  let serialized: string | null;
  try {
    serialized = storage.getItem(key);
    observeCampaign(storage, key, serialized);
  } catch {
    return fresh("read-failed");
  }
  const primary = serialized === null ? null : parseSaveImport(serialized);
  if (primary?.save) return { save: primary.save, loaded: true, source: "primary", failure: null };
  // Falling back to an older backup on a downgraded client could silently roll
  // back a valid future campaign. Keep both files untouched instead.
  if (primary?.failure === "future-version") return fresh("future-version");
  if (primary?.protectedHonorLedger || primary?.protectedSupportFacilitiesV2 || primary?.protectedFieldSupplyV3 || primary?.protectedBiomaskCampaignV2 ||
      primary?.protectedReserveCaptureIntakeV1 || primary?.protectedPlanetaryV1) return fresh("invalid-save");
  try {
    const backup = storage.getItem(saveBackupKey(key));
    const recovered = backup === null ? null : parseSaveImport(backup).save;
    if (recovered) return { save: recovered, loaded: true, source: "backup", failure: "backup-recovered" };
  } catch {
    return fresh(serialized === null ? "read-failed" : "invalid-save");
  }
  return fresh(serialized === null ? null : "invalid-save");
}

export function loadSave(
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveGame {
  return loadSaveWithStatus(storage, key).save;
}

function isVoyageJournalSuccessor(
  previous: { actions: readonly unknown[] } | null | undefined,
  requested: { actions: readonly unknown[] } | null | undefined,
): boolean {
  const prefix = previous?.actions ?? [];
  return !!requested && requested.actions.length === prefix.length + 1 &&
    prefix.every((action, index) => JSON.stringify(action) === JSON.stringify(requested.actions[index]));
}

function persistCampaign(
  save: SaveGame,
  storage: Storage | null,
  key: string,
  replaceExisting: boolean,
  coopReward?: CampaignCoopGuestReward,
): SaveWriteResult {
  const validated = inspectSavePayload(save);
  const requested: SaveGame = {
    // Keep an invalid reserve reviewable in the refused result. Normalizing it
    // would either throw or erase stock before the caller can inspect the issue.
    ...(validated.save ?? (validated.protectedSupportFacilitiesV2 || validated.protectedFieldSupplyV3 || validated.protectedBiomaskCampaignV2 ||
      validated.protectedReserveCaptureIntakeV1 || validated.protectedPlanetaryV1 ? save : normalizeSave(save))),
    updatedAt: new Date().toISOString(),
  };
  const failed = (failure: SaveWriteFailure, retryable = requested): SaveWriteResult =>
    ({ save: retryable, persisted: false, failure });
  if (!validated.save) return failed("invalid-save");
  if (!storage) return failed("storage-unavailable");
  if (archiveTransferPending(storage)) return failed("protected-save");

  let previousSerialized: string | null;
  let previousPrimarySerialized: string | null;
  let previous: SaveGame | null = null;
  let honorBasis: SaveGame | null = null;
  try {
    previousSerialized = storage.getItem(key);
    previousPrimarySerialized = previousSerialized;
    const observed = observedCampaigns.get(storage);
    if (!replaceExisting && observed?.has(key) && observed.get(key) !== previousSerialized) {
      return failed("save-conflict");
    }
    if (previousSerialized !== null) {
      const parsed = parseSaveImport(previousSerialized);
      previous = parsed.save;
      if (!replaceExisting && !previous) {
        if (parsed.failure === "future-version" || parsed.protectedHonorLedger || parsed.protectedSupportFacilitiesV2 ||
            parsed.protectedFieldSupplyV3 || parsed.protectedBiomaskCampaignV2 || parsed.protectedReserveCaptureIntakeV1 || parsed.protectedPlanetaryV1) return failed("protected-save");
        const recovered = loadSaveWithStatus(storage, key);
        if (recovered.source !== "backup" || recovered.save.createdAt !== requested.createdAt) {
          return failed("protected-save");
        }
        previous = recovered.save;
        previousSerialized = JSON.stringify(previous);
      }
    }
    if (!replaceExisting && previous) {
      if (previous.createdAt !== requested.createdAt) return failed("save-conflict");
      if (!preservesFieldToolServiceV1(previous, requested)) return failed("save-conflict", previous);
      if (!warpPrototypeLeadWriteAllowedV9(previous, requested, mainMenuShipContextV81(previous, storage)))
        return failed("save-conflict", previous);
      if (!warpPrototypeSearchWriteAllowedV10(previous, requested, mainMenuShipContextV81(previous, storage)))
        return failed("save-conflict", previous);
      if (!chronologyArrivalClockSuccessorV8(previous.spaceRoutesV159, requested.spaceRoutesV159, previous.createdAt))
        return failed("save-conflict", previous);
      if (!companionDeathWriteAllowedV4(previous, requested)) return failed("save-conflict", previous);
      if (!keepsPlanetaryCampCargoV1(previous, requested)) return failed('save-conflict', previous);
      if (!keepsPlanetaryProgressV1(previous, requested)) return failed('save-conflict', previous);
      if (!exileFinaleWriteAllowedV1(previous, requested)) return failed("save-conflict", previous);
      if (!lifePathsSuccessorV1(previous, requested) || !retiredLifeWriteAllowedV1(previous, requested))
        return failed("save-conflict", previous);
      if (!apprenticeMentorshipSuccessorV2(previous, requested) || !badBloodPredationSuccessorV2(previous, requested) ||
          !badBloodNativeSuccessorV3(previous, requested) || !enforcerPursuitSuccessorV5(previous, requested) ||
          !lifeActivityWriteAllowedV2(previous, requested)) return failed("save-conflict", previous);
      if (!spaceRescuePlayerSuccessorR1EE(previous, requested)) return failed("save-conflict", previous);
      if (!spaceRescueClanVisitSuccessorR1E(previous, requested)) return failed("save-conflict", previous);
      if (!spaceRescueTransportSuccessorR1EG(previous, requested)) return failed("save-conflict", previous);
      if (!spaceRescueRecoverySuccessorR1EH(previous, requested, spaceRescueCrewProofR1E(previous)))
        return failed("save-conflict", previous);
      if (!isPlayerProstheticsSuccessorV1(previous.prostheticsV1, requested.prostheticsV1, previous.createdAt))
        return failed("save-conflict", previous);
      const medicalCostV1 = playerProstheticsNewInterventionCostV1(previous.prostheticsV1, requested.prostheticsV1, previous.createdAt);
      if (medicalCostV1 !== null && requested.profile.clanMarks !== previous.profile.clanMarks - medicalCostV1)
        return failed("save-conflict", previous);
      const previousSupport = previous.supportFacilitiesV2;
      const requestedSupport = requested.supportFacilitiesV2;
      if (previousSupport && (!requestedSupport || requestedSupport.revision < previousSupport.revision ||
          (requestedSupport.revision === previousSupport.revision &&
            JSON.stringify(requestedSupport) !== JSON.stringify(previousSupport)))) {
        return failed("save-conflict", previous);
      }
      const previousSupply = previous.fieldSupplyV3;
      const requestedSupply = requested.fieldSupplyV3;
      if (previousSupply && (!requestedSupply || requestedSupply.revision < previousSupply.revision ||
          (requestedSupply.revision === previousSupply.revision &&
            JSON.stringify(requestedSupply) !== JSON.stringify(previousSupply)))) {
        return failed("save-conflict", previous);
      }
      if (!isBiomaskCampaignSuccessorV2(previous.biomaskCampaignV2, requested.biomaskCampaignV2, previous.createdAt))
        return failed("save-conflict", previous);
      if (!boardingBiomaskSuccessorV3(previous, requested)) return failed('save-conflict', previous);
      const biomaskCostV2 = biomaskNewWorkshopCostV2(previous.biomaskCampaignV2, requested.biomaskCampaignV2, previous.createdAt);
      if (biomaskCostV2 !== null && requested.profile.clanMarks !== previous.profile.clanMarks - biomaskCostV2)
        return failed("save-conflict", previous);
      if (previous.prologue?.ceremonyM006 !== requested.prologue?.ceremonyM006 ||
          previous.prologue?.templeTriadFirstM017 !== requested.prologue?.templeTriadFirstM017) return failed("save-conflict", previous);
      // This receipt ledger belongs to the confirmed campaign write. Refuse a
      // stale copy before it can lose points or convert them into a rank.
      // Only a verified step in THE PIT can extend this ledger before settlement.
      honorBasis = pitCareerWriteBasis(previous, requested);
      if (!honorBasis || JSON.stringify(honorBasis.honorSourcesV169) !== JSON.stringify(requested.honorSourcesV169)) {
        return failed("save-conflict", previous);
      }
      if (!isWarpSurveySuccessorR2(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpFjordSuccessorW01(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpHarborSuccessorW03(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpPlainsSuccessorW04(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpFieldSurveySuccessorV165(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpBranchEncounterSuccessorV165(previous.warpEpochsV165, requested.warpEpochsV165) ||
          !isWarpContractSuccessorV165(previous.warpEpochsV165, requested.warpEpochsV165, () =>
            warpAccessContextFromSaveV165(previous, mainMenuShipContextV81(previous, storage)))) {
        return failed("save-conflict", previous);
      }
      if (!keepsFirstLessonO6(previous, requested) ||
          !legacyFinaleSuccessorR2(previous.legacyFinaleR2, requested.legacyFinaleR2) ||
          !keepsHeritageLineageV152(previous.heritageV152, requested.heritageV152)) {
        return failed("save-conflict", previous);
      }
      const previousVerdict = previous.warpEpochsV165?.cinderVerdict;
      const requestedVerdict = requested.warpEpochsV165?.cinderVerdict;
      const previousChapter = previous.warpEpochsV165?.cinderChapter ?? 0;
      const requestedChapter = requested.warpEpochsV165?.cinderChapter ?? 0;
      if ((previousVerdict && requestedVerdict !== previousVerdict) || requestedChapter < previousChapter) {
        return failed("save-conflict", previous);
      }
      if ((previousVerdict !== requestedVerdict || requestedChapter > previousChapter) && (
          previous.warpEpochsV165?.activeWarpTripId || warpConditionsV165(previous.warpEpochsV165 ?? null,
            warpAccessContextFromSaveV165(previous, mainMenuShipContextV81(previous, storage))).length > 0)) {
        return failed("save-conflict", previous);
      }
      const previousWarp = previous.warpEpochsV165?.commonRouteR2;
      const nextWarp = requested.warpEpochsV165?.commonRouteR2;
      if (JSON.stringify(previousWarp ?? null) !== JSON.stringify(nextWarp ?? null) &&
          !isWarpCommonSuccessorR2(previousWarp, nextWarp)) {
        return failed("save-conflict", previous);
      }
      if (!youthCityDeliveryMatchesWriteV176(previous.homeworld.youthCityErrandV172, requested.homeworld.youthCityErrandV172) ||
          !saarGuideLocationMatchesWriteM003(previous.homeworld.youthCityErrandV172, requested.homeworld.youthCityErrandV172, requested.homeworld.locationV77) ||
          !youthCityPlaceMatchesWriteM003(previous.homeworld.youthCityErrandV172, requested.homeworld.youthCityErrandV172, requested.homeworld.locationV77)) {
        return failed("save-conflict", previous);
      }
      const previousChildhood = previous.homeworld.childhoodV175;
      const nextChildhood = requested.homeworld.childhoodV175;
      if (JSON.stringify(previousChildhood ?? null) !== JSON.stringify(nextChildhood ?? null) &&
          !isChildhoodSuccessorV175(previousChildhood, nextChildhood, !!previous.youthTraining)) return failed("save-conflict", previous);
      if (!triadCityMatchesWriteM016(previous, requested)) return failed("save-conflict", previous);
      if (!isRegionalLoopSuccessorM014(previous, requested)) {
        return failed("save-conflict", previous);
      }
      const previousAdjutant = previous.homeworld.adjutantM029;
      const nextAdjutant = requested.homeworld.adjutantM029;
      if (JSON.stringify(previousAdjutant ?? null) !== JSON.stringify(nextAdjutant ?? null) &&
          !isHomeworldAdjutantSuccessorM029(previousAdjutant, nextAdjutant)) {
        return failed("save-conflict", previous);
      }
      const previousM037 = previous.warConquestR2M037;
      const requestedM037 = requested.warConquestR2M037;
      if (JSON.stringify(previousM037 ?? null) !== JSON.stringify(requestedM037 ?? null) &&
          (!requestedM037 || !isConquestSuccessorR2M037(previous, requestedM037))) {
        return failed("save-conflict", previous);
      }
      const previousM035 = previous.warNarrativeR2M035;
      const requestedM035 = requested.warNarrativeR2M035;
      if (JSON.stringify(previousM035 ?? null) !== JSON.stringify(requestedM035 ?? null) &&
          (!requestedM035 || !isWarNarrativeSuccessorR2M035(previousM035, requestedM035) || !canStartWarNarrativeR2M035(previous))) {
        return failed("save-conflict", previous);
      }
      const previousVoyage = previous.firstInterstellarV173;
      const requestedVoyage = requested.firstInterstellarV173;
      if (JSON.stringify(previousVoyage ?? null) !== JSON.stringify(requestedVoyage ?? null) &&
          (!requestedVoyage || !isVoyageJournalSuccessor(previousVoyage, requestedVoyage) || previous.spaceRoutesV159?.trip ||
            shipReceiptV161(previous).receipt?.instanceId !== requestedVoyage.hullInstanceId)) {
        return failed("save-conflict", previous);
      }
      const previousEarth = previous.earthV171;
      const requestedEarth = requested.earthV171;
      if (!keepsTribunalDossierV147(previous.tribunalV147, requested.tribunalV147) ||
          !isTribunalSaveSuccessorV147(previous, requested, RANK_THRESHOLDS[previous.profile.rankId])) {
        return failed("save-conflict", previous);
      }
      if (!keepsEndgameConductV213(previous.endgameV213, requested.endgameV213)) {
        return failed("save-conflict", previous);
      }
      if (!endgameCaptureIntakeSuccessorV1(previous, requested)) return failed("save-conflict", previous);
      if (!reserveCaptureIntakeSuccessorV2(previous, requested) || !reserveCaptureExpeditionSuccessorV2(previous, requested)) return failed("save-conflict", previous);
      if (JSON.stringify(previousEarth ?? null) !== JSON.stringify(requestedEarth ?? null)) {
        const hull = shipReceiptV161(previous).receipt;
        const access = hull && earthOkavangoAccessV171(previous, hull.shipId);
        if (!requestedEarth || !access?.allowed ||
            !earthOkavangoSuccessorV171(previousEarth, requestedEarth, access.fieldAdmission)) return failed("save-conflict", previous);
      }
      if (!lastLooksSuccessor(previous.lastLooks, requested.lastLooks)) return failed("save-conflict", previous);
      if (!reserveSurveySuccessor(previous.reserveSurvey, requested.reserveSurvey, previous.createdAt)) {
        return failed("save-conflict", previous);
      }
      if (!reserveHuntSuccessor(previous, requested)) {
        return failed("save-conflict", previous);
      }
      const previousPassage = previous.elderPassageJudgmentV168;
      const requestedPassage = requested.elderPassageJudgmentV168;
      if (previousPassage && (!requestedPassage ||
          (JSON.stringify(previousPassage) !== JSON.stringify(requestedPassage) &&
            (previousPassage.resolved || requestedPassage.revision !== previousPassage.revision + 1)))) {
        return failed("save-conflict", previous);
      }
      const previousMentoring = previous.elderMentoringV168;
      const requestedMentoring = requested.elderMentoringV168;
      if (previousMentoring
        ? !requestedMentoring || (JSON.stringify(previousMentoring) !== JSON.stringify(requestedMentoring) &&
          !isElderMentoringSuccessor(previousMentoring, requestedMentoring))
        : requestedMentoring && requestedMentoring.revision !== 1) {
        return failed("save-conflict", previous);
      }
      if (!ancientHearingSaveSuccessor(previous.clanShipOperations?.ancientHearing, requested.clanShipOperations?.ancientHearing)) {
        return failed("save-conflict", previous);
      }
      const previousAssembly = previous.elderAssemblyV168;
      const requestedAssembly = requested.elderAssemblyV168;
      if (previousAssembly
        ? !requestedAssembly || (JSON.stringify(previousAssembly) !== JSON.stringify(requestedAssembly) &&
          !isElderAssemblySuccessor(previousAssembly, requestedAssembly))
        : requestedAssembly && requestedAssembly.revision !== 1) {
        return failed("save-conflict", previous);
      }
      const previousEliteRecognition = previous.eliteRecognitionV174;
      const requestedEliteRecognition = requested.eliteRecognitionV174;
      if (JSON.stringify(previousEliteRecognition ?? null) !== JSON.stringify(requestedEliteRecognition ?? null) &&
          (!requestedEliteRecognition || !isEliteRecognitionSuccessor(previousEliteRecognition, requestedEliteRecognition))) {
        return failed("save-conflict", previous);
      }
      const previousTemple = previous.bloodedTempleV174;
      const requestedTemple = requested.bloodedTempleV174;
      if (JSON.stringify(previousTemple ?? null) !== JSON.stringify(requestedTemple ?? null) &&
          (!requestedTemple || !templeJournalSuccessorV174(previousTemple, requestedTemple) ||
            !bloodedTempleSessionAvailableV174(previous))) {
        return failed("save-conflict", previous);
      }
      const previousWorkshop = previous.elderWorkshopV172;
      const requestedWorkshop = requested.elderWorkshopV172;
      if (JSON.stringify(previousWorkshop ?? null) !== JSON.stringify(requestedWorkshop ?? null) &&
          (!requestedWorkshop || !isElderWorkshopSuccessorV172(previousWorkshop, requestedWorkshop) ||
            !canWorkWithClanArmorerV172(previous))) {
        return failed("save-conflict", previous);
      }
      if (!keepsContinuationO6(previous.originV151?.continuationO6, requested.originV151?.continuationO6) ||
          !keepsSoloReturnO6(previous.originV151?.soloReturnO6, requested.originV151?.soloReturnO6) ||
          !keepsFirstShockO6(previous, requested) || !keepsCohortRaceO6(previous, requested) ||
          !keepsTownBellO6(previous, requested) || !keepsRivalRaceO6(previous, requested) ||
          !keepsLittleTrailO6(previous, requested) || !keepsTwilightReturnO6(previous, requested) ||
          !keepsHorizonsO6(previous, requested)) {
        return failed("save-conflict", previous);
      }
      const previousHullProject = previous.clanHullProjectV171;
      const requestedHullProject = requested.clanHullProjectV171;
      if (previousHullProject
        ? !requestedHullProject || (JSON.stringify(previousHullProject) !== JSON.stringify(requestedHullProject) &&
          !isClanHullProjectSuccessor(previousHullProject, requestedHullProject))
        : requestedHullProject && requestedHullProject.revision !== 1) {
        return failed("save-conflict", previous);
      }
      if (JSON.stringify(previous.quatzaRij ?? null) !== JSON.stringify(requested.quatzaRij ?? null) &&
          !isQuatzaRijSuccessor(previous.quatzaRij, requested.quatzaRij)) {
        return failed("save-conflict", previous);
      }
      const previousMastery = previous.eliteMasteryV170;
      const requestedMastery = requested.eliteMasteryV170;
      if (previousMastery
        ? !requestedMastery || (JSON.stringify(previousMastery) !== JSON.stringify(requestedMastery) &&
          !isEliteMasterySuccessor(previousMastery, requestedMastery))
        : requestedMastery && requestedMastery.revision !== 1) {
        return failed("save-conflict", previous);
      }
    }
  } catch {
    return failed("read-failed");
  }

  let snapshot = requested;
  if (!replaceExisting) {
    for (const infraction of [earthHuntInfractionV171(previous, snapshot), endgameArenaInfractionV213(previous, snapshot)]) {
      if (!infraction) continue;
      const recorded = recordInfractionV147(snapshot.tribunalV147, infraction);
      // The action and its mask record must persist together, including retries.
      if (!recorded) return failed("save-conflict", previous ?? requested);
      snapshot = { ...snapshot, tribunalV147: recorded.tribunal };
    }
    const earth = requested.earthV171;
    const lastEarthOrder = earth?.orders.at(-1);
    if (previous && earth && lastEarthOrder?.kind === "window-emergency" && earth.orders.length === (previous.earthV171?.orders.length ?? 0) + 1) {
      snapshot = { ...snapshot, profile: { ...snapshot.profile, honor: Math.max(0, previous.profile.honor - EARTH_EMERGENCY_HONOR) } };
    }
    if (previous && earth && lastEarthOrder?.kind === "field-argos" &&
        (lastEarthOrder.action.kind === "tick" || lastEarthOrder.action.kind === "exit") &&
        earth.orders.length !== previous.earthV171?.orders.length) {
      const previousEarth = previous.earthV171;
      const honorLoss = inspectEarthOkavangoV171(earth, requested.createdAt).view.field.argos.honorLoss -
        (previousEarth ? inspectEarthOkavangoV171(previousEarth, previous.createdAt).view.field.argos.honorLoss : 0);
      if (honorLoss > 0) snapshot = {
        ...snapshot, profile: { ...snapshot.profile, honor: Math.max(0, snapshot.profile.honor - honorLoss) },
      };
    }
    if (previous && earth && lastEarthOrder?.kind === "field-act" && earth.orders.length === (previous.earthV171?.orders.length ?? 0) + 1) {
      const lastDeparture = earth.orders.findLast(order => order.kind === "field-prepare");
      if (lastDeparture?.kind === "field-prepare" && PACK_SITES.some(site => site.id === lastDeparture.contractId)) {
        const journal = inspectEarthOkavangoV171(earth, requested.createdAt).view.field;
        const evidence = !journal.active && earthPackInfraction(journal.last, requested.updatedAt,
          earth.orders.length, !!previous.appearance.biomaskId);
        if (evidence) {
          const accusation = recordInfractionV147(snapshot.tribunalV147, evidence);
          if (!accusation) return failed("save-conflict", previous);
          snapshot = { ...snapshot, tribunalV147: accusation.tribunal };
        }
      }
    }
    snapshot = settleHonorSourcesV169(snapshot, honorBasis ?? previous);
    if (previous && earth && lastEarthOrder?.kind === "field-gift" && earth.orders.length === (previous.earthV171?.orders.length ?? 0) + 1 &&
        !hasEarthGiftHonorReceipt(snapshot.honorSourcesV169, lastEarthOrder.gift)) return failed("save-conflict", previous);
  }
  if (coopReward) {
    // Award only against the current, already persisted guest campaign.
    if (!previous || previousPrimarySerialized === null || previousSerialized !== previousPrimarySerialized ||
        JSON.stringify(previous) !== JSON.stringify(validated.save)) return failed("save-conflict", previous ?? requested);
    const credited = applyCampaignCoopGuestReward(snapshot, coopReward, MAX_TROPHY_RECORDS);
    if (!credited) return failed("save-conflict", previous);
    snapshot = credited;
  }
  const serialized = JSON.stringify(snapshot);
  if (new TextEncoder().encode(serialized).byteLength > SAVE_MAX_SERIALIZED_BYTES) return failed("invalid-save");
  const observedBefore = observedCampaigns.get(storage)?.get(key);
  const unconfirmed = (): SaveWriteResult => {
    const result = failed("write-failed");
    unconfirmedCampaignWrites.set(result, {
      storage, key, ownerCreatedAt: snapshot.createdAt, serialized,
      previousSerialized: previousPrimarySerialized, observedBefore,
    });
    return result;
  };
  try {
    // A Storage setItem is atomic for this key. Do not consume quota with the
    // optional backup until the new primary snapshot has succeeded.
    if (archiveTransferPending(storage)) return failed("protected-save");
    storage.setItem(key, serialized);
    if (storage.getItem(key) !== serialized) return unconfirmed();
    observeCampaign(storage, key, serialized);
  } catch {
    return unconfirmed();
  }
  try {
    // A reset/import with a different owner must not resurrect the former
    // campaign through automatic recovery. Its initial backup is the new save.
    const backup = previous && previous.createdAt === snapshot.createdAt && previousSerialized
      ? previousSerialized
      : serialized;
    if (!archiveTransferPending(storage)) storage.setItem(saveBackupKey(key), backup);
  } catch {
    // Preserve the recovery copy until the replacement primary is confirmed.
    // If a reset's new backup cannot be written, retire a foreign recovery copy
    // only now: the new campaign already has a verified durable primary.
    if (replaceExisting && previous?.createdAt !== snapshot.createdAt) {
      try { if (!archiveTransferPending(storage)) storage.removeItem(saveBackupKey(key)); } catch {
        // Both cleanup operations can be blocked. Prefer retained data to loss;
        // the old recovery copy may remain until storage access is restored.
      }
    }
  }
  return { save: snapshot, persisted: true, failure: null };
}

/** Normal gameplay writes preserve unreadable/future campaigns and owners. */
export function writeSaveWithStatus(
  save: SaveGame,
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveWriteResult {
  return persistCampaign(save, storage, key, false);
}

/** Bind restoration to the trusted campaign authority at composition time.
 * Guest inputs carry only an opaque receipt reference. A transport adapter
 * must authenticate the guest and resolve it to a confirmed host terminal. */
export function createCampaignCoopGuestRewardRestorer(
  resolveConfirmedHunt: (reference: string, guestOwnerCreatedAt: string) => CommittedCampaignCoopHunt | null,
) {
  return function restoreCampaignCoopGuestReward(
    guest: SaveGame,
    reference: string,
    storage: Storage | null = browserStorage(),
    key = SAVE_STORAGE_KEY,
  ): SaveWriteResult {
    const refused = (): SaveWriteResult => ({ save: guest, persisted: false, failure: "save-conflict" });
    if (typeof reference !== "string" || !reference || reference.length > 128) return refused();
    const hunt = resolveConfirmedHunt(reference, guest.createdAt);
    if (!hunt) return refused();
    const reward = projectCampaignCoopGuestReward(hunt, guest.createdAt, applyMissionResult);
    return reward ? persistCampaign(guest, storage, key, false, reward) : refused();
  };
}

/** Only for an explicit, confirmed reset or replacement chosen by the player. */
export function replaceSaveWithStatus(
  save: SaveGame,
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveWriteResult {
  return persistCampaign(save, storage, key, true);
}

/**
 * Invalid imports never write. A failed write confirmation is inconclusive:
 * setItem may have succeeded before a readback error, so retain/export memory.
 */
export function importSaveWithStatus(
  serialized: string,
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveImportWriteResult {
  const parsed = parseSaveImport(serialized);
  if (!parsed.save) return { save: null, persisted: false, failure: parsed.failure };
  return replaceSaveWithStatus(parsed.save, storage, key);
}

export function writeSave(
  save: SaveGame,
  storage: Storage | null = browserStorage(),
  key = SAVE_STORAGE_KEY,
): SaveGame {
  return writeSaveWithStatus(save, storage, key).save;
}

// ---------------------------------------------------------------------------
// Mission rewards, progression and unlocks
// ---------------------------------------------------------------------------

function union<T>(current: readonly T[], additions: readonly T[]): T[] {
  return [...new Set([...current, ...additions])];
}

function betterDifficulty(
  current: DifficultyId | null,
  candidate: DifficultyId,
): DifficultyId {
  if (!current || DIFFICULTY_ORDER[candidate] > DIFFICULTY_ORDER[current]) {
    return candidate;
  }
  return current;
}

function normalizeTrophyClaims(
  source: unknown,
  missionId: MissionId,
  fallbackQuality: TrophyQuality | null,
): TrophyClaim[] {
  if (!Array.isArray(source)) {
    return [];
  }

  const mission = MISSION_BY_ID[missionId];
  const claimsById = new Map<string, TrophyClaim>();
  for (const value of source) {
    if (!isRecord(value) || typeof value.id !== "string") {
      continue;
    }
    const id = value.id.trim().slice(0, 128);
    if (!id) {
      continue;
    }
    const condition = isOneOf(value.condition, TROPHY_CONDITIONS)
      ? value.condition
      : conditionForQuality(fallbackQuality ?? "worthy");
    const quality: TrophyQuality =
      value.quality === "worthy" ||
      value.quality === "blooded" ||
      value.quality === "elite" ||
      value.quality === "flawless"
        ? value.quality
        : fallbackQuality ?? qualityForCondition(condition);
    claimsById.set(id, {
      id,
      definitionId: identifierValue(
        value.definitionId,
        mission.trophy.id,
      ),
      ...(typeof value.sourceEnemyId === "string" &&
      value.sourceEnemyId.trim().length > 0
        ? {
            sourceEnemyId: value.sourceEnemyId.trim().slice(0, 128),
          }
        : {}),
      targetName: stringValue(value.targetName, mission.targetName).slice(
        0,
        96,
      ),
      targetKind:
        value.targetKind === "human" ||
        value.targetKind === "beast" ||
        value.targetKind === "yautja"
          ? value.targetKind
          : mission.targetKind,
      partId: isOneOf(value.partId, TROPHY_PART_IDS)
        ? value.partId
        : defaultTrophyPart(missionId),
      condition,
      quality,
    });
  }

  return [...claimsById.values()].slice(-MAX_TROPHY_RECORDS);
}

function updatedTrophies(
  current: readonly TrophyRecord[],
  result: MissionResult,
): TrophyRecord[] {
  const mission = MISSION_BY_ID[result.missionId];
  const claims = normalizeTrophyClaims(
    result.trophyClaims,
    result.missionId,
    result.trophyQuality,
  );

  // A v1 runtime supplies only trophyQuality. Keep that aggregate trophy under
  // its historical stable id while v2 runtimes may submit many physical claims.
  if (claims.length === 0 && result.trophyQuality) {
    claims.push({
      id: mission.trophy.id,
      definitionId: mission.trophy.id,
      targetName: mission.targetName,
      targetKind: mission.targetKind,
      partId: defaultTrophyPart(mission.id),
      condition: conditionForQuality(result.trophyQuality),
      quality: result.trophyQuality,
    });
  }
  if (claims.length === 0) {
    return [...current];
  }

  const claimedAt = validIsoDate(
    result.completedAt,
    new Date().toISOString(),
  );
  const score = clamp(Math.round(result.score), 0, 100);
  const additions: TrophyRecord[] = claims.map((claim) => ({
    ...claim,
    missionId: mission.id,
    difficultyId: result.difficultyId,
    score,
    claimedAt,
  }));

  return normalizeTrophies([...current, ...additions]);
}

function unlockContent(
  save: SaveGame,
  honor: number,
  missionProgress: Record<MissionId, MissionProgress>,
): SaveGame["inventory"] {
  const isMissionComplete = (missionId: MissionId | null): boolean =>
    missionId === null ||
    missionProgress[missionId].status === "completed";
  const newWeaponIds = WEAPONS.filter(
    (weapon) =>
      weapon.unlock.minimumHonor <= honor &&
      isMissionComplete(weapon.unlock.requiredMissionId),
  ).map((weapon) => weapon.id);
  const newGearIds = GEAR.filter(
    (gear) =>
      gear.unlock.minimumHonor <= honor &&
      isMissionComplete(gear.unlock.requiredMissionId),
  ).map((gear) => gear.id);
  const newArmorIds = ARMORS.filter(
    (armor) =>
      armor.unlock.minimumHonor <= honor &&
      isMissionComplete(armor.unlock.requiredMissionId),
  ).map((armor) => armor.id);

  return {
    ...save.inventory,
    unlockedWeaponIds: union(
      save.inventory.unlockedWeaponIds,
      newWeaponIds,
    ),
    unlockedGearIds: union(save.inventory.unlockedGearIds, newGearIds),
    unlockedArmorIds: union(
      save.inventory.unlockedArmorIds,
      newArmorIds,
    ),
  };
}

/**
 * Pure progression reducer. It does not touch localStorage; React can show the
 * debrief first, then explicitly pass the returned value to writeSave().
 */
type MissionResultInput = Omit<MissionResult, "trophyClaims"> & {
  trophyClaims?: TrophyClaim[];
};

export function applyMissionResult(
  currentSave: SaveGame,
  rawResult: MissionResultInput,
): SaveGame {
  const save = normalizeSave(currentSave);
  const mission = MISSION_BY_ID[rawResult.missionId];
  const difficulty = DIFFICULTY_BY_ID[rawResult.difficultyId];
  const now = new Date().toISOString();
  const completedAt = validIsoDate(rawResult.completedAt, now);
  const score = clamp(Math.round(rawResult.score), 0, 100);
  const elapsedSeconds = nonNegativeInteger(rawResult.elapsedSeconds, 0);
  const kills = nonNegativeInteger(rawResult.kills, 0);
  const scans = nonNegativeInteger(rawResult.scans, 0);
  const reportedDiscoveredEnemyIds = normalizeDiscoveredEnemyIds(
    rawResult.discoveredEnemyIds,
  );
  const discoveredEnemyIds = normalizeDiscoveredEnemyIds([
    ...save.codex.discoveredEnemyIds,
    ...reportedDiscoveredEnemyIds,
  ]);
  const previous = save.missionProgress[mission.id];
  const validObjectiveIds = mission.objectives.map(
    (objective) => objective.id,
  );
  const completedObjectiveIds = uniqueAllowedIds(
    rawResult.completedObjectiveIds,
    validObjectiveIds,
    [],
  );
  const trophyQuality: TrophyQuality | null =
    rawResult.trophyQuality === "worthy" ||
    rawResult.trophyQuality === "blooded" ||
    rawResult.trophyQuality === "elite" ||
    rawResult.trophyQuality === "flawless"
      ? rawResult.trophyQuality
      : null;
  const trophyClaims = normalizeTrophyClaims(
    rawResult.trophyClaims,
    mission.id,
    trophyQuality,
  );
  const result: MissionResult = {
    ...rawResult,
    score,
    elapsedSeconds,
    kills,
    scans,
    discoveredEnemyIds: reportedDiscoveredEnemyIds,
    completedObjectiveIds,
    trophyQuality,
    trophyClaims,
    completedAt,
  };

  if (result.outcome === "success") {
    const completedObjectiveIdSet = new Set(completedObjectiveIds);
    const missesRequiredObjective = mission.objectives.some(
      (objective) =>
        (objective.required || objective.kind === "extract") &&
        !completedObjectiveIdSet.has(objective.id),
    );
    const hasExplicitApexClaim =
      Array.isArray(rawResult.trophyClaims) &&
      rawResult.trophyClaims.some(
        (claim) =>
          isRecord(claim) && claim.definitionId === mission.trophy.id,
      ) &&
      trophyClaims.some(
        (claim) => claim.definitionId === mission.trophy.id,
      );
    // Legacy runtimes submitted only the aggregate quality. A modern result
    // with an explicit claim list must always identify the Apex trophy itself.
    const hasLegacyApexClaim =
      rawResult.trophyClaims === undefined && trophyQuality !== null;

    if (
      previous.status === "locked" ||
      (result.difficultyId === "elder" && !save.storyCompleted) ||
      missesRequiredObjective ||
      (!hasExplicitApexClaim && !hasLegacyApexClaim)
    ) {
      return save;
    }
  }

  const harvestDeliveryV112=deliverHarvestV112(save,rawResult.specimensV112,rawResult.toolUseIdsV112,huntCargoWasExtractedV1(result),mission.id,rawResult.harvestEncounterRunV112);
  if (!harvestDeliveryV112.ok ||
      (rawResult.harvestEncounterRunV112 !== undefined && harvestDeliveryV112.inventory === save.inventory)) return save;
  save.inventory = harvestDeliveryV112.inventory;
  const exploration = mergeExplorationProgress(
    save.exploration,
    // A terminal snapshot cannot discover another biome or introduce an
    // ability that this mission does not award. Locked attempts add no unlocks.
    previous.status !== "locked" && (result.difficultyId !== "elder" || save.storyCompleted)
      ? explorationForMission(mission.id, rawResult.exploration)
      : undefined,
  );
  const physicalRetreatConfirmedV1 = result.outcome === "abandoned" && result.physicalExtractionV1 === true;
  // The target's observed wounds/death persist after failure; loot and honor
  // are still governed separately by the actual physical return.
  const confirmedPreyV1 = result.outcome !== "success"
    ? normalizePreyContinuityV1(result.preyContinuityV1, mission.trophy.id, previous.attempts + 1)
    : null;
  const nextPreyV1 = confirmedPreyV1?.sourceAttempt === previous.attempts ? confirmedPreyV1 : previous.preyContinuityV1;
  const baseProgress: MissionProgress = {
    ...previous,
    attempts: previous.attempts + 1,
    lastPlayedAt: completedAt,
    ...(result.outcome === "success" ? { preyContinuityV1: undefined } :
      nextPreyV1 ? { preyContinuityV1: nextPreyV1 } : {}),
    ...(physicalRetreatConfirmedV1 ? {
      lastPhysicalRetreatV1: {
        at: completedAt,
        encounterRun: previous.attempts,
        secondaryTrophies: result.trophyClaims.filter(claim =>
          Boolean(claim.sourceEnemyId) && claim.definitionId !== mission.trophy.id).length,
        anatomicalSpecimens: Array.isArray(result.specimensV112) ? result.specimensV112.length : 0,
        kills,
        scans,
      },
    } : {}),
  };
  const baseStatistics = {
    ...save.statistics,
    missionsStarted: save.statistics.missionsStarted + 1,
    totalKills: save.statistics.totalKills + kills,
    totalScans: save.statistics.totalScans + scans,
    secondWindsUsed:
      save.statistics.secondWindsUsed + (result.secondWindUsed ? 1 : 0),
  };

  if (result.outcome !== "success") {
    // V155: a death report in a Hardcore chronicle inscribes the final death (closure stays a player choice).
    const hardcoreDeath = result.outcome === "failed" && hardcoreStatusV155(save) === "alive"
      ? recordHardcoreDeathV155(save, mission.id, /^\d{4}-\d{2}-\d{2}T/.test(completedAt) ? completedAt : now) : null;
    // A real interrupted extraction keeps only claims already recovered from
    // regular prey. An Apex claim never travels with an uncompleted hunt.
    const recoveredSecondaryClaims = result.outcome === "abandoned" && result.physicalExtractionV1 === true
      ? result.trophyClaims.filter(claim => claim.sourceEnemyId && claim.definitionId !== mission.trophy.id)
      : [];
    const returnedTrophies = recoveredSecondaryClaims.length
      ? updatedTrophies(save.trophies, { ...result, trophyQuality: null, trophyClaims: recoveredSecondaryClaims })
      : save.trophies;
    return withDefenselessInfractionsV147(withHoundAfterMissionV147(withCustomizationAfterMissionV146({
      ...save,
      ...(hardcoreDeath?.ok ? { hardcoreV155: hardcoreDeath.hardcore } : {}),
      updatedAt: now,
      trophies: returnedTrophies,
      exploration,
      profile: {
        ...save.profile,
        playTimeSeconds:
          save.profile.playTimeSeconds + elapsedSeconds,
      },
      missionProgress: {
        ...save.missionProgress,
        [mission.id]: baseProgress,
      },
      codex: {
        ...save.codex,
        discoveredEnemyIds,
      },
      statistics: {
        ...baseStatistics,
        missionsFailed:
          baseStatistics.missionsFailed +
          (result.outcome === "failed" ? 1 : 0),
        currentHuntStreak: 0,
      },
    }, rawResult), rawResult), result);
  }

  const firstCompletion = previous.completions === 0;
  const scoreImprovement = Math.max(0, score - previous.bestScore);
  const eventHonor = clamp(
    result.honorEvents.reduce(
      (total, event) =>
        total + clamp(Math.round(finiteNumber(event.value, 0)), -50, 50),
      0,
    ),
    -100,
    100,
  );
  const qualityBonus = result.trophyQuality
    ? TROPHY_QUALITY_ORDER[result.trophyQuality] * 10
    : 0;
  const replayQualityBonus =
    result.trophyQuality &&
    !save.trophies.some(
      (trophy) =>
        trophy.missionId === mission.id &&
        TROPHY_QUALITY_ORDER[trophy.quality] >=
          TROPHY_QUALITY_ORDER[result.trophyQuality as TrophyQuality],
    )
      ? Math.round(qualityBonus / 2)
      : 0;
  // Un bilan négatif garde l’ancien calcul de maîtrise en chasse rejouée.
  const replayHonorRules = eventHonor < 0 ? LEGACY_REPLAY_HONOR_RULES_V35 : undefined;
  const honorReward = missionHonorRewardV166({
    baseHonor: mission.baseRewards.honor,
    firstCompletion,
    eventHonor,
    score,
    qualityBonus,
    replayQualityBonus,
    scoreImprovement,
    rewardMultiplier: difficulty.rewardMultiplier,
  }, replayHonorRules);
  const replayMultiplier = firstCompletion ? 1 : 0.35;
  const clanMarksReward = Math.round(
    (mission.baseRewards.clanMarks + score * 1.5) *
      difficulty.rewardMultiplier *
      replayMultiplier,
  );
  const nextHonor = Math.max(0, save.profile.honor + honorReward + (harvestDeliveryV112.returnedRiteHonor ?? 0));
  const nextRankId = campaignRankForHonor(nextHonor, save.profile.acquiredRankIdV166, save.tribunalV147, save.honorSourcesV169);
  const nextMission = MISSIONS.find(
    (candidate) => candidate.order === mission.order + 1,
  );
  const updatedProgress: MissionProgress = {
    ...baseProgress,
    status: "completed",
    completions: previous.completions + 1,
    bestScore: Math.max(previous.bestScore, score),
    bestTimeSeconds:
      previous.bestTimeSeconds === null
        ? elapsedSeconds
        : Math.min(previous.bestTimeSeconds, elapsedSeconds),
    bestDifficultyId: betterDifficulty(
      previous.bestDifficultyId,
      result.difficultyId,
    ),
    completedObjectiveIds: union(
      previous.completedObjectiveIds,
      completedObjectiveIds,
    ),
  };
  const missionProgress: Record<MissionId, MissionProgress> = {
    ...save.missionProgress,
    [mission.id]: updatedProgress,
  };

  if (
    nextMission &&
    missionProgress[nextMission.id].status === "locked"
  ) {
    missionProgress[nextMission.id] = {
      ...missionProgress[nextMission.id],
      status: "available",
    };
  }

  const currentHuntStreak = save.statistics.currentHuntStreak + 1;
  const progressedSave: SaveGame = {
    ...save,
    updatedAt: now,
    exploration,
    profile: {
      ...save.profile,
      rankId: nextRankId,
      acquiredRankIdV166: nextRankId,
      honor: nextHonor,
      clanMarks: save.profile.clanMarks + clanMarksReward,
      playTimeSeconds: save.profile.playTimeSeconds + elapsedSeconds,
    },
    missionProgress,
    trophies: updatedTrophies(save.trophies, result),
    codex: {
      unlockedEntryIds: union(
        save.codex.unlockedEntryIds,
        mission.codexUnlockIds,
      ),
      discoveredEnemyIds,
      scanCounts: {
        ...save.codex.scanCounts,
        ...Object.fromEntries(
          mission.codexUnlockIds.map((id) => [
            id,
            (save.codex.scanCounts[id] ?? 0) + scans,
          ]),
        ),
      },
    },
    statistics: {
      ...baseStatistics,
      missionsCompleted: baseStatistics.missionsCompleted + 1,
      currentHuntStreak,
      bestHuntStreak: Math.max(
        baseStatistics.bestHuntStreak,
        currentHuntStreak,
      ),
    },
    storyCompleted:
      save.storyCompleted || mission.id === FINAL_STORY_MISSION_ID,
  };

  // V160 : seule une réussite réellement appliquée peut remplir le contrat SC-1 ;
  // le champ n'est écrit que s'il existe déjà dans la sauvegarde.
  const minorArcs = save.minorArcsV160 === undefined || save.minorArcsV160 === null
    ? null : recordMinorArcsHuntResultV160(save.minorArcsV160, save.createdAt, result);
  return withDefenselessInfractionsV147(withHoundAfterMissionV147(withCustomizationAfterMissionV146({
    ...progressedSave,
    ...(minorArcs?.changed && minorArcs.state ? { minorArcsV160: minorArcs.state } : {}),
    inventory: unlockContent(
      progressedSave,
      nextHonor,
      missionProgress,
    ),
  }, rawResult), rawResult), result);
}

/**
 * Bible, « Les infractions » : tuer une proie sans défense mène au jugement du clan.
 * Only a worn mask supplies a tribunal recording. The honour penalty itself
 * is already in the result, regardless of the local evidence.
 */
function withDefenselessInfractionsV147(next: SaveGame, result: MissionResult): SaveGame {
  // Reports predating the per-target flag only have the old wardrobe fallback.
  const events = result.honorEvents.filter(event => isDefenselessViolationV147(event) &&
    (event.maskRecordingV147 === undefined ? !!next.appearance.biomaskId : event.maskRecordingV147));
  if (!events.length) return next;
  let tribunal = next.tribunalV147 ?? null;
  const missionName = MISSION_BY_ID[result.missionId]?.title ?? result.missionId;
  for (const event of events) {
    const target = event.id.slice(DEFENSELESS_INFRACTION_EVENT_PREFIX_V147.length) || "inconnu";
    const recorded = recordInfractionV147(tribunal, {
      kind: "kill-defenseless-or-unworthy",
      jurisdiction: "internal",
      source: { owner: "hunt-v1", missionId: result.missionId, target },
      witnesses: [],
      traces: [{
        id: `mask-${result.missionId}-${target}`.slice(0, 64),
        kind: "mask-recording",
        label: `Masque : humain sans défense abattu (${missionName})`.slice(0, 120),
        shows: "act",
      }],
      recordedAt: result.completedAt,
    });
    // A replayed report can be followed by a different target from the same hunt.
    if (recorded) tribunal = recorded.tribunal;
  }
  return tribunal === (next.tribunalV147 ?? null) ? next : { ...next, tribunalV147: tribunal };
}

/**
 * V147: the hound that joined this hunt gains bond (at most 5 for this hunt),
 * and its wound or permanent death is recorded once, whatever the outcome.
 */
function withHoundAfterMissionV147(next: SaveGame, raw: MissionResultInput): SaveGame {
  const report = normalizeHoundHuntReportV147(raw.houndV147);
  if (!report || !next.houndsV147) return next;
  const at = validIsoDate(raw.completedAt, next.updatedAt);
  const hounds = applyHoundHuntReportV147(next.houndsV147, report, huntSessionIdV147(raw.missionId, at), at);
  return hounds === next.houndsV147 ? next : { ...next, houndsV147: hounds };
}

/**
 * V146: heavy hits crack armour pieces until a forge repair (also after a
 * failed hunt), and cosmetics earned by this result are recorded once.
 */
function withCustomizationAfterMissionV146(next: SaveGame, raw: MissionResultInput): SaveGame {
  const reported = isRecord(raw.wearV146) && Array.isArray(raw.wearV146.heavyPieces)
    ? raw.wearV146.heavyPieces.filter((id): id is HunterPieceIdV146 =>
      (HUNTER_PIECE_IDS_V146 as readonly string[]).includes(id as string)).slice(0, 8)
    : [];
  const base = next.customizationV146 ?? null;
  const earned = earnedCosmeticsV146({
    honor: next.profile.honor, rankId: next.profile.rankId,
    trophies: next.trophies, justiceDeclaration: next.justice?.declaration,
  }, base?.earned ?? []);
  const unchangedEarned = (base?.earned ?? []).length === earned.length;
  if (!reported.length && unchangedEarned) return next;
  return {
    ...next,
    customizationV146: applyHeavyWearV146({ ...(base ?? emptyCustomizationV146()), earned }, reported),
  };
}

// ---------------------------------------------------------------------------
// V147 tribunal: one transaction for honour, rank, justice declaration and dossier
// ---------------------------------------------------------------------------

export interface TribunalSaveUpdateV147 {
  update: Pick<SaveGame, "profile" | "justice" | "tribunalV147">;
  result: TribunalActionResultV147;
}

/** Applies a played tribunal step to a campaign; the caller persists `update` atomically. */
export function applyTribunalActionToSaveV147(save: SaveGame, action: TribunalActionV147, now = new Date().toISOString()): TribunalSaveUpdateV147 {
  const tribunal = save.tribunalV147 ?? null;
  const result = applyTribunalActionV147(tribunal, action, {
    ownerCreatedAt: save.createdAt,
    missionProgress: save.missionProgress,
    honor: save.profile.honor, rankId: save.profile.rankId,
    currentRankThreshold: RANK_THRESHOLDS[save.profile.rankId],
    missionsCompleted: save.statistics.missionsCompleted,
    declaration: save.justice.declaration, now,
  });
  const honor = result.honor;
  const rankId = campaignRankForHonor(honor, save.profile.acquiredRankIdV166, result.tribunal, save.honorSourcesV169);
  return {
    result,
    update: {
      profile: { ...save.profile, honor, rankId, acquiredRankIdV166: rankId },
      justice: { ...save.justice, declaration: result.declaration },
      tribunalV147: result.ok ? result.tribunal : tribunal,
    },
  };
}

/** Records an act actually committed in play; returns null when the record is refused. */
export function recordInfractionOnSaveV147(save: SaveGame, input: RecordInfractionInputV147):
    { tribunalV147: NonNullable<SaveGame["tribunalV147"]>; infractionId: string } | null {
  const recorded = recordInfractionV147(save.tribunalV147 ?? null, input);
  return recorded ? { tribunalV147: recorded.tribunal, infractionId: recorded.infractionId } : null;
}
