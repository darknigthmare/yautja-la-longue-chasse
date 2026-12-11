/**
 * Source-specific envelope for an expedition hosted by HuntCanvas.
 * The native hunt decoder still validates player, equipment and physics.
 * This module binds its snapshot to one departure and preserves the actual
 * authored operations, which legacy authored levels intentionally do not save.
 */
import { activeHuntSnapshotChecksum, isBoundedJsonValue, type JsonObject } from './activeHuntSave';
import { huntCustomLevelBindingV1, type HuntCustomLevelV1 } from './huntCustomLevelV1';
import type { HuntAuthoredRuntimeV1, HuntAuthoredSceneV1 } from './huntAuthoredObjectivesV1';

export interface PlanetarySceneIdentityV1 {
  runId: string;
  bodyId: string;
  routeId: 'low' | 'high';
  /** Required by px2 regional runs; legacy px runs keep their original marker. */
  regionId?: string;
}
export interface PlanetarySceneMarkerV1 extends PlanetarySceneIdentityV1 {
  version: 1 | 2;
  authoredRuntime: HuntAuthoredRuntimeV1;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const onlyKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const stringsIn = (value: unknown, allowed: readonly string[]): value is string[] => Array.isArray(value) && value.length <= allowed.length &&
  new Set(value).size === value.length && value.every(item => typeof item === 'string' && allowed.includes(item));

function identityValid(identity: PlanetarySceneIdentityV1): boolean {
  if (!record(identity) || typeof identity.runId !== 'string' || identity.runId.length > 128 ||
    typeof identity.bodyId !== 'string' || !/^planet-[a-z0-9-]+$/.test(identity.bodyId) ||
    identity.routeId !== 'low' && identity.routeId !== 'high') return false;
  if (identity.runId.startsWith('px2-')) {
    const index = typeof identity.regionId === 'string' && identity.regionId.startsWith(identity.bodyId + '-region-')
      ? identity.regionId.slice((identity.bodyId + '-region-').length) : '';
    return /^[123]$/.test(index) && /^px2-[a-z0-9]+-[1-9][0-9]*-[a-z0-9-]+-r[123]-(?:low|high)$/.test(identity.runId) &&
      identity.runId.endsWith(`-${identity.bodyId}-r${index}-${identity.routeId}`);
  }
  return (identity.regionId === undefined || identity.regionId === `${identity.bodyId}-region-1`) &&
    /^px-[a-z0-9]+-[1-9][0-9]*-[a-z0-9-]+-(?:low|high)$/.test(identity.runId) &&
    identity.runId.endsWith(`-${identity.bodyId}-${identity.routeId}`);
}

function readAuthoredRuntime(raw: unknown, completed: readonly string[], scene: HuntAuthoredSceneV1, elapsed: number): HuntAuthoredRuntimeV1 | null {
  if (!record(raw) || !onlyKeys(raw, ['completedSiteIds', 'heldSeconds', 'lastMessage']) || !record(raw.heldSeconds) ||
    !stringsIn(raw.completedSiteIds, scene.objectives.flatMap(objective => objective.sites.map(site => site.id))) ||
    raw.lastMessage !== null && (typeof raw.lastMessage !== 'string' || raw.lastMessage.length > 400)) return null;
  const held: Record<string, number> = {};
  const holdSites = scene.objectives.filter(objective => objective.action === 'hold').flatMap(objective => objective.sites);
  for (const [siteId, seconds] of Object.entries(raw.heldSeconds)) {
    const site = holdSites.find(site => site.id === siteId);
    if (!site || !finite(seconds, 0, Math.min(site.holdSeconds ?? 5, elapsed))) return null;
    held[siteId] = seconds;
  }
  const sitesDone = new Set(raw.completedSiteIds), objectivesDone = new Set(completed);
  for (const objective of scene.objectives) {
    const anySiteDone = objective.sites.some(site => sitesDone.has(site.id));
    const allSitesDone = objective.sites.length > 0 && (objective.sitePolicy === 'any'
      ? anySiteDone : objective.sites.every(site => sitesDone.has(site.id)));
    if ((anySiteDone || objectivesDone.has(objective.id)) && !objective.requires.every(id => objectivesDone.has(id))) return null;
    if (objectivesDone.has(objective.id) !== allSitesDone) return null;
    if (objective.action === 'hold' && objective.sites.some(site => sitesDone.has(site.id) &&
      (held[site.id] ?? 0) < (site.holdSeconds ?? 5))) return null;
  }
  return { completedSiteIds: [...raw.completedSiteIds], heldSeconds: held, lastMessage: raw.lastMessage as string | null };
}

/** No result or extraction is minted by a snapshot. A finished scene is
 * received through its live result callback instead of being resumed. */
export function planetarySceneCheckpointEnvelopeValidV1(snapshot: unknown, identity: PlanetarySceneIdentityV1,
  level: HuntCustomLevelV1 | null | undefined): snapshot is JsonObject {
  if (!identityValid(identity)) return false;
  const regional = identity.runId.startsWith('px2-');
  const expectedLevelId = regional ? `exp2-${identity.regionId}-${identity.routeId}` : `exp-${identity.bodyId}-${identity.routeId}`;
  if (!level?.authoredScene || level.id !== expectedLevelId ||
    !isBoundedJsonValue(snapshot) || !record(snapshot) || snapshot.version !== 1 ||
    !Number.isSafeInteger(snapshot.nextCheckpointIndex) || snapshot.nextCheckpointIndex !== 0 ||
    typeof snapshot.checksum !== 'string' || !record(snapshot.checkpoint) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum) return false;
  const point = snapshot.checkpoint, marker = point.planetarySceneV1, scene = level.authoredScene;
  const binding = huntCustomLevelBindingV1(level)!;
  if (!record(marker) || !onlyKeys(marker, ['version', 'runId', 'bodyId', 'routeId', 'authoredRuntime', ...(regional ? ['regionId'] : [])]) || marker.version !== (regional ? 2 : 1) ||
    marker.runId !== identity.runId || marker.bodyId !== identity.bodyId || marker.routeId !== identity.routeId ||
    regional && marker.regionId !== identity.regionId ||
    !record(point.customLevelV1) || !onlyKeys(point.customLevelV1, ['id', 'fingerprint']) ||
    point.customLevelV1.id !== binding.id || point.customLevelV1.fingerprint !== binding.fingerprint ||
    !finite(point.elapsed, 0, 86_400) || !['target', 'extraction'].includes(String(point.phase)) ||
    !stringsIn(point.completedObjectives, scene.objectives.map(objective => objective.id)) ||
    !record(point.player) || !finite(point.player.health, Number.EPSILON, 100_000) ||
    !record(point.bossMechanics) || point.bossMechanics.missionId !== level.world.missionId ||
    !record(point.boss) || point.boss.active !== false || point.boss.alive !== false || point.boss.health !== 0 ||
    !Array.isArray(point.enemies) || point.enemies.length !== 0 ||
    point.trophyCarried !== false || point.trophyClaim !== null || point.trophyQuality !== null ||
    point.badBloodNativeV3 !== undefined || point.reserveCaptureV2 !== undefined || point.boardingReturnV13 !== undefined) return false;
  const completedObjectives = point.completedObjectives;
  const runtime = readAuthoredRuntime(marker.authoredRuntime, completedObjectives, scene, point.elapsed);
  if (!runtime) return false;
  const allObserved = scene.objectives.every(objective => completedObjectives.includes(objective.id));
  if (point.phase === 'extraction' && !allObserved) return false;
  if (record(point.dropShip) && point.dropShip.phase === 'complete') return false;
  return true;
}

/** Add the authored state to a fresh native snapshot without mutating it.
 * Integrity is a corruption check, never an authentication signature. */
export function stampPlanetarySceneCheckpointV1(snapshot: JsonObject, identity: PlanetarySceneIdentityV1,
  level: HuntCustomLevelV1, authoredRuntime: HuntAuthoredRuntimeV1): JsonObject | null {
  if (!identityValid(identity) || !isBoundedJsonValue(snapshot) || !record(snapshot.checkpoint) ||
    activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)) !== snapshot.checksum || !isBoundedJsonValue(authoredRuntime)) return null;
  const next = structuredClone(snapshot);
  const point = next.checkpoint as JsonObject;
  const previous = point.planetarySceneV1;
  if (previous !== undefined && (!record(previous) || previous.runId !== identity.runId ||
    previous.bodyId !== identity.bodyId || previous.routeId !== identity.routeId ||
    identity.runId.startsWith('px2-') && previous.regionId !== identity.regionId)) return null;
  const regional = identity.runId.startsWith('px2-');
  point.planetarySceneV1 = { version: regional ? 2 : 1, runId: identity.runId, bodyId: identity.bodyId, routeId: identity.routeId,
    ...(regional ? { regionId: identity.regionId! } : {}),
    authoredRuntime: structuredClone(authoredRuntime) as unknown as JsonObject };
  next.checksum = activeHuntSnapshotChecksum(JSON.stringify(point));
  return planetarySceneCheckpointEnvelopeValidV1(next, identity, level) ? next : null;
}

export function planetarySceneRuntimeFromCheckpointV1(snapshot: unknown, identity: PlanetarySceneIdentityV1,
  level: HuntCustomLevelV1): HuntAuthoredRuntimeV1 | null {
  if (!planetarySceneCheckpointEnvelopeValidV1(snapshot, identity, level)) return null;
  const marker = (snapshot.checkpoint as JsonObject).planetarySceneV1 as JsonObject;
  return structuredClone(marker.authoredRuntime) as unknown as HuntAuthoredRuntimeV1;
}
