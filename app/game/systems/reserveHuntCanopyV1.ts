/** Habitat-v2 adds a deliberate, avoidable diving strike and rival tree routes.
 * It builds on the frozen habitat-v1 geometry without rewriting older sorties. */
import type { ReserveHuntFieldV1, ReserveHuntInputV1, ReserveFieldPreyV1 } from './reserveHuntSimulationV1';
import { reservePreyNaturalWeaponsV2, reservePreyV1, reservePreyLabelV1 } from './reserveHuntCatalogueV1';
import { reserveHuntTacticalContactsV1 } from './reserveHuntTacticsV1';
import { beginReserveHuntHabitatTraversalV1, exposeReserveHuntHabitatActorV1, reserveHabitatSightLineV1 } from './reserveHuntHabitatV1';
import { reserveHuntHabitatSceneForRulesV1 } from './reserveHuntHabitatWorldsV2';
import { reserveHuntHabitatArcClearV2, reserveHuntHabitatBodyClearV2, reserveHuntHabitatPerchContainsV2,
  reserveHuntHabitatSupportedV2, reserveHuntHabitatSupportedSegmentV2, type ReserveHabitatPerchV2 } from './reserveHuntHabitatGeometryV2';
import { reserveHuntSceneV2, reserveScenePointClearV2, type ReservePointV2, type ReserveHuntSceneV2 } from './reserveHuntWorldsV2';

type StrikeKind = 'stun' | 'lethal';
interface ElevatedPoint extends ReservePointV2 { z: number }
export type ReserveDivePhaseV1 = 'idle' | 'windup' | 'dive' | 'recover';
export type ReserveDiveReasonV1 = 'ready' | 'rules' | 'phase' | 'transition' | 'perch' | 'traversal' | 'busy' | 'recovery'
  | 'cooldown' | 'energy' | 'equipment' | 'snared' | 'no-target' | 'range' | 'depth' | 'height' | 'blocked' | 'landing';
