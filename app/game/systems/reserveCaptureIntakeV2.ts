/** Bounded receipts for physically extracted individuals. Permanent source batch
 * and individual watermarks survive pruning reports and dead stock. No historical
 * trophy/species counter, quest body or menu choice is a capture receipt. */
import type { SaveGame } from '../types';
import { readHuntCaptureDeliveryV2, type HuntCaptureDeliveryV2 } from './huntCaptureV2';
import { reserveCaptureDefinitionV2 } from './reserveCaptureCatalogueV2';

export const RESERVE_CAPTURE_PENDING_LIMIT_V2 = 16;
export interface ReserveCaptureBatchProofV2 { version: 2; sessionId: string; sourceBatch: number; terminalRevision: number }
export type ReserveCaptureReceiptV2 = HuntCaptureDeliveryV2 & { captureId: string; sequence: number };
export interface ReserveCaptureAdmissionCommandV2 {
  type: 'admit-capture'; ownerCreatedAt: string; expectedRevision: number; commandId: string;
  captureId: string; expectedSourceRevision: number;
}
export type ReserveCaptureIntakeLastCommandV2 =
  | { type: 'accept-batch'; expectedRevision: number; kind: 'hunt'; sourceBatch: number; sourceRunId: string;
      acceptedCount: 0 | 1; proof: ReserveCaptureBatchProofV2 }
  | { type: 'admit-reserve'; expectedRevision: number; reserveCommand: ReserveCaptureAdmissionCommandV2 };
