/** Campaign boundary for the Wolf case. The caller commits the returned
 * ledger together with departure/return and any change to clan marks. */
import type { MissionResult, SaveGame } from "./types";
import { createArsenalRuntimeFromSave, effectiveGearStats } from "./systems/arsenal";
import { activeHuntSnapshotChecksum, isBoundedJsonValue } from "./systems/activeHuntSave";
import { FIELD_SUPPLY_IDS_V3, cloneFieldSupplyFlightV3, fieldSupplyReportFromArsenalV3,
  forfeitFieldSupplySortieV3, initializeFieldSupplyV3, isFieldSupplyFlightV3, isFieldSupplyIdV3,
  isFieldSupplyReportV3, restoreFieldSupplyV3, sameFieldSupplyFlightV3, sameFieldSupplyLeaseV3,
  settleFieldSupplySortieV3, startFieldSupplySortieV3,
  type FieldSupplyAccessV3, type FieldSupplyFlightV3, type FieldSupplyReportV3,
  type FieldSupplyV3, type FieldSupplyRefusalV3 } from "./systems/fieldSupplyV3";

export type FieldSupplyCampaignSaveV3 = Pick<SaveGame,
  "createdAt" | "inventory" | "loadout" | "settings" | "fieldSupplyV3">;
export interface FieldSupplyCampaignStateV3 {
  ok: boolean; state: FieldSupplyV3 | null; migrated: boolean;
  reason: FieldSupplyRefusalV3 | null; message: string;
}
export interface FieldSupplyCampaignDepartureV3 extends FieldSupplyCampaignStateV3 {
  flight: FieldSupplyFlightV3 | null;
}
export interface FieldSupplyCampaignFlightReadV3 {
  ok: boolean; flight: FieldSupplyFlightV3 | null; message: string;
}
export interface FieldSupplyCampaignSettlementV3 {
  ok: boolean; state?: FieldSupplyV3; repeated: boolean; message: string;
}
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export function campaignFieldSupplyAccessV3(save: FieldSupplyCampaignSaveV3): FieldSupplyAccessV3 {
  const capacity = (gearId: (typeof FIELD_SUPPLY_IDS_V3)[number]) =>
    effectiveGearStats(gearId, save.inventory.gearUpgrades[gearId], save.settings.difficultyId).maxCharges;
  return { ownerCreatedAt: save.createdAt,
    unlockedGearIds: save.inventory.unlockedGearIds.filter(isFieldSupplyIdV3),
    capacities: { "wolf-trace-syringe": capacity("wolf-trace-syringe"), "wolf-cleaner": capacity("wolf-cleaner") } };
}

/** Do not call this to retrofit a suspended V1 hunt. Its configuration remains
 * legacy until it closes; normalizing/reading a campaign never migrates stock. */
export function campaignFieldSupplyStateV3(save: FieldSupplyCampaignSaveV3): FieldSupplyCampaignStateV3 {
  return initializeFieldSupplyV3(save.fieldSupplyV3, campaignFieldSupplyAccessV3(save));
}

export function prepareCampaignFieldSupplyV3(save: FieldSupplyCampaignSaveV3, runId: string,
  missionId: string): FieldSupplyCampaignDepartureV3 {
  const initialized = campaignFieldSupplyStateV3(save);
  if (!initialized.ok || !initialized.state) return { ...initialized, flight: null };
  // Resolve the exact native slot pair, including its existing lock/fallback
  // rules, rather than inventing a second equipment resolver.
  const arsenal = createArsenalRuntimeFromSave(save as SaveGame);
  const slots = arsenal.slots.filter(slot => isFieldSupplyIdV3(slot.gearId)).map(slot => ({
    slotIndex: slot.slotIndex, gearId: slot.gearId as (typeof FIELD_SUPPLY_IDS_V3)[number], maxCharges: slot.maxCharges,
  }));
  const started = startFieldSupplySortieV3(initialized.state, { ownerCreatedAt: save.createdAt, runId, missionId,
    expectedRevision: initialized.state.revision, slots });
  return { ...initialized, ...started };
}

