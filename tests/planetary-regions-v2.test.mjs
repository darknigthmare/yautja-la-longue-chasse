import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = await build({ stdin: { resolveDir: root, contents: `
export * from './app/game/systems/planetaryExpeditionV2';
export * from './app/game/systems/planetaryRegionsV2';
export * from './app/game/systems/planetaryExpeditionV1';
export * from './app/game/systems/planetarySceneCheckpointV1';
export * from './app/game/systems/planetaryDestinationsV1';
export { activeHuntSnapshotChecksum } from './app/game/systems/activeHuntSave';
export { huntCustomLevelBindingV1, validateHuntCustomLevelV1 } from './app/game/systems/huntCustomLevelV1';
` }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-10T16:00:00.000Z';
const worlds = m.PLANETARY_DESTINATIONS_V1.filter(item => item.access === 'survey-expedition');
const BODY = worlds[0].bodyId;
const clone = value => JSON.parse(JSON.stringify(value));
function begin(previous, { bodyId = BODY, index = 1, routeId = 'low', ...extra } = {}, departure = {}) {
  const command = { bodyId, regionId: `${bodyId}-region-${index}`, routeId, ...extra };
  const next = m.beginPlanetaryExpeditionV2(previous, OWNER, command, departure);
  assert.equal(next.accepted, true, next.message);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(previous, next.state, OWNER), true, 'real departure passes the save write guard');
  assert.deepEqual(m.normalizePlanetaryExpeditionsV2(clone(next.state), OWNER), next.state);
  return next.state;
}
const levelFor = state => m.buildPlanetaryExpeditionLevelV2(state.active);
function resultFor(state, { outcome = 'success', completed, elapsedSeconds = 120 } = {}) {
  const level = levelFor(state), scene = level.authoredScene;
  return { missionId: level.world.missionId, outcome, elapsedSeconds,
    completedObjectiveIds: completed ?? [...scene.objectives.map(item => item.id), ...(outcome === 'success' ? [scene.extractionObjectiveId] : [])],
    honorEarned: 999_999, clanMarksEarned: 999_999, trophyClaim: { invented: true } };
}
function settle(state, options) {
  const result = m.settlePlanetaryExpeditionV2(state, OWNER, state.active.runId, resultFor(state, options));
  assert.equal(result.accepted, true, result.message);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(state, result.state, OWNER), true, 'real return passes the save write guard');
  assert.deepEqual(m.normalizePlanetaryExpeditionsV2(clone(result.state), OWNER), result.state);
  return result.state;
}
/** Domain envelope only. Full native physics, inputs and restore are exercised
 * separately in planetary-native-regions-v2.test.mjs. */
function envelopeFixture(state, { elapsed = 20, completeCount = 2, heldPartial = 0 } = {}) {
  const level = levelFor(state), done = level.authoredScene.objectives.slice(0, completeCount), heldSeconds = {};
  for (const objective of done) if (objective.action === 'hold') for (const site of objective.sites) heldSeconds[site.id] = site.holdSeconds;
  if (heldPartial) heldSeconds[level.authoredScene.objectives.find(item => item.action === 'hold').sites[0].id] = heldPartial;
  const runtime = { completedSiteIds: done.flatMap(item => item.sites.map(site => site.id)), heldSeconds, lastMessage: null };
  const checkpoint = { customLevelV1: m.huntCustomLevelBindingV1(level), elapsed, phase: 'target',
    completedObjectives: done.map(item => item.id), player: { health: 83, x: 700, y: 460, weaponAmmo: [3, 5] },
    bossMechanics: { missionId: level.world.missionId }, boss: { active: false, alive: false, health: 0 },
    enemies: [], trophyCarried: false, trophyClaim: null, trophyQuality: null, dropShip: null };
  const native = { version: 1, nextCheckpointIndex: 0, checksum: m.activeHuntSnapshotChecksum(JSON.stringify(checkpoint)), checkpoint };
  const snapshot = m.stampPlanetarySceneCheckpointV1(native, state.active, level, runtime);
  assert.ok(snapshot, 'a regional envelope fixture binds to its own scene');
  assert.equal(native.checkpoint.planetarySceneV1, undefined);
  return { snapshot, retryCheckpoint: null, elapsed };
}
function checkpoint(state, options) {
  const payload = envelopeFixture(state, options);
  const receipt = m.checkpointPlanetaryExpeditionV2(state, OWNER, state.active.runId, payload);
  assert.equal(receipt.accepted, true, receipt.message);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(state, receipt.state, OWNER), true);
  assert.deepEqual(m.normalizePlanetaryExpeditionsV2(clone(receipt.state), OWNER), receipt.state);
  return { state: receipt.state, payload };
}
function rejectReturn(state, result) {
  assert.equal(m.settlePlanetaryExpeditionV2(state, OWNER, state.active.runId, result).accepted, false);
}

