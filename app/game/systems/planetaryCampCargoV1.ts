/** Regional supplies. The ship case, the carried manifest and each camp own
 * different doses. A confirmed camp reload alone opens a stored dose and adds
 * one charge to the matching native tool; sealed transport stays independent.
 * V2 also stores Medicomp charges taken from the native player. Their initial
 * armour allocation still belongs to each departure, not to a finite ship stock.
 * Every returned SaveGame is a draft until the campaign writer confirms it. */
import type { SaveGame, MissionResult, GearId, ArmorId, UpgradeLevel, DifficultyId } from '../types';
import { ARMOR_BY_ID } from '../data';
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { effectiveArmorStats, effectiveGearStats, resolveDifficultyTuning } from './arsenal';
import { FIELD_SUPPLY_IDS_V3, isFieldSupplyIdV3, restoreFieldSupplyV3,
  type FieldSupplyAmountsV3, type FieldSupplyIdV3, type FieldSupplyV3 } from './fieldSupplyV3';
import { buildPlanetaryExpeditionLevelV3, checkpointPlanetaryExpeditionV3, isPlanetaryExpeditionsSuccessorV3,
  normalizePlanetaryExpeditionsV3, settlePlanetaryExpeditionV3,
  type PlanetaryExpeditionsV3 } from './planetaryExpeditionV3';
import { buildPlanetaryExpeditionLevelV4, checkpointPlanetaryExpeditionV4, isPlanetaryExpeditionsSuccessorV4,
  normalizePlanetaryExpeditionsV4, settlePlanetaryExpeditionV4,
  type PlanetaryExpeditionsV4 } from './planetaryExpeditionV4';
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

export type PlanetaryCampCargoCommandV1 =
  | { runId: string; expectedRevision: number; direction: 'deposit' | 'withdraw' | 'reload'; gearId: FieldSupplyIdV3; quantity: number }
  | { runId: string; expectedRevision: number; direction: 'deposit' | 'reload'; gearId: 'medicomp'; quantity: 1 };
