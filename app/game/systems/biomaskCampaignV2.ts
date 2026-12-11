/** Campaign ownership of the exact mask selected by the host. The hunt owns
 * its physical lifecycle; this ledger only carries verified wear and loss
 * across sorties. Every returned mutation is a draft until the campaign owner
 * commits it. Workshop prices are game design, not film specifications. */
import { createBiomaskLifecycleV1, normalizeBiomaskLifecycleV1,
  type BiomaskLifecycleV1 } from './biomaskLifecycleV1.ts';

export type BiomaskDispositionV2 = 'carried' | 'lost';
export interface BiomaskCampaignPieceV2 {
  maskId: string; condition: number; disposition: BiomaskDispositionV2;
}
export interface BiomaskLeaseV2 {
  ownerCreatedAt: string; serial: number; runId: string; missionId: string;
}
export interface BiomaskFlightV2 {
  version: 2; lease: BiomaskLeaseV2;
  /** Selected visual identity, retained even when its physical piece is lost. */
  maskId: string | null;
  /** Frozen departure. A resumed hunt uses its checkpoint, never this seed. */
  seed: BiomaskLifecycleV1 | null;
}
export interface BiomaskCheckpointReportV2 {
  version: 2; lease: BiomaskLeaseV2; sequence: number;
  runtime: BiomaskLifecycleV1 | null;
}
export type BiomaskSortieOutcomeV2 = 'extracted' | 'abandoned' | 'failed';
export interface BiomaskSortieReportV2 extends BiomaskCheckpointReportV2 {
  outcome: BiomaskSortieOutcomeV2;
}
export interface BiomaskWorkshopCommandV2 {
  type: 'repair' | 'restore'; maskId: string; expectedRevision: number;
}
export type BiomaskWorkshopKindV2 = 'ship-armory' | 'homeworld-forge' | 'remote';
/** The host derives this context from real workshop presence and access.
 * Merely opening the inventory or viewing a remote workshop grants nothing. */
export interface BiomaskWorkshopContextV2 {
  ownerCreatedAt: string; kind: BiomaskWorkshopKindV2;
  inInteractionRange: boolean; huntActive: boolean;
  active: boolean; accessible: boolean; paused: boolean;
}
export interface BiomaskWorkshopReceiptV2 {
  revision: number; command: BiomaskWorkshopCommandV2; cost: number;
  conditionBefore: number; conditionAfter: number;
  dispositionBefore: BiomaskDispositionV2; dispositionAfter: BiomaskDispositionV2;
  location: Exclude<BiomaskWorkshopKindV2, 'remote'>;
}
export interface BiomaskCampaignV2 {
  version: 2; ownerCreatedAt: string; revision: number;
  pieces: BiomaskCampaignPieceV2[];
  activeSortie: { flight: BiomaskFlightV2; latest: BiomaskCheckpointReportV2 } | null;
  nextSortieSerial: number;
  lastReturn: { report: BiomaskSortieReportV2; forfeited: boolean; legacy?: true } | null;
  lastWorkshop: BiomaskWorkshopReceiptV2 | null;
}
export type BiomaskCampaignRefusalV2 = 'invalid-state' | 'foreign-owner' | 'invalid-command' |
  'stale-command' | 'sortie-active' | 'foreign-sortie' | 'invalid-report' | 'stale-report' |
  'invalid-balance' | 'insufficient-clan-marks' | 'not-at-workshop' | 'too-far' |
  'suspended' | 'not-owned' | 'mask-lost' | 'not-lost' | 'no-repair-needed' |
  'counter-exhausted' | 'piece-capacity';
export interface BiomaskCampaignMutationV2 {
  ok: boolean; state: BiomaskCampaignV2; reason: BiomaskCampaignRefusalV2 | null;
  message: string; repeated: boolean;
}
export interface BiomaskWorkshopQuoteV2 {
  ok: boolean; reason: BiomaskCampaignRefusalV2 | null; message: string;
  cost: number; conditionBefore: number | null; conditionAfter: number | null;
  dispositionBefore: BiomaskDispositionV2 | null; dispositionAfter: BiomaskDispositionV2 | null;
  repeated: boolean;
}
export interface BiomaskWorkshopResultV2 extends BiomaskWorkshopQuoteV2 {
  state: BiomaskCampaignV2; clanMarks: number;
}
export interface BiomaskStartRequestV2 {
  ownerCreatedAt: string; runId: string; missionId: string; expectedRevision: number;
  maskId: string | null;
  /** Only a host-validated old checkpoint may import an existing physical item.
   * Invalid, foreign or healthier snapshots are refused rather than repaired. */
  legacyRuntime?: BiomaskLifecycleV1 | null;
}
export const BIOMASK_CAMPAIGN_RULES_V2 = Object.freeze({ restoreCost: 6, damagePerMark: 10, maxPieces: 512 });
const MAX_COUNTER = 1_000_000_000;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const integer = (value: unknown, min = 0, max = MAX_COUNTER): value is number => finite(value) &&
  Number.isSafeInteger(value) && value >= min && value <= max;
