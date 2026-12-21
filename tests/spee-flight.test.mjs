import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: `
      export * from './app/game/spee/simulation';
      export { createTerrain, ledge } from './app/game/spee/terrainModel';
      export { atlasSite, planetarySite, surfaceSite, resolveSite } from './app/game/spee/places';
      export { surfaceHeight } from './app/game/spee/planetSurface';
      export { enuToGeo, VERDANT } from './app/game/spee/geo';
    `,
    resolveDir: fileURLToPath(new URL('../', import.meta.url)),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const {
  VERDANT, atlasSite, planetarySite, surfaceHeight, enuToGeo, surfaceSite, resolveSite, createTerrain, ledge, act, canInteract, createSpeeState, isSpeeState,
  localTerrain, message, neutral, scanReady, siteFor, step,
} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const ground = createTerrain(VERDANT);
const forward = { forward: 1 };

// QA-020. Run the same 60 Hz inputs on a continuous session and one reloaded
// at each checkpoint. All movement and transitions use actual player inputs.
function journey() {
  const s = createSpeeState();
  const manifest = structuredClone(s.manifest);
  let resumed = createSpeeState();
  function check(phase) {
    assert.equal(s.phase, phase);
    assert.deepEqual(s.manifest, manifest);
    resumed = JSON.parse(JSON.stringify(resumed));
    assert.ok(isSpeeState(resumed), 'Rejected checkpoint in ' + phase + ' at ' + s.time + ' s');
    assert.deepEqual(resumed, s);
  }
  function press(action, phase = s.phase) {
    act(s, action, ground);
    act(resumed, action, ground);
    check(phase);
  }
  function run(ticks, input = {}, ready = true) {
    const controls = { ...neutral(), ...input };
    for (let i = 0; i < ticks; i++) {
      step(s, controls, ready ? ground : undefined);
      step(resumed, controls, ready ? ground : undefined);
    }
  }
  function waitFor(phase) {
    const before = s.phase;
    for (let i = 0; i < 1800 && s.phase === before; i++) run(1);
    check(phase);
  }
  check('hangar');
  assert.equal(siteFor(s), VERDANT);
  return { s, check, press, run, waitFor };
}

function launch({ s, check, press, run, waitFor }) {
  press('interact', 'hangar');
  run(240, forward);
  check('hangar');
  assert.ok(s.player.y > 0, 'Reached the raised cockpit via the ramp');
  press('interact', 'cockpit');
  press('interact', 'launch');
  waitFor('descent');
  assert.ok(s.ship.y >= 100_000);
}

function disembark({ s, press, waitFor }) {
  press('interact', 'landing');
  waitFor('landed');
  assert.equal(s.ship.y, ground.height(s.ship.x, s.ship.z));
  assert.equal(s.visited, true);
  press('interact', 'disembark'); waitFor('foot');
  assert.equal(s.player.y, ground.floor(s.player.x, s.player.z));
}

function returnToCarrier({ s, press, run, waitFor }, observed) {
  const previous = [...s.reports];
  assert.equal(s.observed, observed);
  press('interact', 'board'); waitFor('landed');
  assert.equal(s.thermal || s.cloak, false);
  press(observed ? 'interact' : 'back', 'ascent');
  waitFor('orbit');
  press('interact', 'docking');
  waitFor('hangar');
  press('interact', 'hangar');
  assert.deepEqual(s.reports, previous);
  assert.equal(s.visited, true);
  run(220, forward);
  const receipt = VERDANT.id + (observed ? '/survey' : '/withdraw');
  press('interact', 'hangar');
  press('interact', 'hangar');
  assert.deepEqual(s.reports, [...new Set([...previous, receipt])]);
  assert.equal(s.visited || s.observed, false);
  assert.equal(s.scan, 0);
}

test('QA-015 · the side lane cannot be used to enter the cockpit through a wing', () => {
  const { s, run, press } = journey();
  run(60, forward); // Clear the debrief stations first.
  run(90, { right: 1 });
  run(180, forward);
  assert.ok(s.player.x > 5 && s.player.z < 1.6);
  assert.equal(canInteract(s, ground), false);
  press('interact', 'hangar');
});

