import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({
  stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: `
    export * from './worldMemory'; export {ExoMissionSession} from './exoMissionSession'; export {missionOffers, reportMission} from './exoMissions'; export * from './worldKeeper'; export * from './worldShelf'; export {ExoCampSession} from './exoCampSession'; export {ExoGearSession} from './exoGearSession';
    export {ExoRitesSession} from './exoRitesSession'; export {exoHuntBody} from './exoBestiary'; export {makeTerrain, travel} from './exoTerrain'; export {raiseCamp, strikeCamp} from './exoCamp';
    export {stepBiosphere, validBiosphere, foundHabitat} from './biosphere'; export {regionKey} from './habitatCells'; export {starSystem} from './starCatalog'; export {frontierId} from './frontier'; export {validGalleries} from './exoGalleries';
    export {exoResidentId} from './exoTrophies'; export {validExoHuntState, newExoHuntState} from './exoHuntState';
  `}, bundle: true, format: 'esm', platform: 'node', write: false,
});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'));
const {WorldKeeper, memoryShelf, exoHuntBody, makeTerrain, travel, stepBiosphere, validBiosphere, foundHabitat, regionKey, starSystem, passTime, validWorldRecord, worldId} = api;

const jd = 2461000.5, minute = 1 / 1440, empty = {takes: []};
/** Living worlds of the endless galaxy, never seen by any catalogue. */
const worldsOf = n => {
  const out = [];
  for (let i = 1; out.length < n; i++) {
    const system = 'sys-' + (0x1234567 * i).toString(16).padStart(12, '0');
    const body = starSystem(system)?.bodies.find(b => (b.kind === 'planet' || b.kind === 'moon') && exoHuntBody({system, body: b.id}));
    if (body) out.push({system, body: body.id});
  }
  return out;
};
const [A, B] = worldsOf(2), site = {lat: 12, lon: 30};
const store = () => { let raw = null; return {getItem: () => raw, setItem: (k, t) => { raw = t; }}; };
const onFoot = (w, at = site) => ({body: w.body, ...at, heading: 0, pitch: 0, altitude: 0, floor: 0, motion: 0, alert: 0, phase: 'foot', onFoot: true, ship: {...travel(at, 1, 12, exoHuntBody(w).radius), heading: 0}});
const landed = (w, log = {}, at) => Object.assign(log, {interstellar: {systemId: w.system, time: 0}, exo: onFoot(w, at)});
function crew(shelf = memoryShelf()) {
  const camps = new api.ExoCampSession(new api.ExoGearSession(store()), store()), rites = new api.ExoRitesSession(store()), missions = new api.ExoMissionSession(new api.ExoGearSession(store()), store());
  const keeper = new WorldKeeper(camps, missions, shelf);
  const step = (log, at, hunt = empty) => keeper.step(log, at, hunt, rites);
  return {camps, rites, missions, keeper, shelf, step, save: (log, at, hunt = empty) => keeper.persist(log, at, hunt, rites),
    /** The hunter goes down: the shelf answers between two steps. */
    async land(w, log, at) { landed(w, log); step(log, at); await keeper.settled(); step(log, at); },
    async leave(log, at) { delete log.exo; step(log, at); await keeper.settled(); }};
}
const herd = h => h.animals.map(a => a.seed).sort();

test('the crater of an errand stays on its world once the errand is told, cold and still in the way', async () => {
  const c = crew(), log = {}, offer = api.missionOffers(c.missions.register).find(o => o.kind === 'wreck'), W = {system: offer.system, body: offer.body}, at = {...site, heading: .4};
  c.missions.register = {version: 1, done: [], active: {...offer, jd, site: at, step: 'report', found: 0, takes: 0}};
  await c.land(W, log, jd);
  assert.equal(c.missions.scene(log).old, false);
  await c.leave(log, jd + minute);
  c.missions.register = api.reportMission(c.missions.register, jd + 1);
  assert.equal(c.missions.register.active, null);
  await c.land(A, log, jd + 1); assert.equal(c.missions.scene(log), null, 'nothing of it elsewhere'); await c.leave(log, jd + 1 + minute);
  await c.land(W, log, jd + 9);
  const seen = c.missions.scene(log);
  assert.ok(seen.old && seen.erased); assert.deepEqual(seen.site, at);
  assert.equal(c.missions.readout(log), null, 'no order comes with it');
  await c.leave(log, jd + 9 + minute);
  assert.ok(validWorldRecord(await c.shelf.read(worldId(W)), W));
  assert.equal(validWorldRecord({...await c.shelf.read(worldId(W)), sites: [{...offer, jd, site: null, step: 'find', found: 0, takes: 0}]}, W), false);
});

