/** Campaign boundary for the aviary and drone bay. The caller persists the
 * returned register in the same transaction as departure/arrival/mission data.
 * Reading an old hunt never creates a register or changes its V1 contract. */
import type { MissionResult, SaveGame } from "./types";
import { selectedProducedArsenal } from "./producedArsenal";
import { activeHuntSnapshotChecksum, isBoundedJsonValue } from "./systems/activeHuntSave";
import { cloneHuntScoutV1, isHuntScoutKindV1, type HuntScoutKindV1, type HuntScoutStateV1 } from "./systems/huntScoutV1";
import {
  cloneHuntSupportFlightConfigurationV2, huntSupportRefusalTextV2,
  initializeHuntSupportFacilitiesV2, isHuntSupportFlightConfigurationV2,
  isHuntSupportSortieLeaseV2, isHuntSupportSortieReportV2,
  restoreHuntSupportFacilitiesV2, sameHuntSupportSortieLeaseV2,
  settleHuntSupportSortieV2, startHuntSupportSortieV2,
  type HuntSupportFacilitiesV2, type HuntSupportFlightConfigurationV2,
  type HuntSupportRefusalV2, type HuntSupportSortieReportV2,
} from "./systems/huntSupportFacilitiesV2";

export type HuntSupportCampaignSaveV2 = Pick<SaveGame,
  "createdAt" | "inventory" | "loadout" | "appearance" | "supportFacilitiesV2">;
export interface HuntSupportCampaignStateResultV2 {
  ok: boolean; state: HuntSupportFacilitiesV2 | null; migrated: boolean;
  reason: HuntSupportRefusalV2 | null; message: string;
}
export interface HuntSupportCampaignDepartureV2 extends HuntSupportCampaignStateResultV2 {
  flight: HuntSupportFlightConfigurationV2 | null;
}
export interface HuntSupportCampaignFlightReadV2 {
  ok: boolean; flight: HuntSupportFlightConfigurationV2 | null; message: string;
}
export interface HuntSupportCampaignSettlementV2 {
  ok: boolean; state?: HuntSupportFacilitiesV2; repeated: boolean; message: string;
}

const KINDS: readonly HuntScoutKindV1[] = ["falconer-drone", "witch-scout-drone-phg", "clan-wing-scout-original"];
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const selectedKind = (save: HuntSupportCampaignSaveV2): HuntScoutKindV1 | null => {
  const selected = selectedProducedArsenal(save.appearance, "recon-drone")?.id;
  return isHuntScoutKindV1(selected) ? selected : null;
};

export function unlockedHuntSupportKindsV2(save: HuntSupportCampaignSaveV2): HuntScoutKindV1[] {
  return save.inventory.unlockedWeaponIds.includes("recon-drone") ? [...KINDS] : [];
}

/** This is a draft until the caller commits it. A present invalid/future
 * register is rejected, never interpreted as an old save needing free stock. */
export function campaignHuntSupportStateV2(save: HuntSupportCampaignSaveV2): HuntSupportCampaignStateResultV2 {
  const result = initializeHuntSupportFacilitiesV2(save.supportFacilitiesV2, {
    ownerCreatedAt: save.createdAt, unlockedKinds: unlockedHuntSupportKindsV2(save),
    preferredKind: selectedKind(save),
  });
  return { ...result, message: result.reason ? huntSupportRefusalTextV2(result.reason)
    : result.migrated ? "Le registre des soutiens est prêt à être enregistré." : "Registre des soutiens chargé." };
}

