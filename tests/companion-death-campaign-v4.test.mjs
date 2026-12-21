import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { nativeApprenticeQaV3 } from './helpers/apprentice-native-v3.mjs';
import { apprenticeNativeFixtureV3 } from './fixtures/apprentice-native-v3/campaign.mjs';
import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';

const extra = ['systems/hunterAppearanceIdentityV3', 'systems/companionDeathV4', 'systems/companionDeathCampaignV4', 'systems/planetArrival',
  'systems/activeHuntSave', 'systems/huntDepartureIdentityV5', 'systems/companionLoyaltyMasteryBridgeV26', 'systems/explorationProgress',
  'systems/galacticChronologyV1', 'systems/mimicrySaveReferencesV276', 'systems/playerProstheticsV1',
  'systems/clanShipOperations', 'systems/shipInsertionEnergy', 'huntSupportCampaignV2', 'fieldSupplyCampaignV3', 'biomaskCampaignBridgeV2', 'systems/biomaskIdentityV2', 'shipCatalogue'];
const { load, canvas } = await nativeApprenticeQaV3({ canvas: true,
  canvasExports: ['persistencePayloadFor', 'readCompanionDeathsV4'], modules: extra.map(file => `app/game/${file}.ts`) });
const saves = load('app/game/save.ts'), triad = load('app/game/systems/planetInsertion.ts');
const residence = load('app/game/systems/companionResidence.ts'), insertion = load('app/game/systems/huntInsertion.ts');
const death = load('app/game/systems/companionDeathV4.ts'), campaign = load('app/game/systems/companionDeathCampaignV4.ts');
const arrival = load('app/game/systems/planetArrival.ts'), active = load('app/game/systems/activeHuntSave.ts');
const bridge = load('app/game/systems/companionLoyaltyMasteryBridgeV26.ts');
const docking = load('app/game/systems/clanShipDocking.ts');
const { MISSION_BY_ID } = load('app/game/data.ts');
const clone = value => JSON.parse(JSON.stringify(value));

// Compile the actual callbacks rather than a second transaction implementation.
// Browser storage and React publication are the only test hosts below.
const ast = ts.createSourceFile('GameClient.tsx', readFileSync('app/game/GameClient.tsx', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function native(name, environment) {
  let expression;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name) expression = node.initializer.arguments[0].getText(ast);
    else if (ts.isFunctionDeclaration(node) && node.name?.text === name) expression = node.getText(ast);
    else ts.forEachChild(node, visit);
  };
  visit(ast); assert.ok(expression, `production callback ${name}`);
  const code = ts.transpileModule(`return (${expression});`, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None,
  } }).outputText;
  return new Function(...Object.keys(environment), code)(...Object.values(environment));
}

const f = apprenticeNativeFixtureV3(load, { id: 'apprentice-narek' });
let prepared = f.ready();
// One earlier, reducer-admitted physical extraction supplies actual V22 records.
// Scenario admission places bodies at extraction; no complete traversal is claimed.
const earlierWorld = load('app/game/systems/worldBlueprints.ts').worldBlueprintFor(f.profile.missionId);
const earlier = insertion.createHuntInsertion(f.plan, 'earlier-extraction-v4', earlierWorld);
for (const body of earlier.companions) { body.x = earlierWorld.extraction.x - body.width / 2; body.grounded = true; }
assert.equal(insertion.beginHuntCompanionBoarding(earlier, earlierWorld), true);
insertion.completeHuntCompanionBoarding(earlier);
prepared = f.hunt(prepared, f.plan, { insertionOutcome: insertion.huntInsertionOutcome(earlier, earlier.runId) }).save;
const undocked = docking.actClanShipDocking(prepared.clanShipDocking, { type: 'undock' }, { ownerCreatedAt: f.owner, personalShipId: f.shipId });
assert.equal(undocked.accepted, true, undocked.message);
prepared = { ...prepared, clanShipDocking: undocked.state };

