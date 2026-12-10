/** The campaign host supplies owner, sortie and monotone sidecar sequence.
 * Canvas supplies the observed physical object; neither may invent the other. */
import type { HunterAppearance, MissionResult, SaveGame } from "./types";
import { activeHuntSnapshotChecksum, isBoundedJsonValue } from "./systems/activeHuntSave";
import { isBiomaskRuntimeConsistentV1 } from "./systems/biomaskLifecycleV1";
import { hunterBiomaskIdentityV2 } from "./systems/biomaskIdentityV2";
import { abandonBiomaskSortieV2, attestBiomaskFlightV2, biomaskCheckpointFromRuntimeV2,
  biomaskReturnFromRuntimeV2, cloneBiomaskFlightV2, initializeBiomaskCampaignV2,
  importLegacyBiomaskReturnV2,
  isBiomaskFlightV2, isBiomaskSortieReportV2, recordBiomaskCheckpointV2, sameBiomaskFlightV2,
  sameBiomaskLeaseV2, settleBiomaskSortieV2, startBiomaskSortieV2,
  type BiomaskCampaignV2, type BiomaskFlightV2, type BiomaskSortieReportV2 } from "./systems/biomaskCampaignV2";

type Campaign = Pick<SaveGame, "createdAt" | "biomaskCampaignV2">;
export interface BiomaskCampaignSettlementV2 {
  ok: boolean; state?: BiomaskCampaignV2; repeated: boolean; message: string;
}
interface ResolvedFlight extends BiomaskCampaignSettlementV2 { flight: BiomaskFlightV2 | null }
export interface LegacyBiomaskContextV2 { runId: string; maskId: string | null; missionId: string }
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const refused = (message: string): ResolvedFlight => ({ ok: false, flight: null, repeated: false, message });

export function prepareCampaignBiomaskV2(save: Campaign, runId: string, missionId: string, appearance: HunterAppearance) {
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!initialized.ok || !initialized.state) return { ...initialized, flight: null };
  return startBiomaskSortieV2(initialized.state, { ownerCreatedAt: save.createdAt, expectedRevision: initialized.state.revision,
    runId, missionId, maskId: hunterBiomaskIdentityV2(appearance) });
}

function resolveFlight(save: Campaign, configuration: unknown, allowSettled = false): ResolvedFlight {
  if (!object(configuration)) return refused("La configuration du biomask est illisible.");
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!initialized.ok || !initialized.state) return refused(initialized.message);
  const state = initialized.state, raw = configuration.biomaskFlightV2;
  if (raw === undefined) return state.activeSortie ? refused("Le contrat du biomask manque pour cette sortie active.")
    : { ok: true, flight: null, repeated: false, message: "Cette ancienne chasse conserve son cycle de biomask jusqu’à son retour." };
  if (save.biomaskCampaignV2 === undefined || !isBoundedJsonValue(raw) || !isBiomaskFlightV2(raw, save.createdAt))
    return refused("Le biomask de cette sortie n’est pas lié à la campagne.");
  const attested = attestBiomaskFlightV2(state, raw);
  if (attested.ok) return { ok: true, state, flight: attested.flight, repeated: false, message: "Biomask de départ vérifié." };
  if (allowSettled && !state.activeSortie && state.lastReturn && sameBiomaskLeaseV2(state.lastReturn.report.lease, raw.lease))
    return { ok: true, state, flight: cloneBiomaskFlightV2(raw), repeated: true, message: "Ce retour est déjà enregistré." };
  return refused(attested.message);
}

export function readCampaignBiomaskFlightV2(save: Campaign, configuration: unknown): ResolvedFlight {
  return resolveFlight(save, configuration);
}

