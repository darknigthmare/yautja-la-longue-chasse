import type { EnemyArchetype } from '../types';
import type { WorldBlueprint } from './worldBlueprints';
import { HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4 } from '../huntPlanetaryFaunaSpriteV4';

/** Authored encounters keep content identity separate from the legacy combat
 * archetype. Neutral people never enter the engine's hostile target arrays. */
export interface HuntAuthoredSpriteV1 {
  src: string;
  width: number;
  height: number;
  facing: -1 | 1;
  /** Source-pixel alpha bounds; cropping blank padding preserves visible scale. */
  bounds?: { x: number; y: number; width: number; height: number };
  pivot?: { x: number; y: number };
  /** Shared master-body scale; weapon reach and crouching never resize a pose. */
  referenceBodyHeight?: number;
}
export interface HuntAuthoredActorV1 {
  id: string;
  rosterId: string;
  label: string;
  disposition: 'hostile' | 'neutral';
  /** Centre x and feet y in the actual level. */
  x: number;
  y: number;
  width: number;
  height: number;
  facing: -1 | 1;
  sprite: HuntAuthoredSpriteV1;
  attackSprites?: { telegraph: HuntAuthoredSpriteV1; impact: HuntAuthoredSpriteV1 };
  /** Immutable departure state for an explicitly versioned planetary individual. */
  planetaryFaunaV3?: Readonly<{
    rosterId: import('./planetaryFaunaV3').PlanetaryFaunaRosterIdV3;
    healthRatio: number;
    observed: boolean;
  }>;
  /** V4 contacts use a separate marker; the V3 animal keeps its historical identity. */
  planetaryFaunaV4?: Readonly<{
    rosterId: import('./planetaryFaunaV4').PlanetaryFaunaRosterIdV4;
    healthRatio: number;
    observed: boolean;
  }>;
  /** Reuses an existing tactical controller, never declares this actor's species. */
  combatArchetype?: EnemyArchetype;
  health?: number;
  damage?: number;
  moveSpeed?: number;
  patrol?: { minX: number; maxX: number };
  /** Dormant until the named *actual* objective completes. */
  enabledAfter?: string;
  boss?: boolean;
  dialogue?: string;
}
export type HuntAuthoredActionV1 = 'reach' | 'interact' | 'scan' | 'hold' | 'defeat' | 'escort';
export interface HuntAuthoredSiteV1 {
  id: string;
  x: number;
  /** Feet-height on the support, not a screen coordinate. */
  y: number;
  radius: number;
  holdSeconds?: number;
  label: string;
  response?: string;
  opensGateIds?: readonly string[];
}
export interface HuntAuthoredObjectiveV1 {
  id: string;
  action: HuntAuthoredActionV1;
  label: string;
  instruction: string;
  requires: readonly string[];
  sites: readonly HuntAuthoredSiteV1[];
  targetActorIds: readonly string[];
  sitePolicy?: 'all' | 'any';
  /** Holding or using a vulnerable mechanism requires this local area to be clear. */
  clearRadius?: number;
}
export interface HuntAuthoredPropV1 {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sprite: HuntAuthoredSpriteV1;
  /** Visual state changes only after the real interaction at this site. */
  siteId?: string;
  behindActors?: boolean;
}
export interface HuntAuthoredSceneV1 {
  missionKey: string;
  actors: readonly HuntAuthoredActorV1[];
  props: readonly HuntAuthoredPropV1[];
  objectives: readonly HuntAuthoredObjectiveV1[];
  /** The normal extraction mechanic supplies this last proof. */
  extractionObjectiveId: string;
  /** Memories close at a grounded exit, without a present-day dropship. */
  extractionMode?: 'ship' | 'memory';
  /** A declared round trip may return to an extraction west of its insertion. */
  allowReturnExtraction?: true;
  escortStartsAfter?: string;
}
export interface HuntCustomRestrictionsV1 {
  cloak?: false;
  equippedVision?: false;
  grapplingHook?: false;
  medicomp?: false;
  /** No optical scan or future wrist computer; V becomes close observation. */
  observationOnly?: true;
}
export interface HuntAuthoredRuntimeV1 {
  completedSiteIds: string[];
  heldSeconds: Record<string, number>;
  /** One edge causes one operation, including when sites overlap. */
  lastMessage: string | null;
}
export interface HuntAuthoredObservationV1 {
  player: { x: number; y: number; width: number; height: number; grounded: boolean; health: number };
  actors: readonly { id: string; x: number; y: number; width: number; height: number; alive: boolean; active: boolean }[];
  completedObjectiveIds: ReadonlySet<string>;
  escortPhase?: string | null;
  paused?: boolean;
}
export interface HuntAuthoredStepV1 {
  runtime: HuntAuthoredRuntimeV1;
  completedObjectiveIds: string[];
  newlyCompletedSiteIds: string[];
  message: string | null;
}

