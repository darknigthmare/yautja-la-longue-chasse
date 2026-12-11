/** Only route-owned native boardings participate in the campaign's biomask
 * ledger. Independent battle hosts keep their existing local lifecycle. */
import type { MissionResult, SaveGame } from '../types';
import { prepareCampaignBiomaskV2, readCampaignBiomaskFlightV2, recordCampaignBiomaskCheckpointV2,
  settleCampaignBiomaskV2 } from '../biomaskCampaignBridgeV2';
import { hunterBiomaskIdentityV2 } from './biomaskIdentityV2';
import { normalizeBiomaskLifecycleV1 } from './biomaskLifecycleV1';
import { biomaskCheckpointFromRuntimeV2, importLegacyBiomaskReturnV2, initializeBiomaskCampaignV2, isBiomaskFlightV2,
  sameBiomaskFlightV2, sameBiomaskLeaseV2, type BiomaskFlightV2 } from './biomaskCampaignV2';
import { createIntegratedShipBoardingV14 } from './shipBoardingLayoutV14';
import { prepareShipBoardingNativeCheckpointV14 } from './shipBoardingCampaignCheckpointV14';
import { inspectShipBoardingNativeResumeV14, type BoardingNativeConfigurationV14,
  type ShipBoardingNativeResumeV14 } from './shipBoardingNativeResumeV14';
import { matchingShipBoardingResumeV4, type ShipBoardingResumeContactV4 } from './shipBoardingResumeV4';
import type { ShipBoardingResultV1 } from './shipBoardingV1';
import { pendingSpaceTravelContactV1 } from './spaceTravelBoardingV1';
import { spacePersonalShipV159 } from './spaceRoutesV159';