export function prepareCampaignHuntSupportV2(save: HuntSupportCampaignSaveV2, runId: string,
  missionId: string): HuntSupportCampaignDepartureV2 {
  const initialized = campaignHuntSupportStateV2(save);
  if (!initialized.ok || !initialized.state) return { ...initialized, flight: null };
  const selected = selectedKind(save);
  const kind = save.loadout.weaponIds.includes("recon-drone") && selected &&
    unlockedHuntSupportKindsV2(save).includes(selected) ? selected : null;
  const started = startHuntSupportSortieV2(initialized.state, {
    ownerCreatedAt: save.createdAt, runId, missionId, expectedRevision: initialized.state.revision,
    kind, anchor: { x: 0, y: 0, facing: 1 },
  });
  return { ...initialized, ok: started.ok, state: started.state, reason: started.reason,
    message: started.message, flight: started.ok && started.lease
      ? cloneHuntSupportFlightConfigurationV2({ version: 2, lease: started.lease, scoutsV1: started.scoutsV1 }) : null };
}

// JSON object property order is not part of a save contract. Every value and
// key must still match, including the seed's coordinates, timers and reserves.
function equalJson(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) return Array.isArray(left) && Array.isArray(right) &&
    left.length === right.length && left.every((value, index) => equalJson(value, right[index]));
  if (!record(left) || !record(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && equalJson(left[key], right[key]));
}

type ResolvedFlightV2 = {
  ok: boolean; state?: HuntSupportFacilitiesV2; flight: HuntSupportFlightConfigurationV2 | null;
  repeated: boolean; message: string;
};
const refusedFlight = (message: string): ResolvedFlightV2 => ({ ok: false, flight: null, repeated: false, message });
function resolveFlight(save: HuntSupportCampaignSaveV2, configuration: unknown, allowSettled: boolean): ResolvedFlightV2 {
  if (!record(configuration)) return refusedFlight("La configuration de cette chasse est illisible.");
  const state = save.supportFacilitiesV2 === undefined ? undefined
    : restoreHuntSupportFacilitiesV2(save.supportFacilitiesV2, save.createdAt) ?? undefined;
  if (save.supportFacilitiesV2 !== undefined && !state) return refusedFlight("Le registre des soutiens est invalide ou appartient à une autre campagne.");
  const raw = configuration.supportSortieV2;
  if (raw === undefined) {
    return state?.activeSortie ? refusedFlight("Le contrat des soutiens manque pour cette sortie active.")
      : { ok: true, flight: null, repeated: false, message: "Cette ancienne chasse conserve son fonctionnement antérieur." };
  }
  if (!isBoundedJsonValue(raw) || !isHuntSupportFlightConfigurationV2(raw, save.createdAt)) {
    return refusedFlight("Le contrat des soutiens est invalide ou appartient à une autre campagne.");
  }
  if (!state) return refusedFlight("Le registre propriétaire de cette sortie est absent.");
  const flight = cloneHuntSupportFlightConfigurationV2(raw);
  if (state.activeSortie) {
    if (!sameHuntSupportSortieLeaseV2(state.activeSortie.lease, flight.lease)) {
      return refusedFlight("Le contrat des soutiens ne correspond pas à la sortie active.");
    }
    const seed = flight.lease.kind ? flight.scoutsV1[flight.lease.kind] : null;
    if (!equalJson(seed, state.activeSortie.initial)) return refusedFlight("Les réserves de départ des soutiens ne correspondent pas au registre.");
    return { ok: true, state, flight, repeated: false, message: "Contrat des soutiens vérifié." };
  }
  // A terminal callback can be repeated after the hardcore invalidation has
  // already settled the same lease. This exception never allows hunt resumption.
  if (allowSettled && state.lastReturn && sameHuntSupportSortieLeaseV2(state.lastReturn.lease, flight.lease)) {
    return { ok: true, state, flight, repeated: true, message: "Ce retour est déjà enregistré." };
  }
  return refusedFlight("Cette sortie de soutien n’est plus active.");
}

export function readCampaignHuntSupportFlightV2(save: HuntSupportCampaignSaveV2,
  configuration: unknown): HuntSupportCampaignFlightReadV2 {
  const result = resolveFlight(save, configuration, false);
  return { ok: result.ok, flight: result.flight, message: result.message };
}