/** Only the checksummed checkpoint of this exact departure can update wear. */
function checkedCheckpoint(snapshot: unknown, missionId: string): Record<string, unknown> | null {
  if (!object(snapshot) || !isBoundedJsonValue(snapshot) || snapshot.version !== 1 ||
      !Number.isSafeInteger(snapshot.nextCheckpointIndex) || Number(snapshot.nextCheckpointIndex) < 0 ||
      Number(snapshot.nextCheckpointIndex) > 1000 || typeof snapshot.checksum !== "string" || !object(snapshot.checkpoint) ||
      activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum) return null;
  const checkpoint = snapshot.checkpoint;
  return object(checkpoint.bossMechanics) && checkpoint.bossMechanics.missionId === missionId ? checkpoint : null;
}
function snapshotRuntime(flight: BiomaskFlightV2, snapshot: unknown): { runtime: unknown } | null {
  const checkpoint = checkedCheckpoint(snapshot, flight.lease.missionId);
  if (!checkpoint ||
      !isBiomaskFlightV2(checkpoint.biomaskFlightV2, flight.lease.ownerCreatedAt, flight.lease.missionId) ||
      !sameBiomaskFlightV2(checkpoint.biomaskFlightV2, flight) || !object(checkpoint.player) ||
      !isBiomaskRuntimeConsistentV1(checkpoint.player.biomaskV1, checkpoint.player.maskOn)) return null;
  return { runtime: checkpoint.player.biomaskV1 };
}

export function recordCampaignBiomaskCheckpointV2(save: Campaign, configuration: unknown,
  snapshot: unknown, sequence: number): BiomaskCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration);
  if (!resolved.ok || !resolved.flight || !resolved.state) return resolved;
  const observed = snapshotRuntime(resolved.flight, snapshot);
  const report = observed && biomaskCheckpointFromRuntimeV2(resolved.flight, observed.runtime, sequence);
  return report ? recordBiomaskCheckpointV2(resolved.state, report)
    : refused("Le relevé du biomask ne correspond pas au checkpoint de cette chasse.");
}

function settleObserved(resolved: ResolvedFlight, raw: unknown, sequence: number,
  outcome: BiomaskSortieReportV2["outcome"]): BiomaskCampaignSettlementV2 {
  if (!resolved.ok) return resolved;
  if (!resolved.flight || !resolved.state) return raw === undefined ? resolved
    : refused("Ce rapport de biomask n’a pas de départ vérifié.");
  if (!isBoundedJsonValue(raw) || !isBiomaskSortieReportV2(raw, resolved.state.ownerCreatedAt) ||
      !sameBiomaskLeaseV2(raw.lease, resolved.flight.lease) || raw.outcome !== outcome)
    return refused("Le rapport du biomask ne correspond pas au retour de cette chasse.");
  const report = biomaskReturnFromRuntimeV2(resolved.flight, raw.runtime, sequence, outcome);
  return report ? settleBiomaskSortieV2(resolved.state, report) : refused("L’état physique du biomask est invalide.");
}

export function settleCampaignBiomaskV2(save: Campaign, configuration: unknown,
  result: Pick<MissionResult, "missionId" | "outcome" | "physicalExtractionV1" | "biomaskCampaignV2" | "biomaskRuntimeV1">,
  sequence: number, legacy?: LegacyBiomaskContextV2): BiomaskCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration, true);
  if (resolved.flight && resolved.flight.lease.missionId !== result.missionId) return refused("Ce biomask provient d’une autre mission.");
  const outcome = result.outcome === "success" || result.outcome === "abandoned" && result.physicalExtractionV1
    ? "extracted" : result.outcome === "failed" ? "failed" : "abandoned";
  if (resolved.ok && !resolved.flight && legacy && legacy.missionId === result.missionId && result.biomaskRuntimeV1 !== undefined) {
    const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
    if (!initialized.ok || !initialized.state) return refused(initialized.message);
    return importLegacyBiomaskReturnV2(initialized.state, { ...legacy, ownerCreatedAt: save.createdAt,
      expectedRevision: initialized.state.revision, runtime: result.biomaskRuntimeV1, sequence, outcome });
  }
  return settleObserved(resolved, result.biomaskCampaignV2, sequence, outcome);
}