const condition = (value: unknown): value is number => finite(value) && value >= 0 && value <= 100;
const id = (value: unknown): value is string => typeof value === 'string' && value.length > 0 &&
  value.length <= 256 && value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
const disposition = (value: unknown): value is BiomaskDispositionV2 => value === 'carried' || value === 'lost';
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
function object(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return (prototype === Object.prototype || prototype === null) &&
    Reflect.ownKeys(value).length === Object.keys(value).length &&
    Object.values(Object.getOwnPropertyDescriptors(value)).every(item => item.enumerable && 'value' in item);
}
function denseArray(value: unknown, max: number): value is unknown[] {
  return Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype && value.length <= max &&
    Object.keys(value).length === value.length &&
    Object.values(Object.getOwnPropertyDescriptors(value)).every(item => 'value' in item);
}
function cloneRuntime(value: BiomaskLifecycleV1 | null): BiomaskLifecycleV1 | null {
  return value === null ? null : normalizeBiomaskLifecycleV1(value, value.maskId);
}
export function isBiomaskLeaseV2(value: unknown, ownerCreatedAt?: string): value is BiomaskLeaseV2 {
  return object(value) && id(value.ownerCreatedAt) && (!ownerCreatedAt || value.ownerCreatedAt === ownerCreatedAt) &&
    integer(value.serial, 1, MAX_COUNTER - 1) && id(value.runId) && id(value.missionId);
}
export function sameBiomaskLeaseV2(a: BiomaskLeaseV2, b: BiomaskLeaseV2): boolean {
  return a.ownerCreatedAt === b.ownerCreatedAt && a.serial === b.serial && a.runId === b.runId && a.missionId === b.missionId;
}
export function isBiomaskFlightV2(value: unknown, ownerCreatedAt?: string, missionId?: string): value is BiomaskFlightV2 {
  if (!object(value) || value.version !== 2 || !isBiomaskLeaseV2(value.lease, ownerCreatedAt) ||
      (missionId !== undefined && value.lease.missionId !== missionId) || (value.maskId !== null && !id(value.maskId))) return false;
  return value.seed === null || typeof value.maskId === 'string' &&
    normalizeBiomaskLifecycleV1(value.seed, value.maskId) !== null;
}
export function isBiomaskCheckpointReportV2(value: unknown, ownerCreatedAt?: string): value is BiomaskCheckpointReportV2 {
  return object(value) && value.version === 2 && isBiomaskLeaseV2(value.lease, ownerCreatedAt) && integer(value.sequence) &&
    (value.runtime === null || normalizeBiomaskLifecycleV1(value.runtime) !== null);
}
export function isBiomaskSortieReportV2(value: unknown, ownerCreatedAt?: string): value is BiomaskSortieReportV2 {
  return isBiomaskCheckpointReportV2(value, ownerCreatedAt) && object(value) &&
    (value.outcome === 'extracted' || value.outcome === 'abandoned' || value.outcome === 'failed');
}
export function cloneBiomaskFlightV2(value: BiomaskFlightV2): BiomaskFlightV2 {
  return { version: 2, lease: { ...value.lease }, maskId: value.maskId, seed: cloneRuntime(value.seed) };
}
export function sameBiomaskFlightV2(a: BiomaskFlightV2, b: BiomaskFlightV2): boolean {
  return isBiomaskFlightV2(a) && isBiomaskFlightV2(b) && same(cloneBiomaskFlightV2(a), cloneBiomaskFlightV2(b));
}
function cloneCheckpoint(value: BiomaskCheckpointReportV2): BiomaskCheckpointReportV2 {
  return { version: 2, lease: { ...value.lease }, sequence: value.sequence, runtime: cloneRuntime(value.runtime) };
}
function cloneReturn(value: BiomaskSortieReportV2): BiomaskSortieReportV2 {
  return { ...cloneCheckpoint(value), outcome: value.outcome };
}
function commandValid(value: unknown): value is BiomaskWorkshopCommandV2 {
  return object(value) && (value.type === 'repair' || value.type === 'restore') && id(value.maskId) && integer(value.expectedRevision);
}
function workshopReceiptValid(value: unknown, revision: number): value is BiomaskWorkshopReceiptV2 {
  if (!object(value) || !integer(value.revision, 1, revision) || !commandValid(value.command) ||
      value.command.expectedRevision !== value.revision - 1 || !integer(value.cost, 1, 100) ||
      !condition(value.conditionBefore) || !condition(value.conditionAfter) || !disposition(value.dispositionBefore) ||
      !disposition(value.dispositionAfter) || (value.location !== 'ship-armory' && value.location !== 'homeworld-forge')) return false;
  return value.command.type === 'repair'
    ? value.dispositionBefore === 'carried' && value.dispositionAfter === 'carried' && value.conditionBefore < 100 &&
      value.conditionAfter === 100 && value.cost === Math.ceil((100 - value.conditionBefore) / BIOMASK_CAMPAIGN_RULES_V2.damagePerMark)
    : value.dispositionBefore === 'lost' && value.dispositionAfter === 'carried' && value.conditionAfter === value.conditionBefore &&
      value.cost === BIOMASK_CAMPAIGN_RULES_V2.restoreCost;
}
function runtimeMatchesFlight(flight: BiomaskFlightV2, runtime: BiomaskLifecycleV1 | null): boolean {
  return flight.seed === null ? runtime === null : runtime !== null && runtime.maskId === flight.maskId && runtime.condition <= flight.seed.condition;
}
export function isBiomaskCampaignV2(value: unknown, ownerCreatedAt?: string): value is BiomaskCampaignV2 {
  if (!object(value) || value.version !== 2 || !id(value.ownerCreatedAt) || (ownerCreatedAt && value.ownerCreatedAt !== ownerCreatedAt) ||
      !integer(value.revision) || !integer(value.nextSortieSerial, 1) || !denseArray(value.pieces, BIOMASK_CAMPAIGN_RULES_V2.maxPieces)) return false;
  const ids = new Set<string>();
  for (const piece of value.pieces) {
    if (!object(piece) || !id(piece.maskId) || !condition(piece.condition) || !disposition(piece.disposition) || ids.has(piece.maskId)) return false;
    ids.add(piece.maskId);
  }
  if (value.activeSortie !== null) {
    const active = value.activeSortie;
    if (!object(active) || !isBiomaskFlightV2(active.flight, value.ownerCreatedAt) ||
        !isBiomaskCheckpointReportV2(active.latest, value.ownerCreatedAt) ||
        active.flight.lease.serial !== value.nextSortieSerial - 1 || !sameBiomaskLeaseV2(active.flight.lease, active.latest.lease) ||
        !runtimeMatchesFlight(active.flight, active.latest.runtime)) return false;
    const flight = active.flight;
    const selected = (value.pieces as BiomaskCampaignPieceV2[]).find(piece => piece.maskId === flight.maskId);
    if (active.flight.maskId !== null && !selected) return false;
    if (active.flight.seed !== null && (!selected || selected.disposition !== 'carried' || selected.condition !== active.latest.runtime?.condition)) return false;
    if (active.flight.seed === null && selected && selected.disposition !== 'lost') return false;
  }
  if (value.lastReturn !== null) {
    if (!object(value.lastReturn) || !isBiomaskSortieReportV2(value.lastReturn.report, value.ownerCreatedAt) ||
        typeof value.lastReturn.forfeited !== 'boolean' || value.lastReturn.report.lease.serial >= value.nextSortieSerial ||
        (value.lastReturn.legacy !== undefined && value.lastReturn.legacy !== true) ||
        (value.lastReturn.legacy === true && value.lastReturn.forfeited) ||
        (value.lastReturn.forfeited && value.lastReturn.report.outcome !== 'abandoned') ||
        (value.activeSortie && value.lastReturn.report.lease.serial >= (value.activeSortie as BiomaskCampaignV2['activeSortie'])!.flight.lease.serial)) return false;
    if (value.lastReturn.report.runtime && !ids.has(value.lastReturn.report.runtime.maskId)) return false;
  }
  if (value.lastWorkshop !== null && (!workshopReceiptValid(value.lastWorkshop, value.revision) || !ids.has(value.lastWorkshop.command.maskId))) return false;
  return true;
}
export function cloneBiomaskCampaignV2(state: BiomaskCampaignV2): BiomaskCampaignV2 {
  return { version: 2, ownerCreatedAt: state.ownerCreatedAt, revision: state.revision,
    pieces: state.pieces.map(piece => ({ ...piece })), nextSortieSerial: state.nextSortieSerial,
    activeSortie: state.activeSortie ? { flight: cloneBiomaskFlightV2(state.activeSortie.flight), latest: cloneCheckpoint(state.activeSortie.latest) } : null,
    lastReturn: state.lastReturn ? { report: cloneReturn(state.lastReturn.report), forfeited: state.lastReturn.forfeited,
      ...(state.lastReturn.legacy ? { legacy: true as const } : {}) } : null,
    lastWorkshop: state.lastWorkshop ? { ...state.lastWorkshop, command: { ...state.lastWorkshop.command } } : null };
}
export function restoreBiomaskCampaignV2(value: unknown, ownerCreatedAt: string): BiomaskCampaignV2 | null {
  return isBiomaskCampaignV2(value, ownerCreatedAt) ? cloneBiomaskCampaignV2(value) : null;
}
export function biomaskCampaignRefusalTextV2(reason: BiomaskCampaignRefusalV2): string {
  return ({ 'invalid-state': 'Le registre des biomasks est invalide ; son contenu est conservé.',
    'foreign-owner': 'Ce biomask appartient à une autre campagne.', 'invalid-command': 'La demande concernant le biomask est invalide.',
    'stale-command': 'Le registre a changé ; relis le devis avant de confirmer.', 'sortie-active': 'Termine la sortie active avant de modifier cet équipement.',
    'foreign-sortie': 'Ce rapport ne correspond pas au biomask de la sortie active.', 'invalid-report': 'Le rapport ne correspond pas au masque physique emporté.',
    'stale-report': 'Un état plus récent du biomask est déjà enregistré.', 'invalid-balance': 'Le solde de marques de clan est invalide.',
    'insufficient-clan-marks': 'Marques de clan insuffisantes pour cette intervention.', 'not-at-workshop': 'Rejoins l’armurerie du vaisseau ou la forge intérieure.',
    'too-far': 'Approche-toi de l’établi pour intervenir sur le biomask.', 'suspended': 'L’atelier est momentanément inaccessible.',
    'not-owned': 'Cette pièce n’est pas enregistrée dans ton équipement.', 'mask-lost': 'Reconstitue d’abord la pièce perdue ; ses dégâts seront conservés.',
    'not-lost': 'Ce biomask est déjà disponible.', 'no-repair-needed': 'Ce biomask est déjà intact.',
    'counter-exhausted': 'Le registre des biomasks a atteint sa limite de suivi.', 'piece-capacity': 'Le registre contient déjà le nombre maximal de pièces.' } as const)[reason];
}
const mutation = (state: BiomaskCampaignV2, reason: BiomaskCampaignRefusalV2 | null, message = '', repeated = false): BiomaskCampaignMutationV2 =>
  ({ ok: reason === null, state, reason, message: reason ? biomaskCampaignRefusalTextV2(reason) : message, repeated });