/** Both medical directions change the native player, unlike sealed Wolf transport. */
export function planetaryCampCommandChangesNativeV1(command: PlanetaryCampCargoCommandV1): boolean {
  return command.direction === 'reload' || command.gearId === 'medicomp' && command.direction === 'deposit';
}
export interface PlanetaryCampCargoStoreV1 {
  bodyId: string; regionId: string; supplies: FieldSupplyAmountsV3;
  /** Required in V2, absent in V1. Readers never infer charges during migration. */
  medicomps?: number;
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
  version: 1 | 2; ownerCreatedAt: string; revision: number;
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
export interface PlanetaryCampReloadAccessV1 {
  allowed: boolean; reason: string;
  charges: FieldSupplyAmountsV3; maxCharges: FieldSupplyAmountsV3; reloadLimits: FieldSupplyAmountsV3;
  reasons: Record<FieldSupplyIdV3, string>; slotIndexes: Record<FieldSupplyIdV3, 0 | 1 | null>;
}
export interface PlanetaryCampMedicalAccessV1 {
  allowed: boolean; reason: string; charges: number; maxCharges: number; stored: number;
  depositLimit: 0 | 1; reloadLimit: 0 | 1; depositReason: string; reloadReason: string;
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
    !id(raw.runId) || !integer(raw.expectedRevision)) return null;
  if (raw.gearId === 'medicomp') return (raw.direction === 'deposit' || raw.direction === 'reload') && raw.quantity === 1
    ? { runId: raw.runId, expectedRevision: raw.expectedRevision, direction: raw.direction, gearId: 'medicomp', quantity: 1 } : null;
  if (!['deposit', 'withdraw', 'reload'].includes(String(raw.direction)) ||
    !isFieldSupplyIdV3(raw.gearId) || !integer(raw.quantity, 1, PLANETARY_CAMP_CARGO_CAPACITY_V1) ||
    raw.direction === 'reload' && raw.quantity !== 1) return null;
  return { runId: raw.runId, expectedRevision: raw.expectedRevision, direction: raw.direction as PlanetaryCampCargoCommandV1['direction'],
    gearId: raw.gearId, quantity: raw.quantity };
}
export function readPlanetaryCampCargoV1(raw: unknown, ownerCreatedAt: string): PlanetaryCampCargoV1 | null {
  if (!id(ownerCreatedAt)) return null;
  if (raw === undefined) return { version: 1, ownerCreatedAt, revision: 0, camps: {}, active: null, lastOperation: null };
  if (!isBoundedJsonValue(raw) || !record(raw) || !keys(raw, ['version', 'ownerCreatedAt', 'revision', 'camps', 'active', 'lastOperation']) ||
    (raw.version !== 1 && raw.version !== 2) || raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.revision) ||
    raw.version === 2 && raw.revision === 0 || !record(raw.camps) || Object.keys(raw.camps).length > 120) return null;
  const camps: PlanetaryCampCargoV1['camps'] = {};
  for (const [regionId, value] of Object.entries(raw.camps)) {
    if (!record(value) || !keys(value, raw.version === 2 ? ['bodyId', 'regionId', 'supplies', 'medicomps'] : ['bodyId', 'regionId', 'supplies']) || value.regionId !== regionId ||
      typeof value.bodyId !== 'string' || !planetaryRegionV2(value.bodyId, regionId)) return null;
    const supplies = amounts(value.supplies); if (!supplies) return null;
    if (raw.version === 2 && (!integer(value.medicomps, 0, PLANETARY_CAMP_CARGO_CAPACITY_V1) ||
      total(supplies) + value.medicomps > PLANETARY_CAMP_CARGO_CAPACITY_V1)) return null;
    camps[regionId] = { bodyId: value.bodyId, regionId, supplies, ...(raw.version === 2 ? { medicomps: value.medicomps as number } : {}) };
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
      if (!keys(op, ['kind', 'revision', 'command']) || !command || command.gearId === 'medicomp' && raw.version !== 2 || !active || command.runId !== active.runId ||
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
  return { version: raw.version, ownerCreatedAt, revision: raw.revision, camps, active, lastOperation };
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
type CampJournalV1 = PlanetaryExpeditionsV3 | PlanetaryExpeditionsV4;
/** Read the declared contract. An active V3 scene never acquires V4 contacts. */
const campJournalV1 = (raw: unknown, owner: string): CampJournalV1 | null => record(raw) && raw.version === 4
  ? normalizePlanetaryExpeditionsV4(raw, owner) : normalizePlanetaryExpeditionsV3(raw, owner);
const campReturnEncounterV1 = (journal: CampJournalV1) => {
  const receipt = journal.lastReturn;
  return receipt ? 'planetaryEncounterReportV4' in receipt ? receipt.planetaryEncounterReportV4
    : receipt.planetaryEncounterReportV3 : null;
};
function sameIdentity(cargo: PlanetaryCampCargoFlightV1, journal: CampJournalV1): boolean {
  return !!journal.active && cargo.runId === journal.active.runId && cargo.bodyId === journal.active.bodyId && cargo.regionId === journal.active.regionId;
}

/** Defensive pre-normalization check. Absence preserves every legacy sortie. */
export function validatePlanetaryCampCargoSaveV1(raw: unknown): boolean {
  if (!record(raw)) return false;
  if (raw.planetaryCampCargoV1 === undefined) return true;
  if (!id(raw.createdAt)) return false;
  const cargo = readPlanetaryCampCargoV1(raw.planetaryCampCargoV1, raw.createdAt), context = supplyContext(raw);
  const journal = campJournalV1(raw.planetaryExpeditionsV1, raw.createdAt);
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
  const returnEncounter = campReturnEncounterV1(journal);
  if (cargo.lastOperation?.kind === 'return' && (journal.lastReturn?.runId !== cargo.lastOperation.runId ||
    journal.lastReturn.outcome !== cargo.lastOperation.outcome ||
    returnEncounter?.bodyId !== cargo.lastOperation.bodyId ||
    returnEncounter.regionId !== cargo.lastOperation.regionId)) return false;
  return true;
}

const change = (save: PlanetaryCampCargoSaveV1, accepted: boolean, message: string, repeated = false): PlanetaryCampCargoChangeV1 =>
  ({ accepted, save, message, repeated });
function withCargo(save: PlanetaryCampCargoSaveV1, cargo: PlanetaryCampCargoV1,
  journal = save.planetaryExpeditionsV1, stock = save.fieldSupplyV3): PlanetaryCampCargoSaveV1 {
  return { ...save, planetaryExpeditionsV1: journal, planetaryCampCargoV1: cargo, ...(stock ? { fieldSupplyV3: stock } : {}) };
}

export function preparePlanetaryCampCargoDepartureV1(save: PlanetaryCampCargoSaveV1, startedJournal: CampJournalV1,
  selection: FieldSupplyAmountsV3 = emptyPlanetaryCampCargoAmountsV1()): PlanetaryCampCargoChangeV1 {
  const refuse = (message: string) => change(save, false, message);
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), chosen = amounts(selection, true), context = supplyContext(save);
  const next = campJournalV1(startedJournal, save.createdAt);
  if (!validatePlanetaryCampCargoSaveV1(save) || !cargo || !chosen || !context || !next?.active ||
    !(next.version === 4 ? isPlanetaryExpeditionsSuccessorV4 : isPlanetaryExpeditionsSuccessorV3)(
      save.planetaryExpeditionsV1, next, save.createdAt)) return refuse('Le manifeste de transport ou le départ est invalide.');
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
  const journal = campJournalV1(save.planetaryExpeditionsV1, save.createdAt)!, a = journal.active!;
  const level = a.encounterVersion === 4 ? buildPlanetaryExpeditionLevelV4(a) : buildPlanetaryExpeditionLevelV3(a);
  const camp = level?.authoredScene?.objectives.find(o => o.id.endsWith('-camp'));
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
  const context = supplyContext(save)!, free = Math.max(0,
    PLANETARY_CAMP_CARGO_CAPACITY_V1 - total(base.stored) - (cargo?.camps[active.regionId]?.medicomps ?? 0));
  for (const k of FIELD_SUPPLY_IDS_V3) {
    base.depositLimits[k] = Math.min(base.carried[k], free);
    base.withdrawLimits[k] = context.stock && context.stock.revision < MAX_REVISION && context.unlocked.includes(k)
      ? Math.min(base.stored[k], Math.max(0, context.capacities[k] - context.stock.supplies[k] - base.carried[k])) : 0;
  }
  return { ...base, allowed: true, reason: 'Dépôt local accessible. Les doses restent scellées pendant le transport.' };
}

/** Shared native hand/weapon exclusions; neither service advances an operation. */
function campNativeManipulationBusyV1(point: Record<string, unknown>, player: Record<string, unknown>): boolean {
  const field = record(point.fieldGadgetsV1) ? point.fieldGadgetsV1 : null;
  const rites = record(point.huntRites) ? point.huntRites : null;
  const mechanics = record(player.weaponMechanics) ? player.weaponMechanics : null;
  const models = mechanics && record(mechanics.models) ? Object.values(mechanics.models) : [];
  return point.fieldSupplyFlightV3 !== undefined || field?.operation != null ||
    rites?.operation != null || rites?.carryingCorpseId != null || point.trophyExtracting === true ||
    record(point.trophyVictory) && point.trophyVictory.complete !== true ||
    player.medicompTreatment != null || player.aiming === true || Number(player.weaponChargeSeconds) > 0 ||
    Number(player.weaponCooldown) > 0 || Number(player.attackFlash) > 0 || Number(player.meleeCooldown) > 0 ||
    Number(player.wristCannonFirePoseSeconds ?? 0) > 0 ||
    record(player.melee) && (player.melee.phase !== 'idle' || player.melee.defensePhase !== 'neutral') ||
    models.some(model => record(model) && Number(model.reloadRemainingSeconds) > 0) ||
    record(point.dropShip) && ['boarding', 'departure', 'complete'].includes(String(point.dropShip.phase));
}

/** The native host opens this service only while genuinely paused. Pause is
 * not a serialized checkpoint field: this read-only quote checks the physical
 * location and the recorded hands/weapon operations without inventing a flag. */
export function planetaryCampReloadAccessV1(save: PlanetaryCampCargoSaveV1): PlanetaryCampReloadAccessV1 {
  const access = planetaryCampCargoAccessV1(save);
  const base: PlanetaryCampReloadAccessV1 = { allowed: false, reason: access.reason,
    charges: emptyPlanetaryCampCargoAmountsV1(), maxCharges: emptyPlanetaryCampCargoAmountsV1(),
    reloadLimits: emptyPlanetaryCampCargoAmountsV1(),
    reasons: { 'wolf-trace-syringe': access.reason, 'wolf-cleaner': access.reason },
    slotIndexes: { 'wolf-trace-syringe': null, 'wolf-cleaner': null } };
  if (!access.allowed) return base;
  const journal = campJournalV1(save.planetaryExpeditionsV1, save.createdAt);
  const point = journal?.active?.checkpoint?.snapshot.checkpoint;
  if (!record(point) || !record(point.player) || !record(point.arsenal) || !Array.isArray(point.arsenal.slots)) return base;
  const player = point.player, arsenal = point.arsenal, slots = point.arsenal.slots;
  const busy = campNativeManipulationBusyV1(point, player);
  const reason = busy ? 'Termine la manipulation, le soin ou la récupération de ton arme avant de recharger au camp.'
    : 'Une dose du dépôt recharge une fois l’outil porté, après confirmation de la sauvegarde.';
  base.allowed = !busy; base.reason = reason;
  const context = supplyContext(save)!;
  for (const gearId of FIELD_SUPPLY_IDS_V3) {
    const index = slots.findIndex(slot => record(slot) && slot.gearId === gearId);
    const slot = index === 0 || index === 1 ? slots[index] : null;
    const equipped = record(slot) && slot.slotIndex === index && save.loadout?.gearIds[index] === gearId &&
      context.unlocked.includes(gearId) && arsenal.difficultyId === save.settings.difficultyId &&
      slot.upgradeLevel === save.inventory.gearUpgrades[gearId] && slot.maxCharges === context.capacities[gearId] &&
      integer(slot.charges, 0, context.capacities[gearId]);
    if (equipped) {
      base.slotIndexes[gearId] = index as 0 | 1;
      base.charges[gearId] = slot.charges as number;
      base.maxCharges[gearId] = slot.maxCharges as number;
    }
    const itemReason = busy ? reason : !equipped ? 'Cet outil Wolf doit être débloqué et porté dans son emplacement actuel.'
      : base.charges[gearId] >= base.maxCharges[gearId] ? 'Cet outil possède déjà toutes ses charges.'
      : Number(slot.cooldownRemainingSeconds) > 0 ? 'Attends la fin de récupération de cet outil avant de le recharger.'
      : access.stored[gearId] < 1 ? 'Aucune dose de cet outil dans le dépôt. Dépose d’abord une dose scellée.'
      : save.planetaryCampCargoV1!.revision >= MAX_REVISION - 1 ? 'Le registre réserve sa dernière écriture au retour de cette sortie.'
      : 'Ouvrir une dose du dépôt pour ajouter une charge à cet outil.';
    base.reasons[gearId] = itemReason;
    if (!busy && equipped && base.charges[gearId] < base.maxCharges[gearId] && slot.cooldownRemainingSeconds === 0 &&
      access.stored[gearId] > 0 && save.planetaryCampCargoV1!.revision < MAX_REVISION - 1) base.reloadLimits[gearId] = 1;
  }
  return base;
}

/** A Medicomp charge stays either in the native player or in one region. The
 * armour/difficulty allocation at each new departure remains the native rule;
 * this reserve does not introduce a finite stock aboard the ship. */
export function planetaryCampMedicalAccessV1(save: PlanetaryCampCargoSaveV1): PlanetaryCampMedicalAccessV1 {
  const access = planetaryCampCargoAccessV1(save);
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt);
  const base: PlanetaryCampMedicalAccessV1 = { allowed: false, reason: access.reason,
    charges: 0, maxCharges: 0, stored: access.regionId ? cargo?.camps[access.regionId]?.medicomps ?? 0 : 0,
    depositLimit: 0, reloadLimit: 0, depositReason: access.reason, reloadReason: access.reason };
  const refuse = (reason: string): PlanetaryCampMedicalAccessV1 => ({ ...base, reason, depositReason: reason, reloadReason: reason });
  if (!access.allowed) return base;
  const point = campJournalV1(save.planetaryExpeditionsV1, save.createdAt)?.active?.checkpoint?.snapshot.checkpoint;
  const armorId = save.loadout?.armorId;
  const armorLevel = save.inventory?.armorUpgrades?.[armorId];
  if (!record(point) || !record(point.player) || !record(point.arsenal) || !Object.hasOwn(ARMOR_BY_ID, armorId) ||
    !Array.isArray(save.inventory?.unlockedArmorIds) || !save.inventory.unlockedArmorIds.includes(armorId) ||
    !integer(armorLevel, 0, 2) || point.arsenal.difficultyId !== save.settings.difficultyId)
    return refuse('Le Medicomp ne correspond pas à l’armure et à la difficulté de cette sortie.');
  const player = point.player, armor = effectiveArmorStats(armorId as ArmorId, armorLevel as UpgradeLevel);
  const maximum = Math.max(0, armor.medicompCharges + resolveDifficultyTuning(save.settings.difficultyId).medicompModifier);
  if (!integer(player.medicomps, 0, maximum) || player.maxHealth !== armor.maxHealth ||
    typeof player.healCooldown !== 'number' || !Number.isFinite(player.healCooldown) || player.healCooldown < 0)
    return refuse('Les charges du Medicomp ne correspondent pas à sa capacité de départ.');
  base.charges = player.medicomps; base.maxCharges = maximum;
  if (campNativeManipulationBusyV1(point, player))
    return refuse('Termine le soin, la manipulation ou la récupération de ton arme avant de gérer le Medicomp.');
  if (player.healCooldown > 0) return refuse('Attends la fin de récupération du Medicomp avant de gérer ses charges.');
  if (!cargo || cargo.revision >= MAX_REVISION - 1)
    return refuse('Le registre réserve sa dernière écriture au retour de cette sortie.');
  const free = PLANETARY_CAMP_CARGO_CAPACITY_V1 - total(access.stored) - base.stored;
  base.allowed = true;
  base.reason = 'Une charge reste soit dans ton Medicomp, soit dans la réserve de cette région.';
  base.depositReason = base.charges < 1 ? 'Aucune charge du Medicomp portée à déposer.'
    : free < 1 ? 'Les six places du dépôt sont occupées par les doses Wolf et les charges de Medicomp.'
    : 'Déposer une charge du Medicomp porté pour un prochain passage dans cette région.';
  base.reloadReason = base.charges >= maximum ? 'Le Medicomp possède déjà toutes ses charges.'
    : base.stored < 1 ? 'Aucune charge de Medicomp dans ce dépôt. Dépose-en une lors d’un passage.'
    : 'Reprendre une charge du dépôt dans le Medicomp porté.';
  if (base.charges > 0 && free > 0) base.depositLimit = 1;
  if (base.charges < maximum && base.stored > 0) base.reloadLimit = 1;
  return base;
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
  if (command.gearId === 'medicomp') {
    const medical = planetaryCampMedicalAccessV1(save), deposit = command.direction === 'deposit';
    if (!medical.allowed || (deposit ? medical.depositLimit : medical.reloadLimit) !== 1)
      return refuse(deposit ? medical.depositReason : medical.reloadReason);
    const journal = campJournalV1(save.planetaryExpeditionsV1, save.createdAt)!;
    const previous = journal.active!.checkpoint!, snapshot = structuredClone(previous.snapshot);
    const point = snapshot.checkpoint as JsonObject, player = point.player as JsonObject;
    player.medicomps = medical.charges + (deposit ? -1 : 1);
    snapshot.checksum = activeHuntSnapshotChecksum(JSON.stringify(point));
    const checkpointed = (journal.version === 4 ? checkpointPlanetaryExpeditionV4 : checkpointPlanetaryExpeditionV3)(
      journal, save.createdAt, command.runId, { ...previous, snapshot });
    if (!checkpointed.accepted || !checkpointed.state) return refuse('Le transfert médical ne correspond pas au point de reprise de cette sortie.');
    // The first medical transfer upgrades all existing depots with zero medical
    // charges. Only this operation's native debit can populate its own region.
    const camps = Object.fromEntries(Object.entries(cargo.camps).map(([regionId, store]) =>
      [regionId, { ...store, medicomps: store.medicomps ?? 0 }]));
    const flight = cargo.active, revision = cargo.revision + 1;
    camps[flight.regionId] = { bodyId: flight.bodyId, regionId: flight.regionId, supplies: { ...access.stored },
      medicomps: medical.stored + (deposit ? 1 : -1) };
    const candidate = withCargo(save, { ...cargo, version: 2, revision, camps,
      lastOperation: { kind: 'transfer', revision, command } }, checkpointed.state);
    return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true, deposit
      ? 'Une charge retirée du Medicomp et conservée dans ce camp.'
      : 'Une charge retirée du dépôt et rendue au Medicomp porté.') : refuse('Le transfert médical ne respecte pas le registre du camp.');
  }
  if (command.direction === 'reload') {
    const reload = planetaryCampReloadAccessV1(save), slotIndex = reload.slotIndexes[command.gearId];
    if (!reload.allowed || reload.reloadLimits[command.gearId] !== 1 || slotIndex === null)
      return refuse(reload.reasons[command.gearId]);
    const journal = campJournalV1(save.planetaryExpeditionsV1, save.createdAt)!;
    const previous = journal.active!.checkpoint!, snapshot = structuredClone(previous.snapshot);
    const point = snapshot.checkpoint as JsonObject, arsenal = point.arsenal as JsonObject;
    const slot = (arsenal.slots as JsonObject[])[slotIndex];
    slot.charges = reload.charges[command.gearId] + 1;
    snapshot.checksum = activeHuntSnapshotChecksum(JSON.stringify(point));
    const checkpointed = (journal.version === 4 ? checkpointPlanetaryExpeditionV4 : checkpointPlanetaryExpeditionV3)(
      journal, save.createdAt, command.runId, { ...previous, snapshot });
    if (!checkpointed.accepted || !checkpointed.state) return refuse('La recharge ne correspond pas au point de reprise de cette sortie.');
    const flight = cargo.active, stored = { ...access.stored, [command.gearId]: access.stored[command.gearId] - 1 };
    const revision = cargo.revision + 1;
    const candidate = withCargo(save, { ...cargo, revision, camps: { ...cargo.camps, [flight.regionId]: {
      bodyId: flight.bodyId, regionId: flight.regionId, supplies: stored,
      ...(cargo.version === 2 ? { medicomps: cargo.camps[flight.regionId]?.medicomps ?? 0 } : {}) } },
      lastOperation: { kind: 'transfer', revision, command } }, checkpointed.state);
    return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true,
      'Une dose du dépôt consommée ; une charge ajoutée à l’outil porté.') : refuse('La recharge ne respecte pas le registre du camp.');
  }
  const limit = command.direction === 'deposit' ? access.depositLimits[command.gearId] : access.withdrawLimits[command.gearId];
  if (command.quantity > limit) return refuse(command.direction === 'deposit'
    ? 'Le chargement ou la place dans le dépôt est insuffisant.' : 'Le stock local ou la place réservée pour le retour à bord est insuffisant.');
  const flight = cargo.active, stored = { ...access.stored }, carried = { ...flight.carried };
  const delta = command.direction === 'deposit' ? command.quantity : -command.quantity;
  stored[command.gearId] += delta; carried[command.gearId] -= delta;
  const revision = cargo.revision + 1;
  const candidate = withCargo(save, { ...cargo, revision, camps: { ...cargo.camps, [flight.regionId]: {
    bodyId: flight.bodyId, regionId: flight.regionId, supplies: stored,
    ...(cargo.version === 2 ? { medicomps: cargo.camps[flight.regionId]?.medicomps ?? 0 } : {}) } }, active: { ...flight, carried },
    lastOperation: { kind: 'transfer', revision, command } });
  return validatePlanetaryCampCargoSaveV1(candidate) ? change(candidate, true,
    command.direction === 'deposit' ? 'Doses scellées déposées dans ce camp.' : 'Doses scellées reprises pour le retour à bord.')
    : refuse('Le transfert ne respecte pas les capacités du manifeste.');
}

