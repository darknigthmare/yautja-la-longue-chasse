/**
 * Clan war — real-time choice for the legacy V114 / V115 screens (2026-12-06 request:
 * every mode still played through DOM buttons gets a real-time version beside it,
 * the old version kept; the choice is made at launch and never stored).
 *
 * Pure adapters only. Which real-time mode replaces a mission comes from the same
 * tables the Conquest screen already uses (`clanWarFieldActionKindForModeV1` for the
 * hunt-engine field actions, `conquestOffersCommandV1` for RTS command), and the
 * result is written through each screen's existing ledger:
 *   V114 → a `WarMissionReportV114` for `finishWarMissionV114` (deduplicated receipt);
 *   V115 → `recordWarOperationOutcomeV116`, the report path every V115 mission ends on.
 * Nothing here touches SaveGame, the Conquest archive or Outer Ops.
 */
import { clanWarFieldActionKindForModeV1, type ClanWarFieldActionKindV1 } from "./clanWarFieldActionV1";
import { conquestOffersCommandV1 } from "./clanWarConquestTheatreV1";
import { WAR_MISSION_TEMPLATES_V114, type WarMissionModeV114, type WarMissionReportV114 } from "./clanWarMissionModesV114";
import { recordWarOperationOutcomeV116, type WarOperationsStateV115, type WarOperationsUpdateV115 } from "./clanWarOperationsV115";
import type { WarRulesV6 } from "./clanWarBibleV6";

/** Real-time counterpart of a mission mode. */
export type ClanWarRealtimeChoiceV1 = { via: "field"; kind: ClanWarFieldActionKindV1 } | { via: "command" };
/** What both real-time components report (ClanWarFieldActionV1 / ClanWarCommandV1 `onComplete`). */
export interface ClanWarRealtimeResultV1 { outcome: "victory" | "defeat" | "retreat"; dishonour: number }

/** Source id appended to every report a real-time run produced. */
export const CLAN_WAR_REALTIME_SOURCE_V1 = "CLAN-WAR-REALTIME-V1";
/** Exercise losses of a lost V114 line run, kept equal to the grid version's. */
const V114_LINE_DEFEAT_LOSSES = 2;
const V114_MAX_LOSSES = 8;

/**
 * Real-time counterpart of a conquest-catalogue mode id ("v114-line", "v115-rts"…), or null.
 *
 * @example
 * clanWarRealtimeChoiceForModeV1("v114-rts") // { via: "command" }
 */
export function clanWarRealtimeChoiceForModeV1(modeId: string): ClanWarRealtimeChoiceV1 | null {
  const kind = clanWarFieldActionKindForModeV1(modeId);
  if (kind) return { via: "field", kind };
  return typeof modeId === "string" && conquestOffersCommandV1(modeId) ? { via: "command" } : null;
}

/** Stable positive 31-bit seed for a run id (FNV-1a). */
export function clanWarRealtimeSeedV1(text: string): number {
  let h = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return ((h >>> 0) % 2147483647) || 1;
}

/**
 * V114 report for a real-time run, or null for a mode with no real-time counterpart.
 * victory → success; defeat → failure with the grid version's losses; retreat → failure without loss.
 * Command squads left behind (`dishonour`) count as exercise losses, capped like every V114 report.
 */
export function warMissionReportFromRealtimeV114(
  run: { id: string; mode: WarMissionModeV114; templateId: string; fromId: string; targetId: string },
  planetId: string, result: ClanWarRealtimeResultV1, via: ClanWarRealtimeChoiceV1["via"], at: number,
): WarMissionReportV114 | null {
  if (run.mode === "dispatch" || !WAR_MISSION_TEMPLATES_V114.some(t => t.id === run.templateId && t.mode === run.mode)) return null;
  const success = result.outcome === "victory";
  const left = Number.isFinite(result.dishonour) ? Math.max(0, Math.floor(result.dishonour)) : 0;
  const losses = Math.min(V114_MAX_LOSSES, (result.outcome === "defeat" && run.mode === "line" ? V114_LINE_DEFEAT_LOSSES : result.outcome === "defeat" ? 1 : 0) + left);
  const how = via === "field" ? "mené en personne en temps réel" : "commandé en temps réel";
  return {
    id: run.id, templateId: run.templateId, mode: run.mode, planetId, fromId: run.fromId, targetId: run.targetId,
    success, losses, at: Math.max(0, Math.floor(at)),
    text: success ? `Exercice ${how} : objectif tactique atteint. Aucun territoire n'est attribué sans ordre stratégique.`
      : result.outcome === "defeat" ? `Exercice ${how} : mission perdue. Aucun résultat de conquête ajouté au front.`
        : `Exercice ${how} : repli ordonné. Aucun résultat de conquête ajouté au front.`,
  };
}

/**
 * Close the active V115 playable mission with a real-time result, through the same report path as the grid.
 * Rejects when there is no active assault / stealth / rts mission, or when it is a V116 native hero raid.
 * A decisive result counts the mission's teams as engaged (XP like a grid run); a defeat wounds one
 * identified fighter of the first team; a retreat leaves everyone unhurt.
 */
export function settleWarOperationRealtimeV115(
  state: WarOperationsStateV115, rules: WarRulesV6, result: ClanWarRealtimeResultV1, via: ClanWarRealtimeChoiceV1["via"],
): WarOperationsUpdateV115 {
  const mission = state.active;
  if (!mission || mission.hero || !["assault", "stealth", "rts"].includes(mission.mode)) {
    return { state, accepted: false, message: "Aucune mission jouable à conclure en temps réel." };
  }
  const outcome = result.outcome === "victory" || result.outcome === "defeat" ? result.outcome : "retreat";
  const decisive = outcome !== "retreat";
  const prepared: WarOperationsStateV115 = decisive ? { ...state, active: { ...mission, tick: Math.max(1, mission.tick),
    ...(mission.assault ? { assault: { ...mission.assault, launched: [...new Set([...mission.assault.launched, ...mission.teamIds])] } } : {}) } } : state;
  const how = via === "field" ? "mené en personne" : "commandé en temps réel";
  const summary = outcome === "victory" ? `Mandat ${how} : objectif atteint, aucun territoire annexé.`
    : outcome === "defeat" ? `Mandat ${how} : défaite, un blessé est conservé dans l'exercice.` : `Mandat ${how} : repli ordonné, aucun territoire annexé.`;
  const recorded = recordWarOperationOutcomeV116(prepared, mission.id, mission.mode, null, mission.targetId, mission.teamIds,
    outcome, outcome === "defeat" ? mission.teamIds.slice(0, 1) : [], rules, summary,
    [`REALTIME:${via}`, ...(result.dishonour > 0 ? [`LEFT-BEHIND:${Math.floor(result.dishonour)}`] : [])]);
  if (recorded === prepared) return { state, accepted: false, message: "Ce mandat est déjà consigné." };
  return { accepted: true, message: summary, state: { ...recorded, reports: recorded.reports.map(report => report.id !== mission.id ? report
    : { ...report, sourceIds: [...report.sourceIds, CLAN_WAR_REALTIME_SOURCE_V1] }) } };
}
