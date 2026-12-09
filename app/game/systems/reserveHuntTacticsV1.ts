/** Original encounter rules for reserve hunts. These profiles are gameplay
 * adaptations of the owned roster, not universal claims about Predator lore.
 * Opt-in at launch: an existing hybrid sortie keeps its original rules. */
import type { ReserveHuntFieldV1, ReserveFieldPreyV1, ReserveFieldSupportV1 } from './reserveHuntSimulationV1';
import type { ReserveHybridMotionV2, ReserveHybridTrackV2 } from './reserveHuntSimulationV2';
import { reservePreyV1 } from './reserveHuntCatalogueV1';
import { reserveHuntDeploymentActorV1, reserveHuntDeploymentHeightV1, reserveHuntDeploymentActiveV1 } from './reserveHuntDeploymentV1';
import { reserveHuntHabitatCanSeeV1, reserveHabitatSightLineV1, exposeReserveHuntHabitatActorV1, reserveHuntPreyShelterGoalV1, updateReserveHuntHabitatPreyV1, reserveHuntHabitatActorElevatedV1 } from './reserveHuntHabitatV1';
import { reserveHuntDiveEvasionGoalV1, tryReserveHuntRivalLeapV1 } from './reserveHuntCanopyV1';
import { reserveHuntWorldV2, reserveHuntSceneV2, reserveScenePointClearV2, type ReservePointV2, type ReserveHuntSceneV2 } from './reserveHuntWorldsV2';

