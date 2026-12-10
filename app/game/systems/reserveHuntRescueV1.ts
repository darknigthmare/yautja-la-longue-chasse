/** Optional support rescue for new reserve sorties. Stabilisation buys a physical
 * retreat; it never completes treatment or teleports an ally to the ship. */
import type { ReserveHuntFieldV1, ReserveHuntInputV1, ReserveFieldSupportV1 } from './reserveHuntSimulationV1';
import { exposeReserveHuntHabitatActorV1 } from './reserveHuntHabitatV1';
import { reserveHuntSceneV2, reserveScenePointClearV2, type ReservePointV2 } from './reserveHuntWorldsV2';

export const RESERVE_SUPPORT_RESCUE_RULES_V1 = { range: 78, ticks: 60, healthFraction: .2, retreatSpeed: .75 } as const;
export type ReserveRescueReasonV1 = 'ready' | 'rules' | 'phase' | 'no-target' | 'range' | 'level' | 'blocked'
  | 'mounted' | 'traversal' | 'dodging' | 'snared' | 'cooldown';
export interface ReserveRescueAttemptV1 {
  targetId: string; sceneId: string; startedTick: number; progress: number;
  origin: ReservePointV2 & { z: number };
}
export interface ReserveHuntRescueStateV1 {
  version: 1; attempt: ReserveRescueAttemptV1 | null; stabilizedIds: string[]; awaitRelease: boolean;
}
export interface ReserveHuntRescueReadoutV1 {
  enabled: boolean; targetId: string | null; name: string | null; reason: ReserveRescueReasonV1;
  canRescue: boolean; progress: number; requiredTicks: number; evacuatingIds: string[];
}
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const near = (a: number, b: number) => Math.abs(a - b) < .00001;
const samePoint = (a: ReservePointV2, b: ReservePointV2) => near(a.x, b.x) && near(a.y, b.y);

export function enableReserveHuntRescueV1(field: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!field.hybrid?.canopy || field.tick !== 0 || field.phase !== 'insertion')
    throw new TypeError('Le secours du groupe se choisit au lancement d’une chasse avec canopée.');
  if (field.hybrid.rescue) return structuredClone(field);
  const next = structuredClone(field);
  next.hybrid!.rescue = { version: 1, attempt: null, stabilizedIds: [], awaitRelease: false };
  return next;
}

export function reserveHuntSupportEvacuatingV1(field: ReserveHuntFieldV1, id: string): boolean {
  return !!field.hybrid?.rescue?.stabilizedIds.includes(id);
}

function targetIssue(field: ReserveHuntFieldV1, target: ReserveFieldSupportV1): ReserveRescueReasonV1 {
  const h = field.hybrid!, at = h.actors[target.id], player = h.player;
  if (at.sceneId !== h.sceneId || distance(field.player, target) > RESERVE_SUPPORT_RESCUE_RULES_V1.range) return 'range';
  if (!player.grounded || !at.grounded || player.z < 0 || at.z < 0 || Math.abs(player.z - at.z) > 6) return 'level';
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId)!;
  const steps = Math.max(1, Math.ceil(distance(field.player, target) / 6));
  for (let i = 0; i <= steps; i++) {
    const point = { x: field.player.x + (target.x - field.player.x) * i / steps,
      y: field.player.y + (target.y - field.player.y) * i / steps };
    const supported = scene.mode !== 'side' || (player.z < 6
      ? !scene.gaps.some(gap => point.x > gap.x && point.x < gap.x + gap.width)
      : scene.platforms.some(platform => Math.abs(platform.z - player.z) < 6 && point.x >= platform.x && point.x <= platform.x + platform.width));
    if (!reserveScenePointClearV2(scene, point, 18) || !supported) return 'blocked';
  }
  return 'ready';
}

/** Shared selection and geometry for controls, HUD and the authoritative tick. */
export function reserveHuntRescueReadoutV1(field: ReserveHuntFieldV1): ReserveHuntRescueReadoutV1 {
  const h = field.hybrid, rescue = h?.rescue;
  const base: ReserveHuntRescueReadoutV1 = { enabled: !!rescue, targetId: null, name: null, reason: 'rules', canRescue: false,
    progress: 0, requiredTicks: RESERVE_SUPPORT_RESCUE_RULES_V1.ticks,
    evacuatingIds: rescue ? rescue.stabilizedIds.filter(id => field.supports.some(actor => actor.id === id && actor.status === 'active')) : [] };
  if (!h || !rescue) return base;
  const candidates = field.supports.filter(actor => actor.status === 'down' && h.actors[actor.id]?.sceneId === h.sceneId)
    .sort((a, b) => distance(a, field.player) - distance(b, field.player) || a.id.localeCompare(b.id));
  const committed = rescue.attempt && candidates.find(actor => actor.id === rescue.attempt!.targetId);
  const target = committed || candidates.find(actor => targetIssue(field, actor) === 'ready') || candidates[0];
  let reason: ReserveRescueReasonV1 = target ? targetIssue(field, target) : 'no-target';
  if (field.phase !== 'hunt' || field.player.hp <= 0) reason = 'phase';
  else if (field.player.mounted) reason = 'mounted';
  else if (h.canopy?.dive || h.habitat?.actors.player.traversal || h.habitat?.actors.player.perchId
    || h.transition && field.tick - h.transition.tick < 18) reason = 'traversal';
  else if (h.dodgeUntil > field.tick) reason = 'dodging';
  else if (h.tactics && h.tactics.snaredUntil > field.tick) reason = 'snared';
  else if (field.player.cooldown > 0) reason = 'cooldown';
  return { ...base, targetId: target?.id ?? null, name: target?.name ?? null, reason, canRescue: reason === 'ready',
    progress: rescue.attempt?.targetId === target?.id ? rescue.attempt?.progress ?? 0 : 0 };
}

