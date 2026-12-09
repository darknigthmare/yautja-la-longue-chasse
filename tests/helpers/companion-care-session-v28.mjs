import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import ts from 'typescript';

// Execute the actual GameSession companion callbacks with their actual imported
// reducers and save writer. Only React callback registration, session state and
// storage I/O are supplied by the harness. This is not a browser or hydration test.
const root = process.cwd(), filename = path.join(root, 'app/game/GameClient.tsx');
const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const callbackNames = ['trackReserveCaptureWriteV1', 'persistSocialProgress', 'commitCompanionResidence', 'companionBriefingActiveV29',
  'recruitExpeditionHunter', 'assignExpeditionHunter', 'reserveExpeditionHunter', 'go',
  'commitClanShipAction',
  'visitCompanionDestinationV29', 'visitCompanionCareV28', 'visitCompanionPreparationV29'];
const declarations = new Map(), captureDeclarations = new Map(), referenced = new Set();
const captureBindingNames = ['reserveCapturePendingUpdateRefV1', 'reserveCaptureWritePendingV1'];
function recordIdentifiers(node) {
  if (ts.isIdentifier(node)) referenced.add(node.text);
  ts.forEachChild(node, recordIdentifiers);
}
const nativeHelpers = source.statements.filter(statement => ts.isFunctionDeclaration(statement)
  && ['rescueRecoveryOwnsSceneR1EH', 'reserveIntakeStateChangedV1'].includes(statement.name?.text));
assert.equal(nativeHelpers.filter(statement => statement.name.text === 'rescueRecoveryOwnsSceneR1EH').length, 1,
  'the native recovery scene guard must exist exactly once');
assert.equal(nativeHelpers.filter(statement => statement.name.text === 'reserveIntakeStateChangedV1').length, 1,
  'the native capture-ledger change detector must exist exactly once');
