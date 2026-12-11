/** V3 alone admits its identified fauna. The V1/V2 codec remains unchanged.
 * Detailed native physics/equipment validation belongs to the native decoder. */
import { DIFFICULTY_BY_ID } from '../data';
import { ecologyV8EnemyForId } from '../ecologyV8';
import { ecologyV8RuntimeProfile } from '../ecologyEncounterV8';
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { huntCustomLevelBindingV1, type HuntCustomLevelV1 } from './huntCustomLevelV1';
import type { HuntAuthoredRuntimeV1, HuntAuthoredSceneV1 } from './huntAuthoredObjectivesV1';
import { planetarySceneIdentityValidV3, planetaryFaunaEncounterV3, planetaryEncounterReportFromNativeV3,
  readPlanetaryEncounterReportV3, PLANETARY_FAUNA_RATIO_EPSILON_V3,
  type PlanetaryEncounterReportV3, type PlanetarySceneIdentityV3 } from './planetaryFaunaV3';
export type { PlanetarySceneIdentityV3 } from './planetaryFaunaV3';
export interface PlanetarySceneMarkerV3 extends PlanetarySceneIdentityV3 {
  readonly authoredRuntime: HuntAuthoredRuntimeV1;
  readonly encounterReport: PlanetaryEncounterReportV3;
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(n => Object.hasOwn(v, n));
const strings = (v: unknown, allowed: readonly string[]): v is string[] => Array.isArray(v) && v.length <= allowed.length &&
  new Set(v).size === v.length && v.every(x => typeof x === 'string' && allowed.includes(x));

function readRuntime(raw: unknown, completed: readonly string[], scene: HuntAuthoredSceneV1, elapsed: number): HuntAuthoredRuntimeV1 | null {
  if (!record(raw) || !keys(raw, ['completedSiteIds', 'heldSeconds', 'lastMessage']) || !record(raw.heldSeconds) ||
    !strings(raw.completedSiteIds, scene.objectives.flatMap(o => o.sites.map(s => s.id))) ||
    raw.lastMessage !== null && (typeof raw.lastMessage !== 'string' || raw.lastMessage.length > 400)) return null;
  const held: Record<string, number> = {};
  const holds = scene.objectives.filter(o => o.action === 'hold').flatMap(o => o.sites);
  for (const [id, seconds] of Object.entries(raw.heldSeconds)) {
    const site = holds.find(s => s.id === id);
    if (!site || !finite(seconds, 0, Math.min(site.holdSeconds ?? 5, elapsed))) return null;
    held[id] = seconds;
  }
  const sites = new Set(raw.completedSiteIds), done = new Set(completed);
  for (const objective of scene.objectives) {
    const any = objective.sites.some(site => sites.has(site.id));
    const all = objective.sites.length > 0 && (objective.sitePolicy === 'any' ? any : objective.sites.every(site => sites.has(site.id)));
    if ((any || done.has(objective.id)) && !objective.requires.every(id => done.has(id)) || done.has(objective.id) !== all ||
      objective.action === 'hold' && objective.sites.some(site => sites.has(site.id) && (held[site.id] ?? 0) < (site.holdSeconds ?? 5))) return null;
  }
  return { completedSiteIds: [...raw.completedSiteIds], heldSeconds: held, lastMessage: raw.lastMessage as string | null };
}

function nativeFaunaMatches(raw: unknown, level: HuntCustomLevelV1, identity: PlanetarySceneIdentityV3,
  completed: readonly string[], elapsed: number): boolean {
  const expected = level.authoredScene?.actors;
  if (!expected || expected.length !== 1 || !Array.isArray(raw) || raw.length !== 1) return false;
  const definition = expected[0], enemy: unknown = raw[0], meta = definition.planetaryFaunaV3;
  const contact = planetaryFaunaEncounterV3(identity.bodyId, identity.regionId);
  const ecology = contact && ecologyV8EnemyForId(contact.rosterId);
  if (!contact || !ecology || !meta || !record(enemy) || definition.id !== contact.actorId || definition.rosterId !== contact.rosterId ||
    enemy.id !== contact.actorId || enemy.authoredActorIdV1 !== contact.actorId || enemy.authoredRosterIdV1 !== contact.rosterId ||
    enemy.archetype !== contact.rosterId || enemy.boss !== false || enemy.width !== definition.width || enemy.height !== definition.height ||
    enemy.factionId !== `authored:${level.authoredScene!.missionKey}` ||
    enemy.patrolLeft !== (definition.patrol?.minX ?? definition.x - 100) - definition.width / 2 ||
    enemy.patrolRight !== (definition.patrol?.maxX ?? definition.x + 100) - definition.width / 2 ||
    !finite(enemy.x, -512, level.world.width + 512) || !finite(enemy.y, -1000, level.world.floorY + 1000) ||
    !finite(enemy.maxHealth, 1, 10_000) || !finite(enemy.health, 0, enemy.maxHealth) ||
    enemy.health / enemy.maxHealth > meta.healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V3 || meta.healthRatio === 0 && enemy.alive !== false ||
    meta.observed && enemy.scanned !== true || !meta.observed && enemy.scanned === true && enemy.planetaryObservedAtV3 === undefined ||
    definition.enabledAfter && enemy.active !== completed.includes(definition.enabledAfter)) return false;
  const profile = ecologyV8RuntimeProfile(ecology);
  if (enemy.kind !== profile.kind || enemy.moveSpeed !== definition.moveSpeed! * profile.speedScale ||
    !Object.values(DIFFICULTY_BY_ID).some(difficulty => enemy.maxHealth === definition.health! * difficulty.enemyHealthMultiplier * profile.healthScale &&
      enemy.damage === definition.damage! * difficulty.enemyDamageMultiplier * profile.damageScale)) return false;
  return !!planetaryEncounterReportFromNativeV3(identity, elapsed, raw);
}

export function planetarySceneCheckpointEnvelopeValidV3(snapshot: unknown, identity: PlanetarySceneIdentityV3,
  level: HuntCustomLevelV1 | null | undefined): snapshot is JsonObject {
  if (!planetarySceneIdentityValidV3(identity) || !level?.authoredScene || level.id !== `exp3-${identity.regionId}-${identity.routeId}` ||
    !isBoundedJsonValue(snapshot) || !record(snapshot) || snapshot.version !== 1 || snapshot.nextCheckpointIndex !== 0 ||
    typeof snapshot.checksum !== 'string' || !record(snapshot.checkpoint) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum) return false;
  const point = snapshot.checkpoint, marker = point.planetarySceneV3, scene = level.authoredScene;
  const binding = huntCustomLevelBindingV1(level)!;
  if (point.planetarySceneV1 !== undefined || !record(marker) ||
    !keys(marker, ['version', 'runId', 'bodyId', 'regionId', 'routeId', 'authoredRuntime', 'encounterReport']) ||
    marker.version !== 3 || marker.runId !== identity.runId || marker.bodyId !== identity.bodyId || marker.regionId !== identity.regionId || marker.routeId !== identity.routeId ||
    !record(point.customLevelV1) || !keys(point.customLevelV1, ['id', 'fingerprint']) || point.customLevelV1.id !== binding.id || point.customLevelV1.fingerprint !== binding.fingerprint ||
    !finite(point.elapsed, 0, 86_400) || !['target', 'extraction'].includes(String(point.phase)) ||
    !strings(point.completedObjectives, scene.objectives.map(o => o.id)) ||
    !record(point.player) || !finite(point.player.health, Number.EPSILON, 100_000) ||
    !record(point.bossMechanics) || point.bossMechanics.missionId !== level.world.missionId ||
    !record(point.boss) || point.boss.active !== false || point.boss.alive !== false || point.boss.health !== 0 ||
    point.trophyCarried !== false || point.trophyClaim !== null || point.trophyQuality !== null ||
    point.badBloodNativeV3 !== undefined || point.reserveCaptureV2 !== undefined || point.boardingReturnV13 !== undefined ||
    !nativeFaunaMatches(point.enemies, level, identity, point.completedObjectives, point.elapsed)) return false;
  const report = readPlanetaryEncounterReportV3(marker.encounterReport, identity, point.elapsed);
  const nativeReport = planetaryEncounterReportFromNativeV3(identity, point.elapsed, point.enemies);
  if (!report || JSON.stringify(report) !== JSON.stringify(nativeReport) ||
    !readRuntime(marker.authoredRuntime, point.completedObjectives, scene, point.elapsed)) return false;
  const completed = point.completedObjectives;
  const observedAt = report.actors[0].observedAtSeconds;
  const minimumActivationTime = scene.objectives.find(o => o.id.endsWith('-camp'))?.sites[0]?.holdSeconds ?? 0;
  if (observedAt !== null && observedAt < minimumActivationTime ||
    point.phase === 'extraction' && scene.objectives.some(o => !completed.includes(o.id))) return false;
  return !record(point.dropShip) || point.dropShip.phase !== 'complete';
}

export function stampPlanetarySceneCheckpointV3(snapshot: JsonObject, identity: PlanetarySceneIdentityV3,
  level: HuntCustomLevelV1, authoredRuntime: HuntAuthoredRuntimeV1): JsonObject | null {
  if (!planetarySceneIdentityValidV3(identity) || !isBoundedJsonValue(snapshot) || !record(snapshot.checkpoint) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum || !isBoundedJsonValue(authoredRuntime) ||
    snapshot.checkpoint.planetarySceneV1 !== undefined) return null;
  const previous = snapshot.checkpoint.planetarySceneV3;
  if (previous !== undefined && (!record(previous) || previous.version !== 3 || previous.runId !== identity.runId ||
    previous.bodyId !== identity.bodyId || previous.regionId !== identity.regionId || previous.routeId !== identity.routeId)) return null;
  const report = planetaryEncounterReportFromNativeV3(identity, Number(snapshot.checkpoint.elapsed), snapshot.checkpoint.enemies);
  if (!report) return null;
  const next = structuredClone(snapshot), point = next.checkpoint as JsonObject;
  point.planetarySceneV3 = { version: 3, runId: identity.runId, bodyId: identity.bodyId, regionId: identity.regionId, routeId: identity.routeId,
    authoredRuntime: structuredClone(authoredRuntime), encounterReport: report } as unknown as JsonObject;
  next.checksum = activeHuntSnapshotChecksum(JSON.stringify(point));
  return planetarySceneCheckpointEnvelopeValidV3(next, identity, level) ? next : null;
}

export function planetarySceneRuntimeFromCheckpointV3(snapshot: unknown, identity: PlanetarySceneIdentityV3,
  level: HuntCustomLevelV1): HuntAuthoredRuntimeV1 | null {
  if (!planetarySceneCheckpointEnvelopeValidV3(snapshot, identity, level)) return null;
  return structuredClone(((snapshot.checkpoint as JsonObject).planetarySceneV3 as JsonObject).authoredRuntime) as unknown as HuntAuthoredRuntimeV1;
}
