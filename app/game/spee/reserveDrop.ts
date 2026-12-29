import {clearRoom} from './regionalTravels';
import {openSystem,type SystemPage} from './systemMemory';
import {resettleExo,validWorks} from './exoSurface';
import {HOME, HOME_ID} from './exoHome';
import {ARENA, countryOf, reserveById, RESERVE_ID, type ReserveWorld} from './exoReserve';
import {makeTerrain, rangeTo, rotateBody, surfaceFrame, type ExoPoint} from './exoTerrain';
import {exoWeather} from './exoWeather';
import {departSystem} from './navigation';
import {clearAt, validOrder, type ReserveOrder} from './reservePrey';
import {atReserveDoor} from './clanDeck';
import {expeditionHull} from './hull';
import {hangarBlocked, hangarFloor} from './Hangar';
import {newSpace, separate, validSpace, type SpaceLog} from './space';
import {starCommand, starTarget, stepStarflight} from './starflight';
import {dot, starSystem, stellarPositions, sub, unit, type StarNode} from './starCatalog';
import {endRace} from './mountedRace';
import {activePet,stow} from './wildCargo';
import type {SpeeState} from './simulation';

const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: false};
/** The clan waits for the light it wants: the next moment when the star stands a third of the way up. */
function goodHour(from: number, body: StarNode, up: {x: number; y: number; z: number}, home = RESERVE_ID) {
  const system = starSystem(home)!, span = Math.abs(body.spin) || 86400; let best = from, miss = 9;
  for (let i = 0; i < 96; i++) { const t = from + span * i / 96, at = stellarPositions(system, t), a = at.get(system.suns[0].id)!, b = at.get(body.id)!, ray = rotateBody(unit(sub(a, b)), body, t, true), m = Math.abs(dot(ray, up) - .52); if (m < miss) { miss = m; best = t; } if (m < .03) break; }
  return best;
}
/** Bouts are held under a low sun, with the great moon over the tribune. */
function arenaHour(from: number, body: StarNode, up: {x: number; y: number; z: number}) {
  const system = starSystem(RESERVE_ID)!, span = Math.abs(body.spin) || 86400; let best = from, miss = 9;
  for (let i = 0; i < 960; i++) {
    const t = from + span * i / 96, at = stellarPositions(system, t), b = at.get(body.id)!, sun = unit(sub(at.get(system.suns[0].id)!, b)), moon = unit(sub(at.get(ARENA.moon.id)!, b)), high = (v: typeof sun) => dot(rotateBody(v, body, t, true), up);
    const m = Math.abs(high(sun) - .27) + .6 * Math.abs(high(moon) - .36) + Math.max(0, dot(sun, moon) - .1); if (m < miss) { miss = m; best = t; } if (m < .05) break;
  }
  return best;
}
/** Where other worlds turn close by, one goes down under a clear sky, when each of them stands near its place over the poleward horizon. */
function skyHour(from: number, body: StarNode, world: ReserveWorld) {
  const system = starSystem(RESERVE_ID)!, span = Math.abs(body.spin) || 86400, ground = {lat: world.lat, lon: world.lon}, {up, north, east} = surfaceFrame(ground), rad = Math.PI / 180; let best = from, miss = 99;
  const places = world.skies!.map(({id, stands: [az, el]}) => { const c = Math.cos(el * rad), n = c * Math.cos(az * rad), e = c * Math.sin(az * rad), u = Math.sin(el * rad); return {id, at: {x: north.x * n + east.x * e + up.x * u, y: north.y * n + east.y * e + up.y * u, z: north.z * n + east.z * e + up.z * u}}; });
  for (let i = 0; i < 6000; i++) {
    const t = from + span * i / 72, at = stellarPositions(system, t), b = at.get(body.id)!, ray = (id: string) => rotateBody(unit(sub(at.get(id)!, b)), body, t, true), high = dot(ray(system.suns[0].id), up);
    if (high < .3 || high > .8) continue;
    let m = 2 * Math.max(0, exoWeather(body, ground, t).cover - .32) + 1.4 * Math.max(0, exoWeather(body, ground, t + 200).cover - .4);
    // Never behind one of them: an eclipse would put the whole country in the dark.
    const star = ray(system.suns[0].id); for (const p of places) { const v = ray(p.id); m += 1 - dot(v, p.at) + 9 * Math.max(0, dot(star, v) - .88); }
    if (m < miss) { miss = m; best = t; }
  }
  return best;
}
/** The clan carries its hunters down: a whole journey, made while the doors of the hall close. The log that waits in the hangar
 * comes back untouched. Returns null when the hall cannot send anyone. */
