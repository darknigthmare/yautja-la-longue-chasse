/** Regional reconnaissance owns its receipts and logistics. Historical hunts,
 * currencies, healing and weapon supplies are never credited by this ledger. */
import type { MissionDefinition, MissionResult } from '../types';
import type { HuntCustomLevelV1 } from './huntCustomLevelV1';
import type { HuntAuthoredObjectiveV1 } from './huntAuthoredObjectivesV1';
import { isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { buildPlanetaryExpeditionLevelV1, planetaryExpeditionMissionV1, normalizePlanetaryExpeditionsV1,
  readPlanetarySurfaceConditionsV1, type PlanetaryExpeditionCheckpointV1, type PlanetaryExpeditionDepartureV1 } from './planetaryExpeditionV1';
import { planetarySceneCheckpointEnvelopeValidV1 } from './planetarySceneCheckpointV1';
import { planetaryRegionV2, planetaryRegionsV2, planetaryRegionSiteV2 } from './planetaryRegionsV2';
import type { PlanetarySurfaceConditionsV1 } from './planetaryOrbitV1';

export interface PlanetaryRegionProgressV2 {
  regionId: string; visited: boolean; discoveredSiteIds: string[]; completedRouteIds: ('low' | 'high')[];
  campEstablished: boolean; visits: number; extractions: number; environmentSeconds: number; lastOutcome: MissionResult['outcome'];
}
export interface PlanetaryExpeditionBodyV2 {
  bodyId: string; regions: Record<string, PlanetaryRegionProgressV2>; claimedCacheRegionIds: string[];
}
export interface PlanetaryExpeditionActiveV2 {
  runId: string; bodyId: string; regionId: string; routeId: 'low' | 'high'; sequence: number;
  insertionSiteId: 'landing' | 'camp'; allocatedCampKit: boolean;
  campEstablishedAtDeparture: boolean; cacheAvailableAtDeparture: boolean; environmentSecondsAtDeparture: number;
  elapsedGameMsAtDeparture: number; surfaceConditionsAtDeparture: PlanetarySurfaceConditionsV1 | null;
  checkpoint: PlanetaryExpeditionCheckpointV1 | null;
}
export interface PlanetaryExpeditionsV2 {
  version: 2; ownerCreatedAt: string; nextSequence: number; bodies: Record<string, PlanetaryExpeditionBodyV2>;
  active: PlanetaryExpeditionActiveV2 | null; settledRunIds: string[];
}
export interface PlanetaryDepartureCommandV2 {
  bodyId: string; regionId: string; routeId: 'low' | 'high'; insertionSiteId?: 'landing' | 'camp'; allocateCampKit?: boolean;
}
export type PlanetaryExpeditionChangeV2 = { accepted: true; state: PlanetaryExpeditionsV2; message: string }
  | { accepted: false; state: PlanetaryExpeditionsV2 | null; message: string };
const MAX = 1_000_000, MAX_TIME = 31_557_600_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (v: Record<string, unknown>, list: readonly string[]) => Object.keys(v).length === list.length && list.every(k => Object.hasOwn(v, k));
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const integer = (v: unknown, min: number, max: number): v is number => finite(v, min, max) && Number.isSafeInteger(v);
const ownerValid = (v: unknown): v is string => typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= 160;
const strings = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length && new Set(v).size === v.length && v.every(x => typeof x === 'string' && allowed.includes(x));
const hash = (s: string) => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return n >>> 0; };
const token = (owner: string, sequence: number, body: string, index: number, route: string) => `px2-${hash(owner).toString(36)}-${sequence}-${body}-r${index}-${route}`;
const suffixes = ['insertion', 'camp', 'entry', 'low-evidence', 'high-evidence', 'landmark', 'cache', 'exit', 'return', 'extraction'];
const site = planetaryRegionSiteV2;
const objectiveId = (a: PlanetaryExpeditionActiveV2, suffix: string) => `exp2-${a.regionId}-${a.routeId}-${suffix}`;
export function planetaryRegionProgressV2(body: PlanetaryExpeditionBodyV2 | undefined | null, regionId: string): PlanetaryRegionProgressV2 {
  const stored = body?.regions[regionId];
  return stored ? structuredClone(stored) : { regionId, visited: false, discoveredSiteIds: [], completedRouteIds: [], campEstablished: false,
    visits: 0, extractions: 0, environmentSeconds: 0, lastOutcome: 'abandoned' };
}
function emptyBody(bodyId: string): PlanetaryExpeditionBodyV2 {
  return { bodyId, regions: Object.fromEntries(planetaryRegionsV2(bodyId).map(r => [r.id, planetaryRegionProgressV2(undefined, r.id)])), claimedCacheRegionIds: [] };
}
export function emptyPlanetaryExpeditionsV2(ownerCreatedAt: string): PlanetaryExpeditionsV2 {
  if (!ownerValid(ownerCreatedAt)) throw new RangeError('Propriétaire du journal invalide.');
  return { version: 2, ownerCreatedAt, nextSequence: 1, bodies: {}, active: null, settledRunIds: [] };
}
export function planetaryLogisticsV2(state: PlanetaryExpeditionsV2, bodyId: string) {
  const body = state.bodies[bodyId], earned = body?.claimedCacheRegionIds.length ?? 0;
  const established = Object.values(body?.regions ?? {}).filter(r => r.campEstablished).length;
  const a = state.active;
  const reserved = a?.bodyId === bodyId && a.allocatedCampKit && !body?.regions[a.regionId]?.campEstablished ? 1 : 0;
  return { earned, established, reserved, available: earned - established - reserved, capacity: 3 as const };
}
export function planetaryRegionAvailableV2(body: PlanetaryExpeditionBodyV2 | undefined, regionId: string): boolean {
  const bodyId = regionId.replace(/-region-[123]$/, ''), region = planetaryRegionV2(bodyId, regionId);
  return !!region && (!region.prerequisiteRegionId || (body?.regions[region.prerequisiteRegionId]?.extractions ?? 0) > 0);
}

