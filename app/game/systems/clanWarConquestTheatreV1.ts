/**
 * Launch/return adapters for clan war battle campaigns. Each existing mode keeps
 * its own engine; these pure helpers prepare an isolated, in-memory theatre and
 * read the engine's own state to map it to the unified ConquestMissionResultV1.
 * Nothing here touches the free V85/V96 archives, V115 ledger or SaveGame.
 */
import {
  advanceWarTurnV85, createWarSimulationV85, queueWarOrderV85, warTerritoriesForSimulationV96,
  type WarSimulationV85, type WarUpdateV85,
} from "./clanWarV85";
import { canyonReportM037 } from "./clanWarM037";
import { warEvacuationSelectionV100 } from "./clanWarEvacuationV100";
import {
  WAR_MISSION_TEMPLATES_V114, createWarMissionBoardV114, issueWarDispatchV114, resolveWarDispatchesV114,
} from "./clanWarMissionModesV114";
import type { WarMissionReportV115 } from "./clanWarOperationsV115";
import type { PitNarrativeResultInput } from "./pitNarrativeTrialsV57";
import type { MissionResult } from "../types";
import {
  CONQUEST_DATA_V1, conquestModeV1, type ConquestLauncherV1, type ConquestOutcomeV1, type ConquestPointV1,
} from "./clanWarConquestV1";

export type ConquestTheatreKindV1 = "assault-v106" | "convoy-v105" | "evacuation-v100" | "canyon-m037";
export const CONQUEST_THEATRE_KINDS_V1: readonly ConquestTheatreKindV1[] = ["assault-v106", "convoy-v105", "evacuation-v100", "canyon-m037"];
/** In-memory theatre: a Korthas exercise front prepared for one mission point. */
export interface ConquestTheatreV1 {
  kind: ConquestTheatreKindV1; simulation: WarSimulationV85; cycles: number; maxCycles: number;
  fromId: string; targetId: string; patientIds: string[];
}

/** Stable uint32 seed for a point (campaign entropy + point id + attempt). */
export function conquestPointSeedV1(entropy: number, point: Pick<ConquestPointV1, "id" | "attempts">): number {
  let h = (2166136261 ^ entropy) >>> 0;
  const text = `${point.id}#${point.attempts}`;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 2147483647 || 1;
}

/** Every catalogue mode maps to exactly one launcher. */
export function conquestLauncherForModeV1(modeId: string): ConquestLauncherV1 | null {
  return conquestModeV1(modeId)?.launcher ?? null;
}

/** Prepares the theatre for a strategic-order mode (assault V106, convoy V105, evacuation V100, canyon M037). */
export function createConquestTheatreV1(kind: ConquestTheatreKindV1, seed: number): ConquestTheatreV1 {
  const t = CONQUEST_DATA_V1.tuning.theatre;
  const maxCycles = t.maxCycles[kind];
  let simulation = createWarSimulationV85(seed);
  if (kind === "assault-v106") return { kind, simulation, cycles: 0, maxCycles, fromId: t.assault.fromId, targetId: t.assault.targetId, patientIds: [] };
  if (kind === "convoy-v105") return { kind, simulation, cycles: 0, maxCycles, fromId: t.convoy.fromId, targetId: "", patientIds: [] };
  if (kind === "evacuation-v100") {
    // Aftermath of a skirmish: the field medic's patients are real roster people, marked wounded.
    const wounded = simulation.combatants.filter(c => c.territoryId === t.evacuation.fromId && c.status === "fit" && !c.garrison)
      .slice(0, t.evacuation.patients).map(c => c.id);
    simulation = { ...simulation, combatants: simulation.combatants.map(c => wounded.includes(c.id) ? { ...c, status: "wounded" as const } : c) };
    return { kind, simulation, cycles: 0, maxCycles, fromId: t.evacuation.fromId, targetId: t.evacuation.targetId, patientIds: wounded };
  }
  // Canyon M037: our vanguard already holds the Passage des Lames Plates with one guard.
  const guard = simulation.combatants.find(c => c.territoryId === t.canyon.guardFrom && c.status === "fit" && c.garrison)
    ?? simulation.combatants.find(c => c.territoryId === t.canyon.guardFrom && c.status === "fit");
  simulation = {
    ...simulation,
    territories: { ...simulation.territories, [t.canyon.passageId]: { ...simulation.territories[t.canyon.passageId], controller: "CON-F01" } },
    combatants: simulation.combatants.map(c => c.id === guard?.id ? { ...c, territoryId: t.canyon.passageId, garrison: true } : c),
  };
  return { kind, simulation, cycles: 0, maxCycles, fromId: t.canyon.fromId, targetId: t.canyon.passageId, patientIds: [] };
}