test('40 worlds expose 120 distinct regions and 240 validated physical approaches, with exterior return from 40 roofed interiors', () => {
  assert.equal(worlds.length, 40);
  const ids = new Set(); let approaches = 0;
  for (const world of worlds) {
    const regions = m.planetaryRegionsV2(world.bodyId);
    assert.equal(regions.length, 3); assert.equal(regions[0].name, world.surface.region);
    let state;
    let firstLow;
    for (const region of regions) {
      assert.equal(ids.has(region.id), false); ids.add(region.id);
      const lowState = begin(state, { bodyId: world.bodyId, index: region.index });
      const low = levelFor(lowState);
      state = settle(lowState);
      const highState = begin(state, { bodyId: world.bodyId, index: region.index, routeId: 'high' });
      const high = levelFor(highState);
      assert.notDeepEqual(low.world.platforms, high.world.platforms);
      assert.equal(low.world.climbables.length, 0); assert.equal(high.world.climbables.length, 2);
      if (region.index === 1) firstLow = low;
      if (region.index === 2) assert.notDeepEqual(low.world.platforms.map(p => [p.width, p.y]), firstLow.world.platforms.map(p => [p.width, p.y]), 'surface 2 changes shapes, not merely names and horizontal origin');
      for (const level of [low, high]) {
        assert.deepEqual(m.validateHuntCustomLevelV1(level), [], `${region.id}: ${JSON.stringify(m.validateHuntCustomLevelV1(level))}`);
        assert.equal(level.world.pits?.length ?? 0, 0, 'no pit is a transition');
        assert.equal(level.authoredScene.actors.length, 0);
        assert.ok(level.world.hazards.length > 0, 'regional traversals retain local hazards');
        const scene = level.authoredScene;
        if (region.kind === 'interior') {
          const roof = level.world.platforms.find(p => p.id.endsWith('-roof'));
          const entry = scene.objectives.find(o => o.id.endsWith('-entry'));
          const exit = scene.objectives.find(o => o.id.endsWith('-exit'));
          assert.equal(roof.collision, 'solid'); assert.ok(roof.width > 2000);
          assert.equal(roof.x + roof.width, level.world.width, 'the far end cannot expose an unpaired sky opening');
          assert.ok(level.world.spawn.x < roof.x); assert.ok(level.world.extraction.x < roof.x);
          assert.equal(entry.sites[0].id, region.entranceSiteId); assert.equal(exit.sites[0].id, region.returnThresholdSiteId);
          assert.equal(entry.sites[0].x, exit.sites[0].x); assert.equal(entry.sites[0].y, exit.sites[0].y);
          assert.ok(entry.sites[0].x < roof.x);
          assert.equal(level.backdrop.variant, 'natural-cavern');
          assert.deepEqual([level.backdrop.cavernSpan.x, level.backdrop.cavernSpan.width], [roof.x, roof.width]);
          assert.equal(level.backdrop.cavernFamily, world.surface.terrain);
          assert.equal(level.world.wind.gustStrength, 0);
          const ledge = level.world.platforms.find(p => p.id.endsWith('-evidence-ledge'));
          if (ledge) assert.ok(ledge.y - roof.y - roof.height >= 124);
        } else assert.equal(scene.objectives.some(o => o.id.endsWith('-entry')), false);
        approaches++;
      }
      state = settle(highState);
    }
    assert.deepEqual(m.planetaryLogisticsV2(state, world.bodyId), { earned: 3, established: 0, reserved: 0, available: 3, capacity: 3 });
  }
  assert.equal(ids.size, 120); assert.equal(approaches, 240);
});

test('historical hunts, orbital bodies and unknown regions cannot become regional expeditions', () => {
  for (const item of m.PLANETARY_DESTINATIONS_V1.filter(item => item.access !== 'survey-expedition')) {
    assert.deepEqual(m.planetaryRegionsV2(item.bodyId), []);
    assert.equal(m.beginPlanetaryExpeditionV2(undefined, OWNER, { bodyId: item.bodyId, regionId: `${item.bodyId}-region-1`, routeId: 'low' }).accepted, false);
  }
  for (const regionId of [`${BODY}-region-0`, `${BODY}-region-4`, 'some-cave', null])
    assert.equal(m.beginPlanetaryExpeditionV2(undefined, OWNER, { bodyId: BODY, regionId, routeId: 'low' }).accepted, false);
});

