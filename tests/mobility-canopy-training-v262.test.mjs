import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const built = buildSync({ stdin: { contents: [
  'export * from "./app/game/systems/mobility/canopyTrainingV262";',
  'export { actMobility, createMobilityLedger, inspectMobilityLedger, mobilityServiceQuote } from "./app/game/systems/mobility/ledger";',
  'export { mobilityDefinition, emptyMobilityLevels } from "./app/game/systems/mobility/catalogue";',
  'export { recordHomeworldRegionHuntV1 } from "./app/game/systems/homeworldRegionHuntLedgerV1";',
  'export { stepOpenWorldV225, encodeTravelInputV227 } from "./app/game/systems/homeworldOpenWorldV225";',
  'export { createTraversalBaselineV236, newTraversalCheckpointV236, validTraversalCheckpointV236 } from "./app/game/systems/homeworldTraversalCheckpointV236";',
].join('\n'), resolveDir: process.cwd(), sourcefile: 'canopy-training-test-entry.ts' },
  bundle: true, minify: true, platform: 'node', format: 'cjs', write: false, metafile: true, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('module', 'exports', 'require', built.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const M = loaded.exports, C = M.CANOPY_TRAINING_V262;
const OWNER = '2026-12-10T12:00:00.000Z';
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
function campaign() {
  const ledger = M.createMobilityLedger(OWNER); ledger.circulationPermit = true;
  return { createdAt: OWNER, profile: { rankId: 'blooded', clanMarks: 140, honor: 300 },
    appearance: {}, loadout: { weaponIds: [], armorId: 'hunter', gearIds: [] }, inventory: { unlockedGearIds: [] }, homeworld: { expeditions: {},
      regionHuntsV1: M.recordHomeworldRegionHuntV1(undefined, { regionId: 'pillar-jungle', outcome: 'trophy-taken', trophyId: C.trophyId, dishonour: 0 },
        { seed: 4205, at: '2026-12-10T11:00:00.000Z' }, ['pillar-jungle']) }, mobilityV1: ledger };
}
function flyLesson() {
  let state = M.createCanopyTrainingStateV262(); assert.ok(state, 'the exact real terrain launch site exists');
  const initial = structuredClone(state), segments = [];
  const step = input => { M.encodeTravelInputV227(segments, input); state = M.stepOpenWorldV225(state, input, M.emptyMobilityLevels()).state; };
  step({ ...idle, launchCanopyV262: true });
  assert.equal(state.canopyFlightV262.phase, 'gliding');
  // Keep the real neutral inputs after touchdown until the glider has settled.
  // The recorded 25-second sample remains well inside the three-minute lesson.
  while (state.tick < 1500) step(idle);
  assert.equal(state.canopyFlightV262.phase, 'grounded', 'the real fixed-step flight reaches the ground');
  assert.ok(Math.abs(state.speed) <= 3, 'the returned glider is stopped before claiming');
  return { initial, state, segments };
}
const flight = flyLesson();
const command = (save, extra = {}) => ({ type: 'claim-canopy-v262', ownerCreatedAt: save.createdAt,
  expectedRevision: save.mobilityV1.revision, courseId: C.courseId, expectedCost: 0,
  segments: structuredClone(flight.segments), ...extra });
const seed = campaign();
const granted = M.actMobility(seed, command(seed));
const acquired = { ...seed, mobilityV1: granted.state };

test('the lesson runs from one real terrain edge and its exact recorded inputs reproduce current use and safe landing', () => {
  assert.equal(flight.initial.instancesVersion, 241, 'landmarks remain visible and collidable');
  assert.equal(flight.initial.huntsVersion, undefined); assert.equal(flight.initial.questVersion, undefined);
  assert.equal(flight.initial.canopyCarryVersion, undefined);
  assert.deepEqual(flight.initial.companions, []); assert.equal(flight.initial.convoy, null);
  assert.ok(flight.state.canopyFlightV262.currentTicks >= 120);
  assert.equal(flight.state.canopyFlightV262.hardLandings, 0);
  assert.ok(flight.state.condition >= 25 && flight.state.condition <= 100, 'the actual returned condition is usable');
  assert.deepEqual(M.replayCanopyTrainingV262(flight.segments), flight.state);
  const reviewed = M.reviewCanopyTrainingV262(flight.segments);
  assert.equal(reviewed.passed, true); assert.equal(reviewed.summary.condition, flight.state.condition);
});

test('catalogue and existing hunt proof never grant ownership by reading, and unrelated regional visits are insufficient', () => {
  const before = structuredClone(seed);
  assert.equal(M.mobilityDefinition(C.modelId).productionStatus, 'playable-flight-training');
  assert.equal(M.mobilityDefinition(C.modelId).acquisitionMode, 'quest');
  assert.equal(M.mobilityDefinition(C.modelId).shopEnabled, false);
  assert.equal(M.mobilityDefinition(C.modelId).trialEnabled, false, 'flight training does not enable the old driving-yard course');
  assert.equal(M.canopyTrainingOfferV262(seed, seed.mobilityV1).eligible, true);
  assert.deepEqual(seed, before); assert.deepEqual(seed.mobilityV1.owned, []);
  for (const variant of [
    { ...seed, homeworld: { expeditions: { 'pillar-jungle': true } } },
    { ...seed, homeworld: { regionHuntsV1: { 'pillar-jungle': { ...seed.homeworld.regionHuntsV1['pillar-jungle'], trophyId: 'another-trophy' } } } },
    { ...seed, homeworld: { regionHuntsV1: M.recordHomeworldRegionHuntV1(undefined,
      { regionId: 'pillar-jungle', outcome: 'withdrawn', trophyId: null, dishonour: 0 }, { seed: 1, at: OWNER }, ['pillar-jungle']) } },
  ]) assert.equal(M.canopyTrainingOfferV262(variant, variant.mobilityV1).eligible, false);
});

test('the explicit command grants one hull with replayed wear and leaves campaign progress, wallet and previous ledger fields intact', () => {
  assert.equal(granted.accepted, true, granted.message);
  assert.equal(granted.clanMarks, seed.profile.clanMarks);
  assert.deepEqual(seed.mobilityV1.owned, [], 'authority never mutates its input save');
  assert.equal(granted.state.revision, seed.mobilityV1.revision + 1);
  assert.equal(granted.state.owned.length, 1);
  assert.deepEqual(granted.state.owned[0], { id: C.modelId, acquiredBy: 'quest', condition: flight.state.condition,
    energy: flight.state.energy, distance: flight.state.distance, bond: 0, upgrades: M.emptyMobilityLevels() });
  const old = { ...seed.mobilityV1 }, next = { ...granted.state };
  delete old.revision; delete old.owned; delete next.revision; delete next.owned; delete next.canopyTrainingV262;
  assert.deepEqual(next, old);
  assert.deepEqual(granted.state.canopyTrainingV262.hunt, M.canopyHuntProofV262(seed));
  assert.deepEqual(granted.state.canopyTrainingV262.segments, flight.segments);
  assert.equal(M.canopyTrainingAcknowledgedV262(granted, command(seed)), true);
});

test('duplicate, stale, foreign-owner, missing-permit, wrong-rank and nonzero-cost claims are refused without state changes', () => {
  for (const [save, order] of [
    [acquired, command(seed)], [acquired, command(acquired)],
    [seed, command(seed, { ownerCreatedAt: '2026-12-09T12:00:00.000Z' })],
    [seed, command(seed, { expectedRevision: 7 })],
    [{ ...seed, mobilityV1: { ...seed.mobilityV1, circulationPermit: false } }, command(seed)],
    [{ ...seed, profile: { ...seed.profile, rankId: 'young-blood' } }, command(seed)],
    [seed, command(seed, { expectedCost: 1 })], [seed, command(seed, { courseId: 'invented-flat-ground' })],
  ]) {
    const before = structuredClone(save), result = M.actMobility(save, order);
    assert.equal(result.accepted, false); assert.deepEqual(save, before);
  }
});

test('commands are bounded before replay and reject unsafe controls and client-declared success', () => {
  for (const input of [[], [[0, 0, 0, 10801]], [[0, 0, 0, Infinity]], [[2, 0, 0, 1]],
    ...[2, 4, 8, 64, 128, 256, 512, 1024, 4096, 8192].map(flag => [[0, 0, flag, 1]])]) {
    assert.equal(M.validCanopyTrainingSegmentsV262(input), false);
    assert.equal(M.replayCanopyTrainingV262(input), null);
    assert.equal(M.actMobility(seed, command(seed, { segments: input })).accepted, false);
  }
  const fake = command(seed, { segments: [[0, 0, 0, 1]], summary: { flights: 9, currentTicks: 9999, landings: 9, condition: 100 } });
  assert.equal(M.actMobility(seed, fake).accepted, false, 'client outcome fields are ignored');
  assert.equal(M.reviewCanopyTrainingV262([[0, 0, 16384, 1]]).passed, false, 'one airborne step is not a completed lesson');
  const noisy = { ...idle, throttle: 1, steer: -1, brake: true, boost: true, interact: true, toggleMobility: true,
    toggleCanopyCarryV262: true, melee: true, ranged: true, dodge: true, questChoice: 2, houndOrder: 'attack', launchCanopyV262: true };
  assert.deepEqual(M.canopyTrainingInputV262(noisy), { throttle: 1, steer: -1, brake: true, boost: false, interact: false, launchCanopyV262: true });
});

test('failed or inconsistent persistence acknowledgements never report a successful hand-over', () => {
  assert.equal(M.canopyTrainingAcknowledgedV262({ accepted: false, state: seed.mobilityV1, message: 'write-refused' }, command(seed)), false);
  assert.equal(M.canopyTrainingAcknowledgedV262({ ...granted, accepted: false }, command(seed)), false);
  assert.equal(M.canopyTrainingAcknowledgedV262({ ...granted, state: { ...granted.state, ownerCreatedAt: 'foreign' } }, command(seed)), false);
  assert.equal(M.canopyTrainingAcknowledgedV262({ ...granted, state: { ...granted.state, revision: 99 } }, command(seed)), false);
  assert.equal(M.canopyTrainingAcknowledgedV262(granted, command(seed, { segments: [[0, 0, 0, 1]] })), false);
  assert.equal(M.canopyTrainingAcknowledgedV262(granted, command(seed)), true);
});

test('receipt and real hull survive a ledger round trip, while malformed and future receipts stay protected', () => {
  const restored = M.inspectMobilityLedger(JSON.parse(JSON.stringify(granted.state)), OWNER);
  assert.equal(restored.status, 'valid'); assert.deepEqual(restored.state, granted.state);
  for (const mutate of [s => s.owned = [], s => s.canopyTrainingV262.summary.currentTicks = 0,
    s => s.canopyTrainingV262.summary.hardLandings = 1, s => s.canopyTrainingV262.hunt.trophyId = 'wrong',
    s => s.canopyTrainingV262.claimRevision = 999, s => s.canopyTrainingV262.segments[0][2] = 4]) {
    const raw = structuredClone(granted.state); mutate(raw);
    assert.equal(M.inspectMobilityLedger(raw, OWNER).status, 'invalid-save');
  }
  const future = structuredClone(granted.state); future.canopyTrainingV262.version = 263;
  assert.equal(M.inspectMobilityLedger(future, OWNER).status, 'future-version');
  const historical = M.createMobilityLedger(OWNER);
  assert.equal(M.inspectMobilityLedger(historical, OWNER).status, 'valid');
  assert.equal(Object.hasOwn(historical, 'canopyTrainingV262'), false);
});

test('the earned hull enables a normal owned departure with flight and carry, and maintenance keeps its receipt', () => {
  const content = { canopyFlightVersion: 262, canopyCarryVersion: 262, rulesVersion: 2,
    roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
  assert.equal(M.createTraversalBaselineV236(seed, { modelId: C.modelId, isMount: false }, content), null);
  const baseline = M.createTraversalBaselineV236(acquired, { modelId: C.modelId, isMount: false }, content);
  assert.ok(baseline); assert.equal(baseline.setup.canopyFlightVersion, 262); assert.equal(baseline.setup.canopyCarryVersion, 262);
  assert.equal(baseline.mobilityRevision, granted.state.revision);
  assert.equal(baseline.condition, flight.state.condition); assert.equal(baseline.energy, flight.state.energy);
  const checkpoint = M.newTraversalCheckpointV236(baseline, 'canopy-training-test-run', 'canopy-training-test-lease', OWNER);
  assert.equal(M.validTraversalCheckpointV236(checkpoint), true);
  const cost = M.mobilityServiceQuote(granted.state, C.modelId, 'upgrade', 'cargo');
  const serviced = M.actMobility(acquired, { type: 'upgrade', module: 'cargo', modelId: C.modelId, ownerCreatedAt: OWNER,
    expectedRevision: granted.state.revision, expectedCost: cost });
  assert.equal(serviced.accepted, true, serviced.message); assert.deepEqual(serviced.state.canopyTrainingV262, granted.state.canopyTrainingV262);
  assert.equal(serviced.clanMarks, seed.profile.clanMarks - cost);
});

if (process.env.CANOPY_TRAINING_EVIDENCE) {
  const sourceHashes = Object.fromEntries(Object.keys(built.metafile.inputs).filter(path => !path.includes('node_modules') && !path.includes('canopy-training-test-entry')).map(path =>
    [path, createHash('sha256').update(readFileSync(path)).digest('hex')]));
  writeFileSync(process.env.CANOPY_TRAINING_EVIDENCE, JSON.stringify({ version: 262, observedAt: new Date().toISOString(),
    scope: 'Deterministic actual fixed-step lesson and command authority; no user campaign was written; not a browser or completed campaign walkthrough.',
    siteId: C.launchSiteId, initial: { x: flight.initial.x, y: flight.initial.y, heading: flight.initial.heading, elevation: flight.initial.elevation },
    setup: M.CANOPY_TRAINING_SETUP_V262, segments: flight.segments, result: M.reviewCanopyTrainingV262(flight.segments),
    authorityAccepted: granted.accepted, owned: granted.state?.owned, receipt: granted.state?.canopyTrainingV262,
    sourceHashes, bundleSha256: createHash('sha256').update(built.outputFiles[0].contents).digest('hex') }, null, 2) + '\n');
}