/** Only absence permits migration. Null, malformed and future data never
 * become a fresh ledger. Registration is explicit and grants no duplicates. */
export function initializeBiomaskCampaignV2(value: unknown, ownerCreatedAt: string): {
  ok: boolean; state: BiomaskCampaignV2 | null; migrated: boolean; reason: BiomaskCampaignRefusalV2 | null; message: string;
} {
  if (!id(ownerCreatedAt)) return { ok: false, state: null, migrated: false, reason: 'foreign-owner', message: biomaskCampaignRefusalTextV2('foreign-owner') };
  if (value === undefined) return { ok: true, state: { version: 2, ownerCreatedAt, revision: 0, pieces: [], activeSortie: null,
    nextSortieSerial: 1, lastReturn: null, lastWorkshop: null }, migrated: true, reason: null, message: 'Registre des biomasks initialisé sans modifier les pièces existantes.' };
  const state = restoreBiomaskCampaignV2(value, ownerCreatedAt);
  return { ok: !!state, state, migrated: false, reason: state ? null : 'invalid-state', message: state ? '' : biomaskCampaignRefusalTextV2('invalid-state') };
}
export function biomaskCampaignPieceV2(state: BiomaskCampaignV2, maskId: string | null | undefined): BiomaskCampaignPieceV2 | null {
  const piece = state.pieces.find(item => item.maskId === maskId);
  return piece ? { ...piece } : null;
}
export function registerBiomaskPieceV2(state: BiomaskCampaignV2, request: {
  ownerCreatedAt: string; expectedRevision: number; maskId: string;
}): BiomaskCampaignMutationV2 {
  if (!isBiomaskCampaignV2(state)) return mutation(state, 'invalid-state');
  if (!object(request) || !id(request.maskId) || !integer(request.expectedRevision)) return mutation(state, 'invalid-command');
  if (request.ownerCreatedAt !== state.ownerCreatedAt) return mutation(state, 'foreign-owner');
  if (state.pieces.some(piece => piece.maskId === request.maskId)) return mutation(cloneBiomaskCampaignV2(state), null, 'Cette pièce est déjà enregistrée.', true);
  if (request.expectedRevision !== state.revision) return mutation(state, 'stale-command');
  if (state.activeSortie) return mutation(state, 'sortie-active');
  if (state.revision >= MAX_COUNTER) return mutation(state, 'counter-exhausted');
  if (state.pieces.length >= BIOMASK_CAMPAIGN_RULES_V2.maxPieces) return mutation(state, 'piece-capacity');
  const next = cloneBiomaskCampaignV2(state);
  next.pieces.push({ maskId: request.maskId, condition: 100, disposition: 'carried' }); next.revision++;
  return mutation(next, null, 'La pièce sélectionnée est désormais suivie dans le registre.');
}
export function startBiomaskSortieV2(state: BiomaskCampaignV2, request: BiomaskStartRequestV2): BiomaskCampaignMutationV2 & { flight: BiomaskFlightV2 | null } {
  const refuse = (reason: BiomaskCampaignRefusalV2) => ({ ...mutation(state, reason), flight: null });
  if (!isBiomaskCampaignV2(state)) return refuse('invalid-state');
  if (!object(request) || !id(request.runId) || !id(request.missionId) || !integer(request.expectedRevision) ||
      (request.maskId !== null && !id(request.maskId))) return refuse('invalid-command');
  if (request.ownerCreatedAt !== state.ownerCreatedAt) return refuse('foreign-owner');
  if (state.activeSortie) {
    const flight = state.activeSortie.flight;
    return flight.lease.runId === request.runId && flight.lease.missionId === request.missionId && flight.maskId === request.maskId
      ? { ...mutation(cloneBiomaskCampaignV2(state), null, 'Ce biomask est déjà engagé dans cette sortie.', true), flight: cloneBiomaskFlightV2(flight) }
      : refuse('sortie-active');
  }
  if (request.expectedRevision !== state.revision) return refuse('stale-command');
  if (state.revision >= MAX_COUNTER || state.nextSortieSerial >= MAX_COUNTER) return refuse('counter-exhausted');
  if (state.lastReturn?.report.lease.runId === request.runId) return refuse('foreign-sortie');
  let piece = state.pieces.find(item => item.maskId === request.maskId);
  if (request.maskId !== null && !piece && state.pieces.length >= BIOMASK_CAMPAIGN_RULES_V2.maxPieces) return refuse('piece-capacity');
  let seed: BiomaskLifecycleV1 | null = null;
  if (request.legacyRuntime !== undefined) {
    if (request.legacyRuntime === null) {
      // An explicitly absent old mask is never replaced by a fresh copy.
      if (request.maskId !== null && piece?.disposition === 'carried') return refuse('invalid-report');
    } else {
      seed = typeof request.maskId === 'string' ? normalizeBiomaskLifecycleV1(request.legacyRuntime, request.maskId) : null;
      if (!seed || piece?.disposition === 'lost' || piece && seed.condition > piece.condition) return refuse('invalid-report');
    }
  } else if (request.maskId !== null && piece?.disposition !== 'lost') {
    seed = createBiomaskLifecycleV1(request.maskId, !piece || piece.condition > 0);
    if (seed && piece) seed.condition = piece.condition;
  }
  const next = cloneBiomaskCampaignV2(state);
  if (request.maskId !== null) {
    piece = next.pieces.find(item => item.maskId === request.maskId);
    if (!piece) { piece = { maskId: request.maskId, condition: seed?.condition ?? 100, disposition: seed ? 'carried' : 'lost' }; next.pieces.push(piece); }
    else if (seed) piece.condition = seed.condition;
  }
  const flight: BiomaskFlightV2 = { version: 2, lease: { ownerCreatedAt: state.ownerCreatedAt, serial: state.nextSortieSerial,
    runId: request.runId, missionId: request.missionId }, maskId: request.maskId, seed };
  next.activeSortie = { flight: cloneBiomaskFlightV2(flight), latest: { version: 2, lease: { ...flight.lease }, sequence: 0, runtime: cloneRuntime(seed) } };
  next.nextSortieSerial++; next.revision++;
  return { ...mutation(next, null, seed ? 'Le biomask part avec son intégrité enregistrée.' : 'Cette sortie se fera sans biomask disponible.'), flight: cloneBiomaskFlightV2(flight) };
}
/** Bind a frozen configuration to the campaign-owned physical piece. */
export function attestBiomaskFlightV2(state: BiomaskCampaignV2, rawFlight: unknown): {
  ok: boolean; flight: BiomaskFlightV2 | null; reason: BiomaskCampaignRefusalV2 | null; message: string;
} {
  const ok = isBiomaskCampaignV2(state) && isBiomaskFlightV2(rawFlight, state.ownerCreatedAt) &&
    !!state.activeSortie && same(cloneBiomaskFlightV2(rawFlight), state.activeSortie.flight);
  return { ok, flight: ok ? cloneBiomaskFlightV2(rawFlight as BiomaskFlightV2) : null,
    reason: ok ? null : 'foreign-sortie', message: ok ? '' : biomaskCampaignRefusalTextV2('foreign-sortie') };
}
export function biomaskCheckpointFromRuntimeV2(flight: BiomaskFlightV2, rawRuntime: unknown, sequence: number): BiomaskCheckpointReportV2 | null {
  if (!isBiomaskFlightV2(flight) || !integer(sequence)) return null;
  const runtime = rawRuntime === null ? null : normalizeBiomaskLifecycleV1(rawRuntime, flight.maskId ?? undefined);
  if (rawRuntime !== null && !runtime || !runtimeMatchesFlight(flight, runtime)) return null;
  return { version: 2, lease: { ...flight.lease }, sequence, runtime };
}
export function biomaskReturnFromRuntimeV2(flight: BiomaskFlightV2, rawRuntime: unknown, sequence: number, outcome: BiomaskSortieOutcomeV2): BiomaskSortieReportV2 | null {
  const report = biomaskCheckpointFromRuntimeV2(flight, rawRuntime, sequence);
  return report && (outcome === 'extracted' || outcome === 'abandoned' || outcome === 'failed') ? { ...report, outcome } : null;
}
function reportRefusal(state: BiomaskCampaignV2, report: BiomaskCheckpointReportV2): BiomaskCampaignRefusalV2 | null {
  if (!isBiomaskCheckpointReportV2(report, state.ownerCreatedAt)) return 'invalid-report';
  const active = state.activeSortie;
  if (!active || !sameBiomaskLeaseV2(active.flight.lease, report.lease)) return 'foreign-sortie';
  if (!runtimeMatchesFlight(active.flight, report.runtime) ||
      report.runtime && active.latest.runtime && report.runtime.condition > active.latest.runtime.condition) return 'invalid-report';
  if (report.sequence < active.latest.sequence) return 'stale-report';
  if (report.sequence === active.latest.sequence && !same(cloneRuntime(report.runtime), active.latest.runtime)) return 'stale-report';
  return null;
}
export function recordBiomaskCheckpointV2(state: BiomaskCampaignV2, report: BiomaskCheckpointReportV2): BiomaskCampaignMutationV2 {
  if (!isBiomaskCampaignV2(state)) return mutation(state, 'invalid-state');
  const reason = reportRefusal(state, report);
  if (reason) return mutation(state, reason);
  if (report.sequence === state.activeSortie!.latest.sequence) return mutation(cloneBiomaskCampaignV2(state), null, 'Cet état du biomask est déjà enregistré.', true);
  if (state.revision >= MAX_COUNTER) return mutation(state, 'counter-exhausted');
  const next = cloneBiomaskCampaignV2(state);
  next.activeSortie!.latest = cloneCheckpoint(report);
  if (report.runtime) next.pieces.find(piece => piece.maskId === report.runtime!.maskId)!.condition = report.runtime.condition;
  next.revision++;
  return mutation(next, null, 'L’état physique du biomask est conservé pour la reprise.');
}
export function settleBiomaskSortieV2(state: BiomaskCampaignV2, report: BiomaskSortieReportV2): BiomaskCampaignMutationV2 {
  if (!isBiomaskCampaignV2(state)) return mutation(state, 'invalid-state');
  if (!isBiomaskSortieReportV2(report, state.ownerCreatedAt)) return mutation(state, 'invalid-report');
  if (!state.activeSortie) return state.lastReturn && !state.lastReturn.forfeited && same(state.lastReturn.report, cloneReturn(report))
    ? mutation(cloneBiomaskCampaignV2(state), null, 'Ce retour est déjà enregistré.', true) : mutation(state, 'foreign-sortie');
  const reason = reportRefusal(state, report);
  if (reason) return mutation(state, reason);
  if (state.revision >= MAX_COUNTER) return mutation(state, 'counter-exhausted');
  const next = cloneBiomaskCampaignV2(state);
  if (report.runtime) {
    const piece = next.pieces.find(item => item.maskId === report.runtime!.maskId)!;
    piece.condition = report.runtime.condition;
    piece.disposition = report.runtime.location === 'ground' ? 'lost' : 'carried';
  }
  next.activeSortie = null; next.lastReturn = { report: cloneReturn(report), forfeited: false }; next.revision++;
  return mutation(next, null, report.runtime?.location === 'ground'
    ? 'Le biomask laissé au sol reste perdu après cette sortie.' : 'Le biomask conserve son intégrité au retour.');
}
/** Explicitly close an unreadable hunt using only its last campaign-confirmed
 * state. An unreadable sidecar alone invents neither new damage nor a repair. */
