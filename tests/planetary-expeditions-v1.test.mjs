import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetarySceneCheckpointV1';
export * from './app/game/systems/planetaryDestinationsV1';
export * from './app/game/systems/planetaryOrbitV1';
export { GALAXY_SYSTEM_REGISTRY } from './app/game/galaxyRegistry';
export { activeHuntSnapshotChecksum } from './app/game/systems/activeHuntSave';
export { huntCustomLevelBindingV1, validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
export { createHuntAuthoredRuntimeV1, stepHuntAuthoredObjectivesV1 } from './app/game/systems/huntAuthoredObjectivesV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T16:00:00.000Z';
const worlds = m.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition');
const BODY = worlds[0].bodyId;
function begin(body = BODY, route = 'low', previous, departure = {}) {
  const result = m.beginPlanetaryExpeditionV1(previous, OWNER, body, route, undefined, departure);
  assert.equal(result.accepted, true, result.message);
  return result.state;
}
function levelFor(state) {
  const a = state.active;
  return m.buildPlanetaryExpeditionLevelV1(a.bodyId, a.routeId, state.bodies[a.bodyId], a.elapsedGameMsAtDeparture, a.surfaceConditionsAtDeparture);
}
function resultFor(state, { outcome = 'success', completed, elapsedSeconds = 120 } = {}) {
  const level = levelFor(state), scene = level.authoredScene;
  return { missionId: level.world.missionId, outcome, elapsedSeconds,
    completedObjectiveIds: completed ?? [...scene.objectives.map(item => item.id), ...(outcome === 'success' ? [scene.extractionObjectiveId] : [])],
    // Domain receives this engine result but never awards these fields.
    honorEarned: 999_999, clanMarksEarned: 999_999, trophyClaim: { invented: true } };
}
function settle(state, options) {
  return m.settlePlanetaryExpeditionV1(state, OWNER, state.active.runId, resultFor(state, options));
}
function observedRuntime(level, completeCount = 0, heldPartial = 0) {
  const done = level.authoredScene.objectives.slice(0, completeCount);
  const heldSeconds = {};
  for (const objective of done) if (objective.action === 'hold') for (const site of objective.sites) heldSeconds[site.id] = site.holdSeconds;
  if (heldPartial) heldSeconds[level.authoredScene.objectives.find(item => item.action === 'hold').sites[0].id] = heldPartial;
  return { completedSiteIds: done.flatMap(item => item.sites.map(site => site.id)), heldSeconds, lastMessage: null };
}
/** An envelope fixture, deliberately not a replacement for the native physics
 * decoder tests: only the fields this domain owns are constructed here. */
function envelopeFixture(state, { elapsed = 20, completeCount = 2, heldPartial = 0 } = {}) {
  const level = levelFor(state), runtime = observedRuntime(level, completeCount, heldPartial);
  const checkpoint = { customLevelV1: m.huntCustomLevelBindingV1(level), elapsed, phase: 'target',
    completedObjectives: level.authoredScene.objectives.slice(0, completeCount).map(item => item.id),
    player: { health: 83, x: 700, y: 460, weaponAmmo: [3, 5] },
    bossMechanics: { missionId: level.world.missionId }, boss: { active: false, alive: false, health: 0 },
    enemies: [], trophyCarried: false, trophyClaim: null, trophyQuality: null, dropShip: null };
  const native = { version: 1, nextCheckpointIndex: 0, checksum: m.activeHuntSnapshotChecksum(JSON.stringify(checkpoint)), checkpoint };
  const snapshot = m.stampPlanetarySceneCheckpointV1(native, state.active, level, runtime);
  assert.ok(snapshot, 'the domain envelope fixture should be accepted');
  assert.equal(native.checkpoint.planetarySceneV1, undefined, 'stamping must not mutate native input');
  return { snapshot, retryCheckpoint: null, elapsed };
}
function recheck(snapshot) { snapshot.checksum = m.activeHuntSnapshotChecksum(JSON.stringify(snapshot.checkpoint)); return snapshot; }
function checkpoint(state, options) {
  const payload = envelopeFixture(state, options);
  const result = m.checkpointPlanetaryExpeditionV1(state, OWNER, state.active.runId, payload);
  assert.equal(result.accepted, true, result.message);
  return { state: result.state, payload };
}

test('40 original reconnaissance destinations expose 80 supported low/high routes across 12 terrain families', () => {
  assert.equal(worlds.length, 40);
  assert.equal(new Set(worlds.map(item => item.surface.terrain)).size, 12);
  let routes = 0;
  for (const world of worlds) {
    const definition = m.planetaryExpeditionDefinitionV1(world.bodyId);
    assert.equal(definition.bodyId, world.bodyId);
    assert.equal(definition.region.name, world.surface.region);
    assert.equal(definition.sites.length, 7);
    assert.equal(new Set(definition.sites.map(item => item.id)).size, 7);
    const low = m.buildPlanetaryExpeditionLevelV1(world.bodyId, 'low');
    const high = m.buildPlanetaryExpeditionLevelV1(world.bodyId, 'high');
    assert.deepEqual(low.world, high.world, 'route changes the task, not the physical identity of the world');
    for (const level of [low, high]) {
      assert.deepEqual(m.validateHuntCustomLevelV1(level), [], `${world.name}: ${JSON.stringify(m.validateHuntCustomLevelV1(level))}`);
      assert.deepEqual(m.buildPlanetaryExpeditionLevelV1(world.bodyId, level.id.endsWith('-high') ? 'high' : 'low'), level);
      assert.equal(level.authoredScene.actors.length, 0, 'a reconnaissance does not invent an Apex prey');
      assert.equal(level.authoredScene.props.length, 4);
      routes++;
    }
  }
  assert.equal(routes, 80);
});

test('historical hunts and orbital-only bodies never alias a reconnaissance host', () => {
  for (const item of m.PLANETARY_DESTINATIONS_V1.filter(item => item.access !== 'survey-expedition')) {
    assert.equal(m.planetaryExpeditionDefinitionV1(item.bodyId), null);
    assert.equal(m.planetaryExpeditionHostV1(item.bodyId), null);
    assert.equal(m.beginPlanetaryExpeditionV1(undefined, OWNER, item.bodyId, 'low').accepted, false);
  }
  for (const route of [null, 'middle', '', 3]) assert.equal(m.buildPlanetaryExpeditionLevelV1(BODY, route), null);
});

test('new and legacy campaigns migrate additively, without simulating an absence', () => {
  const empty = m.normalizePlanetaryExpeditionsV1(undefined, OWNER);
  assert.deepEqual(empty, m.emptyPlanetaryExpeditionsV1(OWNER));
  const old = begin();
  delete old.active.elapsedGameMsAtDeparture;
  delete old.active.surfaceConditionsAtDeparture;
  delete old.active.checkpoint;
  const migrated = m.normalizePlanetaryExpeditionsV1(old, OWNER);
  assert.equal(migrated.active.elapsedGameMsAtDeparture, 0);
  assert.equal(migrated.active.surfaceConditionsAtDeparture, null);
  assert.equal(migrated.active.checkpoint, null);
  assert.equal(migrated.active.runId, old.active.runId);
});

test('foreign, future, malformed, cyclic and accessor-based journals are refused without erasing the original', () => {
  const valid = begin(), invalids = [null, {}, [], { ...valid, version: 2 }, { ...valid, ownerCreatedAt: 'foreign' },
    { ...valid, nextSequence: Infinity }, { ...valid, bodies: { unknown: {} } },
    { ...valid, active: { ...valid.active, routeId: 'sideways' } }, { ...valid, active: { ...valid.active, sequence: 0 } }];
  const half = structuredClone(valid); delete half.active.checkpoint; invalids.push(half);
  const circular = structuredClone(valid); circular.bodies.loop = circular; invalids.push(circular);
  invalids.push(Object.defineProperty({}, 'version', { enumerable: true, get() { throw new Error('must not execute'); } }));
  for (const value of invalids) assert.equal(m.normalizePlanetaryExpeditionsV1(value, OWNER), null);
  assert.equal(valid.active.sequence, 1);
  assert.throws(() => m.emptyPlanetaryExpeditionsV1(' '), RangeError);
});

test('departure retains one immutable light and time sample through duplicate launch and reload', () => {
  const world = worlds[0], system = m.GALAXY_SYSTEM_REGISTRY.find(item => item.id === world.systemId);
  const orbital = m.projectPlanetarySystemV1(system.bodies, 3_600_000).find(item => item.id === world.bodyId);
  const conditions = m.planetarySurfaceConditionsV1(orbital);
  const state = begin(world.bodyId, 'high', undefined, { elapsedGameMsAtDeparture: 3_600_000, surfaceConditionsAtDeparture: conditions });
  const before = structuredClone(state);
  conditions.illumination = -10;
  assert.deepEqual(state, before, 'departure detaches the caller sample');
  const again = m.beginPlanetaryExpeditionV1(state, OWNER, world.bodyId, 'high', undefined, { elapsedGameMsAtDeparture: 7_200_000 });
  assert.equal(again.accepted, true);
  assert.deepEqual(again.state, before);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV1(JSON.parse(JSON.stringify(state)), OWNER), state);
  assert.equal(m.beginPlanetaryExpeditionV1(state, OWNER, world.bodyId, 'low').accepted, false);
  assert.equal(m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low', 'arbitrary-token').accepted, false);
});

test('invalid light samples and nonfinite departure clocks are refused before launch', () => {
  const valid = { localSolarPhase: .5, seasonPhase: 0, solarDeclinationDegrees: 0,
    solarAltitudeDegrees: 90, daylightFraction: .5, illumination: 1, period: 'day', exposureFactor: 1 };
  assert.deepEqual(m.readPlanetarySurfaceConditionsV1(valid), valid);
  for (const bad of [{ ...valid, period: 'night' }, { ...valid, exposureFactor: .25 }, { ...valid, illumination: NaN },
    { ...valid, solarAltitudeDegrees: 91 }, { ...valid, localSolarPhase: -1 }, { ...valid, unexpected: 1 }])
    assert.equal(m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low', undefined, { surfaceConditionsAtDeparture: bad }).accepted, false);
  for (const time of [-1, NaN, Infinity, '0']) assert.equal(m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'low', undefined,
    { elapsedGameMsAtDeparture: time }).accepted, false);
});

test('a different orbital departure changes lighting and local cycles while preserving terrain geometry', () => {
  const world = worlds.find(item => item.surface.terrain === 'storm');
  const day = { localSolarPhase: .5, seasonPhase: 0, solarDeclinationDegrees: 0, solarAltitudeDegrees: 90,
    daylightFraction: .5, illumination: 1, period: 'day', exposureFactor: 1 };
  const night = { ...day, localSolarPhase: 0, solarAltitudeDegrees: -90, illumination: 0, period: 'night', exposureFactor: .25 };
  const dawn = m.buildPlanetaryExpeditionLevelV1(world.bodyId, 'low', undefined, 0, day);
  const dark = m.buildPlanetaryExpeditionLevelV1(world.bodyId, 'low', undefined, 37_000, night);
  assert.deepEqual(dawn.world.platforms, dark.world.platforms);
  assert.deepEqual(dawn.world.climbables, dark.world.climbables);
  assert.equal(dawn.world.width, dark.world.width);
  assert.notDeepEqual(dawn.backdrop.palette, dark.backdrop.palette);
  assert.notEqual(dawn.world.hazards[0].cycle.phaseSeconds, dark.world.hazards[0].cycle.phaseSeconds);
  assert.ok(dawn.world.wind.gustStrength > dark.world.wind.gustStrength);
});

test('actual authored operations require location, standing, prerequisite, observed hold time and the appropriate input', () => {
  const scene = m.buildPlanetaryExpeditionLevelV1(BODY, 'high').authoredScene;
  let runtime = m.createHuntAuthoredRuntimeV1(), completed = new Set();
  const observation = (site, extra = {}) => ({ player: { x: site.x - 25, y: site.y - 110, width: 50, height: 110, grounded: true, health: 100 },
    actors: [], completedObjectiveIds: completed, ...extra });
  function step(site, input = 'tick', dt = .1, extra = {}) {
    const result = m.stepHuntAuthoredObjectivesV1(scene, runtime, observation(site, extra), dt, input);
    runtime = result.runtime;
    result.completedObjectiveIds.forEach(id => completed.add(id));
    return result;
  }
  const [insertion, camp, evidence, landmark, back] = scene.objectives;
  assert.equal(step(evidence.sites[0], 'scan').completedObjectiveIds.length, 0, 'no scan before insertion and camp');
  assert.equal(step({ ...insertion.sites[0], x: insertion.sites[0].x + 1000 }).completedObjectiveIds.length, 0, 'remote reach refused');
  assert.equal(step(insertion.sites[0], 'tick', .1, { paused: true }).completedObjectiveIds.length, 0);
  step(insertion.sites[0]);
  const held = step(camp.sites[0], 'tick', 1000);
  assert.equal(held.runtime.heldSeconds[camp.sites[0].id], .1, 'a long timer jump counts only one bounded observation');
  for (let i = 0; i < 40; i++) step(camp.sites[0]);
  assert.equal(completed.has(camp.id), true);
  assert.equal(step(evidence.sites[0], 'interact').completedObjectiveIds.length, 0);
  step(evidence.sites[0], 'scan'); step(landmark.sites[0], 'scan');
  assert.equal(completed.has(back.id), false);
  step(back.sites[0], 'interact');
  assert.equal(completed.size, 5);
  assert.equal(completed.has(scene.extractionObjectiveId), false, 'operations never stand in for physical embarkation');
});

test('a completed return records knowledge once and awards no historical hunt, honor, currency or trophy', () => {
  const state = begin(), result = settle(state);
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.state.active, null);
  assert.equal(result.state.nextSequence, 2);
  assert.equal(result.state.bodies[BODY].extractions, 1);
  assert.equal(result.state.bodies[BODY].visits, 1);
  assert.deepEqual(result.state.bodies[BODY].completedRouteIds, ['low']);
  assert.equal(result.state.bodies[BODY].discoveredSiteIds.length, 6);
  assert.deepEqual(Object.keys(result.state).sort(), ['active', 'bodies', 'nextSequence', 'ownerCreatedAt', 'settledRunIds', 'version']);
  assert.equal(m.settlePlanetaryExpeditionV1(result.state, OWNER, state.active.runId, resultFor(state)).accepted, false);
});

