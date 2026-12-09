/** One future, played source capture can be admitted to the managed Reserve.
 * Historical species counters are deliberately not individual capture proof. */
import type { SaveGame } from '../types';
import { normalizeEndgameV213, readEndgameCaptureReceiptV2 } from './endgameV213';
import { readEndgameCaptureReserveCommandV1 } from './endgameCaptureIntakeV1';
import { reservePreyLabelV1, reservePreyV1, reserveEndgamePreyIdV2, RESERVE_HUNT_CAPTURE_PREY_V1, RESERVE_STASIS_CAPACITY_V1, type ReserveArtV1 } from './reserveHuntCatalogueV1';
import { normalizeReserveCaptureIntakeV2, reserveCaptureIntakeSaveValidV2 } from './reserveCaptureIntakeV2';
import { reserveCaptureDefinitionV2 } from './reserveCaptureCatalogueV2';

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export const RESERVE_SOURCE_PREY_ID_V1 = 'nivalis-cryostalker';

export interface ReserveHuntIntakeViewV1 {
  pendingCaptures?: NonNullable<ReserveHuntIntakeViewV1['pending']>[];
  pending: null | {
    captureId: string; name: string; origin: string; description: string; art: ReserveArtV1;
    available: boolean; reason: string | null; sourceRevision: number; containment?: 'alive' | 'intact';
  };
  issue: string | null;
}

export function reserveSourceCaptureSequenceV1(value: unknown, owner: string): number | null {
  const prefix = `capture:endgame:${owner}:`;
  if (typeof value !== 'string' || !value.startsWith(prefix)) return null;
  const suffix = value.slice(prefix.length);
  if (!/^[1-9][0-9]{0,6}$/.test(suffix)) return null;
  const sequence = Number(suffix);
  return sequence <= 1_000_000 ? sequence : null;
}

/** Detect protected data before normalization can omit a malformed Endgame.
 * The marker also survives a missing source ledger when imported stock remains. */
export function reserveHuntIntakeHasProofV1(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (record(raw.endgameV213) && Object.hasOwn(raw.endgameV213, 'captureIntakeV1')) return true;
  if (!record(raw.reserveHuntV1)) return false;
  if (record(raw.reserveHuntV1.lastCommand) && raw.reserveHuntV1.lastCommand.type === 'admit-capture' &&
      typeof raw.reserveHuntV1.lastCommand.captureId === 'string' && raw.reserveHuntV1.lastCommand.captureId.startsWith('capture:endgame:')) return true;
  const captives = raw.reserveHuntV1.captives;
  if (Array.isArray(captives) && captives.some(captive => record(captive) &&
    (RESERVE_HUNT_CAPTURE_PREY_V1.some(definition => definition.id === captive.definitionId) ||
      typeof captive.id === 'string' && captive.id.startsWith('capture:endgame:') ||
      record(captive.provenance) && captive.provenance.kind === 'endgame-capture'))) return true;
  const histories = raw.reserveHuntV1.history;
  return Array.isArray(histories) && histories.some(report => record(report) &&
    ['capturedIds', 'killedIds', 'escapedIds'].some(key => Array.isArray(report[key]) &&
      (report[key] as unknown[]).some(id => typeof id === 'string' && id.startsWith('capture:endgame:'))));
}

export function reserveHuntIntakeFutureVersionV1(raw: unknown): boolean {
  if (!record(raw)) return false;
  const future = (value: unknown) => record(value) && Number(value.version) > 2;
  if (record(raw.endgameV213) && Object.hasOwn(raw.endgameV213, 'captureIntakeV1')) {
    const ledger = raw.endgameV213.captureIntakeV1;
    if (Number(raw.endgameV213.version) > 1 || future(ledger) ||
        record(ledger) && (future(ledger.active) || future(ledger.pending))) return true;
  }
  return record(raw.reserveHuntV1) && Array.isArray(raw.reserveHuntV1.captives) &&
    raw.reserveHuntV1.captives.some(captive => record(captive) && record(captive.provenance) &&
      captive.provenance.kind === 'endgame-capture' && future(captive.provenance.receipt));
}

/** Cross-register invariant, in addition to the two independent normalizers.
 * Source consumption survives the trimming of Reserve reports and dead stock. */
