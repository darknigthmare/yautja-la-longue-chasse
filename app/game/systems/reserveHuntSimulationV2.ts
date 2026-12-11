import { RESERVE_EXPANSE_SUFFIX_V3 } from './reserveHuntExpanseV3';
import { reservePreyNaturalWeaponsV2, reservePreyContainmentV2, reservePreyV1, reservePreyLabelV1 } from './reserveHuntCatalogueV1';
import { reserveHuntNativeFlyerV1, reserveHuntNativeMobilityValidV1, stepReserveHuntNativeFlightV1,
  type ReserveHuntNativeMobilityStateV1 } from './reserveHuntNativeMobilityV1';
import { reserveHuntDeploymentActorV1, reserveHuntDeploymentHeightV1, reserveHuntDeploymentActiveV1,
  reserveHuntDeploymentValidV1 } from './reserveHuntDeploymentV1';
import { updateReserveHuntHabitatPlayerV1, recordReserveHuntHabitatMotionV1, reserveHuntHabitatValidV1, reserveHuntHabitatCanSeeV1, reserveHabitatSightLineV1, type ReserveHuntHabitatStateV1 } from './reserveHuntHabitatV1';
import { updateReserveHuntCanopyPlayerV1, reserveHuntCanopyBusyV1, reserveHuntCanopyValidV1, type ReserveHuntCanopyStateV1 } from './reserveHuntCanopyV1';
import { reserveHuntHabitatBodyClearV2 } from './reserveHuntHabitatGeometryV2';
import { reserveHuntRescueIntentV1, updateReserveHuntRescueV1, reserveHuntRescueValidV1, reserveHuntSupportEvacuatingV1,
  RESERVE_SUPPORT_RESCUE_RULES_V1, type ReserveHuntRescueStateV1 } from './reserveHuntRescueV1';
import { reserveHuntTacticalContactsV1, reserveHuntArrivalProtectedV1, recordReserveHuntTacticalStimuliV1, stepReserveHuntTacticsV1, observeReserveHuntTacticsV1, reserveHuntKnownTrailV1, reserveHuntTacticsValidV1, type ReserveHuntTacticsStateV1 } from './reserveHuntTacticsV1';
import { reserveHuntFieldValidV1, reserveHuntInputValidV1, type ReserveHuntFieldV1, type ReserveHuntInputV1, type ReserveFieldPreyV1, type ReserveFieldSupportV1 } from './reserveHuntSimulationV1';
import {
  reserveHuntWorldV2, reserveHuntSceneV2, reserveSceneRouteV2, reserveScenePointClearV2, reservePointInRectV2,
  RESERVE_TERRAIN_METRICS_V2, type ReserveHuntSceneV2, type ReservePointV2, type ReservePortalV2,
} from './reserveHuntWorldsV2';

export type ReserveSquadOrderV2 = 'follow' | 'hold' | 'track';
export interface ReserveHybridMotionV2 {
  sceneId: string; z: number; vz: number; grounded: boolean; lastPortalTick: number;
  lastSafeX: number; lastSafeY: number;
  /** Persisted deterministic local path. Recomputed on goal/scene changes or after a short timeout. */
  route: ReservePointV2[]; routeGoal: string; routeTick: number;
}
export interface ReserveHybridPlayerV2 extends ReserveHybridMotionV2 {
  previousJump: boolean; previousInteract: boolean; previousDodge: boolean; previousScan: boolean;
  aimX: number; aimY: number; jumpBufferUntil: number; coyoteUntil: number;
}
export interface ReserveHybridTrackV2 extends ReservePointV2 {
  actorId: string; sceneId: string; tick: number; facing: -1 | 1;
}
export interface ReserveHybridStateV2 {
  version: 2; sceneId: string; player: ReserveHybridPlayerV2;
  actors: Record<string, ReserveHybridMotionV2>;
  visitedSceneIds: string[];
  transition: { fromSceneId: string; toSceneId: string; tick: number } | null;
  order: ReserveSquadOrderV2;
  holdPosition: ReservePointV2 & { sceneId: string };
  scanUntil: number; scanCooldownUntil: number;
  dodgeUntil: number; dodgeCooldownUntil: number;
  combo: number; comboUntil: number; hitFlashUntil: number;
  preyEscapeTick: number;
  lastAttack: { tick: number; kind: 'stun' | 'lethal'; targetId: string | null } | null;
  tracks: ReserveHybridTrackV2[];
  /** Explicitly opted in at launch; absence keeps the published V2 encounter rules. */
  tactics?: ReserveHuntTacticsStateV1;
  /** Explicit terrain opt-in; absence preserves every historic V2 rule. */
  habitat?: ReserveHuntHabitatStateV1;
  /** Habitat-v2 encounter extension; habitat-v1 remains byte-compatible. */
  canopy?: ReserveHuntCanopyStateV1;
  /** Support rescue is separately frozen at launch; historic returns stay exact. */
  rescue?: ReserveHuntRescueStateV1;
  /** Source locomotion is frozen only on new native-v1 departures. */
  nativeMobility?: ReserveHuntNativeMobilityStateV1;
}

export const RESERVE_HYBRID_PHYSICS_V2 = {
  hz: 30, walkSpeed: 220, mountedSpeed: 285, jumpVelocity: 420, gravity: 980,
  jumpBufferTicks: 4, coyoteTicks: 3, portalCooldownTicks: 24, transitionTicks: 18,
  dodgeTicks: 9, dodgeCooldownTicks: 32, escapeWindowTicks: 30 * 480,
  scanTicks: 180, scanCooldownTicks: 360,
} as const;

export function reserveHybridActorV2(field: ReserveHuntFieldV1, id: string): ReserveHybridMotionV2 | undefined {
  return id === 'player' ? field.hybrid?.player : field.hybrid?.actors[id];
}

const HZ = RESERVE_HYBRID_PHYSICS_V2.hz;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const livingPrey = (actor: ReserveFieldPreyV1) => actor.status === 'active' || actor.status === 'stunned' || actor.status === 'descending';
const motion = (sceneId: string, point: ReservePointV2, z = 0): ReserveHybridMotionV2 => ({
  sceneId, z, vz: 0, grounded: z === 0, lastPortalTick: 0,
  lastSafeX: point.x, lastSafeY: point.y, route: [], routeGoal: '', routeTick: 0,
});
function freeNear(scene: ReserveHuntSceneV2, point: ReservePointV2, index = 0, radius: number = RESERVE_TERRAIN_METRICS_V2.actorRadius): ReservePointV2 {
  const offsets = [{ x: 0, y: 0 }];
  for (let ring = 1; ring <= 6; ring += 1) {
    for (let n = 0; n < 8; n += 1) {
      const angle = n * Math.PI / 4;
      offsets.push({ x: Math.cos(angle) * ring * 48, y: Math.sin(angle) * ring * 48 });
    }
  }
  for (let n = 0; n < offsets.length; n += 1) {
    const offset = offsets[(n + index) % offsets.length];
    const candidate = { x: clamp(point.x + offset.x, radius + 1, scene.width - radius - 1),
      y: scene.mode === 'side' ? scene.height / 2 : clamp(point.y + offset.y, radius + 1, scene.height - radius - 1) };
    if (reserveScenePointClearV2(scene, candidate, radius)
      && !scene.hazards.some(hazard => reservePointInRectV2(candidate, hazard, radius))
      && !scene.gaps.some(gap => scene.mode === 'side' && candidate.x > gap.x - radius && candidate.x < gap.x + gap.width + radius)) return candidate;
  }
  return { ...scene.spawn };
}

/** Distinct arrival silhouettes on the expanded floor, with native collision
 * checks. Historical offsets remain unchanged for all already saved worlds. */
function arrivalNear(scene: ReserveHuntSceneV2, point: ReservePointV2, index: number, kind: 'prey' | 'support', radius = 18) {
  if (!scene.worldId.endsWith(RESERVE_EXPANSE_SUFFIX_V3)) return freeNear(scene, point, kind === 'prey' ? index * 2 : 2 + index * 2, radius);
  if (kind === 'prey' && index === 0) return freeNear(scene, point, 0, radius);
  const slot = kind === 'prey' ? index - 1 : index;
  const lateral = (slot % 2 ? 1 : -1) * ((kind === 'prey' ? 155 : 105) + Math.floor(slot / 2) * 115);
  const target = scene.mode === 'isometric' ? { x: point.x + lateral, y: point.y - lateral }
    : { x: point.x + lateral * 1.4, y: point.y };
  return freeNear(scene, target, 0, radius);
}

