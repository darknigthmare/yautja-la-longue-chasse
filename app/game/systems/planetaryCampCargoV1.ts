/** Sealed regional cargo. The ship case, the carried manifest and each camp
 * own different doses. None of these transfers changes native arsenal charges.
 * Every returned SaveGame is a draft until the campaign writer confirms it. */
import type { SaveGame, MissionResult, GearId, UpgradeLevel, DifficultyId } from '../types';
import { isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { effectiveGearStats } from './arsenal';
import { FIELD_SUPPLY_IDS_V3, isFieldSupplyIdV3, restoreFieldSupplyV3,
  type FieldSupplyAmountsV3, type FieldSupplyIdV3, type FieldSupplyV3 } from './fieldSupplyV3';
import { buildPlanetaryExpeditionLevelV3, isPlanetaryExpeditionsSuccessorV3,
  normalizePlanetaryExpeditionsV3, settlePlanetaryExpeditionV3,
  type PlanetaryExpeditionsV3 } from './planetaryExpeditionV3';
import { planetaryRegionV2 } from './planetaryRegionsV2';
import { huntInsertionLineOfSight } from './huntInsertion';

export const PLANETARY_CAMP_CARGO_CAPACITY_V1 = 6;
export const PLANETARY_CAMP_CARGO_REACH_V1 = 64;
export const PLANETARY_CAMP_CARGO_IDS_V1 = FIELD_SUPPLY_IDS_V3;
export const PLANETARY_CAMP_CARGO_LABELS_V1: Readonly<Record<FieldSupplyIdV3, string>> = Object.freeze({
  'wolf-trace-syringe': 'Doses de traçage', 'wolf-cleaner': 'Doses de dissolvant',
});
const MAX_REVISION = 1_000_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(k => Object.hasOwn(v, k));
const integer = (v: unknown, min = 0, max = MAX_REVISION): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
const id = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 240 && v.trim() === v && !/[\u0000-\u001f\u007f]/.test(v);
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
export const emptyPlanetaryCampCargoAmountsV1 = (): FieldSupplyAmountsV3 => ({ 'wolf-trace-syringe': 0, 'wolf-cleaner': 0 });
const total = (a: FieldSupplyAmountsV3) => FIELD_SUPPLY_IDS_V3.reduce((n, k) => n + a[k], 0);
const absoluteCapacity = (gearId: FieldSupplyIdV3) => effectiveGearStats(gearId, 2, 'hunter').maxCharges;

export interface PlanetaryCampCargoCommandV1 {
  runId: string; expectedRevision: number; direction: 'deposit' | 'withdraw'; gearId: FieldSupplyIdV3; quantity: number;
}
export interface PlanetaryCampCargoStoreV1 {
  bodyId: string; regionId: string; supplies: FieldSupplyAmountsV3;
}
export interface PlanetaryCampCargoFlightV1 {
  runId: string; bodyId: string; regionId: string;
  loaded: FieldSupplyAmountsV3; carried: FieldSupplyAmountsV3;
}
export type PlanetaryCampCargoOperationV1 =
  | { kind: 'departure'; revision: number; runId: string; bodyId: string; regionId: string; selection: FieldSupplyAmountsV3 }
  | { kind: 'transfer'; revision: number; command: PlanetaryCampCargoCommandV1 }
  | { kind: 'return'; revision: number; runId: string; bodyId: string; regionId: string;
      outcome: MissionResult['outcome']; carried: FieldSupplyAmountsV3 };
export interface PlanetaryCampCargoV1 {
  version: 1; ownerCreatedAt: string; revision: number;
  camps: Record<string, PlanetaryCampCargoStoreV1>;
  active: PlanetaryCampCargoFlightV1 | null;
  lastOperation: PlanetaryCampCargoOperationV1 | null;
}
export type PlanetaryCampCargoSaveV1 = SaveGame & { planetaryCampCargoV1?: PlanetaryCampCargoV1 };
export interface PlanetaryCampCargoChangeV1 {
  accepted: boolean; save: PlanetaryCampCargoSaveV1; message: string; repeated: boolean;
}
export interface PlanetaryCampCargoAccessV1 {
  allowed: boolean; reason: string; bodyId: string | null; regionId: string | null; runId: string | null;
  revision: number; carried: FieldSupplyAmountsV3; stored: FieldSupplyAmountsV3;
  depositLimits: FieldSupplyAmountsV3; withdrawLimits: FieldSupplyAmountsV3;
  capacity: number; position: { x: number; y: number } | null;
}

function amounts(raw: unknown, carried = false): FieldSupplyAmountsV3 | null {
  if (!record(raw) || !keys(raw, FIELD_SUPPLY_IDS_V3) || FIELD_SUPPLY_IDS_V3.some(k =>
    !integer(raw[k], 0, carried ? absoluteCapacity(k) : PLANETARY_CAMP_CARGO_CAPACITY_V1))) return null;
  const parsed = { 'wolf-trace-syringe': raw['wolf-trace-syringe'] as number, 'wolf-cleaner': raw['wolf-cleaner'] as number };
  return !carried && total(parsed) > PLANETARY_CAMP_CARGO_CAPACITY_V1 ? null : parsed;
}
function flightIdentity(raw: Record<string, unknown>): boolean {
  return id(raw.runId) && id(raw.bodyId) && id(raw.regionId) && !!planetaryRegionV2(raw.bodyId, raw.regionId);
}
function readCommand(raw: unknown): PlanetaryCampCargoCommandV1 | null {
  if (!record(raw) || !keys(raw, ['runId', 'expectedRevision', 'direction', 'gearId', 'quantity']) ||
    !id(raw.runId) || !integer(raw.expectedRevision) || !['deposit', 'withdraw'].includes(String(raw.direction)) ||
    !isFieldSupplyIdV3(raw.gearId) || !integer(raw.quantity, 1, PLANETARY_CAMP_CARGO_CAPACITY_V1)) return null;
  return { runId: raw.runId, expectedRevision: raw.expectedRevision, direction: raw.direction as 'deposit' | 'withdraw',
    gearId: raw.gearId, quantity: raw.quantity };
}
export function readPlanetaryCampCargoV1(raw: unknown, ownerCreatedAt: string): PlanetaryCampCargoV1 | null {
  if (!id(ownerCreatedAt)) return null;
  if (raw === undefined) return { version: 1, ownerCreatedAt, revision: 0, camps: {}, active: null, lastOperation: null };
  if (!isBoundedJsonValue(raw) || !record(raw) || !keys(raw, ['version', 'ownerCreatedAt', 'revision', 'camps', 'active', 'lastOperation']) ||
    raw.version !== 1 || raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.revision) || !record(raw.camps) || Object.keys(raw.camps).length > 120) return null;
  const camps: PlanetaryCampCargoV1['camps'] = {};
  for (const [regionId, value] of Object.entries(raw.camps)) {
    if (!record(value) || !keys(value, ['bodyId', 'regionId', 'supplies']) || value.regionId !== regionId ||
      typeof value.bodyId !== 'string' || !planetaryRegionV2(value.bodyId, regionId)) return null;
    const supplies = amounts(value.supplies); if (!supplies) return null;
    camps[regionId] = { bodyId: value.bodyId, regionId, supplies };
  }
  let active: PlanetaryCampCargoFlightV1 | null = null;
  if (raw.active !== null) {
    const a = raw.active;
    if (!record(a) || !keys(a, ['runId', 'bodyId', 'regionId', 'loaded', 'carried']) || !flightIdentity(a)) return null;
    const loaded = amounts(a.loaded, true), carried = amounts(a.carried, true);
    if (!loaded || !carried) return null;
    active = { runId: a.runId as string, bodyId: a.bodyId as string, regionId: a.regionId as string, loaded, carried };
  }
  let lastOperation: PlanetaryCampCargoOperationV1 | null = null;
  const op = raw.lastOperation;
  if (op !== null) {
    if (!record(op) || op.revision !== raw.revision || !integer(op.revision, 1)) return null;
    if (op.kind === 'departure') {
      if (!keys(op, ['kind', 'revision', 'runId', 'bodyId', 'regionId', 'selection']) || !flightIdentity(op)) return null;
      const selection = amounts(op.selection, true);
      if (!selection || !active || active.runId !== op.runId || active.bodyId !== op.bodyId || active.regionId !== op.regionId ||
        !equal(active.loaded, selection) || !equal(active.carried, selection)) return null;
      lastOperation = { kind: 'departure', revision: op.revision, runId: active.runId, bodyId: active.bodyId, regionId: active.regionId, selection };
    } else if (op.kind === 'transfer') {
      const command = readCommand(op.command);
      if (!keys(op, ['kind', 'revision', 'command']) || !command || !active || command.runId !== active.runId ||
        command.expectedRevision !== op.revision - 1) return null;
      lastOperation = { kind: 'transfer', revision: op.revision, command };
    } else if (op.kind === 'return') {
      if (!keys(op, ['kind', 'revision', 'runId', 'bodyId', 'regionId', 'outcome', 'carried']) || !flightIdentity(op) || active ||
        !['success', 'abandoned', 'failed'].includes(String(op.outcome))) return null;
      const carried = amounts(op.carried, true); if (!carried) return null;
      lastOperation = { kind: 'return', revision: op.revision, runId: op.runId as string, bodyId: op.bodyId as string,
        regionId: op.regionId as string, outcome: op.outcome as MissionResult['outcome'], carried };
    } else return null;
  }
  if (raw.revision === 0 ? lastOperation !== null || active !== null || Object.keys(camps).length > 0 : lastOperation === null) return null;
  return { version: 1, ownerCreatedAt, revision: raw.revision, camps, active, lastOperation };
}

