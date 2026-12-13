/** Additive regional encounters. The 120 V3 individuals remain first and
 * unchanged; named outside incursions add ten persistent actors at eight sites.
 * These original campaign placements neither identify indigenous inhabitants
 * nor move endemic species out of their historical hunts. */
import type { EnemyArchetype } from '../types';
import { DIFFICULTY_BY_ID } from '../data';
import { ecologyV8EnemyForId } from '../ecologyV8';
import { ecologyV8RuntimeProfile } from '../ecologyEncounterV8';
import { huntPlanetaryFaunaSpriteV4 } from '../huntPlanetaryFaunaSpriteV4';
import type { HuntAuthoredActorV1 } from './huntAuthoredObjectivesV1';
import type { HuntCustomLevelV1 } from './huntCustomLevelV1';
import { isBoundedJsonValue } from './activeHuntSave';
import { planetaryRegionV2 } from './planetaryRegionsV2';
import { planetaryFaunaEncounterV3, planetaryFaunaCanObserveV3,
  type PlanetaryFaunaRosterIdV3 } from './planetaryFaunaV3';

export type PlanetaryFaunaRosterIdV4 = PlanetaryFaunaRosterIdV3 | 'common--colonial-patrol'
  | 'common--weyland-security-synth' | 'common--wandering-xeno-drone' | 'common--bad-blood-scout';
export interface PlanetarySceneIdentityV4 {
  readonly version: 4; readonly runId: string; readonly bodyId: string; readonly regionId: string; readonly routeId: 'low' | 'high';
}
export interface PlanetaryFaunaAtDepartureV4 {
  readonly actorId: string; readonly rosterId: PlanetaryFaunaRosterIdV4; readonly healthRatio: number; readonly observed: boolean;
}
export interface PlanetaryFaunaProgressV4 extends PlanetaryFaunaAtDepartureV4 { readonly firstObservedGameMs: number | null }
export interface PlanetaryEncounterActorReportV4 {
  readonly actorId: string; readonly rosterId: PlanetaryFaunaRosterIdV4;
  readonly active: boolean; readonly alive: boolean; readonly health: number; readonly maxHealth: number;
  readonly scanned: boolean; readonly observedAtSeconds: number | null;
}
export interface PlanetaryEncounterReportV4 extends PlanetarySceneIdentityV4 {
  readonly elapsedSeconds: number; readonly actors: readonly PlanetaryEncounterActorReportV4[];
}
export interface PlanetaryFaunaEncounterV4 {
  readonly actorId: string; readonly bodyId: string; readonly regionId: string; readonly rosterId: PlanetaryFaunaRosterIdV4;
  readonly label: string; readonly provenance: string; readonly width: number; readonly height: number;
  readonly health: number; readonly damage: number; readonly moveSpeed: number; readonly combatArchetype: EnemyArchetype;
  readonly sheetPath: string; readonly legacyV3: boolean; readonly xFromRight: number; readonly patrolRadius: number;
}
type AddedRosterId = Exclude<PlanetaryFaunaRosterIdV4, PlanetaryFaunaRosterIdV3>;
export interface PlanetaryFaunaSiteV4 {
  readonly regionId: string; readonly label: string; readonly incursion: string;
  readonly contacts: readonly { readonly key: string; readonly rosterId: AddedRosterId }[];
}

/** Fixed slots, never a modulo over a growing roster. A site has at most two
 * additions, and both approaches retain the same bodies and territories. */
