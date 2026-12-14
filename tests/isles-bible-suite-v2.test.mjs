// ISLES-BIBLE-SUITE-2: the three courses that had lost their relief (cable car, wheel of Ashgrove, stadium roof of the
// Twins) run again over generated volumes, and their fine decor (islesBibleSuiteSetsV1) is built and filtered by distance.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: [
  'export * from "./app/game/isles/islesArchipelagoGenV1";',
  'export * from "./app/game/isles/islesBibleWorldZonesV1";',
  'export * from "./app/game/isles/islesBibleWorldLifeV1";',
  'export * from "./app/game/isles/islesUndergroundRegistryV1";',
  'export * from "./app/game/isles/islesMapV1";',
  'export * from "./app/game/isles/islesBibleSuiteTrialsV1";',
  'export * from "./app/game/isles/islesBibleSuiteSetsV1";'].join('\n'), resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync(`app/game/data/${name}.json`, 'utf8'));
const nihon = json('islesBibleWorldNihonV1');
const source = A.islesBibleSourceWithNihonV1(json('islesArchipelagoV1'), nihon);
const living = A.islesBibleLivingWithLifeV1(A.islesBibleLivingWithNihonV1(json('islesLivingWorldV1'), nihon), json('islesBibleWorldLifeV1'));
const bible = A.islesBibleWorldWithNihonV1(json('islesBibleWorldV1'), nihon);
const world = A.createArchipelagoWorldV1(source, 900, living, A.islesUndergroundPlacesV1(), A.islesBibleGeneratorV1(bible, source.seed, source.tileMeters));
const {map} = world;
const zoneAt = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const surfaceAt = (x, z) => A.heightAtV1(map, ...A.tileAtV1(map, x, z));
const kindAt = (x, z) => A.kindAtV1(map, ...A.tileAtV1(map, x, z));
const T = A.ISLES_SUITE_TRIALS_V1;
const rings = id => A.islesSuiteTrialRingsV1(T.trials.find(t => t.id === id), zoneAt, surfaceAt);

test('the cable car climbs from its lower station over four pylons to its upper station', () => {
  const r = rings('telepherique-de-hollowpine'), base = world.siteAltitude('2.2');
  assert.deepEqual(r.map(ring => Math.round(ring.y - 1.5 - base)), [6, 12, 18, 24, 30, 36]);
  for (const ring of r.slice(1, 5)) assert.equal(kindAt(ring.x, ring.z), 'pillar');
  assert.ok(A.islesSuiteTrialLengthV1(T.trials.find(t => t.id === 'telepherique-de-hollowpine'), r).ascent >= 30);
});

test('the wheel of Ashgrove ends on its highest nacelle, 40 m up, after two lower ones', () => {
  const r = rings('grande-roue-d-ashgrove');
  assert.deepEqual(r.slice(-3).map(ring => surfaceAt(ring.x, ring.z)), [31, 37.5, 40]);
  for (const ring of r.slice(-3)) assert.equal(kindAt(ring.x, ring.z), 'pillar');
});

test('the course of the Twins runs on the roof band (33 m) and the floodlight masts (48 m)', () => {
  const r = rings('tribunes-des-jumelles');
  assert.deepEqual(r.map(ring => surfaceAt(ring.x, ring.z)), [33, 48, 33, 48, 33, 48, 33]);
  const t = T.trials.find(x => x.id === 'tribunes-des-jumelles');
  assert.ok(r.every(ring => ring.y > t.failBelow));
});