export type BoardingBiomaskReportsV3 = Pick<MissionResult, 'biomaskCampaignV2' | 'biomaskRuntimeV1'>;
export type BoardingBiomaskPatchV3 = Partial<Pick<SaveGame, 'biomaskCampaignV2'>>;
export interface BoardingBiomaskMutationV3 { ok: boolean; patch: BoardingBiomaskPatchV3; message: string }
export interface BoardingBiomaskDepartureV3 extends BoardingBiomaskMutationV3 {
  legacy: boolean; configuration: { biomaskFlightV2?: BiomaskFlightV2 };
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const refuse = (message: string): BoardingBiomaskMutationV3 => ({ ok: false, patch: {}, message });
const runId = (contact: ShipBoardingResumeContactV4) => `boarding-v6:${contact.tripId}:${contact.contactId}`;
const missionId = (contact: ShipBoardingResumeContactV4) => createIntegratedShipBoardingV14({
  direction: 'attack', shipClassId: contact.shipClassId, seed: contact.seed, approach: 'assault',
}).mission.id;

/** A briefing prepares a draft. The first zero-time native checkpoint commits
 * this exact departure; closing the briefing never reserves a second mask. */
export function prepareBoardingBiomaskDepartureV3(save: SaveGame, contact: ShipBoardingResumeContactV4): BoardingBiomaskDepartureV3 {
  const no = (message: string): BoardingBiomaskDepartureV3 => ({ ...refuse(message), configuration: {}, legacy: false });
  const previous = matchingShipBoardingResumeV4(save.spaceBoardingResumeV4, save.createdAt, contact);
  if (save.spaceBoardingResumeV4 && !previous) return no('Le biomask attend le point de reprise de ce même abordage.');
  if (previous && (previous.version !== 3 || previous.configuration.biomaskFlightV2 === undefined)) {
    const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
    if (!initialized.ok || initialized.state?.activeSortie) return no(initialized.message || 'Une autre sortie possède ce biomask.');
    return { ok: true, patch: {}, configuration: {}, legacy: true, message: 'Le biomask historique reste conservé jusqu’au retour.' };
  }
  if (previous?.version === 3) {
    const read = readCampaignBiomaskFlightV2(save, previous.configuration);
    if (!read.ok || !read.flight || read.flight.lease.runId !== runId(contact) || boardingBiomaskSaveIssueV3(save))
      return no(read.message || 'Le biomask ne correspond pas à cette reprise.');
    return { ok: true, patch: {}, configuration: { biomaskFlightV2: read.flight }, legacy: false, message: read.message };
  }
  const result = prepareCampaignBiomaskV2(save, runId(contact), missionId(contact), save.appearance);
  return result.ok && result.state && result.flight
    ? { ok: true, patch: { biomaskCampaignV2: result.state }, configuration: { biomaskFlightV2: result.flight }, legacy: false, message: result.message }
    : no(result.message);
}

export function commitBoardingBiomaskCheckpointV3(save: SaveGame, contact: ShipBoardingResumeContactV4,
  configuration: BoardingNativeConfigurationV14, next: ShipBoardingNativeResumeV14): BoardingBiomaskMutationV3 {
  const prepared = prepareBoardingBiomaskDepartureV3(save, contact);
  if (!prepared.ok) return refuse(prepared.message);
  if (inspectShipBoardingNativeResumeV14(next, save.createdAt).status !== 'valid' ||
      !same(configuration, next.configuration) || runId(next) !== runId(contact)) return refuse('Ce relevé de biomask vise un autre abordage.');
  if (prepared.legacy) return configuration.biomaskFlightV2 === undefined
    ? { ok: true, patch: {}, message: prepared.message } : refuse('Une reprise historique ne change pas de contrat en vol.');
  const flight = prepared.configuration.biomaskFlightV2;
  if (!flight || !configuration.biomaskFlightV2 || !sameBiomaskFlightV2(flight, configuration.biomaskFlightV2))
    return refuse('La pièce sélectionnée a changé depuis le briefing.');
  const draft = { ...save, ...prepared.patch }, state = draft.biomaskCampaignV2!;
  const previous = save.spaceBoardingResumeV4;
  if (!previous) {
    const point = next.nativeV14.snapshot.checkpoint;
    if (next.nativeV14.elapsed !== 0 || !object(point) || !object(point.player) || !same(point.player.biomaskV1, flight.seed))
      return refuse('Le premier checkpoint conserve exactement le biomask et l’intégrité du départ.');
    return { ok: true, patch: prepared.patch, message: 'Biomask et départ prêts pour une seule écriture.' };
  }
  if (previous.version === 3 && same(previous, next)) return { ok: true, patch: {}, message: 'Ce relevé est déjà confirmé.' };
  const recorded = recordCampaignBiomaskCheckpointV2(draft, configuration, next.nativeV14.snapshot, state.activeSortie!.latest.sequence + 1);
  return recorded.ok ? { ok: true, patch: recorded.state ? { biomaskCampaignV2: recorded.state } : {}, message: recorded.message }
    : refuse(recorded.message);
}

export function settleBoardingBiomaskV3(save: SaveGame, contact: ShipBoardingResumeContactV4,
  result: Pick<ShipBoardingResultV1, 'outcome'>, reports?: BoardingBiomaskReportsV3): BoardingBiomaskMutationV3 {
  const previous = matchingShipBoardingResumeV4(save.spaceBoardingResumeV4, save.createdAt, contact);
  if (!previous) return reports?.biomaskCampaignV2 !== undefined || reports?.biomaskRuntimeV1 !== undefined
    ? refuse('Le rapport de biomask attend son abordage enregistré.') : { ok: true, patch: {}, message: 'Hôte sans contrat de biomask.' };
  const configuration: Partial<BoardingNativeConfigurationV14> = previous.version === 3 ? previous.configuration : {};
  const point = previous.version === 3 ? previous.nativeV14.snapshot.checkpoint : previous.version === 2 ? previous.nativeV13.snapshot.checkpoint : null;
  const savedRaw = object(point) && object(point.player) ? point.player.biomaskV1 : undefined;
  const saved = normalizeBiomaskLifecycleV1(savedRaw);
  const observed = reports?.biomaskRuntimeV1 === undefined && configuration.biomaskFlightV2 === undefined
    ? savedRaw === undefined ? undefined : savedRaw === null ? null : saved ?? undefined : reports?.biomaskRuntimeV1;
  if (savedRaw === null && observed !== undefined && observed !== null || saved && observed === null ||
      observed && saved && (observed.maskId !== saved.maskId || observed.condition > saved.condition) ||
      reports?.biomaskCampaignV2 && observed !== undefined && !same(reports.biomaskCampaignV2.runtime, observed))
    return refuse('Le retour ne peut remplacer ni réparer le biomask resté dans l’abordage.');
  const state = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!state.ok || !state.state) return refuse(state.message);
  const sequence = state.state.activeSortie ? state.state.activeSortie.latest.sequence + 1 : 0;
  const terminal = settleCampaignBiomaskV2(save, configuration, { missionId: missionId(contact),
    outcome: result.outcome === 'lost' ? 'failed' : result.outcome === 'withdrawn' ? 'abandoned' : 'success',
    ...reports, ...(observed === undefined ? {} : { biomaskRuntimeV1: observed }) }, sequence, { runId: runId(contact), missionId: missionId(contact),
    maskId: saved?.maskId ?? hunterBiomaskIdentityV2(previous.version === 3 ? previous.configuration.appearance : save.appearance) });
  return terminal.ok ? { ok: true, patch: terminal.state ? { biomaskCampaignV2: terminal.state } : {}, message: terminal.message }
    : refuse(terminal.message);
}