/** The immutable departure is the whole level key. Installing a camp during a
 * run cannot silently rebuild the level underneath its saved actor. */
export function buildPlanetaryExpeditionLevelV2(a: PlanetaryExpeditionActiveV2): HuntCustomLevelV1 | null {
  if (!record(a)) return null;
  const region = planetaryRegionV2(a.bodyId, a.regionId);
  if (!region || !['low', 'high'].includes(a.routeId) || !['landing', 'camp'].includes(a.insertionSiteId) ||
    !finite(a.elapsedGameMsAtDeparture, 0, MAX_TIME) || !finite(a.environmentSecondsAtDeparture, 0, 1_000_000_000) ||
    typeof a.campEstablishedAtDeparture !== 'boolean' || typeof a.cacheAvailableAtDeparture !== 'boolean' || typeof a.allocatedCampKit !== 'boolean' ||
    a.insertionSiteId === 'camp' && !a.campEstablishedAtDeparture || a.allocatedCampKit && a.campEstablishedAtDeparture) return null;
  const base = buildPlanetaryExpeditionLevelV1(a.bodyId, a.routeId, undefined, a.elapsedGameMsAtDeparture, a.surfaceConditionsAtDeparture);
  if (!base?.authoredScene) return null;
  const level = structuredClone(base), original = level.world;
  const interior = region.kind === 'interior', high = a.routeId === 'high';
  const offset = (hash(a.bodyId) % 5) * 32 + (region.index - 1) * 224;
  const width = 4160 + offset, highY = interior ? 448 : base.world.platforms[1].y - (region.index === 2 ? 30 : 0);
  const evidenceX = 1830 + offset, landmarkX = 3260 + offset, cacheX = landmarkX + 180;
  const regionId = region.id;
  const prefix = `exp2-${regionId}-${a.routeId}`;
  const platform = { ...base.world.platforms[1], routeId: high ? 'ruin-highline' as const : 'ground' as const }, climb = base.world.climbables[0];
  level.id = prefix;
  level.world = { ...original, width, spawn: { x: a.insertionSiteId === 'camp' ? 720 : 160, y: 624 }, extraction: { x: 610, y: 624 },
    bossArena: { ...original.bossArena, x: 3300 + offset },
    wind: { ...original.wind!, ...(interior ? { baseX: 0, baseY: 0, gustStrength: 0, verticalTurbulence: 0 } : {}) },
    platforms: high ? [
      { ...platform, id: `${prefix}-lower-step`, x: 1310 + offset, y: region.index === 2 ? 538 : 520, width: region.index === 2 ? 230 : 280 },
      { ...platform, id: `${prefix}-evidence-ledge`, x: 1620 + offset, y: highY, width: 560 },
      { ...platform, id: `${prefix}-crossing-ledge`, x: 2130 + offset, y: highY, width: 660 },
      { ...platform, id: `${prefix}-far-step`, x: 2800 + offset, y: region.index === 2 ? 546 : 520, width: region.index === 2 ? 310 : 250 },
    ] : [{ ...platform, id: `${prefix}-low-bank`, x: 1430 + offset, y: region.index === 2 ? 554 : 536, width: region.index === 2 ? 250 : 160 },
      { ...platform, id: `${prefix}-low-refuge`, x: 2650 + offset, y: region.index === 2 ? 548 : 514, width: region.index === 2 ? 320 : 240 }],
    climbables: high ? [
      { ...climb, id: `${prefix}-ascent`, x: 1640 + offset, y: highY, height: 624 - highY,
        dismounts: [{ x: 1730 + offset, y: highY }, { x: 1592 + offset, y: 624 }] },
      { ...climb, id: `${prefix}-descent`, x: 2610 + offset, y: highY, height: 624 - highY,
        dismounts: [{ x: 2700 + offset, y: highY }, { x: 2720 + offset, y: 624 }] },
    ] : [],
    hazards: original.hazards.map(h => ({ ...h, id: `${prefix}-local-hazard`, x: 2280 + offset,
      ...(interior && ['whiteout', 'electrical-surge'].includes(h.kind) ? { kind: 'sand-collapse' as const, damagePerSecond: 2, movementMultiplier: .8 } : {}),
      cycle: h.cycle ? { ...h.cycle, phaseSeconds: ((h.cycle.phaseSeconds ?? 0) + a.environmentSecondsAtDeparture) % h.cycle.periodSeconds } : null })),
    covers: original.covers.map(c => ({ ...c, id: `${prefix}-camp-shelter` })),
    surfaces: original.surfaces.map(s => ({ ...s, id: `${prefix}-ground`, width })),
    routes: [
      { ...original.routes[0], label: region.lowRoute, startX: 160, endX: cacheX + 70, waypointIds: [`${prefix}-camp-shelter`, `${prefix}-local-hazard`] },
      ...(high ? [{ ...original.routes[1], label: region.highRoute, startX: 1310 + offset, endX: 3050 + offset,
        waypointIds: [`${prefix}-ascent`, `${prefix}-evidence-ledge`, `${prefix}-crossing-ledge`, `${prefix}-descent`] }] : []),
    ],
  };
  if (level.terrain?.primitives) level.terrain = { ...level.terrain, primitives: level.terrain.primitives
    .filter(p => !interior || p.kind !== 'wind-gust-zone').map(p => ({ ...p, id: `${prefix}-${p.kind}`, x: 2280 + offset })) };
  if (interior) {
    // A real solid roof, with stable exterior threshold. No pit or teleport.
    level.world = { ...level.world, platforms: [...level.world.platforms,
      { ...platform, id: `${prefix}-roof`, x: 1180, y: 80,
        width: width - 1180, height: 120, collision: 'solid' }] };
    level.backdrop = { variant: 'natural-cavern', cavernFamily: region.terrain, cavernSeed: hash(region.id),
      cavernSpan: { x: 1180, width: width - 1180, exterior: base.backdrop?.variant === 'pillar-forest' ? 'pillar-forest'
        : base.backdrop?.variant === 'dune-sea' ? 'dune-sea' : base.backdrop?.variant === 'shore-cliffs' ? 'shore-cliffs' : 'high-massif' } };
  }
  const objectives: HuntAuthoredObjectiveV1[] = [];
  function add(suffix: string, action: HuntAuthoredObjectiveV1['action'], label: string, x: number, y = 624, holdSeconds?: number) {
    const previous = objectives.at(-1);
    objectives.push({ id: objectiveId(a, suffix), action, label, instruction: label, requires: previous ? [previous.id] : [], targetActorIds: [],
      sites: [{ id: site(regionId, suffix === 'evidence' ? `${a.routeId}-evidence` : suffix), x, y, radius: 76, label, response: label,
        ...(holdSeconds === undefined ? {} : { holdSeconds }) }] });
  }
  add('insertion', 'reach', a.insertionSiteId === 'camp' ? 'Arrivée au camp établi' : region.landing, a.insertionSiteId === 'camp' ? 790 : 360);
  add('camp', 'hold', a.allocatedCampKit ? 'Installer durablement le kit réservé' : a.campEstablishedAtDeparture ? 'Vérifier le camp établi' : 'Reconnaître l’abri existant',
    790, 624, a.allocatedCampKit ? 8 : a.campEstablishedAtDeparture ? 2 : 4);
  if (interior) add('entry', 'interact', `Entrer par le seuil de ${region.name}`, 1100);
  add('evidence', 'scan', region.evidence, evidenceX, high ? highY : 624);
  add('landmark', 'scan', region.landmark, landmarkX);
  add('cache', 'interact', a.cacheAvailableAtDeparture ? 'Récupérer la cache de matériel du relevé' : 'Vérifier la cache déjà rapportée', cacheX);
  if (interior) add('exit', 'interact', 'Revenir au même seuil extérieur', 1100);
  add('return', 'interact', 'Activer la balise de retour', 790);
  const props = level.authoredScene!.props.map(p => ({ ...p, id: p.id.replace(`exp-${a.bodyId}`, prefix),
    ...(p.siteId ? { siteId: p.siteId.replace(`${a.bodyId}-region-1`, region.id) } : {}) }));
  const scanner = props.find(p => p.id.endsWith('scanner-prop'))!; scanner.x = evidenceX; scanner.y = high ? highY : 624;
  const crate = props.find(p => p.id.endsWith('crate-prop'))!; crate.x = cacheX; crate.siteId = site(region.id, 'cache');
  crate.label = a.cacheAvailableAtDeparture ? 'Cache scellée de matériel' : 'Cache vide, relevé déjà rapporté';
  const shelter = props.find(p => p.id.endsWith('shelter-prop'))!;
  shelter.label = a.campEstablishedAtDeparture ? 'Camp établi et retrouvé' : 'Abri existant à reconnaître';
  if (a.campEstablishedAtDeparture) props.push({ ...crate, id: `${prefix}-installed-kit`, x: 1000, siteId: site(region.id, 'camp'), label: 'Matériel installé du camp' });
  level.authoredScene = { ...level.authoredScene!, missionKey: prefix, props, objectives,
    allowReturnExtraction: true, extractionObjectiveId: objectiveId(a, 'extraction') };
  return level;
}