export function abandonBiomaskSortieV2(state: BiomaskCampaignV2, request: {
  lease: BiomaskLeaseV2; expectedRevision: number;
}): BiomaskCampaignMutationV2 {
  if (!isBiomaskCampaignV2(state)) return mutation(state, 'invalid-state');
  if (!object(request) || !isBiomaskLeaseV2(request.lease, state.ownerCreatedAt) || !integer(request.expectedRevision)) return mutation(state, 'invalid-command');
  if (!state.activeSortie) return state.lastReturn?.forfeited && sameBiomaskLeaseV2(state.lastReturn.report.lease, request.lease)
    ? mutation(cloneBiomaskCampaignV2(state), null, 'Cette clôture est déjà enregistrée.', true) : mutation(state, 'foreign-sortie');
  if (request.expectedRevision !== state.revision) return mutation(state, 'stale-command');
  if (!sameBiomaskLeaseV2(state.activeSortie.flight.lease, request.lease)) return mutation(state, 'foreign-sortie');
  const result = settleBiomaskSortieV2(state, { ...cloneCheckpoint(state.activeSortie.latest), outcome: 'abandoned' });
  if (result.ok) result.state.lastReturn!.forfeited = true;
  return result;
}
/** An old V1 sidecar had no campaign flight. Its verified terminal runtime can
 * be adopted and closed in ONE campaign write, without briefly freeing a
 * second mask or resetting pre-existing wear. The host supplies the original
 * sidecar owner/run/configuration, not an arbitrary equipped appearance. */
