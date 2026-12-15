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
  'export * from "./app/game/isles/islesBibleSuiteSetsV1";',
  'export * from "./app/game/isles/islesStoryCableCarV2";',
  'export * from "./app/game/isles/islesTransportV1";'].join('\n'), resolveDir: process.cwd(), loader: 'ts'},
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

// ISLES-BIBLE-SUITE, K1: the cable car of Mount Hollow laid on the relief, on portal pylons, between its two stations.
const cableRules = json('islesStoryV2').cableCar;
let k1 = null;
const k1World = A.createArchipelagoWorldV1(source, 900, living, A.islesUndergroundPlacesV1(), {...A.islesBibleGeneratorV1(bible, source.seed, source.tileMeters),
  columns: (bare, at) => (k1 = A.islesStoryCableRouteV2(cableRules, at, bare, source.tileMeters))?.columns ?? []});
k1World.columns();
const k1Tile = (x, z) => k1World.tileAt(Math.floor(x / map.tileMeters), Math.floor(z / map.tileMeters));
const k1Pose = t => A.islesStoryCabinPoseV2(cableRules, {t, direction: 1, dwell: 0, stop: 0, stopUsed: false, seconds: 0}, k1.line);

test('K1 runs from the roof of the park station to the roof of the plateau station, over pylons', () => {
  assert.ok(k1, 'la ligne est posée');
  const r = cableRules.route;
  assert.equal(k1.line.from.y, k1Tile(zoneAt('2.6').x + r.from.platform[0], zoneAt('2.6').z + r.from.platform[1]).height);
  assert.equal(k1Tile(zoneAt('2.6').x + r.from.platform[0], zoneAt('2.6').z + r.from.platform[1]).kind, 'building');
  assert.equal(k1.line.to.y, world.siteAltitude('2.2') + cableRules.to.height, 'quai de la gare basse de la ligne haute');
  assert.ok(k1.pylons.length >= 10, String(k1.pylons.length));
  assert.equal(k1.line.via.length, k1.pylons.length);
  // The pylon the Bible names in the park (2.6-pylone) is the first one.
  assert.ok(Math.hypot(k1.pylons[0].x - zoneAt('2.6').x - r.via[0].at[0], k1.pylons[0].z - zoneAt('2.6').z - r.via[0].at[1]) < 1e-6);
  const legs = [], spans = [k1.line.from, ...k1.line.via, k1.line.to];
  for (let i = 1; i < spans.length; i++) assert.ok(Math.hypot(spans[i].x - spans[i - 1].x, spans[i].z - spans[i - 1].z) <= r.maxSpanMeters + 1e-6);
  for (const p of k1.pylons) for (const leg of p.legs) legs.push([p, leg]);
  // Grounded: every leg is a column of the world from the natural ground up to the top of its pylon.
  for (const [p, leg] of legs) {
    const tile = k1Tile(leg.x, leg.z);
    assert.equal(tile.kind, 'pillar', p.id);
    assert.equal(tile.height, p.top, p.id);
    assert.ok(p.top - leg.ground >= r.pylon.minMeters - 1e-6 && p.top - leg.ground <= r.pylon.maxLegMeters + 1e-6, p.id);
    assert.ok(r.grounds.includes(world.tileAt(Math.floor(leg.x / map.tileMeters), Math.floor(leg.z / map.tileMeters)).kind), p.id + ' sur sol ouvert');
  }
  // Without the columns the world is as before: the generator alone does not stand them.
  const [, leg0] = legs[3];
  assert.notEqual(world.tileAt(Math.floor(leg0.x / map.tileMeters), Math.floor(leg0.z / map.tileMeters)).kind, 'pillar');
});