export interface ReserveDiveActionV1 {
  kind: StrikeKind; targetId: string; sceneId: string; fromPerchId: string;
  from: ElevatedPoint; landing: ElevatedPoint;
  startedTick: number; launchTick: number; impactTick: number; finishTick: number; resolved: boolean; hit: boolean;
}
export interface ReserveDiveFeedbackV1 {
  tick: number; kind: StrikeKind; targetId: string; sceneId: string; point: ElevatedPoint;
  hit: boolean; reason: 'hit' | 'evaded' | 'target-lost';
}
export type ReserveHuntDiveFeedbackV1 = ReserveDiveFeedbackV1;
export interface ReserveHuntCanopyStateV1 {
  version: 1; dive: ReserveDiveActionV1 | null; previousDive: boolean;
  rivals: Record<string, { nextLeapTick: number; previousPerchId: string | null; leaps: number }>;
  feedback: ReserveDiveFeedbackV1 | null;
}
export interface ReserveHuntDiveReadoutV1 {
  enabled: boolean; kind: StrikeKind; canStart: boolean; reason: ReserveDiveReasonV1;
  targetId: string | null; targetPoint: (ElevatedPoint & { sceneId: string }) | null;
  energyCost: number; windupTicks: number; diveTicks: number; recoveryTicks: number;
  phase: ReserveDivePhaseV1; progress: number; locked: boolean; stunGain: number;
}
export const RESERVE_DIVE_RULES_V1 = { cost: 18, windup: 12, recovery: 30, range: 300, depth: 90, hitRadius: 54 } as const;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const habitatOf = (field: ReserveHuntFieldV1, sceneId: string) => reserveHuntHabitatSceneForRulesV1(sceneId, field.hybrid?.habitat?.version);
const perchOf = (field: ReserveHuntFieldV1, sceneId: string, id: string | null) => habitatOf(field, sceneId)?.perches.find(perch => perch.id === id);
const diveDuration = (from: ElevatedPoint, to: ElevatedPoint, modern = false) => clamp(Math.ceil(Math.max(distance(from, to) / 12, (modern ? from.z - to.z : from.z) / 9)), 18, 30);
const stunGain = (field: ReserveHuntFieldV1) => field.draft.equipment === 'unarmed' ? 40 : field.draft.equipment === 'blades' ? 48 : 56;
function corridorClear(scene: ReserveHuntSceneV2, a: ReservePointV2, b: ReservePointV2): boolean {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 6));
  for (let i = 0; i <= steps; i++) if (!reserveScenePointClearV2(scene, { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }, 18)) return false;
  return true;
}
function phaseOf(action: ReserveDiveActionV1, tick: number): ReserveDivePhaseV1 {
  return tick < action.launchTick ? 'windup' : tick < action.impactTick ? 'dive' : 'recover';
}
function poseAt(action: ReserveDiveActionV1, tick: number, modern = false): ElevatedPoint & { vz: number; grounded: boolean } {
  if (tick < action.launchTick) return { ...action.from, vz: 0, grounded: true };
  if (tick >= action.impactTick) return { ...action.landing, vz: 0, grounded: true };
  const duration = action.impactTick - action.launchTick, t = (tick - action.launchTick) / duration;
  return { x: action.from.x + (action.landing.x - action.from.x) * t,
    y: action.from.y + (action.landing.y - action.from.y) * t,
    z: action.from.z * (1 - t) + (modern ? action.landing.z * t : 0) + Math.sin(Math.PI * t) * 12,
    vz: (-action.from.z + (modern ? action.landing.z : 0) + Math.cos(Math.PI * t) * Math.PI * 12) * 30 / duration, grounded: false };
}
export function enableReserveHuntCanopyV1(field: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!field.hybrid?.habitat || !field.hybrid.tactics || field.tick !== 0 || field.phase !== 'insertion') throw new TypeError('Les règles de canopée se choisissent au lancement habitat.');
  if (field.hybrid.canopy) return structuredClone(field);
  const next = structuredClone(field);
  next.hybrid!.canopy = { version: 1, dive: null, previousDive: false, feedback: null,
    rivals: Object.fromEntries(next.prey.map(prey => [prey.id, { nextLeapTick: 0, previousPerchId: null, leaps: 0 }])) };
  return next;
}
export function reserveHuntDiveFeedbackV1(field: ReserveHuntFieldV1): ReserveDiveFeedbackV1 | null {
  const feedback = field.hybrid?.canopy?.feedback;
  return feedback && feedback.sceneId === field.hybrid?.sceneId && field.tick - feedback.tick <= 36 ? feedback : null;
}
export function reserveHuntCanopyBusyV1(field: ReserveHuntFieldV1): boolean { return !!field.hybrid?.canopy?.dive; }
export function reserveHuntDiveReadoutV1(field: ReserveHuntFieldV1, kind: StrikeKind): ReserveHuntDiveReadoutV1 {
  const h = field.hybrid, canopy = h?.canopy, rules = RESERVE_DIVE_RULES_V1;
  const base: ReserveHuntDiveReadoutV1 = { enabled: !!canopy, kind, canStart: false, reason: 'rules', targetId: null, targetPoint: null,
    energyCost: rules.cost, windupTicks: rules.windup, diveTicks: 18, recoveryTicks: rules.recovery, phase: 'idle', progress: 0, locked: false, stunGain: stunGain(field) };
  if (!h || !canopy) return base;
  if (canopy.dive) {
    const action = canopy.dive, phase = phaseOf(action, field.tick);
    const [start, end] = phase === 'windup' ? [action.startedTick, action.launchTick] : phase === 'dive' ? [action.launchTick, action.impactTick] : [action.impactTick, action.finishTick];
    return { ...base, kind: action.kind, phase, reason: phase === 'recover' ? 'recovery' : 'busy', targetId: action.targetId,
      targetPoint: { ...action.landing, sceneId: action.sceneId }, diveTicks: action.impactTick - action.launchTick, progress: clamp((field.tick - start) / (end - start), 0, 1), locked: true };
  }
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId)!, perch = perchOf(field, scene.id, h.habitat!.actors.player.perchId);
  const modern = h.habitat!.version === 3;
  const from = { x: field.player.x, y: field.player.y, z: h.player.z };
  const visible = new Set(reserveHuntTacticalContactsV1(field).filter(contact => contact.visibility === 'visible').map(contact => contact.id));
  const candidates = field.prey.filter(prey => (prey.status === 'active' || prey.status === 'stunned') && h.actors[prey.id].sceneId === scene.id && visible.has(prey.id))
    .sort((a, b) => distance(a, field.player) - distance(b, field.player) || a.id.localeCompare(b.id));
  const issue = (prey: ReserveFieldPreyV1): ReserveDiveReasonV1 => {
    const at = h.actors[prey.id];
    if (!at.grounded || (modern ? from.z - at.z < 32 : Math.abs(at.z) > .1)) return 'height';
    if ((!modern || scene.mode === 'belt') && Math.abs(prey.y - field.player.y) > rules.depth) return 'depth';
    if (distance(prey, field.player) > rules.range) return 'range';
    if (modern) {
      const landing = { ...prey, z: at.z };
      if (!reserveHuntHabitatSupportedV2(scene, landing)) return 'landing';
      return reserveHuntHabitatArcClearV2(scene, from, landing, 12) ? 'ready' : 'blocked';
    }
    if (!reserveScenePointClearV2(scene, prey, 18)) return 'landing';
    return corridorClear(scene, field.player, prey) ? 'ready' : 'blocked';
  };
  const target = candidates.find(prey => issue(prey) === 'ready') ?? candidates[0];
  let reason: ReserveDiveReasonV1 = target ? issue(target) : 'no-target';
  if (field.phase !== 'hunt') reason = 'phase';
  else if (h.transition && field.tick - h.transition.tick < 18) reason = 'transition';
  else if (h.habitat!.actors.player.traversal) reason = 'traversal';
  else if (!perch || !modern && scene.mode !== 'belt' || field.player.mounted) reason = 'perch';
  else if (kind === 'lethal' && field.draft.equipment === 'unarmed') reason = 'equipment';
  else if (h.tactics!.snaredUntil > field.tick) reason = 'snared';
  else if (field.player.cooldown > 0) reason = 'cooldown';
  else if (field.player.energy < rules.cost) reason = 'energy';
  return { ...base, reason, canStart: reason === 'ready', targetId: target?.id ?? null,
    targetPoint: target ? { x: target.x, y: target.y, z: modern ? h.actors[target.id].z : 0, sceneId: scene.id } : null,
    diveTicks: target ? diveDuration(from, { x: target.x, y: target.y, z: modern ? h.actors[target.id].z : 0 }, modern) : 18 };
}
interface ImpactServices {
  stun: (prey: ReserveFieldPreyV1, amount: number) => void;
  damage: (prey: ReserveFieldPreyV1, amount: number) => void;
}
function impact(field: ReserveHuntFieldV1, action: ReserveDiveActionV1, services: ImpactServices): void {
  const h = field.hybrid!, target = field.prey.find(prey => prey.id === action.targetId), at = target && h.actors[target.id];
  const landingZ = h.habitat!.version === 3 ? action.landing.z : 0;
  const available = !!target && (target.status === 'active' || target.status === 'stunned') && at?.sceneId === action.sceneId;
  const hit = available && field.player.hp > 0 && distance(target, action.landing) <= RESERVE_DIVE_RULES_V1.hitRadius && Math.abs(at.z - landingZ) <= 42
    && reserveHabitatSightLineV1(reserveHuntSceneV2(field.worldId, action.sceneId)!, action.landing, landingZ, target, at.z);
  if (hit) {
    if (action.kind === 'stun') services.stun(target, stunGain(field));
    else {
      if (field.draft.doctrine === 'clan' && (target.status === 'stunned' || field.draft.preyArmament === 'disarmed' && !reservePreyNaturalWeaponsV2(target.definitionId))) field.honorIncidents++;
      services.damage(target, 55);
    }
    exposeReserveHuntHabitatActorV1(field, target.id, 90);
  }
  action.resolved = true; action.hit = hit;
  h.canopy!.feedback = { tick: field.tick, kind: action.kind, targetId: action.targetId, sceneId: action.sceneId, point: { ...action.landing },
    hit, reason: hit ? 'hit' : available ? 'evaded' : 'target-lost' };
  h.lastAttack = { tick: field.tick, kind: action.kind, targetId: hit ? action.targetId : null }; h.combo = 0; h.comboUntil = 0;
  field.player.cooldown = Math.max(field.player.cooldown, 18);
  exposeReserveHuntHabitatActorV1(field, 'player', 90);
  field.lastEvent = hit ? `${reservePreyLabelV1(target!.definitionId, action.targetId)} atteint à l’impact. Reprends tes appuis avant la suite.` : 'L’impact manque la cible. Le point visé est resté verrouillé ; reprends tes appuis.';
}
/** Returns whether this versioned action owns player movement for the tick. */
export function updateReserveHuntCanopyPlayerV1(field: ReserveHuntFieldV1, input: ReserveHuntInputV1, services: ImpactServices): boolean {
  const h = field.hybrid!, canopy = h.canopy;
  if (!canopy) return false;
  if (canopy.feedback && field.tick - canopy.feedback.tick > 60) canopy.feedback = null;
  let action = canopy.dive;
  if (action && field.tick >= action.finishTick) { canopy.dive = null; action = null; }
  if (!action && input.dive && !canopy.previousDive) {
    const readout = reserveHuntDiveReadoutV1(field, input.dive);
    if (readout.canStart && readout.targetId && readout.targetPoint) {
      const { x, y, z } = readout.targetPoint;
      action = { kind: input.dive, targetId: readout.targetId, sceneId: h.sceneId, fromPerchId: h.habitat!.actors.player.perchId!,
        from: { x: field.player.x, y: field.player.y, z: h.player.z }, landing: { x, y, z }, startedTick: field.tick,
        launchTick: field.tick + readout.windupTicks, impactTick: field.tick + readout.windupTicks + readout.diveTicks,
        finishTick: field.tick + readout.windupTicks + readout.diveTicks + readout.recoveryTicks, resolved: false, hit: false };
      canopy.dive = action; field.player.energy -= readout.energyCost;
      const dx = x - field.player.x, dy = y - field.player.y, length = Math.hypot(dx, dy);
      if (dx) field.player.facing = dx < 0 ? -1 : 1;
      if (length > 0) { h.player.aimX = dx / length; h.player.aimY = dy / length; }
      field.lastEvent = input.dive === 'stun' ? 'Embuscade de neutralisation : point de réception verrouillé.' : 'Frappe plongeante : point de réception verrouillé.';
      exposeReserveHuntHabitatActorV1(field, 'player', 90);
    }
  }
  if (!action) return false;
  const modern = h.habitat!.version === 3, pose = poseAt(action, field.tick, modern);
  field.player.x = pose.x; field.player.y = pose.y; field.player.cloak = false;
  Object.assign(h.player, { z: pose.z, vz: pose.vz, grounded: pose.grounded, route: [], routeGoal: '', routeTick: field.tick, jumpBufferUntil: 0, coyoteUntil: 0 });
  if (field.tick >= action.launchTick) { h.habitat!.actors.player.perchId = null; h.habitat!.actors.player.traversal = null; }
  if (field.tick >= action.impactTick) {
    if (!modern || pose.z === 0) { h.player.lastSafeX = pose.x; h.player.lastSafeY = pose.y; }
    if (!action.resolved) impact(field, action, services);
  }
  return true;
}

