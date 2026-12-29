/** Additive regional encounters on unchanged V2 terrain and logistics.
 * Each native body supplies its own observation and damage; contacts award no
 * currency, trophy or cache. Active V1/V2/V3 scenes are never migrated. */
import type { MissionDefinition, MissionResult } from '../types';
import type { HuntCustomLevelV1 } from './huntCustomLevelV1';
import { isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { planetaryExpeditionMissionV1,
  readPlanetarySurfaceConditionsV1, type PlanetaryExpeditionCheckpointV1, type PlanetaryExpeditionDepartureV1 } from './planetaryExpeditionV1';
import { buildPlanetaryExpeditionLevelV2 } from './planetaryExpeditionV2';
import type { PlanetaryReturnReceiptV3 } from './planetaryExpeditionV3';
import { initialPlanetaryFaunaV4, readPlanetaryFaunaProgressV4, readPlanetaryFaunaDepartureV4, planetaryFaunaActorsV4,
  readPlanetaryEncounterReportV4, planetaryFaunaProgressFromReportV4, PLANETARY_FAUNA_RATIO_EPSILON_V4,
  type PlanetaryFaunaProgressV4, type PlanetaryFaunaAtDepartureV4, type PlanetaryEncounterReportV4, type PlanetarySceneIdentityV4 } from './planetaryFaunaV4';
import { planetaryRegionV2, planetaryRegionsV2, planetaryRegionSiteV2 } from './planetaryRegionsV2';
import type { PlanetarySurfaceConditionsV1 } from './planetaryOrbitV1';

export interface PlanetaryRegionProgressV4 {
  regionId: string; visited: boolean; discoveredSiteIds: string[]; completedRouteIds: ('low' | 'high')[];
  contacts: PlanetaryFaunaProgressV4[];
  campEstablished: boolean; visits: number; extractions: number; environmentSeconds: number; lastOutcome: MissionResult['outcome'];
}
export interface PlanetaryExpeditionBodyV4 {
  bodyId: string; regions: Record<string, PlanetaryRegionProgressV4>; claimedCacheRegionIds: string[];
}
export interface PlanetaryExpeditionActiveV4 {
  encounterVersion: 4; encountersAtDeparture: readonly PlanetaryFaunaAtDepartureV4[];
  runId: string; bodyId: string; regionId: string; routeId: 'low' | 'high'; sequence: number;
  insertionSiteId: 'landing' | 'camp'; allocatedCampKit: boolean;
  campEstablishedAtDeparture: boolean; cacheAvailableAtDeparture: boolean; environmentSecondsAtDeparture: number;
  elapsedGameMsAtDeparture: number; surfaceConditionsAtDeparture: PlanetarySurfaceConditionsV1 | null;
  checkpoint: PlanetaryExpeditionCheckpointV1 | null;
}
export interface PlanetaryExpeditionsV4 {
  version: 4; lastReturn: PlanetaryReturnReceiptV3 | PlanetaryReturnReceiptV4 | null; ownerCreatedAt: string; nextSequence: number; bodies: Record<string, PlanetaryExpeditionBodyV4>;
  active: PlanetaryExpeditionActiveV4 | null; settledRunIds: string[];
}
export interface PlanetaryReturnReceiptV4 {
  runId: string; missionId: MissionDefinition['id']; outcome: MissionResult['outcome']; elapsedSeconds: number;
  completedObjectiveIds: string[]; planetaryEncounterReportV4: PlanetaryEncounterReportV4;
}
export interface PlanetaryDepartureCommandV4 {
  bodyId: string; regionId: string; routeId: 'low' | 'high'; insertionSiteId?: 'landing' | 'camp'; allocateCampKit?: boolean;
}
export type PlanetaryExpeditionChangeV4 = { accepted: true; state: PlanetaryExpeditionsV4; message: string }
  | { accepted: false; state: PlanetaryExpeditionsV4 | null; message: string };
const MAX = 1_000_000, MAX_TIME = 31_557_600_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, list: readonly string[]) => Object.keys(v).length === list.length && list.every(k => Object.hasOwn(v, k));
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => finite(v, min, max) && Number.isSafeInteger(v);
const ownerValid = (v: unknown): v is string => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 160;
const strings = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length && new Set(v).size === v.length && v.every(x => typeof x === 'string' && allowed.includes(x));
const hash = (s: string) => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return n >>> 0; };
const token = (owner: string, sequence: number, body: string, index: number, route: string) => `px4-${hash(owner).toString(36)}-${sequence}-${body}-r${index}-${route}`;
const suffixes = ['insertion', 'camp', 'entry', 'low-evidence', 'high-evidence', 'landmark', 'cache', 'exit', 'return', 'extraction'];
const site = planetaryRegionSiteV2;
const objectiveId = (a: PlanetaryExpeditionActiveV4, suffix: string) => `exp4-${a.regionId}-${a.routeId}-${suffix}`;
export function planetaryRegionProgressV4(body: PlanetaryExpeditionBodyV4 | undefined | null, regionId: string): PlanetaryRegionProgressV4 {
  const stored = body?.regions[regionId];
  return stored ? structuredClone(stored) : { regionId, visited: false, discoveredSiteIds: [], completedRouteIds: [], campEstablished: false,
    visits: 0, extractions: 0, environmentSeconds: 0, lastOutcome: 'abandoned', contacts: initialPlanetaryFaunaV4(regionId.replace(/-region-[123]$/, ''), regionId) };
}
function emptyBody(bodyId: string): PlanetaryExpeditionBodyV4 {
  return { bodyId, regions: Object.fromEntries(planetaryRegionsV2(bodyId).map(r => [r.id, planetaryRegionProgressV4(undefined, r.id)])), claimedCacheRegionIds: [] };
}
export function emptyPlanetaryExpeditionsV4(ownerCreatedAt: string): PlanetaryExpeditionsV4 {
  if (!ownerValid(ownerCreatedAt)) throw new RangeError('Propriétaire du journal invalide.');
  return { version: 4, lastReturn: null, ownerCreatedAt, nextSequence: 1, bodies: {}, active: null, settledRunIds: [] };
}
export function planetaryLogisticsV4(state: PlanetaryExpeditionsV4, bodyId: string) {
  const body = state.bodies[bodyId], earned = body?.claimedCacheRegionIds.length ?? 0;
  const established = Object.values(body?.regions ?? {}).filter(r => r.campEstablished).length;
  const a = state.active;
  const reserved = a?.bodyId === bodyId && a.allocatedCampKit && !body?.regions[a.regionId]?.campEstablished ? 1 : 0;
  return { earned, established, reserved, available: earned - established - reserved, capacity: 3 as const };
}
export function planetaryRegionAvailableV4(body: PlanetaryExpeditionBodyV4 | undefined, regionId: string): boolean {
  const bodyId = regionId.replace(/-region-[123]$/, ''), region = planetaryRegionV2(bodyId, regionId);
  return !!region && (!region.prerequisiteRegionId || (body?.regions[region.prerequisiteRegionId]?.extractions ?? 0) > 0);
}