test('the decor of the sets is built once and drawn only near the hunter', () => {
  const rules = json('islesBibleSuiteSetsV1');
  const pieces = A.islesSuiteSetPiecesV1(rules, zoneAt, surfaceAt);
  const wheel = rules.wheels[0];
  assert.equal(pieces.filter(p => p.id.startsWith(wheel.id + '#rim')).length, wheel.spokes);
  assert.equal(pieces.filter(p => p.id.startsWith('jumelles-mats#')).length, 4);
  assert.ok(pieces.some(p => p.id.startsWith('hollow-ligne-haute#1:')));
  for (const p of pieces) assert.ok(p.size.every(Number.isFinite) && Number.isFinite(p.x + p.y + p.z + p.facing + p.pitch), p.id);
  // The highest point of the rim sits at the top nacelle column (hub + radius over the ground).
  const top = Math.max(...pieces.filter(p => p.id.startsWith(wheel.id + '#rim')).map(p => p.y));
  assert.ok(top > 38 && top <= 40.5, String(top));
  const c = zoneAt('1N.4'), near = [];
  A.islesSuiteSetNearV1(pieces, {x: c.x - 190, z: c.z - 131}, rules.drawMeters, near, p => p.id);
  assert.ok(near.length > 0 && near.every(id => id.startsWith(wheel.id)));
  const far = []; A.islesSuiteSetNearV1(pieces, {x: 0, z: 0}, rules.drawMeters, far, p => p.id);
  assert.equal(far.length, 0);
});

test('the per-frame filter stays cheap', () => {
  const pieces = A.islesSuiteSetPiecesV1(json('islesBibleSuiteSetsV1'), zoneAt, surfaceAt), c = zoneAt('2.2'), out = [];
  const t0 = performance.now();
  for (let i = 0; i < 1000; i++) { out.length = 0; A.islesSuiteSetNearV1(pieces, {x: c.x - 100, z: c.z + 60}, 260, out, p => p); }
  const perFrame = (performance.now() - t0) / 1000;
  assert.ok(perFrame < 0.2, perFrame + ' ms');
});

