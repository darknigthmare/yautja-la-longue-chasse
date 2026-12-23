import {countryOf, reserveById, RESERVE_ID} from './exoReserve';
import {makeTerrain, rangeTo, rotateBody} from './exoTerrain';
import {departSystem} from './navigation';
import {clearAt, validOrder, type ReserveOrder} from './reservePrey';
import {hangarFloor} from './Hangar';
import {newSpace, separate, validSpace, type SpaceLog} from './space';
import {starCommand, starTarget, stepStarflight} from './starflight';
import {dot, starSystem, stellarPositions, sub, unit, type StarNode} from './starCatalog';
import type {SpeeState} from './simulation';

const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: false};
/** The clan waits for the light it wants: the next moment when the star stands a third of the way up. */
function goodHour(from: number, body: StarNode, up: {x: number; y: number; z: number}) {
  const system = starSystem(RESERVE_ID)!, span = Math.abs(body.spin) || 86400; let best = from, miss = 9;
  for (let i = 0; i < 96; i++) { const t = from + span * i / 96, at = stellarPositions(system, t), a = at.get(system.suns[0].id)!, b = at.get(body.id)!, ray = rotateBody(unit(sub(a, b)), body, t, true), m = Math.abs(dot(ray, up) - .52); if (m < miss) { miss = m; best = t; } if (m < .03) break; }
  return best;
}
/** The clan carries its hunters down: a whole journey, made while the doors of the hall close. The log that waits in the hangar
 * comes back untouched. Returns null when the hall cannot send anyone. */
export function dropLog(order: ReserveOrder, site: {lat: number; lon: number}, jd: number): SpaceLog | null {
  const world = reserveById(order.world); if (!world || !validOrder(order, world)) return null;
  const log = newSpace(site); log.reserve = 100; separate(log); log.target = null;
  if (!departSystem(log, RESERVE_ID, jd)) return null;
  const f = log.interstellar!; stepStarflight(f, idle, f.leg!.duration);
  if (f.anchor !== world.body) { f.charge = 100; if (!starTarget(f, world.body) || !starCommand(f, 'jump')) return null; stepStarflight(f, idle, f.leg!.duration); }
  f.velocity = {x: 0, y: 0, z: 0}; f.mode = 'coast'; f.warning = '';
  const body = starSystem(RESERVE_ID)!.bodies.find(b => b.id === world.body)!, k = countryOf(world.body)!, terrain = makeTerrain(body, undefined, RESERVE_ID);
  const drop = world.drops.find(d => d.id === order.drop)!.at, q = clearAt(k, drop[0], drop[1]), at = k.point(q.x, q.z), ship = k.point(...world.ship), to = k.point(0, 0);
  f.time = goodHour(f.time, body, k.up);
  log.exo = {...at, body: world.body, heading: rangeTo(at, to, body.radius).bearing, pitch: 0, motion: 0, altitude: 0, floor: terrain.footing(at), phase: 'foot', onFoot: true, ship: {...ship, heading: rangeTo(ship, to, body.radius).bearing}, alert: 0};
  return validSpace(log) ? log : null;
}
/** The state goes from the hall to the ground. `null` when it cannot leave. */
export function leaveHall(s: SpeeState, log: SpaceLog) {
  const kept = {space: s.space, player: s.player, yaw: s.yaw, pitch: s.pitch, siteId: s.siteId, insertion: s.insertion, orbitHeight: s.orbitHeight, location: s.location};
  Object.assign(s, {space: log, phase: 'space', insertion: 'ship', elapsed: 0, fast: false, auto: false, vertical: 0, progress: 0, thrust: 0, vx: 0, vz: 0, third: true, abort: false, cloak: false, thermal: false, tracker: false, walkFrom: -1, pathIndex: 0});
  return kept;
}
export type HallMemory = ReturnType<typeof leaveHall>;
/** Back in the hangar, with whatever waited there. Without memory (the game was reloaded on the ground), the hangar alone. */
export function returnToHall(s: SpeeState, kept?: HallMemory) {
  Object.assign(s, {phase: 'hangar', elapsed: 0, fast: false, auto: false, vertical: 0, progress: 0, thrust: 0, vx: 0, vz: 0, abort: false, cloak: false, thermal: false});
  if (kept) Object.assign(s, kept); else { delete s.space; s.ship = {x: 0, y: 0, z: 0}; s.player = {x: 0, y: hangarFloor(0, 1), z: 1}; s.yaw = Math.PI; s.pitch = -.1; }
  if (!s.space) delete s.space;
}
