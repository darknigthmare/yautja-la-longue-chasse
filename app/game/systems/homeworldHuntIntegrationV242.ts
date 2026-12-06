/** V242 adapters: local hunt rules share the existing traversal state and clock. */
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225, TraversalMobilityActionV238, Vec } from './homeworldOpenWorldV225';
import type { InstanceZoneV241 } from './homeworldInstancesV241';
import { instanceCollisionV241 } from './homeworldInstancesV241';
import { planInstanceRouteV241 } from './homeworldInstanceNavigationV241';
import { eliteZoneV242, eliteCollisionV242, eliteTerrainAtV242, eliteRouteAccessV242, eliteEncounterSitesV242 } from './homeworldEliteZonesV242';
import { stepHuntsV242, huntBodyCollisionV242, withQuestEnemiesV244, withQuestEnemiesV245, type HuntEnemySpawnV242, type HuntSceneV242 } from './homeworldHuntsV242';
import { activeQuestEnemyIdsV244, questEnemySpawnsForWorldV244 } from './homeworldQuestsV244';
import { activeQuestEnemyIdsV245, questEnemySpawnsForWorldV245 } from './homeworldQuestsV245';
import { mobilityStats, type MobilityLevels } from './mobility/catalogue';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const towards = (n: number, target: number, step: number) => n < target ? Math.min(n + step, target) : Math.max(n - step, target);

/** A transport can only be used here if it actually crossed the threshold. */
export function eliteMobilityActionV242(state: OpenWorldStateV225, definition: InstanceZoneV241): TraversalMobilityActionV238 {
  const zone = eliteZoneV242(definition.id), mobility = state.mobilityV238;
  const denied = (reason: string, action: TraversalMobilityActionV238['action'] = null, point: Vec | null = null): TraversalMobilityActionV238 =>
    ({ action, available: false, point, reason });
  if (!zone || !mobility || !state.instancesV241?.returnPoint?.transportEntered)
    return denied('Ton transport est resté dans la région d’origine. Rejoins le passage pour le retrouver.');
  const action = state.mode === 'foot' ? 'remount' : 'dismount';
  if (state.health <= 0) return denied('Le chasseur ne peut plus changer de déplacement.', action);
  if (Math.abs(state.speed) > 3) return denied('Immobilise-toi avant de changer de déplacement.', action);
  const safe = (from: Vec, to: Vec, radius = 10) => !eliteCollisionV242(zone, to, radius, from)
    && !eliteRouteAccessV242(zone, to, 'foot', radius, from).blocked
    && eliteTerrainAtV242(zone, to, state.tick).damage === 0;
  const parked = mobility.parked;
  if (action === 'remount') {
    if (!parked) return denied('Aucun transport local n’est garé.', action);
    if (distance(state, parked.approach) > 90) return denied('Rejoins le point où tu as quitté ton transport.', action, parked.approach);
    if (parked.energy <= 0 || parked.condition <= 0) return denied('Le transport est immobilisé. Le retour de sécurité permet sa récupération.', action, parked.approach);
    if (parkedTransportCollisionV238(parked, parked.approach, 10, state) || !safe(state, parked.approach) || !safe(parked.approach, parked)
      || eliteCollisionV242(zone, parked, 20)) return denied('Rejoins le transport par son accès dégagé.', action, parked.approach);
    return { action, available: true, reason: null, point: { ...parked.approach } };
  }
  if (state.condition <= 0) return denied('Le transport est immobilisé. Utilise le retour de sécurité.', action);
  if (!safe(state, state)) return denied('Rejoins un passage sûr et praticable à pied avant de descendre.', action);
  const offset = state.isMount ? 56 : 64;
  for (const turn of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
    const point = { x: state.x + Math.cos(state.heading + turn) * offset, y: state.y + Math.sin(state.heading + turn) * offset };
    if (safe(state, point)) return { action, available: true, reason: null, point };
  }
  return denied('Aucun espace libre à côté du transport.', action);
}

