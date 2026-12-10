import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const M = loader.load('app/game/systems/mobility/ledger.ts');
const S = loader.load('app/game/save.ts');
const owner = '2026-12-04T09:00:00.000Z';
const idle = { throttle: 0, steer: 0, brake: false, boost: false, interact: false };
function seed() { const s = S.defaultSave(owner); s.profile.rankId = 'blooded'; s.profile.honor = 300; s.profile.clanMarks = 10000; return s; }
function vehicle() {
  const s = seed(); s.mobilityV1 = M.createMobilityLedger(owner); s.mobilityV1.circulationPermit = true;
  const bought = M.actMobility(s, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420, expectedRevision: 0, ownerCreatedAt: owner });
  assert.equal(bought.accepted, true, bought.message); s.mobilityV1 = bought.state; s.profile.clanMarks = bought.clanMarks; return s;
}
function start(save = seed(), modelId = 'foot') {
  const baseline = C.createTraversalBaselineV236(save, { modelId, isMount: false }); assert.ok(baseline);
  return C.newTraversalCheckpointV236(baseline, 'run-236-0001', 'lease-236-0001', owner);
}
function memory() { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; }
function extend(cp, segments) { return { ...cp, sequence: cp.sequence + 1, savedAt: '2026-12-04T09:01:00.000Z', segments }; }

test('V236 checkpoint: interruption and replay preserve the exact state and continued inputs', () => {
  const save = vehicle(), cp = start(save, 'clan_hoverbike');
  const a = Array.from({ length: 180 }, (_, i) => ({ ...idle, throttle: 1, steer: i < 80 ? 1 : 0, boost: i > 140 }));
  let continuous = W.createOpenWorldV225(cp.baseline.modelId, { ...cp.baseline, ...cp.baseline.setup, expeditions: {} });
  const segments = [];
  for (const input of a) { W.encodeTravelInputV227(segments, input); continuous = W.stepOpenWorldV225(continuous, input, cp.baseline.levels).state; }
  const db = memory(); assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, true);
  const next = extend(cp, segments); assert.equal(C.writeTraversalCheckpointV236(next, cp, db).persisted, true);
  const loaded = C.readTraversalCheckpointV236(db).checkpoint;
  const resumed = C.resumeTraversalCheckpointV236(loaded); assert.deepEqual(resumed.state, continuous);
  for (let i = 0; i < 80; i++) {
    const input = { ...idle, throttle: 1, steer: -1 };
    continuous = W.stepOpenWorldV225(continuous, input, cp.baseline.levels).state;
    resumed.state = W.stepOpenWorldV225(resumed.state, input, cp.baseline.levels).state;
    W.encodeTravelInputV227(resumed.segments, input);
  }
  assert.deepEqual(resumed.state, continuous);
  assert.equal(resumed.segments.reduce((n, segment) => n + segment[3], 0), 260);
  assert.equal(cp.segments.length, 0, 'resuming never mutates the previous record');
});

test('V236 checkpoint: resume changes the lease, keeps reward identity and rejects the old tab', () => {
  const db = memory(), cp = start(); C.writeTraversalCheckpointV236(cp, null, db);
  const next = extend(cp, [[1, 0, 0, 120]]); C.writeTraversalCheckpointV236(next, cp, db);
  const claimed = { ...next, sequence: next.sequence + 1, leaseId: 'lease-236-0002' };
  assert.equal(C.writeTraversalCheckpointV236(claimed, next, db).persisted, true);
  assert.equal(claimed.runId, next.runId);
  assert.equal(C.ownsTraversalCheckpointV236(next, db), false);
  assert.equal(C.writeTraversalCheckpointV236(extend(next, [[1, 0, 0, 160]]), next, db).failure, 'changed-record');
  assert.equal(C.clearTraversalCheckpointV236(JSON.stringify(next), db), false);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, claimed);
});

test('V236 checkpoint: failed storage retains the previous confirmed record and a retry is safe', () => {
  const db = memory(), cp = start(); C.writeTraversalCheckpointV236(cp, null, db);
  const broken = { ...db, setItem() { throw new Error('quota'); } };
  const next = extend(cp, [[0, 0, 0, 5]]);
  assert.equal(C.writeTraversalCheckpointV236(next, cp, broken).failure, 'write-failed');
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, cp);
  assert.equal(C.writeTraversalCheckpointV236(next, cp, db).persisted, true);
  assert.equal(C.clearTraversalCheckpointV236(JSON.stringify(next), { ...db, removeItem() { throw Error('locked'); } }), false);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, next);
});

test('V236 checkpoint: successful write with failed readback reconciles the exact attempt without overwriting a newer lease', () => {
  const db = memory(), cp = start(); C.writeTraversalCheckpointV236(cp, null, db);
  const next = extend(cp, [[1,0,0,40]]);
  let unreadable = false, writes = 0;
  const uncertain = {
    ...db,
    setItem(key, value) { writes++; db.setItem(key, value); unreadable = true; },
    getItem(key) { if (key === C.TRAVERSAL_CHECKPOINT_KEY_V236 && unreadable) { unreadable = false; throw Error('readback unavailable'); } return db.getItem(key); },
  };
  assert.equal(C.writeTraversalCheckpointV236(next, cp, uncertain).failure, 'write-failed');
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, next, 'the first write actually reached storage');
  assert.equal(C.writeTraversalCheckpointV236(next, cp, uncertain).persisted, true, 'the retained exact attempt can be confirmed');
  assert.equal(writes, 1, 'reconciliation performs no second write');
  const altered = { ...next, savedAt: '2026-12-04T09:02:00.000Z' };
  assert.equal(C.writeTraversalCheckpointV236(altered, cp, db).failure, 'changed-record', 'even a changed timestamp is not the same attempt');
  const claimed = { ...next, sequence: next.sequence + 1, leaseId: 'lease-236-0002' };
  assert.equal(C.writeTraversalCheckpointV236(claimed, next, db).persisted, true);
  assert.equal(C.writeTraversalCheckpointV236(next, cp, db).failure, 'changed-record');
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, claimed);
});