function outing() {
  const ready = clone(prepared), missionId = 'volcano-bad-blood', runId = 'campaign-terminal-companion-v4';
  const encounterRun = ready.missionProgress[missionId].attempts;
  const bound = residence.bindCompanionResidenceMission(ready, { ownerCreatedAt: f.owner, missionId,
    encounterRun, shipId: f.shipId, insertion: f.plan });
  assert.equal(bound.accepted, true, bound.message);
  const landing = arrival.completePlanetArrivalHandoff(arrival.requestPlanetArrivalHandoff(arrival.createPlanetArrival({
    ownerCreatedAt: f.owner, missionId, encounterRun, runId, personalShipId: f.shipId,
    hunterPresetId: ready.appearance.presetId, insertion: f.plan })));
  const configuration = { inventory: ready.inventory, loadout: ready.loadout, appearance: ready.appearance,
    prostheticsV1: null, gauntletVariantId: 'standard', elapsedSeconds: 0, insertion: clone(f.plan), insertionShipId: f.shipId,
    visualOptions: { screenShake: true, reducedGore: false, highContrastVision: false } };
  const before = { ...ready, companionResidence: bound.state, planetArrival: landing, planetArrivalRun: {
    version: 1, ownerCreatedAt: f.owner, runId, startedAt: f.now, difficultyId: 'hunter', configuration } };
  assert.ok(saves.parseSaveImport(saves.exportSave(before)).save, 'real departure must be readable before the casualty');
  const state = canvas.makeGameState(MISSION_BY_ID[missionId], before.loadout, before.inventory, 'hunter', before.appearance,
    true, false, encounterRun, before.exploration, f.plan, runId, f.shipId);
  state.insertion.mortalityV4 = death.createCompanionMortalityV4(runId, missionId, encounterRun);
  const actor = state.insertion.companions.find(body => body.id === f.id);
  const lava = state.world.hazards.find(hazard => hazard.kind === 'lava');
  Object.assign(actor, { x: lava.x + 100, y: state.world.floorY - actor.height, order: 'hold' });
  insertion.hurtHuntCompanion(actor, actor.maxHealth + 1);
  state.elapsed = 2;
  const olderPayload = canvas.persistencePayloadFor(state); assert.ok(olderPayload);
  for (let frame = 0; frame < 120; frame++) { state.elapsed += .1; canvas.updateHuntInsertionCompanions(state, MISSION_BY_ID[missionId], .1); }
  assert.equal(actor.status, 'dead');
  const payload = canvas.persistencePayloadFor(state); assert.ok(payload);
  const receipts = canvas.readCompanionDeathsV4(payload, { runId, missionId, encounterRun, plan: f.plan });
  assert.equal(receipts?.length, 1, 'full native decoder must accept the played terminal state');
  const roster = triad.recordExpeditionDeathsV4(before.expeditionRoster, f.owner, runId, f.plan, f.shipId, receipts);
  assert.ok(roster);
  return { before, after: { ...before, expeditionRoster: roster }, runId, missionId, encounterRun, configuration, receipts, payload, olderPayload, state };
}

function storage() {
  const data = new Map(), writes = [];
  return { data, writes, failKey: null, uncertainKey: null, denyReadback: null,
    get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
    getItem(key) { if (this.denyReadback === key) { this.denyReadback = null; throw Error('readback unavailable'); } return data.get(key) ?? null; },
    setItem(key, value) {
      if (this.failKey === key) throw Error('quota exceeded');
      data.set(key, value); writes.push(key);
      if (this.uncertainKey === key) { this.uncertainKey = null; this.denyReadback = key; }
    }, removeItem(key) { data.delete(key); } };
}

