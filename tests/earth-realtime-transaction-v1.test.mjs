import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { okavangoAdmissionV171, OWNER, qa, SHIP, saves } from './helpers/earth-okavango-fixture-v171.mjs';
const rt = qa.load('app/game/systems/earthRealtimeV1.ts');
const earth = qa.load('app/game/systems/earthOkavangoV171.ts');
const { EarthRealtimeSessionV1: Session } = qa.load('app/game/systems/earthRealtimeResumeV1.ts');
const { EARTH_REALTIME_RECEIPT_HISTORY_V1: LIMIT } = qa.load('app/game/systems/earthRealtimeReceiptV1.ts');
const { save } = okavangoAdmissionV171();
const access = earth.earthOkavangoAccessV171(save, SHIP);
const level = rt.createEarthOkavangoActionV1('papyrus');
const receipt = (outcome = 'returned') => ({ mission: 'okavango', zone: 'papyrus', outcome });
const context = state => rt.earthRealtimeSettlementContextV1(state, access);
const spec = (state = null, extra = {}) => ({ ownerSaveCreatedAt: OWNER, levelId: level.level.id,
  missionId: level.mission.id, difficultyId: 'normal', encounterRun: level.encounterRun,
  configuration: { level: level.level.id, clinical: null }, settlementContextV1: context(state), ...extra });
const payload = elapsed => ({ elapsed, snapshot: { elapsed, position: { x: 120 + elapsed, y: 620 } }, retryCheckpoint: null });
function memory() {
  const data = new Map();
  const storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) };
  return { data, storage };
}
function started(store, state = null) {
  const session = new Session(spec(state), { storage: store });
  assert.equal(session.start().ok, true); assert.equal(session.persist(payload(10)).ok, true);
  return session;
}
function bound(state, id, result = receipt('aborted')) {
  return { ...result, settlementV1: { ...context(state), version: 1, runId: `earth-${id}`, levelId: level.level.id } };
}
function callback(name, file = 'app/game/EarthRealtimeV1.tsx') {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let value;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name && node.initializer && ts.isCallExpression(node.initializer))
      value = node.initializer.arguments[0];
    if (ts.isJsxAttribute(node) && node.name.getText(source) === name && node.initializer && ts.isJsxExpression(node.initializer))
      value = node.initializer.expression;
    ts.forEachChild(node, visit);
  };
  visit(source); assert.ok(value, name);
  const code = ts.transpileModule(`const actual = ${value.getText(source)};`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  return values => new Function(...Object.keys(values), code + '\nreturn actual;')(...Object.values(values));
}

test('a rejected final checkpoint cannot be erased by finish; the latest terminal retries without replacing the prior point', () => {
  const { storage, data } = memory(), run = started(storage), original = [...data.values()][0], write = storage.setItem;
  storage.setItem = () => { throw Error('quota'); };
  assert.equal(run.persist(payload(20)).ok, false);
  assert.equal(run.finish().ok, false);
  assert.equal([...data.values()][0], original);
  assert.equal(run.prepareReceipt(receipt()).ok, false);
  const retained = run.pendingReceipt;
  assert.ok(retained); assert.equal([...data.values()][0], original);
  let calls = 0;
  assert.equal(run.finish(() => { calls++; return true; }).ok, false); assert.equal(calls, 0);
  storage.setItem = write;
  assert.equal(run.finish(value => {
    calls++; assert.deepEqual(value, retained);
    assert.equal(run.inspect().save.snapshot.elapsed, 20);
    assert.deepEqual(run.inspect().save.snapshot.earthRealtimeTerminalV1.receipt, retained);
    return true;
  }).ok, true);
  assert.equal(calls, 1); assert.equal(run.inspect().save, null);
  assert.equal(run.finish(() => { calls++; return true; }).ok, true); assert.equal(calls, 1);
});