/** Evacuation order draft built from the V100 selection helper. */
export function conquestEvacuationDraftV1(theatre: ConquestTheatreV1) {
  return { kind: "evacuate" as const, fromId: theatre.fromId, targetId: theatre.targetId,
    combatantIds: warEvacuationSelectionV100(theatre.simulation, theatre.fromId), cargo: { s: 0, m: 0, i: 0 } };
}
/** Assault draft for the V106 planner: the detachment are fit mobile people at the departure. */
export function conquestAssaultDraftV1(theatre: ConquestTheatreV1) {
  const size = CONQUEST_DATA_V1.tuning.theatre.assault.detachment;
  const reserved = new Set(theatre.simulation.orders.flatMap(order => order.combatantIds));
  return { kind: "attack" as const, fromId: theatre.fromId, targetId: theatre.targetId,
    combatantIds: theatre.simulation.combatants.filter(c => c.factionId === "CON-F01" && c.territoryId === theatre.fromId && c.status === "fit" && c.trainingUntilTurn === null && !reserved.has(c.id)).slice(0, size).map(c => c.id),
    cargo: { s: 0, m: 0, i: 0 } };
}
/** Queues the V100 evacuation order on the theatre. */
export function queueConquestEvacuationV1(theatre: ConquestTheatreV1): WarUpdateV85 {
  return queueWarOrderV85(theatre.simulation, conquestEvacuationDraftV1(theatre));
}

/** Reads the theatre with the engine's own state. */
export function conquestTheatreOutcomeV1(theatre: ConquestTheatreV1): ConquestOutcomeV1 | "pending" {
  const s = theatre.simulation;
  let won = false;
  if (theatre.kind === "assault-v106") won = s.territories[theatre.targetId]?.controller === "CON-F01";
  else if (theatre.kind === "convoy-v105") {
    const route = s.convoyRouteV105;
    won = Boolean(route && route.territoryIds.length - 1 >= CONQUEST_DATA_V1.tuning.theatre.convoy.minimumLegs
      && route.completedOrderIds.length === route.territoryIds.length - 1);
  } else if (theatre.kind === "evacuation-v100") won = theatre.patientIds.length > 0 && theatre.patientIds.every(id => s.combatants.find(c => c.id === id)?.territoryId === theatre.targetId);
  else won = Boolean(canyonReportM037(s));
  if (won) return "victory";
  return theatre.cycles >= theatre.maxCycles ? "defeat" : "pending";
}

/** Resolves one strategic cycle with advanceWarTurnV85 (the free-front turn engine). */
export function advanceConquestTheatreV1(theatre: ConquestTheatreV1): { theatre: ConquestTheatreV1; message: string } {
  if (theatre.cycles >= theatre.maxCycles) return { theatre, message: "Plus aucun cycle disponible pour cette opération." };
  const result = advanceWarTurnV85(theatre.simulation);
  return { theatre: result.accepted ? { ...theatre, simulation: result.state, cycles: theatre.cycles + 1 } : theatre, message: result.message };
}

/** Planner/inspector territories of the theatre (for labels). */
export function conquestTheatreSiteNameV1(theatre: ConquestTheatreV1, id: string): string {
  return warTerritoriesForSimulationV96(theatre.simulation).find(site => site.id === id)?.name ?? id;
}

/** V114 template for a mode engine at a difficulty (1-based). */
export function conquestV114TemplateV1(modeId: string, difficulty: number) {
  const ids = conquestModeV1(modeId)?.templates ?? [];
  const id = ids[Math.max(0, Math.min(ids.length - 1, difficulty - 1))];
  return WAR_MISSION_TEMPLATES_V114.find(template => template.id === id) ?? null;
}

/** Real-time duration of a detached operation: template duration ÷ data divisor. */
export function conquestDispatchDurationV1(modeId: string, difficulty: number): number {
  const template = conquestV114TemplateV1(modeId, difficulty);
  return Math.max(1000, Math.round((template?.durationMs ?? 120000) / CONQUEST_DATA_V1.tuning.dispatchSpeedDivisor));
}

/** Pure V114 dispatch resolution: the detachment is issued then resolved by the V114 engine's deterministic roll. */
export function resolveConquestDispatchV1(modeId: string, difficulty: number, seed: number): ConquestOutcomeV1 {
  const template = conquestV114TemplateV1(modeId, difficulty);
  const t = CONQUEST_DATA_V1.tuning.theatre.dispatch;
  if (!template) return "defeat";
  const simulation = createWarSimulationV85(seed);
  const members = simulation.combatants.filter(c => c.factionId === "CON-F01" && c.territoryId === t.fromId && c.status === "fit" && c.trainingUntilTurn === null).slice(0, t.detachment).map(c => c.id);
  const board = createWarMissionBoardV114(simulation.planetId ?? "korthas");
  const issued = issueWarDispatchV114(board, simulation, template.id, t.fromId, t.targetId, members, seed);
  if (issued.error) return "defeat";
  const resolved = resolveWarDispatchesV114(issued.board, seed + (template.durationMs ?? 0));
  return resolved.reports.at(-1)?.success ? "victory" : "defeat";
}