test('an active V1 keeps its exact scene and checkpoint contract; only a closed V1 journal migrates, without retroactive kits', () => {
  const old = m.beginPlanetaryExpeditionV1(undefined, OWNER, BODY, 'high').state;
  const exact = clone(old), level = m.buildPlanetaryExpeditionLevelV1(BODY, 'high');
  assert.equal(m.normalizePlanetaryExpeditionsV2(old, OWNER), null);
  assert.equal(m.beginPlanetaryExpeditionV2(old, OWNER, { bodyId: BODY, regionId: `${BODY}-region-1`, routeId: 'low' }).accepted, false);
  assert.deepEqual(old, exact); assert.deepEqual(m.normalizePlanetaryExpeditionsV1(old, OWNER), exact);
  const prior = m.settlePlanetaryExpeditionV1(old, OWNER, old.active.runId, { missionId: level.world.missionId, outcome: 'success', elapsedSeconds: 120,
    completedObjectiveIds: [...level.authoredScene.objectives.map(o => o.id), level.authoredScene.extractionObjectiveId] }).state;
  const migrated = m.normalizePlanetaryExpeditionsV2(prior, OWNER), r = migrated.bodies[BODY].regions[`${BODY}-region-1`];
  assert.equal(migrated.nextSequence, prior.nextSequence); assert.deepEqual(migrated.settledRunIds, prior.settledRunIds);
  assert.equal(r.extractions, 1); assert.equal(r.campEstablished, false);
  assert.deepEqual(r.discoveredSiteIds, prior.bodies[BODY].discoveredSiteIds);
  assert.equal(m.planetaryLogisticsV2(migrated, BODY).earned, 0);
  assert.equal(m.planetaryRegionAvailableV2(migrated.bodies[BODY], `${BODY}-region-2`), true);
  begin(prior, { index: 2 });
});

test('regions unlock only after an extracted predecessor, and caches are credited once per region across both approaches', () => {
  const command = index => ({ bodyId: BODY, regionId: `${BODY}-region-${index}`, routeId: 'low' });
  assert.equal(m.beginPlanetaryExpeditionV2(undefined, OWNER, command(2)).accepted, false);
  const begun = begin();
  const observed = settle(begun, { outcome: 'abandoned' });
  assert.equal(m.planetaryLogisticsV2(observed, BODY).earned, 0, 'even an observed cache has not been carried home');
  assert.equal(m.beginPlanetaryExpeditionV2(observed, OWNER, command(2)).accepted, false);
  const success = settle(begin(observed));
  assert.equal(m.planetaryLogisticsV2(success, BODY).earned, 1);
  const secondApproach = begin(success, { routeId: 'high' });
  assert.equal(secondApproach.active.cacheAvailableAtDeparture, false);
  const repeated = settle(secondApproach);
  assert.equal(m.planetaryLogisticsV2(repeated, BODY).earned, 1);
  begin(repeated, { index: 2 });
  assert.equal(m.beginPlanetaryExpeditionV2(repeated, OWNER, command(3)).accepted, false);
  assert.equal(m.settlePlanetaryExpeditionV2(repeated, OWNER, begun.active.runId, resultFor(begun)).accepted, false);
});