test('campaign refusal preserves the terminal across reload, and the real writer admits its exact command batch once', () => {
  const { storage } = memory();
  assert.equal(saves.writeSaveWithStatus(save, storage).persisted, true);
  let current = save, attempts = 0, acceptedWrites = 0;
  const run = started(storage); assert.equal(run.prepareReceipt(receipt()).ok, true);
  const terminal = run.pendingReceipt, persistedTerminal = run.inspect().save;
  const write = storage.setItem; let refuseCampaign = true;
  storage.setItem = (key, value) => {
    if (!key.includes('earth-realtime-v1') && refuseCampaign) throw Error('campaign quota');
    write(key, value);
  };
  const commit = value => {
    attempts++;
    const next = rt.settleEarthRealtimeV1(current.earthV171, access, value); assert.equal(next.accepted, true, next.message);
    if (!next.changed) return true;
    assert.equal(earth.earthOkavangoSuccessorV171(current.earthV171, next.state, access.fieldAdmission), true);
    const result = saves.writeSaveWithStatus({ ...current, earthV171: next.state }, storage);
    if (!result.persisted) return false;
    current = result.save; acceptedWrites++; return true;
  };
  assert.equal(run.finish(commit).ok, false);
  assert.deepEqual(run.inspect().save, persistedTerminal);
  assert.deepEqual(current, save);
  const restored = new Session(spec(), { storage });
  assert.equal(restored.start(restored.inspect().save).ok, true);
  assert.deepEqual(restored.pendingReceipt, terminal);
  refuseCampaign = false;
  assert.equal(restored.finish(commit).ok, true);
  assert.equal(attempts, 2); assert.equal(acceptedWrites, 1);
  assert.equal(current.earthV171.realtimeReceiptsV1.nextSequence, 2);
  const after = JSON.stringify(current);
  assert.equal(restored.finish(commit).ok, true); assert.equal(attempts, 2);
  assert.equal(JSON.stringify(current), after);
  assert.deepEqual(saves.parseSaveImport(saves.exportSave(current)).save.earthV171, current.earthV171);
});

test('clear failure after acceptance allows departure and a reloaded acknowledgement never repeats campaign payment', () => {
  const { storage } = memory();
  let campaign = null, paid = 0;
  const run = started(storage); run.prepareReceipt(receipt()); const terminal = run.pendingReceipt;
  const commit = value => {
    const result = rt.settleEarthRealtimeV1(campaign, access, value); assert.equal(result.accepted, true, result.message);
    if (result.changed) { campaign = result.state; paid++; }
    return true;
  };
  const remove = storage.removeItem, write = storage.setItem;
  storage.removeItem = () => { throw Error('remove refused'); };
  storage.setItem = (key, value) => { if (value === '') throw Error('tombstone refused'); write(key, value); };
  assert.deepEqual(run.finish(commit).cleanupPending, true); assert.equal(paid, 1);
  const restored = new Session(spec(campaign), { storage });
  assert.equal(restored.inspect().compatible, true);
  assert.equal(restored.start(restored.inspect().save).ok, true);
  assert.deepEqual(restored.pendingReceipt, terminal, 'The old identity survives a newer next sequence in the campaign.');
  storage.removeItem = remove;
  assert.equal(restored.finish(commit).ok, true); assert.equal(paid, 1); assert.equal(restored.inspect().save, null);
});

test('ownership is checked again after acceptance and a replacement tab is never cleared', () => {
  const { storage } = memory(), run = started(storage); run.prepareReceipt(receipt());
  let other;
  const result = run.finish(() => {
    other = new Session(spec(), { storage });
    assert.equal(other.start(other.inspect().save).ok, true);
    return true;
  });
  assert.equal(result.ok, true); assert.equal(result.cleanupPending, true);
  assert.equal(other.inspect().save.runId, run.inspect().save.runId);
  assert.equal(other.pendingReceipt.settlementV1.sequence, 1);
});

test('a second tab cannot commit a receipt under an occupied sequence or impersonate its exact acknowledgement', () => {
  const one = bound(null, 'one', receipt()), first = rt.settleEarthRealtimeV1(null, access, one);
  assert.equal(first.accepted, true);
  for (const changed of [
    { ...one, settlementV1: { ...one.settlementV1, runId: 'earth-another' } },
    { ...one, outcome: 'aborted' },
    { ...one, settlementV1: { ...one.settlementV1, owner: '2026-01-01T00:00:00.000Z' } },
    { ...one, settlementV1: { ...one.settlementV1, hullInstanceId: 'another-hull' } },
    { ...one, settlementV1: { ...one.settlementV1, levelId: 'another-level' } },
    { ...one, settlementV1: { ...one.settlementV1, sequence: 3 } },
  ]) {
    const denied = rt.settleEarthRealtimeV1(first.state, access, changed);
    assert.equal(denied.accepted, false); assert.equal(denied.changed, false); assert.deepEqual(denied.state, first.state);
  }
  const again = rt.settleEarthRealtimeV1(first.state, access, one);
  assert.equal(again.accepted, true); assert.equal(again.changed, false); assert.deepEqual(again.state, first.state);
});

