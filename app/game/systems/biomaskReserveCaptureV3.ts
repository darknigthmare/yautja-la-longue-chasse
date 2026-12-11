/** The capture expedition owns a real campaign hunter. Its biomask departure,
 * live checkpoint and terminal receipt share the expedition's durable write. */
import type { HunterAppearance, MissionId, SaveGame } from '../types';
import { isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { hunterBiomaskIdentityV2 } from './biomaskIdentityV2';
import { normalizeBiomaskLifecycleV1, isBiomaskRuntimeConsistentV1, type BiomaskLifecycleV1 } from './biomaskLifecycleV1';
import { biomaskCheckpointFromRuntimeV2, cloneBiomaskFlightV2, importLegacyBiomaskReturnV2,
  initializeBiomaskCampaignV2, isBiomaskFlightV2, isBiomaskSortieReportV2, sameBiomaskFlightV2,
  sameBiomaskLeaseV2, type BiomaskCampaignV2, type BiomaskFlightV2, type BiomaskSortieReportV2 } from './biomaskCampaignV2';
import { prepareCampaignBiomaskV2, recordCampaignBiomaskCheckpointV2, settleCampaignBiomaskV2 } from '../biomaskCampaignBridgeV2';
import { emptyCustomizationV146, outfitForModeV146 } from './hunterCustomizationV146';
import type { ReserveCaptureExpeditionSessionV2 } from './reserveCaptureExpeditionV2';
import { reserveCaptureBiomaskSequenceV4 } from './biomaskReserveReconciliationV4';

export interface ReserveCaptureBiomaskV3 {
  version: 3;
  appearance: HunterAppearance;
  /** null identifies a terminal import from an old flightless expedition. */
  flight: BiomaskFlightV2 | null;
  terminal: BiomaskSortieReportV2 | null;
}
type Capture = Pick<ReserveCaptureExpeditionSessionV2, 'ownerCreatedAt' | 'config' | 'status' | 'snapshot' | 'revision' | 'biomaskV3' | 'biomaskReconciliationV4'>;
type Mutation = { ok: false; message: string } | { ok: true; message: string; state?: BiomaskCampaignV2; contract?: ReserveCaptureBiomaskV3 };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const refuse = (message: string): Mutation => ({ ok: false, message });

/** SaveGame's wardrobe has already passed normalizeCustomizationV146. Do not
 * normalize a corrupt contract into a different, apparently healthy piece. */
export function reserveCaptureBiomaskAppearanceV3(save: Pick<SaveGame, 'appearance' | 'customizationV146'>): HunterAppearance {
  return structuredClone((outfitForModeV146(save.customizationV146 ?? emptyCustomizationV146(), 'campaign')?.appearance
    ?? save.appearance) as HunterAppearance);
}
function appearanceValid(raw: unknown): raw is HunterAppearance {
  return object(raw) && isBoundedJsonValue(raw) &&
    ['presetId', 'skinId', 'dreadStyleId', 'dreadTintId', 'armorStyleId', 'armorTintId', 'trophyAdornmentId'].every(key =>
      typeof raw[key] === 'string' && (raw[key] as string).length > 0) &&
    ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].includes(String(raw.bodyMorphId)) &&
    (raw.biomaskId === null || typeof raw.biomaskId === 'string' && raw.biomaskId.length > 0);
}
export function normalizeReserveCaptureBiomaskV3(raw: unknown, owner: string, runId: string,
  missionId: string, status: Capture['status'], snapshot: JsonObject | null): ReserveCaptureBiomaskV3 | null {
  if (!object(raw) || !isBoundedJsonValue(raw) || raw.version !== 3 ||
      Object.keys(raw).sort().join('|') !== 'appearance|flight|terminal|version' || !appearanceValid(raw.appearance)) return null;
  const maskId = hunterBiomaskIdentityV2(raw.appearance);
  if (raw.flight !== null && (!isBiomaskFlightV2(raw.flight, owner, missionId) || raw.flight.lease.runId !== runId || raw.flight.maskId !== maskId)) return null;
  let terminal: BiomaskSortieReportV2 | null = null;
  if (raw.terminal !== null) {
    if (!isBiomaskSortieReportV2(raw.terminal, owner)) return null;
    terminal = raw.terminal;
  }
  if (status === 'active' ? raw.flight === null || terminal !== null :
    terminal === null || terminal.lease.runId !== runId || terminal.lease.missionId !== missionId ||
      raw.flight !== null && (!sameBiomaskLeaseV2(raw.flight.lease, terminal.lease) ||
        !biomaskCheckpointFromRuntimeV2(raw.flight, terminal.runtime, terminal.sequence))) return null;
  if (terminal?.runtime && terminal.runtime.maskId !== maskId) return null;
  const point = snapshot?.checkpoint;
  if (point && object(point) && raw.flight !== null) {
    if (!isBiomaskFlightV2(point.biomaskFlightV2, owner, missionId) || !sameBiomaskFlightV2(point.biomaskFlightV2, raw.flight) ||
        !object(point.player) || !isBiomaskRuntimeConsistentV1(point.player.biomaskV1, point.player.maskOn) ||
        !biomaskCheckpointFromRuntimeV2(raw.flight, point.player.biomaskV1, 0)) return null;
  }
  return { version: 3, appearance: structuredClone(raw.appearance),
    flight: raw.flight === null ? null : cloneBiomaskFlightV2(raw.flight),
    terminal: terminal === null ? null : structuredClone(terminal) };
}
export function prepareReserveCaptureBiomaskV3(save: SaveGame, runId: string, missionId: string): Mutation {
  const appearance = reserveCaptureBiomaskAppearanceV3(save);
  if (!appearanceValid(appearance)) return refuse('La tenue de départ du biomask est illisible.');
  const result = prepareCampaignBiomaskV2(save, runId, missionId, appearance);
  return result.ok && result.flight && result.state
    ? { ok: true, message: result.message, state: result.state, contract: { version: 3, appearance, flight: result.flight, terminal: null } }
    : refuse(result.message);
}
export function checkpointReserveCaptureBiomaskV3(save: SaveGame, session: Capture, snapshot: JsonObject): Mutation {
  if (!session.biomaskV3) return { ok: true, message: 'Reprise historique conservée.' };
  const result = recordCampaignBiomaskCheckpointV2(save, { biomaskFlightV2: session.biomaskV3.flight }, snapshot, reserveCaptureBiomaskSequenceV4(session));
  return result.ok ? { ok: true, message: result.message, state: result.state } : refuse(result.message);
}
export function finishReserveCaptureBiomaskV3(save: SaveGame, session: Capture, missionId: string,
  outcome: 'captured' | 'failed' | 'abandoned', physicallyExtracted: boolean,
  report: BiomaskSortieReportV2 | undefined, runtime: BiomaskLifecycleV1 | null | undefined): Mutation {
  const sequence = reserveCaptureBiomaskSequenceV4(session);
  if (session.biomaskV3?.flight) {
    const result = settleCampaignBiomaskV2(save, { biomaskFlightV2: session.biomaskV3.flight }, {
      missionId: missionId as MissionId,
      outcome: outcome === 'captured' ? 'success' : outcome, physicalExtractionV1: physicallyExtracted,
      biomaskCampaignV2: report, biomaskRuntimeV1: runtime,
    }, sequence);
    return result.ok && result.state?.lastReturn ? { ok: true, message: result.message, state: result.state,
      contract: { ...session.biomaskV3, terminal: structuredClone(result.state.lastReturn.report) } } : refuse(result.message);
  }
  if (report !== undefined) return refuse('Un ancien départ ne peut recevoir le contrat d’une autre sortie.');
  // Old checkpoints may already contain real wear. Preserve that observation
  // when an old host does not yet supply a terminal biomask sidecar.
  const point = session.snapshot?.checkpoint;
  const saved = object(point) && object(point.player) ? point.player.biomaskV1 : undefined;
  const observed = runtime === undefined ? saved : runtime;
  if (observed === undefined) return { ok: true, message: 'Ancienne sortie sans relevé de biomask conservée.' };
  const appearance = reserveCaptureBiomaskAppearanceV3(save), maskId = hunterBiomaskIdentityV2(appearance);
  const normalized = observed === null ? null : normalizeBiomaskLifecycleV1(observed, maskId ?? undefined);
  if (saved === null && observed !== null || object(saved) && observed === null ||
      observed !== null && (!normalized || normalized.maskId !== maskId) ||
      saved && normalizeBiomaskLifecycleV1(saved) && normalized && normalized.condition > (saved as unknown as BiomaskLifecycleV1).condition)
    return refuse('Le retour ne peut remplacer ni réparer le biomask historique.');
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!initialized.ok || !initialized.state) return refuse(initialized.message);
  const result = importLegacyBiomaskReturnV2(initialized.state, { ownerCreatedAt: save.createdAt,
    expectedRevision: initialized.state.revision, runId: session.config.sourceRunId, missionId, maskId,
    runtime: normalized, sequence, outcome: outcome === 'failed' ? 'failed' : physicallyExtracted ? 'extracted' : 'abandoned' });
  return result.ok && result.state.lastReturn ? { ok: true, message: result.message, state: result.state,
    contract: { version: 3, appearance, flight: null, terminal: structuredClone(result.state.lastReturn.report) } } : refuse(result.message);
}