/** Returns whether F consumed this tick's interaction. Units and wear follow V238. */
export function stepEliteMovementV242(state: OpenWorldStateV225, input: OpenTravelInputV232, definition: InstanceZoneV241,
  levels: MobilityLevels, events: OpenEventV225[]): boolean {
  const zone = eliteZoneV242(definition.id)!;
  const mobility = state.mobilityV238!, dt = 1 / 60;
  const toggled = !!input.toggleMobility && !mobility.toggleHeld;
  mobility.toggleHeld = !!input.toggleMobility;
  if (toggled) {
    const action = eliteMobilityActionV242(state, definition);
    if (action.available && action.action === 'dismount') {
      mobility.parked = { x: state.x, y: state.y, heading: state.heading, approach: { ...action.point! }, energy: state.energy,
        heat: state.heat, condition: state.condition, overheated: state.overheated, hitCooldown: state.hitCooldown };
      state.x = action.point!.x; state.y = action.point!.y; state.mode = 'foot';
      state.energy = mobility.footEnergy; state.heat = mobility.footHeat; state.overheated = mobility.footOverheated;
      state.condition = 100; state.hitCooldown = 0; state.speed = 0;
      state.log = 'Transport garé dans le territoire élite. Rejoins son repère pour repartir.';
    } else if (action.available && action.action === 'remount') {
      const parked = mobility.parked!;
      mobility.footEnergy = state.energy; mobility.footHeat = state.heat; mobility.footOverheated = state.overheated;
      state.x = parked.x; state.y = parked.y; state.heading = parked.heading; state.mode = state.isMount ? 'mount' : 'vehicle';
      state.energy = parked.energy; state.heat = parked.heat; state.condition = parked.condition;
      state.overheated = parked.overheated; state.hitCooldown = parked.hitCooldown; state.speed = 0;
      mobility.parked = null; state.log = 'Transport repris avec ses réserves et son état conservés.';
    } else state.log = action.reason!;
    events.push({ type: 'mobility', accepted: action.available, text: state.log });
  }
  const foot = state.mode === 'foot';
  const stats = foot ? { speed: 130, acceleration: 420, turn: 4.2, collisionResistance: 0, cooling: 12, energyUse: .05 }
    : mobilityStats(state.modelId, levels, state.condition, 0);
  const terrain = eliteTerrainAtV242(zone, state, state.tick);
  const powered = foot ? state.health > 0 : state.energy > 0 && state.condition > 0;
  state.overheated = state.heat >= 98 || state.overheated && state.heat > 40;
  const boost = input.boost && input.throttle > 0 && powered && !state.overheated;
  const target = powered && !input.brake ? input.throttle * stats.speed * (input.throttle < 0 ? .35 : boost ? 1.35 : 1) * terrain.traction : 0;
  state.speed = towards(state.speed, target, (input.brake ? 240 : input.throttle === 0 ? 45 : stats.acceleration) * dt);
  const turn = powered ? input.steer * stats.turn * dt * (Math.abs(state.speed) > 3 ? Math.sign(state.speed) : .35) : 0;
  state.heading = Math.atan2(Math.sin(state.heading + turn), Math.cos(state.heading + turn));
  const next = { x: state.x + Math.cos(state.heading) * state.speed * dt, y: state.y + Math.sin(state.heading) * state.speed * dt };
  const radius = foot ? 10 : 20, access = eliteRouteAccessV242(zone, next, state.mode, radius, state);
  const parked = state.instancesV241?.returnPoint?.transportEntered ? mobility.parked : null;
  state.hitCooldown = Math.max(0, state.hitCooldown - dt); delete state.roadAccessBlock;
  if (access.blocked) {
    state.roadAccessBlock = access.reason ?? 'Ce passage ne convient pas à ton déplacement.';
    if (Math.abs(state.speed) > 1) events.push({ type: 'road-denied', text: state.roadAccessBlock });
    state.speed = 0;
  } else if (eliteCollisionV242(zone, next, radius, state) || huntBodyCollisionV242(state.huntsV242, zone.id, next, radius, state)
    || !!parked && parkedTransportCollisionV238(parked, next, radius, state)) {
    if (Math.abs(state.speed) > 12 && state.hitCooldown === 0) {
      if (!foot) state.condition = clamp(state.condition - Math.abs(state.speed) * .12 * (1 - stats.collisionResistance), 0, 100);
      state.impacts++; state.hitCooldown = .7;
    }
    state.speed = 0;
  } else {
    const moved = distance(state, next); state.distance += moved;
    if (!foot) mobility.transportDistance += moved;
    state.x = next.x; state.y = next.y;
  }
  state.elevation = eliteTerrainAtV242(zone, state, state.tick).elevation;
  state.energy = clamp(state.energy - (Math.abs(state.speed) > 1 ? stats.energyUse * (boost ? 4 : 1) : state.mode !== 'vehicle' ? -.5 : 0) * dt, 0, 100);
  state.heat = clamp(state.heat + (boost ? 16 : -stats.cooling) * dt, 0, 100);
  if (terrain.damage > 0) {
    if (foot) state.health = clamp(state.health - terrain.damage * dt, 0, 100);
    else state.condition = clamp(state.condition - terrain.damage * dt * (1 - stats.collisionResistance), 0, 100);
    if (state.tick % 60 === 0) events.push({ type: 'hazard', label: terrain.hazard?.label ?? 'Terrain dangereux.' });
  }
  // Parked resources remain attached to their own body, never to the pedestrian.
  if (parked) {
    const parkedStats = mobilityStats(state.modelId, levels, parked.condition, 0);
    parked.heat = clamp(parked.heat - parkedStats.cooling * dt, 0, 100);
    parked.hitCooldown = Math.max(0, parked.hitCooldown - dt);
    const damage = eliteTerrainAtV242(zone, parked, state.tick).damage;
    parked.condition = clamp(parked.condition - damage * dt * (1 - parkedStats.collisionResistance), 0, 100);
  }
  return toggled;
}