/** A nearby patient takes precedence over a portal, tree, capture or departure.
 * Other deliberate actions remain usable and cancel the channel below. */
export function reserveHuntRescueIntentV1(field: ReserveHuntFieldV1, input: ReserveHuntInputV1): boolean {
  return !!field.hybrid?.rescue?.awaitRelease || !!input.rescue && reserveHuntRescueReadoutV1(field).canRescue;
}

/** Runs after enemy attacks and terrain damage: the final channel frame cannot
 * heal a patient when that same frame interrupted the rescuer. */
export function updateReserveHuntRescueV1(field: ReserveHuntFieldV1, previous: ReserveHuntFieldV1, input: ReserveHuntInputV1): void {
  const h = field.hybrid!, rescue = h.rescue;
  if (!rescue) return;
  // A held contextual key must not turn a finished rescue into a departure or
  // a capture. Persist the release latch across reload as well.
  if (rescue.awaitRelease) {
    if (!input.rescue && !input.interact && !input.capture && !input.extract) rescue.awaitRelease = false;
    rescue.attempt = null; return;
  }
  const readout = reserveHuntRescueReadoutV1(field);
  const conflict = !!input.attack || !!input.dive || !!input.jump || !!input.dodge || !!input.mount || !!input.scan || !!input.cloak
    || !!input.move || !!input.moveY;
  const interrupted = conflict || !samePoint(field.player, previous.player) || !near(h.player.z, previous.hybrid!.player.z)
    || h.sceneId !== previous.hybrid!.sceneId || field.player.hp < previous.player.hp;
  if (!input.rescue || !readout.canRescue || !readout.targetId || interrupted) {
    if (rescue.attempt) field.lastEvent = 'Secours interrompu. Reprends appui auprès du blessé pour recommencer.';
    rescue.attempt = null; return;
  }
  const target = field.supports.find(actor => actor.id === readout.targetId)!;
  if (!rescue.attempt || rescue.attempt.targetId !== target.id) {
    rescue.attempt = { targetId: target.id, sceneId: h.sceneId, startedTick: field.tick, progress: 0,
      origin: { x: field.player.x, y: field.player.y, z: h.player.z } };
    field.lastEvent = `Stabilisation de ${target.name}. Garde l’appui jusqu’au signal d’évacuation.`;
  }
  field.player.cloak = false;
  exposeReserveHuntHabitatActorV1(field, 'player', 24);
  rescue.attempt.progress++;
  if (rescue.attempt.progress < RESERVE_SUPPORT_RESCUE_RULES_V1.ticks) return;
  target.hp = Math.max(1, Math.ceil(target.maxHealth * RESERVE_SUPPORT_RESCUE_RULES_V1.healthFraction));
  target.status = 'active'; target.cooldown = 0;
  if (!rescue.stabilizedIds.includes(target.id)) rescue.stabilizedIds.push(target.id);
  const motion = h.actors[target.id]; motion.route = []; motion.routeGoal = ''; motion.routeTick = field.tick;
  rescue.attempt = null; rescue.awaitRelease = true;
  field.lastEvent = `${target.name} stabilisé. Il rejoint la navette par le terrain ; ses blessures nécessitent encore des soins.`;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
export function reserveHuntRescueValidV1(field: ReserveHuntFieldV1, value: unknown): value is ReserveHuntRescueStateV1 {
  const h = field.hybrid;
  if (!h?.canopy || !record(value) || !exact(value, ['version', 'attempt', 'stabilizedIds', 'awaitRelease']) || value.version !== 1
    || typeof value.awaitRelease !== 'boolean' || value.awaitRelease && (value.attempt !== null || !Array.isArray(value.stabilizedIds) || value.stabilizedIds.length === 0)
    || !Array.isArray(value.stabilizedIds) || value.stabilizedIds.length > field.supports.length
    || new Set(value.stabilizedIds).size !== value.stabilizedIds.length
    || !value.stabilizedIds.every(id => typeof id === 'string' && field.supports.some(actor => actor.id === id && actor.status !== 'descending'
      && actor.hp <= Math.max(1, Math.ceil(actor.maxHealth * RESERVE_SUPPORT_RESCUE_RULES_V1.healthFraction))))) return false;
  if (value.attempt === null) return true;
  const attempt = value.attempt;
  if (!record(attempt) || !exact(attempt, ['targetId', 'sceneId', 'startedTick', 'progress', 'origin'])
    || typeof attempt.targetId !== 'string' || attempt.sceneId !== h.sceneId
    || !integer(attempt.startedTick, 1, field.tick) || !integer(attempt.progress, 1, RESERVE_SUPPORT_RESCUE_RULES_V1.ticks - 1)
    || attempt.progress !== field.tick - attempt.startedTick + 1 || !record(attempt.origin) || !exact(attempt.origin, ['x', 'y', 'z'])
    || !finite(attempt.origin.x) || !finite(attempt.origin.y) || !finite(attempt.origin.z)
    || !near(attempt.origin.x, field.player.x) || !near(attempt.origin.y, field.player.y) || !near(attempt.origin.z, h.player.z)
    || field.phase !== 'hunt' || field.player.cloak || field.player.mounted || field.player.hp <= 0
    || h.player.grounded !== true || h.canopy.dive || h.habitat!.actors.player.traversal || h.habitat!.actors.player.perchId
    || h.dodgeUntil > field.tick || h.tactics!.snaredUntil > field.tick || field.player.cooldown > 0) return false;
  const target = field.supports.find(actor => actor.id === attempt.targetId && actor.status === 'down');
  return !!target && targetIssue(field, target) === 'ready';
}
