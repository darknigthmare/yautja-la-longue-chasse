/** Opt-in authored canopy movement and optical shelter. These game rules are
 * original adaptations; historic sorties keep their recorded terrain rules. */
import type { ReserveHuntFieldV1, ReserveHuntInputV1, ReserveFieldPreyV1 } from './reserveHuntSimulationV1';
import type { ReserveHybridMotionV2 } from './reserveHuntSimulationV2';
import { reservePreyV1 } from './reserveHuntCatalogueV1';
import { reserveHuntSceneV2, reserveScenePointClearV2, reserveSceneProjectV2, type ReservePointV2, type ReserveHuntSceneV2 } from './reserveHuntWorldsV2';
import type { ReserveHabitatCoverV1, ReserveHabitatTreeV1 } from './reserveHuntHabitatWorldsV1';
import { reserveHuntHabitatSceneForRulesV1 } from './reserveHuntHabitatWorldsV2';
import { reserveHuntHabitatArcClearV2, reserveHuntHabitatBodyClearV2, reserveHuntHabitatInputVectorV2,
  reserveHuntHabitatLandingPointV2, reserveHuntHabitatPerchContainsV2, reserveHuntHabitatPerchOffsetV2,
  reserveHuntHabitatPerchPointV2, reserveHuntHabitatSupportedV2, type ReserveHabitatPerchV2 } from './reserveHuntHabitatGeometryV2';

