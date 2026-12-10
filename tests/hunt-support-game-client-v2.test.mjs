import { attachGameClientPlanetaryWriteV1 } from './helpers/game-client-planetary-write-v1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

// Execute the actual React callbacks and production storage boundary in one
// realm. Only the browser Storage implementation and React setters are fixtures.
const qa = homeworldSceneSsrV78();
const saves = qa.load('app/game/save.ts');
const mimicryReferences = qa.load('app/game/systems/mimicrySaveReferencesV276.ts');
const facilities = qa.load('app/game/systems/huntSupportFacilitiesV2.ts');
const bridge = qa.load('app/game/huntSupportCampaignV2.ts');
const arsenal = qa.load('app/game/producedArsenal.ts');
const spatial = qa.load('app/game/systems/clanShipInterior.ts');
const docking = qa.load('app/game/systems/clanShipDocking.ts');
const tribunal = qa.load('app/game/systems/honorTribunalV147.ts');
const fieldSupply = qa.load('app/game/systems/fieldSupplyV3.ts');
const fieldCampaign = qa.load('app/game/fieldSupplyCampaignV3.ts');
const { confirmedMainlineYearV1 } = qa.load('app/game/systems/galacticChronologyV1.ts');
const source = fs.readFileSync('app/game/GameClient.tsx', 'utf8');
const ast = ts.createSourceFile('GameClient.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function callback(name, environment) {
  attachGameClientPlanetaryWriteV1(environment);

  let declaration;
  const visit = node => {
    if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)) && node.name?.getText(ast) === name) declaration = node;
    else ts.forEachChild(node, visit);
  };
  visit(ast); assert.ok(declaration, `actual ${name} callback exists`);
  const expression = ts.isFunctionDeclaration(declaration) ? declaration.getText(ast) : declaration.initializer.arguments[0].getText(ast);
  const compiled = ts.transpileModule(`return (${expression});`,
    { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } });
  return new Function(...Object.keys(environment), compiled.outputText)(...Object.values(environment));
}
const OWNER = '2026-12-08T16:00:00.000Z', FALCONER = 'falconer-drone', ANIMAL = 'clan-wing-scout-original';
const clone = value => JSON.parse(JSON.stringify(value));
function fixture() {
  const save = saves.defaultSave(OWNER);
  save.profile.clanMarks = 100;
  save.inventory.unlockedWeaponIds.push('recon-drone');
  save.clanShipDocking = { ...docking.createClanShipDockingState(OWNER, 'classic-predator-spaceship'),
    status: 'aboard', roomId: 'reconnaissance' };
  return save;
}
function worn() {
  const save = fixture();
  save.supportFacilitiesV2 = bridge.campaignHuntSupportStateV2(save).state;
  save.supportFacilitiesV2.machines[FALCONER].resource = 0.1;
  return save;
}
function client(initial = fixture()) {
  const bytes = new Map(), writes = [];
  const disk = { quota: false, uncertain: false, denyRead: false,
    get length() { return bytes.size; }, key: i => [...bytes.keys()][i] ?? null,
    getItem(key) { if (key === saves.SAVE_STORAGE_KEY && this.denyRead) { this.denyRead = false; throw Error('readback'); } return bytes.get(key) ?? null; },
    setItem(key, value) { if (this.quota && key === saves.SAVE_STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError');
      bytes.set(key, value); if (key === saves.SAVE_STORAGE_KEY) {
        writes.push(JSON.parse(value)); if (this.uncertain) { this.uncertain = false; this.denyRead = true; }
      } },
    removeItem: key => bytes.delete(key),
  };
  const written = saves.writeSaveWithStatus(initial, disk); assert.equal(written.persisted, true, written.failure); writes.length = 0;
  const published = [], toasts = [], blocked = [], capturePendingStates = [];
  const env = {
    ...facilities, ...bridge, ...fieldSupply, ...fieldCampaign, ...mimicryReferences, equipProducedArsenal: arsenal.equipProducedArsenal,
    tribunalAccessV147: tribunal.tribunalAccessV147, confirmedMainlineYearV1,
    saveRef: { current: written.save }, sessionAliveRef: { current: true }, entry: { ownerCreatedAt: OWNER },
    mimicryWriteAttemptRefV276: { current: null },
    supportServiceDraftRef: { current: null }, screen: 'clan-ship', gameFocusedV89: true,
    settingsOpen: false, trophyWorkshop: null, archiveTransferBusy: false, archiveRecoveryIssue: null,
    campaignSaveBusy: false, resumableHunt: null, pendingHuntResult: null, activeHuntSessionRef: { current: null },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null }, pendingSocialWriteRef: { current: null },
    reserveCapturePendingUpdateRefV1: { current: null },
    setReserveCaptureWritePendingV1: value => capturePendingStates.push(value),
    reserveIntakeStateChangedV1: callback('reserveIntakeStateChangedV1', {}),
    isExplorationMission: () => assert.fail('no hunt active'), explorationWriteFailure: () => assert.fail('no hunt write'),
    reconcileHuntWrite: () => assert.fail('no sidecar needed'),
    writeSaveWithStatus: save => saves.writeSaveWithStatus(save, disk),
    reconcileSaveWrite: (attempt, owner) => saves.reconcileSaveWrite(attempt, owner, disk),
    setSave: save => published.push(save), setSaveFailure: () => {}, setToast: message => toasts.push(message),
    setSupportServiceWriteBlockedV2: value => blocked.push(value),
  };
  env.trackReserveCaptureWriteV1 = callback('trackReserveCaptureWriteV1', env);
  env.reconcileMimicryAttemptV276 = callback('reconcileMimicryAttemptV276', env);
  env.writeCampaignAfterMimicryV276 = callback('writeCampaignAfterMimicryV276', env);
  env.persistSocialProgress = callback('persistSocialProgress', env);
  env.flushHuntSupportServiceV2 = callback('flushHuntSupportServiceV2', env);
  // Recreate only closures whose dependencies change, just as React does.
  const observe = (room = env.saveRef.current.clanShipDocking.roomId, actor = spatial.CLAN_SHIP_INTERIOR_ROOMS[room].servicePoint) =>
    spatial.observeClanShipSupportFacilityV2(room, actor, OWNER, true);
  const bind = () => { env.huntSupportContextV2 = callback('huntSupportContextV2', env); };
  return { env, disk, bytes, writes, published, toasts, blocked, capturePendingStates, observe,
    act(type, kind = FALCONER, observation = observe()) {
      bind(); const state = bridge.campaignHuntSupportStateV2(env.saveRef.current).state;
      return callback('commitHuntSupportFacilityV2', env)({ type, kind, expectedRevision: state?.revision ?? 0 }, observation);
    },
    advance(seconds = 0.05, observation = observe()) { bind(); callback('advanceHuntSupportFacilityV2', env)(seconds, observation); },
    restock(quantity = 1, gearId = 'wolf-trace-syringe', observation = observe(), revision = env.saveRef.current.fieldSupplyV3?.revision ?? 0) {
      bind(); return callback('commitFieldSupplyRestockV3', env)({ gearId, quantity, expectedRevision: revision }, observation);
    },
    checkpoint: () => env.flushHuntSupportServiceV2(),
  };
}