interface SupplyContext { stock: FieldSupplyV3 | null; capacities: FieldSupplyAmountsV3; unlocked: readonly string[] }
function supplyContext(save: unknown): SupplyContext | null {
  if (!record(save) || !id(save.createdAt) || !record(save.inventory) || !Array.isArray(save.inventory.unlockedGearIds) ||
    !save.inventory.unlockedGearIds.every(v => typeof v === 'string') || !record(save.inventory.gearUpgrades) || !record(save.settings) ||
    !['young-blood', 'hunter', 'elite', 'elder'].includes(String(save.settings.difficultyId))) return null;
  const upgrades = save.inventory.gearUpgrades;
  if (FIELD_SUPPLY_IDS_V3.some(k => !integer(upgrades[k], 0, 2))) return null;
  const stock = save.fieldSupplyV3 === undefined ? null : restoreFieldSupplyV3(save.fieldSupplyV3, save.createdAt);
  if (save.fieldSupplyV3 !== undefined && !stock) return null;
  const capacities = emptyPlanetaryCampCargoAmountsV1();
  for (const k of FIELD_SUPPLY_IDS_V3) capacities[k] = effectiveGearStats(k as GearId,
    save.inventory.gearUpgrades[k] as UpgradeLevel, save.settings.difficultyId as DifficultyId).maxCharges;
  return { stock, capacities, unlocked: save.inventory.unlockedGearIds as string[] };
}
function sameIdentity(cargo: PlanetaryCampCargoFlightV1, journal: PlanetaryExpeditionsV3): boolean {
  return !!journal.active && cargo.runId === journal.active.runId && cargo.bodyId === journal.active.bodyId && cargo.regionId === journal.active.regionId;
}