/** Canonical arrival anchors, also used to verify a frozen deployment manifest.
 * Reading these points never moves an actor in an already running sortie. */
export function reserveHuntInsertionPositionsV2(field: ReserveHuntFieldV1) {
  const world = reserveHuntWorldV2(field.worldId)!;
  const entry = reserveHuntSceneV2(world.id, world.entrySceneId)!;
  const player = freeNear(entry, world.extraction);
  const drop = world.dropZones.find(zone => zone.id === field.draft.dropZoneId) ?? world.dropZones[0];
  const dropScene = reserveHuntSceneV2(world.id, drop.sceneId)!;
  return {
    player: { sceneId: entry.id, ...player },
    prey: field.prey.map((actor, index) => ({ id: actor.id, sceneId: dropScene.id, ...arrivalNear(dropScene, drop, index, 'prey') })),
    supports: field.supports.map((actor, index) => ({ id: actor.id, sceneId: entry.id,
      ...arrivalNear(entry, player, index, 'support', actor.kind === 'mount' ? 34 : 18) })),
    cargo: { sceneId: entry.id, ...freeNear(entry, player, 12) },
  };
}

/** Called once by the launch transaction. Existing V1 sorties are never silently
 * projected into a new terrain, and a frozen loadout/identity manifest is retained. */
export function upgradeReserveHuntFieldV2(base: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (base.hybrid) return structuredClone(base);
  if (base.tick !== 0 || base.phase !== 'insertion') throw new TypeError('Une chasse commencée conserve son terrain d’origine.');
  const world = reserveHuntWorldV2(base.worldId);
  if (!world) throw new TypeError('Monde de réserve hybride inconnu.');
  const field = structuredClone(base), entry = reserveHuntSceneV2(world.id, world.entrySceneId)!;
  const playerPoint = freeNear(entry, world.extraction);
  Object.assign(field.player, playerPoint);
  const drop = world.dropZones.find(zone => zone.id === base.draft.dropZoneId) ?? world.dropZones[0];
  const dropScene = reserveHuntSceneV2(world.id, drop.sceneId)!;
  const actors: Record<string, ReserveHybridMotionV2> = {};
  for (const [index, prey] of field.prey.entries()) {
    Object.assign(prey, arrivalNear(dropScene, drop, index, 'prey'));
    actors[prey.id] = motion(dropScene.id, prey, prey.status === 'descending' ? 380 : 0);
  }
  for (const [index, support] of field.supports.entries()) {
    const point = arrivalNear(entry, playerPoint, index, 'support', support.kind === 'mount' ? 34 : 18);
    Object.assign(support, point);
    actors[support.id] = motion(entry.id, point, 420);
  }
  field.hybrid = { version: 2, sceneId: entry.id,
    player: { ...motion(entry.id, playerPoint, 420), previousJump: false, previousInteract: false, previousDodge: false,
      previousScan: false, aimX: 1, aimY: 0, jumpBufferUntil: 0, coyoteUntil: 0 }, actors,
    visitedSceneIds: [entry.id], transition: null, order: 'follow', holdPosition: { sceneId: entry.id, ...playerPoint },
    scanUntil: 0, scanCooldownUntil: 0, dodgeUntil: 0, dodgeCooldownUntil: 0,
    combo: 0, comboUntil: 0, hitFlashUntil: 0,
    preyEscapeTick: field.player.landTick + RESERVE_HYBRID_PHYSICS_V2.escapeWindowTicks,
    lastAttack: null, tracks: [] };
  field.lastEvent = 'Insertion engagée. Les secteurs partagent les mêmes proies : leurs pistes persistent entre les passages.';
  return field;
}

function segmentHitsRect(a: ReservePointV2, b: ReservePointV2, rect: { x: number; y: number; width: number; height: number }, radius: number): boolean {
  let t0 = 0, t1 = 1;
  const minX = rect.x - radius, maxX = rect.x + rect.width + radius;
  const minY = rect.y - radius, maxY = rect.y + rect.height + radius;
  for (const [start, delta, min, max] of [[a.x, b.x - a.x, minX, maxX], [a.y, b.y - a.y, minY, maxY]]) {
    if (Math.abs(delta) < .000001) { if (start <= min || start >= max) return false; continue; }
    const near = (min - start) / delta, far = (max - start) / delta;
    t0 = Math.max(t0, Math.min(near, far)); t1 = Math.min(t1, Math.max(near, far));
    if (t0 >= t1) return false;
  }
  return t1 > 0 && t0 < 1;
}
function lineClear(scene: ReserveHuntSceneV2, a: ReservePointV2, b: ReservePointV2, radius: number): boolean {
  return !scene.obstacles.some(rect => segmentHitsRect(a, b, rect, radius));
}
/** Small visibility graph over actual blocker corners, with Euclidean Dijkstra.
 * Local paths are reused in saved actor state; no per-frame global pathfinder. */