test('preparing at the real post atomically equips the model and registers the legacy stock once', () => {
  const c = client();
  assert.equal(c.env.saveRef.current.supportFacilitiesV2, undefined); assert.equal(c.writes.length, 0);
  assert.equal(c.act('assign').ok, true); assert.equal(c.writes.length, 1);
  const stored = JSON.parse(c.bytes.get(saves.SAVE_STORAGE_KEY));
  assert.equal(stored.supportFacilitiesV2.preparedKind, FALCONER);
  assert.equal(stored.appearance.producedArsenalSelections['recon-drone'], FALCONER);
  assert.deepEqual(stored.loadout.weaponIds, ['wristblades', 'recon-drone']);
  assert.equal(stored.profile.clanMarks, 100);
  assert.equal(c.act('assign').ok, false); assert.equal(c.writes.length, 1);
});

test('a refused atomic preparation neither changes the loadout nor publishes a registry', () => {
  const c = client(), before = clone(c.env.saveRef.current); c.disk.quota = true;
  assert.equal(c.act('assign').ok, false);
  assert.deepEqual(c.env.saveRef.current, before); assert.equal(c.published.length, 0);
  c.disk.quota = false; assert.equal(c.act('assign').ok, true);
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.preparedKind, FALCONER);
});

test('scene, identity, live hunt and post distance guards reject service before any write', () => {
  for (const mutate of [e => { e.sessionAliveRef.current = false; }, e => { e.entry.ownerCreatedAt = 'foreign'; },
    e => { e.screen = 'deck'; }, e => { e.gameFocusedV89 = false; }, e => { e.settingsOpen = true; },
    e => { e.trophyWorkshop = {}; }, e => { e.archiveTransferBusy = true; }, e => { e.archiveRecoveryIssue = 'blocked'; },
    e => { e.campaignSaveBusy = true; }, e => { e.resumableHunt = {}; }, e => { e.activeHuntSessionRef.current = {}; },
    e => { e.saveRef.current.planetArrival = {}; }, e => { e.saveRef.current.clanShipDocking.status = 'docked'; }]) {
    const c = client(worn()), before = c.bytes.get(saves.SAVE_STORAGE_KEY); mutate(c.env);
    assert.equal(c.act('recharge').ok, false);
    assert.equal(c.writes.length, 0); assert.equal(c.bytes.get(saves.SAVE_STORAGE_KEY), before);
  }
  const c = client(worn());
  assert.equal(c.act('recharge', FALCONER, c.observe('reconnaissance', { x: 200, y: 650 })).ok, false);
  assert.equal(c.act('recharge', FALCONER, c.observe('voliere')).ok, false);
  assert.equal(c.writes.length, 0);
});