/** The immutable departure is the whole level key. Installing a camp during a
 * run cannot silently rebuild the level underneath its saved actor. */
export function planetaryExpeditionIdentityV4(active: PlanetaryExpeditionActiveV4): PlanetarySceneIdentityV4 {
  return { version: 4, runId: active.runId, bodyId: active.bodyId, regionId: active.regionId, routeId: active.routeId };
}
export function buildPlanetaryExpeditionLevelV4(a: PlanetaryExpeditionActiveV4): HuntCustomLevelV1 | null {
  if (!record(a) || a.encounterVersion !== 4) return null;
  const departure = readPlanetaryFaunaDepartureV4(a.encountersAtDeparture, a.bodyId, a.regionId);
  const base = buildPlanetaryExpeditionLevelV2(a);
  if (!departure || !base?.authoredScene) return null;
  // Reuse the frozen V2 geometry without changing its generator or fingerprints.
  // Only V4 identities and the additive ordered roster are new.
  const level = JSON.parse(JSON.stringify(base, (_key, value: unknown) => typeof value === 'string' && value.startsWith('exp2-')
    ? 'exp4-' + value.slice(5) : value)) as HuntCustomLevelV1;
  const actors = planetaryFaunaActorsV4(a.bodyId, a.regionId, level, departure);
  if (!actors) return null;
  level.authoredScene = { ...level.authoredScene!, actors };
  return level;
}

export function planetaryExpeditionMissionV4(active: PlanetaryExpeditionActiveV4, baseMission: MissionDefinition): MissionDefinition | null {
  const region = planetaryRegionV2(active.bodyId, active.regionId), level = buildPlanetaryExpeditionLevelV4(active);
  const base = planetaryExpeditionMissionV1(active.bodyId, active.routeId, baseMission);
  if (!region || !level?.authoredScene || !base) return null;
  return { ...base, subtitle: region.name, briefing: `${region.description} Relever, récupérer la cache si elle est encore présente, puis revenir à la navette.`,
    objectives: [...level.authoredScene.objectives.map(o => ({ id: o.id, label: o.label, description: o.instruction,
      kind: o.action === 'scan' ? 'scan' as const : 'recover' as const, required: true, targetCount: 1, honorBonus: 0 })),
      { id: level.authoredScene.extractionObjectiveId, label: 'Embarquer réellement', description: 'Rapporter le relevé et la cache à la navette.', kind: 'extract', required: true, targetCount: 1, honorBonus: 0 }] };
}

