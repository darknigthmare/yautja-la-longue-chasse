import test from 'node:test';
import assert from 'node:assert/strict';
import { careSessionV28 } from './helpers/companion-care-session-v28.mjs';

test('GameSession confirms a medical action only after the actual campaign writer commits the price, roster and revision', () => {
  const session = careSessionV28(), before = structuredClone(session.bindings.saveRef.current);
  assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), true);
  assert.equal(session.status(), 'ready');
  assert.equal(session.confirmed.length, 1);
  assert.equal(session.primaryWrites().length, 1);
  const saved = session.durable();
  assert.equal(saved.profile.clanMarks, before.profile.clanMarks - 20);
  assert.equal(saved.companionResidence.revision, (before.companionResidence?.revision ?? 0) + 1);
  assert.equal(saved.expeditionRoster.members.find(member => member.id === 'karhek').availability, 'ready');
  assert.equal(saved.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, null);
  assert.deepEqual(saved.companionResidence.members, []);
  assert.deepEqual(saved.missionProgress, before.missionProgress);
  assert.match(session.messages.at(-1), /soins|médical/i);
  assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), false);
  assert.equal(session.primaryWrites().length, 1, 'a stale click cannot pay again');
});

test('storage rejection and silently dropped writes never publish medical success, and a retry pays once', () => {
  for (const mode of ['quota', 'drop']) {
    const session = careSessionV28(), before = session.data.get(session.api.saves.SAVE_STORAGE_KEY);
    session.fault.mode = mode;
    assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), false, mode);
    assert.equal(session.status(), 'recovering');
    assert.equal(session.bindings.saveRef.current.profile.clanMarks, 1200);
    assert.equal(session.data.get(session.api.saves.SAVE_STORAGE_KEY), before);
    assert.equal(session.confirmed.length, 0);
    assert.equal(session.messages.some(message => /soins confirmés/i.test(message)), false);
    assert.equal(session.failures.at(-1), 'write-failed');
    session.fault.mode = null;
    assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), true);
    assert.equal(session.status(), 'ready');
    assert.equal(session.durable().profile.clanMarks, 1180);
    assert.equal(session.durable().companionResidence.revision, 1);
  }
});

test('a write whose readback failed is reconciled from its exact bytes without charging or writing again', () => {
  const session = careSessionV28();
  session.fault.mode = 'readback';
  assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), false);
  assert.equal(session.status(), 'recovering', 'unconfirmed in-memory state stays unchanged');
  assert.equal(session.confirmed.length, 0);
  assert.equal(session.primaryWrites().length, 1);
  assert.equal(session.durable().profile.clanMarks, 1180, 'the primary actually contains the attempted transaction');
  session.fault.mode = null;
  assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), true);
  assert.equal(session.primaryWrites().length, 1, 'native reconciliation must not write twice');
  assert.equal(session.status(), 'ready');
  assert.equal(session.bindings.saveRef.current.profile.clanMarks, 1180);
  assert.equal(session.confirmed.length, 1);
});

test('native session gates refuse care during another result, temporal decision, arrival, suspended hunt or inactive session', () => {
  const mutations = [
    bindings => { bindings.pendingHuntResult = {}; },
    bindings => { bindings.pendingTemporalRouteRefV1.current = {}; },
    bindings => { bindings.pendingTemporalProgressionRefV1.current = {}; },
    bindings => { bindings.saveRef.current = { ...bindings.saveRef.current, planetArrival: {} }; },
    bindings => { bindings.saveRef.current = { ...bindings.saveRef.current, planetArrivalRun: {} }; },
    bindings => { bindings.activeHuntSessionRef.current = {}; },
    bindings => { bindings.resumableHunt = {}; },
    bindings => { bindings.sessionAliveRef.current = false; },
    bindings => { bindings.entry.ownerCreatedAt = 'different-owner'; },
    bindings => { bindings.gameFocusedV89 = false; },
    bindings => { bindings.settingsOpen = true; },
    bindings => { bindings.campaignSaveBusy = true; },
    bindings => { bindings.archiveTransferBusy = true; },
    bindings => { bindings.archiveRecoveryIssue = {}; },
    bindings => { bindings.trophyWorkshop = {}; },
    bindings => { bindings.screen = 'briefing'; },
    bindings => { bindings.pendingTrophyCommitRef.current = {}; },
    bindings => { bindings.pendingTerminalRunRef.current = {}; },
  ];
  for (const mutate of mutations) {
    const session = careSessionV28(), before = session.data.get(session.api.saves.SAVE_STORAGE_KEY);
    mutate(session.bindings);
    assert.equal(session.callbacks().commitCompanionResidence(session.action, session.observation), false, mutate.toString());
    assert.equal(session.data.get(session.api.saves.SAVE_STORAGE_KEY), before);
    assert.equal(session.primaryWrites().length, 0);
    assert.equal(session.confirmed.length, 0);
  }
});

test('a stale briefing restored aboard the clan routes back to its actual hub without paying or moving the player', () => {
  for (const availability of ['missing', 'recovering']) {
    const session = careSessionV28({ availability, screen: 'briefing', balance: 0 });
    const before = structuredClone(session.bindings.saveRef.current), bytes = session.data.get(session.api.saves.SAVE_STORAGE_KEY);
    session.callbacks().visitCompanionCareV28('karhek', availability);
    assert.deepEqual(session.destinations, ['clan-ship']);
    assert.match(session.messages.at(-1), availability === 'missing' ? /quai.*60 marques/ : /infirmerie.*20 marques/);
    assert.deepEqual(session.bindings.saveRef.current, before);
    assert.equal(session.data.get(session.api.saves.SAVE_STORAGE_KEY), bytes);
    assert.equal(session.writes.length, 0);
    assert.equal(session.confirmed.length, 0);
  }
});