export function reserveHybridPathV2(scene: ReserveHuntSceneV2, from: ReservePointV2, to: ReservePointV2, radius = 18): ReservePointV2[] {
  if (scene.mode === 'side') return [{ x: clamp(to.x, radius, scene.width - radius), y: scene.height / 2 }];
  const target = reserveScenePointClearV2(scene, to, radius) ? to : freeNear(scene, to, 0, radius);
  if (lineClear(scene, from, target, radius)) return [{ x: target.x, y: target.y }];
  const pad = radius + 4, nodes: ReservePointV2[] = [{ x: from.x, y: from.y }, { x: target.x, y: target.y }];
  for (const rect of scene.obstacles) for (const x of [rect.x - pad, rect.x + rect.width + pad]) {
    for (const y of [rect.y - pad, rect.y + rect.height + pad]) {
      if (reserveScenePointClearV2(scene, { x, y }, radius)) nodes.push({ x, y });
    }
  }
  const costs = nodes.map(() => Infinity), parents = nodes.map(() => -1), visited = new Set<number>();
  costs[0] = 0;
  for (let step = 0; step < nodes.length; step += 1) {
    let at = -1;
    for (let i = 0; i < nodes.length; i += 1) if (!visited.has(i) && (at === -1 || costs[i] < costs[at])) at = i;
    if (at === -1 || costs[at] === Infinity) break;
    if (at === 1) {
      const route: ReservePointV2[] = []; let cursor = 1;
      while (cursor !== 0 && cursor !== -1) { route.push(nodes[cursor]); cursor = parents[cursor]; }
      return route.reverse();
    }
    visited.add(at);
    for (let i = 0; i < nodes.length; i += 1) {
      if (visited.has(i) || !lineClear(scene, nodes[at], nodes[i], radius)) continue;
      const cost = costs[at] + distance(nodes[at], nodes[i]);
      if (cost < costs[i]) { costs[i] = cost; parents[i] = at; }
    }
  }
  return [];
}
function terrainSpeed(scene: ReserveHuntSceneV2, point: ReservePointV2): number {
  return scene.surfaces.reduce((speed, surface) => reservePointInRectV2(point, surface) ? Math.min(speed, surface.speed) : speed, 1);
}
function moveGround(actor: ReservePointV2 & { facing: -1 | 1 }, state: ReserveHybridMotionV2,
  scene: ReserveHuntSceneV2, dx: number, dy: number, radius: number): void {
  const nextX = clamp(actor.x + dx, radius, scene.width - radius);
  const nextY = scene.mode === 'side' ? scene.height / 2 : clamp(actor.y + dy, radius, scene.height - radius);
  if (reserveScenePointClearV2(scene, { x: nextX, y: actor.y }, radius)) actor.x = nextX;
  if (reserveScenePointClearV2(scene, { x: actor.x, y: nextY }, radius)) actor.y = nextY;
  if (Math.abs(dx) > .01) actor.facing = dx > 0 ? 1 : -1;
  // The last safe floor point is used only after falling into a real side gap.
  if (state.grounded && state.z === 0 && !scene.gaps.some(gap => actor.x > gap.x - radius && actor.x < gap.x + gap.width + radius)) {
    state.lastSafeX = actor.x; state.lastSafeY = actor.y;
  }
}
function inGap(scene: ReserveHuntSceneV2, x: number): boolean {
  return scene.mode === 'side' && scene.gaps.some(gap => x > gap.x && x < gap.x + gap.width);
}
function physics(actor: ReservePointV2 & { hp: number }, state: ReserveHybridMotionV2, scene: ReserveHuntSceneV2): boolean {
  if (state.grounded) {
    const supported = state.z === 0 ? !inGap(scene, actor.x)
      : scene.platforms.some(platform => Math.abs(platform.z - state.z) < .1 && actor.x >= platform.x && actor.x <= platform.x + platform.width);
    if (supported) return false;
    state.grounded = false;
  }
  const before = state.z;
  state.vz -= RESERVE_HYBRID_PHYSICS_V2.gravity / HZ;
  state.z += state.vz / HZ;
  if (state.vz <= 0) {
    const platforms = scene.mode === 'side' ? scene.platforms.filter(platform => actor.x >= platform.x && actor.x <= platform.x + platform.width && before >= platform.z && state.z <= platform.z) : [];
    const landingZ = platforms.length ? Math.max(...platforms.map(platform => platform.z)) : !inGap(scene, actor.x) && state.z <= 0 ? 0 : null;
    if (landingZ !== null) { state.z = landingZ; state.vz = 0; state.grounded = true; }
  }
  if (state.z < -130) {
    actor.x = state.lastSafeX; actor.y = state.lastSafeY; actor.hp = Math.max(0, actor.hp - 12);
    state.z = 0; state.vz = 0; state.grounded = true; state.route = []; state.routeGoal = '';
    return true;
  }
  return false;
}
function tryAutoJump(actor: ReservePointV2, state: ReserveHybridMotionV2, scene: ReserveHuntSceneV2, dx: number): void {
  if (scene.mode !== 'side' || !state.grounded || Math.abs(dx) < .1) return;
  const sign = Math.sign(dx);
  const imminent = scene.gaps.some(gap => sign > 0 ? gap.x - actor.x >= 0 && gap.x - actor.x < 34
    : actor.x - gap.x - gap.width >= 0 && actor.x - gap.x - gap.width < 34);
  if (imminent) { state.vz = RESERVE_HYBRID_PHYSICS_V2.jumpVelocity; state.grounded = false; }
}
function travelPortal(field: ReserveHuntFieldV1, actor: ReservePointV2, state: ReserveHybridMotionV2, portal: ReservePortalV2, player: boolean): boolean {
  const destination = reserveHuntSceneV2(field.worldId, portal.targetSceneId);
  const reciprocal = destination?.portals.find(candidate => candidate.id === portal.targetPortalId);
  if (!destination || !reciprocal) return false;
  const from = state.sceneId;
  actor.x = reciprocal.spawn.x; actor.y = reciprocal.spawn.y;
  Object.assign(state, { sceneId: destination.id, z: 0, vz: 0, grounded: true,
    lastPortalTick: field.tick, lastSafeX: actor.x, lastSafeY: actor.y, route: [], routeGoal: '', routeTick: field.tick });
  if (player) {
    const h = field.hybrid!;
    h.sceneId = destination.id;
    if (!h.visitedSceneIds.includes(destination.id)) h.visitedSceneIds.push(destination.id);
    h.transition = { fromSceneId: from, toSceneId: destination.id, tick: field.tick };
    field.lastEvent = `${destination.name} — ${destination.mode === 'side' ? 'passage vertical' : destination.mode === 'belt' ? 'combat en profondeur' : 'territoire de traque'}.`;
  }
  return true;
}
function navigate(field: ReserveHuntFieldV1, actor: ReservePointV2 & { facing: -1 | 1; id?: string }, state: ReserveHybridMotionV2,
  goal: ReservePointV2 & { sceneId: string }, speed: number, mounted = false): void {
  const world = reserveHuntWorldV2(field.worldId)!, scene = reserveHuntSceneV2(field.worldId, state.sceneId)!;
  const radius = mounted ? 34 : 18;
  const flying = reserveHuntNativeFlyerV1(field, actor.id);
  let destination: ReservePointV2 = goal, portal: ReservePortalV2 | undefined;
  if (goal.sceneId !== state.sceneId) {
    const path = reserveSceneRouteV2(world, state.sceneId, goal.sceneId, mounted);
    if (!path || path.length < 2) return;
    portal = scene.portals.find(candidate => candidate.targetSceneId === path[1] && (!mounted || candidate.clearance === 'wide'));
    if (!portal) return;
    destination = portal;
    if (distance(actor, portal) <= portal.radius * .7 && (flying || state.grounded && state.z < 1) && field.tick - state.lastPortalTick >= 24) {
      const z = state.z;
      if (travelPortal(field, actor, state, portal, false) && flying) { state.z = z; state.grounded = false; }
      return;
    }
  }
  const goalKey = `${state.sceneId}:${Math.round(destination.x / 48)}:${Math.round(destination.y / 48)}`;
  if (state.routeGoal !== goalKey || field.tick - state.routeTick >= 45 || !state.route.length) {
    state.route = reserveHybridPathV2(scene, actor, destination, radius);
    state.routeGoal = goalKey; state.routeTick = field.tick;
  }
  while (state.route.length && distance(actor, state.route[0]) < 12) state.route.shift();
  const target = state.route[0];
  if (!target) return;
  const dx = target.x - actor.x, dy = scene.mode === 'side' ? 0 : target.y - actor.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  tryAutoJump(actor, state, scene, dx);
  const rate = Math.min(length, (scene.mode === 'side' && !state.grounded && !flying ? Math.max(220, speed) : speed) * (flying ? 1 : terrainSpeed(scene, actor)) / HZ);
  moveGround(actor, state, scene, dx / length * rate, dy / length * rate, radius);
}

function attackRanges(field: ReserveHuntFieldV1) {
  if (field.draft.equipment === 'unarmed') return { stun: 66, lethal: 0, stunDamage: 22, lethalDamage: 0, cooldown: 18 };
  if (field.draft.equipment === 'blades') return { stun: 76, lethal: 86, stunDamage: 25, lethalDamage: 32, cooldown: 17 };
  const net = field.loadout.gearIds.includes('netgun');
  const ranged = field.loadout.weaponIds.some(id => ['plasma-caster', 'smart-disc', 'yautja-bow'].includes(id));
  return { stun: net ? 420 : 92, lethal: ranged ? 470 : 100, stunDamage: net ? 42 : 29,
    lethalDamage: ranged ? 35 : 32, cooldown: ranged ? 20 : 16 };
}
export type ReserveHuntAttackReasonV2 = 'ready' | 'no-target' | 'cooldown' | 'range' | 'depth' | 'height' | 'blocked' | 'facing' | 'equipment' | 'transition' | 'phase' | 'dodging' | 'traversal';
export interface ReserveHuntAttackReadoutV2 {
  kind: 'stun' | 'lethal'; targetId: string | null; canAct: boolean; canHit: boolean;
  reason: ReserveHuntAttackReasonV2; cooldownTicks: number; range: number; stunGain: number;
}
/** The tactical HUD and the actual strike use this same selection and geometry.
 * An invalid nearby contact is returned only to explain why it cannot be hit. */
export function reserveHuntAttackReadoutV2(field: ReserveHuntFieldV1, kind: 'stun' | 'lethal'): ReserveHuntAttackReadoutV2 {
  const h = field.hybrid, ranges = attackRanges(field), range = kind === 'stun' ? ranges.stun : ranges.lethal;
  const empty: ReserveHuntAttackReadoutV2 = { kind, targetId: null, canAct: false, canHit: false, reason: 'phase', cooldownTicks: field.player.cooldown, range, stunGain: 0 };
  if (!h) return empty;
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId)!, p = field.player;
  const visible = new Set(reserveHuntTacticalContactsV1(field).map(contact => contact.id));
  const candidates = field.prey.filter(prey => (prey.status === 'active' || prey.status === 'stunned') && h.actors[prey.id].sceneId === h.sceneId && visible.has(prey.id))
    .sort((a, b) => distance(a, p) - distance(b, p));
  const aim = scene.mode === 'isometric' ? { x: h.player.aimX, y: h.player.aimY } : { x: p.facing, y: 0 };
  const issue = (prey: ReserveFieldPreyV1): ReserveHuntAttackReasonV2 => {
    const dx = prey.x - p.x, dy = prey.y - p.y, ranged = range > 150;
    if (Math.abs(h.player.z - h.actors[prey.id].z) > (ranged ? h.habitat ? 260 : 90 : 68)) return 'height';
    if (scene.mode === 'belt' && Math.abs(dy) > (ranged ? 68 : 46)) return 'depth';
    if ((scene.mode === 'isometric' ? Math.hypot(dx, dy) : Math.abs(dx)) > range) return 'range';
    if ((scene.mode === 'isometric' ? dx * aim.x + dy * aim.y : dx * (aim.x < 0 ? -1 : 1)) < -22) return 'facing';
    return (h.habitat ? reserveHabitatSightLineV1(scene, p, h.player.z, prey, h.actors[prey.id].z) : lineClear(scene, p, prey, 4)) ? 'ready' : 'blocked';
  };
  const target = candidates.find(prey => issue(prey) === 'ready') ?? candidates[0];
  let reason: ReserveHuntAttackReasonV2 = target ? issue(target) : 'no-target';
  if (field.phase !== 'hunt') reason = 'phase';
  else if (reserveHuntArrivalProtectedV1(field)) reason = 'transition';
  else if (reserveHuntCanopyBusyV1(field)) reason = 'traversal';
  else if (h.habitat?.actors.player.traversal) reason = 'traversal';
  else if (!range) reason = 'equipment';
  else if (field.tick < h.dodgeUntil) reason = 'dodging';
  else if (p.cooldown > 0) reason = 'cooldown';
  const canAct = !['phase', 'transition', 'traversal', 'equipment', 'dodging', 'cooldown'].includes(reason);
  const combo = field.tick <= h.comboUntil ? h.combo : 0;
  return { kind, targetId: target?.id ?? null, canAct, canHit: canAct && reason === 'ready', reason,
    cooldownTicks: p.cooldown, range, stunGain: kind === 'stun' ? ranges.stunDamage * (range <= 120 ? 1 + .12 * (combo % 3) : 1) : 0 };
}

