import { MISSIONS, MISSION_BY_ID } from "../game/data";
import { RANK_THRESHOLDS } from "../game/save";
import type { SaveGame } from "../game/types";
import { prepareDevReserveSave } from "./reserve-fixture";
import { anatomyPartsV112 } from "../game/systems/anatomyHarvestV112";
import { CHRONICLE_EVIDENCE, CHRONICLE_RITES, normalizeClanChronicle } from "../game/systems/clanChronicle";
import { ELITE_CLAN_TRIALS, verifyEliteClanTrial } from "../game/systems/eliteClanRitesV175";
import { ELITE_RECOGNITION_PROOFS } from "../game/systems/eliteRecognitionV174";
import { createSoloV68State, normalizeSoloV68State, SOLO_V68_PROOFS } from "../game/systems/firstHuntSoloV68";
import { emptyHarvestInventoryV112 } from "../game/systems/harvestInventoryV112";
import { HOUND_CATALOGUE_V147, recruitAtKennelV147 } from "../game/systems/houndKennelV147";
import { HOUND_KENNEL_LOCATION_V147, woundHoundV147 } from "../game/systems/huntingHoundsV147";
import { BLACK_GOD_HONOR_THRESHOLD_V166 } from "../game/systems/honorProgressionV166";
import { createMobilityLedger } from "../game/systems/mobility/ledger";
import { actMountsV153, KHA_RHA_TRUST_EXERCISES_V153, mountCareQuoteV153, MOUNT_SESSION_GAIN_CAP_V153, type MountOrderV153 } from "../game/systems/mobility/mountsV153";
import { mountExpeditionV153 } from "../game/systems/mobility/mountExpeditionsV153";
import { MOUNT_RIDE_MIN_BOND_V156 } from "../game/systems/mobility/mountRidingV156";
import { MOUNT_TOURNAMENT_BOND_V156 } from "../game/systems/mobility/mountTournamentV156";
import { applyTrophyUsageV147 } from "../game/systems/trophyUsagesV147";
import { createNurseryCampaign } from "../game/systems/nurseryCampaign";
import { createOriginV151 } from "../game/systems/originsV151";
import { createTrainingDrill, startTrainingDrill, stepTrainingDrill, submitTrainingDrillAction } from "../game/systems/trainingDrill";
import {
  WARP_COMPONENTS_V165, WARP_TANTALUS_BRANCH_ID_V165, createWarpEpochsV165, installWarpModuleV165,
  selectWarpBranchV165, startWarpCommonQuestV165, verifyWarpComponentV165, type WarpUpdateV165,
} from "../game/systems/warpEpochsV165";

function preparedChronicle(save: SaveGame) {
  const base = createNurseryCampaign();
  const evidence = CHRONICLE_EVIDENCE.map(({ id, sourceId }) => ({ id, sourceId }));
  const rites = CHRONICLE_RITES
    .filter(({ grantsRankId }) => grantsRankId !== "elder" && grantsRankId !== "ancient")
    .map(({ id, sourceId }) => ({ id, sourceId }));
  return {
    ...base,
    status: "completed" as const,
    completedAt: save.createdAt,
    chronicle: normalizeClanChronicle({ ...base.chronicle, evidence, rites }),
  };
}

function preparedEliteTrials() {
  return ELITE_CLAN_TRIALS.map(trial => {
    let drill = startTrainingDrill(createTrainingDrill(trial.disciplineId, trial.seed, trial.clanPlasma));
    const trace = drill.sequence.map(action => {
      drill = stepTrainingDrill(drill, 0.12);
      const sample = { action, elapsedSeconds: drill.cueElapsedSeconds };
      drill = submitTrainingDrillAction(drill, action).state;
      return sample;
    });
    const receipt = verifyEliteClanTrial(trial.id, trace);
    if (!receipt) throw new Error("La préparation des reçus de la terrasse est invalide.");
    return receipt;
  });
}

