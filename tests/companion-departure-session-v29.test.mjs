import test from 'node:test';
import assert from 'node:assert/strict';
import { careSessionV28 } from './helpers/companion-care-session-v28.mjs';

const SHIP = 'classic-predator-spaceship', OTHER = 'lost-tribe-spaceship';

function freshLegacySession() {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight' });
  const initial = session.api.saves.defaultSave(session.bindings.entry.ownerCreatedAt);
  const storage = session.storage;
  assert.equal(session.api.saves.writeSaveWithStatus(initial, storage).persisted, true);
  const loaded = session.api.saves.loadSaveWithStatus(storage);
  assert.equal(loaded.loaded, true);
  session.bindings.saveRef.current = loaded.save;
  session.writes.length = 0;
  return session;
}

function dock(session, commands) {
  for (const command of commands) {
    const current = session.bindings.saveRef.current;
    const fleet = session.api.progression.loadShipProgression(current);
    const result = session.api.docking.actClanShipDocking(current.clanShipDocking, command,
      { ownerCreatedAt: current.createdAt, personalShipId: fleet.selectedShipId });
    assert.equal(result.accepted, true, result.message);
    assert.equal(session.callbacks().persistSocialProgress({ clanShipDocking: result.state }), true);
  }
}

function atQuay(session, command) {
  const current = session.bindings.saveRef.current;
  const point = session.api.personal.SHIP_INTERIOR_25D_ROOMS['launch-airlock'].station.approach;
  return session.callbacks().commitCompanionResidence({ ...command, ownerCreatedAt: current.createdAt,
    expectedRevision: current.companionResidence?.revision ?? 0 }, {
    site: 'personal', roomId: 'launch-airlock', x: point.x, y: point.y,
  });
}

function snapshot(session) {
  return { save: structuredClone(session.bindings.saveRef.current), storage: [...session.data],
    writes: session.writes.length, confirmations: session.confirmed.length };
}

function unchanged(session, before) {
  assert.deepEqual(session.bindings.saveRef.current, before.save);
  assert.deepEqual([...session.data], before.storage);
  assert.equal(session.writes.length, before.writes);
  assert.equal(session.confirmed.length, before.confirmations);
}

test('native briefing guides a healed former resident to the quay, then the actual refit makes boarding possible', () => {
  const session = careSessionV28({ personalPatient: true, screen: 'deck', dockingStatus: 'free-flight' });
  assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), true);
  dock(session, [{ type: 'approach' }, { type: 'dock' }]);
  assert.equal(atQuay(session, { type: 'reserve', id: 'karhek' }), true);
  dock(session, [{ type: 'undock' }]);
  session.bindings.screen = 'briefing';
  const before = snapshot(session), patient = before.save.expeditionRoster.members.find(member => member.id === 'karhek');
  assert.equal(patient.availability, 'ready');
  assert.equal(patient.assignedShipId, null);
  assert.ok(before.save.companionResidence.members.some(member => member.id === 'karhek'));
  session.callbacks().assignExpeditionHunter('karhek', SHIP);
  session.callbacks().reserveExpeditionHunter('karhek', SHIP);
  session.callbacks().visitCompanionPreparationV29('karhek', SHIP);
  assert.deepEqual(session.destinations, ['clan-ship']);
  assert.match(session.messages.at(-1), /quartier.*Approche le Clan Ship.*amarre/);
  unchanged(session, before);
  assert.ok(session.api.residence.expeditionBoardingIssue(before.save, 'karhek', SHIP));

  session.bindings.screen = session.destinations.at(-1);
  assert.equal(session.callbacks().commitClanShipAction({ type: 'approach' }), true,
    'the destination must actually expose and accept the next docking command');
  assert.equal(session.callbacks().commitClanShipAction({ type: 'dock' }), true);
  session.bindings.screen = 'deck';
  for (const command of [{ type: 'plan-refit', id: 'karhek', host: { kind: 'personal', shipId: SHIP } },
    { type: 'fund-refit', id: 'karhek' }, { type: 'complete-refit', id: 'karhek' }])
    assert.equal(atQuay(session, command), true);
  assert.equal(session.api.residence.expeditionBoardingIssue(session.bindings.saveRef.current, 'karhek', SHIP), null);
  assert.equal(session.api.residence.expeditionBoardingIssue(session.durable(), 'karhek', SHIP), null);
  assert.equal(session.durable().expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, SHIP);
  assert.equal(session.durable().profile.clanMarks, before.save.profile.clanMarks - 20);
});