test('a native loss is admitted only by its completed departure, and an older campaign cannot resurrect it', () => {
  const t = outing(), disk = storage();
  assert.equal(campaign.companionDeathWriteAllowedV4(t.before, t.after), true);
  const initial = saves.writeSaveWithStatus(t.before, disk); assert.equal(initial.persisted, true, initial.failure);
  const written = saves.writeSaveWithStatus(t.after, disk); assert.equal(written.persisted, true, written.failure);
  const imported = saves.parseSaveImport(saves.exportSave(written.save)); assert.ok(imported.save, imported.failure);
  assert.equal(campaign.companionDeathResumeAllowedV4(imported.save, t.runId, f.shipId, f.plan), true);
  const durable = disk.data.get(saves.SAVE_STORAGE_KEY);
  assert.equal(saves.writeSaveWithStatus(t.before, disk).persisted, false);
  assert.equal(disk.data.get(saves.SAVE_STORAGE_KEY), durable);
  assert.equal(campaign.companionDeathWriteAllowedV4(t.after, t.after), true, 'same receipt is idempotent');
  const relaxed = { ...t.after, settings: { ...t.after.settings, masterVolume: .2 } };
  assert.equal(saves.writeSaveWithStatus(relaxed, disk).persisted, true, 'unrelated settings stay usable');
  for (const change of [
    save => { save.planetArrival = null; save.planetArrivalRun = null; },
    save => { save.planetArrival.status = 'prepared'; },
    save => { save.planetArrival.runId = 'different-run'; },
    save => { save.planetArrival.encounterRun++; },
    save => { save.createdAt = '2030-01-01T00:00:00.000Z'; },
  ]) {
    const changed = clone(t.before); change(changed);
    assert.equal(campaign.companionDeathWriteAllowedV4(changed, t.after), false);
  }
});

test('resuming a real casualty keeps the survivor field mastery, excludes the dead and forbids a new departure', () => {
  const t = outing(), context = { missionId: t.missionId, encounterRun: t.encounterRun, runId: t.runId };
  const before = bridge.verifiedLoyaltyCombatForHuntV26(t.before, f.plan, f.shipId, context);
  assert.deepEqual(before.fieldRecords.map(row => row.id).sort(), [...f.plan.memberIds].sort());
  const resumed = bridge.verifiedLoyaltyCombatForHuntV26(t.after, f.plan, f.shipId, context);
  assert.deepEqual(resumed.fieldRecords, before.fieldRecords.filter(row => row.id === 'karhek'));
  assert.ok(load('app/game/systems/companionMasteryV22.ts').companionMasterySnapshotV22('karhek', resumed.fieldRecords[0]).xp > 0);
  assert.equal(triad.expeditionTrioReady(t.after.expeditionRoster, f.owner, f.shipId, f.plan), false);
  for (const session of [{ ...context, runId: 'next-run' }, { ...context, encounterRun: context.encounterRun + 1 }, undefined])
    assert.deepEqual(bridge.verifiedLoyaltyCombatForHuntV26(t.after, f.plan, f.shipId, session).fieldRecords, []);
  const modules = Object.assign({}, saves, triad, residence, campaign, load('app/game/systems/huntDepartureIdentityV5.ts'),
    ...['shipCatalogue', 'systems/playerProstheticsV1', 'systems/clanShipOperations', 'systems/shipInsertionEnergy',
      'huntSupportCampaignV2', 'fieldSupplyCampaignV3', 'biomaskCampaignBridgeV2', 'systems/biomaskIdentityV2', 'systems/hunterAppearanceIdentityV3'].map(file => load(`app/game/${file}.ts`)));
  modules.isJsonObject = native('isJsonObject', {});
  const normalize = native('normalizeHuntConfiguration', modules);
  assert.ok(normalize(t.after, t.after.planetArrivalRun), 'actual resume gate accepts this ongoing expedition');
  assert.ok(normalize(t.after, { ...t.after.planetArrivalRun, runId: 'next-writer-lease' }),
    'a legacy casualty belongs to its accepted arrival after writer ownership rotates');
  assert.equal(normalize(t.after, { ...t.after.planetArrivalRun,
    configuration: { ...t.configuration, departureRunIdV5: 'another-physical-departure' } }), null);
});