export function eliteHuntSpawnsV242(zoneId: string): HuntEnemySpawnV242[] {
  return eliteEncounterSitesV242(zoneId).flatMap<HuntEnemySpawnV242>(site => site.kind === 'patrol'
    ? [-1, 0, 1].map((offset, index) => ({ id: `${site.id}-guard-${index + 1}`, role: 'guard' as const, x: site.x + offset * 115, y: site.y + (index % 2) * 90 }))
    : [{ id: site.id, role: site.kind, x: site.x, y: site.y }]);
}

/** Only this adapter writes combat results into the owning traversal state. */
export function stepHuntCombatV242(state: OpenWorldStateV225, input: OpenTravelInputV232, zone: InstanceZoneV241, events: OpenEventV225[]): void {
  if (!state.huntsV242 || !zone.region || zone.kind !== 'cave' && zone.kind !== 'elite-wilds') return;
  const foot = state.mode === 'foot', before = { x: state.x, y: state.y };
  const previousKills = state.huntsV242.kills.length;
  const scene: HuntSceneV242 = {
    zoneId: zone.id, region: zone.region, kind: zone.kind === 'cave' ? 'cave' : 'elite', level: zone.level,
    ...(state.huntContentVersion === 243 ? { regionalCombatVersion: 243 as const } : {}),
    width: zone.width, height: zone.height, spawn: zone.spawn,
    ...(zone.kind === 'elite-wilds' ? { enemySpawns: eliteHuntSpawnsV242(zone.id) } : {}),
    recordedFeatures: state.instancesV241?.recordedFeatures,
    collision: (point, radius, from) => instanceCollisionV241(zone, point, radius, from)
      || !!(state.instancesV241?.returnPoint?.transportEntered && state.mobilityV238?.parked)
        && parkedTransportCollisionV238(state.mobilityV238!.parked!, point, radius, from),
    navigate: (from, target, radius) => planInstanceRouteV241(zone.id, from, { ...target, label: 'Poursuite' }, radius, 'fauna').points,
  };
  if (state.questVersion === 244) state.huntsV242 = withQuestEnemiesV244(state.huntsV242, scene, questEnemySpawnsForWorldV244(state), activeQuestEnemyIdsV244(state), state.tick);
  if (state.questVersion === 245) state.huntsV242 = withQuestEnemiesV245(state.huntsV242, scene, questEnemySpawnsForWorldV245(state), activeQuestEnemyIdsV245(state), state.tick);
  const result = stepHuntsV242(state.huntsV242, { x: state.x, y: state.y, heading: state.heading,
    health: foot ? state.health : state.condition, energy: foot ? state.energy : state.mobilityV238?.footEnergy ?? 100 }, scene, foot ? input : {}, state.tick);
  state.huntsV242 = result.hunts;
  if (foot) {
    state.x = result.player.x; state.y = result.player.y; state.health = result.player.health; state.energy = result.player.energy;
    state.distance += distance(before, result.player);
  } else {
    state.condition = result.player.health;
    if (state.mobilityV238) state.mobilityV238.footEnergy = result.player.energy;
  }
  state.kills += result.hunts.kills.length - previousKills;
  for (const event of result.events) {
    if (event.action === 'attack') continue;
    const text = foot ? event.text : event.text.replace('santé', state.isMount ? 'état de la monture' : 'état de la coque');
    state.log = text;
    events.push({ type: 'hunt', action: event.action, text, ...(event.enemyId ? { enemyId: event.enemyId } : {}) });
  }
}