test('abandonment preserves only completed observations and a second route revisits the same prepared camp', () => {
  const state = begin(), level = levelFor(state);
  const abandoned = settle(state, { outcome: 'abandoned', completed: level.authoredScene.objectives.slice(0, 2).map(item => item.id), elapsedSeconds: 30 });
  assert.equal(abandoned.accepted, true);
  const body = abandoned.state.bodies[BODY];
  assert.equal(body.extractions, 0);
  assert.equal(body.completedRouteIds.length, 0);
  assert.equal(body.discoveredSiteIds.length, 2);
  assert.equal(body.environmentSeconds, 30);
  const resumed = begin(BODY, 'high', abandoned.state), next = levelFor(resumed);
  assert.deepEqual(next.world.platforms, level.world.platforms);
  assert.equal(next.authoredScene.objectives[1].sites[0].holdSeconds, 2, 'known camp must still be checked in person');
  const returned = settle(resumed);
  assert.equal(returned.state.bodies[BODY].visits, 2);
  assert.deepEqual(returned.state.bodies[BODY].completedRouteIds, ['high']);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV1(JSON.parse(JSON.stringify(returned.state)), OWNER), returned.state);
});

test('success without return, foreign host, wrong route, missing prerequisites and instant camp receipts are rejected', () => {
  const state = begin(), level = levelFor(state), valid = resultFor(state), initial = structuredClone(state);
  const invalid = [ { ...valid, missionId: 'does-not-exist' }, { ...valid, elapsedSeconds: -1 }, { ...valid, elapsedSeconds: 1 },
    { ...valid, outcome: 'success', completedObjectiveIds: [] }, { ...valid, outcome: 'abandoned' },
    { ...valid, completedObjectiveIds: [level.authoredScene.objectives[2].id] },
    { ...valid, completedObjectiveIds: m.buildPlanetaryExpeditionLevelV1(BODY, 'high').authoredScene.objectives.map(item => item.id) },
    { ...valid, completedObjectiveIds: [...valid.completedObjectiveIds, valid.completedObjectiveIds[0]] } ];
  for (const result of invalid) assert.equal(m.settlePlanetaryExpeditionV1(state, OWNER, state.active.runId, result).accepted, false);
  assert.deepEqual(state, initial);
});