export function dropLog(order: ReserveOrder, site: {lat: number; lon: number}, jd: number, deck?: SpaceLog): SpaceLog | null {
  const world = reserveById(order.world); return world && validOrder(order, world) ? carry(world, order.drop, site, jd, goodHour, RESERVE_ID, deck) : null;
}
/** Home is reached at dawn, on a day when the three suns stand open in a triangle. */
function homeHour(from: number, body: StarNode, up: {x: number; y: number; z: number}) {
  const system = starSystem(HOME_ID)!, span = Math.abs(body.spin); let best = from, miss = 9;
  // The year first: how squarely the triangle faces this world.
  let day = from, open = 0; for (let i = 0; i < 160; i++) { const t = from + body.period * i / 240, b = unit(stellarPositions(system, t).get(body.id)!); if (Math.abs(b.x) > open) { open = Math.abs(b.x); day = t; } }
  // Then the first light: the lowest of the three has just left the horizon, and the day is still to come.
  let was = 9;
  for (let i = 0; i < 1300; i++) {
    const t = day + span * i / 640, at = stellarPositions(system, t), b = at.get(body.id)!, highs = system.suns.map(s => dot(rotateBody(unit(sub(at.get(s.id)!, b)), body, t, true), up)), low = Math.min(...highs), m = Math.abs(low - .11) + (low > was ? 0 : 1); was = low; if (m < miss) { miss = m; best = t; } if (m < .004) break;
  }
  return best;
}
/** The shuttle down to the quays of the first city. */
export const homeLog = (site: {lat: number; lon: number}, jd: number) => carry(HOME, HOME.drops[0].id, site, jd, homeHour, HOME_ID);
/** The same journey to the arena: the road of the names, on foot, with the ship left outside the blades. */
export const arenaLog = (site: {lat: number; lon: number}, jd: number) => carry(ARENA, ARENA.drops[0].id, site, jd, arenaHour);
function carry(world: ReserveWorld, drop0: string, site: {lat: number; lon: number}, jd: number, hour: typeof goodHour, home = RESERVE_ID, deck?: SpaceLog): SpaceLog | null {
  const log = newSpace(site);
  if (deck) {
    // A skiff can come back by hand. Put the solar end of the route next
    // to the actual carrier even if it is parked over a different world.
    log.carrier = {...deck.carrier};
    if (deck.carrierBody) log.carrierBody = deck.carrierBody;
    if (deck.charts) log.charts = structuredClone(deck.charts);
  }
  log.reserve = 100; separate(log); log.target = null;
  if (!departSystem(log, home, jd)) return null;
  const f = log.interstellar!; stepStarflight(f, idle, f.leg!.duration);
  if (f.anchor !== world.body) { f.charge = 100; if (!starTarget(f, world.body) || !starCommand(f, 'jump')) return null; stepStarflight(f, idle, f.leg!.duration); }
  f.velocity = {x: 0, y: 0, z: 0}; f.mode = 'coast'; f.warning = '';
  const body = starSystem(home)!.bodies.find(b => b.id === world.body)!, k = countryOf(world.body)!, terrain = makeTerrain(body, undefined, home);
  const drop = world.drops.find(d => d.id === drop0)!.at, q = clearAt(k, drop[0], drop[1]), at = k.point(q.x, q.z), ship = k.point(...world.ship), to = k.point(0, 0);
  f.time = world.skies ? skyHour(f.time, body, world) : hour(f.time, body, k.up);
  log.exo = {...at, body: world.body, heading: rangeTo(at, to, body.radius).bearing, pitch: 0, motion: 0, altitude: 0, floor: terrain.footing(at), phase: 'foot', onFoot: true, ship: {...ship, heading: rangeTo(ship, to, body.radius).bearing}, alert: 0};
  return validSpace(log) ? log : null;
}
/** To a mark of the war map: on foot at the edge of the place, the ship left behind the lines. */
export function warLog(world: {system: string; body: string}, place: {drop: ExoPoint; ship: ExoPoint; site: ExoPoint}, site: {lat: number; lon: number}, jd: number): SpaceLog | null {
  const log = newSpace(site); log.reserve = 100; separate(log); log.target = null;
  if (!departSystem(log, world.system, jd)) return null;
  const f = log.interstellar!; stepStarflight(f, idle, f.leg!.duration);
  if (f.anchor !== world.body) { f.charge = 100; if (!starTarget(f, world.body) || !starCommand(f, 'jump')) return null; stepStarflight(f, idle, f.leg!.duration); }
  f.velocity = {x: 0, y: 0, z: 0}; f.mode = 'coast'; f.warning = '';
  const body = starSystem(world.system)!.bodies.find(b => b.id === world.body)!, terrain = makeTerrain(body, undefined, world.system), {drop, ship} = place, to = place.site;
  f.time = goodHour(f.time, body, surfaceFrame(drop).up, world.system);
  log.exo = {lat: drop.lat, lon: drop.lon, body: world.body, heading: rangeTo(drop, to, body.radius).bearing, pitch: 0, motion: 0, altitude: 0, floor: terrain.footing(drop), phase: 'foot', onFoot: true, ship: {lat: ship.lat, lon: ship.lon, heading: rangeTo(ship, to, body.radius).bearing}, alert: 0};
  return validSpace(log) ? log : null;
}
// A transfer changes the route, never the history of the destination. Keep
// surface changes and the habitat clock on the active log even after a
// reload on the ground, when the transient hangar camera no longer exists.
function traces(to:SpaceLog,from:SpaceLog){
  for(const key of ['derelicts','cityMemory','exoDigs','exoGalleries','biosphere','systemArchive','cuts'] as const){
    if(from[key]===undefined)delete to[key];else Object.assign(to,{[key]:from[key]});
  }
}
export function leaveHall(s: SpeeState, log: SpaceLog, page?:SystemPage) {
  const pilot=log.exo,id=log.interstellar?.systemId;
  if(s.space){
    traces(log,s.space);
    if(s.space.charts?.exchange&&log.charts)log.charts.exchange=s.space.charts.exchange;
  }
  delete log.exo;
  if(!id||!pilot||!openSystem(log,id,validWorks,page))throw new Error('La mémoire de ce monde est indisponible. Le clan reste au hangar.');
  log.exo=pilot;resettleExo(log);
  if(!validSpace(log))throw new Error('La zone de pose de ce monde est indisponible.');
  const kept = {space: s.space, player: s.player, yaw: s.yaw, pitch: s.pitch, siteId: s.siteId, insertion: s.insertion, orbitHeight: s.orbitHeight, location: s.location};
  Object.assign(s, {space: log, phase: 'space', insertion: 'ship', elapsed: 0, fast: false, auto: false, vertical: 0, progress: 0, thrust: 0, vx: 0, vz: 0, third: true, abort: false, cloak: false, thermal: false, tracker: false, walkFrom: -1, pathIndex: 0});
  return kept;
}
export type HallMemory = ReturnType<typeof leaveHall>;
/** Back in the hangar, with whatever waited there. Without memory (the game was reloaded on the ground), the hangar alone. */
export function returnToHall(s: SpeeState, kept?: HallMemory) {
  const active=s.space;
  clearRoom(s);
  if(s.civic){
    if(s.civic.meal?.state.pending){s.civic.meal.state.pending=null;s.civic.meal.revision++;}
    delete s.civic.inside;
  }
  // A return by the clan tender has no manual airlock to collect the rack.
  if(s.racing?.run)endRace(s,'interrupted');
  const carried=s.bay&&activePet(s.bay);
  if(s.bay&&carried)stow(s.bay,carried);
  Object.assign(s, {phase: 'hangar', elapsed: 0, fast: false, auto: false, vertical: 0, progress: 0, thrust: 0, vx: 0, vz: 0, abort: false, cloak: false, thermal: false});
  if (kept) Object.assign(s, kept);
  else {
    delete s.space;
    s.ship = {x: 0, y: 0, z: 0};
    // The local hall position survives the surface log. Recheck it rather
    // than trusting an old profile after the ship has changed.
    const {x,z}=s.player;
    if(atReserveDoor(s.player)&&!hangarBlocked(x,z,expeditionHull(s),s.shipLife))s.player.y=hangarFloor(x,z);
    else {s.player = {x: 0, y: hangarFloor(0, 1), z: 1}; s.yaw = Math.PI; s.pitch = -.1;}
  }
  if(active&&(active.derelicts||active.cityMemory||active.biosphere||active.exoDigs||active.exoGalleries||active.systemArchive||active.cuts||active.charts?.exchange)){
    if(!s.space)s.space={...newSpace(active.carrier),free:false};
    traces(s.space,active);
    if(active.charts?.exchange){
      const charts=s.space.charts??={observations:{},completed:[]};
      charts.exchange=active.charts.exchange;
    }
  }
  if (!s.space) delete s.space;
}