/** Old native return archives alone expose an explicit discard action. Their
 * observed wear/loss is settled in the deletion write. The migration receipt
 * has its own identity so the still-pending contact may start a fresh V14 run. */
export function abandonLegacyBoardingBiomaskV3(save: SaveGame, contact: ShipBoardingResumeContactV4): BoardingBiomaskMutationV3 {
  const previous = matchingShipBoardingResumeV4(save.spaceBoardingResumeV4, save.createdAt, contact);
  if (!previous || previous.version === 3) return refuse('Seule une ancienne reprise peut être retirée par cette opération.');
  const point = previous.version === 2 ? previous.nativeV13.snapshot.checkpoint : null;
  if (!object(point) || !object(point.player) || point.player.biomaskV1 === undefined)
    return { ok: true, patch: {}, message: 'Ancienne reprise sans relevé de biomask retirée.' };
  const runtime = point.player.biomaskV1 === null ? null : normalizeBiomaskLifecycleV1(point.player.biomaskV1);
  if (point.player.biomaskV1 !== null && !runtime) return refuse('Le biomask de cette ancienne reprise est illisible.');
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!initialized.ok || !initialized.state) return refuse(initialized.message);
  const imported = importLegacyBiomaskReturnV2(initialized.state, { ownerCreatedAt: save.createdAt,
    expectedRevision: initialized.state.revision, runId: runId(contact) + ':legacy-discard', missionId: missionId(contact),
    maskId: runtime?.maskId ?? hunterBiomaskIdentityV2(save.appearance), runtime, sequence: 0, outcome: 'abandoned' });
  return imported.ok ? { ok: true, patch: { biomaskCampaignV2: imported.state }, message: imported.message } : refuse(imported.message);
}

/** Whole-save import guard: no active boarding lease may outlive or diverge
 * from the only native archive that owns its physical object. */
export function boardingBiomaskSaveIssueV3(raw: unknown): 'invalid-save' | 'future-version' | null {
  if (!object(raw)) return 'invalid-save';
  const resume = object(raw.spaceBoardingResumeV4) ? raw.spaceBoardingResumeV4 : null;
  const configuration = resume && object(resume.configuration) ? resume.configuration : null;
  const contract = configuration?.biomaskFlightV2;
  const initialized = typeof raw.createdAt === 'string' ? initializeBiomaskCampaignV2(raw.biomaskCampaignV2, raw.createdAt) : null;
  const active = initialized?.state?.activeSortie;
  if (contract === undefined) return active?.flight.lease.runId.startsWith('boarding-v6:') ? 'invalid-save' : null;
  if (object(contract) && typeof contract.version === 'number' && contract.version > 2) return 'future-version';
  if (!resume || resume.version !== 3 || typeof raw.createdAt !== 'string' ||
      !isBiomaskFlightV2(contract, raw.createdAt) || !active || !sameBiomaskFlightV2(active.flight, contract) ||
      resume.ownerCreatedAt !== raw.createdAt || contract.lease.runId !== `boarding-v6:${resume.tripId}:${resume.contactId}` ||
      !object(resume.nativeV14) || !object(resume.nativeV14.snapshot) || !object(resume.nativeV14.snapshot.checkpoint)) return 'invalid-save';
  const point = resume.nativeV14.snapshot.checkpoint;
  if (!object(point.player) || !biomaskCheckpointFromRuntimeV2(contract, point.player.biomaskV1, active.latest.sequence) ||
      !same(point.player.biomaskV1, active.latest.runtime)) return 'invalid-save';
  return null;
}

/** The generic ledger checks its own one-step transition. This extra boundary
 * binds that transition to the actual route archive or its terminal journal. */