export function reserveHuntIntakeSaveValidV1(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (!reserveCaptureIntakeSaveValidV2(raw)) return false;
  if (!reserveHuntIntakeHasProofV1(raw)) return true;
  if (typeof raw.createdAt !== 'string' || !Number.isFinite(Date.parse(raw.createdAt))) return false;
  const source = normalizeEndgameV213(raw.endgameV213, raw.createdAt), ledger = source?.captureIntakeV1;
  if (!source || !ledger) return false;
  if (raw.reserveHuntV1 === undefined || raw.reserveHuntV1 === null) return ledger.lastCommand?.type !== 'admit-reserve';
  if (!record(raw.reserveHuntV1) || !Array.isArray(raw.reserveHuntV1.captives) || !Array.isArray(raw.reserveHuntV1.history)) return false;
  if (ledger.lastCommand.type === 'admit-reserve') {
    const command = ledger.lastCommand.reserveCommand;
    if (!Number.isSafeInteger(raw.reserveHuntV1.revision) || (raw.reserveHuntV1.revision as number) < command.expectedRevision + 1) return false;
    if (raw.reserveHuntV1.revision === command.expectedRevision + 1 &&
        JSON.stringify(readEndgameCaptureReserveCommandV1(raw.reserveHuntV1.lastCommand)) !== JSON.stringify(command)) return false;
  }
  const sourceIds = new Set<string>();
  for (const captive of raw.reserveHuntV1.captives) {
    if (!record(captive) || !record(captive.provenance)) return false;
    if (captive.provenance.kind !== 'endgame-capture') continue;
    const receipt = readEndgameCaptureReceiptV2(captive.provenance.receipt, raw.createdAt);
    if (!receipt || captive.id !== receipt.captureId || captive.definitionId !== reserveEndgamePreyIdV2(receipt.captive) ||
        receipt.sequence > ledger.closedThrough || sourceIds.has(receipt.captureId)) return false;
    // The latest closed attempt cannot be both an abandonment and an admission.
    if (receipt.sequence === ledger.issuedSequence && ledger.lastCommand?.type !== 'admit-reserve') return false;
    sourceIds.add(receipt.captureId);
  }
  for (const report of raw.reserveHuntV1.history) {
    if (!record(report)) return false;
    for (const key of ['capturedIds', 'killedIds', 'escapedIds']) {
      if (!Array.isArray(report[key])) return false;
      for (const id of report[key] as unknown[]) {
        if (typeof id !== 'string' || !id.startsWith('capture:endgame:')) continue;
        const sequence = reserveSourceCaptureSequenceV1(id, raw.createdAt);
        if (sequence === null || sequence > ledger.closedThrough) return false;
      }
    }
  }
  return true;
}

export function reserveHuntIntakeViewV1(
  save: SaveGame, accessReason: string | null, phase: 'planning' | 'field' | 'debrief', stasisUsed: number,
): ReserveHuntIntakeViewV1 {
  if (!reserveHuntIntakeSaveValidV1(save)) return { pending: null,
    issue: 'Le registre de capture ne correspond plus à la stase. Conserve la sauvegarde et restaure une copie valide.' };
  const ledger = normalizeEndgameV213(save.endgameV213, save.createdAt)?.captureIntakeV1;
  const receipt = ledger?.pending;
  const reason = accessReason ?? (save.endgameV213?.capture || save.endgameV213?.intrusion || save.endgameV213?.arena ?
    'Termine la rencontre en cours avant de transférer cette prise.' : phase !== 'planning' ? 'Termine et archive la sortie Réserve avant ce transfert.' :
    save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== 'settled' ? 'Termine le retour de l’expédition de capture.' :
    stasisUsed >= RESERVE_STASIS_CAPACITY_V1 ? 'Stase pleine — la prise reste à bord.' : null);
  const pendingCaptures: NonNullable<ReserveHuntIntakeViewV1['pending']>[] = [];
  if (ledger && receipt) {
    const definition = reservePreyV1(reserveEndgamePreyIdV2(receipt.captive))!;
    pendingCaptures.push({ captureId: receipt.captureId, name: reservePreyLabelV1(definition.id, receipt.captureId), origin: receipt.origin,
    description: 'Immobilisé au filet et embarqué vivant. L’admission conserve ce même individu.',
    art: definition.art, available: reason === null, reason, sourceRevision: ledger.revision,
    });
  }
  const fieldLedger = normalizeReserveCaptureIntakeV2(save.reserveCaptureIntakeV2, save.createdAt);
  for (const fieldReceipt of fieldLedger?.pending ?? []) {
    const profile = reserveCaptureDefinitionV2(fieldReceipt.profileSource, fieldReceipt.profileDefinitionId)!;
    const containment = profile.bodyKind === 'synthetic' || profile.bodyKind === 'flora' ? 'intact' as const : 'alive' as const;
    pendingCaptures.push({ captureId: fieldReceipt.captureId, name: reservePreyLabelV1(profile.id, fieldReceipt.captureId),
      origin: fieldReceipt.origin, description: containment === 'alive' ? 'Immobilisé au filet, sécurisé et embarqué vivant. L’admission conserve cet individu.' :
        'Neutralisé au filet, sécurisé et embarqué intact. Le caisson conserve cette unité et sa provenance.',
      art: profile.art, containment, available: reason === null, reason, sourceRevision: fieldLedger!.revision });
  }
  return { issue: null, pending: pendingCaptures[0] ?? null, ...(pendingCaptures.length > 1 ? { pendingCaptures } : {}) };
}