const refusedSettlement = (message: string): HuntSupportCampaignSettlementV2 => ({ ok: false, repeated: false, message });
function settleResolved(resolved: ResolvedFlightV2, rawReport: unknown,
  expectedOutcome: HuntSupportSortieReportV2["outcome"]): HuntSupportCampaignSettlementV2 {
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (!resolved.flight || !resolved.state) return rawReport === undefined
    ? { ok: true, repeated: false, message: resolved.message }
    : refusedSettlement("Ce rapport de soutien n’a pas de contrat de départ.");
  const { state, flight } = resolved;
  if (!isBoundedJsonValue(rawReport) || !isHuntSupportSortieReportV2(rawReport, state.ownerCreatedAt) ||
      rawReport.outcome !== expectedOutcome || !sameHuntSupportSortieLeaseV2(rawReport.lease, flight.lease)) {
    return refusedSettlement("Le rapport des soutiens ne correspond pas au résultat de cette sortie.");
  }
  if (resolved.repeated && state.lastReturn?.outcome !== expectedOutcome) {
    return refusedSettlement("Cette sortie a déjà été close avec un autre résultat.");
  }
  const settled = settleHuntSupportSortieV2(state, rawReport);
  return settled.ok ? { ok: true, state: settled.state, repeated: settled.repeated, message: settled.message }
    : refusedSettlement(settled.message);
}

export function settleCampaignHuntSupportV2(save: HuntSupportCampaignSaveV2, configuration: unknown,
  result: Pick<MissionResult, "missionId" | "outcome" | "supportSortieV2">): HuntSupportCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration, true);
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (resolved.flight && resolved.flight.lease.missionId !== result.missionId) return refusedSettlement("Le rapport vise une autre mission.");
  const expected = result.outcome === "success" ? "extracted" : result.outcome === "failed" ? "failed"
    : result.outcome === "abandoned" ? "abandoned" : null;
  return expected ? settleResolved(resolved, result.supportSortieV2, expected)
    : refusedSettlement("Le résultat de mission est invalide.");
}

type SnapshotReadV2 = { ok: boolean; scout: HuntScoutStateV1 | null; message: string };
function readSnapshot(flight: HuntSupportFlightConfigurationV2, snapshot: unknown): SnapshotReadV2 {
  const bad = (): SnapshotReadV2 => ({ ok: false, scout: null, message: "Le relevé de terrain est invalide ; le registre des soutiens reste conservé." });
  if (!record(snapshot) || !isBoundedJsonValue(snapshot) || snapshot.version !== 1 ||
      typeof snapshot.nextCheckpointIndex !== "number" || !Number.isSafeInteger(snapshot.nextCheckpointIndex) ||
      snapshot.nextCheckpointIndex < 0 || snapshot.nextCheckpointIndex > 1_000 ||
      typeof snapshot.checksum !== "string" || !record(snapshot.checkpoint) ||
      activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum) return bad();
  const checkpoint = snapshot.checkpoint;
  if (!record(checkpoint.bossMechanics) || checkpoint.bossMechanics.missionId !== flight.lease.missionId ||
      !record(checkpoint.player) || !record(checkpoint.player.weaponMechanics)) return bad();
  if (checkpoint.supportLeaseV2 !== undefined && (!isHuntSupportSortieLeaseV2(checkpoint.supportLeaseV2, flight.lease.ownerCreatedAt) ||
      !sameHuntSupportSortieLeaseV2(checkpoint.supportLeaseV2, flight.lease))) return bad();
  const sample = { version: 2, lease: flight.lease, scoutsV1: checkpoint.player.weaponMechanics.scoutsV1 };
  if (!isHuntSupportFlightConfigurationV2(sample, flight.lease.ownerCreatedAt, flight.lease.missionId)) return bad();
  const scout = sample.lease.kind ? sample.scoutsV1[sample.lease.kind] : null;
  return { ok: true, scout: scout ? cloneHuntScoutV1(scout) : null, message: "Relevé de terrain vérifié." };
}