export function createHuntAuthoredRuntimeV1(): HuntAuthoredRuntimeV1 {
  return { completedSiteIds: [], heldSeconds: {}, lastMessage: null };
}
export function huntAuthoredObjectiveAvailableV1(objective: HuntAuthoredObjectiveV1,
  completed: ReadonlySet<string>): boolean {
  return !completed.has(objective.id) && objective.requires.every(id => completed.has(id));
}
export function huntAuthoredSiteInReachV1(site: HuntAuthoredSiteV1,
  player: HuntAuthoredObservationV1['player']): boolean {
  return Number.isFinite(player.x) && Number.isFinite(player.y) &&
    Math.abs(player.x + player.width / 2 - site.x) <= site.radius &&
    Math.abs(player.y + player.height - site.y) <= 68;
}
export function huntAuthoredSiteThreatenedV1(site: HuntAuthoredSiteV1, radius: number,
  actors: HuntAuthoredObservationV1['actors']): boolean {
  return actors.some(actor => actor.alive && actor.active &&
    Math.abs(actor.x + actor.width / 2 - site.x) < radius &&
    Math.abs(actor.y + actor.height - site.y) < 160);
}

/** Pure observed progression: no time skipping, remote interaction or missing
 * body can stand in for a completed action. The host still owns all save writes. */
export function stepHuntAuthoredObjectivesV1(scene: HuntAuthoredSceneV1,
  previous: HuntAuthoredRuntimeV1, observation: HuntAuthoredObservationV1,
  deltaSeconds: number, input: 'tick' | 'interact' | 'scan' = 'tick'): HuntAuthoredStepV1 {
  const unchanged = { runtime: previous, completedObjectiveIds: [], newlyCompletedSiteIds: [], message: null };
  if (observation.paused || !(observation.player.health > 0) ||
      !Number.isFinite(deltaSeconds) || deltaSeconds < 0) return unchanged;
  const delta = Math.min(.1, deltaSeconds);
  const runtime: HuntAuthoredRuntimeV1 = { completedSiteIds: [...previous.completedSiteIds],
    heldSeconds: { ...previous.heldSeconds }, lastMessage: null };
  const sitesDone = new Set(runtime.completedSiteIds);
  const completed = observation.completedObjectiveIds;
  const newlyCompletedSiteIds: string[] = [], newlyCompletedObjectiveIds: string[] = [];
  let consumed = false;
  for (const objective of scene.objectives) {
    if (!huntAuthoredObjectiveAvailableV1(objective, completed)) continue;
    if (objective.action === 'defeat') {
      // Empty groups and absent actors are never successful encounters.
      if (objective.targetActorIds.length > 0 && objective.targetActorIds.every(id =>
        observation.actors.some(actor => actor.id === id && actor.active && !actor.alive))) {
        newlyCompletedObjectiveIds.push(objective.id);
      }
      continue;
    }
    if (objective.action === 'escort') {
      if (observation.escortPhase === 'complete') newlyCompletedObjectiveIds.push(objective.id);
      continue;
    }
    for (const site of objective.sites) {
      if (sitesDone.has(site.id)) continue;
      const inReach = huntAuthoredSiteInReachV1(site, observation.player);
      const blocked = !!objective.clearRadius && huntAuthoredSiteThreatenedV1(site, objective.clearRadius, observation.actors);
      let accomplished = false;
      if (objective.action === 'hold') {
        if (input === 'tick') {
          const value = inReach && observation.player.grounded && !blocked
            ? Math.min(site.holdSeconds ?? 5, (runtime.heldSeconds[site.id] ?? 0) + delta) : 0;
          runtime.heldSeconds[site.id] = value;
          accomplished = value >= (site.holdSeconds ?? 5);
        }
      } else if (objective.action === 'reach') {
        accomplished = input === 'tick' && inReach && observation.player.grounded;
      } else if (!consumed && input === objective.action && inReach && observation.player.grounded) {
        consumed = true;
        if (blocked) runtime.lastMessage = 'Un adversaire menace ce poste. Dégage son accès avant d’agir.';
        else accomplished = true;
      }
      if (accomplished) {
        sitesDone.add(site.id);
        runtime.completedSiteIds.push(site.id);
        newlyCompletedSiteIds.push(site.id);
        runtime.lastMessage = site.response ?? `${site.label} : opération terminée.`;
      }
    }
    if (objective.sites.length > 0 && (objective.sitePolicy === 'any'
      ? objective.sites.some(site => sitesDone.has(site.id)) : objective.sites.every(site => sitesDone.has(site.id))))
      newlyCompletedObjectiveIds.push(objective.id);
  }
  return { runtime, completedObjectiveIds: newlyCompletedObjectiveIds,
    newlyCompletedSiteIds, message: runtime.lastMessage };
}