test('the original partners still recruit, assign and enter reserve through the native briefing writer without a residence record', () => {
  const session = freshLegacySession(), balance = session.bindings.saveRef.current.profile.clanMarks;
  session.callbacks().recruitExpeditionHunter('karhek');
  assert.equal(session.primaryWrites().length, 1);
  assert.equal(session.durable().expeditionRoster.members[0].assignedShipId, null);
  session.callbacks().assignExpeditionHunter('karhek', SHIP);
  assert.equal(session.primaryWrites().length, 2);
  assert.equal(session.api.residence.expeditionBoardingIssue(session.durable(), 'karhek', SHIP), null);
  session.callbacks().reserveExpeditionHunter('karhek', SHIP);
  assert.equal(session.primaryWrites().length, 3);
  assert.equal(session.durable().expeditionRoster.members[0].assignedShipId, null);
  assert.equal(session.durable().expeditionRoster.members[0].availability, 'ready');
  assert.equal(session.durable().companionResidence, undefined);
  assert.equal(session.durable().profile.clanMarks, balance);
  const before = snapshot(session);
  session.callbacks().recruitExpeditionHunter('karhek');
  session.callbacks().reserveExpeditionHunter('karhek', SHIP);
  unchanged(session, before);
});

test('legacy reserve preserves an injury and never turns the preparation button into a remote treatment', () => {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight' });
  const roster = session.api.triad.assignExpeditionMember(session.bindings.saveRef.current.expeditionRoster,
    session.bindings.entry.ownerCreatedAt, SHIP, 'karhek');
  assert.equal(session.callbacks().persistSocialProgress({ expeditionRoster: roster }), true);
  const balance = session.bindings.saveRef.current.profile.clanMarks;
  session.callbacks().reserveExpeditionHunter('karhek', SHIP);
  assert.equal(session.durable().expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, null);
  assert.equal(session.status(), 'recovering');
  assert.equal(session.durable().profile.clanMarks, balance);
  const before = snapshot(session);
  session.callbacks().assignExpeditionHunter('karhek', SHIP);
  session.callbacks().visitCompanionPreparationV29('karhek', SHIP);
  assert.deepEqual(session.destinations, ['clan-ship']);
  assert.match(session.messages.at(-1), /infirmerie.*20 marques.*amarre/);
  unchanged(session, before);
  assert.equal(session.status(), 'recovering');
});

function operationSession(kind) {
  const session = freshLegacySession();
  if (kind !== 'recruit') session.callbacks().recruitExpeditionHunter('karhek');
  if (kind === 'reserve') session.callbacks().assignExpeditionHunter('karhek', SHIP);
  const perform = () => kind === 'recruit' ? session.callbacks().recruitExpeditionHunter('karhek')
    : kind === 'assign' ? session.callbacks().assignExpeditionHunter('karhek', SHIP)
      : session.callbacks().reserveExpeditionHunter('karhek', SHIP);
  return { session, perform };
}

test('recruitment, legacy assignment and reserve publish no success when the native writer rejects or loses the write', () => {
  for (const kind of ['recruit', 'assign', 'reserve']) for (const mode of ['quota', 'drop']) {
    const { session, perform } = operationSession(kind), before = snapshot(session), messages = session.messages.length;
    session.fault.mode = mode;
    perform();
    assert.deepEqual(session.bindings.saveRef.current, before.save, `${kind}/${mode}`);
    assert.equal(session.confirmed.length, before.confirmations);
    assert.equal(session.data.get(session.api.saves.SAVE_STORAGE_KEY), new Map(before.storage).get(session.api.saves.SAVE_STORAGE_KEY));
    assert.equal(session.messages.slice(messages).some(message => /confirmé/.test(message)), false);
    session.fault.mode = null;
    perform();
    assert.equal(session.confirmed.length, before.confirmations + 1);
    assert.equal(session.durable().expeditionRoster.members[0].assignedShipId, kind === 'assign' ? SHIP : null);
    assert.equal(session.durable().profile.clanMarks, before.save.profile.clanMarks);
  }
});