export function importLegacyBiomaskReturnV2(state: BiomaskCampaignV2, request: {
  ownerCreatedAt: string; runId: string; missionId: string; expectedRevision: number;
  maskId: string | null; runtime: unknown; sequence: number; outcome: BiomaskSortieOutcomeV2;
}): BiomaskCampaignMutationV2 {
  if (!isBiomaskCampaignV2(state)) return mutation(state, 'invalid-state');
  if (!object(request) || !id(request.runId) || !id(request.missionId) || !integer(request.expectedRevision) ||
      !integer(request.sequence) || (request.maskId !== null && !id(request.maskId)) ||
      (request.outcome !== 'extracted' && request.outcome !== 'abandoned' && request.outcome !== 'failed')) return mutation(state, 'invalid-command');
  if (request.ownerCreatedAt !== state.ownerCreatedAt) return mutation(state, 'foreign-owner');
  const runtime = request.runtime === null ? null : typeof request.maskId === 'string'
    ? normalizeBiomaskLifecycleV1(request.runtime, request.maskId) : null;
  if (request.runtime !== null && !runtime) return mutation(state, 'invalid-report');
  const prior = state.lastReturn;
  if (!state.activeSortie && prior?.legacy && prior.report.lease.runId === request.runId &&
      prior.report.lease.missionId === request.missionId && prior.report.sequence === request.sequence &&
      prior.report.outcome === request.outcome && same(prior.report.runtime, runtime))
    return mutation(cloneBiomaskCampaignV2(state), null, 'Ce retour de l’ancienne chasse est déjà enregistré.', true);
  if (state.revision >= MAX_COUNTER - 1) return mutation(state, 'counter-exhausted');
  const started = startBiomaskSortieV2(state, { ownerCreatedAt: request.ownerCreatedAt, runId: request.runId,
    missionId: request.missionId, expectedRevision: request.expectedRevision, maskId: request.maskId, legacyRuntime: runtime });
  if (!started.ok || !started.flight) return mutation(state, started.reason ?? 'invalid-report');
  // An existing active sortie must never be retrofitted or terminally closed
  // through the legacy escape hatch, even when its run happens to match.
  if (started.repeated) return mutation(state, 'sortie-active');
  const report = biomaskReturnFromRuntimeV2(started.flight, runtime, request.sequence, request.outcome);
  if (!report) return mutation(state, 'invalid-report');
  const settled = settleBiomaskSortieV2(started.state, report);
  if (!settled.ok) return mutation(state, settled.reason);
  settled.state.revision = state.revision + 1;
  settled.state.lastReturn!.legacy = true;
  return mutation(settled.state, null, 'L’intégrité réelle du biomask de l’ancienne chasse est conservée.');
}
function workshopQuote(reason: BiomaskCampaignRefusalV2 | null, piece: BiomaskCampaignPieceV2 | null,
  cost = 0, after: BiomaskCampaignPieceV2 | null = piece, message = '', repeated = false): BiomaskWorkshopQuoteV2 {
  return { ok: reason === null, reason, message: reason ? biomaskCampaignRefusalTextV2(reason) : message, cost,
    conditionBefore: piece?.condition ?? null, conditionAfter: after?.condition ?? null,
    dispositionBefore: piece?.disposition ?? null, dispositionAfter: after?.disposition ?? null, repeated };
}
export function quoteBiomaskWorkshopV2(state: BiomaskCampaignV2, command: BiomaskWorkshopCommandV2,
  context: BiomaskWorkshopContextV2, clanMarks: number): BiomaskWorkshopQuoteV2 {
  if (!isBiomaskCampaignV2(state)) return workshopQuote('invalid-state', null);
  if (!commandValid(command) || !object(context)) return workshopQuote('invalid-command', null);
  const piece = biomaskCampaignPieceV2(state, command.maskId);
  if (context.ownerCreatedAt !== state.ownerCreatedAt) return workshopQuote('foreign-owner', piece);
  if (!integer(clanMarks, 0, Number.MAX_SAFE_INTEGER)) return workshopQuote('invalid-balance', piece);
  if (state.lastWorkshop?.revision === state.revision && same(state.lastWorkshop.command, command))
    return workshopQuote(null, piece, 0, piece, 'Cette intervention est déjà enregistrée.', true);
  if (command.expectedRevision !== state.revision) return workshopQuote('stale-command', piece);
  if (context.kind !== 'ship-armory' && context.kind !== 'homeworld-forge') return workshopQuote('not-at-workshop', piece);
  if (context.inInteractionRange !== true) return workshopQuote('too-far', piece);
  if (context.active !== true || context.accessible !== true || context.paused !== false) return workshopQuote('suspended', piece);
  if (state.activeSortie || context.huntActive !== false) return workshopQuote('sortie-active', piece);
  if (!piece) return workshopQuote('not-owned', null);
  if (state.revision >= MAX_COUNTER) return workshopQuote('counter-exhausted', piece);
  if (command.type === 'repair' && piece.disposition === 'lost') return workshopQuote('mask-lost', piece);
  if (command.type === 'repair' && piece.condition === 100) return workshopQuote('no-repair-needed', piece);
  if (command.type === 'restore' && piece.disposition !== 'lost') return workshopQuote('not-lost', piece);
  const cost = command.type === 'restore' ? BIOMASK_CAMPAIGN_RULES_V2.restoreCost
    : Math.ceil((100 - piece.condition) / BIOMASK_CAMPAIGN_RULES_V2.damagePerMark);
  const after = { ...piece, disposition: 'carried' as const, condition: command.type === 'repair' ? 100 : piece.condition };
  return workshopQuote(clanMarks < cost ? 'insufficient-clan-marks' : null, piece, cost, after,
    command.type === 'repair' ? `Réparation complète : ${cost} marque(s) de clan.`
      : `Reconstitution de l’équipement perdu : ${cost} marques de clan. L’intégrité reste à ${piece.condition}/100.`);
}
export function applyBiomaskWorkshopV2(state: BiomaskCampaignV2, command: BiomaskWorkshopCommandV2,
  context: BiomaskWorkshopContextV2, clanMarks: number): BiomaskWorkshopResultV2 {
  const quote = quoteBiomaskWorkshopV2(state, command, context, clanMarks);
  if (!quote.ok || quote.repeated) return { ...quote, state, clanMarks };
  const next = cloneBiomaskCampaignV2(state);
  const piece = next.pieces.find(item => item.maskId === command.maskId)!;
  piece.condition = quote.conditionAfter!; piece.disposition = quote.dispositionAfter!; next.revision++;
  next.lastWorkshop = { revision: next.revision, command: { ...command }, cost: quote.cost,
    conditionBefore: quote.conditionBefore!, conditionAfter: piece.condition,
    dispositionBefore: quote.dispositionBefore!, dispositionAfter: piece.disposition,
    location: context.kind as BiomaskWorkshopReceiptV2['location'] };
  return { ...quote, state: next, clanMarks: clanMarks - quote.cost };
}