export function planetaryExpeditionMissionV2(active: PlanetaryExpeditionActiveV2, baseMission: MissionDefinition): MissionDefinition | null {
  const region = planetaryRegionV2(active.bodyId, active.regionId), level = buildPlanetaryExpeditionLevelV2(active);
  const base = planetaryExpeditionMissionV1(active.bodyId, active.routeId, baseMission);
  if (!region || !level?.authoredScene || !base) return null;
  return { ...base, subtitle: region.name, briefing: `${region.description} Relever, récupérer la cache si elle est encore présente, puis revenir à la navette.`,
    objectives: [...level.authoredScene.objectives.map(o => ({ id: o.id, label: o.label, description: o.instruction,
      kind: o.action === 'scan' ? 'scan' as const : 'recover' as const, required: true, targetCount: 1, honorBonus: 0 })),
      { id: level.authoredScene.extractionObjectiveId, label: 'Embarquer réellement', description: 'Rapporter le relevé et la cache à la navette.', kind: 'extract', required: true, targetCount: 1, honorBonus: 0 }] };
}

function readBody(raw: unknown, bodyId: string): PlanetaryExpeditionBodyV2 | null {
  const definitions = planetaryRegionsV2(bodyId), ids = definitions.map(r => r.id);
  if (!definitions.length || !record(raw) || !keys(raw, ['bodyId', 'regions', 'claimedCacheRegionIds']) || raw.bodyId !== bodyId ||
    !record(raw.regions) || !keys(raw.regions, ids) || !strings(raw.claimedCacheRegionIds, ids)) return null;
  const regions: Record<string, PlanetaryRegionProgressV2> = {};
  for (const definition of definitions) {
    const r = raw.regions[definition.id];
    if (!record(r) || !keys(r, ['regionId', 'visited', 'discoveredSiteIds', 'completedRouteIds', 'campEstablished', 'visits', 'extractions', 'environmentSeconds', 'lastOutcome']) ||
      r.regionId !== definition.id || typeof r.visited !== 'boolean' || typeof r.campEstablished !== 'boolean' ||
      !strings(r.discoveredSiteIds, suffixes.filter(s => definition.kind === 'interior' || s !== 'entry' && s !== 'exit').map(s => site(definition.id, s))) ||
      !strings(r.completedRouteIds, ['low', 'high']) || !integer(r.visits, 0, MAX) || !integer(r.extractions, 0, r.visits) ||
      !finite(r.environmentSeconds, 0, 1_000_000_000) || !['success', 'failed', 'abandoned'].includes(String(r.lastOutcome))) return null;
    const discoveredSiteIds = r.discoveredSiteIds;
    if (!r.visited && (discoveredSiteIds.length || r.completedRouteIds.length || r.campEstablished || r.extractions) ||
      r.campEstablished && !discoveredSiteIds.includes(site(definition.id, 'camp')) ||
      r.extractions > 0 && !discoveredSiteIds.includes(site(definition.id, 'extraction')) ||
      r.completedRouteIds.some(route => !discoveredSiteIds.includes(site(definition.id, `${route}-evidence`)) || !discoveredSiteIds.includes(site(definition.id, 'landmark')))) return null;
    if (definition.prerequisiteRegionId && r.visited && !(regions[definition.prerequisiteRegionId]?.extractions > 0)) return null;
    regions[definition.id] = { regionId: definition.id, visited: r.visited, discoveredSiteIds: [...discoveredSiteIds],
      completedRouteIds: [...r.completedRouteIds] as ('low' | 'high')[], campEstablished: r.campEstablished, visits: r.visits,
      extractions: r.extractions, environmentSeconds: r.environmentSeconds, lastOutcome: r.lastOutcome as MissionResult['outcome'] };
  }
  if (raw.claimedCacheRegionIds.some(id => !regions[id].extractions || !regions[id].discoveredSiteIds.includes(site(id, 'cache'))) ||
    Object.values(regions).filter(r => r.campEstablished).length > raw.claimedCacheRegionIds.length) return null;
  return { bodyId, regions, claimedCacheRegionIds: [...raw.claimedCacheRegionIds] };
}
function receiptSequence(id: unknown, owner: string, next: number): number | null {
  if (typeof id !== 'string' || id.length > 128) return null;
  const modern = /^px2-([a-z0-9]+)-([1-9][0-9]*)-(planet-[a-z0-9-]+)-r([123])-(low|high)$/.exec(id);
  const legacy = /^px-([a-z0-9]+)-([1-9][0-9]*)-(planet-[a-z0-9-]+)-(low|high)$/.exec(id);
  const match = modern ?? legacy;
  if (!match || match[1] !== hash(owner).toString(36) || !integer(Number(match[2]), 1, next - 1) || !planetaryRegionsV2(match[3]).length) return null;
  return Number(match[2]);
}
function readCheckpoint(raw: unknown, a: PlanetaryExpeditionActiveV2): PlanetaryExpeditionCheckpointV1 | null {
  const level = buildPlanetaryExpeditionLevelV2(a);
  if (!level || !record(raw) || !keys(raw, ['snapshot', 'retryCheckpoint', 'elapsed']) || raw.retryCheckpoint !== null ||
    !finite(raw.elapsed, 0, 86_400) || !planetarySceneCheckpointEnvelopeValidV1(raw.snapshot, a, level) ||
    (raw.snapshot.checkpoint as JsonObject).elapsed !== raw.elapsed) return null;
  return { snapshot: structuredClone(raw.snapshot), retryCheckpoint: null, elapsed: raw.elapsed };
}
function checkpointCompleted(a: PlanetaryExpeditionActiveV2): string[] {
  return (a.checkpoint?.snapshot.checkpoint as JsonObject | undefined)?.completedObjectives as string[] ?? [];
}
/** An active V1 scene remains owned by the V1 host. Only a closed journal is
 * migrated, preserving its receipts and knowledge without awarding a cache. */