test('bounded receipt details keep a permanent monotone replay floor and never reset after old records are pruned', () => {
  let state = null, first;
  for (let index = 0; index < LIMIT + 5; index++) {
    const value = bound(state, `round-${index}`); first ??= value;
    const result = rt.settleEarthRealtimeV1(state, access, value);
    assert.equal(result.accepted, true, result.message);
    assert.equal(earth.earthOkavangoSuccessorV171(state, result.state, access.fieldAdmission), true);
    state = JSON.parse(JSON.stringify(result.state));
  }
  assert.equal(state.realtimeReceiptsV1.recent.length, LIMIT);
  assert.equal(state.realtimeReceiptsV1.nextSequence, LIMIT + 6);
  assert.equal(state.orders.length, 0, 'Aborted receipts acknowledge zero game orders, without granting a reward.');
  const replay = rt.settleEarthRealtimeV1(state, access, first);
  assert.equal(replay.accepted, false); assert.equal(replay.changed, false); assert.deepEqual(replay.state, state);
  for (const damage of [
    { ...state.realtimeReceiptsV1, nextSequence: 1 },
    { ...state.realtimeReceiptsV1, recent: state.realtimeReceiptsV1.recent.slice(1) },
    { ...state.realtimeReceiptsV1, version: 2 },
  ]) assert.notEqual(earth.inspectEarthOkavangoV171({ ...state, realtimeReceiptsV1: damage }, OWNER).status, 'valid');
});

test('old campaign saves retain their fields and single-command rules; adding a receipt cannot hide arbitrary batch edits', () => {
  const prior = earth.commitEarthOkavangoV171(null, { kind: 'choose-zone', zone: 'papyrus' }, access).state;
  assert.equal(prior.realtimeReceiptsV1, undefined);
  assert.deepEqual(saves.parseSaveImport(saves.exportSave({ ...save, earthV171: prior })).save.earthV171, prior);
  const migrated = rt.settleEarthRealtimeV1(prior, access, bound(prior, 'migrated', receipt()));
  assert.equal(migrated.accepted, true, migrated.message);
  assert.equal(earth.earthOkavangoSuccessorV171(prior, migrated.state, access.fieldAdmission), true);
  assert.deepEqual(migrated.state.orders.slice(0, prior.orders.length), prior.orders);
  const changed = structuredClone(migrated.state); changed.orders[0].zone = 'bank';
  assert.equal(earth.earthOkavangoSuccessorV171(prior, changed, access.fieldAdmission), false);
  const extra = earth.commitEarthOkavangoV171(migrated.state, { kind: 'begin-orbit' }, access);
  assert.equal(extra.accepted, true);
  const forgedBatch = structuredClone(extra.state);
  forgedBatch.realtimeReceiptsV1.recent.at(-1).afterOrders = forgedBatch.orders.length;
  assert.equal(earth.earthOkavangoSuccessorV171(prior, forgedBatch, access.fieldAdmission), false,
    'Even a valid ordinary extra command cannot be smuggled into this receipt.');
  const rewound = structuredClone(migrated.state); delete rewound.realtimeReceiptsV1;
  assert.equal(earth.earthOkavangoSuccessorV171(migrated.state, rewound, access.fieldAdmission), false);
});

test('the actual host and handoff keep the scene on refusal, then acknowledge once and close after acceptance', () => {
  const { storage } = memory(), session = started(storage); session.prepareReceipt(receipt());
  let allow = false, calls = 0, closes = 0; const notices = [];
  const conclude = callback('onConclude', 'app/game/EarthOkavangoV171.tsx')({
    inPerson: { onSettle: () => { calls++; return allow; } }, setRealtime: value => { assert.equal(value, null); closes++; },
  });
  const reported = { current: false }, reporting = { current: false };
  const report = callback('reportReceipt')({ receipt: session.pendingReceipt, session, reported, reporting,
    onComplete: conclude, setResumeNotice: value => notices.push(value) });
  report(); assert.equal(calls, 1); assert.equal(closes, 0); assert.equal(reported.current, false); assert.ok(session.inspect().save);
  allow = true; report(); report();
  assert.equal(calls, 2); assert.equal(closes, 1); assert.equal(reported.current, true); assert.equal(session.inspect().save, null);
  assert.match(notices[0], /pas enregistré/);
});

