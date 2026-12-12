/** Two existing travelling species, 120 identified local individuals. The
 * native hunt owns their movement, perception, combat and serialized bodies. */
import type { EnemyArchetype } from '../types';
import { DIFFICULTY_BY_ID } from '../data';
import { ecologyV8EnemyForId } from '../ecologyV8';
import { ecologyV8RuntimeProfile } from '../ecologyEncounterV8';
import { huntPlanetaryFaunaSpriteV3 } from '../huntPlanetaryFaunaSpriteV3';
import type { HuntAuthoredActorV1 } from './huntAuthoredObjectivesV1';
import type { HuntCustomLevelV1 } from './huntCustomLevelV1';
import { isBoundedJsonValue } from './activeHuntSave';
import { planetaryRegionV2 } from './planetaryRegionsV2';

export type PlanetaryFaunaRosterIdV3 = 'common--interplanetary-scavenger' | 'common--spore-tick';
export interface PlanetarySceneIdentityV3 {
  readonly version: 3;
  readonly runId: string;
  readonly bodyId: string;
  readonly regionId: string;
  readonly routeId: 'low' | 'high';
}
export interface PlanetaryFaunaAtDepartureV3 {
  readonly actorId: string;
  readonly rosterId: PlanetaryFaunaRosterIdV3;
  readonly healthRatio: number;
  readonly observed: boolean;
}
export interface PlanetaryFaunaProgressV3 extends PlanetaryFaunaAtDepartureV3 {
  readonly firstObservedGameMs: number | null;
}
export interface PlanetaryEncounterActorReportV3 {
  readonly actorId: string;
  readonly rosterId: PlanetaryFaunaRosterIdV3;
  readonly active: boolean;
  readonly alive: boolean;
  readonly health: number;
  readonly maxHealth: number;
  readonly scanned: boolean;
  readonly observedAtSeconds: number | null;
}
export interface PlanetaryEncounterReportV3 extends PlanetarySceneIdentityV3 {
  readonly elapsedSeconds: number;
  readonly actors: readonly PlanetaryEncounterActorReportV3[];
}
export interface PlanetaryFaunaEncounterV3 {
  readonly actorId: string;
  readonly bodyId: string;
  readonly regionId: string;
  readonly rosterId: PlanetaryFaunaRosterIdV3;
  readonly label: string;
  readonly provenance: string;
  readonly width: number;
  readonly height: number;
  readonly health: number;
  readonly damage: number;
  readonly moveSpeed: number;
  readonly combatArchetype: EnemyArchetype;
  readonly sheetPath: string;
}

export const PLANETARY_FAUNA_RATIO_EPSILON_V3 = 1e-12;
const MAX_TIME = 31_557_600_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(n => Object.hasOwn(v, n));
const hash = (s: string) => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return n >>> 0; };

const SPECIES = {
  'common--interplanetary-scavenger': {
    label: 'Charognard interplanétaire', width: 98, height: 82, health: 72, damage: 5, moveSpeed: 58,
    combatArchetype: 'razor-hound' as const,
    sheetPath: '/game/sprites/v8/ecology/common/interplanetary-scavenger-sheet.png',
    provenance: 'Espèce voyageuse du catalogue V8, associée aux cargos ; individu local de la région.',
  },
  'common--spore-tick': {
    label: 'Tique à spores voyageuse', width: 90, height: 75, health: 44, damage: 3, moveSpeed: 46,
    combatArchetype: 'razor-hound' as const,
    sheetPath: '/game/sprites/v8/ecology/common/spore-tick-sheet.png',
    provenance: 'Parasite de cargaison du catalogue V8 ; individu local de la région.',
  },
} satisfies Record<PlanetaryFaunaRosterIdV3, Omit<PlanetaryFaunaEncounterV3, 'actorId' | 'bodyId' | 'regionId' | 'rosterId'>>;

export function planetaryFaunaEncounterV3(bodyId: unknown, regionId: unknown): Readonly<PlanetaryFaunaEncounterV3> | null {
  const region = planetaryRegionV2(bodyId, regionId);
  if (!region) return null;
  const rosterId: PlanetaryFaunaRosterIdV3 = hash(region.id) % 2 === 0 ? 'common--interplanetary-scavenger' : 'common--spore-tick';
  return Object.freeze({ actorId: `${region.id}-fauna`, bodyId: region.bodyId, regionId: region.id, rosterId, ...SPECIES[rosterId] });
}

export function planetarySceneIdentityValidV3(value: unknown): value is PlanetarySceneIdentityV3 {
  if (!record(value) || value.version !== 3 || typeof value.runId !== 'string' || value.runId.length > 128 ||
    typeof value.bodyId !== 'string' || typeof value.regionId !== 'string' || value.routeId !== 'low' && value.routeId !== 'high') return false;
  const region = planetaryRegionV2(value.bodyId, value.regionId);
  return !!region && /^px3-[a-z0-9]+-[1-9][0-9]*-planet-[a-z0-9-]+-r[123]-(?:low|high)$/.test(value.runId) &&
    value.runId.endsWith(`-${region.bodyId}-r${region.index}-${value.routeId}`);
}