test('native snapshots preserve player state, actual authored operations and partial hold across JSON reload', () => {
  const state = begin(BODY, 'high'), { state: saved, payload } = checkpoint(state, { completeCount: 1, heldPartial: 1.7 });
  assert.equal(saved.bodies[BODY], undefined, 'checkpoint does not settle a visit');
  const loaded = m.normalizePlanetaryExpeditionsV1(JSON.parse(JSON.stringify(saved)), OWNER);
  assert.ok(loaded);
  assert.deepEqual(loaded, saved);
  assert.deepEqual(loaded.active.checkpoint.snapshot.checkpoint.player, { health: 83, x: 700, y: 460, weaponAmmo: [3, 5] });
  const runtime = m.planetarySceneRuntimeFromCheckpointV1(loaded.active.checkpoint.snapshot, loaded.active, levelFor(loaded));
  assert.equal(Object.values(runtime.heldSeconds)[0], 1.7);
  runtime.completedSiteIds.length = 0;
  payload.snapshot.checkpoint.player.health = 1;
  assert.equal(saved.active.checkpoint.snapshot.checkpoint.player.health, 83, 'accepted state detaches its caller');
  assert.equal(saved.active.checkpoint.snapshot.checkpoint.planetarySceneV1.authoredRuntime.completedSiteIds.length, 1);
});

