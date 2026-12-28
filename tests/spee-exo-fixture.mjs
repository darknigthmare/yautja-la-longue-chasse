// Same in-memory esbuild loader as spee-biosphere.test.mjs; no canvas or browser.
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import assert from 'node:assert/strict';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export {default as tuning} from './data/exoHuntTuning.json';
    export {default as sky} from './data/exoSky.json';
    export * from './exoWeather';
    export * from './exoSky';
    export * from './exoSenses';
    export * from './exoClimate';
    export {ExoClimateSession} from './exoClimateSession';
    export * from './exoEvents';
    export {ExoEventSession} from './exoEventSession';
    export {eventSounds} from './exoEventSounds';
    export * from './exoWrath';
    export * from './exoDay';
    export {ExoWrathSession} from './exoWrathSession';
    export * from './exoBestiary';
    export * from './exoTrophies';
    export * from './exoHuntState';
    export * from './exoHunt';
    export * from './exoGifts';
    export * from './exoHuntSession';
    export * from './exoVision';
    export * from './exoGear';
    export * from './exoGearSession';
    export {default as gearData} from './data/exoGear.json';
    export {default as visionTuning} from './data/exoVisionTuning.json';
    export * from './exoMonsters';
    export * from './exoLeap';
    export * from './exoGadgets';
    export * from './exoTech';
    export {behindShield} from './exoTechRules';
    export * from './exoLaunchers';
    export * from './exoArsenal';
    export * from './exoSecond';
    export * from './exoHandling';
    export {ExoLeapSession} from './exoLeapSession';
    export * from './exoBanned';
    export {ExoBannedSession} from './exoBannedSession';
    export {banishedAt} from './starDuel';
    export * from './exoMounts';
    export {ExoMountSession} from './exoMountSession';
    export * from './exoHounds';
    export * from './exoParty';
    export {ExoPartySession} from './exoPartySession';
    export {PARTNERS} from './yautjaRoster';
    export {ExoHoundSession} from './exoHoundSession';
    export {houndSounds} from './exoHoundSounds';
    export {isHoundCommand, isHuntCommand} from './inputs';
    export {mountSounds} from './exoMountSounds';
    export {STAR_SYSTEMS} from './starCatalog';
    export {ecologyOf, lineages} from './exoLineages';
    export * as rites from './exoRites';
    export * as anchors from './exoAnchors';
    export {HungRope} from './exoRope';
    export {riteMove} from './ExoRiteHands';
    export * from './exoPresence';
    export * from './exoBody';
    export * as canopy from './exoCanopy';
    export {careMoment, careSteps} from './yautjaMedicomp';
    export {HUNTERS} from './yautjaRoster';
    export {gestureAt, gestures} from './yautjaPresence';
    export {stepLength} from './yautjaGait';
    export {landmarkShape} from './ExoLandmarkView';
    export {plantBody} from './exoPlants';
    export {ExoRitesSession} from './exoRitesSession';
    export * from './exoRivals';
    export * from './exoRivalSession';
    export {default as rivalData} from './data/exoRivals.json';
    export * from './exoCalls';
    export * from './exoHonor';
    export * from './exoMandates';
    export * from './exoMandateSession';
    export * as war from './exoWar';
    export * as battle from './exoWarBattle';
    export {ExoWarSession} from './exoWarSession';
    export {warLog} from './reserveDrop';
    export * from './exoRuins';
    export * from './exoRuinSession';
    export * from './biosphere';
    export * from './habitatCells';
    export {makeTerrain, travel, wrap, surfaceFrame, rangeTo} from './exoTerrain';
    export {starSystem, mul} from './starCatalog';
    export {validExo, exoCommand, stepExo} from './exoSurface';
    export {departSystem} from './navigation';
    export {starTarget, starCommand, stepStarflight} from './starflight';
    export {newSpace, separate, validSpace} from './space';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
  footer: {js: '//# sourceURL=spee-exo-fixture.mjs'},
});
export const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
export const tuning = api.tuning;
export const dt = 1 / tuning.clock.hz;
export const jd = 2451000.5;
export const demo = 'sys-c0de2a7b104f';
export function destination(system = demo, kind = 'planet') {
  return {system, body: api.starSystem(system).bodies.find(b => b.kind === kind).id};
}
export const world = destination();
export const site = {lat: 43.72, lon: 7.42};
export const ship = (p, heading = 0) => ({lat: p.lat, lon: p.lon, heading});
export const copy = obj => JSON.parse(JSON.stringify(obj));
export const idle = {forward: 0, right: 0, lift: 0, pitch: 0, yaw: 0, roll: 0, sprint: false};
export const play = ({hunt, log}, input = {}, seconds = dt) => api.stepExoHunt(hunt, log, {jd, ...input}, seconds);
export const animals = log => log.biosphere.regions.flatMap(h => h.animals);
export const eventsOf = (turn, type) => turn.events.filter(e => e.type === type);