test('an uncertain legacy write is reconciled once and remains retryable through the common briefing guard', () => {
  for (const kind of ['recruit', 'assign', 'reserve']) {
    const { session, perform } = operationSession(kind), before = snapshot(session);
    session.fault.mode = 'readback';
    perform();
    assert.deepEqual(session.bindings.saveRef.current, before.save);
    assert.ok(session.bindings.pendingSocialWriteRef.current);
    const attemptedWrites = session.primaryWrites().length;
    session.fault.mode = null;
    perform();
    assert.equal(session.primaryWrites().length, attemptedWrites, kind);
    assert.equal(session.confirmed.length, before.confirmations + 1);
    assert.equal(session.bindings.pendingSocialWriteRef.current, null);
    assert.equal(session.durable().expeditionRoster.members[0].assignedShipId, kind === 'assign' ? SHIP : null);
  }
});

test('live session, owner, focus, archive, synchronous save, temporal and mission guards block all legacy mutations before reducers', () => {
  const changes = [
    { sessionAliveRef: { current: false } }, { entry: { ownerCreatedAt: 'another-campaign' } },
    { gameFocusedV89: false }, { screen: 'deck' }, { settingsOpen: true }, { archiveTransferBusy: true },
    { archiveRecoveryIssue: 'recovery pending' }, { campaignSaveBusy: true }, { campaignOperationRef: { current: true } },
    { trophyWorkshop: {} }, { pendingHuntResult: {} }, { pendingTerminalRunRef: { current: {} } },
    { pendingTrophyCommitRef: { current: {} } }, { activeHuntSessionRef: { current: {} } }, { resumableHunt: {} },
    { pendingTemporalRouteRefV1: { current: {} } }, { pendingTemporalProgressionRefV1: { current: {} } },
  ];
  for (const kind of ['recruit', 'assign', 'reserve']) {
    const { session, perform } = operationSession(kind), baseline = { ...session.bindings }, before = snapshot(session);
    for (const patch of changes) {
      Object.assign(session.bindings, baseline, patch);
      perform();
      unchanged(session, before);
    }
    for (const patch of [{ planetArrival: {} }, { planetArrivalRun: {} }, { buriedCradle: { status: 'active' } },
      { buriedCradle: { status: 'suspended' } }]) {
      Object.assign(session.bindings, baseline, { saveRef: { current: { ...baseline.saveRef.current, ...patch } } });
      const blocked = snapshot(session);
      perform();
      unchanged(session, blocked);
    }
    Object.assign(session.bindings, baseline);
    perform();
    assert.equal(session.confirmed.length, before.confirmations + 1, `${kind} must resume when its real guards clear`);
  }
});

test('navigation observes synchronous save, terminal, temporal and inactive-session guards without changing any campaign bytes', () => {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight' });
  const baseline = { ...session.bindings }, before = snapshot(session);
  for (const patch of [{ campaignOperationRef: { current: true } }, { pendingTerminalRunRef: { current: {} } },
    { pendingTemporalRouteRefV1: { current: {} } }, { pendingTemporalProgressionRefV1: { current: {} } },
    { trophyWorkshop: {} }, { pendingHuntResult: {} }, { gameFocusedV89: false }, { sessionAliveRef: { current: false } }]) {
    Object.assign(session.bindings, baseline, patch);
    session.callbacks().visitCompanionPreparationV29('karhek', SHIP);
    session.callbacks().visitCompanionCareV28('karhek', 'recovering');
    assert.deepEqual(session.destinations, []);
    unchanged(session, before);
  }
});