test('foreign identity, route, terrain fingerprint, corrupt checksum and authored progress disagreement reject restore', () => {
  const state = begin(), level = levelFor(state), payload = envelopeFixture(state);
  const valid = payload.snapshot;
  const edits = [ s => s.checkpoint.planetarySceneV1.runId += '0', s => s.checkpoint.planetarySceneV1.routeId = 'high',
    s => s.checkpoint.customLevelV1.fingerprint = 'wrong', s => s.checkpoint.planetarySceneV1.authoredRuntime.completedSiteIds.pop(),
    s => s.checkpoint.planetarySceneV1.authoredRuntime.heldSeconds = {}, s => s.checkpoint.completedObjectives.push('invented'),
    s => s.checkpoint.trophyCarried = true, s => s.checkpoint.player.health = 0, s => s.checkpoint.phase = 'finished',
    s => s.checkpoint.enemies.push({ id: 'foreign-enemy' }), s => s.checkpoint.planetarySceneV1.unexpected = 1 ];
  for (const edit of edits) {
    const snapshot = structuredClone(valid); edit(snapshot); recheck(snapshot);
    assert.equal(m.planetarySceneCheckpointEnvelopeValidV1(snapshot, state.active, level), false);
    assert.equal(m.checkpointPlanetaryExpeditionV1(state, OWNER, state.active.runId, { ...payload, snapshot }).accepted, false);
  }
  const corrupt = structuredClone(valid); corrupt.checkpoint.player.health = 84;
  assert.equal(m.planetarySceneCheckpointEnvelopeValidV1(corrupt, state.active, level), false);
  const changedLevel = structuredClone(level); changedLevel.world.platforms[0].x += 10;
  assert.equal(m.planetarySceneCheckpointEnvelopeValidV1(valid, state.active, changedLevel), false);
});

