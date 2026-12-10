import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const forecast = qa.load('app/game/systems/historicalCompanionDeadlinesV13.ts');
const temporal = qa.load('app/game/systems/temporalDepartureWarningV1.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const residence = qa.load('app/game/systems/companionResidence.ts');
const loyalty = qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const saves = qa.load('app/game/save.ts');
const OWNER = '2026-11-08T09:00:00.000Z';

function routeState(seq) {
  const blank = routes.createSpaceRoutesV159(OWNER);
  if (seq === 0) return blank;
  const route = routes.SPACE_ROUTES_V159[0];
  const state = {
    ...blank, tripSequence: seq, currentSystemId: route.systems[1],
    location: { kind: 'system', systemId: route.systems[1] },
    arrivals: [{
      tripId: 'voyage-v159-' + seq, routeId: route.id,
      fromSystemId: route.systems[0], toSystemId: route.systems[1],
      legs: route.legs,
    }],
  };
  assert.equal(routes.inspectSpaceRoutesV159(state, OWNER).status, 'valid');
  return state;
}
const campaign = seq => ({ ...saves.defaultSave(OWNER), spaceRoutesV159: routeState(seq) });

function withHistorical(save, id, mode = 'active', questState = null) {
  const definition = residence.companionRecruitmentDefinition(id);
  assert.ok(definition);
  const contact = {
    id, stage: mode === 'contact' ? 'accepted' : 'recruited',
    step: mode === 'contact' ? 0 : definition.steps.length,
    baselineAttempts: 0, baselineCompletions: 0, encounterRun: null,
    proof: mode === 'contact' ? null : {
      missionId: definition.missionId, encounterRun: 1, completedAt: OWNER,
      score: Math.max(definition.minimumScore, 90),
      scans: Math.max(definition.minimumScans, 4),
    },
  };
  const members = mode === 'contact' ? [] : [{
    id, assignment: null, installation: null, refit: null,
    relation: mode === 'suspended' ? 'suspended' : 'active',
    legacyClanPost: false, deployment: null,
  }];
  const next = {
    ...residence.createCompanionResidence(OWNER), revision: 2,
    contacts: [contact], members,
    ...(questState ? { loyalty: [questState] } : {}),
  };
  assert.equal(residence.inspectCompanionResidence(next, OWNER).status, 'valid');
  return { ...save, companionResidence: next };
}

test('never invent a lost/recruited historical person merely from a movie title', () => {
  const save = campaign(3);
  const result = forecast.historicalCompanionDeadlinesV13(save);
  assert.equal(result.status, 'ready');
  assert.equal(result.currentYear, 1986);
  assert.deepEqual(result.entries, []);
  assert.equal(temporal.temporalDepartureWarningV1(save, 1987), null);
});

test('no time estimate before space or from an unreadable future residence', () => {
  const beforeSpace = saves.defaultSave(OWNER);
  delete beforeSpace.spaceRoutesV159;
  assert.equal(forecast.historicalCompanionDeadlinesV13(beforeSpace).status, 'pre-space');
  const corrupt = { ...campaign(7), companionResidence: { version: 99, ownerCreatedAt: OWNER } };
  const unknown = forecast.historicalCompanionDeadlinesV13(corrupt);
  assert.equal(unknown.status, 'invalid-save');
  assert.deepEqual(unknown.entries, []);
});

test('correct pre-film forecasts for Jungle Hunter, City Hunter, and Scar', () => {
  for (const [sequence, id, year, film] of [
    [3, 'pred-jungle-pre1987', 1987, 'Predator (1987)'],
    [7, 'pred2-city-pre1997', 1997, 'Predator 2 (1997)'],
    [19, 'avp-scar-pre2004', 2004, 'Alien vs. Predator (2004)'],
  ]) {
    const save = withHistorical(campaign(sequence), id);
    const snapshot = forecast.historicalCompanionDeadlinesV13(save);
    assert.equal(snapshot.status, 'ready');
    assert.equal(snapshot.entries.length, 1);
    const item = snapshot.entries[0];
    assert.equal(item.id, id);
    assert.equal(item.film, film);
    assert.equal(item.fateYear, year);
    assert.equal(item.state, 'active');
    assert.equal(item.arrivalsRemaining, 1);
    assert.equal(item.nextArrivalCrossesThreshold, true);
    assert.equal(item.loyaltyCompleted, 0);
    assert.equal(item.loyaltyTotal, 6);
    assert.equal(typeof item.nextHunt?.missionId, 'string');
    assert.equal(temporal.galacticYearAfterArrivalsV1(sequence + 1), year);
  }
});

test('recruitment contact, suspended agreement and past archive are separate states', () => {
  const contact = forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(7), 'pred2-city-pre1997', 'contact')).entries[0];
  assert.equal(contact.state, 'contact');
  assert.equal(contact.nextHunt, null, 'no personal mission is active before recruitment');
  assert.equal(contact.nextArrivalCrossesThreshold, true);
  const suspended = forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(7), 'pred2-city-pre1997', 'suspended')).entries[0];
  assert.equal(suspended.state, 'suspended');
  assert.equal(suspended.nextArrivalCrossesThreshold, false);
  const retired = forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(8), 'pred2-city-pre1997', 'suspended')).entries[0];
  assert.equal(retired.state, 'archived');
  assert.equal(retired.arrivalsRemaining, 0);
  assert.equal(retired.nextHunt, null);
  assert.equal(retired.successorId, 'pred2-city-memory');
  const oldImport = forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(8), 'pred2-city-pre1997', 'active')).entries[0];
  assert.equal(oldImport.state, 'pending-reconciliation',
    'a real but not yet processed historical departure must not be called archived');
  assert.equal(oldImport.nextHunt, null);
  assert.equal(oldImport.arrivalsRemaining, 0);
});