test('service charges once, batches real controller time, and finishes only after six seconds at the post', () => {
  const c = client(worn()); assert.equal(c.act('recharge').ok, true);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 98);
  for (let frame = 0; frame < 19; frame++) c.advance();
  assert.equal(c.writes.length, 1); assert.equal(c.env.saveRef.current.supportFacilitiesV2.operation.remainingSeconds, 6);
  c.advance(); assert.equal(c.writes.length, 2);
  assert.ok(Math.abs(c.env.saveRef.current.supportFacilitiesV2.operation.remainingSeconds - 5) < 1e-6);
  for (let frame = 20; frame < 120; frame++) c.advance();
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.operation, null);
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.machines[FALCONER].resource, 1);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 98); assert.equal(c.writes.length, 7);
});

test('pause, blur, a different room and malicious wall-clock deltas cannot complete the service', () => {
  const c = client(worn()); assert.equal(c.act('recharge').ok, true);
  for (const flag of ['settingsOpen', 'gameFocusedV89']) {
    c.env[flag] = flag === 'settingsOpen';
    for (let frame = 0; frame < 150; frame++) c.advance(500);
    c.env[flag] = flag !== 'settingsOpen';
  }
  for (let frame = 0; frame < 150; frame++) c.advance(500, c.observe('voliere'));
  assert.equal(c.env.supportServiceDraftRef.current, null);
  c.advance(500); assert.equal(c.env.supportServiceDraftRef.current.elapsed, 0.05);
  assert.equal(c.checkpoint(), true);
  assert.ok(Math.abs(c.env.saveRef.current.supportFacilitiesV2.operation.remainingSeconds - 5.95) < 1e-6);
});

test('a quota failure freezes the unconfirmed timer and a boundary retry commits it without another debit', () => {
  const c = client(worn()); assert.equal(c.act('recharge').ok, true);
  c.disk.quota = true;
  for (let frame = 0; frame < 20; frame++) c.advance();
  const pending = clone(c.env.supportServiceDraftRef.current.state);
  assert.equal(c.env.supportServiceDraftRef.current.blocked, true);
  assert.equal(c.blocked.at(-1), true);
  for (let frame = 0; frame < 240; frame++) c.advance();
  assert.deepEqual(c.env.supportServiceDraftRef.current.state, pending);
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.operation.remainingSeconds, 6);
  assert.equal(c.checkpoint(), false);
  c.disk.quota = false; assert.equal(c.checkpoint(), true);
  assert.equal(c.blocked.at(-1), false);
  assert.deepEqual(c.env.saveRef.current.supportFacilitiesV2, pending);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 98);
});