export function createDevRecognitionCheckpoint() {
  const state = createSoloV68State();
  const milestoneCount = SOLO_V68_PROOFS.indexOf("mentor-report");
  state.phase = "debrief";
  state.tick = milestoneCount;
  state.phaseStartedAt = milestoneCount;
  state.route = "ridge";
  state.formationTicks = 45;
  state.player.x = 160;
  state.companions = [
    { ...state.companions[0], joined: true, following: true, x: 115 },
    { ...state.companions[1], joined: true, following: true, x: 65 },
  ];
  state.prey = { ...state.prey, phase: "gone", touches: 2, dodges: 2 };
  SOLO_V68_PROOFS.slice(0, milestoneCount).forEach((id, index) => { state.milestones[id] = index + 1; });
  const checkpoint = normalizeSoloV68State(state);
  if (!checkpoint) throw new Error("Le point de reprise M015 est invalide.");
  return checkpoint;
}

function preparedWarp(save: SaveGame, id: string) {
  const requireState = (update: WarpUpdateV165) => {
    if (!update.accepted) throw new Error(update.message);
    return update.state;
  };
  let state = requireState(startWarpCommonQuestV165(createWarpEpochsV165(save.createdAt),
    { blooded: true, personalShip: true, adjutant: true }, "stabilite"));
  for (const { id } of WARP_COMPONENTS_V165) {
    state = requireState(verifyWarpComponentV165(state, id, "reparer"));
  }
  state = requireState(installWarpModuleV165(state, "marge"));
  const branch = id === "dev-warp-w05" ? "W-05" : id === "dev-warp-wgb" ? "W-GB" : id === "dev-warp-w04" ? "W-04" : id === "dev-warp-w03" ? "W-03" : id === "dev-warp-w02" ? "W-02" :
    id === "dev-warp-tantalus" ? WARP_TANTALUS_BRANCH_ID_V165 : "W-01";
  return requireState(selectWarpBranchV165(state, branch));
}

function mountFixtureOrder(save: SaveGame, order: MountOrderV153) {
  const result = actMountsV153(save, { ...order, ownerCreatedAt: save.createdAt, expectedRevision: save.mountsV153?.revision ?? 0 });
  if (!result.accepted || !result.state) throw new Error(result.message);
  save.mountsV153 = result.state;
  save.profile.clanMarks = result.clanMarks;
  return result.state;
}

function prepareMountBond(save: SaveGame, mountId: string, threshold: number) {
  const perform = (order: MountOrderV153) => mountFixtureOrder(save, order);
  for (let index = 0; index < Math.ceil(threshold / MOUNT_SESSION_GAIN_CAP_V153); index++) {
    const session = perform({ type: "open-session", mountId }).session;
    if (!session) throw new Error("La séance de lien de l’essai est absente.");
    for (let drill = 0; drill < 3; drill++) {
      perform({ type: "exercise", sessionId: session.id, exerciseId: "groundwork", condition: "calm",
        eventId: `dev-${mountId.replaceAll("_", "-")}-${index}-${drill}` });
    }
    const state = perform({ type: "close-session", sessionId: session.id });
    const expectedCost = mountCareQuoteV153(state, mountId);
    if (expectedCost !== null) perform({ type: "care", mountId, expectedCost });
  }
  if (save.mountsV153!.mounts.find(mount => mount.id === mountId)?.bond !== threshold)
    throw new Error("Le lien requis pour la sortie de l’essai est absent.");
}