export function huntAuthoredReadyForExtractionV1(scene: HuntAuthoredSceneV1,
  completed: ReadonlySet<string>): boolean {
  return scene.objectives.length > 0 && scene.objectives.every(objective => completed.has(objective.id));
}
export function huntAuthoredAssetsV1(scene: HuntAuthoredSceneV1): readonly HuntAuthoredSpriteV1[] {
  const sprites = new Map<string, HuntAuthoredSpriteV1>();
  for (const actor of scene.actors) {
    sprites.set(actor.sprite.src, actor.sprite);
    if (actor.attackSprites) for (const sprite of Object.values(actor.attackSprites)) sprites.set(sprite.src, sprite);
  }
  for (const prop of scene.props) sprites.set(prop.sprite.src, prop.sprite);
  return [...sprites.values()];
}

/** Optional only. Historical custom levels keep their exact previous contract. */
export function validateHuntCustomRestrictionsV1(value: unknown): string[] {
  if (value === undefined) return [];
  if (!record(value) || Object.entries(value).some(([key, enabled]) =>
    key === 'observationOnly' ? enabled !== true :
      !['cloak', 'equippedVision', 'grapplingHook', 'medicomp'].includes(key) || enabled !== false))
    return ['restrictions accepts cloak:false, equippedVision:false, grapplingHook:false, medicomp:false and observationOnly:true'];
  return [];
}
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const text = (value: unknown, max = 180): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const id = (value: unknown): value is string => text(value, 96) && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(value);
const ARCHETYPES = ['rifle-soldier', 'scout', 'heavy', 'cryostalker-runner', 'cryostalker-brute', 'razor-hound', 'bad-blood-initiate'];
function validSprite(value: unknown): value is HuntAuthoredSpriteV1 {
  if (!record(value) || !text(value.src, 240) || !/^\/game\/[A-Za-z0-9/_-]+\.(?:png|webp)$/.test(value.src) ||
      !finite(value.width, 1, 8192) || !finite(value.height, 1, 8192) || ![-1, 1].includes(value.facing as number)) return false;
  const b = value.bounds;
  const boundsOkay = b === undefined || record(b) && finite(b.x, 0, value.width) && finite(b.y, 0, value.height) &&
    finite(b.width, 1, value.width - b.x) && finite(b.height, 1, value.height - b.y);
  return boundsOkay && (value.pivot === undefined || record(value.pivot) &&
    finite(value.pivot.x, 0, value.width) && finite(value.pivot.y, 0, value.height)) &&
    (value.referenceBodyHeight === undefined || finite(value.referenceBodyHeight, 20, 8192));
}
/** Safe on unknown archives; validates reachability support and objective graph
 * as well as coordinates, identity and neutral/noncombatant protection. */