/** HuntCanvas onFinish/onAbort → unified outcome. */
export function conquestOutcomeFromHuntV1(result: Pick<MissionResult, "outcome">, aborted = false): ConquestOutcomeV1 {
  if (aborted || result.outcome === "abandoned") return "retreat";
  return result.outcome === "success" ? "victory" : "defeat";
}
/** ClanWarOperationsV115 report → unified outcome (same three values). */
export function conquestOutcomeFromV115V1(report: Pick<WarMissionReportV115, "outcome">): ConquestOutcomeV1 { return report.outcome; }
/** V114 engine phase → unified outcome. */
export function conquestOutcomeFromV114V1(phase: "active" | "victory" | "defeat"): ConquestOutcomeV1 | "pending" {
  return phase === "active" ? "pending" : phase;
}
/** PitCanvas narrative result → unified outcome; a draw or a mismatched result is a retreat (no conquest change). */
export function conquestOutcomeFromPitV1(result: PitNarrativeResultInput | null, leftId: string, rightId: string): ConquestOutcomeV1 {
  if (!result || result.leftId !== leftId || result.rightId !== rightId || !result.resultId) return "retreat";
  return result.winnerId === leftId ? "victory" : result.winnerId === rightId ? "defeat" : "retreat";
}
/** Siege component contract (ClanWarSiegeV1 onComplete) → unified outcome. */
export function conquestOutcomeFromSiegeV1(result: { outcome: ConquestOutcomeV1 }): ConquestOutcomeV1 {
  return result.outcome === "victory" || result.outcome === "defeat" ? result.outcome : "retreat";
}
/** True for the RTS-type mission modes: at launch the player chooses between the real-time
 * command mode (ClanWarCommandV1) and the existing order-cycle version. The stored mode is unchanged. */
export function conquestOffersCommandV1(modeId: string): boolean {
  return conquestModeV1(modeId)?.engine === "rts";
}
/** Real-time command result → unified outcome. `dishonour` (squads left behind) is reported by the mode's own debrief. */
export function conquestOutcomeFromCommandV1(result: { outcome: ConquestOutcomeV1; dishonour?: number }): ConquestOutcomeV1 {
  return result.outcome === "victory" || result.outcome === "defeat" ? result.outcome : "retreat";
}
/** Hunt mission chosen for the world's biome (data table). */
export function conquestHuntMissionIdV1(biome: string): string {
  return CONQUEST_DATA_V1.huntByBiome[biome] ?? CONQUEST_DATA_V1.huntByBiome.temperate;
}
/** Detached operation led in person (field-action raid, ClanWarFieldActionV1 onComplete) → unified outcome.
 * The point is then recorded with the same applyConquestMissionResultV1 call as a received detachment
 * report, so `point.dispatch`, attempts and region control evolve exactly as for « Recevoir le rapport ». */
export function conquestOutcomeFromRaidV1(result: { outcome: unknown; dishonour?: number } | null | undefined): ConquestOutcomeV1 {
  return result?.outcome === "victory" || result?.outcome === "defeat" ? result.outcome : "retreat";
}
/** Raid threat for a dispatch point: the V114 template's own threat (1 when the mode has no template). */
export function conquestRaidThreatV1(modeId: string, difficulty: number): number {
  return conquestV114TemplateV1(modeId, difficulty)?.threat ?? 1;
}
/** Detached operation commanded remotely (2026-12-06, « Commander le détachement à distance »): every dispatch
 * mode offers the real-time command mode (ClanWarCommandV1) beside the send-and-wait and the raid led in person,
 * only while no detachment is en route (the dispatch screen shows its choice only then). */
export function conquestDispatchOffersCommandV1(modeId: string): boolean {
  return conquestModeV1(modeId)?.launcher === "dispatch";
}
/** Remote command of a detachment (ClanWarCommandV1 onComplete) → unified outcome. Recorded with the same
 * applyConquestMissionResultV1 call as « Recevoir le rapport », like the raid; squads left behind do not change it. */
export function conquestOutcomeFromDispatchCommandV1(result: { outcome: unknown; dishonour?: number } | null | undefined): ConquestOutcomeV1 {
  return result?.outcome === "victory" || result?.outcome === "defeat" ? result.outcome : "retreat";
}
/** Theatre mission played in real time (ClanWarFieldActionV1 onComplete, kinds assault / escort / extraction / canyon)
 * → the theatre's own result shape, the ConquestOutcomeV1 the cycle version concludes with: victory when the
 * objective is met (the field action already turns an unfinished convoy or evacuation into a defeat), defeat when
 * it fails, retreat when the player withdraws (the cycle version's « Ordonner le repli »). */
export function conquestOutcomeFromTheatreFieldV1(result: { outcome: unknown; dishonour?: number } | null | undefined): ConquestOutcomeV1 {
  return result?.outcome === "victory" || result?.outcome === "defeat" ? result.outcome : "retreat";
}
