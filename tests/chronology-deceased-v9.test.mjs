import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { chronologyCampaignApiV8, chronologyCampaignInitialV8,
  chronologyCampaignSessionV8, chronologyNextRouteV8, chronologyActV8,
  chronologySailV8 } from './helpers/chronology-campaign-v8.mjs';

const qa = homeworldSceneSsrV78(), api = chronologyCampaignApiV8(qa);
const insertion = qa.load('app/game/systems/huntInsertion.ts');
const mortality = qa.load('app/game/systems/companionDeathV4.ts');
const deathCampaign = qa.load('app/game/systems/companionDeathCampaignV4.ts');
const worlds = qa.load('app/game/systems/worldBlueprints.ts');
const deadlines = qa.load('app/game/systems/historicalCompanionDeadlinesV13.ts');
const clone = value => JSON.parse(JSON.stringify(value));

/** Admission: the existing V8 recruited companion and owned ship, plus a
 * prior volcano insertion. Initial placement and downing are admitted as in
 * the V4 mortality recipe. The native runtime then owns all twelve exposure
 * seconds and the death receipt. This is a post-hunt campaign boundary, not a
 * recruitment, complete map or death-callback integration playthrough. */
function deceasedCampaign(hero = 'pred-jungle-pre1987') {
  const save = chronologyCampaignInitialV8(qa, api, { hero });
  const world = worlds.worldBlueprintFor('volcano-bad-blood');
  const lava = world.hazards.find(hazard => hazard.kind === 'lava');
  const shipId = api.spacePersonalShipV159(save).shipId;
  const plan = { version: 1, method: 'ship', team: 'triad', memberIds: ['karhek', hero] };
  const runId = 'historical-casualty-v9-' + hero;
  const state = insertion.createHuntInsertion(plan, runId, world);
  const actor = state.companions.find(member => member.id === hero);
  assert.ok(actor); assert.ok(lava);
  Object.assign(actor, { x: lava.x + 100, y: world.floorY - actor.height, order: 'hold' });
  assert.equal(insertion.hurtHuntCompanion(actor, actor.maxHealth + 1), true);
  state.mortalityV4 = mortality.createCompanionMortalityV4(runId, world.missionId, 1);
  const player = { x: 950, y: world.floorY - 112, width: 64, height: 112,
    facing: 1, grounded: true, medicomps: 4 };
  for (let frame = 0; frame < 120; frame++) {
    insertion.stepHuntCompanions(state, { delta: .1, elapsed: 2 + (frame + 1) / 10,
      world, player, enemies: [], extracting: false });
    if (frame === 118) assert.equal(actor.status, 'downed');
  }
  assert.equal(actor.status, 'dead');
  assert.equal(state.mortalityV4.deaths.length, 1);
  const receipt = state.mortalityV4.deaths[0];
  assert.equal(receipt.memberId, hero);
  assert.equal(receipt.exposureSeconds, 12);
  assert.equal(mortality.validCompanionDeathReceiptV4(receipt), true);
  if (!save.expeditionRoster.members.some(member => member.id === 'karhek')) {
    save.expeditionRoster.members.push({ id: 'karhek', assignedShipId: shipId, availability: 'ready' });
  }
  const roster = api.recordExpeditionDeathsV4(save.expeditionRoster, save.createdAt,
    runId, plan, shipId, state.mortalityV4.deaths);
  assert.ok(roster);
  const snapshot = { ...save, expeditionRoster: roster };
  const imported = api.parseSaveImport(api.exportSave(snapshot));
  assert.ok(imported.save, imported.failure);
  return { save: imported.save, receipt, hero };
}

/** A sparse pre-V8 historical boundary, used only to exercise several eras
 * without claiming all earlier journeys. Native route actions follow it. */
function withLegacyCalendar(save, completed) {
  const route = api.SPACE_ROUTES_V159[0];
  const state = api.createSpaceRoutesV159(save.createdAt);
  if (completed) Object.assign(state, {
    tripSequence: completed,
    currentSystemId: route.systems[1],
    location: { kind: 'system', systemId: route.systems[1] },
    arrivals: [{ tripId: 'voyage-v159-' + completed, routeId: route.id,
      fromSystemId: route.systems[0], toSystemId: route.systems[1], legs: route.legs }],
  });
  assert.equal(api.inspectSpaceRoutesV159(state, save.createdAt).status, 'valid');
  return { ...save, spaceRoutesV159: state };
}