/** Depth and elevation are physical hit conditions, not just draw ordering. */
export function reserveHybridCanHitV2(scene: ReserveHuntSceneV2, from: ReservePointV2, fromZ: number,
  target: ReservePointV2, targetZ: number, range: number, aim?: ReservePointV2): boolean {
  if (range <= 0 || Math.abs(fromZ - targetZ) > (range > 150 ? 90 : 68)) return false;
  const dx = target.x - from.x, dy = target.y - from.y;
  if (scene.mode === 'belt') {
    if (Math.abs(dy) > (range > 150 ? 68 : 46) || Math.abs(dx) > range) return false;
    if (aim && dx * (aim.x < 0 ? -1 : 1) < -22) return false;
  } else if (scene.mode === 'side') {
    if (Math.abs(dx) > range || aim && dx * (aim.x < 0 ? -1 : 1) < -22) return false;
  } else {
    if (Math.hypot(dx, dy) > range || aim && dx * aim.x + dy * aim.y < -22) return false;
  }
  return lineClear(scene, from, target, 4);
}
/** Shared capture geometry for gameplay and the contextual HUD. Habitat-v2
 * additionally prevents reaching a caisson through a solid corner. */
export function reserveHuntCanCaptureV2(field: ReserveHuntFieldV1, preyId: string): boolean {
  const h = field.hybrid, prey = field.prey.find(prey => prey.id === preyId);
  if (!h || !prey || prey.status !== 'stunned' || h.actors[preyId].sceneId !== h.sceneId
    || distance(prey, field.player) > 85 || Math.abs(h.player.z - h.actors[preyId].z) > 40) return false;
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId);
  if (!scene) return false;
  return h.canopy
    ? !reserveHuntCanopyBusyV1(field) && reserveHabitatSightLineV1(scene, field.player, h.player.z, prey, h.actors[preyId].z)
    // Older sorties retain their recorded distance/elevation capture contract.
    // New departures explicitly opt into habitat-v2 and its solid-corner test.
    : true;
}
function stun(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, amount: number): void {
  prey.stun = Math.min(100, prey.stun + amount);
  if (prey.stun >= 100) { prey.status = 'stunned'; prey.stunnedUntil = field.tick + 450;
    field.lastEvent = 'Proie immobilisée vivante. Approche et maintiens Capture pour fermer le caisson.'; }
}
function damageActor(field: ReserveHuntFieldV1, actor: ReserveFieldPreyV1 | ReserveFieldSupportV1 | ReserveHuntFieldV1['player'], damage: number, player = false): void {
  if (player && field.hybrid!.dodgeUntil > field.tick) return;
  if (player && field.hybrid!.tactics && (field.phase !== 'hunt' || reserveHuntArrivalProtectedV1(field))) return;
  actor.hp = Math.max(0, actor.hp - damage);
  if (player) field.hybrid!.hitFlashUntil = field.tick + 8;
  else if (!actor.hp) {
    if ('definitionId' in actor) actor.status = 'dead';
    else if ('kind' in actor) actor.status = 'down';
  }
}
function applyHazard(field: ReserveHuntFieldV1, actor: ReserveFieldPreyV1 | ReserveFieldSupportV1 | ReserveHuntFieldV1['player'], state: ReserveHybridMotionV2, player = false): void {
  if (state.z > 25) return;
  const scene = reserveHuntSceneV2(field.worldId, state.sceneId)!;
  const damage = scene.hazards.filter(hazard => reservePointInRectV2(actor, hazard)).reduce((total, hazard) => total + hazard.damagePerSecond / HZ, 0);
  if (damage) damageActor(field, actor, damage, player);
}
function addTracks(field: ReserveHuntFieldV1): void {
  const h = field.hybrid!;
  if (field.tick % 60 !== 0) return;
  for (const prey of field.prey) {
    if (prey.status !== 'active') continue;
    const at = h.actors[prey.id];
    if (reserveHuntNativeFlyerV1(field, prey.id) && !at.grounded) continue;
    h.tracks.push({ actorId: prey.id, sceneId: at.sceneId, x: prey.x, y: prey.y, tick: field.tick, facing: prey.facing });
  }
  // Six recent traces per possible prey are enough to read direction, without an unbounded save log.
  h.tracks = h.tracks.filter(track => field.tick - track.tick < 1200).slice(-48);
}