test('the pending loyalty debrief stays visible before a one-arrival departure', () => {
  const id = 'avp-celtic-pre2004';
  const first = loyalty.companionLoyaltyContractV1(id).chapters[0];
  const story = {
    id, chapterIndex: 0, status: 'awaiting-debrief', lastChoiceId: null,
    receipts: [{
      questId: first.questId, missionId: first.missionId,
      encounterRun: 17, score: Math.max(95, first.requiredScore),
      scans: Math.max(5, first.requiredScans), completedAt: OWNER,
    }],
  };
  const save = withHistorical(campaign(19), id, 'active', story);
  const item = forecast.historicalCompanionDeadlinesV13(save).entries[0];
  assert.equal(item.loyaltyPendingDebrief, true);
  assert.equal(item.loyaltyCompleted, 0, 'a field receipt is not yet a completed debrief');
  assert.equal(item.nextHunt.questId, first.questId);
  const warning = temporal.temporalDepartureWarningV1(save, 2004);
  assert.equal(warning.companions[0].loyaltyPendingDebrief, true);
  assert.equal(warning.companions[0].loyaltyCompleted, 0);
  assert.equal(warning.companions[0].loyaltyTotal, 6);
});

test('forecast is a pure projection and preserves old consent token semantics', () => {
  const save = withHistorical(campaign(3), 'pred-jungle-pre1987');
  const before = JSON.stringify(save);
  const snapshot = forecast.historicalCompanionDeadlinesV13(save);
  assert.equal(JSON.stringify(save), before);
  const warning = temporal.temporalDepartureWarningV1(save, 1987);
  assert.ok(warning);
  const token = temporal.temporalConsentForTripV1(warning, 'voyage-v159-4');
  assert.deepEqual(token.affectedIds, ['pred-jungle-pre1987']);
  assert.equal(temporal.temporalConsentMatchesV1(token, warning, 'voyage-v159-4'), true);
  assert.equal(snapshot.entries.length, 1);
});