/** Defensive pre-normalization check. Absence preserves every legacy sortie. */
export function validatePlanetaryCampCargoSaveV1(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (raw.planetaryCampCargoV1 === undefined) return true;
  if (!id(raw.createdAt)) return false;
  const cargo = readPlanetaryCampCargoV1(raw.planetaryCampCargoV1, raw.createdAt), context = supplyContext(raw);
  const journal = normalizePlanetaryExpeditionsV3(raw.planetaryExpeditionsV1, raw.createdAt);
  if (!cargo || !context || !journal) return false;
  for (const store of Object.values(cargo.camps)) {
    if (!journal.bodies[store.bodyId]?.regions[store.regionId]?.campEstablished ||
      FIELD_SUPPLY_IDS_V3.some(k => store.supplies[k] > 0 && !context.unlocked.includes(k))) return false;
  }
  if (cargo.active) {
    if (!sameIdentity(cargo.active, journal) || cargo.revision >= MAX_REVISION || context.stock?.activeSortie ||
      total(cargo.active.carried) > 0 && context.stock?.revision === MAX_REVISION ||
      FIELD_SUPPLY_IDS_V3.some(k => cargo.active!.carried[k] + (context.stock?.supplies[k] ?? 0) > context.capacities[k] ||
        cargo.active!.carried[k] > 0 && !context.unlocked.includes(k))) return false;
  } else if (journal.active) return false;
  if (!context.stock && (Object.values(cargo.camps).some(s => total(s.supplies) > 0) || total(cargo.active?.carried ?? emptyPlanetaryCampCargoAmountsV1()) > 0)) return false;
  if (cargo.lastOperation?.kind === 'return' && (journal.lastReturn?.runId !== cargo.lastOperation.runId ||
    journal.lastReturn.outcome !== cargo.lastOperation.outcome ||
    journal.lastReturn.planetaryEncounterReportV3.bodyId !== cargo.lastOperation.bodyId ||
    journal.lastReturn.planetaryEncounterReportV3.regionId !== cargo.lastOperation.regionId)) return false;
  return true;
}