export function initialPlanetaryFaunaV3(bodyId: unknown, regionId: unknown): PlanetaryFaunaProgressV3 | null {
  const contact = planetaryFaunaEncounterV3(bodyId, regionId);
  return contact ? { actorId: contact.actorId, rosterId: contact.rosterId, healthRatio: 1, observed: false, firstObservedGameMs: null } : null;
}

export function readPlanetaryFaunaDepartureV3(raw: unknown, bodyId: string, regionId: string): PlanetaryFaunaAtDepartureV3 | null {
  const contact = planetaryFaunaEncounterV3(bodyId, regionId);
  if (!contact || !isBoundedJsonValue(raw) || !record(raw) || !keys(raw, ['actorId', 'rosterId', 'healthRatio', 'observed']) ||
    raw.actorId !== contact.actorId || raw.rosterId !== contact.rosterId || !finite(raw.healthRatio, 0, 1) || typeof raw.observed !== 'boolean') return null;
  return { actorId: contact.actorId, rosterId: contact.rosterId, healthRatio: raw.healthRatio, observed: raw.observed };
}

export function readPlanetaryFaunaProgressV3(raw: unknown, bodyId: string, regionId: string): PlanetaryFaunaProgressV3 | null {
  if (!isBoundedJsonValue(raw) || !record(raw) || !keys(raw, ['actorId', 'rosterId', 'healthRatio', 'observed', 'firstObservedGameMs']) ||
    raw.firstObservedGameMs !== null && !finite(raw.firstObservedGameMs, 0, MAX_TIME + 86_400_000)) return null;
  const base = readPlanetaryFaunaDepartureV3({ actorId: raw.actorId, rosterId: raw.rosterId, healthRatio: raw.healthRatio, observed: raw.observed }, bodyId, regionId);
  if (!base || base.observed !== (raw.firstObservedGameMs !== null)) return null;
  return { ...base, firstObservedGameMs: raw.firstObservedGameMs as number | null };
}

/** Same ground support and individual on both approaches. Its camp/entrance
 * prerequisite prevents a threat from appearing during insertion. */
export function planetaryFaunaActorV3(bodyId: string, regionId: string, level: HuntCustomLevelV1,
  departure: PlanetaryFaunaAtDepartureV3): HuntAuthoredActorV1 | null {
  const contact = planetaryFaunaEncounterV3(bodyId, regionId), region = planetaryRegionV2(bodyId, regionId);
  if (!contact || !region || !readPlanetaryFaunaDepartureV3(departure, bodyId, regionId) || !level.authoredScene) return null;
  const x = level.world.width - 1000;
  const enabledAfter = level.authoredScene.objectives.find(o => o.id.endsWith(region.kind === 'interior' ? '-entry' : '-camp'))?.id;
  const sprite = huntPlanetaryFaunaSpriteV3(contact.rosterId);
  if (!enabledAfter || !sprite) return null;
  return { id: contact.actorId, rosterId: contact.rosterId, label: contact.label, disposition: 'hostile',
    x, y: level.world.floorY, width: contact.width, height: contact.height, facing: -1,
    sprite,
    combatArchetype: contact.combatArchetype, health: contact.health, damage: contact.damage, moveSpeed: contact.moveSpeed,
    patrol: { minX: x - 120, maxX: x + 120 }, enabledAfter,
    planetaryFaunaV3: { rosterId: contact.rosterId, healthRatio: departure.healthRatio, observed: departure.observed } };
}

/** LOS is measured by the host against its actual world geometry. This helper
 * adds body/activation/range checks; a site or corpse cannot substitute for life. */
export function planetaryFaunaCanObserveV3(player: { x: number; y: number; width: number; height: number; health: number },
  actor: { x: number; y: number; width: number; height: number; health: number; alive: boolean; active: boolean }, hasLineOfSight: boolean): boolean {
  if (!hasLineOfSight || !actor.alive || !actor.active || !(actor.health > 0) || !(player.health > 0) ||
    ![player.x, player.y, player.width, player.height, actor.x, actor.y, actor.width, actor.height].every(Number.isFinite)) return false;
  const px = player.x + player.width / 2, py = player.y + player.height / 2;
  const ax = actor.x + actor.width / 2, ay = actor.y + actor.height / 2;
  return Math.abs(py - ay) <= 160 && Math.hypot(px - ax, py - ay) <= 230;
}