export function normalizePlanetaryExpeditionsV2(raw: unknown, ownerCreatedAt: string): PlanetaryExpeditionsV2 | null {
  if (!ownerValid(ownerCreatedAt)) return null;
  if (raw === undefined) return emptyPlanetaryExpeditionsV2(ownerCreatedAt);
  if (!isBoundedJsonValue(raw) || !record(raw)) return null;
  if (raw.version === 1) {
    const old = normalizePlanetaryExpeditionsV1(raw, ownerCreatedAt);
    if (!old || old.active) return null;
    const migrated = emptyPlanetaryExpeditionsV2(ownerCreatedAt);
    migrated.nextSequence = old.nextSequence; migrated.settledRunIds = [...old.settledRunIds];
    for (const [bodyId, prior] of Object.entries(old.bodies)) {
      const body = emptyBody(bodyId), regionId = `${bodyId}-region-1`;
      body.regions[regionId] = { regionId, visited: prior.visitedRegionIds.includes(regionId), discoveredSiteIds: [...prior.discoveredSiteIds],
        completedRouteIds: [...prior.completedRouteIds], campEstablished: false, visits: prior.visits, extractions: prior.extractions,
        environmentSeconds: prior.environmentSeconds, lastOutcome: prior.lastOutcome };
      migrated.bodies[bodyId] = body;
    }
    return migrated;
  }
  if (raw.version !== 2 || !keys(raw, ['version', 'ownerCreatedAt', 'nextSequence', 'bodies', 'active', 'settledRunIds']) ||
    raw.ownerCreatedAt !== ownerCreatedAt || !integer(raw.nextSequence, 1, MAX) || !record(raw.bodies) || Object.keys(raw.bodies).length > 40 ||
    !Array.isArray(raw.settledRunIds) || raw.settledRunIds.length > 64 || new Set(raw.settledRunIds).size !== raw.settledRunIds.length) return null;
  const sequences = raw.settledRunIds.map(id => receiptSequence(id, ownerCreatedAt, raw.nextSequence as number));
  if (sequences.some(id => id === null) || new Set(sequences).size !== sequences.length) return null;
  const bodies: Record<string, PlanetaryExpeditionBodyV2> = {};
  for (const [id, value] of Object.entries(raw.bodies)) { const body = readBody(value, id); if (!body) return null; bodies[id] = body; }
  let active: PlanetaryExpeditionActiveV2 | null = null;
  if (raw.active !== null) {
    const a = raw.active;
    if (!record(a) || !keys(a, ['runId', 'bodyId', 'regionId', 'routeId', 'sequence', 'insertionSiteId', 'allocatedCampKit',
      'campEstablishedAtDeparture', 'cacheAvailableAtDeparture', 'environmentSecondsAtDeparture', 'elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture', 'checkpoint']) ||
      typeof a.bodyId !== 'string' || typeof a.regionId !== 'string' || !['low', 'high'].includes(String(a.routeId)) ||
      !integer(a.sequence, 1, raw.nextSequence - 1) || a.sequence !== raw.nextSequence - 1 ||
      !['landing', 'camp'].includes(String(a.insertionSiteId)) || typeof a.allocatedCampKit !== 'boolean' ||
      typeof a.campEstablishedAtDeparture !== 'boolean' || typeof a.cacheAvailableAtDeparture !== 'boolean' ||
      !finite(a.environmentSecondsAtDeparture, 0, 1_000_000_000) || !finite(a.elapsedGameMsAtDeparture, 0, MAX_TIME)) return null;
    const region = planetaryRegionV2(a.bodyId, a.regionId), body = bodies[a.bodyId], progress = body?.regions[a.regionId];
    const conditions = a.surfaceConditionsAtDeparture === null ? null : readPlanetarySurfaceConditionsV1(a.surfaceConditionsAtDeparture);
    if (!region || !body || !progress || !planetaryRegionAvailableV2(body, region.id) ||
      a.runId !== token(ownerCreatedAt, a.sequence, region.bodyId, region.index, String(a.routeId)) || raw.settledRunIds.includes(a.runId) ||
      a.surfaceConditionsAtDeparture !== null && !conditions || a.environmentSecondsAtDeparture !== progress.environmentSeconds ||
      a.cacheAvailableAtDeparture !== !body.claimedCacheRegionIds.includes(region.id) ||
      a.campEstablishedAtDeparture && !progress.campEstablished || a.insertionSiteId === 'camp' && !a.campEstablishedAtDeparture ||
      a.allocatedCampKit && a.campEstablishedAtDeparture) return null;
    active = { runId: a.runId as string, bodyId: region.bodyId, regionId: region.id, routeId: a.routeId as 'low' | 'high', sequence: a.sequence,
      insertionSiteId: a.insertionSiteId as 'landing' | 'camp', allocatedCampKit: a.allocatedCampKit,
      campEstablishedAtDeparture: a.campEstablishedAtDeparture, cacheAvailableAtDeparture: a.cacheAvailableAtDeparture,
      environmentSecondsAtDeparture: a.environmentSecondsAtDeparture, elapsedGameMsAtDeparture: a.elapsedGameMsAtDeparture,
      surfaceConditionsAtDeparture: conditions, checkpoint: null };
    if (a.checkpoint !== null) { const point = readCheckpoint(a.checkpoint, active); if (!point) return null; active.checkpoint = point; }
    if (progress.campEstablished && !active.campEstablishedAtDeparture &&
      (!active.allocatedCampKit || !checkpointCompleted(active).includes(objectiveId(active, 'camp')))) return null;
  }
  const state: PlanetaryExpeditionsV2 = { version: 2, ownerCreatedAt, nextSequence: raw.nextSequence, bodies, active, settledRunIds: [...raw.settledRunIds] as string[] };
  if (Object.keys(bodies).some(id => planetaryLogisticsV2(state, id).available < 0)) return null;
  return state;
}
export function beginPlanetaryExpeditionV2(previous: unknown, ownerCreatedAt: string, command: PlanetaryDepartureCommandV2,
  departure: PlanetaryExpeditionDepartureV1 = {}): PlanetaryExpeditionChangeV2 {
  const state = normalizePlanetaryExpeditionsV2(previous, ownerCreatedAt);
  const no = (message: string): PlanetaryExpeditionChangeV2 => ({ accepted: false, state, message });
  if (!state) return no('Le journal est invalide ou une sortie V1 doit d’abord être clôturée.');
  if (!isBoundedJsonValue(command) || !record(command) || Object.keys(command).some(k => !['bodyId', 'regionId', 'routeId', 'insertionSiteId', 'allocateCampKit'].includes(k)))
    return no('Choix de région invalide.');
  const region = planetaryRegionV2(command.bodyId, command.regionId), insertion = command.insertionSiteId ?? 'landing', allocate = command.allocateCampKit ?? false;
  if (!region || !['low', 'high'].includes(command.routeId) || !['landing', 'camp'].includes(insertion) || typeof allocate !== 'boolean') return no('Région, voie ou insertion inconnue.');
  if (state.active) return state.active.bodyId === region.bodyId && state.active.regionId === region.id && state.active.routeId === command.routeId &&
    state.active.insertionSiteId === insertion && state.active.allocatedCampKit === allocate
    ? { accepted: true, state, message: 'La même sortie reprend avec son allocation et son terrain inchangés.' } : no('Une sortie possède déjà le retour en attente.');
  const body = state.bodies[region.bodyId] ?? emptyBody(region.bodyId), progress = body.regions[region.id];
  if (!planetaryRegionAvailableV2(body, region.id)) return no('Rapporter le relevé de la région précédente avant ce départ.');
  if (insertion === 'camp' && !progress.campEstablished) return no('Ce camp n’est pas établi.');
  if (allocate && (progress.campEstablished || planetaryLogisticsV2(state, region.bodyId).available < 1)) return no('Aucun kit disponible ou ce camp est déjà établi.');
  if (!isBoundedJsonValue(departure) || !record(departure) || Object.keys(departure).some(k => !['elapsedGameMsAtDeparture', 'surfaceConditionsAtDeparture'].includes(k))) return no('Conditions de départ invalides.');
  const time = departure.elapsedGameMsAtDeparture ?? 0, conditions = departure.surfaceConditionsAtDeparture == null ? null : readPlanetarySurfaceConditionsV1(departure.surfaceConditionsAtDeparture);
  if (!finite(time, 0, MAX_TIME) || departure.surfaceConditionsAtDeparture != null && !conditions || state.nextSequence >= MAX) return no('Conditions de départ invalides ou limite de sorties atteinte.');
  return { accepted: true, state: { ...state, bodies: { ...state.bodies, [region.bodyId]: body }, nextSequence: state.nextSequence + 1,
    active: { runId: token(ownerCreatedAt, state.nextSequence, region.bodyId, region.index, command.routeId), bodyId: region.bodyId, regionId: region.id,
      routeId: command.routeId, sequence: state.nextSequence, insertionSiteId: insertion, allocatedCampKit: allocate,
      campEstablishedAtDeparture: progress.campEstablished, cacheAvailableAtDeparture: !body.claimedCacheRegionIds.includes(region.id),
      environmentSecondsAtDeparture: progress.environmentSeconds, elapsedGameMsAtDeparture: time, surfaceConditionsAtDeparture: conditions, checkpoint: null } },
    message: `Départ préparé vers ${region.name}.` };
}
function observe(state: PlanetaryExpeditionsV2, a: PlanetaryExpeditionActiveV2, completed: readonly string[]): PlanetaryExpeditionBodyV2 {
  const body = structuredClone(state.bodies[a.bodyId]), r = body.regions[a.regionId], level = buildPlanetaryExpeditionLevelV2(a)!;
  const found = new Set(r.discoveredSiteIds);
  for (const objective of level.authoredScene!.objectives) if (completed.includes(objective.id)) for (const point of objective.sites) found.add(point.id);
  r.discoveredSiteIds = [...found]; r.visited ||= completed.includes(objectiveId(a, 'insertion'));
  if (a.allocatedCampKit && completed.includes(objectiveId(a, 'camp'))) r.campEstablished = true;
  if (completed.includes(objectiveId(a, 'evidence')) && completed.includes(objectiveId(a, 'landmark')) && !r.completedRouteIds.includes(a.routeId)) r.completedRouteIds.push(a.routeId);
  return body;
}
export function checkpointPlanetaryExpeditionV2(previous: unknown, ownerCreatedAt: string, runId: unknown, payload: unknown): PlanetaryExpeditionChangeV2 {
  const state = normalizePlanetaryExpeditionsV2(previous, ownerCreatedAt);
  const no = (message: string): PlanetaryExpeditionChangeV2 => ({ accepted: false, state, message });
  if (!state?.active || state.active.runId !== runId || !isBoundedJsonValue(payload)) return no('Checkpoint étranger à la sortie active.');
  const a = state.active, point = readCheckpoint(payload, a);
  if (!point || a.checkpoint && point.elapsed < a.checkpoint.elapsed) return no('Checkpoint invalide ou antérieur.');
  const done = (point.snapshot.checkpoint as JsonObject).completedObjectives as string[];
  if (checkpointCompleted(a).some(id => !done.includes(id))) return no('Un checkpoint ne peut effacer les observations déjà enregistrées.');
  const oldRuntime = ((a.checkpoint?.snapshot.checkpoint as JsonObject | undefined)?.planetarySceneV1 as JsonObject | undefined)?.authoredRuntime as JsonObject | undefined;
  const nextRuntime = ((point.snapshot.checkpoint as JsonObject).planetarySceneV1 as JsonObject).authoredRuntime as JsonObject;
  if (oldRuntime && ((oldRuntime.completedSiteIds as string[]).some(id => !(nextRuntime.completedSiteIds as string[]).includes(id)) ||
    Object.entries(oldRuntime.heldSeconds as JsonObject).some(([id, seconds]) => Number((nextRuntime.heldSeconds as JsonObject)[id] ?? 0) < Number(seconds)))) return no('Les observations partielles ne peuvent reculer.');
  const body = observe(state, a, done);
  return { accepted: true, state: { ...state, bodies: { ...state.bodies, [a.bodyId]: body }, active: { ...a, checkpoint: point } },
    message: 'Position et opérations conservées ; toute installation confirmée reste sur place.' };
}
export function settlePlanetaryExpeditionV2(previous: unknown, ownerCreatedAt: string, runId: unknown, result: unknown): PlanetaryExpeditionChangeV2 {
  const state = normalizePlanetaryExpeditionsV2(previous, ownerCreatedAt);
  const no = (message: string): PlanetaryExpeditionChangeV2 => ({ accepted: false, state, message });
  if (!state?.active || state.active.runId !== runId || !record(result)) return no('Retour étranger, ancien ou déjà reçu.');
  // The live native result also contains optional combat fields. Read only our
  // four own data properties, without invoking an accessor from malformed JSON.
  const fields = ['missionId', 'outcome', 'elapsedSeconds', 'completedObjectiveIds'];
  const descriptors = Object.getOwnPropertyDescriptors(result);
  if (fields.some(key => !descriptors[key] || !('value' in descriptors[key])) ||
    !isBoundedJsonValue(Object.fromEntries(fields.map(key => [key, descriptors[key].value])))) return no('Résultat de région illisible.');
  const a = state.active, level = buildPlanetaryExpeditionLevelV2(a)!, scene = level.authoredScene!;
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
  r.visits = Math.min(MAX, r.visits + 1); r.extractions = Math.min(MAX, r.extractions + (extracted ? 1 : 0));
  r.environmentSeconds = Math.min(1_000_000_000, r.environmentSeconds + result.elapsedSeconds); r.lastOutcome = result.outcome as MissionResult['outcome'];
  if (extracted) {
    if (!r.discoveredSiteIds.includes(site(a.regionId, 'extraction'))) r.discoveredSiteIds.push(site(a.regionId, 'extraction'));
    if (a.cacheAvailableAtDeparture && done.includes(objectiveId(a, 'cache')) && !body.claimedCacheRegionIds.includes(a.regionId)) body.claimedCacheRegionIds.push(a.regionId);
  }
  return { accepted: true, state: { ...state, bodies: { ...state.bodies, [a.bodyId]: body }, active: null,
    settledRunIds: [...state.settledRunIds, a.runId].slice(-64) }, message: extracted
      ? 'Retour reçu une fois ; relevés et matériel réellement rapporté conservés.'
      : 'Sortie clôturée. Installations conservées, réservation inutilisée libérée ; aucune cache créditée.' };
}
/** Campaign write guard: reproduce an allowed operation instead of trusting
 * monotone-looking counters. This does not authenticate an untrusted client. */