nativeHelpers.forEach(recordIdentifiers);
function visit(node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && callbackNames.includes(node.name.text)) {
    assert.equal(declarations.has(node.name.text), false, `ambiguous native callback ${node.name.text}`);
    declarations.set(node.name.text, node.getText(source));
    recordIdentifiers(node);
  }
  if (ts.isVariableDeclaration(node)) {
    for (const name of captureBindingNames) {
      if (node.name.getText(source) === name || ts.isArrayBindingPattern(node.name) && node.name.elements.some(element =>
          ts.isBindingElement(element) && element.name.getText(source) === name)) {
        assert.equal(captureDeclarations.has(name), false, `ambiguous native capture binding ${name}`);
        captureDeclarations.set(name, node.getText(source));
        recordIdentifiers(node);
      }
    }
  }
  ts.forEachChild(node, visit);
}
visit(source);
assert.equal(declarations.size, callbackNames.length, 'all native callbacks must exist');
assert.equal(captureDeclarations.size, captureBindingNames.length, 'all native capture hook bindings must exist');
const imports = source.statements.filter(ts.isImportDeclaration).flatMap(statement => {
  const clause = statement.importClause;
  if (!clause?.namedBindings || !ts.isNamedImports(clause.namedBindings)) return [];
  const selected = clause.namedBindings.elements.filter(element => referenced.has(element.name.text)
    && !['useCallback', 'useRef', 'useState'].includes(element.name.text));
  if (!selected.length) return [];
  const specifier = statement.moduleSpecifier.text;
  return [`import ${clause.isTypeOnly ? 'type ' : ''}{${selected.map(element => element.getText(source)).join(',')}} from ${JSON.stringify(
    specifier.startsWith('.') ? path.resolve(path.dirname(filename), specifier) : specifier)};`];
});
const closure = [
  'sessionAliveRef', 'saveRef', 'pendingTrophyCommitRef', 'pendingTerminalRunRef', 'pendingSocialWriteRef',
  'reserveCapturePendingUpdateRefV1', 'reserveCaptureWritePendingV1', 'setReserveCaptureWritePendingV1',
  'pendingTemporalRouteRefV1', 'pendingTemporalProgressionRefV1', 'activeHuntSessionRef',
  'setToast', 'setSaveFailure', 'setSave', 'setPendingTemporalProgressionV1', 'reconcileHuntWrite',
  'entry', 'screen', 'badlandsNativePlayingV1', 'gameFocusedV89', 'settingsOpen', 'archiveTransferBusy', 'archiveRecoveryIssue',
  'campaignSaveBusy', 'campaignOperationRef', 'trophyWorkshop', 'resumableHunt', 'pendingHuntResult',
  'warHeroExitReadyRef', 'setScreen', 'setHubLocation', 'setTrophyTutorialOpen', 'playSound', 'setSelectedShipId',
];
const compiled = await build({ stdin: { contents: `${imports.join('\n')}
${nativeHelpers.map(statement => statement.getText(source)).join('\n')}
export function createCaptureWriteBindings() {
  let renderedCapturePending;
  const useRef = current => ({ current });
  const useState = initialValue => {
    renderedCapturePending = initialValue;
    return [initialValue, next => {
      renderedCapturePending = typeof next === 'function' ? next(renderedCapturePending) : next;
    }];
  };
  ${captureBindingNames.map(name => `const ${captureDeclarations.get(name)};`).join('\n')}
  return {reserveCapturePendingUpdateRefV1, setReserveCaptureWritePendingV1,
    get reserveCaptureWritePendingV1() { return renderedCapturePending; },
    set reserveCaptureWritePendingV1(next) { setReserveCaptureWritePendingV1(next); }};
}
export function attachNativeCallbacks(bindings) {
  const {${closure.join(',')}} = bindings;
  const useCallback = callback => callback;
  ${callbackNames.map(name => `const ${declarations.get(name)};`).join('\n')}
  return {persistSocialProgress, commitCompanionResidence, companionBriefingActiveV29,
    recruitExpeditionHunter, assignExpeditionHunter, reserveExpeditionHunter, commitClanShipAction,
    visitCompanionCareV28, visitCompanionPreparationV29};
}
export * as saves from './app/game/save';
export * as residence from './app/game/systems/companionResidence';
export * as departure from './app/game/systems/companionDepartureV29';
export * as triad from './app/game/systems/planetInsertion';
export * as docking from './app/game/systems/clanShipDocking';
export * as clan from './app/game/systems/clanShipInterior';
export * as personal from './app/game/systems/shipInterior25d';
export * as progression from './app/game/systems/progression';
export * as catalogue from './app/game/shipCatalogue';
export * as missionData from './app/game/data';
`, resolveDir: root, loader: 'tsx' }, bundle: true, write: false, format: 'cjs', platform: 'node',
  external: ['react'], logLevel: 'silent' });
const requirePackage = createRequire(path.join(root, 'package.json'));
const OWNER = '2026-11-08T09:00:00.000Z', SHIP = 'classic-predator-spaceship';