test('actual boarding UI mentions source-specific departure, not universal Bouvetoya', () => {
  const panel = readFileSync('app/game/CompanionResidencePanel.tsx', 'utf8');
  const dialog = readFileSync('app/game/TemporalDepartureDialogV1.tsx', 'utf8');
  assert.match(panel, /historicalCompanionDeadlinesV13\(save\)/);
  assert.match(panel, /historicalContact\.sourceContinuity/);
  assert.match(panel, /historicalYoungBlood\.fateYear/);
  assert.match(dialog, /data-temporal-loyalty-progress/);
  assert.match(panel, /historicalLoyaltyClosedV13/);
  assert.match(panel, /data-historical-loyalty-archived/);
  assert.doesNotMatch(panel, /personnage historique avant 2004\./);
  assert.doesNotMatch(panel, /Son départ vers Bouvetøya reste obligatoire/);
});

test('historical recruitment dialogue uses each film year instead of generic AVP 2004', () => {
  for (const [id, year, title] of [
    ['pred-jungle-pre1987', '1987', 'Predator (1987)'],
    ['pred2-city-pre1997', '1997', 'Predator 2 (1997)'],
    ['avp-scar-pre2004', '2004', 'AVP 2004'],
  ]) {
    const character = residence.companionRecruitmentDefinition(id);
    assert.ok(character);
    assert.ok(character.world.includes(year), character.world);
    assert.ok(character.briefing.includes(title), character.briefing);
    assert.ok(character.consent.includes(year), character.consent);
    if (year !== '2004') assert.ok(!character.world.includes('Bouvetøya'),
      '1987 and 1997 characters must not be labeled as Bouvetøya recruits');
  }
});

test('the UI does not offer new archived loyalty chapters while preserving the existing record', () => {
  const panel = readFileSync('app/game/CompanionResidencePanel.tsx', 'utf8');
  assert.match(panel, /disabled=\{!canDebrief \|\| historicalLoyaltyClosedV13\}/);
  assert.match(panel, /data-historical-loyalty-archived/);
  assert.match(panel, /pending-reconciliation/);
  assert.match(panel, /Les chapitres restants ne se valident pas sans la présence/i);
  const owner = readFileSync('app/game/systems/companionResidence.ts', 'utf8');
  assert.match(owner, /action\.type === 'begin-loyalty' \|\| action\.type === 'loyalty-respond'/);
  assert.match(owner, /historicalYoungBloodGateV1\(save, action\.id\)\?\.includes\("est parti"\)/);
});


test('V13 is the unique chronology projection for the clan bridge and rank ceremony',()=>{
  const near=withHistorical(campaign(3),'pred-jungle-pre1987');
  const warning=forecast.historicalCompanionDeadlinesV13(near);
  assert.equal(warning.status,'ready');
  assert.equal(warning.entries[0].priority,'imminent');
  assert.equal(warning.entries[0].inFieldRoster,false);
  assert.equal(warning.entries[0].paidBerth,false);
  assert.match(warning.entries[0].nextAction,/Chasse personnelle suivante/);
  const contact=forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(7),'pred2-city-pre1997','contact')).entries[0];
  assert.equal(contact.state,'contact');
  assert.match(contact.nextAction,/Terminer la reconnaissance/);
  const imported=forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(4),'pred-jungle-pre1987','active')).entries[0];
  assert.equal(imported.priority,'past-due');
  assert.match(imported.nextAction,/réconcilier/);
  const archived=forecast.historicalCompanionDeadlinesV13(
    withHistorical(campaign(4),'pred-jungle-pre1987','suspended')).entries[0];
  assert.equal(archived.priority,'later');
  assert.match(archived.nextAction,/archives/);
  for(const file of ['app/game/GalacticChronologyPanelV1.tsx','app/game/GameClient.tsx']){
    const code=readFileSync(file,'utf8');
    assert.match(code,/historicalCompanionDeadlinesV13\(save\)/);
    assert.doesNotMatch(code,/temporalCompanionCountdownV1/,
      'no second incompatible timeline will determine the same hero fate');
  }
});