const change = (save: PlanetaryCampCargoSaveV1, accepted: boolean, message: string, repeated = false): PlanetaryCampCargoChangeV1 =>
  ({ accepted, save, message, repeated });
function withCargo(save: PlanetaryCampCargoSaveV1, cargo: PlanetaryCampCargoV1,
  journal = save.planetaryExpeditionsV1, stock = save.fieldSupplyV3): PlanetaryCampCargoSaveV1 {
  return { ...save, planetaryExpeditionsV1: journal, planetaryCampCargoV1: cargo, ...(stock ? { fieldSupplyV3: stock } : {}) };
}

export function preparePlanetaryCampCargoDepartureV1(save: PlanetaryCampCargoSaveV1, startedJournal: PlanetaryExpeditionsV3,
  selection: FieldSupplyAmountsV3 = emptyPlanetaryCampCargoAmountsV1()): PlanetaryCampCargoChangeV1 {
  const refuse = (message: string) => change(save, false, message);
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), chosen = amounts(selection, true), context = supplyContext(save);
  const next = normalizePlanetaryExpeditionsV3(startedJournal, save.createdAt);
  if (!validatePlanetaryCampCargoSaveV1(save) || !cargo || !chosen || !context || !next?.active ||
    !isPlanetaryExpeditionsSuccessorV3(save.planetaryExpeditionsV1, next, save.createdAt)) return refuse('Le manifeste de transport ou le départ est invalide.');
  if (cargo.active) return sameIdentity(cargo.active, next) && equal(cargo.active.loaded, chosen) && equal(save.planetaryExpeditionsV1, next)
    ? change(save, true, 'Ce même chargement est déjà enregistré.', true) : refuse('Une autre sortie possède déjà ce chargement.');
  if (save.planetaryExpeditionsV1?.active) return refuse('Cette ancienne sortie garde son équipement jusqu’à son retour.');
  // Keep the terminal receipt and, when needed, the return credit writable.
  if (cargo.revision >= MAX_REVISION - 1 || total(chosen) > 0 && context.stock && context.stock.revision >= MAX_REVISION - 1)
    return refuse('Le registre a atteint sa limite de suivi.');
  if (context.stock?.activeSortie) return refuse('Une chasse utilise déjà la mallette de terrain.');
  if (FIELD_SUPPLY_IDS_V3.some(k => chosen[k] > 0 && (!context.stock || !context.unlocked.includes(k) || chosen[k] > context.stock.supplies[k])))
    return refuse('Prépare ces doses dans la mallette du vaisseau avant de les emporter.');
  const stock = context.stock && total(chosen) > 0 ? { ...context.stock, revision: context.stock.revision + 1,
    supplies: Object.fromEntries(FIELD_SUPPLY_IDS_V3.map(k => [k, context.stock!.supplies[k] - chosen[k]])) as FieldSupplyAmountsV3 } : context.stock;
  const a = next.active, revision = cargo.revision + 1;
  const candidate = withCargo(save, { ...cargo, revision,
    active: { runId: a.runId, bodyId: a.bodyId, regionId: a.regionId, loaded: { ...chosen }, carried: { ...chosen } },
    lastOperation: { kind: 'departure', revision, runId: a.runId, bodyId: a.bodyId, regionId: a.regionId, selection: { ...chosen } } }, next, stock ?? undefined);
  return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true, 'Chargement scellé réservé pour cette reconnaissance.')
    : refuse('Le chargement dépasserait la capacité de retour à bord.');
}