test('QA-014/016 · wait for collisions, brake, refuse an obstructed pad and abort a landing', () => {
  const trip = journey();
  const { s, check, press, run, waitFor } = trip;
  launch(trip);
  run(900, {}, false);
  check('descent');
  const holding = s.ship.y;
  run(60, {}, false);
  assert.equal(s.ship.y, holding);
  assert.equal(localTerrain(s), false);
  waitFor('flight');
  assert.equal(localTerrain(s), true);
  assert.ok(s.ship.y < holding);
  run(60, forward);
  const refusal = ground.landing(s.ship.x, s.ship.z);
  assert.ok(refusal);
  assert.equal(message(s, ground), refusal);
  assert.equal(canInteract(s, ground), false);
  press('interact', 'flight');
  assert.equal(s.visited, false);
  press('guide');
  run(120);
  assert.equal(s.auto, false);
  assert.equal(canInteract(s, ground), true);
  press('interact', 'landing');
  // The lander first accelerates from a hover. Sample the braking section.
  run(165);
  const start = s.ship.y;
  run(45);
  const midway = s.ship.y;
  run(45);
  assert.ok(start > midway && midway > s.ship.y && s.ship.y > 0);
  assert.ok(start - midway > midway - s.ship.y, 'Approach slows before touchdown');
  press('back', 'flight');
  assert.equal(s.visited, false);
  disembark(trip);
});

test('A sustained vertical climb can be saved and releasing thrust slows the ship', () => {
  const trip = journey();
  const { s, run, check, waitFor } = trip;
  launch(trip);
  waitFor('flight');
  const start = s.ship.y;
  run(90, { lift: 1 });
  const speed = s.vertical;
  assert.ok(speed > 0 && s.ship.y > start);
  check('flight');
  run(60);
  assert.ok(s.vertical >= 0 && s.vertical < speed);
  check('flight');
});

test('Manual right input follows the cockpit view, overrides guidance and permits withdrawal', () => {
  const trip = journey();
  const { s, run, press, waitFor } = trip;
  launch(trip);
  waitFor('flight');
  press('guide');
  run(30, { right: 1 });
  assert.equal(s.auto, false);
  assert.ok(s.ship.x * Math.cos(s.yaw) + s.ship.z * Math.sin(s.yaw) > 0);
  press('back', 'ascent');
  waitFor('orbit');
  press('back', 'docking');
  waitFor('hangar');
  assert.equal(s.visited, false);
  assert.deepEqual(s.reports, []);
});

test('QA-017–020 · survey Verdant, return in the original ship and submit a single report', () => {
  const trip = journey();
  const { s, run, press, check, waitFor } = trip;
  launch(trip);
  waitFor('flight');
  disembark(trip);
  press('thermal');
  press('cloak');
  run(240, forward);
  const stop = s.player.z;
  run(15, forward);
  assert.ok(stop < ledge.z && stop > ledge.z - 1);
  assert.equal(s.player.z, stop);
  assert.equal(scanReady(s, ground), false, 'Out of range');
  press('interact');
  assert.equal(s.observed, false);
  press('jump');
  run(14);
  check('foot');
  assert.ok(s.player.y > ledge.height && s.vertical > 0);
  run(9, forward);
  run(90);
  check('foot');
  assert.equal(s.vertical, 0);
  assert.equal(s.player.y, ledge.height);
  run(86, forward);
  assert.equal(s.player.y, 0);
  assert.equal(scanReady(s, ground), true);
  press('turn');
  assert.equal(scanReady(s, ground), false, 'Facing away');
  press('turn');
  run(86, { right: -1 });
  assert.equal(ground.visible({ ...s.player, y: s.player.y + 1.7 }, s.time), false);
  assert.equal(scanReady(s, ground), false, 'Opaque shelter wall');
  const third = s.third;
  press('view');
  assert.equal(s.third, !third);
  press('interact');
  assert.equal(s.observed, false);
  assert.ok(s.thermal && s.cloak && s.charge < 100);
  run(86, { right: 1 });
  assert.equal(scanReady(s, ground), true);
  press('interact');
  assert.equal(s.observed, true);
  assert.equal(s.scan, 1);
  assert.deepEqual(s.reports, []);
  press('turn');
  run(140, forward);
  press('jump');
  run(200, forward);
  returnToCarrier(trip, true);
  assert.deepEqual(s.reports, [VERDANT.id + '/survey']);
  assert.equal(isSpeeState({ ...s, reports: [...s.reports, ...s.reports] }), false);
});