test('the actual host pauses on checkpoint refusal and its explicit retry unblocks only after persistence succeeds', () => {
  const { storage } = memory(), session = started(storage), write = storage.setItem, states = [];
  const latestPersistence = { current: null };
  const persist = callback('persist')({ session, latestPersistence, setResumeNotice: () => {}, setPersistenceBlocked: value => states.push(value) });
  storage.setItem = () => { throw Error('quota'); };
  assert.equal(persist(payload(20)), false); assert.equal(states.at(-1), true);
  assert.equal(session.inspect().save.snapshot.elapsed, 10); assert.equal(latestPersistence.current.elapsed, 20);
  storage.setItem = write;
  assert.equal(persist(latestPersistence.current), true); assert.equal(states.at(-1), false);
  assert.equal(session.inspect().save.snapshot.elapsed, 20);
});

test('future terminal data and changed clinical configuration remain preserved, and reentrant acknowledgement cannot write twice', () => {
  const { storage, data } = memory(), run = started(storage); run.prepareReceipt(receipt());
  const changed = new Session(spec(null, { configuration: { level: level.level.id, clinical: { legLeft: 'fitted' } } }), { storage });
  assert.equal(changed.inspect().compatible, false); assert.equal(changed.start(changed.inspect().save).ok, false);
  let calls = 0;
  assert.equal(run.finish(() => {
    calls++; assert.equal(run.finish(() => { calls++; return true; }).ok, false); return false;
  }).ok, false);
  assert.equal(calls, 1);
  const key = [...data.keys()][0], raw = JSON.parse(data.get(key)); raw.snapshot.earthRealtimeTerminalV1.version = 2;
  const preserved = JSON.stringify(raw); storage.setItem(key, preserved);
  const future = new Session(spec(), { storage });
  assert.equal(future.inspect().compatible, false); assert.equal(future.start(future.inspect().save).ok, false);
  assert.equal(data.get(key), preserved);
});


test('legacy neutral checkpoints migrate additively without relaxing equipment, clinical or explicit owner bindings', () => {
  const { storage } = memory();
  const legacyConfiguration = { level: level.level.id, loadout: ['wristblades'], inventory: { arrows: 4 }, appearance: {}, choices: {} };
  const original = new Session(spec(null, { configuration: legacyConfiguration }), { storage });
  assert.equal(original.start().ok, true); assert.equal(original.persist(payload(10)).ok, true);
  const modernConfiguration = { ...legacyConfiguration, prostheticsVisualV1: null, playerRecoverySpeedV1: 1,
    playerInjuryModeV1: 'standard', settlementOwnerV1: { owner: OWNER, hullInstanceId: access.hullInstanceId } };
  const modernSpec = spec(null, { configuration: modernConfiguration });
  const modern = new Session(modernSpec, { storage });
  const observed = modern.inspect(); assert.equal(observed.compatible, true);
  assert.deepEqual(observed.save.configuration, legacyConfiguration, 'Inspect does not rewrite the old checkpoint.');
  for (const change of [ { loadout: ['spear'] }, { inventory: { arrows: 3 } }, { prostheticsVisualV1: { missingArms: ['left-arm'] } },
    { playerRecoverySpeedV1: .8 }, { playerInjuryModeV1: 'immersive' },
    { settlementOwnerV1: { owner: OWNER, hullInstanceId: 'foreign-hull' } } ]) {
    const incompatible = new Session({ ...modernSpec, configuration: { ...modernConfiguration, ...change } }, { storage });
    assert.equal(incompatible.inspect().compatible, false);
    assert.equal(incompatible.start(incompatible.inspect().save).ok, false);
  }
  assert.equal(modern.start(observed.save).ok, true);
  assert.deepEqual(modern.resumeSnapshot, payload(10).snapshot);
  assert.equal(modern.prepareReceipt(receipt()).ok, true);
  assert.deepEqual(modern.inspect().save.configuration, modernConfiguration);
  const held = modern.pendingReceipt;
  const newerCounter = new Session({ ...modernSpec, settlementContextV1: { ...modernSpec.settlementContextV1, sequence: 12 } }, { storage });
  assert.equal(newerCounter.start(newerCounter.inspect().save).ok, true);
  assert.deepEqual(newerCounter.pendingReceipt, held, 'The terminal identity is never reissued with the newer context.');
  const foreign = new Session({ ...modernSpec, configuration: { ...modernConfiguration,
    settlementOwnerV1: { owner: OWNER, hullInstanceId: 'other-hull' } },
    settlementContextV1: { ...modernSpec.settlementContextV1, hullInstanceId: 'other-hull' } }, { storage });
  assert.equal(foreign.inspect().compatible, false, 'An explicit recorded hull cannot migrate into another one.');
});