export function careSessionV28({ availability = 'recovering', screen = 'clan-ship', balance = 1200,
  dockingStatus = 'aboard', personalPatient = false, selectEarnedHull = false } = {}) {
  const data = new Map(), writes = [], messages = [], confirmed = [], failures = [], destinations = [], selectedShips = [];
  const fault = { mode: null, unreadable: false };
  let primaryKey;
  const storage = {
    getItem(key) {
      if (key === primaryKey && fault.unreadable) { fault.unreadable = false; throw Error('readback unavailable'); }
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      writes.push([key, value]);
      if (key === primaryKey && fault.mode === 'quota') throw new DOMException('quota', 'QuotaExceededError');
      if (key === primaryKey && fault.mode === 'drop') return;
      data.set(key, value);
      if (key === primaryKey && fault.mode === 'readback') fault.unreadable = true;
    },
    removeItem: key => data.delete(key),
  };
  const nativeModule = { exports: {} };
  new Function('require', 'module', 'exports', 'window', compiled.outputFiles[0].text)(
    requirePackage, nativeModule, nativeModule.exports, { localStorage: storage });
  const api = nativeModule.exports;
  primaryKey = api.saves.SAVE_STORAGE_KEY;
  let initial = api.saves.defaultSave(OWNER);
  initial.profile.clanMarks = balance;
  if (selectEarnedHull) {
    assert.equal(dockingStatus, 'free-flight', 'another hull must be selected only after an actual undock');
    const mission = api.missionData.MISSION_BY_ID['jungle-vey'];
    initial = api.saves.applyMissionResult(initial, {
      missionId: mission.id, difficultyId: 'hunter', outcome: 'success', score: 100, scans: 5, elapsedSeconds: 240,
      completedObjectiveIds: mission.objectives.filter(item => item.required || item.kind === 'extract').map(item => item.id),
      honorEvents: [], trophyQuality: 'elite', trophyClaims: [{ id: 'native-care-v28-earned-hull', definitionId: mission.trophy.id,
        targetName: mission.targetName, targetKind: mission.targetKind, partId: mission.trophy.partId, condition: 'pristine', quality: 'elite' }],
      kills: 3, secondWindUsed: false, completedAt: '2026-11-08T10:00:00.000Z',
    });
    assert.equal(initial.missionProgress[mission.id].completions, 1, 'the native result must genuinely complete its first hunt');
    assert.equal(api.catalogue.getShipAvailability('lost-tribe-spaceship', initial).requirementsMet, true);
    assert.ok(api.catalogue.availableShipIds(initial).includes('lost-tribe-spaceship'), 'the other hull is earned from campaign evidence');
  }
  let roster = initial.expeditionRoster;
  for (const id of ['karhek', 'saketh']) {
    roster = api.triad.recruitExpeditionMember(roster, OWNER, id);
    roster = api.triad.assignExpeditionMember(roster, OWNER, SHIP, id);
  }
  let dock = api.docking.createClanShipDockingState(OWNER, SHIP);
  function dockAction(action, shipId = SHIP) {
    const result = api.docking.actClanShipDocking(dock, action, { ownerCreatedAt: OWNER, personalShipId: shipId });
    assert.equal(result.accepted, true, result.message); dock = result.state;
  }
  dockAction({ type: 'approach' });
  dockAction({ type: 'dock' });
  initial = { ...initial, expeditionRoster: roster, clanShipDocking: dock };
  if (personalPatient) {
    const point = api.personal.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach;
    for (const command of [{ type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: SHIP } },
      { type: 'fund-refit', id: 'karhek' }, { type: 'complete-refit', id: 'karhek' }]) {
      const result = api.residence.actCompanionResidence({ ...command, ownerCreatedAt: OWNER,
        expectedRevision: initial.companionResidence?.revision ?? 0 }, {
        save: initial, selectedShipId: SHIP, ownedShipIds: api.catalogue.availableShipIds(initial), active: true, site: 'personal',
        observation: { site: 'personal', roomId: 'launch-airlock', x: point.x, y: point.y },
      });
      assert.equal(result.accepted, true, result.message);
      initial = { ...initial, companionResidence: result.state,
        profile: { ...initial.profile, clanMarks: result.clanMarks },
        ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) };
    }
    roster = initial.expeditionRoster;
  }
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', 'saketh'] };
  const members = plan.memberIds.map(id => ({ id,
    status: id === 'karhek' && availability === 'missing' ? 'left-behind' : 'extracted',
    health: id === 'saketh' ? api.triad.EXPEDITION_MEMBER_HEALTH[id] : availability === 'missing' ? 0 : 50,
    maxHealth: api.triad.EXPEDITION_MEMBER_HEALTH[id] }));
  const outcome = { version: 1, runId: 'native-care-v28', plan, members,
    extracted: members.filter(member => member.status === 'extracted').map(member => member.id),
    leftBehind: members.filter(member => member.status === 'left-behind').map(member => member.id),
    injured: members.filter(member => member.status === 'extracted' && member.health < member.maxHealth).map(member => member.id) };
  roster = api.triad.settleExpeditionOutcome(roster, OWNER, outcome.runId, plan, SHIP, outcome);
  assert.ok(roster, 'the native mission settlement must create the patient');
  if (!personalPatient) roster = api.triad.reserveExpeditionMember(roster, OWNER, 'karhek');
  const roomId = availability === 'missing' ? 'hangar' : 'soins';
  if (dockingStatus === 'free-flight') dockAction({ type: 'undock' });
  else {
    assert.equal(dockingStatus, 'aboard');
    dockAction({ type: 'board' });
    if (roomId !== 'hangar') dockAction({ type: 'move-room', roomId });
  }
  initial = { ...initial, expeditionRoster: roster, clanShipDocking: dock };
  let fleet = api.progression.createDefaultShipProgression(initial);
  if (selectEarnedHull) {
    fleet = api.progression.selectShip(fleet, 'lost-tribe-spaceship');
    assert.equal(fleet.selectedShipId, 'lost-tribe-spaceship');
    dockAction({ type: 'select-personal-ship', personalShipId: fleet.selectedShipId }, fleet.selectedShipId);
    initial = { ...initial, clanShipDocking: dock };
  }
  const written = api.saves.writeSaveWithStatus(initial, storage);
  assert.equal(written.persisted, true, written.failure);
  const loaded = api.saves.loadSaveWithStatus(storage);
  assert.equal(loaded.loaded, true, loaded.failure);
  const fleetWritten = api.progression.writeShipProgressionWithStatus(fleet, loaded.save, storage);
  assert.equal(fleetWritten.persisted, true, fleetWritten.failure);
  writes.length = 0;
  const bindings = Object.assign(api.createCaptureWriteBindings(), {
    sessionAliveRef: { current: true }, saveRef: { current: loaded.save },
    pendingTrophyCommitRef: { current: null }, pendingTerminalRunRef: { current: null }, pendingSocialWriteRef: { current: null },
    pendingTemporalRouteRefV1: { current: null }, pendingTemporalProgressionRefV1: { current: null }, activeHuntSessionRef: { current: null },
    setToast: message => messages.push(message), setSaveFailure: failure => failures.push(failure),
    setSave: save => confirmed.push(save), setPendingTemporalProgressionV1: () => { throw Error('medical care changed the calendar'); },
    reconcileHuntWrite: () => { throw Error('medical care wrote during a hunt'); },
    entry: { ownerCreatedAt: OWNER }, screen, badlandsNativePlayingV1: false, gameFocusedV89: true, settingsOpen: false, archiveTransferBusy: false,
    archiveRecoveryIssue: null, campaignSaveBusy: false, campaignOperationRef: { current: false },
    trophyWorkshop: null, resumableHunt: null, pendingHuntResult: null,
    warHeroExitReadyRef: { current: true }, setScreen: destination => destinations.push(destination),
    setHubLocation: () => {}, setTrophyTutorialOpen: () => {}, playSound: () => {},
    setSelectedShipId: shipId => selectedShips.push(shipId),
  });
  const personalRoom = availability === 'missing' ? 'launch-airlock' : 'medical-bay';
  const point = personalPatient ? api.personal.SHIP_INTERIOR_25D_ROOMS[personalRoom].station.approach
    : api.clan.CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint;
  const observation = { site: personalPatient ? 'personal' : 'clan', roomId: personalPatient ? personalRoom : roomId, x: point.x, y: point.y };
  const action = { type: 'care-expedition', id: 'karhek', expectedAvailability: availability,
    ownerCreatedAt: OWNER, expectedRevision: loaded.save.companionResidence?.revision ?? 0 };
  return { api, storage, data, writes, messages, confirmed, failures, destinations, selectedShips, fault, bindings, observation, action,
    callbacks: () => api.attachNativeCallbacks(bindings),
    primaryWrites: () => writes.filter(([key]) => key === primaryKey),
    durable: () => JSON.parse(data.get(primaryKey)),
    status: () => bindings.saveRef.current.expeditionRoster.members.find(member => member.id === 'karhek').availability };
}