function prepareTournamentMount(save: SaveGame) {
  save.prologue = preparedChronicle(save);
  save.profile = { ...save.profile, rankId: "elite", acquiredRankIdV166: "elite", honor: RANK_THRESHOLDS.elite };
  const mountId = "kha_rha";
  const perform = (order: MountOrderV153) => mountFixtureOrder(save, order);
  const trial = perform({ type: "begin-trial", mountId }).trial;
  if (!trial) throw new Error("L’approche de test du Kha’Rha est absente.");
  for (const exercise of KHA_RHA_TRUST_EXERCISES_V153) {
    const option = exercise.options.find(entry => entry.ok);
    if (!option) throw new Error("L’épreuve de confiance ne peut pas être préparée.");
    perform({ type: "trust-exercise", trialId: trial.id, exerciseId: exercise.id, optionId: option.id, eventId: "dev-" + exercise.id });
  }
  perform({ type: "recruit", mountId, trialId: trial.id });
  prepareMountBond(save, mountId, MOUNT_TOURNAMENT_BOND_V156);
}

function prepareTerrainMounts(save: SaveGame) {
  save.profile = { ...save.profile, rankId: "elite", acquiredRankIdV166: "elite", honor: RANK_THRESHOLDS.elite, clanMarks: 2_000 };
  const perform = (order: MountOrderV153) => mountFixtureOrder(save, order);
  for (const mountId of ["razorwing", "burrow_wyrm_mount"]) {
    const expedition = mountExpeditionV153(mountId);
    const trial = perform({ type: "begin-trial", mountId }).trial;
    if (!expedition || !trial) throw new Error("Le parcours de recrutement de l’essai est absent.");
    let position = 0;
    for (const [index, stage] of expedition.stages.entries()) {
      while (position < stage.position) {
        perform({ type: "step-trial", trialId: trial.id, direction: 1 });
        position++;
      }
      const option = stage.options.find(entry => entry.ok);
      if (!option) throw new Error("L’épreuve du poste ne peut pas être préparée.");
      perform({ type: "trust-exercise", trialId: trial.id, exerciseId: stage.id, optionId: option.id,
        eventId: `dev-${mountId.replaceAll("_", "-")}-trial-${index}` });
    }
    perform({ type: "recruit", mountId, trialId: trial.id });
    prepareMountBond(save, mountId, MOUNT_RIDE_MIN_BOND_V156);
  }
}

function prepareTrophyHall(save: SaveGame): SaveGame {
  const mission = MISSION_BY_ID["desert-sandmaw"];
  const trophyId = "dev-trophy-hall-sandmaw";
  save.prologue = preparedChronicle(save);
  save.profile.acquiredRankIdV166 = "elite";
  save.mobilityV1 = { ...createMobilityLedger(save.createdAt), circulationPermit: true };
  save.trophies = [{
    id: trophyId, definitionId: mission.trophy.id, targetName: mission.targetName, targetKind: "beast",
    partId: mission.trophy.partId, condition: "intact", quality: "blooded", missionId: mission.id,
    difficultyId: "hunter", score: 82, claimedAt: save.createdAt,
    workshop: { completedActions: ["prepare"], bestScore: 82, lastCompletedAt: save.createdAt },
  }];
  const displayed = applyTrophyUsageV147(save, { kind: "display", trophyId, site: "ship" }, save.createdAt, { atPersonalTrophyHall: true });
  if (!displayed) throw new Error("La prise de test ne peut pas être exposée.");
  return displayed;
}