interface ResolvedFlightV3 extends FieldSupplyCampaignFlightReadV3 {
  state?: FieldSupplyV3; repeated: boolean;
}
const refused = (message: string): ResolvedFlightV3 => ({ ok: false, flight: null, repeated: false, message });
function resolveFlight(save: FieldSupplyCampaignSaveV3, configuration: unknown, allowSettled: boolean): ResolvedFlightV3 {
  if (!object(configuration)) return refused("La configuration de cette chasse est illisible.");
  const state = save.fieldSupplyV3 === undefined ? undefined : restoreFieldSupplyV3(save.fieldSupplyV3, save.createdAt) ?? undefined;
  if (save.fieldSupplyV3 !== undefined && !state) return refused("Le registre des consommables est invalide ou appartient à une autre campagne.");
  const raw = configuration.fieldSupplyFlightV3;
  if (raw === undefined) return state?.activeSortie ? refused("Le contrat des consommables manque pour cette sortie active.")
    : { ok: true, flight: null, repeated: false, message: "Cette ancienne chasse conserve ses consommables V1 jusqu’à sa clôture." };
  if (!isBoundedJsonValue(raw) || !isFieldSupplyFlightV3(raw, save.createdAt)) return refused("Le contrat des consommables est invalide.");
  if (!state) return refused("Le registre propriétaire des consommables est absent.");
  const flight = cloneFieldSupplyFlightV3(raw);
  if (state.activeSortie) return sameFieldSupplyFlightV3(state.activeSortie, flight)
    ? { ok: true, state, flight, repeated: false, message: "Dotation de départ vérifiée." }
    : refused("La dotation ne correspond pas à la sortie active.");
  if (allowSettled && state.lastReturn && !state.lastReturn.forfeited && sameFieldSupplyLeaseV3(state.lastReturn.report.lease, flight.lease)) {
    return { ok: true, state, flight, repeated: true, message: "Ce retour est déjà enregistré." };
  }
  return refused("Cette sortie de consommables n’est plus active.");
}

export function readCampaignFieldSupplyFlightV3(save: FieldSupplyCampaignSaveV3,
  configuration: unknown): FieldSupplyCampaignFlightReadV3 {
  const result = resolveFlight(save, configuration, false);
  return { ok: result.ok, flight: result.flight, message: result.message };
}

const refusedSettlement = (message: string): FieldSupplyCampaignSettlementV3 => ({ ok: false, repeated: false, message });
function settleResolved(resolved: ResolvedFlightV3, report: unknown,
  expectedOutcome: FieldSupplyReportV3["outcome"]): FieldSupplyCampaignSettlementV3 {
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (!resolved.flight || !resolved.state) return report === undefined
    ? { ok: true, repeated: false, message: resolved.message }
    : refusedSettlement("Ce rapport de consommables n’a pas de contrat de départ.");
  if (!isBoundedJsonValue(report) || !isFieldSupplyReportV3(report, resolved.state.ownerCreatedAt) ||
    !sameFieldSupplyLeaseV3(report.lease, resolved.flight.lease) || report.outcome !== expectedOutcome) {
    return refusedSettlement("Le rapport des consommables ne correspond pas au résultat de cette sortie.");
  }
  const result = settleFieldSupplySortieV3(resolved.state, report);
  return result.ok ? { ok: true, state: result.state, repeated: result.repeated, message: result.message }
    : refusedSettlement(result.message);
}

export function settleCampaignFieldSupplyV3(save: FieldSupplyCampaignSaveV3, configuration: unknown,
  result: Pick<MissionResult, "missionId" | "outcome" | "fieldSupplyV3">): FieldSupplyCampaignSettlementV3 {
  const resolved = resolveFlight(save, configuration, true);
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (resolved.flight && resolved.flight.lease.missionId !== result.missionId) return refusedSettlement("Le rapport vise une autre mission.");
  const outcome = result.outcome === "success" ? "extracted" : result.outcome === "failed" ? "failed" : result.outcome === "abandoned" ? "abandoned" : null;
  return outcome ? settleResolved(resolved, result.fieldSupplyV3, outcome) : refusedSettlement("Le résultat de mission est invalide.");
}