export const PLANETARY_FAUNA_SITES_V4: readonly PlanetaryFaunaSiteV4[] = [
  { regionId: 'planet-ferrum-6-region-1', label: 'Carrière de la Limaille',
    incursion: 'Unité de récupération extérieure hostile près du broyeur hors service ; distincte des prédateurs lithophages.',
    contacts: [{ key: 'recovery-synth', rosterId: 'common--weyland-security-synth' }] },
  { regionId: 'planet-ferrum-6-region-3', label: 'Tube de lave froid',
    incursion: 'Drone errant introduit par une cargaison de récupération dans le tube refroidi ; incursion de campagne, pas espèce endémique.',
    contacts: [{ key: 'cargo-drone', rosterId: 'common--wandering-xeno-drone' }] },
  { regionId: 'planet-nivalis-c-region-1', label: 'Station météo de la toundra',
    incursion: 'Deux patrouilleurs itinérants armés ont pris le matériel de la station ; ce groupe extérieur ne représente pas les habitants du monde.',
    contacts: [{ key: 'colonial-patrol-a', rosterId: 'common--colonial-patrol' },
      { key: 'colonial-patrol-b', rosterId: 'common--colonial-patrol' }] },
  { regionId: 'planet-nivalis-c-region-3', label: 'Chambre de la banquette glacée',
    incursion: 'Un drone errant a quitté la soute du groupe de récupération ; présence locale originale, indépendante des grands fouisseurs.',
    contacts: [{ key: 'cargo-drone', rosterId: 'common--wandering-xeno-drone' }] },
  { regionId: 'planet-acheron-tau-region-1', label: 'Cour des Strates Muettes',
    incursion: 'Éclaireur Bad Blood nomade en embuscade sur le relevé récent ; aucune origine des bâtisseurs ne lui est attribuée.',
    contacts: [{ key: 'bad-blood-scout', rosterId: 'common--bad-blood-scout' }] },
  { regionId: 'planet-acheron-tau-region-3', label: 'Salle de drainage',
    incursion: 'Deux patrouilleurs de récupération extérieurs occupent le drainage ; ils ne sont pas les habitants des niveaux bas.',
    contacts: [{ key: 'colonial-patrol-a', rosterId: 'common--colonial-patrol' },
      { key: 'colonial-patrol-b', rosterId: 'common--colonial-patrol' }] },
  { regionId: 'planet-acheron-eta-region-1', label: 'Arches de l’Aqueduc Muet',
    incursion: 'Unité de récupération extérieure hostile parmi les traces récentes ; machine distincte des constructeurs anciens.',
    contacts: [{ key: 'recovery-synth', rosterId: 'common--weyland-security-synth' }] },
  { regionId: 'planet-acheron-eta-region-3', label: 'Salle de drainage',
    incursion: 'Éclaireur Bad Blood nomade tenant une embuscade dans le drainage ; rival de passage, sans peuple ancien inventé.',
    contacts: [{ key: 'bad-blood-scout', rosterId: 'common--bad-blood-scout' }] },
];

const SPECIES = {
  'common--colonial-patrol': { label: 'Patrouilleur colonial itinérant', width: 66, height: 94,
    health: 60, damage: 6, moveSpeed: 62, combatArchetype: 'rifle-soldier',
    sheetPath: '/game/sprites/v8/ecology/common/colonial-patrol-sheet.png',
    provenance: 'Profil commun V8 ; contrôle humain de tir à distance, sans renforts simulés.' },
  'common--weyland-security-synth': { label: 'Synthétique de sécurité corporatif', width: 88, height: 107,
    health: 90, damage: 7, moveSpeed: 36, combatArchetype: 'heavy',
    sheetPath: '/game/sprites/v8/ecology/common/weyland-security-synth-sheet.png',
    provenance: 'Unité commune V8 de récupération ; tir natif à distance, état mécanique persistant.' },
  'common--wandering-xeno-drone': { label: 'Drone xénomorphe errant', width: 114, height: 96,
    health: 86, damage: 8, moveSpeed: 76, combatArchetype: 'razor-hound',
    sheetPath: '/game/sprites/v8/ecology/common/wandering-xeno-drone-sheet.png',
    provenance: 'Prédateur invasif commun V8 voyageant dans les soutes ; poursuite au sol et attaque de contact natives, sans escalade murale ajoutée.' },
  'common--bad-blood-scout': { label: 'Éclaireur Bad Blood nomade', width: 84, height: 120,
    health: 96, damage: 9, moveSpeed: 64, combatArchetype: 'bad-blood-initiate',
    sheetPath: '/game/sprites/v8/ecology/common/bad-blood-scout-sheet.png',
    provenance: 'Rival itinérant commun V8 ; contrôleur yautja de mêlée, sans piège ni vol de trophée simulés.' },
} as const satisfies Record<AddedRosterId, Omit<PlanetaryFaunaEncounterV4,
  'actorId' | 'bodyId' | 'regionId' | 'rosterId' | 'legacyV3' | 'xFromRight' | 'patrolRadius'>>;

export const PLANETARY_FAUNA_RATIO_EPSILON_V4 = 1e-12;
const MAX_TIME = 31_557_600_000_000;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const finite = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const keys = (v: Record<string, unknown>, names: readonly string[]) => Object.keys(v).length === names.length && names.every(n => Object.hasOwn(v, n));