test('the real GameClient return section distinguishes the dead apprentice from the extracted survivor', () => {
  const t = outing(), survivor = t.state.insertion.companions.find(body => body.id === 'karhek');
  survivor.x = t.state.world.extraction.x - survivor.width / 2; survivor.grounded = true;
  assert.equal(insertion.beginHuntCompanionBoarding(t.state.insertion, t.state.world), true);
  insertion.completeHuntCompanionBoarding(t.state.insertion);
  const outcome = insertion.huntInsertionOutcome(t.state.insertion, t.runId);
  let section;
  const visit = node => {
    if (ts.isJsxElement(node) && node.openingElement.tagName.getText(ast) === 'section' &&
        node.openingElement.attributes.getText(ast).includes('aria-label="Bilan de la triade"')) section = node;
    else ts.forEachChild(node, visit);
  };
  visit(ast); assert.ok(section);
  const code = ts.transpileModule(`return (${section.getText(ast)});`, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, jsx: ts.JsxEmit.React,
  } }).outputText;
  const render = new Function('React', 'lastResult', 'expeditionMember', code);
  const html = renderToStaticMarkup(render(React, { insertionOutcome: outcome }, triad.expeditionMember));
  assert.match(html, /Narek[^<]*décédé dans la lave/);
  assert.match(html, /Ka’rhek[^<]*extrait — apte au prochain départ/);
  assert.doesNotMatch(html, /Narek[^<]*extrait/);
});

function client(t = outing()) {
  const disk = storage();
  const stored = saves.writeSaveWithStatus(t.before, disk); assert.equal(stored.persisted, true, stored.failure);
  const first = active.writeActiveHuntSave({ version: 1, runtimeRevision: active.ACTIVE_HUNT_RUNTIME_REVISION,
    ownerSaveCreatedAt: f.owner, missionId: t.missionId, encounterRun: t.encounterRun, difficultyId: 'hunter',
    runId: t.runId, sequence: 1, startedAt: f.now, savedAt: f.now, configuration: t.configuration,
    snapshot: t.olderPayload.snapshot, retryCheckpoint: t.olderPayload.retryCheckpoint }, { storage: disk });
  assert.equal(first.persisted, true, first.failure); disk.writes.length = 0;
  const env = Object.assign({}, triad, campaign, active, load('app/game/shipCatalogue.ts'),
    load('app/game/systems/explorationProgress.ts'), load('app/game/systems/galacticChronologyV1.ts'),
    load('app/game/systems/mimicrySaveReferencesV276.ts'), load('app/game/biomaskCampaignBridgeV2.ts'), {
      readCompanionDeathsFromCanvasV4: canvas.readCompanionDeathsV4,
      entry: { ownerCreatedAt: f.owner }, sessionAliveRef: { current: true }, saveRef: { current: stored.save },
      activeHuntSessionRef: { current: { ...first.save, lastPersisted: first.save, lastAttempted: first.save } },
      activeHuntWriteFailureRef: { current: null }, missionSettlementRef: { current: false },
      pendingTerminalRunRef: { current: null }, pendingTrophyCommitRef: { current: null },
      pendingSocialWriteRef: { current: null }, reserveCapturePendingUpdateRefV1: { current: null },
      mimicryWriteAttemptRefV276: { current: null },
      setReserveCaptureWritePendingV1: () => {}, setSave: () => {}, setSaveFailure: () => {}, setToast: () => {},
      writeSaveWithStatus: save => saves.writeSaveWithStatus(save, disk),
      reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, disk),
      loadActiveHuntSave: () => active.loadActiveHuntSave({ storage: disk }),
      writeActiveHuntSave: save => active.writeActiveHuntSave(save, { storage: disk }),
    });
  attachGameClientPlanetaryWriteV1(env);
  for (const name of ['reserveIntakeStateChangedV1', 'explorationWriteFailure', 'trackReserveCaptureWriteV1',
    'reconcileHuntWrite', 'reconcileMimicryAttemptV276', 'writeCampaignAfterMimicryV276', 'persistSocialProgress',
    'persistActiveHunt', 'persistActiveHuntCheckpoint', 'persistCompanionDeathsV4']) env[name] = native(name, env);
  return { t, disk, env, commit: () => env.persistCompanionDeathsV4(t.payload) };
}