function mountedGoal(field: ReserveHuntFieldV1, goal: ReservePointV2 & { sceneId: string }): ReservePointV2 & { sceneId: string } {
  const scene = reserveHuntSceneV2(field.worldId, goal.sceneId)!;
  if (scene.mode !== 'side') return goal;
  // The animal takes the broad outside circuit and waits at the nearest end of
  // the narrow passage, instead of teleporting, shrinking or entering a gap.
  const exit = [...scene.portals].sort((a, b) => distance(a, goal) - distance(b, goal))[0];
  const destination = exit && reserveHuntSceneV2(field.worldId, exit.targetSceneId);
  const reciprocal = destination?.portals.find(portal => portal.id === exit.targetPortalId);
  return destination && reciprocal ? { sceneId: destination.id, ...reciprocal.spawn } : goal;
}
function updatePlayer(field: ReserveHuntFieldV1, input: ReserveHuntInputV1): void {
  const h = field.hybrid!, p = field.player, state = h.player;
  const canopyBusy = reserveHuntCanopyBusyV1(field);
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId)!, world = reserveHuntWorldV2(field.worldId)!;
  const mount = field.supports.find(actor => actor.kind === 'mount' && actor.status === 'active' && !reserveHuntSupportEvacuatingV1(field, actor.id));
  if (!mount || h.actors[mount.id].sceneId !== h.sceneId) p.mounted = false;
  if (p.cooldown > 0) p.cooldown -= 1;
  if (field.tick > h.comboUntil) h.combo = 0;
  if (field.phase === 'insertion') {
    const deployment = reserveHuntDeploymentActorV1(field, 'player');
    state.z = deployment ? reserveHuntDeploymentHeightV1(deployment, field.tick)
      : 420 * (1 - clamp((field.tick - (p.landTick - 90)) / 90, 0, 1));
    if (deployment) state.grounded = field.tick >= deployment.landTick;
    if (field.tick >= p.landTick) {
      state.z = 0; state.grounded = true; field.phase = 'hunt';
      field.lastEvent = 'Au sol. Lis les pistes dans le territoire, puis franchis les entrées pour poursuivre la chasse.';
    }
  }
  if (field.phase === 'hunt') {
    if (h.tactics && h.tactics.snaredUntil > field.tick && (input.jump && !state.previousJump || input.dodge && !state.previousDodge)) {
      h.tactics.snaredUntil = field.tick; field.lastEvent = 'Liens rompus. Tu retrouves ta mobilité.';
    }
    if (!canopyBusy && input.order && input.order !== h.order) {
      h.order = input.order;
      if (h.order === 'hold') h.holdPosition = { sceneId: h.sceneId, x: p.x, y: p.y };
      field.lastEvent = h.order === 'hold' ? 'Le groupe tient cette position.' : h.order === 'track' ? 'Le groupe suit la piste des proies et tente de les immobiliser.' : 'Le groupe reprend la formation.';
    }
    if (!canopyBusy && input.mount && !p.previousMount && mount && h.actors[mount.id].sceneId === h.sceneId && distance(p, mount) <= 95) {
      const animalState = h.actors[mount.id];
      if (p.mounted) p.mounted = false;
      else if (!state.grounded || state.z !== 0 || !animalState.grounded || animalState.z !== 0) {
        field.lastEvent = 'Rejoins la monture au même niveau, sur un sol stable.';
      } else if (!reserveScenePointClearV2(scene, p, RESERVE_TERRAIN_METRICS_V2.mountRadius)) {
        // A hunter fits through smaller clearances than the ridden animal. Do
        // not create a wider body in a wall and leave its input batch unwriteable.
        field.lastEvent = 'Il faut davantage d’espace pour monter ici.';
      } else if (!lineClear(scene, mount, p, RESERVE_TERRAIN_METRICS_V2.mountRadius)) {
        field.lastEvent = 'Un obstacle te sépare de la monture. Rejoins son côté libre.';
      } else {
        p.mounted = true;
        Object.assign(mount, { x: p.x, y: p.y });
        Object.assign(animalState, { lastSafeX: p.x, lastSafeY: p.y, route: [], routeGoal: '', routeTick: field.tick });
      }
    }
    if (!canopyBusy && input.cloak && !p.previousCloak && field.draft.equipment === 'standard' && p.energy >= 10) p.cloak = !p.cloak;
    if (p.cloak) { p.energy = Math.max(0, p.energy - .08); if (!p.energy) p.cloak = false; }
    else p.energy = Math.min(100, p.energy + .05);
    if (!canopyBusy && input.scan && !state.previousScan && field.tick >= h.scanCooldownUntil && field.draft.equipment === 'standard' && p.energy >= 8) {
      p.energy -= 8; h.scanUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.scanTicks;
      h.scanCooldownUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.scanCooldownTicks;
      field.lastEvent = 'Balayage du secteur. Les traces récentes révèlent une direction, sans déplacer les proies.';
    }
    const transitioning = h.transition && field.tick - h.transition.tick < RESERVE_HYBRID_PHYSICS_V2.transitionTicks;
    if (!transitioning) {
      const rescueIntent = reserveHuntRescueIntentV1(field, input);
      const priorityCapture = !rescueIntent && !!input.capture && field.prey.some(prey => reserveHuntCanCaptureV2(field, prey.id));
      const priorityReturn = !rescueIntent && !!input.extract && h.sceneId === world.extraction.sceneId && distance(p, world.extraction) <= world.extraction.radius && state.grounded && state.z < 1;
      const canopyMotion = updateReserveHuntCanopyPlayerV1(field, input, { stun: (prey, amount) => stun(field, prey, amount), damage: (prey, amount) => damageActor(field, prey, amount) });
      const habitatMotion = canopyMotion || updateReserveHuntHabitatPlayerV1(field, input, !priorityCapture && !priorityReturn && !rescueIntent);
      if (!habitatMotion) {
        const sx = input.move ?? 0, sy = scene.mode === 'side' ? 0 : input.moveY ?? 0;
        let dx: number = sx, dy: number = sy;
        if (scene.mode === 'isometric') { dx = (sx + sy) / Math.SQRT2; dy = (sy - sx) / Math.SQRT2; }
        const length = Math.hypot(dx, dy);
        if (length > 0) { dx /= length; dy /= length; state.aimX = dx; state.aimY = dy; }
        if (input.dodge && !state.previousDodge && state.grounded && !p.mounted && field.tick >= h.dodgeCooldownUntil && p.energy >= 12) {
          p.energy -= 12; p.cloak = false; h.dodgeUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.dodgeTicks;
          h.dodgeCooldownUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.dodgeCooldownTicks;
        }
        if (state.grounded) state.coyoteUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.coyoteTicks;
        if (input.jump && !state.previousJump && !p.mounted) state.jumpBufferUntil = field.tick + RESERVE_HYBRID_PHYSICS_V2.jumpBufferTicks;
        if (state.jumpBufferUntil >= field.tick && (state.grounded || state.coyoteUntil >= field.tick) && !p.mounted && h.dodgeUntil <= field.tick) {
          state.vz = RESERVE_HYBRID_PHYSICS_V2.jumpVelocity; state.grounded = false;
          state.jumpBufferUntil = 0; state.coyoteUntil = 0;
      }
      const dodging = h.dodgeUntil > field.tick;
      if (dodging) { dx = state.aimX; dy = scene.mode === 'side' ? 0 : state.aimY; }
      // Essential traversal keeps its authored reach: mount, dodge, jumps and
      // canopy moves are unaffected. Apply the bounded recovery factor once to walking.
      const recoverySpeed = p.mounted || dodging || !state.grounded ? 1 : field.recoveryV1?.moveSpeedMultiplier ?? 1;
      const speed = (p.mounted ? RESERVE_HYBRID_PHYSICS_V2.mountedSpeed : RESERVE_HYBRID_PHYSICS_V2.walkSpeed)
        * recoverySpeed * terrainSpeed(scene, p) * (dodging ? 2.25 : 1) * (h.tactics && h.tactics.snaredUntil > field.tick ? .45 : 1);
      moveGround(p, state, scene, dx * speed / HZ, dy * speed / HZ, p.mounted ? 34 : 18);
      if (physics(p, state, scene)) { h.hitFlashUntil = field.tick + 12; field.lastEvent = 'Chute dans le passage. Tu reprends appui au dernier sol stable.'; }
      applyHazard(field, p, state, true);
      }
      if (canopyMotion) applyHazard(field, p, state, true);
      const dodging = h.dodgeUntil > field.tick, traversing = !!h.habitat?.actors.player.traversal || reserveHuntCanopyBusyV1(field);
      const captureIntent = !rescueIntent && !traversing && !!input.capture && field.prey.some(prey => reserveHuntCanCaptureV2(field, prey.id));
      const returnIntent = !rescueIntent && !traversing && !!input.extract && h.sceneId === world.extraction.sceneId && distance(p, world.extraction) <= world.extraction.radius && state.grounded && (!h.habitat || state.z < 1);
      if (!rescueIntent && !habitatMotion && !captureIntent && !returnIntent && input.interact && !state.previousInteract && state.grounded && state.z < 1 && field.tick - state.lastPortalTick >= 24) {
        const portal = [...scene.portals].sort((a, b) => distance(a, p) - distance(b, p))[0];
        if (portal && distance(portal, p) <= portal.radius) {
          if (p.mounted && portal.clearance === 'footOnly') field.lastEvent = 'Passage étroit. Descends de la monture : elle prendra le circuit large pour te rejoindre.';
          else if (travelPortal(field, p, state, portal, true) && p.mounted && mount) {
            // Rider and ridden mount are one physical body while traversing a broad portal.
            Object.assign(mount, { x: p.x, y: p.y });
            Object.assign(h.actors[mount.id], motion(h.sceneId, p)); h.actors[mount.id].lastPortalTick = field.tick;
          }
        }
      }
      const currentScene = reserveHuntSceneV2(field.worldId, h.sceneId)!;
      if (input.attack && !input.dive && p.cooldown === 0 && !dodging && !traversing) {
        const ranges = attackRanges(field), range = input.attack === 'stun' ? ranges.stun : ranges.lethal;
        if (range > 0) {
          const aim = currentScene.mode === 'isometric' ? { x: state.aimX, y: state.aimY } : { x: p.facing, y: 0 };
          const tacticalReadout = h.tactics ? reserveHuntAttackReadoutV2(field, input.attack) : null;
          const target = tacticalReadout ? tacticalReadout.canHit ? field.prey.find(prey => prey.id === tacticalReadout.targetId) : undefined
            : field.prey.filter(prey => (prey.status === 'active' || prey.status === 'stunned')
              && h.actors[prey.id].sceneId === h.sceneId
              && reserveHybridCanHitV2(currentScene, p, state.z, prey, h.actors[prey.id].z, range, aim))
              .sort((a, b) => distance(a, p) - distance(b, p))[0];
          p.cooldown = ranges.cooldown; p.cloak = false;
          h.lastAttack = { tick: field.tick, kind: input.attack, targetId: target?.id ?? null };
          if (target) {
            const melee = range <= 120;
            h.combo = melee ? h.combo % 3 + 1 : 0; h.comboUntil = field.tick + 42;
            const multiplier = melee ? 1 + .12 * (h.combo - 1) : 1;
            if (input.attack === 'lethal') {
              if (field.draft.doctrine === 'clan' && (target.status === 'stunned' || field.draft.preyArmament === 'disarmed' && !reservePreyNaturalWeaponsV2(target.definitionId))) field.honorIncidents += 1;
              damageActor(field, target, ranges.lethalDamage * multiplier);
              if (target.status === 'dead') field.lastEvent = `${reservePreyLabelV1(target.definitionId, target.id)} a été abattu. Cet individu ne reviendra pas en stase.`;
            } else stun(field, target, ranges.stunDamage * multiplier);
            if (melee && h.combo === 3 && target.status === 'active') {
              const at = h.actors[target.id], vx = target.x - p.x, vy = currentScene.mode === 'side' ? 0 : target.y - p.y;
              const separation = Math.hypot(vx, vy) || 1;
              // Ground knockback cannot invent a new support beyond an authored
              // branch edge. A perched rival takes the same stagger in place.
              const support = h.habitat?.actors[target.id];
              if (!support?.perchId && !support?.traversal) for (let n = 0; n < 6; n += 1) moveGround(target, at, currentScene, vx / separation * 6, vy / separation * 6, 18);
              target.cooldown = Math.max(target.cooldown, 20);
            }
          } else h.combo = 0;
        }
      }
      for (const prey of field.prey) {
        if (!rescueIntent && !traversing && input.capture && reserveHuntCanCaptureV2(field, prey.id)) {
          prey.captureTicks += 1;
          if (prey.captureTicks >= 45) { prey.status = 'captured'; field.lastEvent = `${reservePreyLabelV1(prey.definitionId, prey.id)} sécurisé ${reservePreyContainmentV2(prey.definitionId)}. Le caisson sera transféré après ton retour.`; }
        } else if (prey.status !== 'captured') prey.captureTicks = 0;
      }
      if (!captureIntent && returnIntent) {
        field.extractionTicks += 1;
        if (field.extractionTicks >= 45) {
          field.phase = 'extraction'; field.extractionTicks = 0; p.cloak = false; p.mounted = false;
          field.lastEvent = 'Rappel du groupe. Les alliés reprennent leurs passages jusqu’à la navette.';
        }
      } else field.extractionTicks = 0;
    }
    if (p.mounted && mount) {
      Object.assign(mount, { x: p.x, y: p.y, facing: p.facing });
      Object.assign(h.actors[mount.id], { sceneId: h.sceneId, z: 0, vz: 0, grounded: true });
    }
  }
  p.previousMount = !!input.mount; p.previousCloak = !!input.cloak;
  state.previousJump = !!input.jump; state.previousInteract = !!input.interact;
  state.previousDodge = !!input.dodge; state.previousScan = !!input.scan;
  if (h.canopy) h.canopy.previousDive = !!input.dive;
}