export function planetaryFaunaEncountersV4(bodyId: unknown, regionId: unknown): readonly Readonly<PlanetaryFaunaEncounterV4>[] {
  const region = planetaryRegionV2(bodyId, regionId), legacy = planetaryFaunaEncounterV3(bodyId, regionId);
  if (!region || !legacy) return [];
  const site = PLANETARY_FAUNA_SITES_V4.find(item => item.regionId === region.id);
  return [Object.freeze({ ...legacy, legacyV3: true, xFromRight: 1000, patrolRadius: 120 }),
    ...(site?.contacts ?? []).map((slot, index) => Object.freeze({ ...SPECIES[slot.rosterId],
      actorId: `${region.id}-contact-v4-${slot.key}`, bodyId: region.bodyId, regionId: region.id, rosterId: slot.rosterId,
      provenance: `${SPECIES[slot.rosterId].provenance} ${site!.label} : ${site!.incursion}`,
      legacyV3: false, xFromRight: index === 0 ? 2250 : 500, patrolRadius: 90 }))];
}

export function planetarySceneIdentityValidV4(value: unknown): value is PlanetarySceneIdentityV4 {
  if (!record(value) || value.version !== 4 || typeof value.runId !== 'string' || value.runId.length > 128 ||
    typeof value.bodyId !== 'string' || typeof value.regionId !== 'string' || value.routeId !== 'low' && value.routeId !== 'high') return false;
  const region = planetaryRegionV2(value.bodyId, value.regionId);
  return !!region && /^px4-[a-z0-9]+-[1-9][0-9]*-planet-[a-z0-9-]+-r[123]-(?:low|high)$/.test(value.runId) &&
    value.runId.endsWith(`-${region.bodyId}-r${region.index}-${value.routeId}`);
}
export function initialPlanetaryFaunaV4(bodyId: unknown, regionId: unknown): PlanetaryFaunaProgressV4[] {
  return planetaryFaunaEncountersV4(bodyId, regionId).map(contact => ({ actorId: contact.actorId, rosterId: contact.rosterId,
    healthRatio: 1, observed: false, firstObservedGameMs: null }));
}
export function readPlanetaryFaunaDepartureV4(raw: unknown, bodyId: string, regionId: string): PlanetaryFaunaAtDepartureV4[] | null {
  const contacts = planetaryFaunaEncountersV4(bodyId, regionId);
  if (!contacts.length || !isBoundedJsonValue(raw) || !Array.isArray(raw) || raw.length !== contacts.length) return null;
  const result: PlanetaryFaunaAtDepartureV4[] = [];
  for (const [index, contact] of contacts.entries()) {
    const actor: unknown = raw[index];
    if (!record(actor) || !keys(actor, ['actorId', 'rosterId', 'healthRatio', 'observed']) || actor.actorId !== contact.actorId ||
      actor.rosterId !== contact.rosterId || !finite(actor.healthRatio, 0, 1) || typeof actor.observed !== 'boolean') return null;
    result.push({ actorId: contact.actorId, rosterId: contact.rosterId, healthRatio: actor.healthRatio, observed: actor.observed });
  }
  return result;
}
export function readPlanetaryFaunaProgressV4(raw: unknown, bodyId: string, regionId: string): PlanetaryFaunaProgressV4[] | null {
  if (!isBoundedJsonValue(raw) || !Array.isArray(raw) || raw.length < 1 || raw.length > 3) return null;
  const states: { actor: Record<string, unknown>; firstObservedGameMs: number | null }[] = [];
  for (const value of raw) {
    const actor: unknown = value;
    if (!record(actor) || !keys(actor, ['actorId', 'rosterId', 'healthRatio', 'observed', 'firstObservedGameMs'])) return null;
    const firstObservedGameMs = actor.firstObservedGameMs;
    if (firstObservedGameMs !== null && !finite(firstObservedGameMs, 0, MAX_TIME + 86_400_000)) return null;
    states.push({ actor, firstObservedGameMs });
  }
  const base = readPlanetaryFaunaDepartureV4(states.map(({ actor }) => ({ actorId: actor.actorId, rosterId: actor.rosterId,
    healthRatio: actor.healthRatio, observed: actor.observed })), bodyId, regionId);
  if (!base || base.some((actor, index) => actor.observed !== (states[index].firstObservedGameMs !== null))) return null;
  return base.map((actor, index) => ({ ...actor, firstObservedGameMs: states[index].firstObservedGameMs }));
}