test('the actual GameClient commits the permanent fact before the sidecar and can retry a refused sidecar', () => {
  const c = client();
  c.disk.failKey = active.ACTIVE_HUNT_STORAGE_KEY;
  assert.equal(c.commit(), false);
  assert.deepEqual(triad.getExpeditionDeathsV4(c.env.saveRef.current.expeditionRoster, f.owner), c.t.receipts);
  const persistedCampaign = saves.parseSaveImport(c.disk.data.get(saves.SAVE_STORAGE_KEY));
  assert.ok(persistedCampaign.save, persistedCampaign.failure);
  assert.equal(campaign.companionDeathResumeAllowedV4(persistedCampaign.save, c.t.runId, f.shipId, f.plan), true);
  assert.equal(active.loadActiveHuntSave({ storage: c.disk }).save.sequence, 1);
  c.disk.failKey = null;
  assert.equal(c.commit(), true);
  assert.equal(active.loadActiveHuntSave({ storage: c.disk }).save.sequence, 2);
  assert.ok(c.disk.writes.indexOf(saves.SAVE_STORAGE_KEY) < c.disk.writes.indexOf(active.ACTIVE_HUNT_STORAGE_KEY));
  assert.deepEqual(triad.getExpeditionDeathsV4(c.env.saveRef.current.expeditionRoster, f.owner), c.t.receipts);
});

test('failed and uncertain campaign writes keep the old live state until the identical fact is confirmed', () => {
  for (const mode of ['failKey', 'uncertainKey']) {
    const c = client(); c.disk[mode] = saves.SAVE_STORAGE_KEY;
    assert.equal(c.commit(), false);
    assert.deepEqual(triad.getExpeditionDeathsV4(c.env.saveRef.current.expeditionRoster, f.owner), []);
    assert.equal(active.loadActiveHuntSave({ storage: c.disk }).save.sequence, 1);
    c.disk[mode] = null;
    assert.equal(c.commit(), true);
    assert.deepEqual(triad.getExpeditionDeathsV4(c.env.saveRef.current.expeditionRoster, f.owner), c.t.receipts);
    assert.equal(active.loadActiveHuntSave({ storage: c.disk }).save.sequence, 2);
  }
});

test('the actual casualty callback rejects wrong attempt, terminal settlement and corrupt native proof without writes', () => {
  for (const modify of [
    c => { c.env.activeHuntSessionRef.current.encounterRun++; },
    c => { c.env.activeHuntSessionRef.current.runId = 'other-run'; },
    c => { c.env.sessionAliveRef.current = false; },
    c => { c.env.missionSettlementRef.current = true; },
    c => { c.env.pendingTerminalRunRef.current = {}; },
    c => { c.t.payload.snapshot.checksum = 'invalid'; },
  ]) {
    const c = client(); modify(c);
    assert.equal(c.commit(), false); assert.deepEqual(c.disk.writes, []);
  }
});

test('a rotated writer persists a native casualty against its original departure while the superseded writer cannot', () => {
  const c = client(), previous = c.env.activeHuntSessionRef.current;
  const claimed = active.claimActiveHuntSave(previous.lastPersisted, 'resumed-casualty-writer-v5', { storage: c.disk });
  assert.equal(claimed.persisted, true, claimed.failure);
  c.disk.writes.length = 0;
  assert.equal(c.commit(), false, 'the prior writer cannot publish even a valid physical receipt');
  assert.deepEqual(c.disk.writes, []);
  c.env.activeHuntSessionRef.current = { ...claimed.save, departureRunId: c.t.runId,
    lastPersisted: claimed.save, lastAttempted: claimed.save };
  assert.equal(c.commit(), true);
  assert.deepEqual(triad.getExpeditionDeathsV4(c.env.saveRef.current.expeditionRoster, f.owner), c.t.receipts);
  assert.equal(active.loadActiveHuntSave({ storage: c.disk }).save.runId, 'resumed-casualty-writer-v5');
  assert.equal(campaign.companionDeathResumeAllowedV4(c.env.saveRef.current, c.t.runId, f.shipId, f.plan), true);
});
