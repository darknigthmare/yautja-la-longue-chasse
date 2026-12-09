import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const N = loader.load('app/game/systems/homeworldTraversalNavigationIntentV239.ts');
const C = loader.load('app/game/systems/homeworldTraversalCheckpointV236.ts');
const E = loader.load('app/game/systems/homeworldExplorationV232.ts');
const M = loader.load('app/game/systems/mobility/ledger.ts');
const S = loader.load('app/game/save.ts');
const owner = '2026-12-04T09:00:00.000Z';
const sites = E.explorationSitesV232();
const siteTarget = (index = 0) => ({ x: sites[index].x, y: sites[index].y, label: sites[index].label, siteId: sites[index].id });
const siteIntent = (index = 0) => ({ version: 239, target: siteTarget(index), interrupted: null });
const cleared = () => ({ version: 239, target: null, interrupted: null });
const transportIntent = () => ({ version: 239,
  target: { x: 47586, y: 31670, label: 'Retrouver mon véhicule', transportId: 'clan_hoverbike' }, interrupted: siteTarget() });
const clone = value => JSON.parse(JSON.stringify(value));

function fixture() {
  const save = S.defaultSave(owner); save.profile.rankId = 'blooded'; save.profile.honor = 300; save.profile.clanMarks = 10000;
  save.mobilityV1 = M.createMobilityLedger(owner); save.mobilityV1.circulationPermit = true;
  const bought = M.actMobility(save, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420, expectedRevision: 0, ownerCreatedAt: owner });
  assert.equal(bought.accepted, true, bought.message); save.mobilityV1 = bought.state; save.profile.clanMarks = bought.clanMarks;
  const baseline = C.createTraversalBaselineV236(save, { modelId: 'clan_hoverbike', isMount: false });
  const checkpoint = C.newTraversalCheckpointV236(baseline, 'run-navigation-239', 'lease-navigation-239', owner);
  return { save, checkpoint };
}
function memory() {
  const values = new Map(); let writes = 0;
  return { get writes() { return writes; }, getItem: key => values.get(key) ?? null,
    setItem(key, value) { writes++; values.set(key, String(value)); }, removeItem: key => values.delete(key) };
}
const garageFile = 'app/game/MobilityGarage.tsx';
const garageSource = ts.createSourceFile(garageFile, fs.readFileSync(garageFile, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function initializer(name, scope) {
  let node;
  const walk = candidate => {
    if (ts.isVariableDeclaration(candidate) && ts.isIdentifier(candidate.name) && candidate.name.text === name) node = candidate.initializer;
    ts.forEachChild(candidate, walk);
  };
  walk(garageSource); assert.ok(node, 'actual Garage initializer ' + name);
  const source = ts.transpileModule(`exports.callback = (${node.getText(garageSource)});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const output = {}; new Function(...Object.keys(scope), 'exports', source)(...Object.values(scope), output);
  return output.callback;
}
/** Execute the real production callback with real checkpoint operations and an in-memory storage port. */
function garage(save, checkpoint, db) {
  let storage = db, stamps = 0;
  const checkpointRef = { current: checkpoint }, pendingCheckpointRef = { current: null }, messages = [];
  const preserve = initializer('preserveTraversal', {
    save, checkpointRef, pendingCheckpointRef, openWorld: { onTraversalReturnV236() {} }, setMessage: text => messages.push(text),
    writeTraversalCheckpointV236: (next, previous) => C.writeTraversalCheckpointV236(next, previous, storage),
    ownsTraversalCheckpointV236: expected => C.ownsTraversalCheckpointV236(expected, storage),
    traversalBaselineMatchesV236: C.traversalBaselineMatchesV236,
    validTraversalNavigationIntentV239: N.validTraversalNavigationIntentV239,
    cloneTraversalNavigationIntentV239: N.cloneTraversalNavigationIntentV239,
    Date: class { toISOString() { return `2026-12-04T10:00:${String(++stamps).padStart(2, '0')}.000Z`; } },
  });
  const exit = navigationV239 => ({ runId: checkpoint.runId, setup: clone(checkpoint.baseline.setup), segments: [],
    ...(navigationV239 === undefined ? {} : { navigationV239 }) });
  return { preserve, exit, checkpointRef, pendingCheckpointRef, messages, get stamps() { return stamps; }, setStorage(value) { storage = value; } };
}

test('V239 validation: only bounded coherent guidance is accepted, without cached routes or gameplay snapshots', () => {
  for (const value of [cleared(), siteIntent(), transportIntent(), { version: 239, target: { x: 45000.5, y: 32000.25, label: 'Repère libre' }, interrupted: null }])
    assert.equal(N.validTraversalNavigationIntentV239(value), true);
  const invalid = [
    null, [], {}, { ...siteIntent(), version: 240 }, { ...siteIntent(), route: [] }, { version: 239, target: siteTarget() },
    { ...siteIntent(), interrupted: siteTarget(1) }, { ...cleared(), interrupted: siteTarget() },
    { ...transportIntent(), interrupted: transportIntent().target },
    ...[NaN, Infinity, -1, 96001, '45000'].map(x => ({ ...siteIntent(), target: { ...siteTarget(), x } })),
    { ...siteIntent(), target: { ...siteTarget(), y: 72001 } },
    ...['', '   ', 'x'.repeat(161), 'point\nsecret'].map(label => ({ ...siteIntent(), target: { ...siteTarget(), label } })),
    { ...siteIntent(), target: { ...siteTarget(), siteId: 'field-does-not-exist' } },
    { ...siteIntent(), target: { ...siteTarget(), x: siteTarget().x + sites[0].radius + 1 } },
    { ...siteIntent(), target: { ...siteTarget(), transportId: 'clan_hoverbike' } },
    { ...siteIntent(), target: { ...siteTarget(), siteId: undefined } },
    { ...siteIntent(), target: { ...siteTarget(), health: 100 } },
    ...['foot', 'unknown_transport', 'a'.repeat(97)].map(transportId => ({ ...transportIntent(), target: { ...transportIntent().target, transportId } })),
  ];
  for (const value of invalid) assert.equal(N.validTraversalNavigationIntentV239(value), false, JSON.stringify(value));
});

test('V239 cloning: live marker metadata is projected to persisted fields and resumed targets never alias the stored record', () => {
  const live = transportIntent(); live.target.kind = 'parked-transport'; live.target.key = 'transient-render-key';
  const projected = N.cloneTraversalNavigationIntentV239(live);
  assert.equal(N.validTraversalNavigationIntentV239(projected), true);
  assert.equal(Object.hasOwn(projected.target, 'kind'), false); assert.equal(Object.hasOwn(projected.target, 'key'), false);
  assert.equal(live.target.kind, 'parked-transport');
  const { checkpoint } = fixture(), stored = { ...checkpoint, navigationV239: projected }, before = clone(stored);
  const resumed = C.resumeTraversalCheckpointV236(stored);
  assert.deepEqual(resumed.navigationV239, projected);
  resumed.navigationV239.target.x++; resumed.navigationV239.interrupted.label = 'Modifié en mémoire';
  assert.deepEqual(stored, before);
  assert.equal(C.validTraversalCheckpointV236({ ...stored, navigationV239: { ...projected, target: { ...projected.target, transportId: 'kha_rha' } } }), false, 'a transport marker belongs to the original checkpoint transport');
});

test('V239 Garage: choosing and clearing a destination during pause persists without recording any simulation tick', () => {
  const { save, checkpoint } = fixture(), db = memory(); C.writeTraversalCheckpointV236(checkpoint, null, db);
  const g = garage(save, checkpoint, db), selected = siteIntent();
  assert.equal(g.preserve(g.exit(selected)), true);
  const saved = C.readTraversalCheckpointV236(db).checkpoint;
  assert.equal(saved.sequence, 1); assert.deepEqual(saved.segments, []); assert.deepEqual(saved.navigationV239, selected);
  selected.target.label = 'Caller mutation';
  assert.notEqual(g.checkpointRef.current.navigationV239.target.label, selected.target.label);
  assert.equal(C.resumeTraversalCheckpointV236(saved).state.tick, 0);
  assert.deepEqual(C.planTraversalReturnV236(save, saved), { accepted: true, lines: [], update: null });
  assert.equal(g.preserve(g.exit(cleared())), true);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint.navigationV239, cleared());
  assert.equal(g.checkpointRef.current.sequence, 2);
});

test('V239 Garage: an older caller preserves guidance, and unchanged navigation performs no redundant write', () => {
  const { save, checkpoint } = fixture(), db = memory(), cp = { ...checkpoint, navigationV239: transportIntent() };
  C.writeTraversalCheckpointV236(cp, null, db);
  const g = garage(save, cp, db), writes = db.writes;
  assert.equal(g.preserve(g.exit()), true); assert.equal(db.writes, writes); assert.equal(g.stamps, 0);
  assert.equal(g.preserve(g.exit(clone(cp.navigationV239))), true); assert.equal(db.writes, writes);
  const legacyTick = { ...g.exit(), segments: [[0,0,0,1]] };
  assert.equal(g.preserve(legacyTick), true);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint.navigationV239, cp.navigationV239);
  assert.notEqual(g.checkpointRef.current.navigationV239, cp.navigationV239, 'a new record owns its own metadata copy');
});

test('V239 Garage: quota failure retains the exact cloned navigation attempt and retry does not regenerate its timestamp', () => {
  const { save, checkpoint } = fixture(), db = memory(); C.writeTraversalCheckpointV236(checkpoint, null, db);
  const g = garage(save, checkpoint, db), selected = siteIntent(), exit = g.exit(selected);
  g.setStorage({ ...db, setItem() { throw Error('quota'); } });
  assert.equal(g.preserve(exit), false);
  const attempt = clone(g.pendingCheckpointRef.current.next);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, checkpoint);
  selected.target.label = 'Changed after failed write';
  assert.deepEqual(g.pendingCheckpointRef.current.next, attempt);
  g.setStorage(db);
  assert.equal(g.preserve(g.exit(clone(attempt.navigationV239))), true);
  assert.equal(g.stamps, 1); assert.equal(g.pendingCheckpointRef.current, null);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, attempt);
});

test('V239 Garage: ambiguous successful write is reconciled byte-for-byte before accepting the next paused selection', () => {
  const { save, checkpoint } = fixture(), db = memory(); C.writeTraversalCheckpointV236(checkpoint, null, db);
  const g = garage(save, checkpoint, db); let unreadable = false, writes = 0;
  g.setStorage({
    ...db,
    setItem(key, value) { writes++; db.setItem(key, value); unreadable = true; },
    getItem(key) { if (key === C.TRAVERSAL_CHECKPOINT_KEY_V236 && unreadable) { unreadable = false; throw Error('readback'); } return db.getItem(key); },
  });
  assert.equal(g.preserve(g.exit(siteIntent())), false);
  const recorded = C.readTraversalCheckpointV236(db).checkpoint;
  assert.deepEqual(recorded.navigationV239, siteIntent());
  assert.equal(g.preserve(g.exit(siteIntent())), true);
  assert.equal(writes, 1); assert.equal(g.stamps, 1); assert.equal(g.pendingCheckpointRef.current, null);
  g.setStorage(db);
  assert.equal(g.preserve(g.exit(siteIntent(1))), true);
  const changed = C.readTraversalCheckpointV236(db).checkpoint;
  assert.equal(changed.sequence, 2); assert.deepEqual(changed.navigationV239, siteIntent(1)); assert.deepEqual(changed.segments, []);
});

test('V239 ownership: a stale tab cannot replace another lease navigation and claiming cannot change its intent in the same write', () => {
  const { save, checkpoint } = fixture(), db = memory(); C.writeTraversalCheckpointV236(checkpoint, null, db);
  const g = garage(save, checkpoint, db); g.preserve(g.exit(siteIntent()));
  const previous = C.readTraversalCheckpointV236(db).checkpoint;
  const claim = { ...previous, sequence: previous.sequence + 1, leaseId: 'lease-other-239' };
  assert.equal(C.writeTraversalCheckpointV236({ ...claim, navigationV239: siteIntent(1) }, previous, db).persisted, false);
  assert.equal(C.writeTraversalCheckpointV236(claim, previous, db).persisted, true);
  assert.equal(g.preserve(g.exit(siteIntent(1))), false);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, claim);
  assert.equal(g.preserve(g.exit(siteIntent(1))), false, 'retrying the old lease stays refused');
  assert.equal(C.writeTraversalCheckpointV236({ ...claim, sequence: claim.sequence + 1, navigationV239: siteIntent(1) }, claim, db).persisted, true);
});

test('V239 compatibility: historical absent metadata stays absent; malformed or future guidance never overwrites a checkpoint', () => {
  const { save, checkpoint } = fixture(), db = memory();
  const historical = clone(checkpoint), raw = JSON.stringify(historical);
  db.setItem(C.TRAVERSAL_CHECKPOINT_KEY_V236, raw);
  assert.equal(C.validTraversalCheckpointV236(historical), true);
  assert.deepEqual(C.readTraversalCheckpointV236(db).checkpoint, historical);
  assert.equal(Object.hasOwn(C.resumeTraversalCheckpointV236(historical), 'navigationV239'), false);
  const g = garage(save, historical, db);
  const invalid = { ...siteIntent(), version: 240 };
  assert.equal(g.preserve(g.exit(invalid)), false);
  assert.equal(g.pendingCheckpointRef.current, null); assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), raw);
  const foreignTransport = transportIntent(); foreignTransport.target.transportId = 'kha_rha';
  assert.equal(N.validTraversalNavigationIntentV239(foreignTransport), true, 'the model exists but is not this outing transport');
  assert.equal(g.preserve(g.exit(foreignTransport)), false);
  assert.equal(g.pendingCheckpointRef.current, null); assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), raw);
  const future = JSON.stringify({ ...historical, navigationV239: invalid });
  db.setItem(C.TRAVERSAL_CHECKPOINT_KEY_V236, future);
  assert.equal(C.readTraversalCheckpointV236(db).checkpoint, null);
  assert.equal(C.writeTraversalCheckpointV236(checkpoint, null, db).persisted, false);
  assert.equal(db.getItem(C.TRAVERSAL_CHECKPOINT_KEY_V236), future);
});

test('V239 authority: navigation never changes a replayed pose, discovery, transport wear or settlement reward', () => {
  const { save, checkpoint } = fixture(), recorded = { ...checkpoint, sequence: 1, segments: [[1,0,0,120]] };
  const plain = C.resumeTraversalCheckpointV236(recorded), settlement = C.planTraversalReturnV236(save, recorded);
  const remoteTransport = transportIntent(); remoteTransport.target.x = 90000; remoteTransport.target.y = 70000;
  for (const navigationV239 of [siteIntent(25), remoteTransport, cleared()]) {
    const withGuidance = { ...recorded, navigationV239 };
    assert.equal(C.validTraversalCheckpointV236(withGuidance), true);
    assert.deepEqual(C.resumeTraversalCheckpointV236(withGuidance).state, plain.state);
    assert.deepEqual(C.planTraversalReturnV236(save, withGuidance), settlement);
  }
});
