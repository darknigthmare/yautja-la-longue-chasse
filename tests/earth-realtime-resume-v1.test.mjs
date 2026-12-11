import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { EarthRealtimeSessionV1 } = qa.load('app/game/systems/earthRealtimeResumeV1.ts');
const terminal = () => ({ mission: 'contract', contractId: 'T-NY-SKIN1', stage: 'withdrawn', choices: {} });
const OWNER = '2026-12-11T08:00:00.000Z';
function storage() {
  const data = new Map();
  return { data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
}
const spec = (extra = {}) => ({ ownerSaveCreatedAt: OWNER, levelId: 'earth-field-t-ny-skinner', missionId: 'volcano-bad-blood',
  difficultyId: 'normal', encounterRun: 1, configuration: { level: 'test-fingerprint', loadout: ['wristblades'] }, ...extra });
const payload = (seconds = 10) => ({ elapsed: seconds, snapshot: { elapsed: seconds,
  earthPowerV1: { version: 1, gridId: 'city-power', disabledIds: ['city-main'], manualDoorIds: ['service-door'], changedAt: seconds, lastNodeId: 'city-main' } }, retryCheckpoint: null });

test('a city resume roundtrips the real bounded envelope and stays scoped to campaign + level', () => {
  const store = storage(); store.setItem('yautja-long-hunt.active-hunt', 'campaign-untouched');
  const session = new EarthRealtimeSessionV1(spec(), { storage: store });
  assert.equal(session.start().ok, true);
  assert.equal(session.persist(payload()).ok, true);
  const fresh = new EarthRealtimeSessionV1(spec(), { storage: store });
  const read = fresh.inspect();
  assert.equal(read.compatible, true);
  assert.deepEqual(read.save.snapshot, payload().snapshot);
  assert.equal(fresh.start(read.save).ok, true);
  assert.deepEqual(fresh.resumeSnapshot, payload().snapshot);
  assert.equal(new EarthRealtimeSessionV1(spec({ ownerSaveCreatedAt: '2026-12-10T08:00:00.000Z' }), { storage: store }).inspect().save, null);
  assert.equal(new EarthRealtimeSessionV1(spec({ levelId: 'another-city' }), { storage: store }).inspect().save, null);
  assert.equal(store.getItem('yautja-long-hunt.active-hunt'), 'campaign-untouched');
});

test('claiming resume or winning the first write prevents a stale tab from writing or settling the newer run', () => {
  for (const mode of ['claimed-resume', 'two-starts-before-first-write']) {
    const store = storage(), old = new EarthRealtimeSessionV1(spec(), { storage: store });
    assert.equal(old.start().ok, true);
    if (mode === 'claimed-resume') assert.equal(old.persist(payload()).ok, true);
    const current = new EarthRealtimeSessionV1(spec(), { storage: store });
    assert.equal(current.start(current.inspect().save).ok, true);
    assert.equal(current.persist(payload(20)).ok, true);
    const kept = [...store.data.values()][0];
    assert.equal(old.persist(payload(30)).ok, false, mode);
    assert.equal(old.finish().ok, false, mode);
    assert.equal([...store.data.values()][0], kept, mode);
    assert.equal(current.prepareReceipt(terminal()).ok, true);
    assert.equal(current.finish(() => true).ok, true);
    assert.equal(current.inspect().save, null);
    assert.equal(old.finish().ok, false, 'An empty key after the winner finishes does not authorize the losing run.');
  }
});

test('a rejected native settle returns to the briefing without a receipt and keeps the winning checkpoint', () => {
  // Execute the actual component callback with observable state sinks. No copy
  // of its terminal decision or the production session implementation is used.
  const file = 'app/game/EarthRealtimeV1.tsx';
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let callback;
  const find = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'settle' && ts.isCallExpression(node.initializer))
      callback = node.initializer.arguments[0];
    ts.forEachChild(node, find);
  };
  find(source);
  assert.ok(callback && ts.isArrowFunction(callback));
  const code = ts.transpileModule(`const settleForTest = ${callback.getText(source)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const store = storage(), losing = new EarthRealtimeSessionV1(spec(), { storage: store });
  const winning = new EarthRealtimeSessionV1(spec(), { storage: store });
  assert.equal(losing.start().ok, true);
  assert.equal(winning.start().ok, true);
  assert.equal(winning.persist(payload(20)).ok, true);
  assert.equal(losing.persist(payload()).ok, false);
  const kept = [...store.data.values()][0], settled = { current: false }, observations = {};
  const context = { session: losing, settled, request: { mission: "okavango", zone: "papyrus" }, choices: {},
    earthOkavangoActionOutcomeV1: qa.load("app/game/systems/earthRealtimeV1.ts").earthOkavangoActionOutcomeV1,
    setResumeNotice: value => { observations.notice = value; },
    setResume: value => { observations.resume = value; },
    setPhase: value => { observations.phase = value; },
    setReceipt: () => { assert.fail('A rejected terminal callback must not create a mission receipt.'); },
  };
  const settle = new Function(...Object.keys(context), `${code}\nreturn settleForTest;`)(...Object.values(context));
  for (const outcome of ['success', 'failed', 'abandoned']) {
    settle({ outcome });
    assert.equal(settled.current, false);
    assert.equal(observations.phase, 'plan');
    assert.match(observations.notice, /reprise ailleurs/);
    assert.equal(observations.resume.save.runId, winning.inspect().save.runId);
    assert.equal([...store.data.values()][0], kept);
  }
});

test('another checkpoint written since the briefing cannot be resumed or erased using stale observations', () => {
  const store = storage(), run = new EarthRealtimeSessionV1(spec(), { storage: store });
  run.start(); run.persist(payload());
  const expected = run.inspect().save;
  run.persist(payload(15));
  const other = new EarthRealtimeSessionV1(spec(), { storage: store });
  assert.equal(other.start(expected).ok, false);
  assert.equal(other.restart(expected).ok, false);
  assert.equal(other.inspect().save.snapshot.elapsed, 15);
});

test('changed equipment or difficulty never silently resets the city; explicit restart is possible', () => {
  const store = storage(), old = new EarthRealtimeSessionV1(spec(), { storage: store });
  old.start(); old.persist(payload());
  const changed = new EarthRealtimeSessionV1(spec({ difficultyId: 'hard', configuration: { level: 'test-fingerprint', loadout: ['spear'] } }), { storage: store });
  const read = changed.inspect();
  assert.equal(read.compatible, false);
  assert.equal(changed.start(read.save).ok, false);
  assert.equal(changed.start().ok, false);
  assert.equal(changed.inspect().save.snapshot.elapsed, 10);
  assert.equal(changed.restart(read.save).ok, true);
  assert.equal(changed.resumeSnapshot, null);
  assert.equal(changed.persist(payload(0)).ok, true);
  assert.equal(changed.inspect().save.difficultyId, 'hard');
});

test('future or corrupt sidecars are preserved, with no silent overwrite', () => {
  for (const damaged of ['{broken', JSON.stringify({ version: 999, runtimeRevision: 999 })]) {
    const store = storage(), seed = new EarthRealtimeSessionV1(spec(), { storage: store });
    seed.start(); seed.persist(payload());
    const key = [...store.data.keys()][0]; store.setItem(key, damaged);
    const fresh = new EarthRealtimeSessionV1(spec(), { storage: store });
    assert.equal(fresh.start().ok, false);
    assert.equal(store.getItem(key), damaged);
  }
});

test('an unavailable store is explicitly volatile and a write failure retains the older snapshot', () => {
  const volatile = new EarthRealtimeSessionV1(spec(), { storage: null });
  const launch = volatile.start();
  assert.equal(launch.ok, true); assert.match(launch.message, /sans reprise/);
  assert.equal(volatile.persist(payload()).ok, true);
  assert.equal(volatile.resumeSnapshot, null);
  assert.equal(volatile.prepareReceipt(terminal()).ok, true);
  assert.equal(volatile.finish(() => true).ok, true);
  const unwritten = new EarthRealtimeSessionV1(spec(), { storage: storage() });
  assert.equal(unwritten.start().ok, true);
  assert.equal(unwritten.finish().ok, false, 'An available store requires a confirmed owned checkpoint.');
  const store = storage(), run = new EarthRealtimeSessionV1(spec(), { storage: store });
  run.start(); run.persist(payload());
  const prior = [...store.data.values()][0];
  store.setItem = () => { throw Error('quota'); };
  assert.equal(run.persist(payload(20)).ok, false);
  assert.equal([...store.data.values()][0], prior);
});