export function planetaryFaunaActorsV4(bodyId: string, regionId: string, level: HuntCustomLevelV1,
  departure: readonly PlanetaryFaunaAtDepartureV4[]): HuntAuthoredActorV1[] | null {
  const contacts = planetaryFaunaEncountersV4(bodyId, regionId), region = planetaryRegionV2(bodyId, regionId);
  if (!region || !readPlanetaryFaunaDepartureV4(departure, bodyId, regionId) || !level.authoredScene) return null;
  const enabledAfter = level.authoredScene.objectives.find(o => o.id.endsWith(region.kind === 'interior' ? '-entry' : '-camp'))?.id;
  if (!enabledAfter) return null;
  const actors: HuntAuthoredActorV1[] = [];
  for (const [index, contact] of contacts.entries()) {
    const sprite = huntPlanetaryFaunaSpriteV4(contact.rosterId), x = level.world.width - contact.xFromRight;
    if (!sprite) return null;
    actors.push({ id: contact.actorId, rosterId: contact.rosterId, label: contact.label, disposition: 'hostile',
      x, y: level.world.floorY, width: contact.width, height: contact.height, facing: -1, sprite,
      combatArchetype: contact.combatArchetype, health: contact.health, damage: contact.damage, moveSpeed: contact.moveSpeed,
      patrol: { minX: x - contact.patrolRadius, maxX: x + contact.patrolRadius }, enabledAfter,
      planetaryFaunaV4: { rosterId: contact.rosterId, healthRatio: departure[index].healthRatio, observed: departure[index].observed } });
  }
  return actors;
}

/** Same live-body/range/LOS rule, also for an active synthetic body. The UI
 * calls this a contact record rather than inventing a new animal species. */
export const planetaryFaunaCanObserveV4 = planetaryFaunaCanObserveV3;

export function readPlanetaryEncounterReportV4(raw: unknown, identity: PlanetarySceneIdentityV4,
  elapsedSeconds?: number): PlanetaryEncounterReportV4 | null {
  if (!planetarySceneIdentityValidV4(identity)) return null;
  const contacts = planetaryFaunaEncountersV4(identity.bodyId, identity.regionId);
  if (!isBoundedJsonValue(raw) || !record(raw) ||
    !keys(raw, ['version', 'runId', 'bodyId', 'regionId', 'routeId', 'elapsedSeconds', 'actors']) ||
    raw.version !== 4 || raw.runId !== identity.runId || raw.bodyId !== identity.bodyId || raw.regionId !== identity.regionId || raw.routeId !== identity.routeId ||
    !finite(raw.elapsedSeconds, 0, 86_400) || elapsedSeconds !== undefined && raw.elapsedSeconds !== elapsedSeconds ||
    !Array.isArray(raw.actors) || raw.actors.length !== contacts.length) return null;
  const actors: PlanetaryEncounterActorReportV4[] = [];
  for (const [index, contact] of contacts.entries()) {
    const actor: unknown = raw.actors[index];
    if (!record(actor) || !keys(actor, ['actorId', 'rosterId', 'active', 'alive', 'health', 'maxHealth', 'scanned', 'observedAtSeconds']) ||
      actor.actorId !== contact.actorId || actor.rosterId !== contact.rosterId || typeof actor.active !== 'boolean' || typeof actor.alive !== 'boolean' ||
      !finite(actor.maxHealth, 1, 10_000) || !finite(actor.health, 0, actor.maxHealth) || actor.alive !== (actor.health > 0) ||
      typeof actor.scanned !== 'boolean' || actor.observedAtSeconds !== null && !finite(actor.observedAtSeconds, 0, raw.elapsedSeconds) ||
      !actor.scanned && actor.observedAtSeconds !== null || actor.observedAtSeconds !== null && !actor.active) return null;
    actors.push({ actorId: contact.actorId, rosterId: contact.rosterId, active: actor.active, alive: actor.alive,
      health: actor.health, maxHealth: actor.maxHealth, scanned: actor.scanned, observedAtSeconds: actor.observedAtSeconds as number | null });
  }
  // All bodies belong to one actual difficulty, not a mixture accepted one by one.
  if (!Object.values(DIFFICULTY_BY_ID).some(difficulty => contacts.every((contact, index) => {
    const ecology = ecologyV8EnemyForId(contact.rosterId);
    return !!ecology && actors[index].maxHealth === contact.health * difficulty.enemyHealthMultiplier * ecologyV8RuntimeProfile(ecology).healthScale;
  }))) return null;
  return { version: 4, runId: identity.runId, bodyId: identity.bodyId, regionId: identity.regionId, routeId: identity.routeId,
    elapsedSeconds: raw.elapsedSeconds, actors };
}
export function planetaryEncounterReportFromNativeV4(identity: PlanetarySceneIdentityV4, elapsedSeconds: number,
  enemies: unknown): PlanetaryEncounterReportV4 | null {
  if (!planetarySceneIdentityValidV4(identity)) return null;
  const contacts = planetaryFaunaEncountersV4(identity.bodyId, identity.regionId);
  if (!Array.isArray(enemies) || enemies.length !== contacts.length) return null;
  const actors: Record<string, unknown>[] = [];
  for (const [index, contact] of contacts.entries()) {
    const enemy: unknown = enemies[index];
    if (!record(enemy) || enemy.id !== contact.actorId || enemy.authoredActorIdV1 !== contact.actorId || enemy.authoredRosterIdV1 !== contact.rosterId) return null;
    actors.push({ actorId: enemy.id, rosterId: enemy.authoredRosterIdV1, active: enemy.active, alive: enemy.alive,
      health: enemy.health, maxHealth: enemy.maxHealth, scanned: enemy.scanned, observedAtSeconds: enemy.planetaryObservedAtV3 ?? null });
  }
  return readPlanetaryEncounterReportV4({ ...identity, elapsedSeconds, actors }, identity, elapsedSeconds);
}