export function planetaryCampCargoAccessV1(save: PlanetaryCampCargoSaveV1): PlanetaryCampCargoAccessV1 {
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), active = cargo?.active;
  const base: PlanetaryCampCargoAccessV1 = { allowed: false, reason: 'Cette sortie ne transporte pas de manifeste de camp.',
    bodyId: active?.bodyId ?? null, regionId: active?.regionId ?? null, runId: active?.runId ?? null, revision: cargo?.revision ?? 0,
    carried: active ? { ...active.carried } : emptyPlanetaryCampCargoAmountsV1(),
    stored: active && cargo?.camps[active.regionId] ? { ...cargo.camps[active.regionId].supplies } : emptyPlanetaryCampCargoAmountsV1(),
    depositLimits: emptyPlanetaryCampCargoAmountsV1(), withdrawLimits: emptyPlanetaryCampCargoAmountsV1(),
    capacity: PLANETARY_CAMP_CARGO_CAPACITY_V1, position: null };
  const refuse = (reason: string) => ({ ...base, reason });
  if (!save.planetaryCampCargoV1 || !active) return base;
  if (!validatePlanetaryCampCargoSaveV1(save)) return refuse('Le manifeste du camp est invalide ; son contenu reste conservé.');
  const journal = normalizePlanetaryExpeditionsV3(save.planetaryExpeditionsV1, save.createdAt)!, a = journal.active!;
  const level = buildPlanetaryExpeditionLevelV3(a), camp = level?.authoredScene?.objectives.find(o => o.id.endsWith('-camp'));
  const site = camp?.sites[0]; if (!site || !camp) return refuse('Le camp de cette région est indisponible.');
  base.position = { x: site.x, y: site.y };
  if (!journal.bodies[a.bodyId]?.regions[a.regionId]?.campEstablished) return refuse('Installe un kit dans cet abri avant d’y déposer du matériel.');
  const point = a.checkpoint?.snapshot.checkpoint as JsonObject | undefined;
  if (!point || !Array.isArray(point.completedObjectives) || !point.completedObjectives.includes(camp.id))
    return refuse('Rejoins et vérifie le camp, puis enregistre ta position.');
  const p = point.player;
  if (!record(p) || Number(p.health) <= 0 || p.grounded !== true || p.climbing === true ||
    Math.abs(Number(p.y) + Number(p.height) - site.y) > 24 || Math.abs(Number(p.x) + Number(p.width) / 2 - site.x) > PLANETARY_CAMP_CARGO_REACH_V1)
    return refuse('Approche-toi de l’abri sur le même appui pour accéder au dépôt.');
  const from = { x: Number(p.x) + Number(p.width) / 2, y: Number(p.y) + Number(p.height) * .55 };
  const to = { x: site.x, y: site.y - Number(p.height) * .45 };
  if (!huntInsertionLineOfSight(from, to, level!.world)) return refuse('Un obstacle sépare le chasseur du dépôt.');
  const context = supplyContext(save)!, free = Math.max(0, PLANETARY_CAMP_CARGO_CAPACITY_V1 - total(base.stored));
  for (const k of FIELD_SUPPLY_IDS_V3) {
    base.depositLimits[k] = Math.min(base.carried[k], free);
    base.withdrawLimits[k] = context.stock && context.stock.revision < MAX_REVISION && context.unlocked.includes(k)
      ? Math.min(base.stored[k], Math.max(0, context.capacities[k] - context.stock.supplies[k] - base.carried[k])) : 0;
  }
  return { ...base, allowed: true, reason: 'Dépôt local accessible. Les doses restent scellées pendant le transport.' };
}