/** Humanoids can evade the announced point only after actually seeing the
 * attacking hunter. The landing point, rather than a live hidden body, is used. */
export function reserveHuntDiveEvasionGoalV1(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, seesHunter: boolean, alert: number): (ReservePointV2 & { sceneId: string }) | null {
  const h = field.hybrid!, action = h.canopy?.dive, at = h.actors[prey.id];
  const modern = h.habitat?.version === 3;
  if (!action || action.resolved || action.targetId !== prey.id || action.sceneId !== at.sceneId || !seesHunter || alert < 45
    || reservePreyNaturalWeaponsV2(prey.definitionId) || !reservePreyV1(prey.definitionId)?.speed || !at.grounded || !modern && Math.abs(at.z) > .1) return null;
  const scene = reserveHuntSceneV2(field.worldId, at.sceneId)!;
  const points = [{ x: action.landing.x, y: action.landing.y - 110 }, { x: action.landing.x, y: action.landing.y + 110 },
    { x: action.landing.x - 110, y: action.landing.y }, { x: action.landing.x + 110, y: action.landing.y }];
  const target = points.filter(point => modern ? reserveHuntHabitatSupportedSegmentV2(scene, { ...prey, z: at.z }, { ...point, z: at.z })
    : corridorClear(scene, prey, point)).sort((a, b) => distance(a, prey) - distance(b, prey) || a.y - b.y || a.x - b.x)[0];
  return target ? { ...target, sceneId: scene.id } : null;
}