/** Historical inputs are prepared only in the disposable owner created by /dev. */
export function prepareDevExercise(save: SaveGame, id: string): SaveGame {
  if (id === "dev-reserve-hunt") return prepareDevReserveSave(save);
  if (id === "dev-origin-companions") {
    save.prologue = preparedChronicle(save);
    save.profile = { ...save.profile, rankId: "elite", acquiredRankIdV166: "elite", honor: RANK_THRESHOLDS.elite };
    save.originV151 = createOriginV151("O6");
  }
  if (id === "dev-trophy-hall") return prepareTrophyHall(save);
  if (id === "dev-war-operations") save.inventory.harvestV112 ??= emptyHarvestInventoryV112();
  if (id === "dev-mount-tournament") prepareTournamentMount(save);
  if (id === "dev-mount-terrain") prepareTerrainMounts(save);
  if (id === "dev-mounts-expeditions") {
    save.prologue = preparedChronicle(save);
    save.profile = { ...save.profile, rankId: "elder", acquiredRankIdV166: "elder",
      honor: BLACK_GOD_HONOR_THRESHOLD_V166, clanMarks: 2_000 };
  }
  if (id === "dev-queen-descent") {
    save.prologue = preparedChronicle(save);
    save.profile = { ...save.profile, rankId: "elite", acquiredRankIdV166: "elite", honor: RANK_THRESHOLDS.elite };
  }
  if (id === "dev-vehicles" || id === "dev-mounts") {
    save.profile = { ...save.profile, rankId: "blooded", honor: RANK_THRESHOLDS.blooded, clanMarks: 500 };
    save.mobilityV1 = { ...createMobilityLedger(save.createdAt), circulationPermit: id === "dev-vehicles" };
  }
  if (id === "dev-warp" || id === "dev-warp-w02" || id === "dev-warp-w03" || id === "dev-warp-w04" || id === "dev-warp-w05" || id === "dev-warp-wgb" || id === "dev-warp-tantalus") {
    save.prologue = preparedChronicle(save);
    save.warpEpochsV165 = preparedWarp(save, id);
  }
  if (id === "dev-l06") {
    for (const { id } of MISSIONS) {
      save.missionProgress[id] = { ...save.missionProgress[id], status: "completed", attempts: 1, completions: 1 };
    }
  }
  if (id === "dev-o6-terrace") {
    save.prologue = preparedChronicle(save);
    save.originV151 = createOriginV151("O6");
    save.eliteRecognitionV174 = {
      version: 1, ownerCreatedAt: save.createdAt, revision: 9, proofs: [...ELITE_RECOGNITION_PROOFS],
      audience: "restricted", witnessed: true, prepared: true, recognized: true, trials: preparedEliteTrials(),
    };
  }
  if (id === "dev-war-operations" || id === "dev-acheron-field" || id === "dev-forge" || id === "dev-forge-lots" || id === "dev-weapon-range") {
    save.loadout = { ...save.loadout, weaponIds: ["plasma-caster", "smart-disc"] };
  }
  if (id === "dev-field-support") {
    save.loadout = { ...save.loadout, weaponIds: ["wristblades", "combistick"] };
  }
  if (id === "dev-forge" || id === "dev-forge-lots") {
    const split = id === "dev-forge-lots";
    const sources = split ? [
      "oseris-iv--thunder-macaque", "oseris-iv--vineback-grazer",
      "nivalis-k--glacier-ram", "oseris-iv--mist-pouncer",
    ] : ["oseris-iv--thunder-macaque", "oseris-iv--vineback-grazer"];
    const archive = sources.flatMap((speciesId, index) => {
      const count = split ? (index < 2 ? 3 : 2) : 20;
      return anatomyPartsV112(speciesId).filter(part => !split || part.partId === "bone" || part.partId === "tissue").map(part => ({
        speciesId, partId: part.partId, label: part.label, count, qualityTotal: count * 75,
      }));
    });
    save.inventory.harvestV112 = { ...emptyHarvestInventoryV112(), archive };
  }
  if (id === "dev-kennel") {
    const candidate = HOUND_CATALOGUE_V147[0];
    const recruited = recruitAtKennelV147(save.houndsV147, { catalogueId: candidate.id, locationId: HOUND_KENNEL_LOCATION_V147 });
    if (!recruited.ok) throw new Error("Le chien de test est introuvable au chenil.");
    const wounded = woundHoundV147(recruited.state, candidate.id, save.createdAt);
    if (!wounded.ok) throw new Error("Le soin de test ne peut pas être préparé.");
    save.houndsV147 = {
      ...wounded.state,
      hounds: wounded.state.hounds.map(hound => ({ ...hound, bond: 75 })),
    };
  }
  return save;
}