export function settlePlanetaryCampCargoV1(save: PlanetaryCampCargoSaveV1, settledJournal: CampJournalV1,
  result: unknown): PlanetaryCampCargoChangeV1 {
  const refuse = (message: string) => change(save, false, message);
  // Old active sorties never acquire a new cargo contract at their return.
  if (save.planetaryCampCargoV1 === undefined) {
    const active = save.planetaryExpeditionsV1?.active;
    if (!active) return refuse('Aucune ancienne reconnaissance ne correspond à ce retour.');
    const legacy = (save.planetaryExpeditionsV1?.version === 4 ? settlePlanetaryExpeditionV4 : settlePlanetaryExpeditionV3)(
      save.planetaryExpeditionsV1, save.createdAt, active.runId, result);
    return legacy.accepted && equal(legacy.state, settledJournal)
      ? change({ ...save, planetaryExpeditionsV1: settledJournal }, true, 'Retour de l’ancienne reconnaissance conservé.')
      : refuse('Le retour de l’ancienne reconnaissance est invalide.');
  }
  const cargo = readPlanetaryCampCargoV1(save.planetaryCampCargoV1, save.createdAt), context = supplyContext(save);
  if (!cargo || !context || !validatePlanetaryCampCargoSaveV1(save)) return refuse('Le manifeste de retour est invalide.');
  if (!cargo.active) {
    const descriptors = record(result) ? Object.getOwnPropertyDescriptors(result) : {};
    const encounterKey = settledJournal.lastReturn && 'planetaryEncounterReportV4' in settledJournal.lastReturn
      ? 'planetaryEncounterReportV4' : 'planetaryEncounterReportV3';
    const sameResult = settledJournal.lastReturn &&
      ['missionId', 'outcome', 'elapsedSeconds', 'completedObjectiveIds', encounterKey].every(k =>
        descriptors[k] && 'value' in descriptors[k] && isBoundedJsonValue(descriptors[k].value) &&
        equal(descriptors[k].value, (settledJournal.lastReturn as unknown as Record<string, unknown>)[k]));
    return cargo.lastOperation?.kind === 'return' && equal(save.planetaryExpeditionsV1, settledJournal) && sameResult
      ? change(save, true, 'Ce retour de chargement est déjà enregistré.', true) : refuse('Aucun chargement ne correspond à ce retour.');
  }
  const flight = cargo.active;
  const settled = (save.planetaryExpeditionsV1?.version === 4 ? settlePlanetaryExpeditionV4 : settlePlanetaryExpeditionV3)(
    save.planetaryExpeditionsV1, save.createdAt, flight.runId, result);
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
  if (equal(previous.planetaryCampCargoV1, next.planetaryCampCargoV1)) {
    if (!before.active) return true;
    if (!equal(previous.fieldSupplyV3, next.fieldSupplyV3)) return false;
    // A native checkpoint may spend charges. Replenishing a Wolf tool or a
    // Medicomp requires the joint depot receipt below; otherwise a later
    // checkpoint could mint a recharge without consuming its stored source.
    const oldPoint = previous.planetaryExpeditionsV1?.active?.checkpoint?.snapshot.checkpoint;
    const newPoint = next.planetaryExpeditionsV1?.active?.checkpoint?.snapshot.checkpoint;
    if (!oldPoint && record(newPoint)) {
      // The first checkpoint may already include a spent charge or an active
      // treatment. Its upper bound still comes from the previous departure,
      // never from equipment or difficulty supplied by this candidate.
      const armorId = previous.loadout?.armorId;
      const armorLevel = previous.inventory?.armorUpgrades?.[armorId] ?? 0;
      if (!record(newPoint.player) || !Object.hasOwn(ARMOR_BY_ID, armorId) || !integer(armorLevel, 0, 2)) return false;
      const maximum = Math.max(0, effectiveArmorStats(armorId, armorLevel as UpgradeLevel).medicompCharges +
        resolveDifficultyTuning(previous.settings.difficultyId).medicompModifier);
      if (!integer(newPoint.player.medicomps, 0, maximum)) return false;
    }
    if (record(oldPoint) && record(newPoint) && record(oldPoint.player) && record(newPoint.player) &&
      Number(newPoint.player.medicomps) > Number(oldPoint.player.medicomps)) return false;
    if (record(oldPoint) && record(newPoint) && record(oldPoint.arsenal) && record(newPoint.arsenal) &&
      Array.isArray(oldPoint.arsenal.slots) && Array.isArray(newPoint.arsenal.slots)) {
      const oldSlots = oldPoint.arsenal.slots;
      if (newPoint.arsenal.slots.some(slot => {
        if (!record(slot) || !isFieldSupplyIdV3(slot.gearId)) return false;
        const old = oldSlots.find(candidate => record(candidate) && candidate.gearId === slot.gearId);
        return !record(old) || slot.slotIndex !== old.slotIndex || slot.maxCharges !== old.maxCharges ||
          Number(slot.charges) > Number(old.charges);
      })) return false;
    }
    return true;
  }
  if (after.revision !== before.revision + 1 || !after.lastOperation) return false;
  const same = (r: PlanetaryCampCargoChangeV1) => r.accepted && equal(r.save.planetaryCampCargoV1, next.planetaryCampCargoV1) &&
    equal(r.save.fieldSupplyV3, next.fieldSupplyV3) && equal(r.save.planetaryExpeditionsV1, next.planetaryExpeditionsV1);
  const op = after.lastOperation;
  if (op.kind === 'departure') return (next.planetaryExpeditionsV1?.version === 3 || next.planetaryExpeditionsV1?.version === 4) &&
    same(preparePlanetaryCampCargoDepartureV1(previous, next.planetaryExpeditionsV1, op.selection));
  if (op.kind === 'transfer') return (!planetaryCampCommandChangesNativeV1(op.command) ||
    equal(previous.inventory, next.inventory) && equal(previous.loadout, next.loadout) &&
    previous.settings.difficultyId === next.settings.difficultyId) && same(transferPlanetaryCampCargoV1(previous, op.command));
  return (next.planetaryExpeditionsV1?.version === 3 || next.planetaryExpeditionsV1?.version === 4) && next.planetaryExpeditionsV1.lastReturn !== null &&
    same(settlePlanetaryCampCargoV1(previous, next.planetaryExpeditionsV1, next.planetaryExpeditionsV1.lastReturn));
}