test('QA-018/019 · withdrawing twice never awards a survey or a duplicate receipt', () => {
  const trip = journey();
  const { s, waitFor, press } = trip;
  for (let i = 0; i < 2; i++) {
    launch(trip);
    press('fast');
    waitFor('flight');
    disembark(trip);
    returnToCarrier(trip, false);
    assert.deepEqual(s.reports, [VERDANT.id + '/withdraw']);
  }
});

test('QA-020 · invalid landing, collision and ownership data are refused on resume', () => {
  const trip = journey();
  const { s, check, waitFor } = trip;
  launch(trip);
  waitFor('flight');
  disembark(trip);
  assert.equal(isSpeeState({ ...s, manifest: { ...s.manifest, hull: 'skiff-02' } }), false);
  assert.equal(isSpeeState({ ...s, ship: { ...s.ship, y: s.ship.y - 1 } }), false);
  assert.equal(isSpeeState({ ...s, player: { x: ledge.x, y: 0, z: ledge.z } }), false);
  assert.equal(isSpeeState({ ...s, mask: false, thermal: true }), false);
  assert.equal(isSpeeState({ ...s, charge: 0, cloak: true }), false);
  check('foot');
});

test('QA-028/031 · removing the mask disables thermal vision and depleted equipment stays off', () => {
  const trip = journey();
  const { s, run, check, press, waitFor } = trip;
  launch(trip);
  waitFor('flight');
  disembark(trip);
  press('thermal');
  assert.equal(s.thermal, true);
  press('mask');
  assert.equal(s.thermal, false);
  press('thermal');
  assert.equal(s.thermal, false);
  press('mask');
  press('thermal');
  press('cloak');
  for (let i = 0; i < 2400 && s.charge > 0; i++) run(1);
  check('foot');
  assert.equal(s.charge, 0);
  press('thermal');
  press('cloak');
  assert.equal(s.thermal || s.cloak, false);
  run(4200);
  assert.equal(s.charge, 100);
  assert.equal(s.thermal || s.cloak, false);
  check('foot');
});

test('Free coordinates use the land mask, round trip by ID and preserve the landing after reload', () => {
  const site=surfaceSite({lat:48.85661,lon:2.35222,altitude:0});
  assert.equal(site.id,'wgs84@48.85661,2.35222');
  assert.deepEqual(resolveSite(site.id),site);
  assert.equal(surfaceSite({lat:0,lon:-35,altitude:0}),undefined);
  assert.equal(surfaceSite({lat:91,lon:1,altitude:0}),undefined);
  const s=createSpeeState();
  for (const id of ['wgs84@91,3','wgs84@0,-35','wgs84@48,NaN','wgs84@48.0,2','wgs84@48,2,1']) {
    assert.equal(isSpeeState({...s,siteId:id}),false);
  }
  s.siteId=site.id;
  const terrain=createTerrain(site);
  for(let i=0;i<240;i++)step(s,{...neutral(),forward:1});
  for(let i=0;i<2;i++)act(s,'interact',terrain);
  for(let i=0;i<500&&s.phase==='launch';i++)step(s,neutral(),terrain);
  for(let i=0;i<1000&&s.phase==='descent';i++)step(s,neutral(),terrain);
  act(s,'interact',terrain);
  for(let i=0;i<600&&s.phase==='landing';i++)step(s,neutral(),terrain);
  assert.equal(s.phase,'landed');
  assert.ok(isSpeeState(JSON.parse(JSON.stringify(s))));
  assert.equal(siteFor(s).lat,48.85661);
  assert.ok(isSpeeState({...s,reports:[site.id+'/withdraw']}));
  assert.equal(isSpeeState({...s,reports:[site.id+'/fake']}),false);
});