function readBody(raw: unknown, bodyId: string): PlanetaryExpeditionBodyV4 | null {
  const definitions = planetaryRegionsV2(bodyId), ids = definitions.map(r => r.id);
  if (!definitions.length || !record(raw) || !keys(raw, ['bodyId', 'regions', 'claimedCacheRegionIds']) || raw.bodyId !== bodyId ||
    !record(raw.regions) || !keys(raw.regions, ids) || !strings(raw.claimedCacheRegionIds, ids)) return null;
  const regions: Record<string, PlanetaryRegionProgressV4> = {};
  for (const definition of definitions) {
    const r = raw.regions[definition.id];
    if (!record(r) || !keys(r, ['regionId', 'visited', 'discoveredSiteIds', 'completedRouteIds', 'campEstablished', 'visits', 'extractions', 'environmentSeconds', 'lastOutcome', 'contacts']) ||
      r.regionId !== definition.id || typeof r.visited !== 'boolean' || typeof r.campEstablished !== 'boolean' ||
      !strings(r.discoveredSiteIds, suffixes.filter(s => definition.kind === 'interior' || s !== 'entry' && s !== 'exit').map(s => site(definition.id, s))) ||
      !strings(r.completedRouteIds, ['low', 'high']) || !integer(r.visits, 0, MAX) || !integer(r.extractions, 0, r.visits) ||
      !finite(r.environmentSeconds, 0, 1_000_000_000) || !['success', 'failed', 'abandoned'].includes(String(r.lastOutcome))) return null;
    const contacts = readPlanetaryFaunaProgressV4(r.contacts, bodyId, definition.id);
    if (!contacts || !r.visited && contacts.some(actor => actor.observed || actor.healthRatio !== 1)) return null;
    const discoveredSiteIds = r.discoveredSiteIds;
    if (!r.visited && (discoveredSiteIds.length || r.completedRouteIds.length || r.campEstablished || r.extractions) ||
      r.campEstablished && !discoveredSiteIds.includes(site(definition.id, 'camp')) ||
      r.extractions > 0 && !discoveredSiteIds.includes(site(definition.id, 'extraction')) ||
      r.completedRouteIds.some(route => !discoveredSiteIds.includes(site(definition.id, `${route}-evidence`)) || !discoveredSiteIds.includes(site(definition.id, 'landmark')))) return null;
    if (definition.prerequisiteRegionId && r.visited && !(regions[definition.prerequisiteRegionId]?.extractions > 0)) return null;
    regions[definition.id] = { regionId: definition.id, visited: r.visited, discoveredSiteIds: [...discoveredSiteIds],
      completedRouteIds: [...r.completedRouteIds] as ('low' | 'high')[], campEstablished: r.campEstablished, visits: r.visits,
      extractions: r.extractions, environmentSeconds: r.environmentSeconds, lastOutcome: r.lastOutcome as MissionResult['outcome'], contacts };
  }
  if (raw.claimedCacheRegionIds.some(id => !regions[id].extractions || !regions[id].discoveredSiteIds.includes(site(id, 'cache'))) ||
    Object.values(regions).filter(r => r.campEstablished).length > raw.claimedCacheRegionIds.length) return null;
  return { bodyId, regions, claimedCacheRegionIds: [...raw.claimedCacheRegionIds] };
}
function receiptSequence(id: unknown, owner: string, next: number): number | null {
  if (typeof id !== 'string' || id.length > 128) return null;
  const modern = /^px[234]-([a-z0-9]+)-([1-9][0-9]*)-(planet-[a-z0-9-]+)-r([123])-(low|high)$/.exec(id);
  const legacy = /^px-([a-z0-9]+)-([1-9][0-9]*)-(planet-[a-z0-9-]+)-(low|high)$/.exec(id);
  const match = modern ?? legacy;
  if (!match || match[1] !== hash(owner).toString(36) || !integer(Number(match[2]), 1, next - 1) || !planetaryRegionsV2(match[3]).length) return null;
  return Number(match[2]);
}

/** A V4 return, camp, contact or observation has one meaning in both
 * runtimes. Only the Canvas host reads historical journals and Canvas
 * checkpoints. Without those codecs a foreign record is rejected, including
 * mixed receipts in an otherwise current journal. */