test('an uncertain readback reconciles the exact service step and cannot acknowledge a different action', () => {
  const c = client(worn()); assert.equal(c.act('recharge').ok, true);
  c.disk.uncertain = true;
  for (let frame = 0; frame < 20; frame++) c.advance();
  assert.ok(c.env.pendingSocialWriteRef.current); assert.equal(c.env.supportServiceDraftRef.current.blocked, true);
  assert.equal(c.checkpoint(), true); assert.equal(c.env.pendingSocialWriteRef.current, null);
  assert.equal(c.writes.length, 2); assert.equal(c.env.saveRef.current.profile.clanMarks, 98);
  assert.equal(c.act('recharge').ok, false); assert.equal(c.writes.length, 2);
});

test('the aviary preparation uses the same durable equipment transaction and refuses the machine post', () => {
  const c = client(); assert.equal(c.act('assign', ANIMAL).ok, false);
  c.env.saveRef.current.clanShipDocking.roomId = 'voliere';
  assert.equal(c.act('assign', ANIMAL).ok, true);
  assert.equal(c.env.saveRef.current.supportFacilitiesV2.preparedKind, ANIMAL);
  assert.equal(c.env.saveRef.current.appearance.producedArsenalSelections['recon-drone'], ANIMAL);
});

function emptyFieldCase() {
  const save = fixture();
  save.inventory.unlockedGearIds.push('wolf-trace-syringe', 'wolf-cleaner');
  save.fieldSupplyV3 = fieldCampaign.campaignFieldSupplyStateV3(save).state;
  save.fieldSupplyV3.supplies['wolf-trace-syringe'] = 0;
  save.fieldSupplyV3.supplies['wolf-cleaner'] = 0;
  return save;
}

test('the real drone-bay callback buys stock and debits marks in one write, rejecting the same command twice', () => {
  const c = client(emptyFieldCase()), revision = c.env.saveRef.current.fieldSupplyV3.revision;
  assert.equal(c.restock(1).ok, true); assert.equal(c.writes.length, 1);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-trace-syringe'], 1);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 98);
  assert.equal(c.restock(1, 'wolf-trace-syringe', c.observe(), revision).ok, false);
  assert.equal(c.writes.length, 1);
  const stored = JSON.parse(c.bytes.get(saves.SAVE_STORAGE_KEY));
  assert.equal(stored.fieldSupplyV3.supplies['wolf-trace-syringe'], 1);
  assert.equal(stored.profile.clanMarks, 98);
});

test('consumable purchase respects the actual post, focus, old hunts, unlock, capacity and budget', () => {
  for (const change of [e => { e.settingsOpen = true; }, e => { e.gameFocusedV89 = false; },
    e => { e.resumableHunt = {}; }, e => { e.activeHuntSessionRef.current = {}; },
    e => { e.saveRef.current.inventory.unlockedGearIds = []; }, e => { e.saveRef.current.profile.clanMarks = 1; }]) {
    const c = client(emptyFieldCase()); change(c.env);
    assert.equal(c.restock().ok, false); assert.equal(c.writes.length, 0);
  }
  const c = client(emptyFieldCase());
  assert.equal(c.restock(1, 'wolf-cleaner', c.observe('voliere')).ok, false);
  assert.equal(c.restock(1, 'wolf-cleaner', c.observe('reconnaissance', { x: 200, y: 650 })).ok, false);
  assert.equal(c.restock(99).ok, false); assert.equal(c.writes.length, 0);
});

test('a refused or uncertain stock purchase retries the exact debit and cannot acknowledge a different purchase', () => {
  const c = client(emptyFieldCase()), before = copyFieldState(c); c.disk.quota = true;
  assert.equal(c.restock().ok, false); assert.deepEqual(copyFieldState(c), before); assert.equal(c.writes.length, 0);
  c.disk.quota = false; c.disk.uncertain = true;
  assert.equal(c.restock().ok, false); assert.deepEqual(copyFieldState(c), before);
  assert.equal(c.writes.length, 1);
  assert.equal(c.restock(1, 'wolf-cleaner').ok, false);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-trace-syringe'], 1);
  assert.equal(c.env.saveRef.current.fieldSupplyV3.supplies['wolf-cleaner'], 0);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 98);
  assert.equal(c.restock(1, 'wolf-cleaner').ok, true);
  assert.equal(c.env.saveRef.current.profile.clanMarks, 95); assert.equal(c.writes.length, 2);
});

function copyFieldState(c) {
  return clone({ stock: c.env.saveRef.current.fieldSupplyV3, marks: c.env.saveRef.current.profile.clanMarks });
}