export function transferPlanetaryCampCargoV1(save: PlanetaryCampCargoSaveV1, request: PlanetaryCampCargoCommandV1): PlanetaryCampCargoChangeV1 {
  const refuse = (message: string) => change(save, false, message);
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), command = readCommand(request);
  if (!cargo?.active || !command || !validatePlanetaryCampCargoSaveV1(save)) return refuse('Le transfert ne correspond pas à un manifeste valide.');
  if (cargo.lastOperation?.kind === 'transfer' && equal(cargo.lastOperation.command, command))
    return change(save, true, 'Ce transfert est déjà enregistré.', true);
  if (command.runId !== cargo.active.runId) return refuse('Ce transfert appartient à une autre reconnaissance.');
  if (command.expectedRevision !== cargo.revision) return refuse('Le stock a changé ; relis le dépôt avant de réessayer.');
  if (cargo.revision >= MAX_REVISION - 1) return refuse('Le registre réserve sa dernière écriture au retour de cette sortie.');
  const access = planetaryCampCargoAccessV1(save); if (!access.allowed) return refuse(access.reason);
  const limit = command.direction === 'deposit' ? access.depositLimits[command.gearId] : access.withdrawLimits[command.gearId];
  if (command.quantity > limit) return refuse(command.direction === 'deposit'
    ? 'Le chargement ou la place dans le dépôt est insuffisant.' : 'Le stock local ou la place réservée pour le retour à bord est insuffisant.');
  const flight = cargo.active, stored = { ...access.stored }, carried = { ...flight.carried };
  const delta = command.direction === 'deposit' ? command.quantity : -command.quantity;
  stored[command.gearId] += delta; carried[command.gearId] -= delta;
  const revision = cargo.revision + 1;
  const candidate = withCargo(save, { ...cargo, revision, camps: { ...cargo.camps, [flight.regionId]: {
    bodyId: flight.bodyId, regionId: flight.regionId, supplies: stored } }, active: { ...flight, carried },
    lastOperation: { kind: 'transfer', revision, command } });
  return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true,
    command.direction === 'deposit' ? 'Doses scellées déposées dans ce camp.' : 'Doses scellées reprises pour le retour à bord.')
    : refuse('Le transfert ne respecte pas les capacités du manifeste.');
}

