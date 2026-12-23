import { MISSION_BY_ID } from "../data";
import data from "../data/queenContractV1.json";
import descent from "../data/queenDescentActionV1.json";
import type { DifficultyId, EnemyArchetype, MissionDefinition, MissionId, MissionResult, SaveGame, TrophyRecord } from "../types";
import { emptyHarvestInventoryV112, normalizeHarvestInventoryV112, type FieldSpecimenV112 } from "./harvestInventoryV112";
import type { HuntCustomLevelHostV1, HuntCustomLevelV1 } from "./huntCustomLevelV1";
import type { HuntRootedBossPoseV1, HuntRootedBossV1 } from "./huntRootedBossV1";
import { buildHiveLevelV1, hiveHashV1, type HiveDataV1 } from "./queenDescentActionV1";
import { queenHuntContractV163, recordQueenHuntResultV163, type QueenHuntActiveContractV163, type QueenHuntOutcomeV163,
  type QueenHuntSizeIdV163 } from "./queenHuntV163";

/**
 * Hive contracts of the Queen Hunt mode, played in the hunt runtime (V1): one seeded hive
 * per contract, a rooted queen in the last chamber, one settlement. The gallery reuses the
 * Descent's generator; every value lives in `queenContractV1.json`.
 *
 * Source: campaign bible, « Mode Queen Hunt ». These hives never count for ranks and never
 * write `firstQueenResolved`. Facehuggers and warriors have no hunt body in the catalogue:
 * they are left out and said so in docs/campagne/CONTRATS_RUCHE_20261223.md.
 */

const LAYOUT = descent.layout;

export interface QueenContractV1 {
  size: QueenHuntSizeIdV163;
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  host: Required<HuntCustomLevelHostV1>;
  encounterRun: number;
  /** Empty unless the tuning file is broken. */
  errors: readonly string[];
}

/** What a finished hunt reports for its contract. */
export interface QueenContractReportV1 {
  eventId: string;
  contractId: QueenHuntActiveContractV163["contractId"];
  outcome: QueenHuntOutcomeV163;
  score: number;
  difficultyId: DifficultyId;
  /** The queen's skull as claimed in the hunt; null unless the contract is won. */
  skull: Pick<TrophyRecord, "condition" | "quality"> | null;
  at: string;
}

/** Short texts and materials of one hive size, for the panel and the receipt. */
export function queenContractBriefV1(size: QueenHuntSizeIdV163) {
  const { content, queenLabel, materials } = data.sizes[size];
  return { content, queenLabel, rewards: [data.trophy.name, ...materials.map((material) => material.label)] };
}
export const QUEEN_CONTRACT_TEXT_V1 = data.text;

/** One event per contract taken: a replayed settlement is recognised. */
export function queenContractEventIdV1(contract: QueenHuntActiveContractV163): string {
  return `queen-contract:${Date.parse(contract.takenAt)}`;
}

function rootedQueen(size: QueenHuntSizeIdV163, level: HuntCustomLevelV1): HuntRootedBossV1 {
  const { art, rightMargin, lines, vulnerability, speciesId, sightRange, agonySeconds } = data.queen;
  const { scale, restSeconds, openSeconds, recoilSeconds, breath, bite } = data.sizes[size].queen;
  const arena = level.world.bossArena;
  const x = Math.round(arena.x + arena.width - rightMargin - (art.crestRight - art.baseX) * scale);
  return {
    speciesId, x, width: Math.round(art.baseWidth * scale), height: Math.round((art.baseY - art.bodyTop) * scale),
    mouthX: Math.round(x + (art.mouthX - art.baseX) * scale), mouthHeight: Math.round((art.baseY - art.mouthY) * scale),
    sightRange, restSeconds, recoilSeconds, openSeconds, agonySeconds, breath, bite, vulnerability,
    art: { frameWidth: art.frameWidth, frameHeight: art.frameHeight, baseX: art.baseX, baseY: art.baseY, scale,
      images: art.images as Record<HuntRootedBossPoseV1, string>, breathJet: art.breathJet },
    lines,
  };
}