const F = await import('data:text/javascript;base64,' + Buffer.from((await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteFeelV1";',
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'})).outputFiles[0].text).toString('base64'));
const feel = json('islesBibleSuiteFeelV1');

test('the shake: a blow or an explosion shakes the eye, scaled by the setting; at 0 nothing at all', () => {
  let s = F.createIslesSuiteShakeV1();
  assert.equal(F.islesSuiteShakeOffsetV1(s, feel, 1, 1), null);
  const off = F.islesSuiteShakeImpactV1(s, feel, 30, 100, 0);
  assert.equal(off.trauma, 0);
  assert.equal(F.islesSuiteShakeExplosionV1(s, feel, 'lava', 0, 0).trauma, 0);
  s = F.islesSuiteShakeImpactV1(s, feel, 30, 100, 1);
  assert.ok(s.trauma > 0.5);
  const full = F.islesSuiteShakeOffsetV1(s, feel, 0.3, 1), half = F.islesSuiteShakeOffsetV1(s, feel, 0.3, 0.5);
  assert.ok(full && half && Math.abs(half.x * 2 - full.x) < 1e-9);
  assert.equal(F.islesSuiteShakeOffsetV1(s, feel, 0.3, 0), null);
  const far = F.islesSuiteShakeExplosionV1(F.createIslesSuiteShakeV1(), feel, 'vehicle', feel.explosionReach + 1, 1);
  assert.equal(far.trauma, 0);
  assert.ok(F.islesSuiteShakeExplosionV1(F.createIslesSuiteShakeV1(), feel, 'vehicle', 10, 1).trauma > 0);
  for (let i = 0; i < 20; i++) s = F.stepIslesSuiteShakeV1(s, feel, 0.1);
  assert.equal(s.trauma, 0);
  assert.equal(F.islesSuiteShakeOffsetV1(s, feel, 2, 1), null);
});

test('the colour-blind ramp is a five-stop thermal ramp, none in standard', () => {
  assert.equal(F.islesSuiteThermalRampV1('standard'), null);
  for (const mode of ['protanopie', 'deuteranopie', 'tritanopie', 'monochrome']) {
    const ramp = F.islesSuiteThermalRampV1(mode);
    assert.equal(ramp.length, 15, mode);
    assert.ok(ramp.every(v => v >= 0 && v <= 1), mode);
  }
});

test('the ramp is wired to the thermal shaders only, no more filter on the whole canvas', () => {
  const mode = readFileSync('app/game/IslesModeV1.tsx', 'utf8'), scene = readFileSync('app/game/isles/islesSceneV1.ts', 'utf8');
  assert.ok(!mode.includes('filter: "url(#isles-suite-thermal-'));
  assert.match(mode, /thermalRamp: suiteRamp/);
  assert.match(mode, /suite && vision === "thermal" \? islesSuiteThermalRampV1/);
  assert.match(scene, /uIslesThermalRampOn > 0\.5 && uIslesVision > 0\.5 && uIslesVision < 1\.5/);
});

const R = await import('data:text/javascript;base64,' + Buffer.from((await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteRoomV1"; export {ISLES_SUITE_EVENTS_V1} from "./app/game/isles/islesBibleSuiteEventsV1"; export * from "./app/game/isles/islesBibleSuiteHostV1"; export * from "./app/game/isles/islesRealtimeV1";',
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'})).outputFiles[0].text).toString('base64'));

test('in a room the host shares trials, events and siege; a guest merges trials and follows the rest', () => {
  const ctx = {worldSeed: 7, zones: {}};
  let host = R.createIslesBibleSuiteV1(null, ctx), guest = R.createIslesBibleSuiteV1(null, ctx);
  const ev = R.ISLES_SUITE_EVENTS_V1.list[0];
  host = {...R.startIslesBibleSuiteSiegeV1(host, {hunters: 2}), events: [{event: ev, from: 100, to: 104}],
    trials: {unlocked: ['toits-de-calder'], best: {'toits-de-calder': 50}, medals: {'toits-de-calder': ['or']}}};
  host.siege = {...host.siege, stage: 2, lightsCut: ['digue-1'], guardsDown: 3};
  guest = {...guest, trials: {unlocked: ['canyons-de-redmesa'], best: {'canyons-de-redmesa': 70}, medals: {'canyons-de-redmesa': ['bronze'], 'toits-de-calder': ['argent']}}};
  const snap = R.islesBibleSuiteRoomSnapV1(host);
  // Through the channel's own check, as it travels.
  const parsed = R.islesRealtimeParseV1('bibleSuite', JSON.parse(JSON.stringify({from: 'host', snap})));
  assert.equal(parsed.type, 'bibleSuite');
  const after = R.applyIslesBibleSuiteRoomSnapV1(guest, parsed.snap, {hunters: 2});
  assert.deepEqual(after.trials.unlocked.sort(), ['canyons-de-redmesa', 'toits-de-calder']);
  assert.deepEqual(after.trials.best, {'canyons-de-redmesa': 70});
  assert.deepEqual(after.trials.medals['toits-de-calder'].sort(), ['argent', 'or']);
  assert.deepEqual(after.roomEvents.map(a => a.event.id), [ev.id]);
  assert.equal(after.eventsHour, -1);
  assert.equal(after.siege.stage, 2);
  assert.deepEqual(after.siege.lightsCut, ['digue-1']);
  assert.equal(guest.siege, null);
});

test('a wrong snapshot is refused by the channel', () => {
  const ok = R.islesBibleSuiteRoomSnapV1(R.createIslesBibleSuiteV1(null, {worldSeed: 1, zones: {}}));
  assert.ok(R.parseIslesBibleSuiteRoomSnapV1(ok));
  assert.equal(R.parseIslesBibleSuiteRoomSnapV1({...ok, trials: {unlocked: ['inconnue'], medals: {}}}), null);
  assert.equal(R.parseIslesBibleSuiteRoomSnapV1({...ok, events: [{id: 'nope', from: 0, to: 1}]}), null);
  assert.equal(R.parseIslesBibleSuiteRoomSnapV1({...ok, trials: {unlocked: [], medals: {'toits-de-calder': ['platine']}}}), null);
  assert.equal(R.islesRealtimeParseV1('bibleSuite', {from: 'h', snap: ok, extra: 1}), null);
});