test('a duplicate departure retains exactly one kit reservation, immutable lighting and scene fingerprint', () => {
  const returned = settle(begin());
  const active = begin(returned, { routeId: 'high', allocateCampKit: true }, { elapsedGameMsAtDeparture: 5_000 });
  assert.deepEqual(m.planetaryLogisticsV2(active, BODY), { earned: 1, established: 0, reserved: 1, available: 0, capacity: 3 });
  const again = m.beginPlanetaryExpeditionV2(active, OWNER, { bodyId: BODY, regionId: active.active.regionId, routeId: 'high', allocateCampKit: true }, { elapsedGameMsAtDeparture: 9_000 });
  assert.equal(again.accepted, true); assert.deepEqual(again.state, active);
  const installed = checkpoint(active).state;
  assert.deepEqual(m.huntCustomLevelBindingV1(levelFor(installed)), m.huntCustomLevelBindingV1(levelFor(active)));
  assert.deepEqual(m.planetaryLogisticsV2(installed, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
  assert.equal(installed.active.campEstablishedAtDeparture, false);
  assert.equal(m.beginPlanetaryExpeditionV2(active, OWNER, { bodyId: BODY, regionId: active.active.regionId, routeId: 'high' }).accepted, false);
});

test('an unused reserved kit returns on failure; an observed installation survives failure and serves a later insertion', () => {
  let state = settle(begin());
  const reserved = begin(state, { routeId: 'high', allocateCampKit: true });
  state = settle(reserved, { outcome: 'failed', completed: [], elapsedSeconds: 1 });
  assert.equal(m.planetaryLogisticsV2(state, BODY).available, 1);
  const installed = checkpoint(begin(state, { routeId: 'high', allocateCampKit: true })).state;
  state = settle(installed, { outcome: 'failed', completed: levelFor(installed).authoredScene.objectives.slice(0, 2).map(o => o.id), elapsedSeconds: 25 });
  assert.equal(state.bodies[BODY].regions[`${BODY}-region-1`].campEstablished, true);
  assert.deepEqual(m.planetaryLogisticsV2(state, BODY), { earned: 1, established: 1, reserved: 0, available: 0, capacity: 3 });
  const revisit = begin(state, { insertionSiteId: 'camp' });
  assert.deepEqual(m.validateHuntCustomLevelV1(levelFor(revisit)), [], 'the production host must accept an arrival east of its exterior return');
  assert.equal(levelFor(revisit).authoredScene.allowReturnExtraction, true);
  assert.equal(levelFor(revisit).restrictions, undefined, 'return direction does not remove modern equipment');
  assert.equal(levelFor(revisit).world.spawn.x, 720);
  assert.equal(levelFor(revisit).authoredScene.objectives.find(o => o.action === 'hold').sites[0].holdSeconds, 2);
  assert.equal(levelFor(revisit).authoredScene.props.some(p => p.id.endsWith('-installed-kit')), true);
  const noCamp = begin(undefined, { bodyId: worlds[1].bodyId });
  assert.equal(m.planetaryLogisticsV2(noCamp, worlds[1].bodyId).earned, 0, 'kits belong to their world');
});

test('three region caches can establish exactly three camps, without producing a fourth kit on repeat visits', () => {
  let state;
  for (let index = 1; index <= 3; index++) {
    state = settle(begin(state, { index }));
    state = settle(begin(state, { index, routeId: 'high', allocateCampKit: true }));
  }
  assert.deepEqual(m.planetaryLogisticsV2(state, BODY), { earned: 3, established: 3, reserved: 0, available: 0, capacity: 3 });
  state = settle(begin(state, { index: 3, insertionSiteId: 'camp' }));
  assert.equal(m.planetaryLogisticsV2(state, BODY).earned, 3);
  assert.equal(m.beginPlanetaryExpeditionV2(state, OWNER, { bodyId: BODY, regionId: `${BODY}-region-3`, routeId: 'low', allocateCampKit: true }).accepted, false);
});

test('regional native envelopes reject missing, foreign and cross-region ownership while preserving partial hold observations', () => {
  const state = begin(), first = checkpoint(state, { elapsed: 10, completeCount: 1, heldPartial: 1.5 });
  const marker = first.payload.snapshot.checkpoint.planetarySceneV1;
  assert.equal(marker.version, 2); assert.equal(marker.regionId, state.active.regionId);
  assert.equal(marker.authoredRuntime.heldSeconds[`${state.active.regionId}-camp`], 1.5);
  for (const identity of [null, { ...state.active, regionId: `${BODY}-region-2` }, { ...state.active, regionId: undefined },
    { ...state.active, runId: state.active.runId.replace('-1-', '-2-') }, { ...state.active, routeId: 'high' }])
    assert.equal(m.planetarySceneCheckpointEnvelopeValidV1(first.payload.snapshot, identity, levelFor(state)), false);
  const stale = envelopeFixture(state, { elapsed: 9, completeCount: 1, heldPartial: 1 });
  assert.equal(m.checkpointPlanetaryExpeditionV2(first.state, OWNER, state.active.runId, stale).accepted, false);
  const regressed = envelopeFixture(state, { elapsed: 11, completeCount: 1, heldPartial: .5 });
  assert.equal(m.checkpointPlanetaryExpeditionV2(first.state, OWNER, state.active.runId, regressed).accepted, false);
  rejectReturn(first.state, resultFor(first.state, { elapsedSeconds: 9 }));
  rejectReturn(first.state, resultFor(first.state, { outcome: 'abandoned', completed: [], elapsedSeconds: 12 }));
});

test('save successor guard reproduces actual begin, checkpoint and settle operations and rejects forged idle grants or regressions', () => {
  const active = begin(), observed = checkpoint(active).state, returned = settle(observed);
  const forged = clone(returned);
  forged.bodies[BODY].regions[`${BODY}-region-1`].campEstablished = true;
  assert.ok(m.normalizePlanetaryExpeditionsV2(forged, OWNER), 'a standalone structurally valid camp is not proof of an installation transition');
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(returned, forged, OWNER), false);
  const inflated = clone(returned); inflated.bodies[BODY].regions[`${BODY}-region-1`].visits++;
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(returned, inflated, OWNER), false);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(returned, active, OWNER), false);
  const changedTime = clone(observed); changedTime.active.elapsedGameMsAtDeparture += 1;
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(observed, changedTime, OWNER), false);
  const noCache = clone(returned); noCache.bodies[BODY].claimedCacheRegionIds = [];
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(returned, noCache, OWNER), false);
  assert.equal(m.isPlanetaryExpeditionsSuccessorV2(returned, returned, OWNER), true);
});