/** Replay the one permitted ledger transition. A higher revision alone must
 * not authorize healed, duplicated or silently restored pieces. */
export function isBiomaskCampaignSuccessorV2(previous: unknown, requested: unknown, ownerCreatedAt: string): boolean {
  if (previous === undefined) return requested === undefined || isBiomaskCampaignV2(requested, ownerCreatedAt);
  const before = restoreBiomaskCampaignV2(previous, ownerCreatedAt);
  const after = restoreBiomaskCampaignV2(requested, ownerCreatedAt);
  if (!before || !after) return false;
  if (same(before, after)) return true;
  if (after.revision !== before.revision + 1) return false;
  let candidate: BiomaskCampaignMutationV2 | null = null;
  if (!before.activeSortie && after.activeSortie) {
    const flight = after.activeSortie.flight;
    candidate = startBiomaskSortieV2(before, { ownerCreatedAt, runId: flight.lease.runId, missionId: flight.lease.missionId,
      expectedRevision: before.revision, maskId: flight.maskId,
      ...(flight.seed === null && flight.maskId !== null && !before.pieces.some(piece => piece.maskId === flight.maskId)
        ? { legacyRuntime: null } : flight.seed ? { legacyRuntime: flight.seed } : {}) });
  } else if (before.activeSortie && after.activeSortie) {
    candidate = recordBiomaskCheckpointV2(before, after.activeSortie.latest);
  } else if (before.activeSortie && !after.activeSortie && after.lastReturn) {
    candidate = after.lastReturn.forfeited
      ? abandonBiomaskSortieV2(before, { lease: after.lastReturn.report.lease, expectedRevision: before.revision })
      : settleBiomaskSortieV2(before, after.lastReturn.report);
  } else if (!before.activeSortie && !after.activeSortie) {
    const added = after.pieces.filter(piece => !before.pieces.some(item => item.maskId === piece.maskId));
    if (after.lastReturn?.legacy && after.nextSortieSerial === before.nextSortieSerial + 1) {
      const report = after.lastReturn.report;
      candidate = importLegacyBiomaskReturnV2(before, { ownerCreatedAt, expectedRevision: before.revision,
        runId: report.lease.runId, missionId: report.lease.missionId, maskId: report.runtime?.maskId ?? added[0]?.maskId ?? null,
        runtime: report.runtime, sequence: report.sequence, outcome: report.outcome });
    } else if (added.length === 1) candidate = registerBiomaskPieceV2(before, { ownerCreatedAt, expectedRevision: before.revision, maskId: added[0].maskId });
    else if (after.lastWorkshop?.revision === after.revision) {
      const applied = applyBiomaskWorkshopV2(before, after.lastWorkshop.command, { ownerCreatedAt,
        kind: after.lastWorkshop.location, inInteractionRange: true, huntActive: false, active: true, accessible: true, paused: false }, Number.MAX_SAFE_INTEGER);
      candidate = { ...applied, repeated: applied.repeated };
    }
  }
  return !!candidate?.ok && same(candidate.state, after);
}
/** The save owner checks this debit in the SAME write as the repaired ledger. */
export function biomaskNewWorkshopCostV2(previous: unknown, requested: unknown, ownerCreatedAt: string): number | null {
  if (!isBiomaskCampaignSuccessorV2(previous, requested, ownerCreatedAt)) return null;
  const before = restoreBiomaskCampaignV2(previous, ownerCreatedAt);
  const after = restoreBiomaskCampaignV2(requested, ownerCreatedAt);
  return before && after && after.revision > before.revision && after.lastWorkshop?.revision === after.revision
    ? after.lastWorkshop.cost : null;
}