// Genuine complete SpaceLog for integration, eviction, excavation and rescue tests.
export function land() {
  const log = api.newSpace(site);
  api.separate(log);
  assert.ok(api.departSystem(log, demo, jd));
  const f = log.interstellar;
  api.stepStarflight(f, idle, f.leg.duration);
  assert.ok(api.starTarget(f, world.body) && api.starCommand(f, 'jump'));
  api.stepStarflight(f, idle, f.leg.duration);
  assert.ok(api.exoCommand(log, 'land'));
  api.stepExo(log, idle, 13);
  assert.ok(api.exoCommand(log, 'interact') && api.exoCommand(log, 'interact'));
  assert.ok(api.validSpace(log));
  return {log, hunt: api.createExoHunt()};
}

// Find independent, deterministic seeds in the actual ranges of initial residents.
export function specimen(w, niche, index = 0, protection = null) {
  const hunter = niche === 'alpha' || niche === 'stalker';
  for (let i = 0; i < 10000; i++) {
    const seed = (hunter ? .001 : .01) + (index * 10000 + i) / 1e10;
    const a = {seed, hunter, rest: protection === 'nursing' ? 125 : 0, age: 80,
      energy: protection === 'helpless' ? .08 : .82};
    if (api.exoNiche(w, a) === niche && api.exoProtection(w, a) === (protection ?? (hunter ? 'worthy' : 'helpless'))) return a;
  }
  throw new Error('Aucun spécimen ' + niche + ' / ' + protection);
}

// Controlled encounter, real geodesic, biome, plots, bounds and resident schema.
export function place(log, niche, options = {}) {
  const e = log.exo, w = {system: log.interstellar.systemId, body: e.body};
  const {radius} = api.exoHuntBody(w);
  const p = api.travel(e, options.bearing ?? e.heading, options.distance ?? 2, radius);
  const pos = api.mul(api.surfaceFrame(p).up, radius);
  const cell = api.regionOf(pos), plot = api.plotIndex(pos);
  const regions = log.biosphere.regions;
  let h = regions.find(r => api.regionKey(r) === api.regionKey(cell));
  if (!h) {
    h = {...w, ...cell, plots: Array(27).fill(null), animals: [], ticks: 0, births: 0, kills: 0, losses: 0, migrations: 0, drills: 0};
    regions.push(h);
  }
  const home = {lat: p.lat, lon: p.lon};
  h.plots[plot] = {...home, food: .9, stress: 0, litter: 0};
  const a = {...specimen(w, niche, options.index, options.protection), ...home, home, plot,
    heading: options.heading ?? Math.PI, stride: 0, activity: 'rest', ...options.edit};
  h.animals.push(a);
  return {h, a, id: api.exoResidentId(h, a.seed)};
}
export function scene(niche, options = {}) {
  const w = options.world ?? world, origin = options.origin ?? site;
  const b = api.exoHuntBody(w), terrain = api.makeTerrain(b);
  const log = {
    interstellar: {systemId: w.system, mode: 'coast', anchor: w.body, target: w.body, charge: 73},
    exo: {...origin, body: w.body, phase: 'foot', onFoot: true, altitude: 0, pitch: 0, motion: 0, heading: 0,
      alert: 0, floor: terrain.sample(origin), ship: ship(api.travel(origin, Math.PI, 25, b.radius))},
    biosphere: {regions: [], fraction: 0},
  };
  const hunt = api.createExoHunt();
  return {log, hunt, ...(niche ? place(log, niche, options) : {})};
}