test('success requires all observations, paired interior return and actual extraction; no honor, money, trophy or legacy hunt is granted', () => {
  let state = settle(begin()); state = settle(begin(state, { index: 2 }));
  const interior = begin(state, { index: 3 }), good = resultFor(interior), scene = levelFor(interior).authoredScene;
  for (const missing of [scene.objectives.find(o => o.id.endsWith('-entry')).id, scene.objectives.find(o => o.id.endsWith('-exit')).id, scene.extractionObjectiveId])
    rejectReturn(interior, { ...good, completedObjectiveIds: good.completedObjectiveIds.filter(id => id !== missing) });
  rejectReturn(interior, { ...good, missionId: 'foreign-hunt' });
  rejectReturn(interior, { ...good, elapsedSeconds: 1 });
  rejectReturn(interior, { ...good, completedObjectiveIds: [...good.completedObjectiveIds, 'hunt-apex'] });
  const result = settle(interior);
  assert.deepEqual(Object.keys(result).sort(), ['active', 'bodies', 'nextSequence', 'ownerCreatedAt', 'settledRunIds', 'version']);
  assert.equal(result.bodies[BODY].claimedCacheRegionIds.length, 3);
});

test('malformed, future, foreign, cyclic, accessor and overdrawn journals are refused without mutating the caller', () => {
  const state = begin(), before = clone(state);
  const invalids = [null, {}, [], { ...state, version: 3 }, { ...state, ownerCreatedAt: 'foreign' }, { ...state, nextSequence: Infinity },
    { ...state, active: { ...state.active, allocatedCampKit: true } }, { ...state, active: { ...state.active, regionId: `${BODY}-region-2` } }];
  const cycle = clone(state); cycle.loop = cycle; invalids.push(cycle);
  invalids.push(Object.defineProperty({}, 'version', { enumerable: true, get() { throw new Error('must not execute'); } }));
  const camp = clone(state); camp.bodies[BODY].regions[`${BODY}-region-1`].campEstablished = true; invalids.push(camp);
  for (const invalid of invalids) assert.equal(m.normalizePlanetaryExpeditionsV2(invalid, OWNER), null);
  const corruptResult = Object.defineProperty({}, 'missionId', { enumerable: true, get() { throw new Error('must not execute'); } });
  rejectReturn(state, corruptResult);
  assert.deepEqual(state, before);
  assert.throws(() => m.emptyPlanetaryExpeditionsV2(' '), RangeError);
});

test('bounded receipts remain replay-safe and fractional elapsed time remains acceptable to the exact writer', () => {
  let state, first;
  for (let index = 0; index < 70; index++) {
    const active = begin(state); first ??= clone(active);
    state = settle(active, { elapsedSeconds: 120.1 + index / 60 });
  }
  assert.equal(state.settledRunIds.length, 64); assert.equal(state.nextSequence, 71);
  assert.equal(m.planetaryLogisticsV2(state, BODY).earned, 1);
  assert.equal(m.settlePlanetaryExpeditionV2(state, OWNER, first.active.runId, resultFor(first)).accepted, false);
  // A terminal callback at the very same instant as a saved checkpoint must
  // survive cancellation error in accumulatedTime - previousAccumulatedTime.
  for (const elapsed of [10.1, 12.3, 30.000000000000057, 86_400]) {
    const saved = checkpoint(begin(state), { elapsed, completeCount: 2 }).state;
    state = settle(saved, { outcome: 'abandoned', completed: levelFor(saved).authoredScene.objectives.slice(0, 2).map(o => o.id), elapsedSeconds: elapsed });
  }
});