test('a hole, a shelter and a body are found again on a world of the endless galaxy', async () => {
  const c = crew(), log = {};
  await c.land(A, log, jd);
  log.exoDigs = [{...site, ...A, depth: 4}];
  c.camps.register = api.raiseCamp(c.camps.register, A, {...site, heading: 1}, jd);
  c.rites.register = {...c.rites.register, bodies: [{id: 'corps', ...A, ...site, niche: 'alpha', tick: 3, done: ['mark'], high: 0}]};
  await c.leave(log, jd + 5 * minute);

  // Elsewhere, another shelter goes up and the log of the ground is cleared.
  await c.land(B, log, jd + 1);
  c.camps.register = api.raiseCamp(c.camps.register, B, {...site, heading: 2}, jd + 1);
  c.rites.register = {...c.rites.register, bodies: []};
  log.exoDigs = [];
  await c.leave(log, jd + 1.1);
  assert.equal(c.keeper.takeWord(), null, 'neither world was known');

  await c.land(A, log, jd + 30);
  assert.deepEqual(log.exoDigs, [{...site, ...A, depth: 4}]);
  assert.equal(c.camps.register.camp.heading, 1);
  assert.deepEqual(c.rites.register.bodies.map(b => b.id), ['corps']);
  assert.match(c.keeper.takeWord().text, /^Monde connu · Dernier passage il y a 29 jours · Abri debout · 1 forage$/);
  await c.leave(log, jd + 31);
  await c.land(B, log, jd + 32);
  assert.equal(c.camps.register.camp.heading, 2, 'each world keeps its own shelter');
  assert.equal(c.keeper.heads.length, 2);
  assert.equal(c.keeper.heads.find(h => h.body === A.body).stays, 2);
});

test('a folded shelter does not stand up again after a reload', async () => {
  const c = crew(), log = {};
  await c.land(A, log, jd);
  c.camps.register = api.raiseCamp(c.camps.register, A, {...site, heading: 1}, jd);
  c.save(log, jd + minute); await c.keeper.settled();
  c.camps.register = api.strikeCamp(c.camps.register);
  c.save(log, jd + minute + 1e-6); await c.keeper.settled();
  const again = crew(c.shelf);
  await again.land(A, log, jd + 2 * minute);
  assert.equal(again.camps.register.camp, null);
  assert.equal(again.keeper.takeWord(), null, 'a reload is not a visit');
  again.save(log, jd + 1); await again.keeper.settled();
  assert.equal(again.keeper.heads[0].stays, 1);
});

test('a herd that was thinned stays thin when the hunter walks back, and fills up again with time', async () => {
  const c = crew(), log = {};
  await c.land(A, log, jd);
  stepBiosphere(log, .25);
  const h = log.biosphere.regions.find(r => r.animals.length > 6), key = regionKey(h), whole = h.animals.length;
  assert.ok(h, 'a populated region');
  h.animals.splice(1); h.plots.find(Boolean).food = .01;
  const left = herd(h);
  c.step(log, jd);
  await c.leave(log, jd + minute);
  // Another world takes the eight places of the log.
  await c.land(B, log, jd + 2 * minute); stepBiosphere(log, .25); c.step(log, jd + 2 * minute);
  log.biosphere = {regions: [], fraction: 0};
  await c.leave(log, jd + 3 * minute);

  const soon = structuredClone(log), d = crew(c.shelf);
  await d.land(A, soon, jd + minute + 5 / 86400);
  stepBiosphere(soon, .125);
  assert.deepEqual(herd(soon.biosphere.regions.find(r => regionKey(r) === key)), left, 'the very same survivors');
  assert.ok(validBiosphere(soon.biosphere));

  const late = structuredClone(log), l = crew(c.shelf);
  await l.land(A, late, jd + 40);
  const back = late.biosphere.regions.find(r => regionKey(r) === key);
  assert.ok(back.animals.length > whole * .7, back.animals.length + ' / ' + whole);
  assert.ok(back.births > 0 && validBiosphere(late.biosphere));
});

test('time away is computed at once, always the same way, and stays valid whatever its length', () => {
  const body = exoHuntBody(A), terrain = makeTerrain(body), log = landed(A, {});
  stepBiosphere(log, 1);
  for (const h of log.biosphere.regions) for (const days of [1e-5, .002, .01, 1, 400, 36500]) {
    const once = passTime(h, days, terrain);
    assert.deepEqual(once, passTime(h, days, terrain));
    assert.ok(validBiosphere({fraction: 0, regions: [once]}), days + ' days');
    assert.ok(once.animals.length <= Math.max(h.animals.length, foundHabitat(h, body, A.system, terrain).animals.length));
  }
});