test('Sahara insertion keeps planetary ground and habitat, with separate identifiers for previous GPS saves',()=>{
  const p={lat:24.3,lon:9.5,altitude:0};
  const old=surfaceSite(p),site=planetarySite(p);
  assert.equal(old.id,'wgs84@24.3,9.5');
  assert.equal(old.biome,'grass');
  assert.equal(site.biome,'desert');
  assert.equal(site.id,old.id+'~8');
  assert.deepEqual(atlasSite(p),site);
  assert.equal(atlasSite({lat:46.45,lon:6.53,altitude:0}),undefined);
  assert.equal(atlasSite({lat:48.85661,lon:2.35222,altitude:0}).id,'wgs84@48.85661,2.35222');
  assert.equal(resolveSite(old.id+'~7').biome,'desert');
  assert.equal(planetarySite({lat:46.45,lon:6.53,altitude:0}),undefined);
  assert.equal(surfaceSite({lat:46.45,lon:6.53,altitude:0}),undefined);
  assert.equal(resolveSite('wgs84@46.45,6.53~8'),undefined);
  assert.ok(resolveSite('wgs84@46.45,6.53~7'));
  assert.equal(planetarySite({...p,lat:0,lon:0}),undefined);
  assert.equal(resolveSite('wgs84@0,0~7'),undefined);
  assert.equal(resolveSite('wgs84@24.3,9.5~7~7'),undefined);
  const terrain=createTerrain(site);
  const h=surfaceHeight(p.lat,p.lon);
  assert.equal(terrain.elevation.originMSL,h);
  assert.equal(terrain.elevation.resolutionM,9300);
  for(const [x,z] of [[120,-100],[-200,132],[56,28]]) {
    const at=enuToGeo({east:x,north:-z,up:0},p);
    assert.ok(Math.abs(terrain.height(x,z)+h-surfaceHeight(at.lat,at.lon))<.001);
  }
  const s=createSpeeState();s.siteId=site.id;
  for(let i=0;i<240;i++)step(s,{...neutral(),forward:1});
  for(let i=0;i<2;i++)act(s,'interact',terrain);
  for(let i=0;i<500&&s.phase==='launch';i++)step(s,neutral(),terrain);
  for(let i=0;i<1000&&s.phase==='descent';i++)step(s,neutral(),terrain);
  act(s,'interact',terrain);
  for(let i=0;i<600&&s.phase==='landing';i++)step(s,neutral(),terrain);
  assert.equal(s.phase,'landed');
  act(s,'interact',terrain);
  for(let i=0;i<240&&s.phase==='disembark';i++)step(s,neutral(),terrain);
  assert.equal(s.phase,'foot');
  for(let i=0;i<80;i++)planetarySite({...p,lon:9.5+i*.1});
  const restored=JSON.parse(JSON.stringify(s));
  assert.ok(isSpeeState(restored));
  assert.deepEqual(siteFor(restored),site);
  assert.deepEqual(resolveSite(old.id),old);
});

test('Flight transfers retain urban data, coastal holes, and the land at the dateline and South Pole',()=>{
  const port={lat:43.73514,lon:7.42207,altitude:0};
  assert.deepEqual(planetarySite(port),surfaceSite(port));
  assert.equal(planetarySite({...port,lat:43.7317,lon:7.43}),undefined);
  const pole=planetarySite({...port,lat:-90});
  assert.equal(pole.biome,'ice');
  assert.equal(pole.lon,0);
  for(const lat of [-16.84,68.8,71.2]){
    const site=planetarySite({lat,lon:180,altitude:0});
    assert.equal(site.lon,-180);
    assert.deepEqual(resolveSite(site.id),site);
  }
});