export type ReserveHabitatModeV1 = 'ground' | 'climb' | 'perch' | 'leap' | 'descend';
interface HabitatPoint extends ReservePointV2 { z: number }
export interface ReserveHabitatTraversalV1 {
  kind: 'climb' | 'leap' | 'descend'; sceneId: string; treeId: string;
  fromPerchId: string | null; toPerchId: string | null;
  startedTick: number; finishTick: number; from: HabitatPoint; to: HabitatPoint;
}
export interface ReserveHabitatActorV1 {
  perchId: string | null; traversal: ReserveHabitatTraversalV1 | null;
  exposedUntil: number; movingUntil: number; canopyUntil: number;
  shelter: { sceneId: string; coverId: string; until: number } | null;
}
export interface ReserveHuntHabitatStateV1 { version: 1 | 2 | 3; actors: Record<string, ReserveHabitatActorV1> }
export interface ReserveHuntCoverReadoutV1 {
  id: string; label: string; kind: ReserveHabitatCoverV1['kind']; concealed: boolean;
  reason: 'hidden' | 'moving' | 'exposed' | 'too-high' | 'none'; revealTicks: number;
}
export interface ReserveHuntHabitatReadoutV1 {
  enabled: boolean; mode: ReserveHabitatModeV1; treeId: string | null; perchId: string | null;
  z: number; prompt: string | null; canInteract: boolean;
  leapTargets: Array<{ perchId: string; label: string; direction: -1 | 1; depth: 'back' | 'same' | 'front' }>;
  cover: ReserveHuntCoverReadoutV1 | null;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const actorState = (): ReserveHabitatActorV1 => ({ perchId: null, traversal: null, exposedUntil: 0, movingUntil: 0, canopyUntil: 0, shelter: null });
const actors = (field: ReserveHuntFieldV1) => [{ id: 'player', actor: field.player, motion: field.hybrid!.player },
  ...[...field.prey, ...field.supports].map(actor => ({ id: actor.id, actor, motion: field.hybrid!.actors[actor.id] }))];
const actorById = (field: ReserveHuntFieldV1, id: string) => actors(field).find(entry => entry.id === id);
const habitatOf = (field: ReserveHuntFieldV1, sceneId: string) => reserveHuntHabitatSceneForRulesV1(sceneId, field.hybrid?.habitat?.version);
const treeOf = (field: ReserveHuntFieldV1, sceneId: string, id: string) => habitatOf(field, sceneId)?.trees.find(tree => tree.id === id);
const perchOf = (field: ReserveHuntFieldV1, sceneId: string, id: string | null) => habitatOf(field, sceneId)?.perches.find(perch => perch.id === id);
const inCover = (point: ReservePointV2, z: number, cover: ReserveHabitatCoverV1) => point.x >= cover.x + 10 && point.x <= cover.x + cover.width - 10
  && point.y >= cover.y + 10 && point.y <= cover.y + cover.height - 10 && z >= cover.minZ && z <= cover.maxZ;

export function enableReserveHuntHabitatV1(field: ReserveHuntFieldV1, version: 1 | 2 | 3 = 1): ReserveHuntFieldV1 {
  if (version !== 1 && version !== 2 && version !== 3) throw new TypeError('Version de végétation inconnue.');
  if (!field.hybrid?.tactics || field.tick !== 0 || field.phase !== 'insertion') throw new TypeError('Les règles de végétation se choisissent au lancement tactique.');
  if (field.hybrid.habitat) return structuredClone(field);
  const next = structuredClone(field);
  next.hybrid!.habitat = { version, actors: Object.fromEntries(actors(next).map(entry => [entry.id, actorState()])) };
  return next;
}
export function reserveHuntActorCoverV1(field: ReserveHuntFieldV1, actorId: string): ReserveHuntCoverReadoutV1 | null {
  const habitat = field.hybrid?.habitat, entry = habitat && actorById(field, actorId);
  if (!habitat || !entry) return null;
  const cover = habitatOf(field, entry.motion.sceneId)?.covers.filter(cover => inCover(entry.actor, entry.motion.z, cover))
    .sort((a, b) => b.density - a.density || a.id.localeCompare(b.id))[0];
  if (!cover) return null;
  const state = habitat.actors[actorId], exposed = state.exposedUntil > field.tick, moving = state.movingUntil > field.tick;
  const reason = exposed || !!state.traversal ? 'exposed' : moving ? 'moving' : 'hidden';
  return { id: cover.id, label: cover.label, kind: cover.kind, concealed: reason === 'hidden', reason,
    revealTicks: Math.max(0, Math.max(state.exposedUntil, state.movingUntil) - field.tick) };
}
/** Cover never removes sound, scent, tracks or projectiles. Close contact and
 * an elevated viewpoint retain useful counterplay against a concealed body. */
export function reserveHuntHabitatCanSeeV1(field: ReserveHuntFieldV1, observer: ReservePointV2, observerZ: number, targetId: string): boolean {
  if (!field.hybrid?.habitat) return true;
  const target = actorById(field, targetId), readout = reserveHuntActorCoverV1(field, targetId);
  if (!target || !readout || readout.reason === 'exposed') return true;
  const cover = habitatOf(field, target.motion.sceneId)!.covers.find(cover => cover.id === readout.id)!;
  const range = distance(observer, target.actor), sameCover = inCover(observer, observerZ, cover);
  const above = observerZ - target.motion.z >= 95 && !['canopy', 'wreckage', 'rocks'].includes(cover.kind);
  const stillRange = above ? 270 : 52 + (1 - cover.density) * 90;
  const revealRange = readout.reason === 'moving'
    ? field.hybrid.habitat.version >= 2 ? Math.max(170, stillRange) : 170
    : stillRange;
  return range <= revealRange || sameCover && range <= 100;
}
/** Interpolated projectile/sight height over the existing physical footprints.
 * Optical foliage is deliberately not included in this solid-cover test. */
export function reserveHabitatSightLineV1(scene: ReserveHuntSceneV2, a: ReservePointV2, az: number, b: ReservePointV2, bz: number, radius = 4): boolean {
  const heights = { root: 150, rock: 110, cargo: 120, ice: 160, ruin: 100 };
  return !scene.obstacles.some(rect => {
    let low = 0, high = 1;
    for (const [start, delta, min, max] of [[a.x, b.x - a.x, rect.x - radius, rect.x + rect.width + radius],
      [a.y, b.y - a.y, rect.y - radius, rect.y + rect.height + radius]]) {
      if (Math.abs(delta) < .000001) { if (start <= min || start >= max) return false; continue; }
      const first = (min - start) / delta, last = (max - start) / delta;
      low = Math.max(low, Math.min(first, last)); high = Math.min(high, Math.max(first, last));
      if (low >= high) return false;
    }
    return high > 0 && low < 1 && Math.min(az + (bz - az) * low, az + (bz - az) * high) + 52 < heights[rect.kind];
  });
}
function segmentClear(scene: ReserveHuntSceneV2, a: ReservePointV2, b: ReservePointV2): boolean {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 8));
  for (let i = 0; i <= steps; i += 1) if (!reserveScenePointClearV2(scene, { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }, 18)) return false;
  return true;
}
function nearestTree(field: ReserveHuntFieldV1, id: string): ReserveHabitatTreeV1 | undefined {
  const entry = actorById(field, id);
  const modern = field.hybrid?.habitat?.version === 3;
  if (!entry || !entry.motion.grounded || !modern && Math.abs(entry.motion.z) > .1) return;
  const scene = reserveHuntSceneV2(field.worldId, entry.motion.sceneId)!;
  // A usable portal is already the ground interaction here. Its approach may
  // overlap a trunk (notably Avar's root ramp); do not trap travel in a repeated
  // climb/descend cycle. Perched actors and historical sorties keep their rules.
  if (modern && id === 'player' && entry.motion.z < 1 && field.tick - entry.motion.lastPortalTick >= 24
    && scene.portals.some(portal => distance(entry.actor, portal) <= portal.radius && (!field.player.mounted || portal.clearance === 'wide'))) return;
  return habitatOf(field, entry.motion.sceneId)?.trees.filter(tree => {
    if (distance(tree, entry.actor) > 64) return false;
    if (!modern) return segmentClear(scene, entry.actor, tree);
    const target = perchOf(field, scene.id, tree.entryPerchId), from = { ...entry.actor, z: entry.motion.z };
    return !!target && target.z > from.z + .1 && reserveHuntHabitatSupportedV2(scene, from, 0)
      && reserveHuntHabitatArcClearV2(scene, from, target);
  })
    .sort((a, b) => distance(a, entry.actor) - distance(b, entry.actor) || a.id.localeCompare(b.id))[0];
}
function linkedPerches(field: ReserveHuntFieldV1, sceneId: string, perchId: string): ReserveHabitatPerchV2[] {
  const habitat = habitatOf(field, sceneId);
  return habitat?.links.filter(link => link.fromPerchId === perchId || link.toPerchId === perchId)
    .map(link => habitat.perches.find(perch => perch.id === (link.fromPerchId === perchId ? link.toPerchId : link.fromPerchId))!).filter(Boolean) ?? [];
}
export function reserveHuntHabitatReadoutV1(field: ReserveHuntFieldV1): ReserveHuntHabitatReadoutV1 {
  const h = field.hybrid, state = h?.habitat?.actors.player;
  const empty: ReserveHuntHabitatReadoutV1 = { enabled: !!state, mode: 'ground', treeId: null, perchId: null, z: h?.player.z ?? 0,
    prompt: null, canInteract: false, leapTargets: [], cover: null };
  if (!h || !state) return empty;
  const perch = perchOf(field, h.sceneId, state.perchId), tree = perch ? treeOf(field, h.sceneId, perch.treeId) : nearestTree(field, 'player');
  const modern = h.habitat?.version === 3, scene = reserveHuntSceneV2(field.worldId, h.sceneId)!;
  const landing = modern && perch && tree ? reserveHuntHabitatLandingPointV2(scene, tree, perch.z) : null;
  const descentClear = !modern || !perch || !!landing && reserveHuntHabitatArcClearV2(scene, { ...field.player, z: h.player.z }, landing);
  const mode = state.traversal?.kind ?? (perch ? 'perch' : 'ground');
  const blocked = field.phase !== 'hunt' || !!h.transition && field.tick - h.transition.tick < 18 || h.dodgeUntil > field.tick;
  return { ...empty, mode, treeId: state.traversal?.treeId ?? tree?.id ?? null, perchId: state.perchId,
    prompt: state.traversal ? mode === 'leap' ? 'Bond vers la branche' : mode === 'climb' ? 'Ascension' : 'Descente'
      : perch ? !descentClear ? 'Rejoins le tronc pour descendre sur un appui libre' : landing && landing.z > 0 ? 'Descendre sur le palier' : 'Descendre au pied de l’arbre'
        : tree ? field.player.mounted ? 'Descendre de la monture pour grimper' : `Grimper · ${tree.label}` : null,
    canInteract: !blocked && !state.traversal && !field.player.mounted && !!tree && descentClear,
    leapTargets: perch ? linkedPerches(field, h.sceneId, perch.id).map(next => ({ perchId: next.id, label: treeOf(field, h.sceneId, next.treeId)?.label ?? 'Branche',
      direction: (modern ? reserveSceneProjectV2(scene, next).x >= reserveSceneProjectV2(scene, field.player).x : next.x >= field.player.x) ? 1 as const : -1 as const,
      depth: Math.abs(next.y - perch.y) < 10 ? 'same' as const : next.y < perch.y ? 'back' as const : 'front' as const })) : [],
    cover: reserveHuntActorCoverV1(field, 'player') };
}
const duration = (kind: ReserveHabitatTraversalV1['kind'], from: HabitatPoint, to: HabitatPoint) => kind === 'climb' ? 42 : kind === 'descend' ? 32 : clamp(Math.ceil(distance(from, to) / 11), 18, 42);
function traversalPoint(traversal: ReserveHabitatTraversalV1, tick: number): HabitatPoint {
  const t = clamp((tick - traversal.startedTick) / (traversal.finishTick - traversal.startedTick), 0, 1);
  return { x: traversal.from.x + (traversal.to.x - traversal.from.x) * t,
    y: traversal.from.y + (traversal.to.y - traversal.from.y) * t,
    z: traversal.from.z + (traversal.to.z - traversal.from.z) * t + (traversal.kind === 'leap' ? Math.sin(Math.PI * t) * 48 : 0) };
}
function beginTraversal(field: ReserveHuntFieldV1, actorId: string, kind: ReserveHabitatTraversalV1['kind'], tree: ReserveHabitatTreeV1, target: ReserveHabitatPerchV2 | null): boolean {
  const h = field.hybrid!, entry = actorById(field, actorId)!, state = h.habitat!.actors[actorId];
  const scene = reserveHuntSceneV2(field.worldId, entry.motion.sceneId)!, modern = h.habitat!.version === 3;
  const from = { x: entry.actor.x, y: entry.actor.y, z: entry.motion.z };
  const to = target ? { x: target.x, y: target.y, z: target.z } : modern ? reserveHuntHabitatLandingPointV2(scene, tree, from.z) : { x: tree.x, y: tree.y, z: 0 };
  if (!to || (modern ? kind === 'climb' && (!entry.motion.grounded || !reserveHuntHabitatSupportedV2(scene, from, 0) || to.z <= from.z + .1)
    || !reserveHuntHabitatArcClearV2(scene, from, to, kind === 'leap' ? 48 : 0) : !segmentClear(scene, from, to))) return false;
  state.traversal = { kind, sceneId: entry.motion.sceneId, treeId: tree.id, fromPerchId: state.perchId,
    toPerchId: target?.id ?? null, startedTick: field.tick, finishTick: field.tick + duration(kind, from, to), from, to };
  state.perchId = null; state.exposedUntil = Math.max(state.exposedUntil, field.tick + 18); state.movingUntil = field.tick + 6;
  entry.motion.grounded = false; entry.motion.vz = 0; entry.motion.route = []; entry.motion.routeGoal = ''; entry.motion.routeTick = field.tick;
  if (actorId === 'player') { h.player.jumpBufferUntil = 0; h.player.coyoteUntil = 0; }
  return true;
}
/** Shared physical primitive. Calling policies remain versioned independently. */
export { beginTraversal as beginReserveHuntHabitatTraversalV1 };
function advanceTraversal(field: ReserveHuntFieldV1, actorId: string): boolean {
  const entry = actorById(field, actorId)!, state = field.hybrid!.habitat!.actors[actorId], traversal = state.traversal;
  if (!traversal) return false;
  const point = traversalPoint(traversal, field.tick);
  entry.actor.x = point.x; entry.actor.y = point.y; entry.motion.z = point.z; entry.motion.vz = 0; entry.motion.grounded = false;
  if (field.tick >= traversal.finishTick) {
    state.perchId = traversal.toPerchId; state.traversal = null; entry.motion.grounded = true;
    entry.motion.z = traversal.to.z; state.exposedUntil = Math.max(state.exposedUntil, field.tick + (traversal.kind === 'leap' ? 24 : 10));
    if (!state.perchId && (field.hybrid!.habitat!.version !== 3 || traversal.to.z === 0)) { entry.motion.lastSafeX = entry.actor.x; entry.motion.lastSafeY = entry.actor.y; }
    if (actorId === 'player') field.lastEvent = state.perchId ? 'Appui assuré. Déplace-toi sur la branche ; saute vers une liaison ou redescends au tronc.'
      : field.hybrid!.habitat!.version === 3 && traversal.to.z > 0 ? 'Appui retrouvé sur le palier. Saute ou reprends la montée depuis le tronc.'
        : 'Retour au sol. La végétation peut de nouveau masquer ta silhouette.';
  }
  return true;
}
/** Canopy physics owns these ticks; perception and aimed attacks continue. */
export function updateReserveHuntHabitatPlayerV1(field: ReserveHuntFieldV1, input: ReserveHuntInputV1, allowInteract = true): boolean {
  const h = field.hybrid!, state = h.habitat?.actors.player;
  if (!state) return false;
  if (advanceTraversal(field, 'player')) return true;
  const perch = perchOf(field, h.sceneId, state.perchId), scene = reserveHuntSceneV2(field.worldId, h.sceneId)!, modern = h.habitat!.version === 3;
  if (perch) {
    const tree = treeOf(field, h.sceneId, perch.treeId)!;
    if (input.interact && !h.player.previousInteract && allowInteract) {
      const begun = beginTraversal(field, 'player', 'descend', tree, null);
      field.lastEvent = modern && !begun ? 'Rejoins le tronc avant de descendre : le trajet traverse un palier.'
        : modern && state.traversal!.to.z > 0 ? 'Descente vers le palier sous la ramure.' : 'Descente vers le pied de l’arbre.'; return true;
    }
    if (input.jump && !h.player.previousJump) {
      const choices = linkedPerches(field, h.sceneId, perch.id), sx = input.move ?? field.player.facing, sy = input.moveY ?? 0;
      const direction = modern ? reserveHuntHabitatInputVectorV2(scene, sy ? input.move ?? 0 : sx, sy) : null;
      const target = choices.map(next => ({ next, dot: (next.x - field.player.x) * (direction ? direction.x : sy ? input.move ?? 0 : sx) + (next.y - field.player.y) * (direction ? direction.y : sy) }))
        .filter(choice => choice.dot > 0).sort((a, b) => b.dot - a.dot || a.next.id.localeCompare(b.next.id))[0]?.next;
      if (target && beginTraversal(field, 'player', 'leap', treeOf(field, h.sceneId, target.treeId)!, target)) {
        field.lastEvent = 'Bond engagé vers la branche reliée.';
      } else field.lastEvent = 'Aucune branche reliée dans cette direction. Reprends appui ou redescends.';
      return true;
    }
    if (modern) {
      const direction = reserveHuntHabitatInputVectorV2(scene, input.move ?? 0, input.moveY ?? 0), axis = perch.axis ?? { x: 1, y: 0 };
      const offset = clamp(reserveHuntHabitatPerchOffsetV2(perch, field.player) + (direction.x * axis.x + direction.y * axis.y) * 4.1, -perch.width / 2 + 18, perch.width / 2 - 18);
      const point = reserveHuntHabitatPerchPointV2(perch, offset);
      if (reserveHuntHabitatArcClearV2(scene, { ...field.player, z: h.player.z }, point)) { field.player.x = point.x; field.player.y = point.y; }
      h.player.z = perch.z; h.player.vz = 0; h.player.grounded = true;
      const length = Math.hypot(direction.x, direction.y);
      if (length) { h.player.aimX = direction.x / length; h.player.aimY = direction.y / length; if (input.move) field.player.facing = input.move; }
      return true;
    }
    const nextX = clamp(field.player.x + (input.move ?? 0) * 4.1, perch.x - perch.width / 2 + 18, perch.x + perch.width / 2 - 18);
    if (segmentClear(scene, field.player, { x: nextX, y: perch.y })) field.player.x = nextX;
    field.player.y = perch.y; h.player.z = perch.z; h.player.vz = 0; h.player.grounded = true;
    if (input.move) { field.player.facing = input.move; h.player.aimX = input.move; h.player.aimY = 0; }
    return true;
  }
  if (input.interact && !h.player.previousInteract && allowInteract && !field.player.mounted && h.dodgeUntil <= field.tick) {
    const tree = nearestTree(field, 'player'), target = tree && perchOf(field, h.sceneId, tree.entryPerchId);
    if (tree && target && beginTraversal(field, 'player', 'climb', tree, target)) {
      field.lastEvent = 'Ascension du tronc. Ta position et les bruits de déplacement restent perceptibles.'; return true;
    }
  }
  return false;
}
export function exposeReserveHuntHabitatActorV1(field: ReserveHuntFieldV1, actorId: string, ticks = 75): void {
  const state = field.hybrid?.habitat?.actors[actorId];
  if (state) state.exposedUntil = Math.max(state.exposedUntil, field.tick + clamp(ticks, 0, 150));
}
export function recordReserveHuntHabitatMotionV1(field: ReserveHuntFieldV1, previous: ReserveHuntFieldV1): void {
  const h = field.hybrid!, habitat = h.habitat;
  if (!habitat || !previous.hybrid?.habitat) return;
  // Version 1 keeps its historical 60-unit/s cutoff. New departures register
  // real walking, including the slow human profiles (48–58 units/s), while
  // ignoring numerical corrections smaller than .01 authored unit.
  const movementEpsilon = habitat.version >= 2 ? .01 : 2;
  for (const entry of actors(field)) {
    const before = actorById(previous, entry.id)!, state = habitat.actors[entry.id];
    if (before.motion.sceneId === entry.motion.sceneId && (distance(entry.actor, before.actor) > movementEpsilon || Math.abs(entry.motion.z - before.motion.z) > movementEpsilon)) state.movingUntil = field.tick + 6;
    if (entry.actor.hp < before.actor.hp) exposeReserveHuntHabitatActorV1(field, entry.id, 90);
    if (!before.motion.grounded && entry.motion.grounded && field.phase === 'hunt') exposeReserveHuntHabitatActorV1(field, entry.id, 24);
    if (state.shelter && (state.shelter.until <= field.tick || state.shelter.sceneId !== entry.motion.sceneId)) state.shelter = null;
  }
  if (h.lastAttack?.tick === field.tick || h.dodgeUntil > field.tick) exposeReserveHuntHabitatActorV1(field, 'player', h.lastAttack?.tick === field.tick ? 90 : 36);
}
/** Cover selection uses a remembered threat, never an unseen live position. */
export function reserveHuntPreyShelterGoalV1(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1,
  memory: (ReservePointV2 & { sceneId: string; tick: number }) | null): (ReservePointV2 & { sceneId: string }) | null {
  const h = field.hybrid!, state = h.habitat?.actors[prey.id], at = h.actors[prey.id];
  if (!state || !memory || memory.sceneId !== at.sceneId || field.tick - memory.tick > 360 || field.tick >= h.preyEscapeTick - 600) {
    if (state) state.shelter = null; return null;
  }
  const habitat = habitatOf(field, at.sceneId), scene = reserveHuntSceneV2(field.worldId, at.sceneId)!;
  if (!habitat) return null;
  if (state.shelter && (state.shelter.sceneId !== at.sceneId || state.shelter.until <= field.tick)) state.shelter = null;
  let cover = state.shelter && habitat.covers.find(cover => cover.id === state.shelter!.coverId);
  if (!cover) {
    if (state.canopyUntil > field.tick) return null;
    cover = habitat.covers.filter(cover => cover.minZ === 0 && cover.maxZ >= 35 && cover.kind !== 'canopy')
      .filter(cover => { const center = { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
        return distance(prey, center) <= 400 && distance(center, memory) > 110 && reserveScenePointClearV2(scene, center, 18); })
      .sort((a, b) => {
        const score = (c: ReserveHabitatCoverV1) => distance(prey, { x: c.x + c.width / 2, y: c.y + c.height / 2 }) - distance(memory, { x: c.x + c.width / 2, y: c.y + c.height / 2 }) * .35;
        return score(a) - score(b) || a.id.localeCompare(b.id);
      })[0];
    if (!cover) return null;
    state.shelter = { sceneId: at.sceneId, coverId: cover.id, until: field.tick + 180 };
    state.canopyUntil = field.tick + 360;
  }
  return { sceneId: at.sceneId, x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 };
}
/** Only hostile Yautja can take a branch after losing contact. */
export function updateReserveHuntHabitatPreyV1(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1,
  memory: (ReservePointV2 & { sceneId: string; tick: number }) | null, sensed: boolean,
  navigate: (actor: ReserveFieldPreyV1, motion: ReserveHybridMotionV2, goal: ReservePointV2 & { sceneId: string }, speed: number) => void): boolean {
  const h = field.hybrid!, state = h.habitat?.actors[prey.id], at = h.actors[prey.id];
  if (!state) return false;
  if (advanceTraversal(field, prey.id)) return true;
  const perch = perchOf(field, at.sceneId, state.perchId);
  if (perch) {
    if (prey.status !== 'active' || field.tick >= state.canopyUntil || sensed && prey.definitionId === 'vek-thaar' && (!h.canopy || h.canopy.rivals[prey.id].leaps >= 2)) {
      beginTraversal(field, prey.id, 'descend', treeOf(field, at.sceneId, perch.treeId)!, null); return true;
    }
    at.z = perch.z; at.grounded = true; at.vz = 0; return false;
  }
  if (prey.status !== 'active' || reservePreyV1(prey.definitionId)?.species !== 'yautja' || sensed || !memory || memory.sceneId !== at.sceneId
    || field.tick - memory.tick < 30 || field.tick - memory.tick > 300 || state.canopyUntil > field.tick || field.tick >= h.preyEscapeTick - 600) return false;
  const tree = habitatOf(field, at.sceneId)?.trees.filter(tree => distance(tree, prey) < 260 && distance(tree, memory) > 110)
    .sort((a, b) => distance(a, prey) - distance(b, prey) || a.id.localeCompare(b.id))[0];
  if (!tree) return false;
  if (distance(prey, tree) > 58) { navigate(prey, at, { sceneId: at.sceneId, x: tree.x, y: tree.y }, reservePreyV1(prey.definitionId)!.speed); return true; }
  const target = perchOf(field, at.sceneId, tree.entryPerchId);
  if (target && beginTraversal(field, prey.id, 'climb', tree, target)) { state.canopyUntil = field.tick + 240; state.shelter = null; return true; }
  return false;
}
export function reserveHuntHabitatActorElevatedV1(field: ReserveHuntFieldV1, actorId: string): boolean {
  const state = field.hybrid?.habitat?.actors[actorId];
  return !!state && (!!state.perchId || !!state.traversal);
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const number = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
function pointValid(point: unknown, scene: ReserveHuntSceneV2, modern = false): point is HabitatPoint {
  return record(point) && exact(point, ['x', 'y', 'z']) && number(point.x, 18, scene.width - 18) && number(point.y, 18, scene.height - 18)
    && number(point.z, 0, 260) && (modern ? reserveHuntHabitatBodyClearV2(scene, point as unknown as HabitatPoint)
      : reserveScenePointClearV2(scene, { x: point.x as number, y: point.y as number }, 18));
}
const near = (a: number, b: number) => Math.abs(a - b) < .00001;
export function reserveHuntHabitatValidV1(field: ReserveHuntFieldV1, value: unknown): value is ReserveHuntHabitatStateV1 {
  if (!field.hybrid?.tactics || !record(value) || !exact(value, ['version', 'actors']) || value.version !== 1 && value.version !== 2 && value.version !== 3 || !record(value.actors)) return false;
  const modern = value.version === 3;
  const entries = actors(field);
  if (Object.keys(value.actors).length !== entries.length || !entries.every(entry => Object.hasOwn(value.actors as object, entry.id))) return false;
  for (const entry of entries) {
    const state = value.actors[entry.id], scene = reserveHuntSceneV2(field.worldId, entry.motion.sceneId)!;
    if (modern && !reserveHuntHabitatSupportedV2(scene, { x: entry.motion.lastSafeX, y: entry.motion.lastSafeY, z: 0 })) return false;
    if (!record(state) || !exact(state, ['perchId', 'traversal', 'exposedUntil', 'movingUntil', 'canopyUntil', 'shelter'])
      || !integer(state.exposedUntil, 0, field.tick + 150) || !integer(state.movingUntil, 0, field.tick + 6) || !integer(state.canopyUntil, 0, field.tick + 360)) return false;
    if (state.shelter !== null) {
      if (!record(state.shelter) || !exact(state.shelter, ['sceneId', 'coverId', 'until']) || state.shelter.sceneId !== entry.motion.sceneId
        || !integer(state.shelter.until, field.tick + 1, field.tick + 180)) return false;
      const coverId = state.shelter.coverId;
      if (!habitatOf(field, entry.motion.sceneId)?.covers.some(cover => cover.id === coverId && cover.minZ === 0 && cover.kind !== 'canopy')) return false;
    }
    if (state.perchId !== null) {
      if (typeof state.perchId !== 'string' || state.traversal !== null) return false;
      const perch = perchOf(field, scene.id, state.perchId);
      if (!perch || !entry.motion.grounded || entry.motion.vz !== 0 || (modern ? !reserveHuntHabitatPerchContainsV2(perch, { ...entry.actor, z: entry.motion.z })
        : !near(entry.motion.z, perch.z) || !near(entry.actor.y, perch.y) || !number(entry.actor.x, perch.x - perch.width / 2 + 18, perch.x + perch.width / 2 - 18))) return false;
    }
    if (state.traversal !== null) {
      const traversal = state.traversal;
      if (!record(traversal) || !exact(traversal, ['kind', 'sceneId', 'treeId', 'fromPerchId', 'toPerchId', 'startedTick', 'finishTick', 'from', 'to'])
        || !['climb', 'leap', 'descend'].includes(traversal.kind as string) || traversal.sceneId !== scene.id || !integer(traversal.startedTick, 1, field.tick)
        || !integer(traversal.finishTick, field.tick + 1, field.tick + 42) || !pointValid(traversal.from, scene, modern) || !pointValid(traversal.to, scene, modern)
        || traversal.finishTick !== traversal.startedTick + duration(traversal.kind as ReserveHabitatTraversalV1['kind'], traversal.from, traversal.to)
        || entry.motion.grounded || entry.motion.vz !== 0 || state.perchId !== null || (modern ? !reserveHuntHabitatArcClearV2(scene, traversal.from, traversal.to, traversal.kind === 'leap' ? 48 : 0) : !segmentClear(scene, traversal.from, traversal.to))) return false;
      const tree = treeOf(field, scene.id, traversal.treeId as string), from = perchOf(field, scene.id, traversal.fromPerchId as string | null), to = perchOf(field, scene.id, traversal.toPerchId as string | null);
      if (!tree || traversal.fromPerchId !== null && !from || traversal.toPerchId !== null && !to) return false;
      if (traversal.kind === 'climb' && (from || !to || to.id !== tree.entryPerchId || (modern ? !reserveHuntHabitatSupportedV2(scene, traversal.from, 0) || traversal.to.z <= traversal.from.z + .1 : traversal.from.z !== 0) || distance(traversal.from, tree) > 64)) return false;
      const landing = modern && from ? reserveHuntHabitatLandingPointV2(scene, tree, from.z) : null;
      if (traversal.kind === 'descend' && (!from || to || from.treeId !== tree.id || (modern ? !landing || !near(traversal.to.z, landing.z) : traversal.to.z !== 0) || !near(traversal.to.x, tree.x) || !near(traversal.to.y, tree.y))) return false;
      if (traversal.kind === 'leap' && (!from || !to || to.treeId !== tree.id || !linkedPerches(field, scene.id, from.id).some(perch => perch.id === to.id))) return false;
      if (from && (modern ? !reserveHuntHabitatPerchContainsV2(from, traversal.from) : !near(traversal.from.z, from.z) || !near(traversal.from.y, from.y) || !number(traversal.from.x, from.x - from.width / 2 + 18, from.x + from.width / 2 - 18))) return false;
      if (to && (!near(traversal.to.x, to.x) || !near(traversal.to.y, to.y) || !near(traversal.to.z, to.z))) return false;
      const expected = traversalPoint(traversal as unknown as ReserveHabitatTraversalV1, field.tick);
      if (!near(entry.actor.x, expected.x) || !near(entry.actor.y, expected.y) || !near(entry.motion.z, expected.z)) return false;
    }
    if (scene.mode === 'belt' && state.perchId === null && state.traversal === null && entry.motion.grounded && !near(entry.motion.z, 0)) return false;
    // Honest native platform-edge frames use their centre for support. The
    // stricter 18-unit margin belongs to authored landings, not saved walking.
    if (modern && state.perchId === null && state.traversal === null && entry.motion.grounded
      && !reserveHuntHabitatSupportedV2(scene, { ...entry.actor, z: entry.motion.z }, 0)) return false;
    if ((state.perchId || state.traversal) && (entry.id === 'player' ? field.player.mounted : !('definitionId' in entry.actor) || reservePreyV1(entry.actor.definitionId)?.species !== 'yautja')) return false;
  }
  return true;
}
