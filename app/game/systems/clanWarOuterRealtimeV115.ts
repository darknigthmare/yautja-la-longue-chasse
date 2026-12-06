/**
 * Clan war V115 — Outer Ops sorties led in person (2026-12-06, user decision:
 * "a sortie led in person replaces the timed resolution — closes the order once
 * and stops the timer").
 *
 * A dispatched Outer Ops order (`WarOuterMissionV115`, focus recon / intercept /
 * escort) normally resolves at `dueAt` through `settleWarOuterOpsV115`. The
 * player may instead lead it in the real-time hunt engine: the focus picks a
 * clan-war field action kind (`data/clanWarOuterRealtimeV115.json`), and the
 * run's result closes the order through the same report path
 * (`recordWarOperationOutcomeV116`). Recording removes the order from
 * `state.outer`, so the timer can never resolve it afterwards. No save field
 * is added: old archives read unchanged.
 *
 * Refused: unknown order, recalled order (the squad is already turning back),
 * order already due (its delegated report is waiting at Transmissions),
 * incompatible rules, malformed result. Pure and deterministic.
 */
import rawData from "../data/clanWarOuterRealtimeV115.json";
import type { ClanWarFieldActionKindV1 } from "./clanWarFieldActionV1";
import type { ClanWarRealtimeChoiceV1, ClanWarRealtimeResultV1 } from "./clanWarRealtimeChoiceV1";
import {
  recordWarOperationOutcomeV116, type OuterFocusV115, type WarOperationsStateV115, type WarOperationsUpdateV115,
  type WarOuterMissionV115,
} from "./clanWarOperationsV115";
import type { WarRulesV6 } from "./clanWarBibleV6";

interface OuterRealtimeData {
  version: number; sourceId: string; kindByFocus: Record<OuterFocusV115, ClanWarFieldActionKindV1>; defeatWoundedTeams: number;
  text: {
    launch: string; detail: string; summary: Record<ClanWarRealtimeResultV1["outcome"], string>;
    focus: Record<OuterFocusV115, string>; log: { led: string; leftBehind: string };
  };
}
/** Tuning and text of in-person sorties. Treat as read-only. */
export const CLAN_WAR_OUTER_REALTIME_DATA_V115 = rawData as unknown as OuterRealtimeData;
const D = CLAN_WAR_OUTER_REALTIME_DATA_V115;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, String(value)), text);

/** The real-time counterpart of an outer order, or null when it can no longer be led in person at `now`. */
export function clanWarOuterRealtimeChoiceV115(order: WarOuterMissionV115 | null | undefined, now: number): ClanWarRealtimeChoiceV1 | null {
  if (!order || order.recall || !Number.isFinite(now) || now >= order.dueAt) return null;
  const kind = D.kindByFocus[order.focus];
  return kind ? { via: "field", kind } : null;
}

/**
 * Close one outer order with the result of the sortie led in person.
 * victory → the focus effect (intel, escort, pressure) and XP; defeat → one identified
 * fighter of the first team wounded, XP; retreat → nothing gained, nobody hurt.
 */
export function settleWarOuterRealtimeV115(
  state: WarOperationsStateV115, rules: WarRulesV6, orderId: string, result: ClanWarRealtimeResultV1, now: number,
): WarOperationsUpdateV115 {
  const refuse = (message: string): WarOperationsUpdateV115 => ({ state, accepted: false, message });
  if (state.sourceSha !== rules.metadata.sha256) return refuse("Règles incompatibles.");
  if (!Number.isSafeInteger(now) || now < 0) return refuse("Horloge invalide.");
  const order = state.outer.find((item) => item.id === orderId);
  if (!order) return refuse("Aucune sortie en cours sous cet identifiant.");
  if (!clanWarOuterRealtimeChoiceV115(order, now)) return refuse("Cette sortie ne peut plus être menée en personne.");
  const outcome = result?.outcome;
  if (outcome !== "victory" && outcome !== "defeat" && outcome !== "retreat") return refuse("Résultat de terrain invalide.");
  const left = Number.isFinite(result.dishonour) ? Math.max(0, Math.floor(result.dishonour)) : 0;
  const summary = fill(D.text.summary[outcome], { focus: D.text.focus[order.focus] });
  const log = [fill(D.text.log.led, { now, dueAt: order.dueAt }), ...(left > 0 ? [fill(D.text.log.leftBehind, { count: left })] : [])];
  const wounded = outcome === "defeat" ? order.teamIds.slice(0, Math.max(0, D.defeatWoundedTeams)) : [];
  const recorded = recordWarOperationOutcomeV116({ ...state, clock: state.clock + 1 }, order.id, "outer", order.focus,
    order.targetId, order.teamIds, outcome, wounded, rules, summary, log);
  if (recorded.reports.length === state.reports.length && recorded.outer.length === state.outer.length) return refuse("Ce mandat est déjà consigné.");
  return { accepted: true, message: summary, state: { ...recorded, reports: recorded.reports.map((report) => report.id !== order.id ? report
    : { ...report, sourceIds: [...report.sourceIds, D.sourceId] }) } };
}