/** Bounded rival route: real reciprocal links, a pause between leaps, and no
 * immediate reversal. Sensed positions or a dated memory are the only goals. */
export function tryReserveHuntRivalLeapV1(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1,
  memory: (ReservePointV2 & { sceneId: string; tick: number }) | null, sensed: (ReservePointV2 & { sceneId: string }) | null): boolean {
  const h = field.hybrid!, state = h.canopy?.rivals[prey.id], at = h.actors[prey.id], habitatActor = h.habitat?.actors[prey.id];
  if (!state || !habitatActor || prey.status !== 'active' || reservePreyV1(prey.definitionId)?.species !== 'yautja') return false;
  if (!habitatActor.perchId) {
    if (!habitatActor.traversal && (state.previousPerchId || state.leaps)) { state.previousPerchId = null; state.leaps = 0; state.nextLeapTick = field.tick + 120; }
    return false;
  }
  const habitat = habitatOf(field, at.sceneId)!, current = perchOf(field, at.sceneId, habitatActor.perchId)!;
  if (state.previousPerchId === null) { state.previousPerchId = current.id; state.nextLeapTick = Math.max(state.nextLeapTick, field.tick + 45); return false; }
  const target = sensed ?? (memory && field.tick - memory.tick <= 360 ? memory : null);
  if (!target || target.sceneId !== at.sceneId || field.tick < state.nextLeapTick || state.leaps >= 2 || field.tick >= habitatActor.canopyUntil - 32) return false;
  const choices = habitat.links.filter(link => link.fromPerchId === current.id || link.toPerchId === current.id)
    .map(link => perchOf(field, at.sceneId, link.fromPerchId === current.id ? link.toPerchId : link.fromPerchId)!)
    .filter(perch => perch.id !== state.previousPerchId && (h.habitat!.version === 3
      ? reserveHuntHabitatArcClearV2(reserveHuntSceneV2(field.worldId, at.sceneId)!, { ...prey, z: at.z }, perch, 48)
      : corridorClear(reserveHuntSceneV2(field.worldId, at.sceneId)!, prey, perch)));
  // A rival relocates to a different angle even after losing sight; the remembered
  // point biases the choice without supplying the hunter's current coordinates.
  const desired = prey.definitionId === 'vek-thaar' && sensed ? 100 : 260;
  const score = (perch: ReserveHabitatPerchV2) => Math.abs(distance(perch, target) - desired);
  choices.sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id));
  const next = choices[0], tree = next && habitat.trees.find(tree => tree.id === next.treeId);
  if (sensed && prey.definitionId === 'vek-thaar' && (!next || score(next) >= score(current) - 15)) {
    habitatActor.canopyUntil = field.tick; return false;
  }
  if (!next || !tree || !beginReserveHuntHabitatTraversalV1(field, prey.id, 'leap', tree, next)) return false;
  state.previousPerchId = current.id; state.nextLeapTick = field.tick + 90; state.leaps++;
  exposeReserveHuntHabitatActorV1(field, prey.id, 45);
  return true;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const number = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const near = (a: number, b: number) => Math.abs(a - b) < .00001;