export function validateHuntAuthoredSceneV1(value: unknown, world: WorldBlueprint): string[] {
  if (value === undefined) return [];
  if (!record(value) || !id(value.missionKey) || !Array.isArray(value.actors) || value.actors.length > 32 ||
      !Array.isArray(value.props) || value.props.length > 100 || !Array.isArray(value.objectives) ||
      value.objectives.length < 1 || value.objectives.length > 24 || !id(value.extractionObjectiveId))
    return ['authored scene requires a mission key, 0–32 actors, 0–100 props, 1–24 objectives and an extraction objective'];
  const errors: string[] = [], actorIds = new Set<string>(), objectiveIds = new Set<string>(), siteIds = new Set<string>();
  const actors = value.actors;
  const objectives = value.objectives;
  if (value.extractionMode !== undefined && !['ship', 'memory'].includes(value.extractionMode as string))
    errors.push('authored extractionMode must be ship or memory');
  if (value.allowReturnExtraction !== undefined && value.allowReturnExtraction !== true)
    errors.push('authored allowReturnExtraction must be true when declared');
  const support = (x: number, y: number) => y === world.floorY && !(world.pits ?? []).some(p => x > p.x && x < p.x + p.width) ||
    world.platforms.some(p => Math.abs(p.y - y) < 2 && x >= p.x + 30 && x <= p.x + p.width - 30);
  for (const raw of value.actors) {
    if (!record(raw) || !id(raw.id) || !id(raw.rosterId) || !text(raw.label, 80) ||
        !['hostile', 'neutral'].includes(raw.disposition as string) || !finite(raw.x, 72, world.width - 72) ||
        !finite(raw.y, world.minY ?? 0, world.floorY) || !finite(raw.width, 24, 240) || !finite(raw.height, 40, 280) ||
        ![-1, 1].includes(raw.facing as number) || !validSprite(raw.sprite)) {
      errors.push('authored actor identity, location, size or sprite is invalid'); continue;
    }
    if (actorIds.has(raw.id)) errors.push(`authored actor ${raw.id} is duplicated`);
    actorIds.add(raw.id);
    if (raw.planetaryFaunaV3 !== undefined && (!record(raw.planetaryFaunaV3) ||
      Object.keys(raw.planetaryFaunaV3).length !== 3 ||
      !['common--interplanetary-scavenger', 'common--spore-tick'].includes(raw.planetaryFaunaV3.rosterId as string) ||
      raw.rosterId !== raw.planetaryFaunaV3.rosterId ||
      !finite(raw.planetaryFaunaV3.healthRatio, 0, 1) || typeof raw.planetaryFaunaV3.observed !== 'boolean' ||
      raw.disposition !== 'hostile' || raw.boss === true || !String(value.missionKey).startsWith('exp3-')))
      errors.push(`actor ${raw.id} planetary fauna contract is invalid`);
    if (raw.planetaryFaunaV4 !== undefined && (!record(raw.planetaryFaunaV4) ||
      Object.keys(raw.planetaryFaunaV4).length !== 3 ||
      !(HUNT_PLANETARY_FAUNA_ROSTER_IDS_V4 as readonly unknown[]).includes(raw.planetaryFaunaV4.rosterId) ||
      raw.rosterId !== raw.planetaryFaunaV4.rosterId || raw.planetaryFaunaV3 !== undefined ||
      !finite(raw.planetaryFaunaV4.healthRatio, 0, 1) || typeof raw.planetaryFaunaV4.observed !== 'boolean' ||
      raw.disposition !== 'hostile' || raw.boss === true || !String(value.missionKey).startsWith('exp4-')))
      errors.push(`actor ${raw.id} planetary V4 contact contract is invalid`);
    if (!support(raw.x, raw.y)) errors.push(`authored actor ${raw.id} has no support`);
    if (raw.disposition === 'neutral' && (raw.boss || raw.combatArchetype || raw.damage !== undefined))
      errors.push(`neutral actor ${raw.id} must not have combat configuration`);
    if (raw.disposition === 'hostile' && (!ARCHETYPES.includes(raw.combatArchetype as string) ||
      !finite(raw.health, 1, 10000) || !finite(raw.damage, 1, 200) || !finite(raw.moveSpeed, 0, 400)))
      errors.push(`hostile actor ${raw.id} needs bounded combat stats`);
    if (raw.attackSprites !== undefined && (!record(raw.attackSprites) ||
      !validSprite(raw.attackSprites.telegraph) || !validSprite(raw.attackSprites.impact))) errors.push(`actor ${raw.id} attack sprites invalid`);
    if (raw.patrol !== undefined && (!record(raw.patrol) || !finite(raw.patrol.minX, 40, raw.x) ||
      !finite(raw.patrol.maxX, raw.x, world.width - 40))) errors.push(`actor ${raw.id} patrol invalid`);
  }
  if (value.actors.filter(a => record(a) && a.boss).length > 1) errors.push('authored scene has more than one boss');
  for (const raw of value.objectives) {
    if (!record(raw) || !id(raw.id) || !text(raw.label) || !text(raw.instruction, 400) ||
        !['reach', 'interact', 'scan', 'hold', 'defeat', 'escort'].includes(raw.action as string) ||
        !Array.isArray(raw.requires) || !raw.requires.every(id) || !Array.isArray(raw.sites) || raw.sites.length > 10 ||
        !Array.isArray(raw.targetActorIds) || !raw.targetActorIds.every(id)) {
      errors.push('authored objective identity, action, prerequisites or sites are invalid'); continue;
    }
    if (objectiveIds.has(raw.id) || raw.id === value.extractionObjectiveId) errors.push(`objective ${raw.id} is duplicated`);
    objectiveIds.add(raw.id);
    if (new Set(raw.requires).size !== raw.requires.length || new Set(raw.targetActorIds).size !== raw.targetActorIds.length)
      errors.push(`objective ${raw.id} repeats a prerequisite or target`);
    if (raw.sitePolicy !== undefined && raw.sitePolicy !== 'all' && raw.sitePolicy !== 'any') errors.push(`objective ${raw.id} site policy invalid`);
    if (raw.clearRadius !== undefined && !finite(raw.clearRadius, 36, 600)) errors.push(`objective ${raw.id} threat radius invalid`);
    if (raw.action === 'defeat' && (raw.targetActorIds.length === 0 || raw.targetActorIds.some(target =>
      !actors.some((actor: unknown) => record(actor) && actor.id === target && actor.disposition === 'hostile'))))
      errors.push(`objective ${raw.id} targets an absent or neutral actor`);
    if (!['defeat', 'escort'].includes(raw.action as string) && raw.sites.length === 0)
      errors.push(`objective ${raw.id} needs a physical site`);
    for (const site of raw.sites) {
      if (!record(site) || !id(site.id) || !text(site.label) || !finite(site.x, 50, world.width - 50) ||
          !finite(site.y, world.minY ?? 0, world.floorY) || !finite(site.radius, 36, 180) ||
          (raw.action === 'hold' && !finite(site.holdSeconds, .5, 45))) {
        errors.push(`objective ${raw.id} has an invalid physical site`); continue;
      }
      if (siteIds.has(site.id)) errors.push(`site ${site.id} is duplicated`);
      siteIds.add(site.id);
      if (!support(site.x, site.y)) errors.push(`site ${site.id} has no standing support`);
      if (site.opensGateIds !== undefined && (!Array.isArray(site.opensGateIds) || !site.opensGateIds.every(id)))
        errors.push(`site ${site.id} has invalid gate effects`);
      if (site.response !== undefined && !text(site.response, 400)) errors.push(`site ${site.id} response invalid`);
    }
  }
  for (const raw of value.objectives) if (record(raw) && Array.isArray(raw.requires)) {
    if (raw.requires.some(requirement => !objectiveIds.has(requirement as string) || requirement === raw.id))
      errors.push(`objective ${raw.id} has an unknown or self prerequisite`);
  }
  const reachable = new Set<string>();
  for (let i = 0; i < value.objectives.length; i++) for (const raw of value.objectives)
    if (record(raw) && typeof raw.id === 'string' && Array.isArray(raw.requires) &&
      raw.requires.every(requirement => reachable.has(requirement as string))) reachable.add(raw.id);
  if (reachable.size !== objectiveIds.size) errors.push('authored objective prerequisites contain a cycle');
  if (value.escortStartsAfter !== undefined && !objectiveIds.has(value.escortStartsAfter as string))
    errors.push('authored escort activation objective is unknown');
  for (const actor of value.actors) if (record(actor) && actor.enabledAfter !== undefined && !objectiveIds.has(actor.enabledAfter as string))
    errors.push(`actor ${actor.id} names an unknown activation objective`);
  const dependsOn = (from: unknown, target: unknown, seen = new Set<unknown>()): boolean => {
    if (from === target) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    const node = objectives.find(item => record(item) && item.id === from);
    return record(node) && Array.isArray(node.requires) && node.requires.some(parent => dependsOn(parent, target, seen));
  };
  for (const objective of value.objectives) if (record(objective) && Array.isArray(objective.targetActorIds))
    for (const actor of value.actors) if (record(actor) && objective.targetActorIds.includes(actor.id) &&
      actor.enabledAfter !== undefined && dependsOn(actor.enabledAfter, objective.id))
      errors.push(`actor ${actor.id} cannot activate after the objective requiring its defeat`);
  const propIds = new Set<string>();
  for (const prop of value.props) {
    if (!record(prop) || !id(prop.id) || !text(prop.label) || !finite(prop.x, 0, world.width) ||
        !finite(prop.y, world.minY ?? 0, world.floorY) || !finite(prop.width, 12, 900) ||
        !finite(prop.height, 12, 900) || !validSprite(prop.sprite) ||
        prop.siteId !== undefined && !siteIds.has(prop.siteId as string)) errors.push('authored prop is invalid');
    else { if (propIds.has(prop.id)) errors.push(`prop ${prop.id} is duplicated`); propIds.add(prop.id); }
  }
  return errors;
}