function snapshotReport(flight: FieldSupplyFlightV3, snapshot: unknown): FieldSupplyReportV3 | null {
  if (!object(snapshot) || !isBoundedJsonValue(snapshot) || snapshot.version !== 1 ||
    !Number.isSafeInteger(snapshot.nextCheckpointIndex) || Number(snapshot.nextCheckpointIndex) < 0 || Number(snapshot.nextCheckpointIndex) > 1000 ||
    typeof snapshot.checksum !== "string" || !object(snapshot.checkpoint) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum) return null;
  const checkpoint = snapshot.checkpoint;
  if (!object(checkpoint.bossMechanics) || checkpoint.bossMechanics.missionId !== flight.lease.missionId ||
    !isFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3, flight.lease.ownerCreatedAt, flight.lease.missionId) ||
    !sameFieldSupplyFlightV3(checkpoint.fieldSupplyFlightV3, flight)) return null;
  return fieldSupplyReportFromArsenalV3(flight, checkpoint.arsenal, "abandoned");
}

/** An old V1 hunt is read without creating a ledger. A V3 departure without a
 * durable checkpoint has no evidence of unused doses: retain only depot stock. */
export function abandonCampaignFieldSupplyV3(save: FieldSupplyCampaignSaveV3, configuration: unknown,
  snapshot: unknown, terminalReport?: FieldSupplyReportV3): FieldSupplyCampaignSettlementV3 {
  const resolved = resolveFlight(save, configuration, true);
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (terminalReport !== undefined) return settleResolved(resolved, terminalReport, "failed");
  if (!resolved.flight || !resolved.state) return { ok: true, repeated: false, message: resolved.message };
  if (resolved.repeated) return resolved.state.lastReturn?.report.outcome === "abandoned"
    ? { ok: true, state: resolved.state, repeated: true, message: resolved.message }
    : refusedSettlement("Cette sortie a déjà été close avec un autre résultat.");
  const absent = snapshot === undefined || snapshot === null;
  const report: FieldSupplyReportV3 | null = absent
    ? { ...cloneFieldSupplyFlightV3(resolved.flight), outcome: "abandoned", slots: resolved.flight.slots.map(slot => ({ ...slot, charges: 0 })) }
    : snapshotReport(resolved.flight, snapshot);
  if (!report) return refusedSettlement("Le relevé des consommables est illisible ; aucune dose n’est restituée sans renonciation explicite.");
  const result = settleResolved(resolved, report, "abandoned");
  return result.ok && absent ? { ...result, message: "Sortie close sans relevé de terrain : aucune dose emportée n’est restituée. Le dépôt est conservé." } : result;
}

/** Explicit recovery action after a corrupt configuration/checkpoint. It uses
 * the current campaign lease and revision, never the malformed sidecar. */
export function forfeitCampaignFieldSupplyV3(save: FieldSupplyCampaignSaveV3, request: {
  runId: string; missionId: string; expectedRevision: number;
}): FieldSupplyCampaignSettlementV3 {
  const state = restoreFieldSupplyV3(save.fieldSupplyV3, save.createdAt);
  if (!state || !state.activeSortie || state.activeSortie.lease.runId !== request.runId || state.activeSortie.lease.missionId !== request.missionId) {
    return refusedSettlement("Cette renonciation ne correspond pas au contrat actif de la campagne.");
  }
  const result = forfeitFieldSupplySortieV3(state, { lease: state.activeSortie.lease, expectedRevision: request.expectedRevision });
  return result.ok ? { ok: true, state: result.state, repeated: result.repeated, message: result.message } : refusedSettlement(result.message);
}