export function settlePlanetaryCampCargoV1(save: PlanetaryCampCargoSaveV1, settledJournal: PlanetaryExpeditionsV3,
  result: unknown): PlanetaryCampCargoChangeV1 {
  const refuse = (message: string) => change(save, false, message);
  // Old active sorties never acquire a new cargo contract at their return.
  if (save.planetaryCampCargoV1 === undefined) {
    const active = save.planetaryExpeditionsV1?.active;
    if (!active) return refuse('Aucune ancienne reconnaissance ne correspond à ce retour.');
    const legacy = settlePlanetaryExpeditionV3(save.planetaryExpeditionsV1, save.createdAt, active.runId, result);
    return legacy.accepted && equal(legacy.state, settledJournal)
      ? change({ ...save, planetaryExpeditionsV1: settledJournal }, true, 'Retour de l’ancienne reconnaissance conservé.')
      : refuse('Le retour de l’ancienne reconnaissance est invalide.');
  }
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), context = supplyContext(save);
  if (!cargo || !context || !validatePlanetaryCampCargoSaveV1(save)) return refuse('Le manifeste de retour est invalide.');
  if (!cargo.active) {
    const descriptors = record(result) ? Object.getOwnPropertyDescriptors(result) : {};
    const sameResult = settledJournal.lastReturn &&
      ['missionId', 'outcome', 'elapsedSeconds', 'completedObjectiveIds', 'planetaryEncounterReportV3'].every(k =>
        descriptors[k] && 'value' in descriptors[k] && isBoundedJsonValue(descriptors[k].value) &&
        equal(descriptors[k].value, (settledJournal.lastReturn as unknown as Record<string, unknown>)[k]));
    return cargo.lastOperation?.kind === 'return' && equal(save.planetaryExpeditionsV1, settledJournal) && sameResult
      ? change(save, true, 'Ce retour de chargement est déjà enregistré.', true) : refuse('Aucun chargement ne correspond à ce retour.');
  }
  const flight = cargo.active;
  const settled = settlePlanetaryExpeditionV3(save.planetaryExpeditionsV1, save.createdAt, flight.runId, result);
  if (!settled.accepted || !equal(settled.state, settledJournal) || !settled.state.lastReturn || settled.state.active)
    return refuse('Le chargement attend le résultat confirmé de sa propre reconnaissance.');
  const outcome = settled.state.lastReturn.outcome, returned = outcome === 'success' ? total(flight.carried) : 0;
  if (cargo.revision >= MAX_REVISION || returned > 0 && context.stock && context.stock.revision >= MAX_REVISION)
    return refuse('Le registre a atteint sa limite de suivi.');
  if (returned && (!context.stock || context.stock.activeSortie || FIELD_SUPPLY_IDS_V3.some(k =>
    context.stock!.supplies[k] + flight.carried[k] > context.capacities[k]))) return refuse('La mallette ne peut pas recevoir ce chargement.');
  const stock = context.stock && returned ? { ...context.stock, revision: context.stock.revision + 1,
    supplies: Object.fromEntries(FIELD_SUPPLY_IDS_V3.map(k => [k, context.stock!.supplies[k] + flight.carried[k]])) as FieldSupplyAmountsV3 } : context.stock;
  const revision = cargo.revision + 1;
  const candidate = withCargo(save, { ...cargo, revision, active: null, lastOperation: { kind: 'return', revision,
    runId: flight.runId, bodyId: flight.bodyId, regionId: flight.regionId, outcome, carried: { ...flight.carried } } }, settled.state, stock ?? undefined);
  return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true, outcome === 'success'
    ? 'Chargement scellé reçu une seule fois dans la mallette du vaisseau.'
    : 'Chargement emporté perdu ; les doses laissées dans les camps sont conservées.') : refuse('Le registre du retour ne peut pas être confirmé.');
}

/** The ordinary writer verifies the joint ownership delta. Explicit archive
 * replacement has its existing separate authorization boundary. */
export function keepsPlanetaryCampCargoV1(previous: PlanetaryCampCargoSaveV1, next: PlanetaryCampCargoSaveV1): boolean {
  if (previous.planetaryCampCargoV1 === undefined && next.planetaryCampCargoV1 === undefined) return true;
  if (previous.createdAt !== next.createdAt || next.planetaryCampCargoV1 === undefined ||
    !validatePlanetaryCampCargoSaveV1(previous) || !validatePlanetaryCampCargoSaveV1(next)) return false;
  const before = readPlanetaryCampCargoV1(previous.planetaryCampCargoV1, previous.createdAt)!, after = readPlanetaryCampCargoV1(next.planetaryCampCargoV1, next.createdAt)!;
  if (equal(previous.planetaryCampCargoV1, next.planetaryCampCargoV1))
    return !before.active || equal(previous.fieldSupplyV3, next.fieldSupplyV3);
  if (after.revision !== before.revision + 1 || !after.lastOperation) return false;
  const same = (r: PlanetaryCampCargoChangeV1) => r.accepted && equal(r.save.planetaryCampCargoV1, next.planetaryCampCargoV1) &&
    equal(r.save.fieldSupplyV3, next.fieldSupplyV3) && equal(r.save.planetaryExpeditionsV1, next.planetaryExpeditionsV1);
  const op = after.lastOperation;
  if (op.kind === 'departure') return next.planetaryExpeditionsV1?.version === 3 &&
    same(preparePlanetaryCampCargoDepartureV1(previous, next.planetaryExpeditionsV1, op.selection));
  if (op.kind === 'transfer') return same(transferPlanetaryCampCargoV1(previous, op.command));
  return next.planetaryExpeditionsV1?.version === 3 && next.planetaryExpeditionsV1.lastReturn !== null &&
    same(settlePlanetaryCampCargoV1(previous, next.planetaryExpeditionsV1, next.planetaryExpeditionsV1.lastReturn));
}