test('a region left behind on the same world is put away before the log forgets it', async () => {
  const c = crew(), log = {};
  await c.land(A, log, jd);
  stepBiosphere(log, .25); c.step(log, jd);
  const first = log.biosphere.regions.map(regionKey), radius = exoHuntBody(A).radius;
  let at = site, t = jd;
  for (let i = 0; i < 6; i++) {
    at = travel(at, 1, 700, radius); Object.assign(log.exo, {lat: at.lat, lon: at.lon}); t += minute;
    c.step(log, t); stepBiosphere(log, .25); c.step(log, t);
  }
  assert.ok(first.some(k => !log.biosphere.regions.some(r => regionKey(r) === k)), 'the window moved on');
  const ticks = log.biosphere.regions.length;
  assert.ok(ticks <= 8);
  Object.assign(log.exo, site); c.step(log, t + minute);
  const seen = log.biosphere.regions.filter(r => first.includes(regionKey(r)));
  assert.ok(seen.length && seen.every(r => r.ticks > 2), 'they come back with their age');
});

test('digging has a limit per world and none for the universe', async () => {
  const c = crew(), log = {}, worlds = worldsOf(12);
  let t = jd;
  for (const w of worlds) {
    await c.land(w, log, t += 1);
    log.exoDigs = [...log.exoDigs ?? [], ...Array.from({length: 30}, (_, i) => ({...travel(site, i, 40 + i * 9, exoHuntBody(w).radius), ...w, depth: 2}))].map(({lat, lon, system, body, depth}) => ({lat, lon, system, body, depth}));
    assert.ok(log.exoDigs.length <= 128, String(log.exoDigs.length));
    await c.leave(log, t += .1);
  }
  for (const w of worlds) {
    await c.land(w, log, t += 1);
    assert.equal(log.exoDigs.filter(d => d.body === w.body).length, 30);
    await c.leave(log, t += .1);
  }
  assert.ok(JSON.stringify(log.exoDigs).length < 16000, 'the save stays light');
});

test('a shelf that fails loses nothing of the log and overwrites nothing', async () => {
  const broken = {read: async () => { throw new Error('refus'); }, write: async () => { throw new Error('refus'); }, heads: async () => { throw new Error('refus'); }};
  const c = crew(broken), log = {exoDigs: Array.from({length: 100}, (_, i) => ({lat: i / 100, lon: 1, ...B, depth: 2}))};
  await c.land(A, log, jd); c.save(log, jd + 1); await c.keeper.settled();
  assert.equal(log.exoDigs.length, 100);
  assert.match(c.keeper.warning, /non enregistrée/);
});

test('a damaged or later record is kept as it is', async () => {
  for (const spoil of [r => ({...r, version: 2}), r => ({...r, extra: 1}), r => ({...r, digs: [{lat: 0, lon: 0, ...B, depth: 2}]}), r => ({...r, camp: {lat: 0}}), r => ({...r, habitats: [{jd, habitat: {}}]}), () => 'texte']) {
    const rows = new Map(), c = crew(memoryShelf(rows)), log = {};
    await c.land(A, log, jd); await c.leave(log, jd + 1);
    const row = rows.get(worldId(A)); assert.ok(validWorldRecord(row.record, A));
    row.record = spoil(row.record); const before = structuredClone(row.record);
    await c.land(A, log, jd + 2); await c.leave(log, jd + 3);
    assert.deepEqual(rows.get(worldId(A)).record, before);
    await c.land(A, log, jd + 4);
    assert.match(c.keeper.warning, /illisible/);
  }
});

test('one world is read on arrival, whatever the number of worlds visited', async () => {
  let reads = 0;
  const rows = new Map(), base = memoryShelf(rows), c = crew({...base, read: id => { reads++; return base.read(id); }}), log = {};
  let t = jd;
  for (const w of worldsOf(60)) { await c.land(w, log, t += 1); await c.leave(log, t += .1); }
  assert.equal(reads, 60); assert.equal(rows.size, 60); assert.equal(c.keeper.heads.length, 60);
  const later = crew(base); await later.keeper.settled();
  assert.equal(later.keeper.heads.length, 60, 'the log of worlds comes back after a reload');
  assert.ok(later.keeper.heads.every(h => h.name && h.place));
});