/** Without a durable checkpoint there is no evidence that a reusable scout
 * returned, nor that disposable units remain. Mark the uncertainty as a loss;
 * never invent a recovery, death, healing, battery charge or spare unit. */
function unverifiedLoss(state: HuntSupportFacilitiesV2): HuntScoutStateV1 | null {
  const latest = state.activeSortie?.latest;
  if (!latest) return null;
  const scout = cloneHuntScoutV1(latest);
  scout.phase = scout.kind === "witch-scout-drone-phg" ? "spent" : scout.health === 0 ? "damaged" : "landed";
  scout.velocityX = 0; scout.velocityY = 0; scout.cloaked = false; scout.phaseSeconds = 0;
  scout.route = []; scout.patrolCenter = null; scout.goal = { x: scout.x, y: scout.y };
  if (scout.kind === "witch-scout-drone-phg") {
    scout.deploymentSerial += scout.charges;
    scout.charges = 0; scout.health = 0; scout.resource = 0;
  }
  return scout;
}

export function abandonCampaignHuntSupportV2(save: HuntSupportCampaignSaveV2, configuration: unknown,
  snapshot: unknown, report?: HuntSupportSortieReportV2): HuntSupportCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration, true);
  if (!resolved.ok) return refusedSettlement(resolved.message);
  // Hardcore supplies the live terminal state, which can be newer than the last
  // saved checkpoint. Only that native terminal path may close as "failed".
  if (report !== undefined) return settleResolved(resolved, report, "failed");
  if (!resolved.flight || !resolved.state) return { ok: true, repeated: false, message: resolved.message };
  if (resolved.repeated) return resolved.state.lastReturn?.outcome === "abandoned"
    ? { ok: true, state: resolved.state, repeated: true, message: resolved.message }
    : refusedSettlement("Cette sortie a déjà été close avec un autre résultat.");
  const absent = snapshot === undefined || snapshot === null;
  const sample = absent ? { ok: true, scout: unverifiedLoss(resolved.state), message: "" }
    : readSnapshot(resolved.flight, snapshot);
  if (!sample.ok) return refusedSettlement(sample.message);
  const settled = settleResolved(resolved, { lease: resolved.flight.lease, outcome: "abandoned", scout: sample.scout }, "abandoned");
  return settled.ok && absent && resolved.flight.lease.kind
    ? { ...settled, message: `${settled.message} Aucun relevé de terrain ne confirme les réserves restantes ; elles sont déclarées perdues.` }
    : settled;
}

/** An explicit player decision may retire an unreadable hunt. The verified
 * campaign lease and its initial reserves are authoritative; no value from the
 * rejected checkpoint can heal, return or refund a support. Normal settlement
 * keeps rejecting malformed snapshots. The UI captures the revision shown in
 * the choice so an old confirmation cannot retire a different sortie. */
export function renounceUnreadableHuntSupportV2(save: HuntSupportCampaignSaveV2, configuration: unknown,
  expectedRevision: number): HuntSupportCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration, true);
  if (!resolved.ok) return refusedSettlement(resolved.message);
  if (!resolved.flight || !resolved.state) return refusedSettlement("Aucun contrat de soutien vérifié ne permet cette clôture.");
  if (resolved.repeated) return resolved.state.lastReturn?.outcome === "abandoned"
    ? { ok: true, state: resolved.state, repeated: true, message: "Ce renoncement est déjà enregistré." }
    : refusedSettlement("Cette sortie a déjà été close avec un autre résultat.");
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || resolved.state.revision !== expectedRevision) {
    return refusedSettlement("Le registre a changé ; vérifie la reprise actuelle avant de confirmer son abandon.");
  }
  const settled = settleResolved(resolved, { lease: resolved.flight.lease, outcome: "abandoned",
    scout: unverifiedLoss(resolved.state) }, "abandoned");
  return settled.ok ? { ...settled, message: `${settled.message} La reprise illisible a été abandonnée sans restitution de ressources non vérifiées.` }
    : settled;
}