test('an ordinary free-flight briefing routes a reserve patient toward the clan through the personal deck, even without marks', () => {
  for (const availability of ['missing', 'recovering']) {
    const session = careSessionV28({ availability, screen: 'briefing', balance: 0, dockingStatus: 'free-flight' });
    const before = structuredClone(session.bindings.saveRef.current), bytes = [...session.data];
    assert.equal(before.clanShipDocking.status, 'free-flight');
    assert.equal(before.profile.clanMarks, 0);
    const fleet = session.api.progression.loadShipProgression(before);
    const offer = session.api.residence.companionCareOfferV28({ save: before,
      selectedShipId: fleet.selectedShipId, ownedShipIds: fleet.unlockedShipIds,
      active: false, site: 'personal', observation: null }, 'karhek');
    assert.equal(offer.location.site, 'clan');
    session.callbacks().visitCompanionCareV28('karhek', availability);
    assert.deepEqual(session.destinations, ['deck']);
    assert.match(session.messages.at(-1), availability === 'missing' ? /quai.*Clan Ship.*60 marques/ : /infirmerie.*Clan Ship.*20 marques/);
    assert.deepEqual(session.bindings.saveRef.current, before);
    assert.deepEqual([...session.data], bytes, 'navigation cannot perform an approach, dock, payment or medical change');
    assert.equal(session.writes.length, 0);
    assert.equal(session.confirmed.length, 0);
  }
});

test('a patient installed on another genuinely owned hull opens hull selection and keeps its actual medical destination', () => {
  const session = careSessionV28({ screen: 'briefing', dockingStatus: 'free-flight', personalPatient: true, selectEarnedHull: true });
  const before = structuredClone(session.bindings.saveRef.current), bytes = [...session.data];
  const fleet = session.api.progression.loadShipProgression(before);
  assert.equal(before.missionProgress['jungle-vey'].completions, 1);
  assert.equal(session.api.catalogue.getShipAvailability('lost-tribe-spaceship', before).requirementsMet, true);
  assert.equal(fleet.selectedShipId, 'lost-tribe-spaceship');
  assert.equal(before.clanShipDocking.status, 'free-flight');
  assert.equal(before.clanShipDocking.personalShipId, fleet.selectedShipId);
  const patient = before.companionResidence.members.find(member => member.id === 'karhek');
  assert.equal(patient.installation.host.shipId, 'classic-predator-spaceship');
  assert.equal(before.expeditionRoster.members.find(member => member.id === 'karhek').assignedShipId, patient.installation.host.shipId);
  const offer = session.api.residence.companionCareOfferV28({ save: before,
    selectedShipId: fleet.selectedShipId, ownedShipIds: fleet.unlockedShipIds,
    active: false, site: 'personal', observation: null }, 'karhek');
  assert.equal(offer.location.site, 'personal');
  assert.equal(offer.location.host.shipId, patient.installation.host.shipId);
  session.callbacks().visitCompanionCareV28('karhek', 'recovering');
  assert.deepEqual(session.destinations, ['ship']);
  assert.match(session.messages.at(-1), /infirmerie.*20 marques/);
  assert.ok(session.messages.at(-1).includes(session.api.catalogue.shipForId(patient.installation.host.shipId).name));
  assert.deepEqual(session.bindings.saveRef.current, before);
  assert.deepEqual([...session.data], bytes, 'the route cannot select the patient hull or change the assignment automatically');
  assert.equal(session.api.progression.loadShipProgression(before).selectedShipId, 'lost-tribe-spaceship');
  assert.equal(session.status(), 'recovering');
  assert.equal(session.writes.length, 0);
  assert.equal(session.confirmed.length, 0);
});

test('a stale briefing stage or a pending temporal decision cannot direct a new medical action', () => {
  const stale = careSessionV28({ screen: 'briefing' });
  stale.callbacks().visitCompanionCareV28('karhek', 'missing');
  assert.deepEqual(stale.destinations, []);
  assert.match(stale.messages.at(-1), /état.*changé/i);
  const blocked = careSessionV28({ screen: 'briefing' });
  blocked.bindings.pendingTemporalProgressionRefV1.current = {};
  blocked.callbacks().visitCompanionCareV28('karhek', 'recovering');
  assert.deepEqual(blocked.destinations, []);
  assert.equal(blocked.writes.length, 0);
});

test('native navigation keeps its own refusal instead of announcing an unreachable medical destination', () => {
  const session = careSessionV28({ screen: 'briefing' });
  session.bindings.pendingTrophyCommitRef.current = {};
  session.callbacks().visitCompanionCareV28('karhek', 'recovering');
  assert.deepEqual(session.destinations, []);
  assert.match(session.messages.at(-1), /sauvegarde du rite/);
  assert.doesNotMatch(session.messages.at(-1), /marques seront/);
  assert.equal(session.writes.length, 0);
  const cradle = careSessionV28({ screen: 'briefing' });
  cradle.bindings.saveRef.current.buriedCradle = { status: 'active' };
  cradle.callbacks().visitCompanionCareV28('karhek', 'recovering');
  assert.deepEqual(cradle.destinations, ['buried-cradle']);
  assert.match(cradle.messages.at(-1), /balise de repli.*Berceau/);
  assert.equal(cradle.writes.length, 0);
});