test('K1: the cabin passes between the legs and keeps its clearance over the ground and the trees', () => {
  const r = cableRules.route, total = A.islesStoryCableLengthV2(k1.line);
  let worst = Infinity;
  for (let s = 0; s <= total; s += 2) {
    const pose = k1Pose(s / total);
    if (Math.hypot(pose.x - k1.line.from.x, pose.z - k1.line.from.z) <= r.stationMeters || Math.hypot(pose.x - k1.line.to.x, pose.z - k1.line.to.z) <= r.stationMeters) continue;
    worst = Math.min(worst, pose.y - Math.max(0, k1Tile(pose.x, pose.z).height));
  }
  // Sampled at the tile, between the samples of the placer: at least 5 m of room everywhere (10 m asked at the samples).
  assert.ok(worst >= 5, 'garde au sol ' + worst);
  for (const p of k1.pylons) {
    const half = cableRules.cabin.width / 2;
    for (const leg of p.legs) {
      const across = Math.abs(-(leg.x - p.x) * Math.sin(Math.atan2(k1.line.to.z - k1.line.from.z, k1.line.to.x - k1.line.from.x)) + (leg.z - p.z) * Math.cos(Math.atan2(k1.line.to.z - k1.line.from.z, k1.line.to.x - k1.line.from.x)));
      assert.ok(across - r.pylon.legHalfMeters > half - 0.5, p.id + ' jambe hors du passage');
    }
  }
  // The fight stops the cabin over the void, far above the ground.
  const stop = k1Pose(cableRules.fight.stopAtFraction);
  assert.ok(stop.y - k1Tile(stop.x, stop.z).height > 40, 'au-dessus du vide');
  // The cable rides at the crossbeam of each pylon, cabin hanging below.
  const pose = k1Pose(0.5), spans = A.islesStoryCableSpansV2(cableRules, k1.line, pose, 30, 10);
  assert.ok(spans.length > 0);
  const hang = cableRules.cabin.height + r.hangerMeters;
  for (let i = 0; i < k1.pylons.length; i++) assert.ok(Math.abs(k1.line.via[i].y + hang + r.pylon.capMeters - k1.pylons[i].top) < 1e-6);
  assert.equal(k1.pieces.length, k1.pylons.length);
});

test('K1: the cabin rolls the laid line station to station, docks and comes back', () => {
  let state = A.createIslesStoryCableCarV2(cableRules), docked = [], last = 0, prev = k1Pose(0);
  const total = A.islesStoryCableLengthV2(k1.line);
  for (let t = 0; t < 2 * (cableRules.dwellSeconds + total / cableRules.speed) + 10; t += 0.5) {
    const out = A.stepIslesStoryCableCarV2(cableRules, state, k1.line, {fight: false}, 0.5);
    state = out.state;
    for (const e of out.events) if (e.type === 'docked') docked.push(e.station);
    const pose = A.islesStoryCabinPoseV2(cableRules, state, k1.line);
    // No jump along the line: at most one step of travel on the ground between two steps.
    assert.ok(Math.hypot(pose.x - prev.x, pose.z - prev.z) <= cableRules.speed * 0.5 + 1e-6);
    prev = pose; last = state.t;
  }
  assert.deepEqual(docked.slice(0, 2), ['to', 'from']);
  assert.ok(last >= 0 && last <= 1);
});

test('K1: every timetable cabin of the living world runs on the laid line, at any distance and any hour', () => {
  const ground = (x, z) => k1Tile(x, z);
  const straight = A.createIslesTransportNetworkV1(living, source, ground);
  const network = A.islesStoryCableNetworkV2(straight, cableRules, k1.line);
  const line = network.lines.find(item => item.id === cableRules.line);
  assert.ok(line && line.vehicles >= 1, 'K1 reste en service');
  // The laid line, every half metre on the ground (cabin floor under the sag of its span).
  const total = A.islesStoryCableLengthV2(k1.line), samples = [];
  for (let i = 0, n = Math.ceil(total / 0.5); i <= n; i++) samples.push(k1Pose(i / n));
  const off = vehicle => { let best = Infinity;
    for (const p of samples) { const d = (p.x - vehicle.x) ** 2 + (p.y - vehicle.y) ** 2 + (p.z - vehicle.z) ** 2; if (d < best) best = d; }
    return Math.sqrt(best); };
  let worst = 0, seen = 0, oldWorst = 0;
  for (let time = 0; time < line.roundSeconds; time += line.roundSeconds / 40) {
    for (const vehicle of A.islesVehiclesAtV1(network, time)) if (vehicle.lineId === cableRules.line) { worst = Math.max(worst, off(vehicle)); seen++; }
    for (const vehicle of A.islesVehiclesAtV1(straight, time)) if (vehicle.lineId === cableRules.line) oldWorst = Math.max(oldWorst, off(vehicle));
  }
  assert.ok(seen >= 40, 'cabines horaires vues');
  assert.ok(worst < 1, 'cabine horaire hors du tracé posé : ' + worst.toFixed(1) + ' m');
  // The timetable alone (straight between the stations) was far off the laid line.
  assert.ok(oldWorst > 50);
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