test('a stale hull in the displayed briefing refreshes its selection and refuses assignment and guidance', () => {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight', selectEarnedHull: true });
  const before = snapshot(session);
  session.callbacks().assignExpeditionHunter('saketh', SHIP);
  session.callbacks().visitCompanionPreparationV29('karhek', SHIP);
  assert.deepEqual(session.selectedShips, [OTHER, OTHER]);
  assert.deepEqual(session.destinations, []);
  assert.match(session.messages.at(-1), /coque sélectionnée a changé/);
  unchanged(session, before);
  session.callbacks().reserveExpeditionHunter('saketh', OTHER);
  assert.match(session.messages.at(-1), /affectation a changé/);
  unchanged(session, before);
});

test('another real hull routes through cancellation, undocking and the clan hangar before allowing hull selection', () => {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight', personalPatient: true, selectEarnedHull: true });
  const expected = [
    ['free-flight', 'ship', /Choisis/], ['approach', 'clan-ship', /Annule l’approche/],
    ['docked', 'clan-ship', /Désamarre depuis la liaison/], ['aboard', 'clan-ship', /hangar.*retourne.*désamarrer/],
  ];
  for (const [status, destination, hint] of expected) {
    const commands = { approach: { type: 'approach' }, docked: { type: 'dock' }, aboard: { type: 'board' } };
    if (commands[status]) dock(session, [commands[status]]);
    const before = snapshot(session);
    session.callbacks().visitCompanionPreparationV29('karhek', OTHER);
    assert.equal(session.destinations.at(-1), destination, status);
    assert.match(session.messages.at(-1), hint, status);
    assert.match(session.messages.at(-1), /infirmerie.*20 marques/);
    unchanged(session, before);
    assert.equal(session.api.progression.loadShipProgression(session.bindings.saveRef.current).selectedShipId, OTHER);
    assert.equal(session.bindings.saveRef.current.clanShipDocking.status, status);
  }
  session.bindings.screen = session.destinations.at(-1);
  assert.equal(session.callbacks().commitClanShipAction({ type: 'return-to-personal' }), true);
  assert.equal(session.bindings.saveRef.current.clanShipDocking.status, 'docked');
  session.bindings.screen = 'briefing';
  session.callbacks().visitCompanionPreparationV29('karhek', OTHER);
  session.bindings.screen = session.destinations.at(-1);
  assert.equal(session.callbacks().commitClanShipAction({ type: 'undock' }), true,
    'the route must expose the actual undocking action, not the mission airlock');
  session.bindings.screen = 'briefing';
  session.callbacks().visitCompanionPreparationV29('karhek', OTHER);
  assert.equal(session.destinations.at(-1), 'ship');
});

test('native go retains its rite refusal and Cradle return route for a preparation action', () => {
  const rite = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight' }), before = snapshot(rite);
  rite.bindings.pendingTrophyCommitRef.current = {};
  rite.callbacks().visitCompanionPreparationV29('karhek', SHIP);
  assert.deepEqual(rite.destinations, []);
  assert.match(rite.messages.at(-1), /sauvegarde du rite/);
  unchanged(rite, before);
  const cradle = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight' });
  cradle.bindings.saveRef.current.buriedCradle = { status: 'active' };
  const cradleBefore = snapshot(cradle);
  cradle.callbacks().visitCompanionPreparationV29('karhek', SHIP);
  assert.deepEqual(cradle.destinations, ['buried-cradle']);
  assert.match(cradle.messages.at(-1), /balise de repli.*Berceau/);
  unchanged(cradle, cradleBefore);
});

test('a damaged or future companion register cannot reach a legacy reducer through an obsolete handler', () => {
  for (const corrupted of [{ version: 999, members: [] }, { version: 1, members: null }]) {
    const { session, perform } = operationSession('assign');
    session.bindings.saveRef.current.companionResidence = corrupted;
    const before = snapshot(session);
    assert.doesNotThrow(perform);
    session.callbacks().visitCompanionPreparationV29('karhek', SHIP);
    unchanged(session, before);
    assert.deepEqual(session.destinations, []);
    assert.match(session.messages.at(-1), /registres.*récupérés/);
  }
});