function updatePrey(field: ReserveHuntFieldV1): void {
  if (field.hybrid!.tactics) {
    stepReserveHuntTacticsV1(field, { navigate: (actor, state, goal, speed) => navigate(field, actor, state, goal, speed),
      physics: (actor, state, scene) => stepReserveHuntNativeFlightV1(field, actor, state) ? false : physics(actor, state, scene),
      hazard: (actor, state) => applyHazard(field, actor, state), damage: (actor, amount, player) => damageActor(field, actor, amount, player) });
    return;
  }
  const h = field.hybrid!, world = reserveHuntWorldV2(field.worldId)!, p = field.player;
  for (const [index, prey] of field.prey.entries()) {
    const state = h.actors[prey.id], def = reservePreyV1(prey.definitionId)!;
    if (prey.cooldown > 0) prey.cooldown -= 1;
    if (prey.status === 'descending') {
      const deployment = reserveHuntDeploymentActorV1(field, prey.id);
      state.z = deployment ? reserveHuntDeploymentHeightV1(deployment, field.tick) : 380 * (1 - clamp(field.tick / prey.landTick, 0, 1));
      if (field.tick >= prey.landTick) { prey.status = 'active'; state.z = 0; state.grounded = true; }
    }
    if (prey.status === 'stunned' && field.tick >= prey.stunnedUntil) {
      prey.status = 'active'; prey.stun = 40; prey.captureTicks = 0;
    }
    if (prey.status === 'stunned' || prey.status === 'dead') {
      physics(prey, state, reserveHuntSceneV2(field.worldId, state.sceneId)!);
      if (!prey.hp) prey.status = 'dead';
      continue;
    }
    if (prey.status !== 'active') continue;
    const scene = reserveHuntSceneV2(field.worldId, state.sceneId)!;
    const natural = def.species === 'alien' || def.species === 'flora', armed = def.damage > 0 && (natural || field.draft.preyArmament === 'original');
    const perceived: { actor: ReserveFieldSupportV1 | ReserveHuntFieldV1['player']; state: ReserveHybridMotionV2; player: boolean }[] = field.supports.filter(actor => actor.status === 'active' && h.actors[actor.id].sceneId === state.sceneId
      && distance(actor, prey) <= 480 && lineClear(scene, prey, actor, 4))
      .map(actor => ({ actor, state: h.actors[actor.id], player: false }));
    if (field.phase !== 'insertion' && !p.cloak && h.sceneId === state.sceneId && distance(p, prey) <= 560 && lineClear(scene, prey, p, 4)) {
      perceived.push({ actor: p, state: h.player, player: true });
    }
    perceived.sort((a, b) => distance(a.actor, prey) - distance(b.actor, prey));
    const threat = perceived[0];
    if (threat && armed && reserveHybridCanHitV2(scene, prey, state.z, threat.actor, threat.state.z, def.range)) {
      prey.facing = threat.actor.x >= prey.x ? 1 : -1;
      if (prey.cooldown === 0) {
        prey.cooldown = natural ? 40 : 65;
        const damage = Math.max(2, def.damage - (threat.player && field.draft.equipment === 'standard' ? 2 : 0));
        damageActor(field, threat.actor, damage, threat.player);
      }
    } else if (threat && armed && (natural || scene.mode === 'belt' && Math.abs(threat.actor.y - prey.y) > 46)) {
      navigate(field, prey, state, { sceneId: state.sceneId, x: threat.actor.x, y: threat.actor.y }, def.speed);
    } else {
      // A brief guarded pause in combat clearings makes pursuit develop through
      // the route. It never creates another opponent or locks an exit behind a wave.
      const guarded = scene.mode === 'belt' && field.tick - Math.max(state.lastPortalTick, prey.landTick) < 360 + index * 30;
      if (!guarded || threat) navigate(field, prey, state, world.escape, def.speed * (natural ? .9 : 1));
      if (state.sceneId === world.escape.sceneId && distance(prey, world.escape) <= world.escape.radius && field.tick >= h.preyEscapeTick) {
        prey.status = 'escaped'; field.lastEvent = `${reservePreyLabelV1(prey.definitionId, prey.id)} a franchi la voie d’évasion.`;
      }
    }
    physics(prey, state, reserveHuntSceneV2(field.worldId, state.sceneId)!);
    if (prey.status === 'active') applyHazard(field, prey, state);
    if (!prey.hp) prey.status = 'dead';
  }
}
function updateSupports(field: ReserveHuntFieldV1): void {
  const h = field.hybrid!, world = reserveHuntWorldV2(field.worldId)!, p = field.player;
  for (const [index, actor] of field.supports.entries()) {
    const state = h.actors[actor.id];
    if (actor.cooldown > 0) actor.cooldown -= 1;
    if (actor.status === 'descending') {
      const deployment = reserveHuntDeploymentActorV1(field, actor.id);
      state.z = deployment ? reserveHuntDeploymentHeightV1(deployment, field.tick) : 420 * (1 - clamp((field.tick - actor.landTick + 75) / 75, 0, 1));
      if (field.tick >= actor.landTick) { actor.status = 'active'; state.z = 0; state.grounded = true; }
    }
    if (actor.status === 'down') { physics(actor, state, reserveHuntSceneV2(field.worldId, state.sceneId)!); continue; }
    if (actor.status !== 'active' || p.mounted && actor.kind === 'mount') continue;
    if (reserveHuntDeploymentActiveV1(field)) continue;
    const scene = reserveHuntSceneV2(field.worldId, state.sceneId)!;
    const evacuating = reserveHuntSupportEvacuatingV1(field, actor.id);
    const retreat = field.phase === 'extraction' || evacuating;
    const threats = field.prey.filter(prey => prey.status === 'active' && h.actors[prey.id].sceneId === state.sceneId && distance(prey, actor) <= (h.order === 'track' ? 700 : 250)
      && lineClear(scene, actor, prey, 4) && (actor.kind === 'hound' && distance(prey, actor) <= 190 || reserveHuntHabitatCanSeeV1(field, actor, state.z, prey.id))).sort((a, b) => distance(a, actor) - distance(b, actor));
    const threat = threats[0];
    let goal: ReservePointV2 & { sceneId: string };
    if (retreat) goal = world.extraction;
    else if (h.order === 'hold') {
      const holdingScene = reserveHuntSceneV2(field.worldId, h.holdPosition.sceneId)!;
      const offset = (index - (field.supports.length - 1) / 2) * 70;
      goal = { sceneId: holdingScene.id, ...freeNear(holdingScene, { x: h.holdPosition.x + offset, y: h.holdPosition.y }, 0, actor.kind === 'mount' ? 34 : 18) };
    }
    else if (threat && actor.kind !== 'mount') goal = { sceneId: state.sceneId, x: threat.x, y: threat.y };
    else {
      const trail = h.order === 'track' && actor.kind !== 'mount' ? h.tactics ? reserveHuntKnownTrailV1(field) : [...h.tracks].reverse().find(track => {
        const prey = field.prey.find(candidate => candidate.id === track.actorId);
        return prey && livingPrey(prey);
      }) : undefined;
      goal = trail ?? { sceneId: h.sceneId, x: p.x - h.player.aimX * (60 + index * 25), y: p.y - h.player.aimY * (60 + index * 25) };
    }
    if (actor.kind === 'mount') goal = mountedGoal(field, goal);
    if (goal.sceneId !== state.sceneId || distance(actor, goal) > (retreat ? 22 : 42)) {
      const speed = (actor.kind === 'hound' ? 235 : actor.kind === 'mount' ? 260 : 205) * (evacuating ? RESERVE_SUPPORT_RESCUE_RULES_V1.retreatSpeed : 1);
      navigate(field, actor, state, goal, speed, actor.kind === 'mount');
    }
    const currentScene = reserveHuntSceneV2(field.worldId, state.sceneId)!;
    physics(actor, state, currentScene); applyHazard(field, actor, state);
    if (!actor.hp) { actor.status = 'down'; continue; }
    if (retreat && state.sceneId === world.extraction.sceneId && distance(actor, world.extraction) <= world.extraction.radius && state.grounded) {
      actor.status = 'extracted'; state.z = 0;
      if (evacuating) field.lastEvent = `${actor.name} a rejoint la navette. Les soins complets attendent le retour.`;
      continue;
    }
    if (!retreat && threat && actor.kind !== 'mount' && h.actors[threat.id].sceneId === state.sceneId && actor.cooldown === 0
      && reserveHybridCanHitV2(currentScene, actor, state.z, threat, h.actors[threat.id].z, actor.kind === 'hound' ? 65 : 85)) {
      actor.cooldown = actor.kind === 'hound' ? 30 : 38; stun(field, threat, actor.kind === 'hound' ? 12 : 18);
    }
  }
}