function buildMission(size: QueenHuntSizeIdV163): MissionDefinition {
  const { presentation: _presentation, ...host } = MISSION_BY_ID[data.hostMissionId as MissionId];
  void _presentation;
  const contract = queenHuntContractV163(`queen-hunt-${size}`)!, tuning = data.sizes[size], text = data.text;
  const attack = (id: "breath" | "bite", label: string) => ({ id, label, damage: tuning.queen[id].damage, rangePx: tuning.queen[id].range,
    cooldownSeconds: tuning.queen.restSeconds, telegraphMs: tuning.queen[id].warnSeconds * 1000,
    behavior: id === "bite" ? "melee" as const : "area" as const });
  return {
    ...host, title: contract.label, subtitle: text.subtitle, planetName: text.location, briefing: text.briefing,
    targetName: tuning.queenLabel, targetKind: "beast", threatLevel: tuning.threatLevel as MissionDefinition["threatLevel"],
    debrief: { success: text.success, failureHint: text.failureHint, nextLead: null },
    prerequisiteMissionId: null, baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [], honorRules: [],
    parTimeSeconds: contract.durationMinutes * 60, palette: { ...descent.palette },
    objectives: host.objectives.flatMap((objective) => objective.kind === "boss" || objective.kind === "extract"
      ? [{ ...objective, ...text[objective.kind], honorBonus: 0 }] : []),
    enemyWaves: tuning.waves.map((wave) => ({ ...wave, trigger: wave.trigger as "start" | "boss-phase",
      archetype: wave.archetype as EnemyArchetype, threatLevel: wave.threatLevel as 1 | 2 | 3 })),
    boss: { ...host.boss, name: tuning.queenLabel, title: text.subtitle, maxHealth: tuning.queen.health, moveSpeed: 0,
      attacks: [attack("breath", "Souffle acide"), attack("bite", "Morsure")],
      phases: [{ ...host.boss.phases[0], id: "queen-rooted", label: text.phase, startsAtHealthRatio: 1,
        behavior: data.queen.lines.open, hazard: data.queen.lines.breath, speedMultiplier: 1, damageMultiplier: 1 }] },
    trophy: { ...host.trophy, ...data.trophy, targetName: tuning.queenLabel, partId: "skull-and-spine" },
  };
}

/**
 * The hive of one contract, deterministic in (size, seed).
 *
 * @example
 * const { mission, level, encounterRun, errors } = createQueenContractV1("petite", 7);
 */
export function createQueenContractV1(size: QueenHuntSizeIdV163, seed: number): QueenContractV1 {
  const tuning = data.sizes[size], mission = buildMission(size), key = seed >>> 0;
  const host = { missionId: mission.id, recoverCount: 0, checkpointCount: descent.world.checkpointCount };
  const hive = {
    ...descent, layout: { ...LAYOUT, middle: { min: tuning.middle, max: tuning.middle }, arenas: ["chambre"] },
    segments: { ...descent.segments, chambre: data.chamber },
  } as unknown as HiveDataV1;
  const { level, errors } = buildHiveLevelV1(hive, `queen-contract-${size}-${key.toString(16)}`,
    (attempt) => `queen-contract|${size}|${key}|${attempt}`, host, (base) => ({
      ...base, rootedBoss: rootedQueen(size, base),
      backdrop: { variant: "high-massif", image: data.backdrop },
      ...(Object.keys(tuning.waveSpecies).length ? { roster: { waveSpecies: tuning.waveSpecies } } : {}),
      text: { trackedAnnouncement: data.text.tracked, defeatAnnouncement: `${tuning.queenLabel} vaincue.` },
    }));
  return { size, mission, level, host, encounterRun: data.encounterRun, errors };
}

/** Seed of a contract: the same contract always opens the same hive. */
export function queenContractSeedV1(ownerCreatedAt: string, contract: QueenHuntActiveContractV163): number {
  return hiveHashV1(`queen-contract|${ownerCreatedAt}|${contract.contractId}|${contract.takenAt}`);
}

/**
 * Read the hunt's own result. Won: the queen is dead and the hunter boarded alive with the skull.
 * Death (even left from the death screen) loses the contract; any other exit is a retreat.
 */
export function queenContractReportV1(contract: QueenHuntActiveContractV163,
  result: Pick<MissionResult, "outcome" | "completedObjectiveIds" | "honorEvents" | "trophyClaims" | "score" | "difficultyId" | "completedAt">,
): QueenContractReportV1 {
  const bossId = MISSION_BY_ID[data.hostMissionId as MissionId].objectives.find((objective) => objective.kind === "boss")!.id;
  const claim = result.trophyClaims.find((entry) => entry.definitionId === data.trophy.id);
  const won = result.outcome === "success" && result.completedObjectiveIds.includes(bossId) && claim !== undefined;
  const died = result.honorEvents.some((event) => event.id === data.deathHonourEventId);
  return {
    eventId: queenContractEventIdV1(contract), contractId: contract.contractId,
    outcome: won ? "reussi" : result.outcome === "abandoned" && !died ? "replie" : "echoue",
    score: Math.max(0, Math.min(100, Math.round(Number(result.score) || 0))), difficultyId: result.difficultyId,
    skull: won ? { condition: claim.condition, quality: claim.quality } : null, at: result.completedAt,
  };
}