test('stale snapshots and regressed observations cannot overwrite a more advanced saved position', () => {
  const state = begin(), old = envelopeFixture(state, { elapsed: 10, completeCount: 1 });
  const { state: saved } = checkpoint(state, { elapsed: 20, completeCount: 2 });
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, saved.active.runId, old).accepted, false);
  const rewind = envelopeFixture(state, { elapsed: 25, completeCount: 1 });
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, saved.active.runId, rewind).accepted, false);
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, 'other-run', saved.active.checkpoint).accepted, false);
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, saved.active.runId, saved.active.checkpoint).accepted, true, 'same checkpoint is idempotent');
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, saved.active.runId, { ...saved.active.checkpoint, retryCheckpoint: {} }).accepted, false);
  assert.equal(m.checkpointPlanetaryExpeditionV1(saved, OWNER, saved.active.runId, { ...saved.active.checkpoint, elapsed: 21 }).accepted, false);
});

test('return cannot precede saved elapsed time or erase observations already checkpointed', () => {
  const { state } = checkpoint(begin(), { elapsed: 45, completeCount: 3 });
  assert.equal(settle(state, { elapsedSeconds: 44 }).accepted, false);
  assert.equal(settle(state, { outcome: 'failed', completed: levelFor(state).authoredScene.objectives.slice(0, 2).map(item => item.id) }).accepted, false);
  assert.equal(settle(state, { outcome: 'failed', completed: levelFor(state).authoredScene.objectives.slice(0, 3).map(item => item.id) }).accepted, true);
});