export function isPlanetaryExpeditionsSuccessorV2(before: unknown, after: unknown, owner: string): boolean {
  const previous = normalizePlanetaryExpeditionsV2(before, owner), next = normalizePlanetaryExpeditionsV2(after, owner);
  if (!previous || !next) return false;
  const equal = (candidate: PlanetaryExpeditionChangeV2) => candidate.accepted && JSON.stringify(candidate.state) === JSON.stringify(next);
  if (JSON.stringify(previous) === JSON.stringify(next)) return true;
  if (!previous.active && next.active) {
    const a = next.active;
    return equal(beginPlanetaryExpeditionV2(previous, owner, { bodyId: a.bodyId, regionId: a.regionId, routeId: a.routeId,
      insertionSiteId: a.insertionSiteId, allocateCampKit: a.allocatedCampKit },
      { elapsedGameMsAtDeparture: a.elapsedGameMsAtDeparture, surfaceConditionsAtDeparture: a.surfaceConditionsAtDeparture }));
  }
  if (previous.active && next.active) return previous.active.runId === next.active.runId && next.active.checkpoint !== null &&
    equal(checkpointPlanetaryExpeditionV2(previous, owner, previous.active.runId, next.active.checkpoint));
  if (!previous.active || next.active) return false;
  const a = previous.active, oldRegion = previous.bodies[a.bodyId].regions[a.regionId], newRegion = next.bodies[a.bodyId]?.regions[a.regionId];
  const scene = buildPlanetaryExpeditionLevelV2(a)?.authoredScene;
  if (!newRegion || !scene) return false;
  const elapsedDifference = newRegion.environmentSeconds - oldRegion.environmentSeconds;
  for (let count = 0; count <= scene.objectives.length; count++) {
    const completedObjectiveIds = scene.objectives.slice(0, count).map(o => o.id);
    if (newRegion.lastOutcome === 'success') completedObjectiveIds.push(scene.extractionObjectiveId);
    // Addition then subtraction can lose an ulp. The saved checkpoint and hold
    // are real lower bounds; replay with those bounds, then require the exact
    // resulting ledger below. This also respects the bounded accumulated clock.
    const hold = scene.objectives.find(o => o.action === 'hold');
    const elapsed = Math.max(Math.min(86_400, elapsedDifference), a.checkpoint?.elapsed ?? 0,
      hold && completedObjectiveIds.includes(hold.id) ? hold.sites[0].holdSeconds ?? 4 : 0);
    if (equal(settlePlanetaryExpeditionV2(previous, owner, a.runId, { missionId: buildPlanetaryExpeditionLevelV2(a)!.world.missionId,
      outcome: newRegion.lastOutcome, elapsedSeconds: elapsed, completedObjectiveIds }))) return true;
  }
  return false;
}