const storageRefusal = (save: Pick<SaveGame, "trophies" | "inventory">, materials: number): string | null => {
  if (save.trophies.length >= data.limits.trophies) return "Salle des trophées pleine : le crâne n’aurait pas de place.";
  const depot = normalizeHarvestInventoryV112(save.inventory.harvestV112 ?? emptyHarvestInventoryV112());
  if (!depot) return "Dépôt de prises illisible.";
  return depot.specimens.length + materials > data.limits.depot ? "Dépôt de prises plein : libère de la place avant de partir." : null;
};

/** Why the hunter may not leave for the active contract, or null. A win must always fit. */
export function queenContractDepartureRefusalV1(save: Pick<SaveGame, "trophies" | "inventory" | "queenHuntV163">): string | null {
  const contract = queenHuntContractV163(save.queenHuntV163?.activeContract?.contractId);
  return contract && storageRefusal(save, data.sizes[contract.size].materials.length);
}

export interface QueenContractSettlementV1 {
  accepted: boolean;
  changed: boolean;
  message: string;
  /** Written in one go; the honour follows from the recorded result (honorSourcesV169). */
  patch: Partial<Pick<SaveGame, "queenHuntV163" | "trophies" | "inventory">>;
}

/**
 * Settle the active contract once: result, skull and materials in the same patch.
 *
 * @example
 * const { changed, patch } = settleQueenContractV1(save, report);
 * if (changed) persist({ ...save, ...patch });
 */
export function settleQueenContractV1(save: SaveGame, report: QueenContractReportV1): QueenContractSettlementV1 {
  const none = (accepted: boolean, message: string) => ({ accepted, changed: false, message, patch: {} });
  const state = save.queenHuntV163, contract = queenHuntContractV163(report.contractId);
  if (!state || !contract) return none(false, "Aucun contrat de ruche à régler.");
  const known = state.results.some((result) => result.eventId === report.eventId);
  if (!known && (!state.activeContract || queenContractEventIdV1(state.activeContract) !== report.eventId)) {
    return none(false, "Ce résultat ne correspond pas au contrat en cours.");
  }
  const won = report.outcome === "reussi" && report.skull !== null;
  const update = recordQueenHuntResultV163(state, { eventId: report.eventId, contractId: contract.id, outcome: report.outcome,
    score: report.score, xenoEncountered: true, ...(won ? { queenSlain: true as const } : {}), at: report.at });
  if (!update.changed) return none(update.accepted, update.message);
  if (!won || !report.skull) {
    return { accepted: true, changed: true, patch: { queenHuntV163: update.state },
      message: `${contract.label} : ${report.outcome === "replie" ? "repli, contrat refermé" : "contrat perdu"}. Aucune récompense.` };
  }
  const tuning = data.sizes[contract.size];
  const refusal = storageRefusal(save, tuning.materials.length);
  if (refusal) return none(false, refusal);
  const quality = { pristine: 95, intact: 75, damaged: 45 }[report.skull.condition];
  const depot = normalizeHarvestInventoryV112(save.inventory.harvestV112 ?? emptyHarvestInventoryV112())!;
  const specimens: FieldSpecimenV112[] = tuning.materials.map((material) => ({ ...material, id: `${report.eventId}:${material.partId}`,
    sourceId: report.eventId, speciesId: data.queen.speciesId, quality, stage: "raw" }));
  const harvestV112 = normalizeHarvestInventoryV112({ ...depot, specimens: [...depot.specimens, ...specimens] });
  if (!harvestV112) return none(false, "Le dépôt de prises refuse les matériaux de la ruche.");
  const skull: TrophyRecord = { id: report.eventId, definitionId: data.trophy.id, sourceEnemyId: data.queen.speciesId,
    targetName: tuning.queenLabel, targetKind: "beast", partId: "skull-and-spine", ...report.skull,
    missionId: data.hostMissionId as MissionId, difficultyId: report.difficultyId, score: report.score, claimedAt: report.at };
  return { accepted: true, changed: true,
    message: `${contract.label} : contrat rempli. ${contract.rewardHonorProposed} d’honneur, ${queenContractBriefV1(contract.size).rewards.join(", ").toLowerCase()}.`,
    patch: { queenHuntV163: update.state, trophies: [...save.trophies, skull], inventory: { ...save.inventory, harvestV112 } } };
}
