import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync, stop } from 'esbuild';
import { createRequire } from 'node:module';

const bundle = buildSync({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as CP from './app/game/systems/homeworldTraversalCheckpointV236';
export * as N from './app/game/systems/homeworldTraversalNavigationIntentV239';
export { createMobilityLedger } from './app/game/systems/mobility/ledger';
export { emptyMobilityLevels } from './app/game/systems/mobility/catalogue';
` }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
stop(); const loaded = { exports: {} };
new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const { W, CP, N, createMobilityLedger, emptyMobilityLevels } = loaded.exports;
const owner = '2026-12-11T00:00:00.000Z';
const reference = 'dos-necajungle-jungle-hunter-backpack-amovible';
const content = { canopyFlightVersion: 264, canopyCarryVersion: 262, canopyEquipmentVersionV265: 265,
  rulesVersion: 2, companionMotionVersion: 246, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241 };
const selection = { modelId: 'canopy_glider', isMount: false };
function campaign() {
  const mobilityV1 = createMobilityLedger(owner); mobilityV1.circulationPermit = true;
  mobilityV1.owned.push({ id: 'canopy_glider', acquiredBy: 'quest', condition: 88, energy: 0,
    distance: 0, bond: 0, upgrades: emptyMobilityLevels() });
  return { createdAt: owner, profile: { rankId: 'blooded', honor: 300, clanMarks: 500 },
    appearance: { bodyMorphId: 'young', officialSelectionsV181: { dos: reference } },
    loadout: { weaponIds: [] }, inventory: { unlockedGearIds: [] }, homeworld: { expeditions: {} }, mobilityV1 };
}
function checkpoint(save = campaign(), versions = content) {
  const baseline = CP.createTraversalBaselineV236(save, selection, versions); assert.ok(baseline);
  return CP.newTraversalCheckpointV236(baseline, 'v265-policy-run-001', 'v265-policy-lease-001', owner);
}
function storage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
}

test('only an explicit V265 departure removes the false blocker from an unproduced dorsal reference', () => {
  const save = campaign(), before = structuredClone(save);
  for (const version of [262, 263, 264]) {
    const historicalSave = structuredClone(save); historicalSave.mobilityV1.owned[0].energy = 67;
    const old = CP.createTraversalBaselineV236(historicalSave, selection, { ...content, canopyFlightVersion: version, canopyEquipmentVersionV265: undefined });
    assert.ok(old); assert.equal(Object.hasOwn(old.setup, 'canopyEquipmentVersionV265'), false);
    assert.equal(old.setup.canopyCarryBackBlockedV262, true, 'the historical equipment contract is preserved');
    assert.equal(CP.traversalBaselineMatchesV236(checkpoint(historicalSave, { ...content, canopyFlightVersion: version, canopyEquipmentVersionV265: undefined }), historicalSave), true);
  }
  const current = checkpoint(save);
  assert.equal(current.baseline.setup.canopyEquipmentVersionV265, 265);
  assert.equal(current.baseline.setup.canopyFlightVersion, 264);
  assert.equal(current.baseline.setup.canopyCarryVersion, 262);
  assert.equal(current.baseline.setup.canopyCarryBackBlockedV262, false);
  assert.equal(CP.traversalBaselineMatchesV236(current, save), true);
  assert.deepEqual(save, before, 'references and inventory are not rewritten');
});

test('explicit backpack selection remains blocking in the recorded departure', () => {
  const save = campaign(); save.appearance.backpackIdV180 = 'field-pack';
  const cp = checkpoint(save);
  assert.equal(cp.baseline.setup.canopyCarryBackBlockedV262, true);
  assert.equal(CP.resumeTraversalCheckpointV236(cp).state.canopyCarryV262.backBlocked, true);
});

test('the setup codec accepts only supported policy with an existing recorded carry decision', () => {
  const setup = checkpoint().baseline.setup;
  assert.equal(W.validTravelSetupV227(setup), true);
  for (const value of [0, 264, 266, '265', null, false]) {
    assert.equal(W.validTravelSetupV227({ ...setup, canopyEquipmentVersionV265: value }), false, String(value));
  }
  assert.equal(W.validTravelSetupV227({ ...setup, canopyCarryVersion: undefined }), false);
  assert.equal(W.validTravelSetupV227({ ...setup, canopyCarryBackBlockedV262: undefined }), false);
  assert.equal(W.validTravelSetupV227({ ...setup, traversalMobilityVersion: undefined }), false);
  assert.equal(CP.createTraversalBaselineV236(campaign(), selection, { ...content, canopyEquipmentVersionV265: 266 }), null);
  assert.equal(CP.createTraversalBaselineV236(campaign(), selection, { ...content, canopyCarryVersion: undefined }), null);
  const foot = CP.createTraversalBaselineV236(campaign(), { modelId: 'foot', isMount: false }, content);
  assert.ok(foot); assert.equal(Object.hasOwn(foot.setup, 'canopyEquipmentVersionV265'), false);
  assert.equal(Object.hasOwn(foot.setup, 'canopyCarryVersion'), false);
});

test('recorded policy survives a real checkpoint serialization and leaves the physical state schema unchanged', () => {
  const original = checkpoint(), db = storage();
  assert.equal(CP.writeTraversalCheckpointV236(original, null, db).persisted, true);
  const cp = { ...original, sequence: original.sequence + 1, segments: [[0, 0, 0, 60]] };
  assert.equal(CP.writeTraversalCheckpointV236(cp, original, db).persisted, true);
  const loaded = CP.readTraversalCheckpointV236(db); assert.equal(loaded.failure, null);
  const resumed = CP.resumeTraversalCheckpointV236(loaded.checkpoint);
  assert.deepEqual(resumed.setup, cp.baseline.setup);
  assert.equal(resumed.state.canopyCarryV262.backBlocked, false);
  assert.equal(Object.hasOwn(resumed.state, 'canopyEquipmentVersionV265'), false, 'a departure policy is not a physics revision');
  const { canopyEquipmentVersionV265: ignored, ...withoutPolicy } = resumed.setup;
  assert.equal(ignored, 265);
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', cp.baseline, withoutPolicy, cp.segments, cp.baseline.levels), resumed.state,
    'physics consumes the recorded boolean; no catalogue lookup occurs while replaying');
});

test('an old record keeps its historical blocker after reload and is never silently upgraded', () => {
  const cp = checkpoint(campaign(), { ...content, canopyEquipmentVersionV265: undefined }), db = storage();
  assert.equal(CP.writeTraversalCheckpointV236(cp, null, db).persisted, true);
  const resumed = CP.resumeTraversalCheckpointV236(CP.readTraversalCheckpointV236(db).checkpoint);
  assert.equal(Object.hasOwn(resumed.setup, 'canopyEquipmentVersionV265'), false);
  assert.equal(resumed.state.canopyCarryV262.backBlocked, true);
  assert.equal(resumed.state.canopyFlightVersion, 264);
});

test('a newly occupied back invalidates continuation against the campaign, but never rewrites the saved replay', () => {
  const save = campaign(), cp = checkpoint(save), before = JSON.stringify(cp);
  save.appearance.backpackIdV180 = 'field-pack';
  assert.equal(CP.traversalBaselineMatchesV236(cp, save), false);
  assert.equal(CP.planTraversalReturnV236(save, cp).accepted, false);
  assert.equal(CP.resumeTraversalCheckpointV236(cp).state.canopyCarryV262.backBlocked, false);
  assert.equal(JSON.stringify(cp), before);
});

test('an unrelated remembered reference remains compatible while forged recorded eligibility is rejected against the campaign', () => {
  const save = campaign(), cp = checkpoint(save);
  delete save.appearance.officialSelectionsV181.dos;
  assert.equal(CP.traversalBaselineMatchesV236(cp, save), true);
  save.appearance.backpackIdV180 = 'field-pack';
  const blocked = checkpoint(save);
  blocked.baseline.setup.canopyCarryBackBlockedV262 = false;
  assert.equal(CP.validTraversalCheckpointV236(blocked), true, 'structural validation cannot attest equipment ownership');
  assert.equal(CP.traversalBaselineMatchesV236(blocked, save), false);
  assert.equal(CP.planTraversalReturnV236(save, blocked).accepted, false);
});

test('the explicit pickup intent survives cloning, serialization and resume without becoming an interaction command', () => {
  const cp = checkpoint();
  cp.navigationV239 = { version: 239, target: { x: 1200, y: 1200, label: 'Point de portage du Canopy', canopyPickupV265: true }, interrupted: null };
  assert.equal(N.validTraversalNavigationIntentV239(cp.navigationV239), true);
  assert.deepEqual(N.cloneTraversalNavigationIntentV239(cp.navigationV239), cp.navigationV239);
  assert.equal(CP.validTraversalCheckpointV236(cp), true);
  const resumed = CP.resumeTraversalCheckpointV236(JSON.parse(JSON.stringify(cp)));
  assert.deepEqual(resumed.navigationV239, cp.navigationV239);
  assert.deepEqual(resumed.segments, [], 'guidance creates no carry or interaction command');
  assert.equal(resumed.state.tick, 0);
});

test('pickup guidance rejects unknown values, mixed targets and incompatible departure policies', () => {
  const target = { x: 1200, y: 1200, label: 'Canopy', canopyPickupV265: true };
  for (const altered of [{ canopyPickupV265: false }, { canopyPickupV265: 'true' }, { canopyPickupV265: null },
    { transportId: 'canopy_glider' }, { siteId: 'invented-site' }, { execute: 'lift' }]) {
    assert.equal(N.validTraversalNavigationIntentV239({ version: 239, target: { ...target, ...altered }, interrupted: null }), false);
  }
  const old = checkpoint(campaign(), { ...content, canopyEquipmentVersionV265: undefined });
  old.navigationV239 = { version: 239, target, interrupted: null };
  assert.equal(CP.validTraversalCheckpointV236(old), false);
  const current = checkpoint();
  current.navigationV239 = { version: 239, target: { x: 1200, y: 1200, label: 'Transport', transportId: 'canopy_glider' }, interrupted: target };
  assert.equal(CP.validTraversalCheckpointV236(current), true, 'pickup may be an interrupted advisory destination');
  delete current.baseline.setup.canopyEquipmentVersionV265;
  assert.equal(CP.validTraversalCheckpointV236(current), false);
});