/** Called before retiring a sidecar. Unreadable recovery must be explicit;
 * it preserves the last campaign-confirmed condition instead of minting a new mask. */
export function abandonCampaignBiomaskV2(save: Campaign, configuration: unknown, snapshot: unknown,
  sequence: number, terminalReport?: BiomaskSortieReportV2, useLastConfirmed = false,
  legacy?: LegacyBiomaskContextV2): BiomaskCampaignSettlementV2 {
  const resolved = resolveFlight(save, configuration, true);
  if (resolved.ok && !resolved.flight && legacy) {
    const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
    if (!initialized.ok || !initialized.state) return refused(initialized.message);
    const state = initialized.state, closed = state.lastReturn;
    // A successful campaign write can precede a failed sidecar deletion. The
    // older physical snapshot is then only an archive to retire: importing it
    // again could overwrite the terminal outcome or resurrect pre-exit wear.
    // A DIFFERENT authentic legacy run still follows normal import below.
    if (!state.activeSortie && closed?.legacy && closed.report.lease.runId === legacy.runId) {
      if (closed.report.lease.ownerCreatedAt !== save.createdAt || closed.report.lease.missionId !== legacy.missionId ||
          closed.report.runtime && closed.report.runtime.maskId !== legacy.maskId ||
          !Number.isSafeInteger(sequence) || sequence < 0 || sequence > closed.report.sequence ||
          snapshot != null && !checkedCheckpoint(snapshot, legacy.missionId))
        return refused("Cette archive ne correspond pas au retour de biomask déjà enregistré.");
      return { ok: true, state, repeated: true, message: "Le retour de l’ancienne chasse est déjà enregistré ; son archive peut être retirée." };
    }
    if (snapshot != null) {
      const checkpoint = checkedCheckpoint(snapshot, legacy.missionId);
      if (!checkpoint || !object(checkpoint.player)) return refused("Le relevé de l’ancien biomask est illisible.");
      const runtime = checkpoint.player.biomaskV1;
      if (runtime !== undefined) {
        if (!isBiomaskRuntimeConsistentV1(runtime, checkpoint.player.maskOn)) return refused("L’ancien état du biomask est contradictoire.");
        return importLegacyBiomaskReturnV2(state, { ...legacy, ownerCreatedAt: save.createdAt,
          expectedRevision: state.revision, runtime, sequence, outcome: "abandoned" });
      }
    }
  }
  if (!resolved.ok || !resolved.flight || !resolved.state) return resolved;
  if (terminalReport !== undefined) return settleObserved(resolved, terminalReport, sequence, "failed");
  // The host may be retrying only the deletion of an already settled sidecar.
  // Its existing receipt is preserved, including successful or failed outcomes.
  if (resolved.repeated) return resolved;
  const state = resolved.state;
  if (useLastConfirmed) return abandonBiomaskSortieV2(state, { lease: resolved.flight.lease, expectedRevision: state.revision });
  const observed = snapshot == null ? { runtime: state.activeSortie!.latest.runtime } : snapshotRuntime(resolved.flight, snapshot);
  const report = observed && biomaskReturnFromRuntimeV2(resolved.flight, observed.runtime, sequence, "abandoned");
  return report ? settleBiomaskSortieV2(state, report)
    : refused("Le relevé du biomask est illisible. Conserve la reprise ou confirme sa clôture depuis les archives.");
}

export function forfeitCampaignBiomaskV2(save: Campaign, request: {
  runId: string; missionId: string; expectedRevision: number;
}): BiomaskCampaignSettlementV2 {
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  const state = initialized.state;
  const lease = state?.activeSortie?.flight.lease ?? (state?.lastReturn?.forfeited ? state.lastReturn.report.lease : null);
  if (!initialized.ok || !state || !lease || lease.runId !== request.runId || lease.missionId !== request.missionId)
    return refused("La clôture demandée ne correspond pas au biomask de la sortie active.");
  return abandonBiomaskSortieV2(state, { lease, expectedRevision: request.expectedRevision });
}