function validPoint(point: unknown, scene: ReserveHuntSceneV2, modern = false): point is ElevatedPoint {
  return record(point) && exact(point, ['x', 'y', 'z']) && number(point.x, 18, scene.width - 18) && number(point.y, 18, scene.height - 18) && number(point.z, 0, 260)
    && (modern ? reserveHuntHabitatBodyClearV2(scene, point as unknown as ElevatedPoint)
      : reserveScenePointClearV2(scene, { x: point.x as number, y: point.y as number }, 18));
}
export function reserveHuntCanopyValidV1(field: ReserveHuntFieldV1, value: unknown): value is ReserveHuntCanopyStateV1 {
  const h = field.hybrid;
  if (!h?.habitat || !h.tactics || !record(value) || !exact(value, ['version', 'dive', 'previousDive', 'rivals', 'feedback']) || value.version !== 1
    || typeof value.previousDive !== 'boolean' || !record(value.rivals)) return false;
  const modern = h.habitat.version === 3;
  if (Object.keys(value.rivals).length !== field.prey.length || !field.prey.every(prey => Object.hasOwn(value.rivals as object, prey.id))) return false;
  for (const prey of field.prey) {
    const rival = value.rivals[prey.id];
    if (!record(rival) || !exact(rival, ['nextLeapTick', 'previousPerchId', 'leaps']) || !integer(rival.nextLeapTick, 0, field.tick + 120) || !integer(rival.leaps, 0, 2)
      || rival.leaps > 0 && rival.previousPerchId === null
      || rival.previousPerchId !== null && !habitatOf(field, h.actors[prey.id].sceneId)?.perches.some(perch => perch.id === rival.previousPerchId)) return false;
    if (reservePreyV1(prey.definitionId)?.species !== 'yautja' && (rival.nextLeapTick !== 0 || rival.previousPerchId !== null || rival.leaps !== 0)) return false;
  }
  if (value.dive !== null) {
    const action = value.dive, scene = reserveHuntSceneV2(field.worldId, h.sceneId)!;
    if (!record(action) || !exact(action, ['kind', 'targetId', 'sceneId', 'fromPerchId', 'from', 'landing', 'startedTick', 'launchTick', 'impactTick', 'finishTick', 'resolved', 'hit'])
      || !['stun', 'lethal'].includes(action.kind as string) || action.kind === 'lethal' && field.draft.equipment === 'unarmed'
      || !field.prey.some(prey => prey.id === action.targetId) || action.sceneId !== h.sceneId || !modern && scene.mode !== 'belt'
      || !['hunt', 'incapacitated'].includes(field.phase) || !validPoint(action.from, scene, modern) || !validPoint(action.landing, scene, modern)
      || (modern ? action.from.z - action.landing.z < 32 || !reserveHuntHabitatSupportedV2(scene, action.landing) : action.landing.z !== 0)
      || !integer(action.startedTick, 1, field.tick) || action.launchTick !== action.startedTick + 12
      || action.impactTick !== (action.launchTick as number) + diveDuration(action.from, action.landing, modern) || action.finishTick !== (action.impactTick as number) + 30
      || !integer(action.finishTick, field.tick + 1, field.tick + 72) || typeof action.resolved !== 'boolean' || typeof action.hit !== 'boolean'
      || action.resolved !== (field.tick >= (action.impactTick as number)) || !action.resolved && action.hit
      || distance(action.from, action.landing) > 300 || (!modern || scene.mode === 'belt') && Math.abs(action.from.y - action.landing.y) > 90
      || (modern ? !reserveHuntHabitatArcClearV2(scene, action.from, action.landing, 12) : !corridorClear(scene, action.from, action.landing))
      || field.player.mounted || h.habitat.actors.player.traversal !== null) return false;
    const perch = perchOf(field, scene.id, action.fromPerchId as string), typed = action as unknown as ReserveDiveActionV1;
    if (!perch || (modern ? !reserveHuntHabitatPerchContainsV2(perch, action.from) : !near(action.from.z, perch.z) || !near(action.from.y, perch.y)
      || !number(action.from.x, perch.x - perch.width / 2 + 18, perch.x + perch.width / 2 - 18))
      || h.habitat.actors.player.perchId !== (field.tick < typed.launchTick ? perch.id : null)) return false;
    const expected = poseAt(typed, field.tick, modern);
    if (!near(field.player.x, expected.x) || !near(field.player.y, expected.y) || !near(h.player.z, expected.z) || !near(h.player.vz, expected.vz)
      || h.player.grounded !== expected.grounded || field.player.cloak) return false;
  }
  if (value.feedback !== null) {
    const event = value.feedback;
    if (!record(event) || !exact(event, ['tick', 'kind', 'targetId', 'sceneId', 'point', 'hit', 'reason']) || !integer(event.tick, Math.max(1, field.tick - 60), field.tick)
      || !['stun', 'lethal'].includes(event.kind as string) || !field.prey.some(prey => prey.id === event.targetId) || typeof event.hit !== 'boolean'
      || !['hit', 'evaded', 'target-lost'].includes(event.reason as string) || event.hit !== (event.reason === 'hit')) return false;
    const scene = reserveHuntSceneV2(field.worldId, event.sceneId);
    if (!scene || !validPoint(event.point, scene, modern) || (modern ? !reserveHuntHabitatSupportedV2(scene, event.point) : event.point.z !== 0)) return false;
  }
  if (value.dive !== null && (value.dive as unknown as ReserveDiveActionV1).resolved) {
    const action = value.dive as unknown as ReserveDiveActionV1, event = value.feedback as unknown as ReserveDiveFeedbackV1 | null;
    if (!event || event.tick !== action.impactTick || event.kind !== action.kind || event.targetId !== action.targetId || event.sceneId !== action.sceneId
      || event.hit !== action.hit || event.point.x !== action.landing.x || event.point.y !== action.landing.y || event.point.z !== action.landing.z) return false;
  }
  return true;
}
