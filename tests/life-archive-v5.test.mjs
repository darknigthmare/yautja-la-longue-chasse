import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { enforcerEligibleCampaignV5, enforcerFixtureCanvasExportsV5 } from './helpers/enforcer-pursuit-v5-fixture.mjs';

const qa = await nativeApprenticeQaV3({ canvas: true, canvasExports: [...enforcerFixtureCanvasExportsV5,
  'configureEnforcerPursuitV5', 'enforcerPursuitPayloadV5', 'serializeActiveHuntCheckpoint',
  'isRestorableEnforcerPursuitV5', 'isRestorableHuntArchive'], modules: [
  'app/game/systems/enforcerPursuitV5.ts', 'app/game/systems/completeArchive.ts',
  'app/game/systems/campaignSlots.ts', 'app/game/systems/activeHuntSave.ts',
] });
const h = qa.canvas, saves = qa.load('app/game/save.ts'), data = qa.load('app/game/data.ts');
const enforcer = qa.load('app/game/systems/enforcerPursuitV5.ts');
const archives = qa.load('app/game/systems/completeArchive.ts'), slots = qa.load('app/game/systems/campaignSlots.ts');
const hunts = qa.load('app/game/systems/activeHuntSave.ts'), copy = value => JSON.parse(JSON.stringify(value));
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document'), originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false, hasFocus: () => true } });
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [], locks: {
  async request(_name, _options, callback) { return callback({ name: 'yautja-full-archive-transfer' }); },
} } });
test.after(() => { for (const [key, descriptor] of [['document', originalDocument], ['navigator', originalNavigator]])
  if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; });

function storage(entries = []) {
  const values = new Map(entries), writes = [];
  return { values, writes, getItem: key => values.get(key) ?? null,
    setItem(key, value) { writes.push(['set', key]); values.set(key, value); },
    removeItem(key) { writes.push(['remove', key]); values.delete(key); } };
}
const stable = store => [...store.values].sort(([a], [b]) => a.localeCompare(b));
const eligible = enforcerEligibleCampaignV5(qa);
function apply(save, command) {
  const result = enforcer.actEnforcerPursuitV5(save, { ...command, expectedRevision: save.enforcerPursuitV5?.revision ?? 0 });
  assert.equal(result.ok, true, result.message); return result.save;
}
let pursuit = apply(copy(eligible), { type: 'start', destination: enforcer.enforcerHuntDepartureV5(eligible, 'jungle-vey') });
pursuit = apply(pursuit, { type: 'enter', runId: pursuit.enforcerPursuitV5.active.runId });
const run = pursuit.enforcerPursuitV5.active, hunt = enforcer.createEnforcerPursuitHuntV5();
const state = h.makeGameState(hunt.mission, pursuit.loadout, pursuit.inventory, run.difficultyId, pursuit.appearance,
  true, false, 1, undefined, undefined, undefined, undefined, hunt.level);
h.configureEnforcerPursuitV5(state, { runId: run.runId, contextKey: run.contextKey, maxProtection: run.maxProtection }, run.difficultyId);
const persistence = h.enforcerPursuitPayloadV5(state); assert.ok(persistence);
pursuit = apply(pursuit, { type: 'checkpoint', runId: run.runId, persistence });
assert.equal(h.isRestorableEnforcerPursuitV5(persistence, pursuit.enforcerPursuitV5.active), true);

function ordinarySidecar(save) {
  const mission = data.MISSION_BY_ID['jungle-vey'];
  const state = h.makeGameState(mission, save.loadout, save.inventory, save.settings.difficultyId, save.appearance, true, false, 1);
  const snapshot = h.serializeActiveHuntCheckpoint(h.captureCheckpoint(state, 'resume'), state.nextCheckpointIndex);
  assert.equal(h.isRestorableHuntArchive(snapshot, null), true);
  const result = hunts.normalizeActiveHuntSave({ version: hunts.ACTIVE_HUNT_SAVE_VERSION, runtimeRevision: hunts.ACTIVE_HUNT_RUNTIME_REVISION,
    ownerSaveCreatedAt: save.createdAt, missionId: mission.id, difficultyId: save.settings.difficultyId,
    encounterRun: save.missionProgress[mission.id].attempts, runId: 'ordinary-suspended-hunt', sequence: 1,
    startedAt: save.createdAt, savedAt: save.updatedAt, configuration: { inventory: save.inventory, loadout: save.loadout,
      appearance: save.appearance, visualOptions: { screenShake: true, reducedGore: false, highContrastVision: false } },
    snapshot, retryCheckpoint: null });
  assert.ok(result); return result;
}