export function boardingBiomaskSuccessorV3(previous: SaveGame, next: SaveGame): boolean {
  const before = previous.spaceBoardingResumeV4, after = next.spaceBoardingResumeV4;
  const beforeFlight = before?.version === 3 ? before.configuration.biomaskFlightV2 : undefined;
  const afterFlight = after?.version === 3 ? after.configuration.biomaskFlightV2 : undefined;
  const legacyPoint = before?.version === 3 ? before.nativeV14.snapshot.checkpoint : before?.version === 2 ? before.nativeV13.snapshot.checkpoint : null;
  const legacyRuntime = !beforeFlight && object(legacyPoint) && object(legacyPoint.player) ? legacyPoint.player.biomaskV1 : undefined;
  if (!beforeFlight && !afterFlight && (after != null || legacyRuntime === undefined)) return true;
  if (previous.createdAt !== next.createdAt || boardingBiomaskSaveIssueV3(next)) return false;
  const contact = pendingSpaceTravelContactV1(previous.spaceRoutesV159, spacePersonalShipV159(previous));
  if (!contact || contact.direction !== 'attack') return false;
  if (after?.version === 3 && afterFlight) {
    if (same(before, after)) return same(previous.biomaskCampaignV2, next.biomaskCampaignV2);
    const checkpoint = prepareShipBoardingNativeCheckpointV14(previous, contact, after.approach, after.configuration,
      after.baseResult, { snapshot: after.nativeV14.snapshot, retryCheckpoint: null, elapsed: after.nativeV14.elapsed });
    if (!checkpoint || !same(checkpoint, after)) return false;
    const committed = commitBoardingBiomaskCheckpointV3(previous, contact, after.configuration, after);
    return committed.ok && same(committed.patch.biomaskCampaignV2 ?? previous.biomaskCampaignV2, next.biomaskCampaignV2) &&
      same(previous.spaceRoutesV159, next.spaceRoutesV159) && same(previous.spaceBoardingJournalV2, next.spaceBoardingJournalV2);
  }
  if (!beforeFlight && before?.version === 2 && after == null && same(previous.spaceRoutesV159, next.spaceRoutesV159) &&
      same(previous.spaceBoardingJournalV2, next.spaceBoardingJournalV2)) {
    const discarded = abandonLegacyBoardingBiomaskV3(previous, contact);
    return discarded.ok && same(discarded.patch.biomaskCampaignV2 ?? previous.biomaskCampaignV2, next.biomaskCampaignV2);
  }
  if (after != null || !next.biomaskCampaignV2?.lastReturn || next.biomaskCampaignV2.activeSortie) return false;
  const receipt = next.biomaskCampaignV2.lastReturn;
  if (receipt.forfeited || (beforeFlight ? !sameBiomaskLeaseV2(beforeFlight.lease, receipt.report.lease) :
    !receipt.legacy || receipt.report.lease.ownerCreatedAt !== previous.createdAt || receipt.report.lease.runId !== runId(contact) ||
      receipt.report.lease.missionId !== missionId(contact))) return false;
  const entry = next.spaceBoardingJournalV2?.entries.find(row => row.tripId === contact.tripId && row.contactId === contact.contactId);
  if (!entry || entry.shipClassId !== contact.shipClassId || receipt.report.outcome !==
      (entry.outcome === 'lost' ? 'failed' : entry.outcome === 'withdrawn' ? 'abandoned' : 'extracted')) return false;
  const oldEntries = previous.spaceBoardingJournalV2?.entries ?? [], nextEntries = next.spaceBoardingJournalV2!.entries;
  if (oldEntries.some(row => row.tripId === contact.tripId && row.contactId === contact.contactId) ||
      nextEntries.at(-1) !== entry || !same(nextEntries.slice(0, -1), oldEntries.slice(Math.max(0, oldEntries.length - nextEntries.length + 1))) ||
      nextEntries.length !== Math.min(40, oldEntries.length + 1) || next.profile.clanMarks !== previous.profile.clanMarks + entry.marksDelta) return false;
  const pending = pendingSpaceTravelContactV1(next.spaceRoutesV159, spacePersonalShipV159(next));
  if (pending?.tripId === contact.tripId && pending.contactId === contact.contactId) return false;
  const biomask = settleBoardingBiomaskV3(previous, contact, entry, { ...(beforeFlight ? { biomaskCampaignV2: receipt.report } : {}),
    biomaskRuntimeV1: receipt.report.runtime });
  return biomask.ok && same(biomask.patch.biomaskCampaignV2, next.biomaskCampaignV2);
}