export function planetaryFaunaProgressFromReportV4(previous: readonly PlanetaryFaunaProgressV4[], departure: readonly PlanetaryFaunaAtDepartureV4[],
  report: PlanetaryEncounterReportV4, elapsedGameMsAtDeparture: number,
  previousReport: PlanetaryEncounterReportV4 | null = null): PlanetaryFaunaProgressV4[] | null {
  if (!finite(elapsedGameMsAtDeparture, 0, MAX_TIME) || previous.length !== departure.length || previous.length !== report.actors.length ||
    previousReport && (previousReport.actors.length !== previous.length || report.elapsedSeconds < previousReport.elapsedSeconds)) return null;
  const result: PlanetaryFaunaProgressV4[] = [];
  for (const [index, before] of previous.entries()) {
    const start = departure[index], actor = report.actors[index], prior = previousReport?.actors[index];
    if (!actor || actor.actorId !== before.actorId || actor.rosterId !== before.rosterId ||
      before.actorId !== start.actorId || before.rosterId !== start.rosterId || before.observed && !actor.scanned || start.observed && !actor.scanned ||
      actor.scanned && !start.observed && actor.observedAtSeconds === null) return null;
    const ratio = actor.health / actor.maxHealth;
    if (!actor.active && (Math.abs(ratio - start.healthRatio) > PLANETARY_FAUNA_RATIO_EPSILON_V4 || actor.scanned !== start.observed || actor.observedAtSeconds !== null) ||
      ratio > before.healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V4 || ratio > start.healthRatio + PLANETARY_FAUNA_RATIO_EPSILON_V4 ||
      before.healthRatio === 0 && actor.alive || start.healthRatio === 0 && actor.alive || prior && (
        prior.actorId !== actor.actorId || prior.rosterId !== actor.rosterId || actor.maxHealth !== prior.maxHealth ||
        ratio > prior.health / prior.maxHealth + PLANETARY_FAUNA_RATIO_EPSILON_V4 || prior.scanned && !actor.scanned ||
        prior.observedAtSeconds !== null && actor.observedAtSeconds !== prior.observedAtSeconds || !prior.alive && actor.alive)) return null;
    result.push({ actorId: before.actorId, rosterId: before.rosterId, healthRatio: Math.min(before.healthRatio, start.healthRatio, ratio),
      observed: before.observed || actor.scanned, firstObservedGameMs: before.firstObservedGameMs ??
        (actor.scanned && actor.observedAtSeconds !== null ? elapsedGameMsAtDeparture + actor.observedAtSeconds * 1000 : null) });
  }
  return result;
}