type CanvasArchive = {
  decodePlanetaryNativeCheckpointV4: typeof import('./huntCaptureCheckpointCodecV2').decodePlanetaryNativeCheckpointV4;
  normalizePlanetaryExpeditionsV3: typeof import('./planetaryExpeditionV3').normalizePlanetaryExpeditionsV3;
  planetarySceneCheckpointEnvelopeValidV4: typeof import('./planetarySceneCheckpointV4').planetarySceneCheckpointEnvelopeValidV4;
};
export function planetaryJournalV4(archive?: CanvasArchive) {
  function readCheckpoint(raw: unknown, a: PlanetaryExpeditionActiveV4): PlanetaryExpeditionCheckpointV1 | null {
    if (!archive) return null;
    const level = buildPlanetaryExpeditionLevelV4(a);
    if (!level || !record(raw) || !keys(raw, ['snapshot', 'retryCheckpoint', 'elapsed']) || raw.retryCheckpoint !== null ||
      !finite(raw.elapsed, 0, 86_400) || !archive.planetarySceneCheckpointEnvelopeValidV4(raw.snapshot, planetaryExpeditionIdentityV4(a), level) ||
      (raw.snapshot.checkpoint as JsonObject).elapsed !== raw.elapsed ||
      !archive.decodePlanetaryNativeCheckpointV4(raw.snapshot, level, planetaryExpeditionIdentityV4(a))) return null;
    return { snapshot: structuredClone(raw.snapshot), retryCheckpoint: null, elapsed: raw.elapsed };
  }
  function checkpointCompleted(a: PlanetaryExpeditionActiveV4): string[] {
    return (a.checkpoint?.snapshot.checkpoint as JsonObject | undefined)?.completedObjectives as string[] ?? [];
  }
  function checkpointReport(a: PlanetaryExpeditionActiveV4): PlanetaryEncounterReportV4 | null {
    if (!a.checkpoint) return null;
    const marker = (a.checkpoint.snapshot.checkpoint as JsonObject).planetarySceneV4 as JsonObject;
    return readPlanetaryEncounterReportV4(marker.encounterReport, planetaryExpeditionIdentityV4(a), a.checkpoint.elapsed);
  }
  function readReturnReceipt(raw: unknown, owner: string, next: number, settled: readonly string[]): PlanetaryReturnReceiptV4 | null {
    if (!record(raw) || !keys(raw, ['runId', 'missionId', 'outcome', 'elapsedSeconds', 'completedObjectiveIds', 'planetaryEncounterReportV4']) ||
      typeof raw.runId !== 'string' || !raw.runId.startsWith('px4-') || raw.runId !== settled.at(-1) || receiptSequence(raw.runId, owner, next) === null ||
      !finite(raw.elapsedSeconds, 0, 86_400) || !['success', 'failed', 'abandoned'].includes(String(raw.outcome))) return null;
    const match = /^px4-[a-z0-9]+-([1-9][0-9]*)-(planet-[a-z0-9-]+)-r([123])-(low|high)$/.exec(raw.runId);
    if (!match) return null;
    const identity: PlanetarySceneIdentityV4 = { version: 4, runId: raw.runId, bodyId: match[2], regionId: `${match[2]}-region-${match[3]}`, routeId: match[4] as 'low' | 'high' };
    const contacts = initialPlanetaryFaunaV4(identity.bodyId, identity.regionId);
    if (!contacts.length) return null;
    const level = buildPlanetaryExpeditionLevelV4({ ...identity, encounterVersion: 4, encountersAtDeparture:
      contacts.map(actor => ({ actorId: actor.actorId, rosterId: actor.rosterId, healthRatio: 1, observed: false })), sequence: Number(match[1]),
      insertionSiteId: 'landing', allocatedCampKit: false, campEstablishedAtDeparture: false, cacheAvailableAtDeparture: true,
      environmentSecondsAtDeparture: 0, elapsedGameMsAtDeparture: 0, surfaceConditionsAtDeparture: null, checkpoint: null });
    const scene = level?.authoredScene;
    const report = readPlanetaryEncounterReportV4(raw.planetaryEncounterReportV4, identity, raw.elapsedSeconds);
    if (!level || !scene || !report || raw.missionId !== level.world.missionId ||
      !strings(raw.completedObjectiveIds, [...scene.objectives.map(o => o.id), scene.extractionObjectiveId])) return null;
    const done = raw.completedObjectiveIds;
    if (scene.objectives.some(o => done.includes(o.id) && !o.requires.every(id => done.includes(id))) ||
      scene.actors.some((actor, index) => actor.enabledAfter && report.actors[index].active !== done.includes(actor.enabledAfter)) ||
      raw.outcome === 'success' && (scene.objectives.some(o => !done.includes(o.id)) || !done.includes(scene.extractionObjectiveId)) ||
      raw.outcome !== 'success' && done.includes(scene.extractionObjectiveId)) return null;
    return { runId: raw.runId, missionId: level.world.missionId, outcome: raw.outcome as MissionResult['outcome'],
      elapsedSeconds: raw.elapsedSeconds, completedObjectiveIds: [...done], planetaryEncounterReportV4: report };
  }
  /** Validate an old receipt through its unchanged V3 normalizer. A closed V4
   * projection is used only while the last return is still historical: no V4 run
   * can be smuggled into V3 history, and no extra actor is fabricated in a receipt. */
  function historicalReturnV3(raw: unknown, owner: string, next: number, settled: readonly string[],
    bodies: Record<string, PlanetaryExpeditionBodyV4>): PlanetaryReturnReceiptV3 | null {
    const projected = Object.fromEntries(Object.entries(bodies).map(([bodyId, body]) => [bodyId, {
      bodyId, claimedCacheRegionIds: [...body.claimedCacheRegionIds],
      regions: Object.fromEntries(Object.entries(body.regions).map(([regionId, progress]) => {
        const { contacts, ...knowledge } = progress;
        return [regionId, { ...knowledge, fauna: contacts[0] }];
      })),
    }]));
    return archive?.normalizePlanetaryExpeditionsV3({ version: 3, ownerCreatedAt: owner, nextSequence: next,
      bodies: projected, active: null, settledRunIds: [...settled], lastReturn: raw }, owner)?.lastReturn ?? null;
  }
  /** Active V1/V2/V3 scenes retain their exact host and checkpoint. Closed
   * migration preserves all historical individuals, dates and the V3 receipt. */
  function normalizePlanetaryExpeditionsV4(raw: unknown, ownerCreatedAt: string): PlanetaryExpeditionsV4 | null {
    if (!ownerValid(ownerCreatedAt)) return null;
    if (raw === undefined) return emptyPlanetaryExpeditionsV4(ownerCreatedAt);
    if (!isBoundedJsonValue(raw) || !record(raw)) return null;
    if (raw.version === 1 || raw.version === 2 || raw.version === 3) {
      const old = archive?.normalizePlanetaryExpeditionsV3(raw, ownerCreatedAt);
      if (!old || old.active) return null;
      const migrated = emptyPlanetaryExpeditionsV4(ownerCreatedAt);
      migrated.nextSequence = old.nextSequence; migrated.settledRunIds = [...old.settledRunIds];
      migrated.lastReturn = old.lastReturn ? structuredClone(old.lastReturn) : null;
      for (const [bodyId, prior] of Object.entries(old.bodies)) {
        const body = emptyBody(bodyId);
        for (const [regionId, progress] of Object.entries(prior.regions)) {
          const { fauna, ...knowledge } = structuredClone(progress);
          body.regions[regionId] = { ...knowledge, contacts: [fauna, ...initialPlanetaryFaunaV4(bodyId, regionId).slice(1)] };
        }
        body.claimedCacheRegionIds = [...prior.claimedCacheRegionIds];
        migrated.bodies[bodyId] = body;
      }
      return migrated;
    }
    if (raw.version !== 4 || !keys(raw, ['version', 'lastReturn', 'ownerCreatedAt', 'nextSequence', 'bodies', 'active', 'settledRunIds']) ||
      raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.nextSequence, 1, MAX) || !record(raw.bodies) || Object.keys(raw.bodies).length > 40 ||
      !Array.isArray(raw.settledRunIds) || raw.settledRunIds.length > 64 || new Set(raw.settledRunIds).size !== raw.settledRunIds.length) return null;
    if (!archive && raw.settledRunIds.some(id => typeof id !== 'string' || !id.startsWith('px4-'))) return null;
    const sequences = raw.settledRunIds.map(id => receiptSequence(id, ownerCreatedAt, raw.nextSequence as number));
    if (sequences.some(id => id === null) || new Set(sequences).size !== sequences.length) return null;
    const bodies: Record<string, PlanetaryExpeditionBodyV4> = {};
    for (const [id, value] of Object.entries(raw.bodies)) { const body = readBody(value, id); if (!body) return null; bodies[id] = body; }
    let active: PlanetaryExpeditionActiveV4 | null = null;
    if (raw.active !== null) {
      const a = raw.active;
      if (!record(a) || !keys(a, ['encounterVersion', 'encountersAtDeparture', 'runId', 'bodyId', 'regionId', 'routeId', 'sequence', 'insertionSiteId', 'allocatedCampKit',
        'campEstablishedAtDeparture', 'cacheAvailableAtDeparture', 'environmentSecondsAtDeparture', 'elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture', 'checkpoint']) ||
        a.encounterVersion !== 4 || !Array.isArray(a.encountersAtDeparture) || a.encountersAtDeparture.length < 1 || a.encountersAtDeparture.length > 3 ||
        typeof a.bodyId !== 'string' || typeof a.regionId !== 'string' || !['low', 'high'].includes(String(a.routeId)) ||
        !integer(a.sequence, 1, raw.nextSequence - 1) || a.sequence !== raw.nextSequence - 1 ||
        !['landing', 'camp'].includes(String(a.insertionSiteId)) || typeof a.allocatedCampKit !== 'boolean' ||
        typeof a.campEstablishedAtDeparture !== 'boolean' || typeof a.cacheAvailableAtDeparture !== 'boolean' ||
        !finite(a.environmentSecondsAtDeparture, 0, 1_000_000_000) || !finite(a.elapsedGameMsAtDeparture, 0, MAX_TIME)) return null;
      const region = planetaryRegionV2(a.bodyId, a.regionId), body = bodies[a.bodyId], progress = body?.regions[a.regionId];
      const conditions = a.surfaceConditionsAtDeparture === null ? null : readPlanetarySurfaceConditionsV1(a.surfaceConditionsAtDeparture);
      if (!region || !body || !progress || !planetaryRegionAvailableV4(body, region.id) ||
        a.runId !== token(ownerCreatedAt, a.sequence, region.bodyId, region.index, String(a.routeId)) || raw.settledRunIds.includes(a.runId) ||
        a.surfaceConditionsAtDeparture !== null && !conditions || a.environmentSecondsAtDeparture !== progress.environmentSeconds ||
        a.cacheAvailableAtDeparture !== !body.claimedCacheRegionIds.includes(region.id) ||
        a.campEstablishedAtDeparture && !progress.campEstablished || a.insertionSiteId === 'camp' && !a.campEstablishedAtDeparture ||
        a.allocatedCampKit && a.campEstablishedAtDeparture) return null;
      const contactsAtDeparture = readPlanetaryFaunaDepartureV4(a.encountersAtDeparture, region.bodyId, region.id);
      if (!contactsAtDeparture || progress.contacts.some((actor, index) => actor.healthRatio > contactsAtDeparture[index].healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V4 ||
        contactsAtDeparture[index].observed && !actor.observed)) return null;
      active = { encounterVersion: 4, encountersAtDeparture: contactsAtDeparture, runId: a.runId as string, bodyId: region.bodyId, regionId: region.id, routeId: a.routeId as 'low' | 'high', sequence: a.sequence,
        insertionSiteId: a.insertionSiteId as 'landing' | 'camp', allocatedCampKit: a.allocatedCampKit,
        campEstablishedAtDeparture: a.campEstablishedAtDeparture, cacheAvailableAtDeparture: a.cacheAvailableAtDeparture,
        environmentSecondsAtDeparture: a.environmentSecondsAtDeparture, elapsedGameMsAtDeparture: a.elapsedGameMsAtDeparture,
        surfaceConditionsAtDeparture: conditions, checkpoint: null };
      if (a.checkpoint !== null) { const point = readCheckpoint(a.checkpoint, active); if (!point) return null; active.checkpoint = point; }
      const report = checkpointReport(active);
      for (const [index, actor] of progress.contacts.entries()) {
        const start = contactsAtDeparture[index], native = report?.actors[index];
        if (!native ? actor.healthRatio !== start.healthRatio || actor.observed !== start.observed
          : Math.abs(actor.healthRatio - Math.min(start.healthRatio, native.health / native.maxHealth)) > PLANETARY_FAUNA_RATIO_EPSILON_V4 ||
            actor.observed !== (start.observed || native.scanned) ||
            !start.observed && native.scanned && (native.observedAtSeconds === null || actor.firstObservedGameMs !== active.elapsedGameMsAtDeparture + native.observedAtSeconds * 1000)) return null;
      }
      if (progress.campEstablished && !active.campEstablishedAtDeparture &&
        (!active.allocatedCampKit || !checkpointCompleted(active).includes(objectiveId(active, 'camp')))) return null;
    }
    const lastReturn = record(raw.lastReturn) && Object.hasOwn(raw.lastReturn, 'planetaryEncounterReportV3')
      ? historicalReturnV3(raw.lastReturn, ownerCreatedAt, raw.nextSequence, raw.settledRunIds as string[], bodies)
      : readReturnReceipt(raw.lastReturn, ownerCreatedAt, raw.nextSequence, raw.settledRunIds as string[]);
    if (raw.lastReturn !== null && !lastReturn || raw.lastReturn === null && (raw.settledRunIds as string[]).some(id => /^px[34]-/.test(id))) return null;
    const state: PlanetaryExpeditionsV4 = { version: 4, lastReturn, ownerCreatedAt, nextSequence: raw.nextSequence, bodies, active, settledRunIds: [...raw.settledRunIds] as string[] };
    if (Object.keys(bodies).some(id => planetaryLogisticsV4(state, id).available < 0)) return null;
    return state;
  }
  function beginPlanetaryExpeditionV4(previous: unknown, ownerCreatedAt: string, command: PlanetaryDepartureCommandV4,
    departure: PlanetaryExpeditionDepartureV1 = {}): PlanetaryExpeditionChangeV4 {
    const state = normalizePlanetaryExpeditionsV4(previous, ownerCreatedAt);
    const no = (message: string): PlanetaryExpeditionChangeV4 => ({ accepted: false, state, message });
    if (!state) return no('Le journal est invalide ou une sortie V1/V2/V3 doit d’abord être clôturée.');
    if (!isBoundedJsonValue(command) || !record(command) || Object.keys(command).some(k => !['bodyId', 'regionId', 'routeId', 'insertionSiteId', 'allocateCampKit'].includes(k)))
      return no('Choix de région invalide.');
    const region = planetaryRegionV2(command.bodyId, command.regionId), insertion = command.insertionSiteId ?? 'landing', allocate = command.allocateCampKit ?? false;
    if (!region || !['low', 'high'].includes(command.routeId) || !['landing', 'camp'].includes(insertion) || typeof allocate !== 'boolean') return no('Région, voie ou insertion inconnue.');
    if (state.active) return state.active.bodyId === region.bodyId && state.active.regionId === region.id && state.active.routeId === command.routeId &&
      state.active.insertionSiteId === insertion && state.active.allocatedCampKit === allocate
      ? { accepted: true, state, message: 'La même sortie reprend avec son allocation et son terrain inchangés.' } : no('Une sortie possède déjà le retour en attente.');
    const body = state.bodies[region.bodyId] ?? emptyBody(region.bodyId), progress = body.regions[region.id];
    if (!planetaryRegionAvailableV4(body, region.id)) return no('Rapporter le relevé de la région précédente avant ce départ.');
    if (insertion === 'camp' && !progress.campEstablished) return no('Ce camp n’est pas établi.');
    if (allocate && (progress.campEstablished || planetaryLogisticsV4(state, region.bodyId).available < 1)) return no('Aucun kit disponible ou ce camp est déjà établi.');
    if (!isBoundedJsonValue(departure) || !record(departure) || Object.keys(departure).some(k => !['elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture'].includes(k))) return no('Conditions de départ invalides.');
    const time = departure.elapsedGameMsAtDeparture ?? 0, conditions = departure.surfaceConditionsAtDeparture == null ? null : readPlanetarySurfaceConditionsV1(departure.surfaceConditionsAtDeparture);
    if (!finite(time, 0, MAX_TIME) || departure.surfaceConditionsAtDeparture != null && !conditions || state.nextSequence >= MAX) return no('Conditions de départ invalides ou limite de sorties atteinte.');
    return { accepted: true, state: { ...state, bodies: { ...state.bodies, [region.bodyId]: body }, nextSequence: state.nextSequence + 1,
      active: { encounterVersion: 4, encountersAtDeparture: progress.contacts.map(actor => ({ actorId: actor.actorId, rosterId: actor.rosterId,
        healthRatio: actor.healthRatio, observed: actor.observed })), runId: token(ownerCreatedAt, state.nextSequence, region.bodyId, region.index, command.routeId), bodyId: region.bodyId, regionId: region.id,
        routeId: command.routeId, sequence: state.nextSequence, insertionSiteId: insertion, allocatedCampKit: allocate,
        campEstablishedAtDeparture: progress.campEstablished, cacheAvailableAtDeparture: !body.claimedCacheRegionIds.includes(region.id),
        environmentSecondsAtDeparture: progress.environmentSeconds, elapsedGameMsAtDeparture: time, surfaceConditionsAtDeparture: conditions, checkpoint: null } },
      message: `Départ préparé vers ${region.name}.` };
  }
  function observe(state: PlanetaryExpeditionsV4, a: PlanetaryExpeditionActiveV4, completed: readonly string[]): PlanetaryExpeditionBodyV4 {
    const body = structuredClone(state.bodies[a.bodyId]), r = body.regions[a.regionId], level = buildPlanetaryExpeditionLevelV4(a)!;
    const found = new Set(r.discoveredSiteIds);
    for (const objective of level.authoredScene!.objectives) if (completed.includes(objective.id)) for (const point of objective.sites) found.add(point.id);
    r.discoveredSiteIds = [...found]; r.visited ||= completed.includes(objectiveId(a, 'insertion'));
    if (a.allocatedCampKit && completed.includes(objectiveId(a, 'camp'))) r.campEstablished = true;
    if (completed.includes(objectiveId(a, 'evidence')) && completed.includes(objectiveId(a, 'landmark')) && !r.completedRouteIds.includes(a.routeId)) r.completedRouteIds.push(a.routeId);
    return body;
  }
  function checkpointPlanetaryExpeditionV4(previous: unknown, ownerCreatedAt: string, runId: unknown, payload: unknown): PlanetaryExpeditionChangeV4 {
    const state = normalizePlanetaryExpeditionsV4(previous, ownerCreatedAt);
    const no = (message: string): PlanetaryExpeditionChangeV4 => ({ accepted: false, state, message });
    if (!state?.active || state.active.runId !== runId || !isBoundedJsonValue(payload)) return no('Checkpoint étranger à la sortie active.');
    const a = state.active, point = readCheckpoint(payload, a);
    if (!point || a.checkpoint && point.elapsed < a.checkpoint.elapsed) return no('Checkpoint invalide ou antérieur.');
    const done = (point.snapshot.checkpoint as JsonObject).completedObjectives as string[];
    if (checkpointCompleted(a).some(id => !done.includes(id))) return no('Un checkpoint ne peut effacer les observations déjà enregistrées.');
    const oldRuntime = ((a.checkpoint?.snapshot.checkpoint as JsonObject | undefined)?.planetarySceneV4 as JsonObject | undefined)?.authoredRuntime as JsonObject | undefined;
    const nextRuntime = ((point.snapshot.checkpoint as JsonObject).planetarySceneV4 as JsonObject).authoredRuntime as JsonObject;
    if (oldRuntime && ((oldRuntime.completedSiteIds as string[]).some(id => !(nextRuntime.completedSiteIds as string[]).includes(id)) ||
      Object.entries(oldRuntime.heldSeconds as JsonObject).some(([id, seconds]) => Number((nextRuntime.heldSeconds as JsonObject)[id] ?? 0) < Number(seconds)))) return no('Les observations partielles ne peuvent reculer.');
    const body = observe(state, a, done);
    const report = readPlanetaryEncounterReportV4(((point.snapshot.checkpoint as JsonObject).planetarySceneV4 as JsonObject).encounterReport,
      planetaryExpeditionIdentityV4(a), point.elapsed)!;
    const contacts = planetaryFaunaProgressFromReportV4(body.regions[a.regionId].contacts, a.encountersAtDeparture, report,
      a.elapsedGameMsAtDeparture, checkpointReport(a));
    if (!contacts) return no('Le checkpoint ne peut guérir, ressusciter ou effacer une observation de ces contacts.');
    body.regions[a.regionId].contacts = contacts;
    return { accepted: true, state: { ...state, bodies: { ...state.bodies, [a.bodyId]: body }, active: { ...a, checkpoint: point } },
      message: 'Position et opérations conservées ; toute installation confirmée reste sur place.' };
  }
  function settlePlanetaryExpeditionV4(previous: unknown, ownerCreatedAt: string, runId: unknown, result: unknown): PlanetaryExpeditionChangeV4 {
    const state = normalizePlanetaryExpeditionsV4(previous, ownerCreatedAt);
    const no = (message: string): PlanetaryExpeditionChangeV4 => ({ accepted: false, state, message });
    if (!state?.active || state.active.runId !== runId || !record(result)) return no('Retour étranger, ancien ou déjà reçu.');
    // The live native result also contains optional combat fields. Read only our
    // own data properties, without invoking an accessor from malformed JSON.
    const fields = ['missionId', 'outcome', 'elapsedSeconds', 'completedObjectiveIds', 'planetaryEncounterReportV4'];
    const descriptors = Object.getOwnPropertyDescriptors(result);
    if (fields.some(key => !descriptors[key] || !('value' in descriptors[key])) ||
      !isBoundedJsonValue(Object.fromEntries(fields.map(key => [key, descriptors[key].value])))) return no('Résultat de région illisible.');
    const a = state.active, level = buildPlanetaryExpeditionLevelV4(a)!, scene = level.authoredScene!;
    const allowed = [...scene.objectives.map(o => o.id), scene.extractionObjectiveId];
    if (result.missionId !== level.world.missionId || !['success', 'failed', 'abandoned'].includes(String(result.outcome)) ||
      !finite(result.elapsedSeconds, 0, 86_400) || !strings(result.completedObjectiveIds, allowed)) return no('Résultat de région incohérent.');
    const done = result.completedObjectiveIds, extracted = done.includes(scene.extractionObjectiveId);
    if (scene.objectives.some(o => done.includes(o.id) && !o.requires.every(id => done.includes(id))) ||
      extracted && (result.outcome !== 'success' || scene.objectives.some(o => !done.includes(o.id))) || result.outcome === 'success' && !extracted ||
      a.checkpoint && (result.elapsedSeconds < a.checkpoint.elapsed || checkpointCompleted(a).some(id => !done.includes(id)))) return no('Retour incomplet ou antérieur aux observations sauvegardées.');
    const camp = scene.objectives.find(o => o.id === objectiveId(a, 'camp'))!;
    if (done.includes(camp.id) && result.elapsedSeconds < (camp.sites[0].holdSeconds ?? 4)) return no('Installation trop rapide pour avoir été observée.');
    const body = observe(state, a, done), r = body.regions[a.regionId];
    const report = readPlanetaryEncounterReportV4(result.planetaryEncounterReportV4, planetaryExpeditionIdentityV4(a), result.elapsedSeconds);
    if (!report || scene.actors.some((definition, index) => definition.enabledAfter && report.actors[index].active !== done.includes(definition.enabledAfter)))
      return no('Le compte rendu ordonné des contacts ne correspond pas au retour natif.');
    if (report.actors.some(actor => actor.observedAtSeconds !== null && actor.observedAtSeconds < (camp.sites[0].holdSeconds ?? 4)))
      return no('L’observation précède l’activation physique de la rencontre.');
    const contacts = planetaryFaunaProgressFromReportV4(r.contacts, a.encountersAtDeparture, report, a.elapsedGameMsAtDeparture, checkpointReport(a));
    if (!contacts) return no('Le retour ne peut guérir, ressusciter ou effacer une observation de ces contacts.');
    r.contacts = contacts;
    r.visits = Math.min(MAX, r.visits + 1); r.extractions = Math.min(MAX, r.extractions + (extracted ? 1 : 0));
    r.environmentSeconds = Math.min(1_000_000_000, r.environmentSeconds + result.elapsedSeconds); r.lastOutcome = result.outcome as MissionResult['outcome'];
    if (extracted) {
      if (!r.discoveredSiteIds.includes(site(a.regionId, 'extraction'))) r.discoveredSiteIds.push(site(a.regionId, 'extraction'));
      if (a.cacheAvailableAtDeparture && done.includes(objectiveId(a, 'cache')) && !body.claimedCacheRegionIds.includes(a.regionId)) body.claimedCacheRegionIds.push(a.regionId);
    }
    return { accepted: true, state: { ...state, bodies: { ...state.bodies, [a.bodyId]: body }, active: null,
      settledRunIds: [...state.settledRunIds, a.runId].slice(-64), lastReturn: { runId: a.runId, missionId: level.world.missionId,
        outcome: result.outcome as MissionResult['outcome'], elapsedSeconds: result.elapsedSeconds, completedObjectiveIds: [...done], planetaryEncounterReportV4: report } }, message: extracted
        ? 'Retour reçu une fois ; relevés et matériel réellement rapporté conservés.'
        : 'Sortie clôturée. Installations conservées, réservation inutilisée libérée ; aucune cache créditée.' };
  }
  /** Campaign write guard: reproduce an allowed operation instead of trusting
   * monotone-looking counters. This does not authenticate an untrusted client. */
  function isPlanetaryExpeditionsSuccessorV4(before: unknown, after: unknown, owner: string): boolean {
    const previous = normalizePlanetaryExpeditionsV4(before, owner), next = normalizePlanetaryExpeditionsV4(after, owner);
    if (!previous || !next) return false;
    const equal = (candidate: PlanetaryExpeditionChangeV4) => candidate.accepted && JSON.stringify(candidate.state) === JSON.stringify(next);
    if (JSON.stringify(previous) === JSON.stringify(next)) return true;
    if (!previous.active && next.active) {
      const a = next.active;
      return equal(beginPlanetaryExpeditionV4(previous, owner, { bodyId: a.bodyId, regionId: a.regionId, routeId: a.routeId,
        insertionSiteId: a.insertionSiteId, allocateCampKit: a.allocatedCampKit },
        { elapsedGameMsAtDeparture: a.elapsedGameMsAtDeparture, surfaceConditionsAtDeparture: a.surfaceConditionsAtDeparture }));
    }
    if (previous.active && next.active) return previous.active.runId === next.active.runId && next.active.checkpoint !== null &&
      equal(checkpointPlanetaryExpeditionV4(previous, owner, previous.active.runId, next.active.checkpoint));
    if (!previous.active || next.active || !next.lastReturn || next.lastReturn.runId !== previous.active.runId) return false;
    return equal(settlePlanetaryExpeditionV4(previous, owner, previous.active.runId, next.lastReturn));
  }
  return { normalizePlanetaryExpeditionsV4, beginPlanetaryExpeditionV4, checkpointPlanetaryExpeditionV4,
    settlePlanetaryExpeditionV4, isPlanetaryExpeditionsSuccessorV4 };
}
