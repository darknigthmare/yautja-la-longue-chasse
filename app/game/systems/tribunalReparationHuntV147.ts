import { MISSION_BY_ID } from "../data";
import type { MissionId, MissionResult, SaveGame } from "../types";
import type { HonorTribunalV147 } from "./honorTribunalV147";

/** Local campaign trial: a real departure, its conduct and its return. This is
 * not a new mission or a universal Yautja rite. The tribunal keeps the sentence
 * until the hunter presents this return. */
export interface TribunalReparationHuntV147 {
  ownerCreatedAt: string;
  missionId: MissionId;
  encounterRun: number;
  completionsAtDeparture: number;
  /** Stable across suspension: the active-hunt lease runId changes on resume. */
  startedAt: string;
  outcome: "active" | "success" | "failed" | "abandoned" | "conduct-breached";
  completedAt: string | null;
  /** Lease that settled the return, not the identity used to resume the trial. */
  settledRunId: string | null;
  honoredRuleIds: string[];
}

export interface TribunalHuntSessionV147 {
  ownerSaveCreatedAt: string;
  missionId: string;
  encounterRun: number;
  startedAt: string;
  runId: string;
}
export interface TribunalHuntDepartureV147 extends TribunalHuntSessionV147 {
  missionCompletions: number;
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const iso = (v: unknown): v is string => typeof v === "string" && v.length <= 40 && Number.isFinite(Date.parse(v));
const identifier = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 128 && !/[\u0000-\u001f]/.test(v);
const missionId = (v: unknown): v is MissionId => typeof v === "string" && Object.hasOwn(MISSION_BY_ID, v);

export function parseTribunalReparationHuntV147(value: unknown): TribunalReparationHuntV147 | null {
  if (!record(value) || !iso(value.ownerCreatedAt) || !missionId(value.missionId) || !iso(value.startedAt) ||
      !Number.isSafeInteger(value.encounterRun) || (value.encounterRun as number) < 0 ||
      !Number.isSafeInteger(value.completionsAtDeparture) || (value.completionsAtDeparture as number) < 0 ||
      (value.completionsAtDeparture as number) > (value.encounterRun as number) ||
      !["active", "success", "failed", "abandoned", "conduct-breached"].includes(String(value.outcome)) ||
      !Array.isArray(value.honoredRuleIds) || value.honoredRuleIds.length > 32) return null;
  const rules = MISSION_BY_ID[value.missionId].honorRules;
  const allowed = rules.map(rule => rule.id);
  const required = rules.filter(rule => rule.violationPenalty > 0).map(rule => rule.id);
  const honoredRuleIds = value.honoredRuleIds;
  if (new Set(honoredRuleIds).size !== honoredRuleIds.length ||
      honoredRuleIds.some(id => typeof id !== "string" || !allowed.includes(id))) return null;
  if (value.outcome === "active") {
    if (value.completedAt !== null || value.settledRunId !== null || value.honoredRuleIds.length) return null;
  } else {
    if (!iso(value.completedAt) || Date.parse(value.completedAt) < Date.parse(value.startedAt) || !identifier(value.settledRunId)) return null;
    if (value.outcome === "success" && required.some(id => !honoredRuleIds.includes(id))) return null;
  }
  return {
    ownerCreatedAt: value.ownerCreatedAt, missionId: value.missionId, encounterRun: value.encounterRun as number,
    completionsAtDeparture: value.completionsAtDeparture as number,
    startedAt: value.startedAt, outcome: value.outcome as TribunalReparationHuntV147["outcome"],
    completedAt: value.completedAt as string | null, settledRunId: value.settledRunId as string | null,
    honoredRuleIds: [...value.honoredRuleIds] as string[],
  };
}

/** Called in the same confirmed campaign write as the planetary departure.
 * A discarded recovery can be replaced by a new departure; an earned return
 * stays available until its presentation, even if another hunt is played. */
export function bindTribunalReparationHuntV147(
  value: HonorTribunalV147 | null | undefined, session: TribunalHuntDepartureV147,
): HonorTribunalV147 | null | undefined {
  const reparation = value?.reparation;
  if (!value || !reparation || reparation.hunt?.outcome === "success" || !missionId(session.missionId) ||
      !iso(session.startedAt) || Date.parse(session.startedAt) < Date.parse(reparation.orderedAt)) return value;
  const hunt = parseTribunalReparationHuntV147({
    ownerCreatedAt: session.ownerSaveCreatedAt, missionId: session.missionId, encounterRun: session.encounterRun,
    completionsAtDeparture: session.missionCompletions,
    startedAt: session.startedAt, outcome: "active", completedAt: null, settledRunId: null, honoredRuleIds: [],
  });
  if (!hunt) return value;
  return { ...value, reparation: { ...reparation, hunt } };
}

/** Receives the actual session only AFTER applyMissionResult accepted this
 * encounter. Counters alone, imported totals and unrelated hunts cannot create
 * a return. Failure and retreat keep the sentence and allow another attempt. */
export function settleTribunalReparationHuntV147(
  before: SaveGame, progressed: SaveGame, result: MissionResult, session: TribunalHuntSessionV147,
): SaveGame {
  const tribunal = before.tribunalV147;
  const reparation = tribunal?.reparation;
  const hunt = reparation?.hunt;
  if (!tribunal || !reparation || !hunt || hunt.outcome !== "active" ||
      progressed.tribunalV147?.reparation?.verdictId !== reparation.verdictId ||
      progressed.tribunalV147?.reparation?.orderedAt !== reparation.orderedAt ||
      before.createdAt !== progressed.createdAt || hunt.ownerCreatedAt !== before.createdAt ||
      session.ownerSaveCreatedAt !== before.createdAt || session.missionId !== hunt.missionId ||
      result.missionId !== hunt.missionId || session.encounterRun !== hunt.encounterRun ||
      result.harvestEncounterRunV112 !== hunt.encounterRun || session.startedAt !== hunt.startedAt ||
      !identifier(session.runId) || !iso(result.completedAt) || Date.parse(result.completedAt) < Date.parse(hunt.startedAt)) return progressed;
  const previous = before.missionProgress[hunt.missionId], next = progressed.missionProgress[hunt.missionId];
  if (previous.attempts !== hunt.encounterRun || previous.completions !== hunt.completionsAtDeparture || next.attempts !== previous.attempts + 1 ||
      next.completions !== previous.completions + (result.outcome === "success" ? 1 : 0) ||
      next.lastPlayedAt !== result.completedAt ||
      (before.inventory.harvestV112?.settledEncounterRuns[hunt.missionId] ?? -1) >= hunt.encounterRun ||
      progressed.inventory.harvestV112?.settledEncounterRuns[hunt.missionId] !== hunt.encounterRun) return progressed;
  const mission = MISSION_BY_ID[hunt.missionId];
  const events = Array.isArray(result.honorEvents) ? result.honorEvents : [];
  const missedOptionalBonus = (event: MissionResult["honorEvents"][number]): boolean =>
    event.kind === "violation" && event.value === 0 && mission.honorRules.some(rule =>
      rule.violationPenalty === 0 && event.id === `honor-rule:${rule.id}`);
  const resolvedRules = mission.honorRules.map(rule => {
    const matches = events.filter(event => record(event) && event.id === `honor-rule:${rule.id}`);
    // Scanning a boss emits its rule as "scan" before the final resolution;
    // other fulfilled rules emit "objective". Use the authored id and value.
    const honored = matches.length === 1 && ["scan", "objective"].includes(matches[0].kind) &&
      matches[0].value === rule.bonus && rule.bonus > 0;
    // A missed bonus is optional; a duplicated or contradictory authored
    // event is still invalid, even when the rule carries no penalty.
    const valid = honored || (matches.length === 0 && rule.violationPenalty === 0) ||
      (matches.length === 1 && missedOptionalBonus(matches[0]));
    return { id: rule.id, honored, valid };
  });
  const honoredRuleIds = resolvedRules.filter(rule => rule.honored).map(rule => rule.id);
  const completeObjectives = mission.objectives.every(objective =>
    (!objective.required && objective.kind !== "extract") || result.completedObjectiveIds.includes(objective.id));
  const conductKept = resolvedRules.every(rule => rule.valid) && events.every(event =>
    record(event) && typeof event.id === "string" && event.id.length > 0 &&
    typeof event.value === "number" && Number.isFinite(event.value) && event.value >= 0 &&
    ["honorable-kill", "scan", "objective", "violation", "duel"].includes(event.kind) &&
    (event.kind !== "violation" || missedOptionalBonus(event)));
  const outcome = result.outcome === "success"
    ? completeObjectives && conductKept ? "success" : "conduct-breached"
    : result.outcome;
  const settled = parseTribunalReparationHuntV147({ ...hunt, outcome, completedAt: result.completedAt,
    settledRunId: session.runId, honoredRuleIds });
  if (!settled) return progressed;
  return { ...progressed, tribunalV147: { ...tribunal, reparation: { ...reparation, hunt: settled } } };
}

export function tribunalReparationMatchesCampaignV147(
  value: HonorTribunalV147 | null | undefined, ownerCreatedAt: string, progress: SaveGame["missionProgress"],
): boolean {
  const hunt = value?.reparation?.hunt;
  if (!hunt) return true;
  const mission = progress[hunt.missionId];
  if (!mission || hunt.ownerCreatedAt !== ownerCreatedAt || !parseTribunalReparationHuntV147(hunt) ||
      !iso(value?.reparation?.orderedAt) || Date.parse(hunt.startedAt) < Date.parse(value.reparation.orderedAt)) return false;
  if (hunt.outcome === "active") return mission.attempts === hunt.encounterRun && mission.completions === hunt.completionsAtDeparture;
  return mission.attempts > hunt.encounterRun &&
    mission.completions >= hunt.completionsAtDeparture + (hunt.outcome === "success" || hunt.outcome === "conduct-breached" ? 1 : 0);
}

export function reparationReturnReadyV147(
  value: HonorTribunalV147 | null | undefined, ownerCreatedAt: string, progress: SaveGame["missionProgress"], now?: string,
): boolean {
  const hunt = value?.reparation?.hunt;
  return !!hunt && hunt.outcome === "success" && tribunalReparationMatchesCampaignV147(value, ownerCreatedAt, progress) &&
    (now === undefined || (iso(now) && Date.parse(hunt.completedAt!) <= Date.parse(now)));
}