const member = (save, id) => save.expeditionRoster.members.find(row => row.id === id);
const entry = (save, id) => deadlines.historicalCompanionDeadlinesV13(save).entries.find(row => row.id === id);

test('a native historical casualty remains a death before and after the authored film threshold', () => {
  for (const [hero, before, threshold, year] of [
    ['pred-jungle-pre1987', 3, 4, 1987],
    ['pred2-city-pre1997', 7, 8, 1997],
    ['avp-scar-pre2004', 19, 20, 2004],
  ]) {
    const casualty = deceasedCampaign(hero);
    const save = withLegacyCalendar(casualty.save, before);
    const bytes = JSON.stringify(save);
    assert.equal(api.temporalDepartureWarningV1(save, year), null, hero);
    const afterRoutes = withLegacyCalendar(save, threshold).spaceRoutesV159;
    const departure = api.historicalDepartureOnArrivalV1(save, afterRoutes);
    assert.equal(departure.accepted, true, departure.reason);
    assert.deepEqual(departure.departedIds, [], hero);
    assert.deepEqual(departure.patch, {}, 'the calendar does not rewrite a casualty or its quarter');
    for (const snapshot of [save, { ...save, spaceRoutesV159: afterRoutes }]) {
      const row = entry(snapshot, hero);
      assert.equal(row.state, 'deceased');
      assert.equal(row.priority, 'later');
      assert.equal(row.arrivalsRemaining, 0);
      assert.equal(row.nextArrivalCrossesThreshold, false);
      assert.equal(row.inFieldRoster, false, 'a retained death receipt is not a field-ready companion');
      assert.equal(row.nextHunt, null);
      assert.equal(row.loyaltyPendingDebrief, false);
      assert.equal(row.farewellAvailable, false);
      assert.match(row.nextAction, /Mort consignée/);
      assert.equal(api.historicalDeparturePendingV1(snapshot), false);
      assert.deepEqual(member(snapshot, hero).deathV4, casualty.receipt);
    }
    assert.equal(JSON.stringify(save), bytes, 'all historical views remain read-only');
  }
});

test('real route callbacks cross 1987 repeatedly without losing, resurrecting or departing the fallen companion', () => {
  const casualty = deceasedCampaign();
  const session = chronologyCampaignSessionV8(api, casualty.save);
  const originalResident = clone(session.save.companionResidence);
  for (let arrival = 1; arrival <= 5; arrival++) {
    chronologyActV8(session, chronologyNextRouteV8(session));
    assert.equal(session.scope.pendingTemporalRouteRefV1.current, null,
      'a previously fallen companion requires no new irreversible-loss consent');
    chronologySailV8(session);
    assert.equal(api.chronologyArrivalSequenceV8(session.save.spaceRoutesV159,
      session.save.createdAt), arrival);
    assert.deepEqual(member(session.save, casualty.hero).deathV4, casualty.receipt);
    assert.equal(member(session.save, casualty.hero).availability, 'dead');
  }
  assert.equal(api.confirmedMainlineYearV1(session.save), 1987);
  assert.deepEqual(session.save.companionResidence, originalResident);
  const reloaded = chronologyCampaignSessionV8(api, null, { storage: session.storage, resume: true });
  assert.deepEqual(member(reloaded.save, casualty.hero).deathV4, casualty.receipt);
  assert.equal(entry(reloaded.save, casualty.hero).state, 'deceased');
  const imported = api.parseSaveImport(api.exportSave(reloaded.save));
  assert.ok(imported.save, imported.failure);
  assert.deepEqual(member(imported.save, casualty.hero).deathV4, casualty.receipt);
});