/** Fixed, immutable 30 Hz simulation across the entire authored reserve. The
 * rendered camera changes, while identities, statuses, physics and mission time
 * remain in the same authoritative field advanced by the existing transaction. */
export function stepReserveHuntFieldV2(previous: ReserveHuntFieldV1, input: ReserveHuntInputV1 = {}): ReserveHuntFieldV1 {
  if (!reserveHuntInputValidV1(input)) throw new TypeError('Commandes de terrain invalides.');
  if (input.dive !== undefined && !previous.hybrid?.canopy) throw new TypeError('Cette sortie ne possède pas les règles d’embuscade.');
  if (input.rescue !== undefined && !previous.hybrid?.rescue) throw new TypeError('Cette sortie ne possède pas les règles de secours du groupe.');
  if (!previous.hybrid) throw new TypeError('Terrain hybride absent.');
  if (previous.phase === 'returned' || previous.phase === 'incapacitated') return previous;
  const field = structuredClone(previous);
  field.tick += 1;
  if (field.hybrid!.canopy?.feedback && field.tick - field.hybrid!.canopy.feedback.tick > 60) field.hybrid!.canopy.feedback = null;
  // A held attack or movement from the descent cannot fire on the handoff tick.
  const effectiveInput = reserveHuntDeploymentActiveV1(previous) ? {} : input;
  updatePlayer(field, effectiveInput);
  if (field.hybrid!.habitat) recordReserveHuntHabitatMotionV1(field, previous);
  updatePrey(field);
  updateSupports(field);
  updateReserveHuntRescueV1(field, previous, effectiveInput);
  if (field.hybrid!.habitat) recordReserveHuntHabitatMotionV1(field, previous);
  addTracks(field);
  if (field.hybrid!.tactics) { recordReserveHuntTacticalStimuliV1(field, previous); observeReserveHuntTacticsV1(field); }
  if (!field.player.hp) {
    field.phase = 'incapacitated'; field.player.mounted = false;
    field.lastEvent = 'Chasseur hors combat. Le secours te récupère ; le bilan conserve les pertes et les alliés restés sur place.';
  } else if (field.phase === 'extraction') {
    field.extractionTicks += 1;
    if (field.supports.every(actor => actor.status === 'extracted' || actor.status === 'down') || field.extractionTicks >= 3600) {
      field.phase = 'returned'; field.lastEvent = 'Retour confirmé. Identités, caissons et état du groupe ont été rapprochés.';
    }
  }
  return field;
}

/** Passing the presentation still simulates every empty input. The canonical
 * writer replays this command, so the head start and all prey movement remain. */
export function skipReserveHuntDeploymentV1(previous: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!previous.deploymentV1 || previous.phase !== 'insertion' || !reserveHuntDeploymentActiveV1(previous))
    throw new TypeError('Aucun déploiement à poursuivre.');
  let next = previous;
  const readyTick = previous.deploymentV1.readyTick;
  if (readyTick - previous.tick > 2400) throw new TypeError('Durée de déploiement incompatible.');
  while (next.tick < readyTick) next = stepReserveHuntFieldV2(next, {});
  return next;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const number = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
const motionKeys = ['sceneId', 'z', 'vz', 'grounded', 'lastPortalTick', 'lastSafeX', 'lastSafeY', 'route', 'routeGoal', 'routeTick'];
const playerKeys = [...motionKeys, 'previousJump', 'previousInteract', 'previousDodge', 'previousScan', 'aimX', 'aimY', 'jumpBufferUntil', 'coyoteUntil'];
function pointValid(point: unknown, scene: ReserveHuntSceneV2, min = 0): point is ReservePointV2 {
  return record(point) && exact(point, ['x', 'y']) && number(point.x, min, scene.width - min) && number(point.y, min, scene.height - min);
}
function motionValid(value: unknown, field: ReserveHuntFieldV1, player = false): value is ReserveHybridMotionV2 {
  if (!record(value) || !exact(value, player ? playerKeys : motionKeys)) return false;
  const scene = reserveHuntSceneV2(field.worldId, value.sceneId);
  if (!scene || !number(value.z, -130, 500) || !number(value.vz, -1400, 420) || typeof value.grounded !== 'boolean'
    || value.grounded && (value.vz !== 0 || value.z < 0)
    || !integer(value.lastPortalTick, 0, field.tick) || !integer(value.routeTick, 0, field.tick)
    || !number(value.lastSafeX, 18, scene.width - 18) || !number(value.lastSafeY, 18, scene.height - 18)
    || typeof value.routeGoal !== 'string' || value.routeGoal.length > 200
    || !Array.isArray(value.route) || value.route.length > 64 || !value.route.every(point => pointValid(point, scene, 18))) return false;
  return !player || ['previousJump', 'previousInteract', 'previousDodge', 'previousScan'].every(key => typeof value[key] === 'boolean')
    && integer(value.jumpBufferUntil, 0, field.tick + 4) && integer(value.coyoteUntil, 0, field.tick + 3)
    && number(value.aimX, -1, 1) && number(value.aimY, -1, 1) && Math.hypot(value.aimX, value.aimY) >= .99 && Math.hypot(value.aimX, value.aimY) <= 1.01;
}
/** Native jumping still moves against ground footprints. Only a versioned
 * habitat pose may cross above a blocker; the detailed validators below then
 * prove its perch, traversal or dive. Read imported extension shapes defensively
 * because those detailed checks have not run yet. */