/** Execute the actual frontend callbacks, including its dynamic module load.
 * The loader returns the production Canvas reader compiled by the fixture. */
function frontend(store, { failLoad = false } = {}) {
  const source = ts.createSourceFile('CampaignFrontEnd.tsx', readFileSync('app/game/CampaignFrontEnd.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let runSource; const handlers = {}, trace = { loads: 0, messages: [], catalogs: [], mounts: [] };
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'run') runSource = node.initializer.arguments[0].getText(source);
    if (ts.isJsxAttribute(node) && ['onPrepareImport', 'onImport'].includes(node.name.getText(source))) handlers[node.name.getText(source)] = node.initializer.expression.getText(source);
    ts.forEachChild(node, visit);
  }; visit(source);
  const scope = { operation: { current: false }, generation: { current: 0 }, menuGeneration: 0, alive: { current: true },
    validId: id => slots.CAMPAIGN_SLOT_IDS.includes(id), prepareCampaignSlotImport: (id, text) => slots.prepareCampaignSlotImport(id, text, store),
    importCampaignSlot: (preview, _storage, runtime) => { trace.completion = slots.importCampaignSlot(preview, store, runtime); return trace.completion; },
    setBusy() {}, setMessage: value => trace.messages.push(value), setCatalog: value => trace.catalogs.push(value),
    setEntry: value => trace.mounts.push(value), flushSync: action => action(), currentModeCampaign: () => null,
    setModeCampaign() {}, mainMenuBrowserShipContextV81: () => ({ personalShipAvailable: false }), setModeContext() {},
    require: specifier => { assert.equal(specifier, './HuntCanvas'); trace.loads++; if (failLoad) throw Error('chunk unavailable');
      return { isRestorableEnforcerPursuitV5: h.isRestorableEnforcerPursuitV5 }; },
  };
  const evaluate = expression => {
    const code = ts.transpileModule(`const callback = (${expression}); return callback;`, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
    return new Function('scope', `with (scope) { ${code} }`)(scope);
  };
  scope.run = evaluate(runSource);
  return { scope, trace, prepare: evaluate(handlers.onPrepareImport), confirm: evaluate(handlers.onImport) };
}

test('a complete archive cannot give the same hunter an active interception and a separately valid ordinary hunt', () => {
  const ordinary = ordinarySidecar(eligible), cleanStore = storage([[saves.SAVE_STORAGE_KEY, JSON.stringify(eligible)],
    [hunts.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify(ordinary)]]);
  assert.ok(archives.parseCompleteArchive(archives.createCompleteArchive(eligible, cleanStore).serialized).archive,
    'the ordinary hunt is valid before combining scenes');
  const source = storage([[saves.SAVE_STORAGE_KEY, JSON.stringify(pursuit)]]);
  const valid = archives.createCompleteArchive(pursuit, source).archive;
  assert.ok(archives.parseCompleteArchive(JSON.stringify(valid)).archive);
  const invalid = copy(valid); invalid.attachments.activeHunt = ordinary;
  assert.equal(archives.parseCompleteArchive(JSON.stringify(invalid)).failure, 'incompatible-hunt');
  const destination = storage(), before = stable(destination);
  assert.throws(() => archives.prepareCompleteArchiveImport(invalid, destination), /incompatible-hunt/);
  const plan = archives.prepareCompleteArchiveImport(valid, destination);
  plan.archive.attachments.activeHunt = ordinary;
  assert.throws(() => archives.importCompleteArchive(plan, destination), /changé/);
  assert.deepEqual(stable(destination), before); assert.equal(destination.writes.length, 0);
  source.values.set(hunts.ACTIVE_HUNT_STORAGE_KEY, JSON.stringify(ordinary));
  const sourceBefore = stable(source);
  assert.throws(() => archives.createCompleteArchive(pursuit, source), /incompatible-hunt/);
  assert.deepEqual(stable(source), sourceBefore); assert.equal(source.writes.length, 0);
});

test('the actual menu confirms a readable interception through the lazy native reader and keeps the import unactivated', async () => {
  const store = storage(), ui = frontend(store), prepared = ui.prepare(1, saves.exportSave(pursuit));
  assert.equal(prepared.ok, true, prepared.message); assert.equal(ui.trace.loads, 0); assert.equal(store.writes.length, 0);
  ui.confirm(prepared.preview); const result = await ui.trace.completion;
  assert.equal(result.ok, true, result.message); assert.equal(ui.trace.loads, 1);
  assert.equal(store.getItem(saves.SAVE_STORAGE_KEY), null); assert.equal(result.catalog.activeSlotId, null);
  assert.deepEqual(store.writes, [['set', slots.campaignSlotStorageKey(1)]]);
  const archived = JSON.parse(store.getItem(slots.campaignSlotStorageKey(1))).checkpoints[0].archive;
  const restored = archives.parseCompleteArchive(JSON.stringify(archived)); assert.ok(restored.archive, restored.failure);
  assert.deepEqual(restored.archive.campaign.enforcerPursuitV5, pursuit.enforcerPursuitV5);
  assert.equal(h.isRestorableEnforcerPursuitV5(restored.archive.campaign.enforcerPursuitV5.active.persistence,
    restored.archive.campaign.enforcerPursuitV5.active), true);
});

test('a structurally accepted but physically unreadable interception is refused at real menu confirmation before any write', async () => {
  const corrupt = copy(pursuit), run = corrupt.enforcerPursuitV5.active;
  run.persistence.snapshot.checkpoint.player.velocityX = 'damaged-body';
  run.persistence.snapshot.checksum = hunts.activeHuntSnapshotChecksum(JSON.stringify(run.persistence.snapshot.checkpoint));
  corrupt.enforcerPursuitV5.lastCommand.persistence = copy(run.persistence);
  assert.ok(saves.parseSaveImport(JSON.stringify(corrupt)).save, 'bounded journal validation alone admits this candidate');
  assert.equal(h.isRestorableEnforcerPursuitV5(run.persistence, run), false, 'the full body decoder detects the damage');
  const store = storage(), ui = frontend(store), before = stable(store), prepared = ui.prepare(1, JSON.stringify(corrupt));
  assert.equal(prepared.ok, true, prepared.message); ui.confirm(prepared.preview);
  const result = await ui.trace.completion;
  assert.equal(result.failure, 'invalid-archive'); assert.equal(ui.trace.loads, 1);
  assert.equal(store.writes.length, 0); assert.deepEqual(stable(store), before);
});

test('menu generation, owner bytes and a missing runtime cannot outlive an awaited interception read', async () => {
  for (const change of ['generation', 'unmount', 'foreign-owner']) {
    const store = storage(), ui = frontend(store), prepared = ui.prepare(1, saves.exportSave(pursuit));
    assert.equal(prepared.ok, true); ui.confirm(prepared.preview);
    if (change === 'generation') ui.scope.generation.current++;
    if (change === 'unmount') ui.scope.alive.current = false;
    if (change === 'foreign-owner') store.values.set(saves.SAVE_STORAGE_KEY, JSON.stringify(saves.defaultSave('2026-12-10T18:00:00.000Z')));
    const before = stable(store), result = await ui.trace.completion;
    assert.equal(result.failure, 'save-conflict', change + ': ' + result.message);
    assert.equal(store.writes.length, 0); assert.deepEqual(stable(store), before);
  }
  const store = storage(), prepared = slots.prepareCampaignSlotImport(1, saves.exportSave(pursuit), store);
  assert.equal((await slots.importCampaignSlot(prepared.preview, store)).failure, 'invalid-archive', 'the storage API requires the native reader too');
  assert.equal(store.writes.length, 0);
});

test('a failed lazy load preserves the preview for a later retry; historical imports never request the Canvas reader', async () => {
  const store = storage(), failed = frontend(store, { failLoad: true }), prepared = failed.prepare(1, saves.exportSave(pursuit));
  failed.confirm(prepared.preview); assert.equal((await failed.trace.completion).failure, 'invalid-archive');
  assert.equal(store.writes.length, 0);
  const retry = frontend(store); retry.confirm(prepared.preview);
  assert.equal((await retry.trace.completion).ok, true); assert.equal(retry.trace.loads, 1);
  const oldStore = storage(), old = frontend(oldStore), legacy = old.prepare(1, saves.exportSave(saves.defaultSave('2026-12-10T19:00:00.000Z')));
  assert.equal(legacy.ok, true); old.confirm(legacy.preview);
  assert.equal((await old.trace.completion).ok, true); assert.equal(old.trace.loads, 0);
});