test('bounded receipt history remains replay-safe after more than 64 returns', () => {
  let state;
  let first;
  for (let i = 0; i < 70; i++) {
    const active = begin(BODY, i % 2 ? 'high' : 'low', state);
    first ??= { runId: active.active.runId, result: resultFor(active) };
    const received = settle(active);
    assert.equal(received.accepted, true, received.message);
    state = received.state;
  }
  assert.equal(state.settledRunIds.length, 64);
  assert.equal(state.nextSequence, 71);
  assert.equal(state.bodies[BODY].extractions, 70);
  const next = begin(BODY, 'low', state);
  assert.equal(m.settlePlanetaryExpeditionV1(next, OWNER, first.runId, first.result).accepted, false);
  const foreign = structuredClone(state); foreign.settledRunIds[0] = foreign.settledRunIds[0].replace(/^px-[^-]+-/, 'px-foreign-');
  assert.equal(m.normalizePlanetaryExpeditionsV1(foreign, OWNER), null);
});

test('all 40 body ledgers remain independent after both approaches and exact JSON roundtrip', () => {
  let state;
  for (const world of worlds) for (const route of ['low', 'high']) {
    const active = begin(world.bodyId, route, state), result = settle(active);
    assert.equal(result.accepted, true, `${world.name}: ${result.message}`);
    state = result.state;
  }
  assert.equal(Object.keys(state.bodies).length, 40);
  for (const world of worlds) {
    const body = state.bodies[world.bodyId];
    assert.deepEqual(body.completedRouteIds, ['low', 'high']);
    assert.equal(body.discoveredSiteIds.length, 7);
    assert.equal(body.extractions, 2);
  }
  assert.deepEqual(m.normalizePlanetaryExpeditionsV1(JSON.parse(JSON.stringify(state)), OWNER), state);
});
