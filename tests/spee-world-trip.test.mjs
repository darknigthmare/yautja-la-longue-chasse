import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export * from './app/game/spee/simulation';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { SOLID_IDS, WORLD_SITES, profile } from './app/game/spee/worlds';
    export { allowedInsertion } from './app/game/spee/spaceflight';
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const {
  act, allowedInsertion, canInteract, chooseSite, createSpeeState, createTerrain, cruising,
  EVA_CAPACITY, isSpeeState, neutral, profile, scanReady, SOLID_IDS, step, target, trajectory, WORLD_SITES,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const still = neutral();
const forward = { ...still, forward: 1 };
const siteOf = id => WORLD_SITES.find(site => site.bodyId === id);

// Only choose the mission and send game inputs. At each transition check
// that the save validator accepts the actual state and its JSON round trip.
function mission(site, mode, terrain) {
  const s = createSpeeState(), manifest = structuredClone(s.manifest);
  s.insertion = mode;
  assert(chooseSite(s, site));
  const label = site.bodyId + '/' + mode + ' ';
  function check(phase) {
    const where = label + 't=' + s.time.toFixed(2) + ' s in ' + s.phase;
    assert.equal(s.phase, phase, where + ' expected ' + phase);
    assert.deepEqual(s.manifest, manifest);
    assert.equal(s.insertion, mode);
    assert.equal(s.siteId, site.id);
    assert(isSpeeState(s), 'Invalid state at ' + where);
    const copy = JSON.parse(JSON.stringify(s));
    assert(isSpeeState(copy), 'Invalid checkpoint at ' + where);
    Object.assign(s, copy);
  }
  function press(action, phase) {
    act(s, action, terrain);
    check(phase);
  }
  function run(ticks, controls = still) {
    for (let i = 0; i < ticks; i++) step(s, controls, terrain);
  }
  function next(phase) {
    const before = s.phase;
    for (let i = 0; i < 3600 && s.phase === before; i++) run(1);
    check(phase);
  }
  function guide() {
    press('guide', 'foot');
    for (let i = 0; i < 1800 && s.auto; i++) run(1);
    assert(!s.auto, label + 'guidance blocked at sample ' + s.samples);
    run(60); // let the suit settle on a descending slope
    check('foot');
    assert(canInteract(s, terrain), label + 'target out of reach at sample ' + s.samples);
  }
  function launch() {
    check('hangar');
    run(240, forward);
    press('interact', 'cockpit');
    press('interact', 'orbit');
    assert.equal(s.location, 'earth');
    press('interact', 'transfer');
    assert.equal(cruising(s).destination, site.bodyId);
    run(180);
    check('transfer');
    assert(s.progress > 0 && s.progress < 1);
  }
  return { s, check, press, run, next, guide, launch };
}

function survey(site, mode, terrain) {
  const { s, check, press, run, next, guide, launch } = mission(site, mode, terrain);
  launch();
  next('orbit');
  assert.equal(s.location, site.bodyId);
  assert.equal(s.ship.y, profile(site.bodyId).orbit);
  press('interact', 'descent');
  run(90);
  check('descent');
  assert(trajectory(s)?.vertical < 0);
  if (mode === 'ship') {
    next('flight');
    press('interact', 'landing');
    next('landed');
    press('interact', 'disembark');
    next('foot');
  } else {
    next('release');
    press('interact', 'fall');
    run(15);
    check('fall');
    if (mode === 'pod') { next('opening'); next('disembark'); }
    next('foot');
    assert(Math.abs(s.ship.y - s.zone.y - 90) < .001, site.bodyId + ' escort fell behind the payload');
  }
  assert(s.visited && !s.observed);
  press('mask', 'foot');
  assert(s.mask, 'A sealed EVA mask is required');
  assert.equal(terrain.samples.length, 3);
  for (const [index, sample] of terrain.samples.entries()) {
    assert.deepEqual(target(s, terrain), sample);
    guide();
    assert(scanReady(s, terrain));
    press('interact', 'foot');
    assert.equal(s.samples, index + 1);
    assert.equal(s.scan, (index + 1) / 3);
    assert.equal(s.observed, index === 2);
    assert.deepEqual(s.reports, []);
  }
  assert(s.supply < EVA_CAPACITY && s.supply > 0);
  guide();
  if (mode === 'drop') press('interact', 'recall');
  else {
    press('interact', 'board');
    next(mode === 'ship' ? 'landed' : 'recall');
  }
  if (mode === 'ship') press('interact', 'ascent');
  else {
    const calledAt = s.time;
    next('winch');
    assert(s.time - calledAt < 12, 'Recovery took longer than the 90 m approach');
    next('ascent');
  }
  next('orbit');
  press('interact', 'transfer');
  assert.equal(cruising(s).destination, 'earth');
  next('docking');
  assert.equal(s.location, 'earth');
  next('hangar');
  assert.deepEqual(s.reports, []);
  run(220, forward);
  press('interact', 'hangar');
  press('interact', 'hangar');
  assert.deepEqual(s.reports, [site.id + '/survey']);
  assert.equal(s.supply, EVA_CAPACITY);
  assert.equal(s.samples, 0);
  assert(!s.observed && !s.visited);
}

for (const id of SOLID_IDS) {
  const site = siteOf(id);
  let terrain;
  for (const mode of ['ship', 'pod', 'drop']) {
    if (allowedInsertion(id, mode)) continue;
    test(id + ' · ' + mode + ' · Earth to surface, three guided samples, extraction and one report', () => {
      terrain ??= createTerrain(site);
      survey(site, mode, terrain);
    });
  }
}

test('X diverts the transfer at its current position and returns without mission credit', () => {
  for (const id of SOLID_IDS) {
    const { s, press, check, run, next, launch } = mission(siteOf(id), 'ship');
    launch();
    const before = cruising(s).position, time = s.physical;
    press('back', 'transfer');
    const after = cruising(s);
    assert.equal(after.destination, 'earth');
    assert(s.abort && s.diversion > 0 && s.progress === 0);
    assert(Math.hypot(before.x - after.position.x, before.y - after.position.y, before.z - after.position.z) < .01);
    run(60);
    check('transfer');
    const progress = s.progress;
    press('back', 'transfer');
    assert.equal(s.progress, progress);
    next('orbit');
    assert(s.physical > time && !s.abort && !s.visited);
    assert.equal(s.location, 'earth');
    assert.deepEqual(s.reports, []);
  }
});

test('A partial sample record survives a diverted homeward leg and is credited only at debrief', () => {
  const site = siteOf('moon'), terrain = createTerrain(site);
  const { s, press, run, next, guide, launch } = mission(site, 'ship', terrain);
  launch();
  next('orbit');
  press('interact', 'descent');
  next('flight');
  press('interact', 'landing');
  next('landed');
  press('interact', 'disembark');
  next('foot');
  const ramp = { ...s.player };
  guide();
  press('interact', 'foot');
  assert.equal(s.samples, 1);
  for (let i = 0; i < 500 && Math.hypot(s.player.x - ramp.x, s.player.z - ramp.z) > .5; i++) {
    run(1, { ...still, forward: -1 });
  }
  run(30);
  press('interact', 'board');
  next('landed');
  press('back', 'ascent');
  next('orbit');
  press('interact', 'transfer');
  run(150);
  press('back', 'transfer');
  next('orbit');
  assert.equal(s.location, 'moon');
  assert(s.visited && !s.observed && s.samples === 1);
  assert.deepEqual(s.reports, []);
  press('interact', 'transfer');
  next('docking');
  next('hangar');
  run(220, forward);
  press('interact', 'hangar');
  assert.deepEqual(s.reports, [site.id + '/partial1']);
  assert.equal(s.samples, 0);
});

test('An exhausted EVA reserve keeps return guidance active and prevents further collection', () => {
  const site = siteOf('moon'), terrain = createTerrain(site);
  const { s, press, run, next, guide, launch } = mission(site, 'ship', terrain);
  launch();
  next('orbit');
  press('interact', 'descent');
  next('flight');
  press('interact', 'landing');
  next('landed');
  press('interact', 'disembark');
  next('foot');
  const ramp = { ...s.player };
  guide();
  assert(scanReady(s, terrain));
  s.supply = .5;
  press('thermal', 'foot');
  press('cloak', 'foot');
  assert(s.thermal && s.cloak);
  run(60);
  assert.equal(s.supply, 0);
  press('thermal', 'foot');
  press('cloak', 'foot');
  assert(!s.thermal && !s.cloak && s.mask);
  assert(!scanReady(s, terrain));
  press('interact', 'foot');
  assert.equal(s.samples, 0);
  assert.deepEqual(target(s, terrain), ramp);
  guide();
  press('interact', 'board');
  next('landed');
  press('back', 'ascent');
  next('orbit');
  press('interact', 'transfer');
  next('docking');
  next('hangar');
  run(220, forward);
  press('interact', 'hangar');
  assert.deepEqual(s.reports, [site.id + '/withdraw']);
  assert.equal(s.supply, EVA_CAPACITY);
});