test('V236 checkpoint: corrupt, future, foreign and occupied records are never silently replaced', () => {
  const db = memory(), cp = start();
  for (const raw of ['{broken', JSON.stringify({ ...cp, version: 237 }), JSON.stringify({ ...cp, baseline: { ...cp.baseline, ownerCreatedAt: '2026-12-03T08:00:00.000Z' } })]) {
    db.setItem(C.TRAVERSAL_CHECKPOINT_KEY_V236, raw);
    assert.equal(C.writeTraversalCheckpointV236(cp, null, db).persisted, false);
    assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), raw);
    assert.equal(C.clearTraversalCheckpointV236(raw, db), true, 'explicit exact observed discard');
  }
  C.writeTraversalCheckpointV236(cp, null, db);
  const other = { ...cp, runId: 'run-236-0002', leaseId: 'lease-236-0002' };
  assert.equal(C.writeTraversalCheckpointV236(other, null, db).persisted, false);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, cp);
});

test('V236 checkpoint: malformed commands, excessive duration, altered history and transfer writes are refused', () => {
  const cp = start();
  for (const segments of [[[0,0,40,1]], [[0,0,0,W.OPEN_TRAVEL_MAX_TICKS_V227 + 1]], [[1,0,0,0]], [[0,0,0,NaN]]]) {
    assert.equal(C.validTraversalCheckpointV236({ ...cp, segments }), false);
  }
  assert.equal(C.validTraversalCheckpointV236({ ...cp, segments: [[0,0,0,W.OPEN_TRAVEL_MAX_TICKS_V227]] }), true);
  const db = memory(); C.writeTraversalCheckpointV236(cp, null, db);
  const next = extend(cp, [[1,0,0,30], [0,0,1,20]]); C.writeTraversalCheckpointV236(next, cp, db);
  for (const segments of [[[1,0,0,20]], [[-1,0,0,30],[0,0,1,20]], [[1,0,0,30],[0,0,1,19]]])
    assert.equal(C.writeTraversalCheckpointV236(extend(next, segments), next, db).persisted, false);
  db.setItem('yautja-long-hunt.archive-transfer', '{}');
  assert.equal(C.writeTraversalCheckpointV236(extend(next, next.segments), next, db).failure, 'protected-record');
  assert.equal(C.clearTraversalCheckpointV236(JSON.stringify(next), db), false);
});

test('V236 checkpoint: changed vehicle, campaign owner or expedition inputs cannot resume against a new baseline', () => {
  const save = vehicle(), cp = start(save, 'clan_hoverbike');
  assert.equal(C.traversalBaselineMatchesV236(cp, save), true);
  for (const mutate of [s => s.createdAt = '2026-12-03T08:00:00.000Z', s => s.mobilityV1.owned[0].energy--,
    s => s.mobilityV1.owned[0].upgrades.drive++, s => s.mobilityV1.revision++, s => s.homeworld.expeditions['glass-desert'] = { completed: true }]) {
    const changed = structuredClone(save); mutate(changed);
    assert.equal(C.traversalBaselineMatchesV236(cp, changed), false);
    assert.equal(C.planTraversalReturnV236(changed, { ...cp, segments: [[0,0,0,1]] }).accepted, false);
  }
  const unrelated = structuredClone(save); unrelated.profile.clanMarks += 1;
  assert.equal(C.traversalBaselineMatchesV236(cp, unrelated), true);
});

test('V236 checkpoint: reward and vehicle wear form one pure save update, accepted only once', () => {
  const save = vehicle(), cp = extend(start(save, 'clan_hoverbike'), [[1,0,2,120]]), before = JSON.stringify(save);
  const first = C.planTraversalReturnV236(save, cp); assert.equal(first.accepted, true, first.lines.join(' '));
  assert.ok(first.update.mobilityV1); assert.ok(first.update.homeworldWildsV229);
  assert.ok(first.update.mobilityV1.owned[0].energy < save.mobilityV1.owned[0].energy);
  assert.ok(first.update.homeworldWildsV229.settledRuns.includes(cp.runId));
  assert.equal(JSON.stringify(save), before, 'failed caller transaction leaves both effects untouched');
  assert.deepEqual(C.planTraversalReturnV236(save, cp), first, 'retry computes the same complete update');
  const settled = { ...save, ...first.update }, once = JSON.stringify(settled);
  const repeated = C.planTraversalReturnV236(settled, cp);
  assert.equal(repeated.accepted, true); assert.equal(repeated.update, null);
  assert.equal(JSON.stringify(settled), once, 'duplicate receipt changes neither wear nor rewards');
  const db = memory(); assert.equal(S.writeSaveWithStatus(settled, db).persisted, true);
  const loaded = S.loadSaveWithStatus(db).save;
  assert.equal(C.planTraversalReturnV236(loaded, cp).update, null, 'idempotence survives actual campaign serialization');
});

test('V236 checkpoint: no-tick departure awards nothing, legacy setup and arbitrary snapshots are rejected', () => {
  const save = seed(), cp = start(save);
  assert.deepEqual(C.planTraversalReturnV236(save, cp), { accepted: true, lines: [], update: null });
  assert.equal(C.validTraversalCheckpointV236({ ...cp, snapshot: { honor: 500 } }), false);
  assert.equal(C.validTraversalCheckpointV236({ ...cp, baseline: { ...cp.baseline, setup: { ...cp.baseline.setup, worldVersion: 225 } } }), false);
});