/** Checked before save normalization can discard an unknown optional field. */
export function reserveCaptureBiomaskSaveIssueV3(raw: unknown): 'invalid-save' | 'future-version' | null {
  if (!object(raw)) return 'invalid-save';
  const session = raw.reserveCaptureExpeditionV2;
  if (!object(session)) {
    const initialized = typeof raw.createdAt === 'string' ? initializeBiomaskCampaignV2(raw.biomaskCampaignV2, raw.createdAt) : null;
    return initialized?.state?.activeSortie?.flight.lease.runId.startsWith('reserve-capture:') ? 'invalid-save' : null;
  }
  const contract = session.biomaskV3;
  const reconciliation = session.biomaskReconciliationV4;
  if (reconciliation !== undefined) {
    if (object(reconciliation) && typeof reconciliation.version === 'number' && reconciliation.version > 4) return 'future-version';
    if (!object(reconciliation) || reconciliation.version !== 4 || !Number.isSafeInteger(reconciliation.appliedRevision) ||
        Number(reconciliation.appliedRevision) < 2 || Number(reconciliation.appliedRevision) > Number(session.revision) ||
        contract === undefined) return 'invalid-save';
  }
  if (contract === undefined) {
    const ledger = raw.biomaskCampaignV2;
    return object(ledger) && object(ledger.activeSortie) && object(ledger.activeSortie.flight) &&
      object(ledger.activeSortie.flight.lease) && object(session.config) &&
      ledger.activeSortie.flight.lease.runId === session.config.sourceRunId ? 'invalid-save' : null;
  }
  if (object(contract) && (typeof contract.version === 'number' && contract.version > 3 ||
      object(contract.flight) && typeof contract.flight.version === 'number' && contract.flight.version > 2 ||
      object(contract.terminal) && typeof contract.terminal.version === 'number' && contract.terminal.version > 2)) return 'future-version';
  if (!object(contract) || !object(session.config) || typeof raw.createdAt !== 'string') return 'invalid-save';
  const initialized = initializeBiomaskCampaignV2(raw.biomaskCampaignV2, raw.createdAt);
  if (!initialized.ok || !initialized.state || raw.biomaskCampaignV2 === undefined) return 'invalid-save';
  const state = initialized.state;
  if (session.status === 'active') {
    if (!isBiomaskFlightV2(contract.flight, raw.createdAt) || !state.activeSortie ||
        !sameBiomaskFlightV2(state.activeSortie.flight, contract.flight)) return 'invalid-save';
    const point = object(session.snapshot) && object(session.snapshot.checkpoint) ? session.snapshot.checkpoint : null;
    const expected = point && object(point.player) ? point.player.biomaskV1 : contract.flight.seed;
    const offset = object(reconciliation) ? Number(reconciliation.appliedRevision) - 1 : 0;
    return same(expected, state.activeSortie.latest.runtime) && state.activeSortie.latest.sequence === (point ? Number(session.revision) - 1 - offset : 0)
      ? null : 'invalid-save';
  }
  if (session.status === 'terminal' && (!state.lastReturn || state.activeSortie || !same(state.lastReturn.report, contract.terminal))) return 'invalid-save';
  return null;
}