export interface ReserveCaptureIntakeV2 {
  version: 2; ownerCreatedAt: string; revision: number; issuedSequence: number;
  batches: { hunt: number; homeworld: number }; pending: ReserveCaptureReceiptV2[];
  lastCommand: ReserveCaptureIntakeLastCommandV2 | null;
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const integer = (v: unknown, min = 0, max = 1_000_000): v is number => Number.isSafeInteger(v) && (v as number) >= min && (v as number) <= max;
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 180 && !/[\u0000-\u001f]/.test(v);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
export function reserveFieldCaptureSequenceV2(value: unknown, owner: string): number | null {
  const prefix = `capture:field:${owner}:`;
  if (typeof value !== 'string' || !value.startsWith(prefix)) return null;
  const suffix = value.slice(prefix.length), n = Number(suffix);
  return /^[1-9][0-9]{0,6}$/.test(suffix) && integer(n, 1) ? n : null;
}
export function readReserveCaptureReceiptV2(raw: unknown, owner: string): ReserveCaptureReceiptV2 | null {
  if (!record(raw)) return null;
  const { captureId, sequence, ...deliveryRaw } = raw;
  const delivery = readHuntCaptureDeliveryV2(deliveryRaw);
  // The ID uses the source attempt ordinal, not the successful-receipt count.
  // One expedition has one actor: even after pruning its report, the same
  // source body can never be renamed as a second independently admitted ID.
  if (!delivery || !integer(sequence, 1) || reserveFieldCaptureSequenceV2(captureId, owner) !== delivery.sourceBatch ||
      delivery.witness.config.ownerCreatedAt !== owner || sequence > delivery.sourceBatch) return null;
  return { ...delivery, captureId: captureId as string, sequence };
}
function readProof(raw: unknown): ReserveCaptureBatchProofV2 | null {
  return record(raw) && exact(raw, ['version', 'sessionId', 'sourceBatch', 'terminalRevision']) && raw.version === 2 &&
    text(raw.sessionId) && integer(raw.sourceBatch, 1) && integer(raw.terminalRevision, 1, 1_000_000_000)
    ? { version: 2, sessionId: raw.sessionId, sourceBatch: raw.sourceBatch, terminalRevision: raw.terminalRevision } : null;
}
function readAdmission(raw: unknown, owner: string): ReserveCaptureAdmissionCommandV2 | null {
  if (!record(raw) || !exact(raw, ['type', 'ownerCreatedAt', 'expectedRevision', 'commandId', 'captureId', 'expectedSourceRevision']) ||
      raw.type !== 'admit-capture' || raw.ownerCreatedAt !== owner || !integer(raw.expectedRevision, 0, 100_000_000) ||
      !text(raw.commandId) || !integer(raw.expectedSourceRevision, 1, 100_000_000) || reserveFieldCaptureSequenceV2(raw.captureId, owner) === null) return null;
  return structuredClone(raw) as unknown as ReserveCaptureAdmissionCommandV2;
}
export function createReserveCaptureIntakeV2(owner: string): ReserveCaptureIntakeV2 {
  return { version: 2, ownerCreatedAt: owner, revision: 0, issuedSequence: 0, batches: { hunt: 0, homeworld: 0 }, pending: [], lastCommand: null };
}
export function normalizeReserveCaptureIntakeV2(raw: unknown, owner: string): ReserveCaptureIntakeV2 | null {
  if (!record(raw) || !exact(raw, ['version', 'ownerCreatedAt', 'revision', 'issuedSequence', 'batches', 'pending', 'lastCommand']) ||
      raw.version !== 2 || raw.ownerCreatedAt !== owner || !Number.isFinite(Date.parse(owner)) || !integer(raw.revision, 0, 100_000_000) || !integer(raw.issuedSequence) ||
      !record(raw.batches) || !exact(raw.batches, ['hunt', 'homeworld']) || !integer(raw.batches.hunt) || raw.batches.homeworld !== 0 ||
      !Array.isArray(raw.pending) || raw.pending.length > RESERVE_CAPTURE_PENDING_LIMIT_V2 || raw.issuedSequence > raw.batches.hunt ||
      raw.revision !== raw.batches.hunt + raw.issuedSequence - raw.pending.length) return null;
  const pending: ReserveCaptureReceiptV2[] = [], ids = new Set<string>(), actors = new Set<string>();
  let priorSequence = 0, priorBatch = 0;
  for (const candidate of raw.pending) {
    const receipt = readReserveCaptureReceiptV2(candidate, owner);
    if (!receipt || receipt.sequence <= priorSequence || receipt.sourceBatch <= priorBatch || receipt.sequence > raw.issuedSequence || receipt.sourceBatch > raw.batches.hunt ||
        ids.has(receipt.captureId) || actors.has(receipt.sourceRunId + ':' + receipt.actorId + ':' + receipt.generation)) return null;
    ids.add(receipt.captureId); actors.add(receipt.sourceRunId + ':' + receipt.actorId + ':' + receipt.generation);
    priorSequence = receipt.sequence; priorBatch = receipt.sourceBatch; pending.push(receipt);
  }
  let lastCommand: ReserveCaptureIntakeLastCommandV2 | null = null;
  if (raw.revision === 0) {
    if (raw.issuedSequence !== 0 || raw.batches.hunt !== 0 || pending.length || raw.lastCommand !== null) return null;
  } else {
    const last = raw.lastCommand;
    if (!record(last) || last.expectedRevision !== raw.revision - 1) return null;
    if (last.type === 'accept-batch') {
      const proof = readProof(last.proof);
      if (!exact(last, ['type', 'expectedRevision', 'kind', 'sourceBatch', 'sourceRunId', 'acceptedCount', 'proof']) || !proof ||
          last.kind !== 'hunt' || last.sourceBatch !== raw.batches.hunt || last.sourceRunId !== proof.sessionId ||
          last.sourceBatch !== proof.sourceBatch || last.sourceRunId !== `reserve-capture:${owner}:${last.sourceBatch}` ||
          ![0, 1].includes(Number(last.acceptedCount)) || typeof last.acceptedCount !== 'number') return null;
      const latest = pending.filter(receipt => receipt.sourceBatch === last.sourceBatch);
      if (latest.length !== last.acceptedCount || latest.length && latest[0].sequence !== raw.issuedSequence) return null;
      lastCommand = { type: 'accept-batch', expectedRevision: last.expectedRevision as number, kind: 'hunt',
        sourceBatch: last.sourceBatch as number, sourceRunId: proof.sessionId, acceptedCount: last.acceptedCount as 0 | 1, proof };
    } else if (last.type === 'admit-reserve') {
      const command = readAdmission(last.reserveCommand, owner);
      if (!exact(last, ['type', 'expectedRevision', 'reserveCommand']) || !command || command.expectedSourceRevision !== last.expectedRevision ||
          (reserveFieldCaptureSequenceV2(command.captureId, owner) ?? Infinity) > raw.batches.hunt || ids.has(command.captureId)) return null;
      lastCommand = { type: 'admit-reserve', expectedRevision: last.expectedRevision as number, reserveCommand: command };
    } else return null;
  }
  return { version: 2, ownerCreatedAt: owner, revision: raw.revision, issuedSequence: raw.issuedSequence,
    batches: { hunt: raw.batches.hunt, homeworld: 0 }, pending, lastCommand };
}
export function reserveCapturePendingCapacityV2(save: Pick<SaveGame, 'createdAt' | 'reserveCaptureIntakeV2'>): number {
  const ledger = normalizeReserveCaptureIntakeV2(save.reserveCaptureIntakeV2, save.createdAt);
  return save.reserveCaptureIntakeV2 != null && !ledger ? 0 : RESERVE_CAPTURE_PENDING_LIMIT_V2 - (ledger?.pending.length ?? 0);
}
export function acceptReserveCaptureBatchV2(save: SaveGame, request: {
  kind: 'hunt' | 'homeworld'; sourceBatch: number; sourceRunId: string; deliveries: readonly unknown[]; proof: unknown;
}): { ok: boolean; message: string; update: Partial<SaveGame> } {
  const refuse = (message: string) => ({ ok: false, message, update: {} });
  const proof = readProof(request.proof), session = save.reserveCaptureExpeditionV2;
  const ledger = normalizeReserveCaptureIntakeV2(save.reserveCaptureIntakeV2, save.createdAt) ??
    (save.reserveCaptureIntakeV2 == null ? createReserveCaptureIntakeV2(save.createdAt) : null);
  if (!ledger || request.kind !== 'hunt' || !proof || !session || session.status !== 'terminal' ||
      session.revision !== proof.terminalRevision || session.config.sourceRunId !== proof.sessionId ||
      session.config.ownerCreatedAt !== save.createdAt || request.sourceRunId !== proof.sessionId ||
      request.sourceBatch !== proof.sourceBatch || session.config.sourceBatch !== request.sourceBatch) return refuse('Le retour physique de cette expédition n’est pas confirmé.');
  const expected = session.pendingDelivery ? [session.pendingDelivery] : [];
  if (!same(request.deliveries, expected)) return refuse('Le chargement ne correspond pas à l’individu embarqué.');
  if (ledger.lastCommand?.type === 'accept-batch' && ledger.lastCommand.sourceBatch === request.sourceBatch &&
      same(ledger.lastCommand.proof, proof)) return { ok: true, message: 'Ce retour est déjà enregistré.', update: {} };
  if (request.sourceBatch !== ledger.batches.hunt + 1) return refuse('Ce départ a déjà été clos ou son registre a changé.');
  if (expected.length > reserveCapturePendingCapacityV2(save) || ledger.issuedSequence + expected.length > 1_000_000) return refuse('Les caissons de transit sont pleins. La prise reste dans son retour sauvegardé.');
  const next = structuredClone(ledger);
  for (const raw of expected) {
    const delivery = readHuntCaptureDeliveryV2(raw);
    if (!delivery || delivery.sourceRunId !== request.sourceRunId || delivery.sourceBatch !== request.sourceBatch ||
        delivery.witness.config.ownerCreatedAt !== save.createdAt) return refuse('La preuve de neutralisation ou d’embarquement est invalide.');
    next.issuedSequence += 1;
    next.pending.push({ ...delivery, sequence: next.issuedSequence, captureId: `capture:field:${save.createdAt}:${delivery.sourceBatch}` });
  }
  next.batches.hunt = request.sourceBatch;
  next.lastCommand = { type: 'accept-batch', expectedRevision: ledger.revision, kind: 'hunt', sourceBatch: request.sourceBatch,
    sourceRunId: request.sourceRunId, acceptedCount: expected.length as 0 | 1, proof };
  next.revision += 1;
  const normalized = normalizeReserveCaptureIntakeV2(next, save.createdAt);
  if (!normalized) return refuse('Le retour ne produit pas un registre valide.');
  return { ok: true, message: expected.length ? 'Individu débarqué et placé en caisson de transit. Admission en stase disponible.' : 'Expédition close sans prise.', update: { reserveCaptureIntakeV2: normalized } };
}
export function consumeReserveCaptureIntakeV2(save: SaveGame, captureId: string, revision: number,
  reserveCommand: ReserveCaptureAdmissionCommandV2): ReserveCaptureIntakeV2 | null {
  const ledger = normalizeReserveCaptureIntakeV2(save.reserveCaptureIntakeV2, save.createdAt), command = readAdmission(reserveCommand, save.createdAt);
  if (!ledger || !command || command.captureId !== captureId || command.expectedSourceRevision !== revision || ledger.revision !== revision ||
      !ledger.pending.some(receipt => receipt.captureId === captureId)) return null;
  const next = { ...ledger, revision: ledger.revision + 1, pending: ledger.pending.filter(receipt => receipt.captureId !== captureId),
    lastCommand: { type: 'admit-reserve' as const, expectedRevision: ledger.revision, reserveCommand: command } };
  return normalizeReserveCaptureIntakeV2(next, save.createdAt);
}
export function reserveCaptureIntakeHasProofV2(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (Object.hasOwn(raw, 'reserveCaptureIntakeV2') || Object.hasOwn(raw, 'reserveCaptureExpeditionV2')) return true;
  return record(raw.reserveHuntV1) && (Array.isArray(raw.reserveHuntV1.captives) && raw.reserveHuntV1.captives.some(c => record(c) &&
    (typeof c.id === 'string' && c.id.startsWith('capture:field:') || typeof c.definitionId === 'string' && c.definitionId.startsWith('source-') || record(c.provenance) && c.provenance.kind === 'field-capture')) ||
    Array.isArray(raw.reserveHuntV1.history) && raw.reserveHuntV1.history.some(r => record(r) &&
      ['capturedIds', 'killedIds', 'escapedIds'].some(k => Array.isArray(r[k]) && (r[k] as unknown[]).some(id => typeof id === 'string' && id.startsWith('capture:field:')))));
}
export function reserveCaptureIntakeFutureVersionV2(raw: unknown): boolean {
  if (!record(raw)) return false;
  const future = (v: unknown) => record(v) && Number(v.version) > 2;
  const receiptFuture = (v: unknown): boolean => future(v) || record(v) && (future(v.witness) || record(v.witness) && future(v.witness.config));
  const ledger = raw.reserveCaptureIntakeV2, session = raw.reserveCaptureExpeditionV2;
  if (future(ledger) || future(session) || record(session) && (future(session.config) || receiptFuture(session.pendingDelivery))) return true;
  if (record(ledger) && Array.isArray(ledger.pending) && ledger.pending.some(receiptFuture)) return true;
  return record(raw.reserveHuntV1) && Array.isArray(raw.reserveHuntV1.captives) && raw.reserveHuntV1.captives.some(c =>
    record(c) && record(c.provenance) && c.provenance.kind === 'field-capture' && receiptFuture(c.provenance.receipt));
}
export function reserveCaptureIntakeSaveValidV2(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (!reserveCaptureIntakeHasProofV2(raw)) return true;
  if (typeof raw.createdAt !== 'string' || !Number.isFinite(Date.parse(raw.createdAt))) return false;
  const ledger = normalizeReserveCaptureIntakeV2(raw.reserveCaptureIntakeV2, raw.createdAt);
  if (raw.reserveCaptureIntakeV2 != null && !ledger) return false;
  if (ledger && ledger.batches.hunt > 0 && !record(raw.reserveCaptureExpeditionV2)) return false;
  const head = record(raw.reserveCaptureExpeditionV2) ? raw.reserveCaptureExpeditionV2 : null;
  const matchesLatestReturn = (receipt: ReserveCaptureReceiptV2) => {
    if (!head || !record(head.config) || receipt.sourceBatch !== head.config.sourceBatch) return true;
    return head.outcome === 'captured' && same(receipt.witness.config, head.config) && record(head.returnReportV2) &&
      head.returnReportV2.sourceRunId === receipt.sourceRunId && head.returnReportV2.physicallyExtracted === true &&
      head.returnReportV2.tick === receipt.extractionTick && head.returnReportV2.health === receipt.witness.board.hunterHealth;
  };
  if (ledger?.pending.some(receipt => !matchesLatestReturn(receipt))) return false;
  const reserve = record(raw.reserveHuntV1) ? raw.reserveHuntV1 : null;
  const captives = reserve && Array.isArray(reserve.captives) ? reserve.captives : [], ids = new Set<string>();
  const actorKey = (r: ReserveCaptureReceiptV2) => r.sourceRunId + ':' + r.actorId + ':' + r.generation;
  const sourceActors = new Set((ledger?.pending ?? []).map(actorKey));
  const sequences = new Set((ledger?.pending ?? []).map(receipt => receipt.sequence));
  for (const captive of captives) {
    if (!record(captive) || !record(captive.provenance)) continue;
    if (captive.provenance.kind !== 'field-capture') continue;
    const receipt = readReserveCaptureReceiptV2(captive.provenance.receipt, raw.createdAt);
    if (!ledger || !receipt || !matchesLatestReturn(receipt) || captive.id !== receipt.captureId || ids.has(receipt.captureId) || sourceActors.has(actorKey(receipt)) || sequences.has(receipt.sequence) || receipt.sequence > ledger.issuedSequence ||
        receipt.sourceBatch > ledger.batches.hunt || ledger.pending.some(p => p.captureId === receipt.captureId) ||
        captive.definitionId !== reserveCaptureDefinitionV2(receipt.profileSource, receipt.profileDefinitionId)?.reserveDefinitionId) return false;
    ids.add(receipt.captureId); sourceActors.add(actorKey(receipt)); sequences.add(receipt.sequence);
  }
  if (ledger?.lastCommand?.type === 'admit-reserve') {
    const command = ledger.lastCommand.reserveCommand;
    if (!reserve || !integer(reserve.revision, command.expectedRevision + 1, 100_000_000)) return false;
    if (reserve.revision === command.expectedRevision + 1 && (!same(reserve.lastCommand, command) || !ids.has(command.captureId))) return false;
  }
  if (reserve && Array.isArray(reserve.history)) for (const report of reserve.history) {
    if (!record(report)) continue;
    for (const key of ['capturedIds', 'killedIds', 'escapedIds']) if (Array.isArray(report[key])) for (const id of report[key] as unknown[]) {
      if (typeof id !== 'string' || !id.startsWith('capture:field:')) continue;
      const sequence = reserveFieldCaptureSequenceV2(id, raw.createdAt);
      if (!ledger || sequence === null || sequence > ledger.batches.hunt || ledger.pending.some(p => p.captureId === id)) return false;
    }
  }
  return true;
}
export function reserveCaptureIntakeSuccessorV2(previous: SaveGame, next: SaveGame): boolean {
  if (previous.createdAt !== next.createdAt || !reserveCaptureIntakeSaveValidV2(previous) || !reserveCaptureIntakeSaveValidV2(next)) return false;
  const before = normalizeReserveCaptureIntakeV2(previous.reserveCaptureIntakeV2, previous.createdAt);
  const after = normalizeReserveCaptureIntakeV2(next.reserveCaptureIntakeV2, next.createdAt);
  if (same(before, after)) return true;
  if (!after?.lastCommand || after.revision !== (before?.revision ?? 0) + 1) return false;
  if (after.lastCommand.type === 'accept-batch') {
    const command = after.lastCommand, session = previous.reserveCaptureExpeditionV2;
    const result = acceptReserveCaptureBatchV2(previous, { ...command, deliveries: session?.pendingDelivery ? [session.pendingDelivery] : [] });
    return result.ok && same(result.update.reserveCaptureIntakeV2, after);
  }
  const command = after.lastCommand.reserveCommand;
  return same(consumeReserveCaptureIntakeV2(previous, command.captureId, command.expectedSourceRevision, command), after) &&
    next.reserveHuntV1?.lastCommand?.type === 'admit-capture' && same(next.reserveHuntV1.lastCommand, command);
}