export function readPlanetaryEncounterReportV3(raw: unknown, identity: PlanetarySceneIdentityV3,
  elapsedSeconds?: number): PlanetaryEncounterReportV3 | null {
  if (!planetarySceneIdentityValidV3(identity) || !isBoundedJsonValue(raw) || !record(raw) ||
    !keys(raw, ['version', 'runId', 'bodyId', 'regionId', 'routeId', 'elapsedSeconds', 'actors']) ||
    raw.version !== 3 || raw.runId !== identity.runId || raw.bodyId !== identity.bodyId || raw.regionId !== identity.regionId || raw.routeId !== identity.routeId ||
    !finite(raw.elapsedSeconds, 0, 86_400) || elapsedSeconds !== undefined && raw.elapsedSeconds !== elapsedSeconds ||
    !Array.isArray(raw.actors) || raw.actors.length !== 1) return null;
  const actor = raw.actors[0], contact = planetaryFaunaEncounterV3(identity.bodyId, identity.regionId)!;
  if (!record(actor) || !keys(actor, ['actorId', 'rosterId', 'active', 'alive', 'health', 'maxHealth', 'scanned', 'observedAtSeconds']) ||
    actor.actorId !== contact.actorId || actor.rosterId !== contact.rosterId || typeof actor.active !== 'boolean' || typeof actor.alive !== 'boolean' ||
    !finite(actor.maxHealth, 1, 10_000) || !finite(actor.health, 0, actor.maxHealth) || actor.alive !== (actor.health > 0) ||
    typeof actor.scanned !== 'boolean' || actor.observedAtSeconds !== null && !finite(actor.observedAtSeconds, 0, raw.elapsedSeconds) ||
    !actor.scanned && actor.observedAtSeconds !== null || actor.observedAtSeconds !== null && !actor.active) return null;
  const profile = ecologyV8RuntimeProfile(ecologyV8EnemyForId(contact.rosterId)!);
  if (!Object.values(DIFFICULTY_BY_ID).some(difficulty => actor.maxHealth === contact.health * difficulty.enemyHealthMultiplier * profile.healthScale)) return null;
  return { version: 3, runId: identity.runId, bodyId: identity.bodyId, regionId: identity.regionId, routeId: identity.routeId,
    elapsedSeconds: raw.elapsedSeconds, actors: [{ actorId: contact.actorId, rosterId: contact.rosterId, active: actor.active, alive: actor.alive,
      health: actor.health, maxHealth: actor.maxHealth, scanned: actor.scanned, observedAtSeconds: actor.observedAtSeconds as number | null }] };
}

/** Read only the real native actor. Extra actors, foreign identities and an
 * invalid observation timestamp are refused, never silently filtered away. */
export function planetaryEncounterReportFromNativeV3(identity: PlanetarySceneIdentityV3, elapsedSeconds: number,
  enemies: unknown): PlanetaryEncounterReportV3 | null {
  if (!planetarySceneIdentityValidV3(identity) || !Array.isArray(enemies) || enemies.length !== 1) return null;
  const enemy: unknown = enemies[0], contact = planetaryFaunaEncounterV3(identity.bodyId, identity.regionId)!;
  if (!record(enemy) || enemy.id !== contact.actorId || enemy.authoredActorIdV1 !== contact.actorId || enemy.authoredRosterIdV1 !== contact.rosterId) return null;
  return readPlanetaryEncounterReportV3({ ...identity, elapsedSeconds,
    actors: [{ actorId: enemy.id, rosterId: enemy.authoredRosterIdV1, active: enemy.active, alive: enemy.alive,
      health: enemy.health, maxHealth: enemy.maxHealth, scanned: enemy.scanned, observedAtSeconds: enemy.planetaryObservedAtV3 ?? null }] }, identity, elapsedSeconds);
}

/** Accept only damage or a genuine scan. Tiny arithmetic excess is clamped to
 * the previous ratio, so accepting floating error can never grant healing. */
export function planetaryFaunaProgressFromReportV3(previous: PlanetaryFaunaProgressV3, departure: PlanetaryFaunaAtDepartureV3,
  report: PlanetaryEncounterReportV3, elapsedGameMsAtDeparture: number,
  previousReport: PlanetaryEncounterReportV3 | null = null): PlanetaryFaunaProgressV3 | null {
  const actor = report.actors[0];
  if (!actor || actor.actorId !== previous.actorId || actor.rosterId !== previous.rosterId ||
    previous.actorId !== departure.actorId || previous.rosterId !== departure.rosterId ||
    !finite(elapsedGameMsAtDeparture, 0, MAX_TIME) || previous.observed && !actor.scanned || departure.observed && !actor.scanned ||
    actor.scanned && !departure.observed && actor.observedAtSeconds === null) return null;
  const ratio = actor.health / actor.maxHealth;
  if (ratio > previous.healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V3 || ratio > departure.healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V3 ||
    previous.healthRatio === 0 && actor.alive || departure.healthRatio === 0 && actor.alive) return null;
  const prior = previousReport?.actors[0];
  if (prior && (actor.maxHealth !== prior.maxHealth || report.elapsedSeconds < previousReport!.elapsedSeconds ||
    actor.health / actor.maxHealth > prior.health / prior.maxHealth + PLANETARY_FAUNA_RATIO_EPSILON_V3 ||
    prior.scanned && !actor.scanned || prior.observedAtSeconds !== null && actor.observedAtSeconds !== prior.observedAtSeconds ||
    !prior.alive && actor.alive)) return null;
  return { actorId: previous.actorId, rosterId: previous.rosterId, healthRatio: Math.min(previous.healthRatio, departure.healthRatio, ratio),
    observed: previous.observed || actor.scanned,
    firstObservedGameMs: previous.firstObservedGameMs ?? (actor.scanned && actor.observedAtSeconds !== null
      ? elapsedGameMsAtDeparture + actor.observedAtSeconds * 1000 : null) };
}