function hasElevatedHabitatPose(value: unknown, actorId: string): boolean {
  if (!record(value) || !record(value.habitat) || value.habitat.version !== 3 || !record(value.habitat.actors)) return false;
  const state = value.habitat.actors[actorId];
  return record(state) && (typeof state.perchId === 'string' || record(state.traversal))
    || actorId === 'player' && record(value.canopy) && record(value.canopy.dive);
}
/** Hybrid import validation first checks the real scene coordinates and state,
 * then reuses every existing V1 manifest/status/loadout bound with neutral legacy
 * coordinates. The temporary projection is never written back to the save. */
export function reserveHuntFieldValidV2(value: unknown): value is ReserveHuntFieldV1 {
  if (!record(value) || !record(value.hybrid) || !record(value.player) || !Array.isArray(value.prey) || !Array.isArray(value.supports)) return false;
  const f = value as unknown as ReserveHuntFieldV1, h = value.hybrid;
  const world = reserveHuntWorldV2(f.worldId), scene = reserveHuntSceneV2(f.worldId, h.sceneId);
  if (!world || !scene || !integer(f.tick, 0, 10_000_000) || !exact(h, ['version', 'sceneId', 'player', 'actors', 'visitedSceneIds', 'transition', 'order', 'holdPosition', 'scanUntil', 'scanCooldownUntil',
    'dodgeUntil', 'dodgeCooldownUntil', 'combo', 'comboUntil', 'hitFlashUntil', 'preyEscapeTick', 'lastAttack', 'tracks', ...(Object.hasOwn(h, 'tactics') ? ['tactics'] : []), ...(Object.hasOwn(h, 'habitat') ? ['habitat'] : []), ...(Object.hasOwn(h, 'canopy') ? ['canopy'] : []), ...(Object.hasOwn(h, 'rescue') ? ['rescue'] : []), ...(Object.hasOwn(h, 'nativeMobility') ? ['nativeMobility'] : [])]) || h.version !== 2
    || !motionValid(h.player, f, true) || h.player.sceneId !== h.sceneId || !record(h.actors)
    || !number(f.player.x, 18, scene.width - 18) || !number(f.player.y, 18, scene.height - 18)
    || scene.mode === 'side' && f.player.y !== scene.height / 2
    || (hasElevatedHabitatPose(h, 'player') ? !reserveHuntHabitatBodyClearV2(scene, { ...f.player, z: f.hybrid!.player.z }, f.player.mounted ? 34 : 18)
      : !reserveScenePointClearV2(scene, f.player, f.player.mounted ? 34 : 18))) return false;
  const ids = [...f.prey, ...f.supports].map(actor => record(actor) ? actor.id : null);
  if (ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length
    || Object.keys(h.actors).length !== ids.length || !ids.every(id => typeof id === 'string' && Object.hasOwn(h.actors as object, id))) return false;
  for (const actor of [...f.prey, ...f.supports]) {
    const state = h.actors[actor.id];
    if (!motionValid(state, f)) return false;
    const actorScene = reserveHuntSceneV2(f.worldId, state.sceneId)!;
    if (!number(actor.x, 18, actorScene.width - 18) || !number(actor.y, 18, actorScene.height - 18)
      || actorScene.mode === 'side' && actor.y !== actorScene.height / 2
      || (hasElevatedHabitatPose(h, actor.id) ? !reserveHuntHabitatBodyClearV2(actorScene, { ...actor, z: state.z }, 'kind' in actor && actor.kind === 'mount' ? 34 : 18)
        : !reserveScenePointClearV2(actorScene, actor, 'kind' in actor && actor.kind === 'mount' ? 34 : 18))) return false;
  }
  if (!Array.isArray(h.visitedSceneIds) || h.visitedSceneIds.length < 1 || h.visitedSceneIds.length > world.scenes.length
    || new Set(h.visitedSceneIds).size !== h.visitedSceneIds.length || !h.visitedSceneIds.includes(h.sceneId) || !h.visitedSceneIds.includes(world.entrySceneId)
    || !h.visitedSceneIds.every(id => !!reserveHuntSceneV2(f.worldId, id)) || !['follow', 'hold', 'track'].includes(h.order as string)
    || !record(h.holdPosition) || !exact(h.holdPosition, ['sceneId', 'x', 'y'])) return false;
  const holdScene = reserveHuntSceneV2(f.worldId, h.holdPosition.sceneId);
  if (!holdScene || !pointValid({ x: h.holdPosition.x, y: h.holdPosition.y }, holdScene, 18)) return false;
  if (h.transition !== null) {
    const transition = h.transition;
    if (!record(h.transition) || !exact(h.transition, ['fromSceneId', 'toSceneId', 'tick'])
      || !integer(h.transition.tick, 1, f.tick) || h.transition.toSceneId !== h.sceneId
      || !reserveHuntSceneV2(f.worldId, h.transition.fromSceneId)?.portals.some(portal => portal.targetSceneId === (transition as Record<string, unknown>).toSceneId)) return false;
  }
  if (!integer(h.scanUntil, 0, f.tick + 180) || !integer(h.scanCooldownUntil, 0, f.tick + 360)
    || !integer(h.dodgeUntil, 0, f.tick + 9) || !integer(h.dodgeCooldownUntil, 0, f.tick + 32)
    || !integer(h.combo, 0, 3) || !integer(h.comboUntil, 0, f.tick + 42) || !integer(h.hitFlashUntil, 0, f.tick + 12)
    || h.preyEscapeTick !== f.player.landTick + RESERVE_HYBRID_PHYSICS_V2.escapeWindowTicks) return false;
  const lastAttack = h.lastAttack;
  if (h.lastAttack !== null && (!record(h.lastAttack) || !exact(h.lastAttack, ['tick', 'kind', 'targetId'])
    || !integer(h.lastAttack.tick, 1, f.tick) || !['stun', 'lethal'].includes(h.lastAttack.kind as string)
    || h.lastAttack.targetId !== null && !f.prey.some(prey => prey.id === (lastAttack as Record<string, unknown>).targetId))) return false;
  if (!Array.isArray(h.tracks) || h.tracks.length > 48 || !h.tracks.every(track => {
    if (!record(track) || !exact(track, ['actorId', 'sceneId', 'x', 'y', 'tick', 'facing']) || !f.prey.some(prey => prey.id === track.actorId)
      || !integer(track.tick, 0, f.tick) || ![-1, 1].includes(track.facing as number)) return false;
    const trackScene = reserveHuntSceneV2(f.worldId, track.sceneId);
    return !!trackScene && pointValid({ x: track.x, y: track.y }, trackScene, 18);
  })) return false;
  if (Object.hasOwn(h, 'tactics') && !reserveHuntTacticsValidV1(f, h.tactics)) return false;
  if (Object.hasOwn(h, 'habitat') && !reserveHuntHabitatValidV1(f, h.habitat)) return false;
  if (Object.hasOwn(h, 'canopy') && !reserveHuntCanopyValidV1(f, h.canopy)) return false;
  if (Object.hasOwn(h, 'rescue') && !reserveHuntRescueValidV1(f, h.rescue)) return false;
  if (Object.hasOwn(h, 'nativeMobility') && !reserveHuntNativeMobilityValidV1(f, h.nativeMobility)) return false;
  const legacy: ReserveHuntFieldV1 = { ...f, player: { ...f.player, x: 120, y: 438 },
    prey: f.prey.map(prey => ({ ...prey, x: 120, y: 438 })), supports: f.supports.map(actor => ({ ...actor, x: 120, y: 438 })) };
  delete legacy.hybrid;
  if (f.deploymentV1 !== undefined) {
    // Reuse the old manifest/status checks with their original landing bounds;
    // the new clock and canonical anchors are checked separately below.
    legacy.player.landTick = 120 + f.draft.headStartSeconds * 30;
    legacy.prey.forEach((prey, index) => { prey.landTick = prey.source === 'wild' ? 0 :
      (prey.transport === 'heavy' ? 100 : prey.transport === 'pod' ? 75 : 60) + index * 12; });
    legacy.supports.forEach((actor, index) => { actor.landTick = legacy.player.landTick + (actor.kind === 'mount' ? 60 : 15 + index * 12); });
    delete legacy.deploymentV1;
  }
  return reserveHuntFieldValidV1(legacy) && (f.deploymentV1 === undefined || reserveHuntDeploymentValidV1(f, f.deploymentV1));
}