test('the departure fix keeps the existing guard against deleting or resurrecting a native casualty', () => {
  const { save, hero } = deceasedCampaign();
  for (const mutate of [
    value => { value.expeditionRoster.members = value.expeditionRoster.members.filter(row => row.id !== hero); },
    value => { const row = member(value, hero); row.availability = 'ready'; delete row.deathV4; },
  ]) {
    const changed = clone(save); mutate(changed);
    assert.equal(deathCampaign.companionDeathWriteAllowedV4(save, changed), false);
  }
  assert.equal(deathCampaign.companionDeathWriteAllowedV4(save, clone(save)), true);
});

test('unresolved absence and recovery still block a living historical companion at the threshold', () => {
  for (const availability of ['missing', 'recovering']) {
    const save = withLegacyCalendar(chronologyCampaignInitialV8(qa, api), 3);
    member(save, 'pred-jungle-pre1987').availability = availability;
    assert.equal(api.inspectExpeditionRoster(save.expeditionRoster, save.createdAt).status, 'valid');
    const warning = api.temporalDepartureWarningV1(save, 1987);
    assert.ok(warning);
    assert.match(api.temporalDeparturePreflightBlockV1(save, warning),
      availability === 'missing' ? /disparu/ : /récupération/);
    const departed = api.historicalDepartureOnArrivalV1(save, withLegacyCalendar(save, 4).spaceRoutesV159);
    assert.equal(departed.accepted, false);
    assert.notEqual(entry(save, 'pred-jungle-pre1987').state, 'deceased');
  }
});

test('a living historical companion keeps the ordinary warned departure and cabin release', () => {
  const save = withLegacyCalendar(chronologyCampaignInitialV8(qa, api), 3);
  const warning = api.temporalDepartureWarningV1(save, 1987);
  assert.deepEqual(warning.companions.map(row => row.id), ['pred-jungle-pre1987']);
  assert.equal(api.temporalDeparturePreflightBlockV1(save, warning), null);
  const departed = api.historicalDepartureOnArrivalV1(save, withLegacyCalendar(save, 4).spaceRoutesV159);
  assert.equal(departed.accepted, true, departed.reason);
  assert.deepEqual(departed.departedIds, ['pred-jungle-pre1987']);
  assert.equal(departed.patch.companionResidence.members[0].installation, null);
  assert.equal(departed.patch.companionResidence.members[0].relation, 'suspended');
  assert.equal(departed.patch.expeditionRoster.members.length, 0);
});

test('foreign, future or incomplete casualty registers never become a known death or an accepted era crossing', () => {
  const { save, hero } = deceasedCampaign();
  for (const mutate of [
    value => { value.expeditionRoster.version = 999; },
    value => { value.expeditionRoster.ownerCreatedAt = 'foreign-campaign'; },
    value => { delete member(value, hero).deathV4; },
  ]) {
    const changed = withLegacyCalendar(clone(save), 3); mutate(changed);
    const before = JSON.stringify(changed);
    assert.equal(deadlines.historicalCompanionDeadlinesV13(changed).status, 'invalid-save');
    assert.ok(api.temporalHistoricalSaveIntegrityV1(changed, 1987));
    assert.equal(api.historicalDepartureOnArrivalV1(changed,
      withLegacyCalendar(changed, 4).spaceRoutesV159).accepted, false);
    const html = qa.render('app/game/GalacticChronologyPanelV1.tsx', { save: changed });
    assert.doesNotMatch(html, /data-historical-death-v9=/);
    assert.equal(JSON.stringify(changed), before);
  }
});

test('the production chronology panel shows the recorded death without a living claim or a departure task', () => {
  const { save, hero } = deceasedCampaign();
  for (const sequence of [3, 4]) {
    const shown = withLegacyCalendar(save, sequence), before = JSON.stringify(shown);
    const html = qa.render('app/game/GalacticChronologyPanelV1.tsx', { save: shown });
    assert.ok(html.includes('data-historical-death-v9="' + hero + '"'));
    assert.ok(!html.includes('data-personal-quest-deadline="' + hero + '"'));
    assert.match(html, /Morts consignées dans cette campagne/);
    assert.doesNotMatch(html, /Jungle Hunter — encore vivant/);
    assert.equal(JSON.stringify(shown), before);
  }
});