export type ReserveTacticalIntentV1 = 'unaware' | 'alert' | 'investigate' | 'search' | 'engage' | 'retreat' | 'windup' | 'recover';
export type ReserveTacticalAttackKindV1 = 'shot' | 'burst' | 'charge' | 'slam' | 'net' | 'blade';
export interface ReserveTacticalPointV1 extends ReservePointV2 { z: number; sceneId: string }
export interface ReserveTacticalMemoryV1 extends ReserveTacticalPointV1 {
  targetId: string | null; tick: number; source: 'vision' | 'noise' | 'scent' | 'ally';
}
export interface ReserveTacticalAttackV1 {
  kind: ReserveTacticalAttackKindV1; startedTick: number; resolveTick: number; finishTick: number;
  target: ReserveTacticalPointV1; targetId: string;
}
export interface ReserveTacticalPreyV1 {
  intent: ReserveTacticalIntentV1; alert: number; lastKnown: ReserveTacticalMemoryV1 | null;
  attack: ReserveTacticalAttackV1 | null; phaseUntil: number; revealedUntil: number;
  home: ReserveTacticalPointV1; lookX: number; lookY: number; searchStep: number;
}
export interface ReserveTacticalNoiseV1 extends ReserveTacticalPointV1 {
  id: string; actorId: string; tick: number; radius: number; kind: 'step' | 'landing' | 'weapon';
}
export interface ReserveTacticalObservationV1 extends ReserveTacticalPointV1 { tick: number; source: 'vision' | 'scan' | 'hound' }
export interface ReserveTacticalFeedbackV1 {
  id: string; preyId: string; kind: ReserveTacticalAttackKindV1; sceneId: string; tick: number;
  target: ReservePointV2 & { z: number }; hitPlayer: boolean;
}
export interface ReserveHuntTacticsStateV1 {
  version: 1; prey: Record<string, ReserveTacticalPreyV1>;
  noises: ReserveTacticalNoiseV1[];
  observations: Record<string, ReserveTacticalObservationV1 | null>;
  knownTracks: ReserveHybridTrackV2[];
  feedback: ReserveTacticalFeedbackV1[];
  snaredUntil: number; lastPlayerNoiseTick: number;
}
export interface ReserveTacticalContactV1 {
  id: string; visibility: 'visible' | 'outline'; intent: ReserveTacticalIntentV1; alert: number;
  windup: null | Pick<ReserveTacticalAttackV1, 'kind' | 'startedTick' | 'resolveTick' | 'target'>;
  concealed: boolean;
}
export interface ReserveTacticalServicesV1 {
  navigate: (actor: ReserveFieldPreyV1, motion: ReserveHybridMotionV2, goal: ReservePointV2 & { sceneId: string }, speed: number) => void;
  physics: (actor: ReserveFieldPreyV1, motion: ReserveHybridMotionV2, scene: ReserveHuntSceneV2) => boolean;
  hazard: (actor: ReserveFieldPreyV1, motion: ReserveHybridMotionV2) => void;
  damage: (actor: ReserveHuntFieldV1['player'] | ReserveFieldSupportV1, amount: number, player: boolean) => void;
}
interface TacticalProfile {
  role: 'human' | 'sniper' | 'beast' | 'heavy' | 'netmaster' | 'stalker';
  kind: ReserveTacticalAttackKindV1; sight: number; hearing: number; scent: number;
  windup: number; recovery: number; reach: number; retreatAt: number;
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const profile = (prey: ReserveFieldPreyV1): TacticalProfile => {
  const def = reservePreyV1(prey.definitionId)!;
  if (prey.definitionId === 'vek-thaar') return { role: 'stalker', kind: 'blade', sight: 620, hearing: 1.1, scent: 0, windup: 15, recovery: 32, reach: 94, retreatAt: .25 };
  if (prey.definitionId === 'khar-vek') return { role: 'netmaster', kind: 'net', sight: 600, hearing: 1.1, scent: 0, windup: 24, recovery: 58, reach: 270, retreatAt: .2 };
  if (prey.definitionId === 'cryo-slate') return { role: 'heavy', kind: 'slam', sight: 420, hearing: 1.3, scent: 130, windup: 27, recovery: 58, reach: 112, retreatAt: .2 };
  if (prey.definitionId === 'nivalis-cryostalker') return { role: 'beast', kind: 'charge', sight: 440, hearing: 1.4, scent: 150, windup: 26, recovery: 46, reach: 240, retreatAt: .2 };
  if (def.species === 'flora') return { role: 'heavy', kind: 'slam', sight: 240, hearing: 1.2, scent: 100, windup: 30, recovery: 60, reach: def.range, retreatAt: 0 };
  if (def.species === 'yautja') return { role: 'stalker', kind: 'blade', sight: 620, hearing: 1.1, scent: 0, windup: 18, recovery: 38, reach: 100, retreatAt: .25 };
  if (def.species === 'alien') return { role: 'beast', kind: 'charge', sight: 450, hearing: 1.4, scent: prey.definitionId === 'hound-obsidian' ? 230 : 140, windup: 24, recovery: 42, reach: 260, retreatAt: .2 };
  if (prey.definitionId === 'ilya-rhen') return { role: 'sniper', kind: 'shot', sight: 650, hearing: .9, scent: 0, windup: 30, recovery: 65, reach: def.range, retreatAt: .45 };
  return { role: 'human', kind: 'burst', sight: 520, hearing: 1, scent: 0, windup: 21, recovery: 48, reach: def.range, retreatAt: .35 };
};

/** A bounded ray against the same physical blocker footprints used by movement. */
export function reserveTacticalSightLineV1(scene: ReserveHuntSceneV2, a: ReservePointV2, b: ReservePointV2, radius = 4): boolean {
  return !scene.obstacles.some(rect => {
    let t0 = 0, t1 = 1;
    for (const [start, delta, min, max] of [[a.x, b.x - a.x, rect.x - radius, rect.x + rect.width + radius],
      [a.y, b.y - a.y, rect.y - radius, rect.y + rect.height + radius]]) {
      if (Math.abs(delta) < .000001) { if (start <= min || start >= max) return false; continue; }
      const near = (min - start) / delta, far = (max - start) / delta;
      t0 = Math.max(t0, Math.min(near, far)); t1 = Math.min(t1, Math.max(near, far));
      if (t0 >= t1) return false;
    }
    return t1 > 0 && t0 < 1;
  });
}
export function reserveHuntArrivalProtectedV1(field: ReserveHuntFieldV1): boolean {
  const transition = field.hybrid?.transition;
  return field.phase === 'insertion' || !!transition && field.tick - transition.tick < 18;
}
export function enableReserveHuntTacticsV1(field: ReserveHuntFieldV1): ReserveHuntFieldV1 {
  if (!field.hybrid || field.tick !== 0 || field.phase !== 'insertion') throw new TypeError('Les règles de traque se choisissent au lancement.');
  if (field.hybrid.tactics) return structuredClone(field);
  const next = structuredClone(field), h = next.hybrid!;
  const prey: Record<string, ReserveTacticalPreyV1> = {}, observations: ReserveHuntTacticsStateV1['observations'] = {};
  for (const actor of next.prey) {
    prey[actor.id] = { intent: 'unaware', alert: 0, lastKnown: null, attack: null, phaseUntil: 0, revealedUntil: 0,
      home: { x: actor.x, y: actor.y, z: 0, sceneId: h.actors[actor.id].sceneId }, lookX: 1, lookY: 0, searchStep: 0 };
    observations[actor.id] = null;
  }
  h.tactics = { version: 1, prey, noises: [], observations, knownTracks: [], feedback: [], snaredUntil: 0, lastPlayerNoiseTick: 0 };
  return next;
}
export function reserveHuntTacticalContactsV1(field: ReserveHuntFieldV1): ReserveTacticalContactV1[] {
  const h = field.hybrid;
  if (!h) return [];
  const scene = reserveHuntSceneV2(field.worldId, h.sceneId)!;
  return field.prey.flatMap(prey => {
    const at = h.actors[prey.id];
    if (at.sceneId !== h.sceneId || prey.status === 'escaped') return [];
    const state = h.tactics?.prey[prey.id];
    if (!state) return [{ id: prey.id, visibility: 'visible' as const, intent: 'unaware' as const, alert: 0, windup: null, concealed: false }];
    const range = distance(field.player, prey), physicalSight = h.habitat ? reserveHabitatSightLineV1(scene, field.player, h.player.z, prey, at.z) : reserveTacticalSightLineV1(scene, field.player, prey);
    const scanning = field.tick < h.scanUntil && range <= 620 && (!h.habitat || physicalSight);
    const cloaked = field.draft.preyArmament === 'original' && profile(prey).role === 'stalker' && prey.status === 'active' && state.intent !== 'windup' && state.intent !== 'recover'
      && field.tick >= state.revealedUntil && range > 95;
    const covered = !reserveHuntHabitatCanSeeV1(field, field.player, h.player.z, prey.id), concealed = cloaked || covered;
    const sight = range <= 680 && physicalSight;
    if (!(sight && !concealed) && !scanning && !(sight && cloaked && !covered && range <= 190)) return [];
    const visible = sight && !concealed;
    return [{ id: prey.id, visibility: visible ? 'visible' as const : 'outline' as const,
      intent: h.habitat && !visible ? 'unaware' as const : state.intent, alert: h.habitat && !visible ? 0 : state.alert, windup: (!h.habitat || visible) && state.attack && field.tick < state.attack.resolveTick
        ? { kind: state.attack.kind, startedTick: state.attack.startedTick, resolveTick: state.attack.resolveTick, target: { ...state.attack.target } } : null, concealed }];
  });
}
export function reserveHuntTacticalFeedbackV1(field: ReserveHuntFieldV1): ReserveTacticalFeedbackV1[] {
  return field.hybrid?.tactics?.feedback.filter(event => event.sceneId === field.hybrid!.sceneId && field.tick - event.tick < 24) ?? [];
}

function pointOf(actor: ReservePointV2, motion: ReserveHybridMotionV2): ReserveTacticalPointV1 {
  return { x: actor.x, y: actor.y, z: motion.z, sceneId: motion.sceneId };
}
function addNoise(field: ReserveHuntFieldV1, actorId: string, point: ReserveTacticalPointV1, radius: number, kind: ReserveTacticalNoiseV1['kind']): void {
  const t = field.hybrid!.tactics!;
  t.noises.push({ ...point, id: `${actorId}:${field.tick}:${kind}`, actorId, tick: field.tick, radius, kind });
  if (actorId === 'player') t.lastPlayerNoiseTick = field.tick;
}
/** Sources are recorded where they happened. Listeners never receive the current
 * hidden position of the actor that emitted an older sound. */
export function recordReserveHuntTacticalStimuliV1(field: ReserveHuntFieldV1, previous: ReserveHuntFieldV1): void {
  const h = field.hybrid!, t = h.tactics;
  if (!t) return;
  const prior = previous.hybrid!;
  t.noises = t.noises.filter(noise => field.tick - noise.tick <= 150).slice(-15);
  t.feedback = t.feedback.filter(event => field.tick - event.tick <= 60).slice(-11);
  if (field.phase === 'hunt' && !reserveHuntArrivalProtectedV1(field) && h.sceneId === prior.sceneId) {
    if (h.lastAttack?.tick === field.tick) addNoise(field, 'player', pointOf(field.player, h.player), field.draft.equipment === 'standard' ? 350 : 170, 'weapon');
    else if (h.canopy?.dive?.startedTick === field.tick) addNoise(field, 'player', pointOf(field.player, h.player), 220, 'step');
    else if (!prior.player.grounded && h.player.grounded) addNoise(field, 'player', pointOf(field.player, h.player), field.player.mounted ? 320 : 190, 'landing');
    else if (field.tick % 15 === 0 && (distance(field.player, previous.player) > 1 || h.habitat && Math.abs(h.player.z - prior.player.z) > 1)
      && (h.player.grounded || h.habitat?.actors.player.traversal)) {
      addNoise(field, 'player', pointOf(field.player, h.player), h.habitat?.actors.player.traversal ? 170 : field.player.mounted ? 300 : field.player.cloak ? 85 : 150, 'step');
    }
  }
  if (field.tick % 20 === 0) for (const actor of field.supports) {
    const old = previous.supports.find(entry => entry.id === actor.id), at = h.actors[actor.id];
    if (old && actor.status === 'active' && at.grounded && prior.actors[actor.id].sceneId === at.sceneId && distance(old, actor) > 1 && !(actor.kind === 'mount' && field.player.mounted)) {
      addNoise(field, actor.id, pointOf(actor, at), actor.kind === 'mount' ? 240 : 130, 'step');
    }
  }
  for (const prey of field.prey) {
    const old = previous.prey.find(entry => entry.id === prey.id);
    if (old && (prey.hp < old.hp || prey.stun > old.stun)) {
      exposeReserveHuntHabitatActorV1(field, prey.id, 90);
      t.prey[prey.id].revealedUntil = field.tick + 150;
      t.prey[prey.id].alert = Math.max(65, t.prey[prey.id].alert);
    }
  }
  t.noises = t.noises.slice(-16);
}

/** Retained observations are informational snapshots, never aliases to bodies. */
export function observeReserveHuntTacticsV1(field: ReserveHuntFieldV1): void {
  const h = field.hybrid!, t = h.tactics;
  if (!t) return;
  for (const contact of reserveHuntTacticalContactsV1(field)) {
    const prey = field.prey.find(actor => actor.id === contact.id)!, at = h.actors[prey.id];
    // A nearby concealed rival can be seen as a contour without using the scanner.
    const scannedContour = contact.visibility === 'outline' && field.tick < h.scanUntil;
    t.observations[prey.id] = { ...pointOf(prey, at), tick: field.tick, source: scannedContour ? 'scan' : 'vision' };
  }
  const learned = new Set(t.knownTracks.map(track => `${track.actorId}:${track.tick}`));
  for (const trace of h.tracks) {
    const scene = reserveHuntSceneV2(field.worldId, trace.sceneId)!;
    const playerNearby = trace.sceneId === h.sceneId && distance(trace, field.player) <= (h.scanUntil > field.tick ? 620 : 190)
      && (h.scanUntil > field.tick || reserveTacticalSightLineV1(scene, trace, field.player));
    const hound = field.supports.find(actor => actor.kind === 'hound' && actor.status === 'active'
      && h.actors[actor.id].sceneId === trace.sceneId && distance(actor, trace) <= 290);
    if ((playerNearby || hound) && !learned.has(`${trace.actorId}:${trace.tick}`)) {
      t.knownTracks.push({ ...trace }); learned.add(`${trace.actorId}:${trace.tick}`);
      if (hound && !playerNearby) {
        const last = t.observations[trace.actorId];
        if (!last || last.tick < trace.tick) t.observations[trace.actorId] = { x: trace.x, y: trace.y, z: 0, sceneId: trace.sceneId, tick: trace.tick, source: 'hound' };
      }
    }
  }
  t.knownTracks = t.knownTracks.filter(trace => field.tick - trace.tick <= 1200).slice(-24);
}
export function reserveHuntKnownTrailV1(field: ReserveHuntFieldV1): (ReservePointV2 & { sceneId: string }) | null {
  const t = field.hybrid?.tactics;
  if (!t) return null;
  const living = new Set(field.prey.filter(prey => prey.status === 'active' || prey.status === 'stunned' || prey.status === 'descending').map(prey => prey.id));
  const trace = [...t.knownTracks].reverse().find(candidate => living.has(candidate.actorId) && field.tick - candidate.tick <= 1200);
  if (trace) return { x: trace.x, y: trace.y, sceneId: trace.sceneId };
  const observation = Object.entries(t.observations).filter(([id, value]) => living.has(id) && value && field.tick - value.tick <= 600)
    .map(([, value]) => value!).sort((a, b) => b.tick - a.tick)[0];
  return observation ? { x: observation.x, y: observation.y, sceneId: observation.sceneId } : null;
}

type SensedTarget = { actor: ReserveHuntFieldV1['player'] | ReserveFieldSupportV1; motion: ReserveHybridMotionV2; id: string; player: boolean; source: 'vision' | 'scent' };
function sense(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, state: ReserveTacticalPreyV1, config: TacticalProfile): SensedTarget | null {
  const h = field.hybrid!, own = h.actors[prey.id], scene = reserveHuntSceneV2(field.worldId, own.sceneId)!;
  const candidates: Omit<SensedTarget, 'source'>[] = field.supports.filter(actor => !reserveHuntDeploymentActiveV1(field) && actor.status === 'active' && h.actors[actor.id].sceneId === own.sceneId)
    .map(actor => ({ actor, motion: h.actors[actor.id], id: actor.id, player: false }));
  if (field.phase === 'hunt' && !reserveHuntArrivalProtectedV1(field) && h.sceneId === own.sceneId) candidates.push({ actor: field.player, motion: h.player, id: 'player', player: true });
  candidates.sort((a, b) => distance(a.actor, prey) - distance(b.actor, prey));
  for (const candidate of candidates) {
    const range = distance(candidate.actor, prey), dx = candidate.actor.x - prey.x, dy = candidate.actor.y - prey.y;
    const looking = state.alert >= 45 || range < 95 || dx * state.lookX + dy * state.lookY >= -range * .15;
    const sight = range <= config.sight && Math.abs(own.z - candidate.motion.z) <= 210 && looking
      && (!candidate.player || !field.player.cloak || range < 68)
      && reserveHuntHabitatCanSeeV1(field, prey, own.z, candidate.id)
      && (h.habitat ? reserveHabitatSightLineV1(scene, prey, own.z, candidate.actor, candidate.motion.z) : reserveTacticalSightLineV1(scene, prey, candidate.actor));
    const water = scene.surfaces.some(surface => surface.kind === 'water' && candidate.actor.x >= surface.x && candidate.actor.x <= surface.x + surface.width
      && candidate.actor.y >= surface.y && candidate.actor.y <= surface.y + surface.height);
    const scent = config.scent > 0 && range <= config.scent * (water ? .55 : 1) && Math.abs(own.z - candidate.motion.z) <= 65;
    if (sight || scent) {
      state.lastKnown = { ...pointOf(candidate.actor, candidate.motion), targetId: candidate.id, tick: field.tick, source: sight ? 'vision' : 'scent' };
      state.alert = Math.min(100, state.alert + (sight ? 6 : 3));
      if (range > 1) { state.lookX = dx / range; state.lookY = dy / range; }
      return { ...candidate, source: sight ? 'vision' : 'scent' };
    }
  }
  const heard = [...h.tactics!.noises].reverse().find(noise => noise.sceneId === own.sceneId && field.tick - noise.tick <= 90
    && distance(noise, prey) <= noise.radius * config.hearing * (reserveTacticalSightLineV1(scene, prey, noise) ? 1 : .55));
  if (heard && (!state.lastKnown || heard.tick > state.lastKnown.tick)) {
    state.lastKnown = { x: heard.x, y: heard.y, z: heard.z, sceneId: heard.sceneId, targetId: heard.actorId, tick: heard.tick, source: 'noise' };
    state.alert = Math.max(state.alert, 38); state.phaseUntil = field.tick + 150;
  }
  // Human communication shares an already observed point, not the hunter's live coordinates.
  if (config.role === 'human' || config.role === 'sniper') {
    const ally = field.prey.find(other => other.id !== prey.id && other.status === 'active' && reservePreyV1(other.definitionId)?.species === 'human'
      && h.actors[other.id].sceneId === own.sceneId && distance(other, prey) < 240 && reserveTacticalSightLineV1(scene, other, prey)
      && h.tactics!.prey[other.id].lastKnown && field.tick - h.tactics!.prey[other.id].lastKnown!.tick < 90);
    const memory = ally && h.tactics!.prey[ally.id].lastKnown;
    if (memory && (!state.lastKnown || memory.tick > state.lastKnown.tick)) {
      state.lastKnown = { ...memory, source: 'ally' }; state.alert = Math.max(state.alert, 45);
    }
  }
  state.alert = Math.max(0, state.alert - .12);
  return null;
}
function safeGoal(scene: ReserveHuntSceneV2, point: ReservePointV2): ReservePointV2 & { sceneId: string } {
  const target = { x: clamp(point.x, 25, scene.width - 25), y: scene.mode === 'side' ? scene.height / 2 : clamp(point.y, 25, scene.height - 25) };
  if (reserveScenePointClearV2(scene, target, 18)) return { ...target, sceneId: scene.id };
  for (let radius = 45; radius <= 180; radius += 45) for (let n = 0; n < 8; n += 1) {
    const candidate = { x: clamp(target.x + Math.cos(n * Math.PI / 4) * radius, 25, scene.width - 25),
      y: scene.mode === 'side' ? scene.height / 2 : clamp(target.y + Math.sin(n * Math.PI / 4) * radius, 25, scene.height - 25) };
    if (reserveScenePointClearV2(scene, candidate, 18)) return { ...candidate, sceneId: scene.id };
  }
  return { ...scene.spawn, sceneId: scene.id };
}
function combatPosition(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, target: ReservePointV2, config: TacticalProfile, index: number): ReservePointV2 & { sceneId: string } {
  const scene = reserveHuntSceneV2(field.worldId, field.hybrid!.actors[prey.id].sceneId)!;
  if (config.role === 'beast' || config.role === 'heavy') return safeGoal(scene, target);
  if (config.role === 'stalker') {
    // Flank first, then close the final melee distance instead of orbiting an
    // unreachable point forever outside the actual blade hitbox.
    const flanking = distance(prey, target) > 160;
    const dy = scene.mode === 'side' || !flanking ? 0 : (index % 2 ? -1 : 1) * 110;
    return safeGoal(scene, { x: target.x + (prey.x < target.x ? -1 : 1) * (flanking ? 72 : 48), y: target.y + dy });
  }
  const candidates: ReservePointV2[] = [];
  if (scene.mode !== 'side') for (const rect of scene.obstacles) for (const x of [rect.x - 35, rect.x + rect.width + 35]) for (const y of [rect.y - 35, rect.y + rect.height + 35]) {
    const point = { x, y }, range = distance(point, target);
    if (reserveScenePointClearV2(scene, point, 18) && range > config.reach * .45 && range < config.reach * .9 && reserveTacticalSightLineV1(scene, point, target)) candidates.push(point);
  }
  candidates.sort((a, b) => distance(a, prey) - distance(b, prey));
  return safeGoal(scene, candidates[0] ?? { x: target.x + (prey.x < target.x ? -1 : 1) * config.reach * .65, y: target.y });
}
function targetById(field: ReserveHuntFieldV1, id: string): { actor: ReserveHuntFieldV1['player'] | ReserveFieldSupportV1; motion: ReserveHybridMotionV2; player: boolean } | null {
  const h = field.hybrid!;
  if (id === 'player') return { actor: field.player, motion: h.player, player: true };
  const actor = field.supports.find(candidate => candidate.id === id && candidate.status === 'active');
  return actor ? { actor, motion: h.actors[id], player: false } : null;
}
const attackHeight = (kind: ReserveTacticalAttackKindV1, habitat = false) => kind === 'slam' ? 42 : kind === 'charge' ? 58 : kind === 'blade' ? 68 : habitat ? 260 : kind === 'net' ? 72 : 90;
function resolveAttack(field: ReserveHuntFieldV1, prey: ReserveFieldPreyV1, attack: ReserveTacticalAttackV1, services: ReserveTacticalServicesV1): void {
  const h = field.hybrid!, t = h.tactics!, at = h.actors[prey.id], config = profile(prey), target = targetById(field, attack.targetId);
  const scene = reserveHuntSceneV2(field.worldId, at.sceneId)!;
  let hitPlayer = false;
  if (target && target.motion.sceneId === at.sceneId && attack.target.sceneId === at.sceneId
    && (!target.player || field.phase === 'hunt' && !reserveHuntArrivalProtectedV1(field))) {
    const radius = attack.kind === 'slam' ? 80 : attack.kind === 'charge' ? 64 : attack.kind === 'blade' ? 56 : 36;
    const closeToAim = distance(target.actor, attack.target) <= radius && Math.abs(target.motion.z - attack.target.z) <= (attack.kind === 'slam' ? 42 : 62);
    const reach = attack.kind === 'charge' ? 86 : config.reach;
    const closeToBody = (scene.mode === 'side' ? Math.abs(target.actor.x - prey.x) : distance(target.actor, prey)) <= reach
      && Math.abs(target.motion.z - at.z) <= attackHeight(attack.kind, !!h.habitat);
    if (closeToAim && closeToBody && (h.habitat ? reserveHabitatSightLineV1(scene, prey, at.z, target.actor, target.motion.z) : reserveTacticalSightLineV1(scene, prey, target.actor))) {
      const before = target.actor.hp;
      services.damage(target.actor, Math.max(2, reservePreyV1(prey.definitionId)!.damage - (target.player && field.draft.equipment === 'standard' ? 2 : 0)), target.player);
      hitPlayer = target.player && target.actor.hp < before;
      if (hitPlayer && attack.kind === 'net') { t.snaredUntil = field.tick + 45; field.lastEvent = 'Filet hostile. Saute ou esquive pour rompre les liens.'; }
    }
  }
  t.feedback.push({ id: `${prey.id}:${attack.startedTick}`, preyId: prey.id, kind: attack.kind, sceneId: at.sceneId, tick: field.tick,
    target: { x: attack.target.x, y: attack.target.y, z: attack.target.z }, hitPlayer });
  t.feedback = t.feedback.slice(-12);
}

/** Decisions are separate from physical navigation. Every move still traverses
 * the authored blockers and portals through the V2 controller. */
export function stepReserveHuntTacticsV1(field: ReserveHuntFieldV1, services: ReserveTacticalServicesV1): void {
  const h = field.hybrid!, tactics = h.tactics!, world = reserveHuntWorldV2(field.worldId)!;
  for (const [index, prey] of field.prey.entries()) {
    const at = h.actors[prey.id], state = tactics.prey[prey.id], def = reservePreyV1(prey.definitionId)!, config = profile(prey);
    if (prey.cooldown > 0) prey.cooldown -= 1;
    if (prey.status === 'descending') {
      const deployment = reserveHuntDeploymentActorV1(field, prey.id);
      at.z = deployment ? reserveHuntDeploymentHeightV1(deployment, field.tick) : 380 * (1 - clamp(field.tick / prey.landTick, 0, 1));
      if (field.tick >= prey.landTick) { prey.status = 'active'; at.z = 0; at.grounded = true; }
    }
    if (prey.status === 'stunned' && field.tick >= prey.stunnedUntil) { prey.status = 'active'; prey.stun = 40; prey.captureTicks = 0; }
    if (prey.status !== 'active') {
      state.attack = null; state.intent = prey.status === 'stunned' ? 'recover' : 'unaware';
      if (reserveHuntHabitatActorElevatedV1(field, prey.id)) {
        updateReserveHuntHabitatPreyV1(field, prey, null, false, services.navigate);
        continue;
      }
      if (prey.status === 'stunned' || prey.status === 'dead') {
        services.physics(prey, at, reserveHuntSceneV2(field.worldId, at.sceneId)!);
        if (!prey.hp) prey.status = 'dead';
      }
      continue;
    }
    const scene = reserveHuntSceneV2(field.worldId, at.sceneId)!, before = { x: prey.x, y: prey.y };
    const sensed = sense(field, prey, state, config);
    const armed = def.damage > 0 && (def.species === 'alien' || def.species === 'flora' || field.draft.preyArmament === 'original');
    const retreat = !armed || prey.hp / def.maxHealth <= config.retreatAt;
    const canopyMotion = h.habitat && !state.attack && (tryReserveHuntRivalLeapV1(field, prey, state.lastKnown,
      sensed ? { x: sensed.actor.x, y: sensed.actor.y, sceneId: sensed.motion.sceneId } : null)
      || updateReserveHuntHabitatPreyV1(field, prey, state.lastKnown, !!sensed, services.navigate));
    const elevated = reserveHuntHabitatActorElevatedV1(field, prey.id);
    const evasion = !elevated && reserveHuntDiveEvasionGoalV1(field, prey, !!sensed && sensed.id === 'player', state.alert);
    if (state.attack && !armed) state.attack = null;
    if (canopyMotion) {
      state.intent = 'retreat'; state.attack = null;
    } else if (state.attack) {
      const attack = state.attack;
      if (field.tick < attack.resolveTick) state.intent = 'windup';
      else if (attack.kind === 'charge' && field.tick < attack.finishTick && distance(prey, attack.target) > 48) {
        state.intent = 'engage';
        services.navigate(prey, at, attack.target, Math.max(280, def.speed * 3.8));
      } else {
        resolveAttack(field, prey, attack, services);
        state.attack = null; state.intent = 'recover'; state.phaseUntil = field.tick + config.recovery;
        prey.cooldown = config.recovery;
      }
    } else if (state.intent === 'recover' && field.tick < state.phaseUntil) {
      // The recovery is real: the creature cannot immediately replace a missed strike.
    } else if (evasion) {
      state.intent = 'retreat';
      if (distance(prey, evasion) > 12) services.navigate(prey, at, evasion, def.speed * 2.2);
    } else if (retreat) {
      state.intent = 'retreat';
      if (!elevated) {
        const shelter = reserveHuntPreyShelterGoalV1(field, prey, state.lastKnown);
        if (!shelter || distance(prey, shelter) > 18) services.navigate(prey, at, shelter ?? world.escape, def.speed * 1.35);
      }
    } else if (sensed) {
      state.intent = state.alert < 45 ? 'alert' : 'engage';
      const range = scene.mode === 'side' ? Math.abs(sensed.actor.x - prey.x) : distance(prey, sensed.actor);
      if (state.alert >= 45 && prey.cooldown === 0 && range <= config.reach && Math.abs(at.z - sensed.motion.z) <= attackHeight(config.kind, !!h.habitat)
        && (h.habitat ? reserveHabitatSightLineV1(scene, prey, at.z, sensed.actor, sensed.motion.z) : reserveTacticalSightLineV1(scene, prey, sensed.actor))) {
        state.attack = { kind: config.kind, startedTick: field.tick, resolveTick: field.tick + config.windup,
          finishTick: field.tick + config.windup + (config.kind === 'charge' ? 32 : 1),
          target: pointOf(sensed.actor, sensed.motion), targetId: sensed.id };
        state.intent = 'windup'; state.revealedUntil = field.tick + config.windup + config.recovery + 35;
        exposeReserveHuntHabitatActorV1(field, prey.id, config.windup + config.recovery + 35);
        prey.facing = sensed.actor.x >= prey.x ? 1 : -1;
      } else if (state.alert >= 45 && !elevated) {
        const goal = combatPosition(field, prey, sensed.actor, config, index);
        if (distance(prey, goal) > 24) services.navigate(prey, at, goal, def.speed * (config.role === 'stalker' ? 1.65 : 1.2));
      }
    } else if (state.lastKnown && field.tick - state.lastKnown.tick <= 360) {
      const memory = state.lastKnown;
      const shelter = !elevated && reserveHuntPreyShelterGoalV1(field, prey, memory);
      if (elevated) state.intent = 'search';
      else if (shelter) {
        state.intent = 'retreat';
        if (distance(prey, shelter) > 18) services.navigate(prey, at, shelter, def.speed);
      } else if (memory.sceneId === at.sceneId && distance(prey, memory) > 55) {
        state.intent = 'investigate'; services.navigate(prey, at, memory, def.speed * 1.15);
      } else {
        state.intent = 'search';
        if (field.tick >= state.phaseUntil) { state.searchStep = (state.searchStep + 1) % 4; state.phaseUntil = field.tick + 75; }
        const offsets = [{ x: 85, y: 0 }, { x: 0, y: 85 }, { x: -85, y: 0 }, { x: 0, y: -85 }];
        const offset = offsets[state.searchStep];
        const goal = safeGoal(scene, { x: memory.x + offset.x, y: memory.y + offset.y });
        if (distance(prey, goal) > 20) services.navigate(prey, at, goal, def.speed * .7);
        state.lookX = Math.cos(state.searchStep * Math.PI / 2); state.lookY = Math.sin(state.searchStep * Math.PI / 2);
      }
    } else {
      state.lastKnown = null; state.intent = 'unaware';
      const natural = def.species === 'alien' || def.species === 'flora', late = field.tick >= h.preyEscapeTick - 2700;
      if (elevated) state.intent = 'search';
      else if (natural && !late) {
        const homeScene = reserveHuntSceneV2(field.worldId, state.home.sceneId)!;
        const phase = Math.floor((field.tick + index * 75) / 180) % 4;
        const goal = safeGoal(homeScene, { x: state.home.x + Math.cos(phase * Math.PI / 2) * 125, y: state.home.y + Math.sin(phase * Math.PI / 2) * 90 });
        if (at.sceneId !== goal.sceneId || distance(prey, goal) > 30) services.navigate(prey, at, goal, def.speed * .55);
      } else {
        const guarded = scene.mode === 'belt' && field.tick - Math.max(at.lastPortalTick, prey.landTick) < (def.species === 'yautja' ? 570 : 360) + index * 30;
        if (!guarded) services.navigate(prey, at, world.escape, def.speed);
      }
    }
    if (!state.attack && distance(before, prey) > .1 && !sensed) {
      const moved = distance(before, prey); state.lookX = (prey.x - before.x) / moved; state.lookY = (prey.y - before.y) / moved;
    }
    if (!reserveHuntHabitatActorElevatedV1(field, prey.id)) {
      services.physics(prey, at, reserveHuntSceneV2(field.worldId, at.sceneId)!);
      services.hazard(prey, at);
    }
    if (!prey.hp) { prey.status = 'dead'; state.attack = null; }
    else if (at.sceneId === world.escape.sceneId && distance(prey, world.escape) <= world.escape.radius && field.tick >= h.preyEscapeTick) {
      prey.status = 'escaped'; state.attack = null;
      field.lastEvent = 'Une proie a franchi la voie d’évasion. Son identité reste inscrite au bilan.';
    }
  }
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const number = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
function validPoint(field: ReserveHuntFieldV1, value: unknown): value is ReserveTacticalPointV1 {
  if (!record(value)) return false;
  const scene = reserveHuntSceneV2(field.worldId, value.sceneId);
  return !!scene && number(value.x, 0, scene.width) && number(value.y, 0, scene.height) && number(value.z, -130, 500);
}
export function reserveHuntTacticsValidV1(field: ReserveHuntFieldV1, value: unknown): value is ReserveHuntTacticsStateV1 {
  if (!record(value) || !exact(value, ['version', 'prey', 'noises', 'observations', 'knownTracks', 'feedback', 'snaredUntil', 'lastPlayerNoiseTick']) || value.version !== 1
    || !record(value.prey) || !record(value.observations) || !integer(value.snaredUntil, 0, field.tick + 45) || !integer(value.lastPlayerNoiseTick, 0, field.tick)) return false;
  const preyIds = field.prey.map(prey => prey.id), targets = new Set(['player', ...field.supports.map(actor => actor.id)]);
  if (Object.keys(value.prey).length !== preyIds.length || !preyIds.every(id => Object.hasOwn(value.prey as object, id))
    || Object.keys(value.observations).length !== preyIds.length || !preyIds.every(id => Object.hasOwn(value.observations as object, id))) return false;
  for (const prey of field.prey) {
    // Imported manifests have not yet passed the legacy catalogue validator.
    // Never derive an AI profile from an untrusted or unknown definition.
    if (!reservePreyV1(prey.definitionId)) return false;
    const state = value.prey[prey.id], observation = value.observations[prey.id], config = profile(prey);
    if (!record(state) || !exact(state, ['intent', 'alert', 'lastKnown', 'attack', 'phaseUntil', 'revealedUntil', 'home', 'lookX', 'lookY', 'searchStep'])
      || !['unaware', 'alert', 'investigate', 'search', 'engage', 'retreat', 'windup', 'recover'].includes(state.intent as string)
      || !number(state.alert, 0, 100) || !integer(state.phaseUntil, 0, field.tick + 150) || !integer(state.revealedUntil, 0, field.tick + 150)
      || !integer(state.searchStep, 0, 3) || !number(state.lookX, -1, 1) || !number(state.lookY, -1, 1)
      || Math.hypot(state.lookX, state.lookY) < .99 || Math.hypot(state.lookX, state.lookY) > 1.01
      || !record(state.home) || !exact(state.home, ['x', 'y', 'z', 'sceneId']) || !validPoint(field, state.home) || state.home.z !== 0) return false;
    if (state.lastKnown !== null && (!record(state.lastKnown) || !exact(state.lastKnown, ['x', 'y', 'z', 'sceneId', 'targetId', 'tick', 'source'])
      || !validPoint(field, state.lastKnown) || !integer(state.lastKnown.tick, 0, field.tick)
      || !['vision', 'noise', 'scent', 'ally'].includes(state.lastKnown.source as string)
      || state.lastKnown.targetId !== null && !targets.has(state.lastKnown.targetId as string))) return false;
    if (state.attack !== null) {
      const attack = state.attack;
      if (!record(attack) || !exact(attack, ['kind', 'startedTick', 'resolveTick', 'finishTick', 'target', 'targetId'])
        || attack.kind !== config.kind || !integer(attack.startedTick, 1, field.tick)
        || attack.resolveTick !== attack.startedTick + config.windup
        || attack.finishTick !== (attack.resolveTick as number) + (config.kind === 'charge' ? 32 : 1)
        || !integer(attack.finishTick, field.tick, field.tick + config.windup + 32)
        || !targets.has(attack.targetId as string) || !record(attack.target) || !exact(attack.target, ['x', 'y', 'z', 'sceneId']) || !validPoint(field, attack.target) || attack.target.sceneId !== field.hybrid?.actors[prey.id].sceneId) return false;
    }
    if (observation !== null && (!record(observation) || !exact(observation, ['x', 'y', 'z', 'sceneId', 'tick', 'source'])
      || !validPoint(field, observation) || !integer(observation.tick, 0, field.tick) || !['vision', 'scan', 'hound'].includes(observation.source as string))) return false;
  }
  if (!Array.isArray(value.noises) || value.noises.length > 16 || !value.noises.every(noise => record(noise)
    && exact(noise, ['x', 'y', 'z', 'sceneId', 'id', 'actorId', 'tick', 'radius', 'kind']) && validPoint(field, noise)
    && targets.has(noise.actorId as string) && integer(noise.tick, Math.max(0, field.tick - 150), field.tick) && number(noise.radius, 0, 350)
    && ['step', 'landing', 'weapon'].includes(noise.kind as string) && noise.id === `${noise.actorId}:${noise.tick}:${noise.kind}`)
    || new Set(value.noises.map(noise => (noise as ReserveTacticalNoiseV1).id)).size !== value.noises.length) return false;
  if (!Array.isArray(value.knownTracks) || value.knownTracks.length > 24 || !value.knownTracks.every(trace => record(trace)
    && exact(trace, ['actorId', 'sceneId', 'x', 'y', 'tick', 'facing']) && preyIds.includes(trace.actorId as string)
    && validPoint(field, { ...trace, z: 0 }) && integer(trace.tick, Math.max(0, field.tick - 1200), field.tick) && [-1, 1].includes(trace.facing as number))) return false;
  if (!Array.isArray(value.feedback) || value.feedback.length > 12 || !value.feedback.every(event => {
    if (!record(event) || !exact(event, ['id', 'preyId', 'kind', 'sceneId', 'tick', 'target', 'hitPlayer'])
      || !preyIds.includes(event.preyId as string) || !integer(event.tick, Math.max(1, field.tick - 60), field.tick) || typeof event.hitPlayer !== 'boolean'
      || !record(event.target) || !exact(event.target, ['x', 'y', 'z']) || !validPoint(field, { ...event.target, sceneId: event.sceneId })
      || typeof event.id !== 'string' || !event.id.startsWith(`${event.preyId}:`)) return false;
    const actor = field.prey.find(prey => prey.id === event.preyId)!;
    const config = profile(actor), started = Number(event.id.slice(actor.id.length + 1));
    return event.kind === config.kind && integer(started, 1, event.tick) && event.id === `${actor.id}:${started}`
      && event.tick >= started + config.windup && event.tick <= started + config.windup + (config.kind === 'charge' ? 32 : 0);
  }) || new Set(value.feedback.map(event => (event as ReserveTacticalFeedbackV1).id)).size !== value.feedback.length) return false;
  return true;
}
